import { createContext, useCallback, useContext, useEffect, useEffectEvent, useRef, useState } from 'react';
import { ApiError, requestApi } from '../../shared/api.js';
import { isChatTextValid, signChatMessage } from './chatCrypto.js';
import { connectChat } from './connectChat.js';
import { useSystemMessages } from './useSystemMessages.js';

const ChatContext = createContext(null);
const closedWidget = { open: false, peerId: null };
const emptyMessages = [];

function readMessage(message) {
  return {
    ...message, from_id: Number(message.from_id), to_id: Number(message.to_id), ts: Number(message.ts),
    recalled: Number(message.recalled) === 1, masked: Number(message.masked) === 1,
  };
}

function mergeMessages(previous, incoming) {
  const byId = new Map(previous.map((message) => [message.id, message]));
  for (const message of incoming) {
    const previousMessage = byId.get(message.id);
    if (!previousMessage || (!previousMessage.recalled && Number(message.recalled) === 1)) {
      byId.set(message.id, readMessage(message));
    }
  }
  return [...byId.values()].sort((left, right) => left.id.length - right.id.length || left.id.localeCompare(right.id));
}

export function useChat() {
  return useContext(ChatContext);
}

export function ChatProvider({ userId, role, isFullPage, peerId, refreshSession, children }) {
  const [widget, setWidget] = useState(closedWidget);
  const [peers, setPeers] = useState(null);
  const [online, setOnline] = useState(new Set());
  const [typing, setTyping] = useState({});
  const [messages, setMessages] = useState({});
  const [unread, setUnread] = useState({});
  const [cvSummaries, setCvSummaries] = useState({});
  const [status, setStatus] = useState('starting');
  const [connectionCount, setConnectionCount] = useState(0);
  const [reportVersion, setReportVersion] = useState(0);
  const [seenReportVersion, setSeenReportVersion] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [publicKey, setPublicKey] = useState(null);
  const connection = useRef(null);
  const unsent = useRef(new Map());
  const activePeer = isFullPage ? peerId : widget.peerId;
  const notifySessionChange = useEffectEvent(refreshSession);
  const canReadSystemMessages = role === 'recruiter' || role === 'admin';
  const systemInbox = useSystemMessages(Boolean(userId && canReadSystemMessages), activePeer === 'system', refreshSession);

  const addMessages = useCallback((id, incoming) => {
    setMessages((current) => ({ ...current, [id]: mergeMessages(current[id] ?? emptyMessages, incoming) }));
  }, []);

  const observeMessage = useEffectEvent((message) => {
    const from = Number(message.from_id);
    const id = from === userId ? Number(message.to_id) : from;
    addMessages(id, [message]);
    if (from !== userId && (activePeer !== id || document.hidden)) {
      setUnread((current) => ({ ...current, [id]: (current[id] ?? 0) + 1 }));
    }
  });

  useEffect(() => {
    if (!userId) return;
    const typingTimers = new Map();
    function showTyping({ from_id: id, typing: isTyping }) {
      clearTimeout(typingTimers.get(id));
      setTyping((current) => ({ ...current, [id]: isTyping }));
      if (isTyping) typingTimers.set(id, setTimeout(() => showTyping({ from_id: id, typing: false }), 3500));
      else typingTimers.delete(id);
    }

    const client = connectChat(userId, {
      onStatus: setStatus,
      onPeers: setPeers,
      onSessionChanged: () => notifySessionChange(),
      onPublicKey: setPublicKey,
      onMessage: (message) => observeMessage(message),
      onRecall: (message) => {
        const id = Number(message.from_id) === userId ? Number(message.to_id) : Number(message.from_id);
        addMessages(id, [message]);
      },
      onReport: () => setReportVersion((version) => version + 1),
      onOnlineUsers: (ids) => setOnline(new Set(ids)),
      onTyping: showTyping,
      onConnect: () => {
        // Khi bị ngắt mạng, trình duyệt có thể bỏ lỡ sự kiện thu hồi.
        setMessages({});
        setStatus('ready');
        setConnectionCount((count) => count + 1);
      },
      onPresence: ({ user_id: id, online: isOnline }) => {
        setOnline((current) => {
          const next = new Set(current);
          if (isOnline) next.add(id);
          else next.delete(id);
          return next;
        });
        if (isOnline) client.refreshPeers();
        else showTyping({ from_id: id, typing: false });
      },
    });
    connection.current = client;
    return () => {
      client.close();
      connection.current = null;
      typingTimers.forEach((timer) => clearTimeout(timer));
    };
  }, [userId, attempt, addMessages]);

  useEffect(() => {
    if (isFullPage) setWidget(closedWidget);
  }, [isFullPage]);

  useEffect(() => {
    if (!activePeer || activePeer === 'system') return;
    function markRead() {
      if (!document.hidden) setUnread((current) => current[activePeer] ? { ...current, [activePeer]: 0 } : current);
    }
    markRead();
    document.addEventListener('visibilitychange', markRead);
    return () => document.removeEventListener('visibilitychange', markRead);
  }, [activePeer]);

  const refreshPeers = useCallback(() => connection.current?.refreshPeers(), []);
  const sendTyping = useCallback((id, isTyping) => {
    const socket = connection.current?.socket;
    if (socket?.connected) socket.volatile.emit('typing', { to_id: id, typing: isTyping });
  }, []);

  async function sendMessage(id, text) {
    if (!isChatTextValid(text)) throw new Error('invalid_message');
    const client = connection.current;
    const socket = client?.socket;
    if (!socket?.connected) throw new Error('disconnected');

    let packet = unsent.current.get(id);
    if (packet?.text !== text) {
      packet = await signChatMessage({ from_id: userId, to_id: id, text, ts: Date.now() }, client.signingKey);
      unsent.current.set(id, packet);
    }
    if (!socket.connected) throw new Error('disconnected');
    // Gửi lại đúng gói đã ký nếu lần trước chưa nhận được xác nhận.
    const reply = await socket.timeout(20000).emitWithAck('message:send', packet);
    if (!reply?.ok) throw new Error(reply?.error || 'server_error');
    unsent.current.delete(id);
    addMessages(id, [reply.message]);
  }

  async function recallMessage(messageId) {
    const socket = connection.current?.socket;
    if (!socket?.connected) throw new Error('disconnected');
    const reply = await socket.timeout(8000).emitWithAck('message:recall', { message_id: messageId });
    if (!reply?.ok) throw new Error(reply?.error || 'server_error');
    addMessages(Number(reply.message.to_id), [reply.message]);
  }

  function retry() {
    setStatus('starting');
    setOnline(new Set());
    setTyping({});
    setAttempt((current) => current + 1);
  }

  const value = userId ? {
    userId, role, widget, peers, online, typing, messages, unread, status, publicKey, cvSummaries, systemInbox, canReadSystemMessages,
    updateCvSummary: (id, summary) => setCvSummaries((current) => ({ ...current, [id]: summary })),
    openWidget: (id = null) => setWidget({ open: true, peerId: id }),
    closeWidget: () => setWidget(closedWidget),
    reportVersion, hasNewReport: reportVersion > seenReportVersion,
    markReportsSeen: () => setSeenReportVersion(reportVersion),
    addMessages, connectionCount, refreshPeers, refreshSession, sendMessage, recallMessage, sendTyping, retry,
  } : null;

  return <ChatContext value={value}>{children}</ChatContext>;
}

export function useChatHistory(peerId) {
  const { addMessages, connectionCount, refreshSession } = useChat();
  const [status, setStatus] = useState('loading');
  const [attempt, setAttempt] = useState(0);
  const notifySessionChange = useEffectEvent(refreshSession);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setStatus('loading');
    requestApi('history', { query: { user_id: peerId }, signal }).then(({ messages }) => {
      if (signal.aborted) return;
      addMessages(peerId, messages);
      setStatus('ready');
    }).catch((error) => {
      if (signal.aborted) return;
      if (error instanceof ApiError && [401, 403].includes(error.status)) notifySessionChange();
      setStatus('error');
    });
    return () => controller.abort();
  }, [peerId, addMessages, connectionCount, attempt]);

  return { status, retry: () => setAttempt((current) => current + 1) };
}
