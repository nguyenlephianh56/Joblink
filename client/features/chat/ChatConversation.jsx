import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import RetryNotice from '../../shared/RetryNotice.jsx';
import HomeIcon from '../jobs/HomeIcon.jsx';
import { verifyChatMessage } from './chatCrypto.js';
import { useChat, useChatHistory } from './ChatProvider.jsx';
import MessageComposer from './MessageComposer.jsx';

const noMessages = [];
export const chatIconButton = 'grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-brand-background text-brand-link hover:bg-brand-tint';

export function ChatAvatar({ peer, isOnline }) {
  const initials = Array.from(peer.username).slice(0, 2).join('').toUpperCase();
  return (
    <span aria-hidden="true" className="relative grid size-11 shrink-0 place-items-center rounded-full bg-brand-tint text-sm font-bold text-brand-link">
      {initials}
      {isOnline && <span className="absolute right-0 bottom-0 size-3 rounded-full border-2 border-white bg-emerald-500" />}
    </span>
  );
}

export function ChatConnectionNotice({ text }) {
  const { status, retry } = useChat();
  if (status === 'ready') return null;
  const chatText = text.chatPage;
  if (status === 'error') return <RetryNotice message={chatText.error} onRetry={retry} retryLabel={text.retry} />;
  return <p role="status" className="text-sm text-brand-muted">{chatText[status]}</p>;
}

export function ChatTime({ ts, language, detailed = false }) {
  const date = new Date(ts);
  if (Number.isNaN(date.valueOf())) return null;
  const sameDay = date.toDateString() === new Date().toDateString();
  const option = !sameDay && !detailed ? { dateStyle: 'short' } : { timeStyle: 'short' };
  if (!sameDay && detailed) option.dateStyle = 'short';
  return <time dateTime={date.toISOString()}>{new Intl.DateTimeFormat(language, option).format(date)}</time>;
}

function ChatBubble({ message, own, pubkey, text, language }) {
  const { refreshPeers } = useChat();
  const [signature, setSignature] = useState(null);
  useEffect(() => {
    let active = true;
    verifyChatMessage(message, pubkey).then((status) => {
      if (!active) return;
      setSignature({ pubkey, status });
      if (!own && status !== 'verified') refreshPeers();
    });
    return () => { active = false; };
  }, [message, pubkey, own, refreshPeers]);

  const verified = signature && signature.pubkey === pubkey ? signature.status : 'verifying';
  const signatureColor = { verified: 'text-emerald-950', invalid: 'font-semibold text-red-900' }[verified] ?? '';
  return (
    <li className={`w-fit max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${own ? 'self-end rounded-br-sm bg-brand-blue' : 'self-start rounded-bl-sm bg-brand-tint'}`}>
      <p className="leading-relaxed wrap-anywhere whitespace-pre-wrap">{message.text}</p>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] text-brand-navy/80">
        <span className={`inline-flex items-center gap-1 ${signatureColor}`}>
          {verified === 'verified' && <HomeIcon name="check" size={13} />}{text.chatPage[verified]}
        </span>
        <ChatTime ts={message.ts} language={language} detailed />
      </div>
    </li>
  );
}

function CvAnalysis({ summary, text, onClose }) {
  return (
    <article className="mt-4 rounded-xl border border-brand-line bg-white p-4" aria-label={text.analyzeCv} aria-live="polite">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold">{text.analyzeCv}</h3>
          <p className="mt-1 text-xs font-medium text-brand-link">{text.privateAnalysis}</p>
        </div>
        <button type="button" onClick={onClose} aria-label={text.closeAnalysis} className={chatIconButton}><HomeIcon name="close" size={16} /></button>
      </div>
      <dl className="grid gap-3 text-sm">
        {['education', 'skills', 'experience'].map((field) => (
          <div key={field}>
            <dt className="font-medium">{text[field]}</dt>
            <dd className="mt-1 text-brand-muted">
              {summary[field].length > 0 ? (
                <ul className="list-disc space-y-1 pl-5 wrap-anywhere">{summary[field].map((item, index) => <li key={index}>{item}</li>)}</ul>
              ) : text.noCvInformation}
            </dd>
          </div>
        ))}
      </dl>
    </article>
  );
}

