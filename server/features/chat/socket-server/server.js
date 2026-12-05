'use strict';

const { createServer } = require('node:http');
const { createHmac, createPublicKey, timingSafeEqual, verify } = require('node:crypto');
const { Server } = require('socket.io');
const mysql = require('mysql2/promise');

const chatRoles = ['candidate', 'recruiter', 'admin'];
const socketSecret = process.env.JOBLINK_SOCKET_SECRET ?? '';
const moderationUrl = process.env.JOBLINK_MODERATION_URL || 'http://127.0.0.1/joblink/server/api.php?a=moderate_chat';
const moderationTimeout = 16000;
const moderationResultTtl = 120000;
const moderationCacheLimit = 512;
const moderationCache = new Map();
const warningLimit = 3;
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

const messageFields = 'CAST(id AS CHAR) AS id, from_id, to_id, text, ts, sig, recalled, violation_number';

async function checkSender(db, message, lockRows = false) {
    const sender = await chatSender(db, message.from_id, message.to_id, lockRows);
    if (!sender) {
        return 'peer_unavailable';
    }
    if (!verifySignature(sender.pubkey, message)) {
        return 'invalid_signature';
    }
    return null;
}

async function findSentMessage(db, { from_id: fromId, to_id: toId, ts, sig }) {
    const [[existing]] = await db.execute(
        `SELECT ${messageFields} FROM messages WHERE from_id = ? AND to_id = ? AND ts = ? AND sig = ?`,
        [fromId, toId, ts, sig]
    );
    return existing;
}

async function requestChatModeration(text) {
    const body = JSON.stringify({ text });
    const time = String(Math.floor(Date.now() / 1000));
    const signature = createHmac('sha256', socketSecret).update(`chat-moderation|${time}|${body}`).digest('hex');
    try {
        const response = await fetch(moderationUrl, {
            method: 'POST', body, signal: AbortSignal.timeout(moderationTimeout), redirect: 'error',
            headers: {
                'Content-Type': 'application/json', 'X-JobLink-Moderation-Time': time,
                'X-JobLink-Moderation-Signature': signature,
            },
        });
        if (!response.ok) return null;
        const result = await response.json();
        return typeof result?.sensitive === 'boolean' ? result.sensitive : null;
    } catch (error) {
        console.error('Không thể rà soát tin nhắn:', error.code ?? error.name);
        return null;
    }
}

function checkChatContent(fromId, text) {
    // Giới hạn theo người gửi để tránh suy đoán nội dung của tài khoản khác qua thời gian phản hồi.
    const key = createHmac('sha256', socketSecret).update(`chat-verdict|${fromId}|`).update(text).digest('hex');
    const cached = moderationCache.get(key);
    if (cached && cached.expires > Date.now()) return cached.result;

    moderationCache.delete(key);
    if (moderationCache.size >= moderationCacheLimit) moderationCache.delete(moderationCache.keys().next().value);
    const entry = { expires: Date.now() + moderationTimeout };
    entry.result = requestChatModeration(text).then((sensitive) => {
        if (moderationCache.get(key) !== entry) return sensitive;
        if (sensitive === null) moderationCache.delete(key);
        else entry.expires = Date.now() + moderationResultTtl;
        return sensitive;
    });
    moderationCache.set(key, entry);
    return entry.result;
}

async function nextViolationNumber(db, fromId) {
    const [[{ last }]] = await db.execute('SELECT MAX(violation_number) AS last FROM messages WHERE from_id = ?', [fromId]);
    return Number(last) + 1;
}

