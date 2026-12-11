import { useEffect, useRef, useState } from 'react';
import HomeIcon from '../jobs/HomeIcon.jsx';
import ChatConversation, { ChatAvatar, ChatConnectionNotice, chatIconButton, chatMessageText, ChatTime } from './ChatConversation.jsx';
import { useChat } from './ChatProvider.jsx';
import SystemConversation, { SystemContact } from './SystemMessages.jsx';

function contactName(value) {
  return value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replaceAll('đ', 'd');
}

function ContactRow({ peer, selected, text, language, onSelect }) {
  const { userId, online, messages, unread } = useChat();
  const recent = messages[peer.id]?.at(-1);
  const count = unread[peer.id] ?? 0;
  const isOnline = online.has(peer.id);
  return (
    <li>
      <button type="button" aria-current={selected ? 'true' : undefined} onClick={() => onSelect(peer.id)}
        className={`grid min-h-18 w-full cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-l-2 px-4 py-3 text-left outline-offset-[-2px] transition-colors ${selected ? 'border-brand-blue bg-brand-tint/60' : 'border-transparent hover:bg-brand-background'}`}>
        <ChatAvatar peer={peer} isOnline={isOnline} />
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold">{peer.username}</span>
          <span className={`mt-1 block truncate text-xs ${count ? 'font-semibold text-brand-link' : 'text-brand-muted'}`}>
            {recent ? chatMessageText(recent, recent.from_id === userId, text.chatPage) : text.chatPage[isOnline ? 'online' : 'offline']}
          </span>
        </span>
        <span className="flex flex-col items-end gap-1 text-[11px] whitespace-nowrap text-brand-muted">
          {recent && <ChatTime ts={recent.ts} language={language} />}
          {count > 0 && <span className="rounded-full bg-brand-link px-1.5 py-0.5 font-semibold text-brand-link-contrast" aria-label={`${count} ${text.chatPage.unread}`}>{Math.min(count, 99)}{count > 99 && '+'}</span>}
        </span>
      </button>
    </li>
  );
}

function ContactList({ selected, text, language, onSelect, onClose, className = '' }) {
  const { peers, messages, status, canReadSystemMessages } = useChat();
  const [search, setSearch] = useState('');
  const copy = text.chatPage;
  const query = contactName(search.trim());
  const showSystem = canReadSystemMessages && contactName(copy.system).includes(query);
  const results = peers?.filter((peer) => contactName(peer.username).includes(query)) ?? [];
  results.sort((left, right) => (messages[right.id]?.at(-1)?.ts ?? 0) - (messages[left.id]?.at(-1)?.ts ?? 0));
  const Title = onClose ? 'h2' : 'h1';

  return (
    <aside aria-label={text.messages} className={`flex min-h-0 min-w-0 flex-col bg-brand-surface ${className}`}>
      <div className="flex items-center justify-between gap-3 px-4 pt-5 pb-4 sm:px-5">
        <Title className="font-serif text-3xl font-semibold tracking-tight">{text.messages}</Title>
        {onClose && <button type="button" aria-label={copy.close} className={chatIconButton} onClick={onClose}><HomeIcon name="close" /></button>}
      </div>
      <label className="mx-4 mb-3 flex min-h-11 items-center gap-2 rounded-xl bg-brand-background px-3 text-brand-muted focus-within:ring-2 focus-within:ring-brand-blue sm:mx-5">
        <HomeIcon name="search" size={17} />
        <input type="search" aria-label={copy.search} placeholder={copy.search} value={search} onChange={(event) => setSearch(event.target.value)} className="w-full min-w-0 rounded-sm py-2 text-sm text-brand-ink placeholder:text-brand-muted" />
      </label>
      {!peers && <div className="px-4 py-3"><ChatConnectionNotice text={text} /></div>}
      {peers && !showSystem && results.length === 0 && <p role="status" className="px-5 py-4 text-sm text-brand-muted">{query ? copy.noResults : copy.noPeers}</p>}
      <ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {showSystem && <SystemContact selected={selected === 'system'} text={text} onSelect={onSelect} />}
        {results.map((peer) => <ContactRow key={peer.id} peer={peer} selected={peer.id === selected} text={text} language={language} onSelect={onSelect} />)}
      </ul>
      {peers && status !== 'ready' && !selected && <div className="px-4 pb-4"><ChatConnectionNotice text={text} /></div>}
      {onClose && (
        <a href="#/messages" onClick={onClose} className="mx-4 mb-2 flex min-h-11 items-center justify-center gap-2 border-t border-brand-line text-sm font-semibold text-brand-link hover:underline hover:underline-offset-4">
          {copy.seeAll}<HomeIcon name="arrow" size={17} />
        </a>
      )}
    </aside>
  );
}

