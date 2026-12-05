'use strict';

const { createServer } = require('node:http');
const { createHmac, createPublicKey, timingSafeEqual, verify } = require('node:crypto');
const { Server } = require('socket.io');
const mysql = require('mysql2/promise');

const chatRoles = ['candidate', 'recruiter', 'admin'];
const socketSecret = process.env.JOBLINK_SOCKET_SECRET ?? '';
if (Buffer.byteLength(socketSecret) < 32) {
    throw new Error('Đặt JOBLINK_SOCKET_SECRET tối thiểu 32 byte cho PHP và Socket.IO.');
}

const pool = mysql.createPool({
    host: process.env.JOBLINK_DB_HOST || '127.0.0.1',
    database: process.env.JOBLINK_DB_NAME || 'joblink',
    user: process.env.JOBLINK_DB_USER || 'root',
    password: process.env.JOBLINK_DB_PASSWORD ?? '',
    charset: 'utf8mb4',
    supportBigNumbers: true,
    bigNumberStrings: true
});
const origins = (process.env.JOBLINK_WEB_ORIGINS || 'http://localhost,http://127.0.0.1')
    .split(',').map((origin) => origin.trim());
const httpServer = createServer();
const io = new Server(httpServer, {
    cors: { origin: origins },
    allowRequest: (request, done) => done(null, !request.headers.origin || origins.includes(request.headers.origin)),
    maxHttpBufferSize: 64 * 1024
});

function validUserId(id) {
    return Number.isInteger(id) && id > 0 && id <= 4294967295;
}

function readToken(token) {
    if (typeof token !== 'string' || !/^[1-9]\d{0,9}\.[1-9]\d{0,11}\.[0-9a-f]{64}$/.test(token)) {
        return null;
    }
    const [id, expiry, signature] = token.split('.');
    const userId = Number(id);
    const expires = Number(expiry) * 1000;
    if (!validUserId(userId) || expires <= Date.now()) {
        return null;
    }

    const expected = createHmac('sha256', socketSecret).update(`${id}.${expiry}`).digest();
    return timingSafeEqual(Buffer.from(signature, 'hex'), expected) ? { userId, expires } : null;
}

async function authenticateSocket(socket, next) {
    const token = readToken(socket.handshake.auth.token);
    if (!token) {
        return next(new Error('Token chat không hợp lệ hoặc đã hết hạn.'));
    }
    try {
        const [[account]] = await pool.execute(
            'SELECT role FROM users WHERE id = ? AND locked = 0 AND role IN (?, ?, ?)',
            [token.userId, ...chatRoles]
        );
        if (!account || token.expires <= Date.now()) {
            return next(new Error('Kết nối chat không còn hiệu lực.'));
        }
        socket.data.account = { ...token, role: account.role };
        return next();
    } catch (error) {
        console.error('Không thể xác thực Socket.IO:', error.code ?? error.name);
        return next(new Error('Máy chủ chat không thể xác thực.'));
    }
}

function userRoom(id) {
    return `user:${id}`;
}

function roleRoom(role) {
    return `role:${role}`;
}

function onlineUsers(rooms) {
    const socketIds = rooms.flatMap((room) => [...(io.sockets.adapter.rooms.get(room) ?? [])]);
    return [...new Set(socketIds.map((id) => io.sockets.sockets.get(id).data.account.userId))];
}

function registerPresence(socket) {
    const { userId, role, expires } = socket.data.account;
    const room = userRoom(userId);
    const peerRooms = chatRoles.filter((peerRole) => peerRole !== role).map(roleRoom);
    const wasOnline = io.sockets.adapter.rooms.has(room);
    socket.join([room, roleRoom(role)]);
    socket.emit('presence:snapshot', { user_ids: onlineUsers(peerRooms) });
    if (!wasOnline) {
        io.to(peerRooms).emit('presence:update', { user_id: userId, online: true });
    }

    const timeout = setTimeout(() => socket.disconnect(true), expires - Date.now());
    socket.on('disconnect', () => {
        clearTimeout(timeout);
        if (!io.sockets.adapter.rooms.has(room)) {
            io.to(peerRooms).emit('presence:update', { user_id: userId, online: false });
        }
    });
}

async function chatSender(db, fromId, toId, lockRows = false) {
    const query = `SELECT id, role, pubkey FROM users WHERE id IN (?, ?) AND locked = 0
                   AND role IN (?, ?, ?) ORDER BY id`;
    const [accounts] = await db.execute(lockRows ? `${query} FOR UPDATE` : query, [fromId, toId, ...chatRoles]);
    if (accounts.length !== 2 || accounts[0].role === accounts[1].role) {
        return null;
    }
    return accounts.find((account) => account.id === fromId);
}