async function insertMessage(db, message, sensitive) {
    const error = await checkSender(db, message, true);
    if (error) return { error };
    const existing = await findSentMessage(db, message);
    if (existing) {
        return { message: existing, inserted: false };
    }
    const { from_id: fromId, to_id: toId, text, ts, sig } = message;
    // Khóa tài khoản người gửi trong giao dịch để các lần vi phạm có thứ tự duy nhất.
    const violationNumber = sensitive ? await nextViolationNumber(db, fromId) : null;
    const [result] = await db.execute(
        'INSERT INTO messages (from_id, to_id, text, ts, sig, violation_number) VALUES (?, ?, ?, ?, ?, ?)',
        [fromId, toId, text, ts, sig, violationNumber]
    );
    return { message: { ...message, id: String(result.insertId), recalled: 0, violation_number: violationNumber }, inserted: true };
}

async function storeMessage(message, sensitive) {
    const db = await pool.getConnection();
    try {
        await db.beginTransaction();
        const result = await insertMessage(db, message, sensitive);
        await db.commit();
        return result;
    } catch (error) {
        await db.rollback();
        throw error;
    } finally {
        db.release();
    }
}

function publicMessage(message, own) {
    const recalled = Boolean(message.recalled);
    const masked = message.violation_number !== null;
    return {
        id: message.id, from_id: message.from_id, to_id: message.to_id, ts: Number(message.ts), recalled, masked,
        text: recalled ? null : (masked ? '****' : message.text),
        sig: recalled || masked ? null : message.sig,
        violation_number: own ? message.violation_number : null,
    };
}

function publishMessage(event, message) {
    io.to(userRoom(message.from_id)).emit(event, publicMessage(message, true));
    io.to(userRoom(message.to_id)).emit(event, publicMessage(message, false));
}

async function sendMessage(socket, payload) {
    const fromId = socket.data.account.userId;
    if (!validMessage(payload, fromId)) {
        return { ok: false, error: 'invalid_message' };
    }
    const { to_id: toId, text, ts, sig } = payload;
    const message = { from_id: fromId, to_id: toId, text, ts, sig };
    const error = await checkSender(pool, message);
    if (error) return { ok: false, error };
    const existing = await findSentMessage(pool, message);
    if (existing) return { ok: true, message: publicMessage(existing, true) };

    const sensitive = await checkChatContent(fromId, text);
    if (sensitive === null) return { ok: false, error: 'moderation_unavailable' };
    const result = await storeMessage(message, sensitive);
    if (result.error) {
        return { ok: false, error: result.error };
    }

    if (result.inserted) {
        publishMessage('message:new', result.message);
        if (result.message.violation_number > warningLimit) io.to(roleRoom('admin')).emit('moderation:report');
    }
    return { ok: true, message: publicMessage(result.message, true) };
}

function validMessageId(id) {
    return typeof id === 'string' && /^[1-9]\d{0,19}$/.test(id) &&
        (id.length < 20 || id <= '18446744073709551615');
}

async function recallMessage(socket, payload) {
    const id = payload?.message_id;
    if (!validMessageId(id)) return { ok: false, error: 'invalid_message' };
    const fromId = socket.data.account.userId;
    const [updated] = await pool.execute(
        `UPDATE messages m JOIN users u ON u.id = m.from_id
         SET m.recalled = 1, m.text = IF(m.violation_number IS NULL, '', m.text)
         WHERE m.id = CAST(? AS UNSIGNED) AND m.from_id = ? AND m.recalled = 0 AND u.locked = 0`,
        [id, fromId]
    );
    const [[message]] = await pool.execute(
        `SELECT ${messageFields} FROM messages WHERE id = CAST(? AS UNSIGNED) AND from_id = ? AND recalled = 1`,
        [id, fromId]
    );
    if (!message) return { ok: false, error: 'message_unavailable' };
    if (updated.affectedRows) publishMessage('message:recalled', message);
    return { ok: true, message: publicMessage(message, true) };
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
    socket.on('message:recall', handleEvent(socket, recallMessage));
    socket.on('typing', handleEvent(socket, sendTyping));
});

const port = Number(process.env.JOBLINK_SOCKET_PORT || 3000);
httpServer.listen(port, '127.0.0.1', () => {
    process.stdout.write(`Socket.IO đang nghe tại http://127.0.0.1:${httpServer.address().port}\n`);
});
