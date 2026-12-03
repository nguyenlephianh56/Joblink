import { useEffect, useRef, useState } from 'react';
import HomeIcon from '../jobs/HomeIcon.jsx';
import { isChatTextValid } from './chatCrypto.js';
import { useChat } from './ChatProvider.jsx';

function sendErrorText(error) {
  switch (error.message) {
    case 'invalid_message': return 'invalidMessage';
    case 'invalid_signature': return 'rejectedSignature';
    case 'peer_unavailable': return 'peerUnavailable';
    default: return 'sendError';
  }
}

export default function MessageComposer({ peerId, text }) {
  const { sendMessage, sendTyping, status, retry } = useChat();
  const [draft, setDraft] = useState('');
  const [error, setError] = useState(null);
  const [sending, setSending] = useState(false);
  const timer = useRef(null);
  const lastSentTyping = useRef(0);

  useEffect(() => () => {
    clearTimeout(timer.current);
    if (lastSentTyping.current) sendTyping(peerId, false);
  }, [peerId, sendTyping]);

  function stopTyping() {
    clearTimeout(timer.current);
    if (lastSentTyping.current) sendTyping(peerId, false);
    lastSentTyping.current = 0;
  }

  function updateDraft(value) {
    setDraft(value);
    setError(null);
    if (!value.trim() || status !== 'ready') return stopTyping();
    if (Date.now() - lastSentTyping.current >= 1000) {
      sendTyping(peerId, true);
      lastSentTyping.current = Date.now();
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(stopTyping, 1600);
  }

  async function submit(event) {
    event.preventDefault();
    const value = draft.trim();
    if (sending || status !== 'ready' || !value) return;
    if (!isChatTextValid(value)) return setError('invalidMessage');
    setSending(true);
    setError(null);
    stopTyping();
    try {
      await sendMessage(peerId, value);
      setDraft((current) => current === draft ? '' : current);
    } catch (failure) {
      setError(sendErrorText(failure));
    } finally {
      setSending(false);
    }
  }

  const copy = text.chatPage;
  return (
    <form onSubmit={submit} className="grid gap-2 border-t border-brand-line bg-white px-3 py-3 sm:px-4">
      {error && <p role="alert" className="text-xs text-red-800">{copy[error]} {error === 'rejectedSignature' && <button type="button" onClick={() => { retry(); setError(null); }} className="cursor-pointer font-semibold underline">{text.retry}</button>}</p>}
      <div className="flex items-end gap-2">
        <textarea rows={1} aria-label={copy.compose} placeholder={copy.compose} value={draft} onChange={(event) => updateDraft(event.target.value)} onBlur={stopTyping}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return;
            event.preventDefault();
            event.currentTarget.form.requestSubmit();
          }}
          className="min-h-11 min-w-0 flex-1 resize-none rounded-xl bg-brand-background px-3 py-3 text-sm placeholder:text-brand-muted" />
        <button type="submit" disabled={sending || status !== 'ready' || !draft.trim()} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-brand-blue px-3 text-sm font-semibold hover:bg-brand-blue-hover disabled:cursor-not-allowed disabled:opacity-60">
          <HomeIcon name="send" size={17} />{sending ? copy.sending : copy.send}
        </button>
      </div>
    </form>
  );
}