function OpenConversation({ peerId, text, language, back, close }) {
  const { peers, status, canReadSystemMessages } = useChat();
  if (peerId === 'system' && canReadSystemMessages) return <SystemConversation text={text} language={language} back={back} close={close} />;
  const peer = peers?.find(({ id }) => id === peerId);
  if (peer) return <ChatConversation key={peerId} peer={peer} text={text} language={language} back={back} close={close} />;

  return (
    <div className="relative grid min-h-0 flex-1 place-items-center bg-brand-background p-6">
      {peerId && <button type="button" onClick={back} aria-label={text.chatPage.back} className={`${chatIconButton} absolute top-3 left-3`}><span className="rotate-180"><HomeIcon name="arrow" /></span></button>}
      {close && <button type="button" onClick={close} aria-label={text.chatPage.close} className={`${chatIconButton} absolute top-3 right-3`}><HomeIcon name="close" /></button>}
      <div className="grid max-w-xs justify-items-center gap-3 text-center text-sm text-brand-muted">
        <span className="grid size-14 place-items-center rounded-full bg-brand-tint text-brand-link"><HomeIcon name="chat" size={25} /></span>
        {peerId && !peers ? <ChatConnectionNotice text={text} /> : <p>{text.chatPage[peerId ? 'unavailable' : 'select']}</p>}
        {peerId && peers && status !== 'ready' && <ChatConnectionNotice text={text} />}
      </div>
    </div>
  );
}

function navigateToConversation(id) {
  window.location.hash = id ? `/messages/${id}` : '/messages';
}

export default function ChatPage({ peerId, text, language }) {
  return (
    <div className="grid h-[max(420px,calc(100dvh-8rem))] min-w-0 grid-cols-1 overflow-hidden rounded-[18px] border border-brand-line bg-brand-surface shadow-[0_12px_36px_rgba(11,37,64,0.06)] md:h-[max(470px,calc(100dvh-11rem))] md:grid-cols-[minmax(15rem,21rem)_minmax(0,1fr)]">
      <ContactList selected={peerId} text={text} language={language} onSelect={navigateToConversation} className={peerId ? 'max-md:hidden md:border-r md:border-brand-line' : 'md:border-r md:border-brand-line'} />
      <div className={peerId ? 'flex min-h-0 min-w-0' : 'hidden min-h-0 min-w-0 md:flex'}>
        <OpenConversation peerId={peerId} text={text} language={language} back={() => navigateToConversation(null)} />
      </div>
    </div>
  );
}

export function ChatWidget({ text, language }) {
  const chat = useChat();
  const open = chat?.widget.open;
  const panel = useRef(null);
  const launcher = useRef(null);

  useEffect(() => {
    if (open) panel.current?.focus();
  }, [open]);

  if (!chat) return null;
  const { widget, unread, systemInbox, openWidget, closeWidget } = chat;
  const count = Object.values(unread).reduce((total, current) => total + current, systemInbox.unread);
  if (!open) return (
    <button ref={launcher} type="button" aria-label={`${text.chatPage.open}${count ? ` (${count} ${text.chatPage.unread})` : ''}`} onClick={() => openWidget()}
      className="fixed right-4 bottom-4 z-40 grid size-15 cursor-pointer place-items-center rounded-full bg-brand-blue text-brand-navy shadow-[0_12px_30px_rgba(38,110,160,.35)] transition-transform hover:-translate-y-1 motion-reduce:transform-none sm:right-7 sm:bottom-7">
      <HomeIcon name="chat" size={27} />
      {count > 0 && <span aria-hidden="true" className="absolute -top-1 -right-1 min-w-6 rounded-full border-2 border-brand-surface bg-red-700 px-1 text-[11px] font-bold leading-5 text-white">{count > 99 ? '99+' : count}</span>}
    </button>
  );

  function close() {
    closeWidget();
    requestAnimationFrame(() => launcher.current?.focus());
  }

  return (
    <section ref={panel} tabIndex={-1} aria-label={text.messages} onKeyDown={(event) => {
      if (event.key === 'Escape' && !event.nativeEvent.isComposing) close();
    }} className="fixed right-3 bottom-3 left-3 z-40 flex h-[min(520px,calc(100dvh-5rem))] flex-col overflow-hidden rounded-[18px] border border-brand-line bg-brand-surface shadow-[0_20px_65px_rgba(11,37,64,.18)] focus:outline-none sm:right-7 sm:bottom-7 sm:left-auto sm:w-90">
      {widget.peerId ? (
        <OpenConversation peerId={widget.peerId} text={text} language={language} back={() => openWidget()} close={close} />
      ) : (
        <ContactList text={text} language={language} onSelect={openWidget} onClose={close} className="flex-1" />
      )}
    </section>
  );
}

export function AdminChatReportNotice({ page, text }) {
  const chat = useChat();
  if (chat?.role !== 'admin' || !chat.hasNewReport || page === 'admin/chat-reports') return null;
  return (
    <div className="mx-auto mt-3 flex max-w-320 flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
      <p role="status">{text.chatPage.newReport}</p>
      <a className="font-semibold underline underline-offset-4" href="#/admin/chat-reports">{text.chatPage.reviewReports}</a>
    </div>
  );
}