function validMessage(payload, fromId) {
    if (!payload || !validUserId(payload.to_id) || payload.to_id === fromId ||
        !Number.isSafeInteger(payload.ts) || payload.ts <= 0 ||
        typeof payload.text !== 'string' || payload.text.trim() === '' ||
        typeof payload.sig !== 'string' || !/^[A-Za-z0-9_-]{86}$/.test(payload.sig)) {
        return false;
    }
    const bytes = Buffer.from(payload.text, 'utf8');
    return bytes.length <= 8192 && bytes.toString('utf8') === payload.text &&
        Buffer.from(payload.sig, 'base64url').toString('base64url') === payload.sig;
}

function verifySignature(pubkey, message) {
    if (!pubkey) {
        return false;
    }
    const key = createPublicKey({ key: Buffer.from(pubkey, 'base64url'), format: 'der', type: 'spki' });
    if (key.asymmetricKeyType !== 'ec' || key.asymmetricKeyDetails.namedCurve !== 'prime256v1') {
        return false;
    }
    const content = `${message.from_id}|${message.to_id}|${message.ts}|${message.text}`;
    return verify('sha256', Buffer.from(content), { key, dsaEncoding: 'ieee-p1363' },
        Buffer.from(message.sig, 'base64url'));
}

async function insertMessage(db, message) {
    const sender = await chatSender(db, message.from_id, message.to_id, true);
    if (!sender) {
        return { error: 'peer_unavailable' };
    }
    if (!verifySignature(sender.pubkey, message)) {
        return { error: 'invalid_signature' };
    }

    const { from_id: fromId, to_id: toId, text, ts, sig } = message;
    const [[existing]] = await db.execute(
        'SELECT CAST(id AS CHAR) AS id FROM messages WHERE from_id = ? AND to_id = ? AND ts = ? AND sig = ?',
        [fromId, toId, ts, sig]
    );
    if (existing) {
        return { id: existing.id, inserted: false };
    }
    const [result] = await db.execute(
        'INSERT INTO messages (from_id, to_id, text, ts, sig) VALUES (?, ?, ?, ?, ?)',
        [fromId, toId, text, ts, sig]
    );
    return { id: String(result.insertId), inserted: true };
}

async function storeMessage(message) {
    const db = await pool.getConnection();
    try {
        await db.beginTransaction();
        const result = await insertMessage(db, message);
        await db.commit();
        return result;
    } catch (error) {
        await db.rollback();
        throw error;
    } finally {
        db.release();
    }
}

async function sendMessage(socket, payload) {
    const fromId = socket.data.account.userId;
    if (!validMessage(payload, fromId)) {
        return { ok: false, error: 'invalid_message' };
    }
    const { to_id: toId, text, ts, sig } = payload;
    const message = { from_id: fromId, to_id: toId, text, ts, sig };
    const result = await storeMessage(message);
    if (result.error) {
        return { ok: false, error: result.error };
    }

    const saved = { id: result.id, ...message };
    if (result.inserted) {
        io.to([userRoom(toId), userRoom(fromId)]).emit('message:new', saved);
    }
    return { ok: true, message: saved };
}

async function sendTyping(socket, payload) {
    const fromId = socket.data.account.userId;
    if (!payload || !validUserId(payload.to_id) || payload.to_id === fromId || typeof payload.typing !== 'boolean') {
        return { ok: false, error: 'invalid_typing' };
    }
    if (!(await chatSender(pool, fromId, payload.to_id))) {
        return { ok: false, error: 'peer_unavailable' };
    }
    io.to(userRoom(payload.to_id)).emit('typing', { from_id: fromId, typing: payload.typing });
    return { ok: true };
}

function handleEvent(socket, handler) {
    return async (payload, ack) => {
        const reply = typeof ack === 'function' ? ack : () => {};
        if (socket.data.account.expires <= Date.now()) {
            reply({ ok: false, error: 'auth_expired' });
            socket.disconnect(true);
            return;
        }
        try {
            reply(await handler(socket, payload));
        } catch (error) {
            console.error('Lỗi xử lý sự kiện chat:', error.code ?? error.name);
            reply({ ok: false, error: 'server_error' });
        }
    };
}

io.use(authenticateSocket);
io.on('connection', (socket) => {
    registerPresence(socket);
    socket.on('message:send', handleEvent(socket, sendMessage));
    socket.on('typing', handleEvent(socket, sendTyping));
});

const port = Number(process.env.JOBLINK_SOCKET_PORT || 3000);
httpServer.listen(port, '127.0.0.1', () => {
    process.stdout.write(`Socket.IO đang nghe tại http://127.0.0.1:${httpServer.address().port}\n`);
});