function ConversationHistory({ peer, text, language }) {
  const { userId, role, messages, typing, publicKey, cvSummaries, updateCvSummary } = useChat();
  const history = useChatHistory(peer.id);
  const items = messages[peer.id] ?? noMessages;
  const summary = role === 'recruiter' ? cvSummaries[peer.id] : null;
  const isTyping = Boolean(typing[peer.id]);
  const scrollArea = useRef(null);
  const followMessages = useRef(true);

  useLayoutEffect(() => {
    const area = scrollArea.current;
    if (followMessages.current) area.scrollTop = area.scrollHeight;
  }, [items, isTyping, summary]);

  return (
    <div ref={scrollArea} onScroll={(event) => {
      const { scrollHeight, scrollTop, clientHeight } = event.currentTarget;
      followMessages.current = scrollHeight - scrollTop - clientHeight < 80;
    }} className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-[#fbfdff] p-4 sm:p-6">
      {history.status === 'error' && <RetryNotice message={text.chatPage.historyError} onRetry={history.retry} retryLabel={text.retry} />}
      {!items.length && !summary && history.status !== 'error' && (
        <p role="status" className="py-8 text-center text-sm text-brand-muted">{text.chatPage[history.status === 'loading' ? 'historyLoading' : 'noMessages']}</p>
      )}
      <ol role="log" aria-label={text.messages} className="flex flex-col gap-3">
        {items.map((message) => {
          const own = message.from_id === userId;
          return <ChatBubble key={message.id} message={message} own={own} pubkey={own ? publicKey : peer.pubkey} text={text} language={language} />;
        })}
      </ol>
      {summary && <CvAnalysis summary={summary} text={text.chatPage} onClose={() => updateCvSummary(peer.id, null)} />}
      {isTyping && (
        <p role="status" className="mt-3 flex items-center gap-2 text-xs text-brand-muted">
          <span className="flex items-center gap-1" aria-hidden="true"><i className="size-1.5 rounded-full bg-brand-muted/70" /><i className="size-1.5 rounded-full bg-brand-muted/50" /><i className="size-1.5 rounded-full bg-brand-muted/30" /></span>{text.chatPage.typing}
        </p>
      )}
    </div>
  );
}

export default function ChatConversation({ peer, text, language, back, close }) {
  const { online, status } = useChat();
  const isOnline = online.has(peer.id);
  const copy = text.chatPage;

  return (
    <section aria-label={peer.username} className="flex min-h-0 min-w-0 flex-1 flex-col">
      <header className="flex min-h-18 items-center gap-3 border-b border-brand-line px-3 py-3 sm:px-5">
        {back && <button type="button" onClick={back} aria-label={copy.back} className={`${chatIconButton} ${close ? '' : 'md:hidden'}`}><span className="rotate-180"><HomeIcon name="arrow" /></span></button>}
        <ChatAvatar peer={peer} isOnline={isOnline} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-semibold">{peer.username}</h2>
          <p className={`mt-1 text-xs ${isOnline ? 'text-emerald-700' : 'text-brand-muted'}`}>{isOnline ? copy.online : copy.offline}</p>
        </div>
        {close && <button type="button" aria-label={copy.close} className={chatIconButton} onClick={close}><HomeIcon name="close" /></button>}
      </header>
      {status !== 'ready' && <div className="border-b border-brand-line p-3"><ChatConnectionNotice text={text} /></div>}
      <ConversationHistory peer={peer} text={text} language={language} />
      <MessageComposer peerId={peer.id} text={text} language={language} />
    </section>
  );
}
