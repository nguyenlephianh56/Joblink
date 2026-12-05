import { io } from 'socket.io-client';
import { ApiError, requestApi } from '../../shared/api.js';
import { getChatKeys } from './chatCrypto.js';

const socketUrl = import.meta.env.VITE_JOBLINK_SOCKET_URL || 'http://127.0.0.1:3000';

export function connectChat(userId, events) {
  const controller = new AbortController();
  const { signal } = controller;
  let directory;
  let directoryRequest;
  let signingKey;
  let socket;

  function refreshDirectory() {
    directoryRequest ??= requestApi('users', { signal }).then((result) => {
      if (!Array.isArray(result.users) || Number(result.socket_token?.split('.')[0]) !== userId) {
        throw new ApiError(401);
      }
      directory = result;
      if (!signal.aborted) events.onPeers(result.users);
      return result;
    }).finally(() => { directoryRequest = null; });
    return directoryRequest;
  }

  function fail(error, state = 'error') {
    if (signal.aborted) return;
    if (error instanceof ApiError && [401, 403].includes(error.status)) events.onSessionChanged();
    events.onStatus(state);
  }

  async function authenticate(callback) {
    try {
      if (directory.socket_expires * 1000 <= Date.now() + 30_000) await refreshDirectory();
      if (!signal.aborted) callback({ token: directory.socket_token });
    } catch (error) {
      socket.disconnect();
      fail(error);
    }
  }

  function startSocket() {
    socket = io(socketUrl, { auth: authenticate, autoConnect: false, reconnectionAttempts: 4 });
    socket.on('connect', events.onConnect);
    socket.on('presence:snapshot', ({ user_ids }) => events.onOnlineUsers(user_ids));
    socket.on('presence:update', events.onPresence);
    socket.on('typing', events.onTyping);
    socket.on('message:new', events.onMessage);
    socket.on('message:recalled', events.onRecall);
    socket.on('moderation:report', events.onReport);
    socket.on('connect_error', () => events.onStatus(socket.active ? 'reconnecting' : 'error'));
    socket.io.on('reconnect_failed', () => events.onStatus('error'));
    socket.on('disconnect', (reason) => {
      events.onOnlineUsers([]);
      events.onStatus('reconnecting');
      if (reason === 'io server disconnect') socket.connect();
    });
    socket.connect();
  }

  async function start() {
    if (!globalThis.crypto?.subtle) return fail(null, 'unsupported');
    try {
      await refreshDirectory();
      if (signal.aborted) return;
      const keys = await getChatKeys(userId);
      if (signal.aborted) return;
      await requestApi('set_key', {
        signal, method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pubkey: keys.pubkey }),
      });
      if (signal.aborted) return;
      signingKey = keys.signingKey;
      events.onPublicKey(keys.pubkey);
      startSocket();
    } catch (error) {
      fail(error);
    }
  }

  start();
  return {
    get socket() { return socket; },
    get signingKey() { return signingKey; },
    refreshPeers() {
      // Tránh tải lại danh bạ cho từng tin nhắn trong một loạt tin đến.
      if (signal.aborted) return;
      refreshDirectory().catch((error) => {
        if (error instanceof ApiError && [401, 403].includes(error.status)) fail(error);
      });
    },
    close() {
      controller.abort();
      socket?.removeAllListeners();
      socket?.io.off('reconnect_failed');
      socket?.disconnect();
    },
  };
}
