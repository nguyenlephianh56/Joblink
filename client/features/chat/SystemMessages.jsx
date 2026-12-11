import RetryNotice from '../../shared/RetryNotice.jsx';
import ServerTime from '../../shared/ServerTime.jsx';
import HomeIcon from '../jobs/HomeIcon.jsx';
import { chatIconButton } from './ChatConversation.jsx';
import { useChat } from './ChatProvider.jsx';

function SystemAvatar() {
  return <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-tint text-brand-link"><HomeIcon name="megaphone" size={19} /></span>;
}

export function SystemContact({ selected, text, onSelect }) {
  const { systemInbox } = useChat();
  const { unread } = systemInbox;
  return (
    <li className="border-b border-brand-line">
      <button type="button" aria-current={selected ? 'true' : undefined} onClick={() => onSelect('system')}
        className="grid min-h-18 w-full cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-l-2 border-transparent px-4 py-3 text-left outline-offset-[-2px] transition-colors hover:bg-brand-background aria-[current=true]:border-brand-blue aria-[current=true]:bg-brand-tint/60">
        <SystemAvatar />
        <span className="min-w-0 text-sm font-semibold">{text.chatPage.system}</span>
        {unread > 0 && <span className="rounded-full bg-brand-link px-1.5 py-0.5 text-[11px] font-semibold text-brand-link-contrast" aria-label={`${unread} ${text.chatPage.unread}`}>{unread > 99 ? '99+' : unread}</span>}
      </button>
    </li>
  );
}

export default function SystemConversation({ text, language, back, close }) {
  const { messages, error, retry } = useChat().systemInbox;
  const copy = text.chatPage;
  return (
    <section aria-label={copy.system} className="flex min-h-0 min-w-0 flex-1 flex-col">
      <header className="flex min-h-18 items-center gap-3 border-b border-brand-line px-3 py-3 sm:px-5">
        {back && <button type="button" onClick={back} aria-label={copy.back} className={`${chatIconButton} ${close ? '' : 'md:hidden'}`}><span className="rotate-180"><HomeIcon name="arrow" /></span></button>}
        <SystemAvatar />
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold">{copy.system}</h2>
          <a href="#/my-jobs" onClick={close} className="text-xs font-medium text-brand-link hover:underline">{text['my-jobs']}</a>
        </div>
        {close && <button type="button" onClick={close} aria-label={copy.close} className={chatIconButton}><HomeIcon name="close" size={16} /></button>}
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-brand-background p-4 sm:p-6">
        {error && <RetryNotice message={copy.historyError} onRetry={retry} retryLabel={text.retry} />}
        {!error && !messages?.length && <p role="status" className="py-8 text-center text-sm text-brand-muted">{messages ? copy.systemEmpty : copy.historyLoading}</p>}
        <ol role="log" aria-label={copy.system} className="grid gap-3">
          {messages?.map((message) => (
            <li key={message.id} className="grid gap-2 rounded-2xl border border-brand-line bg-brand-surface p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-brand-muted">
                <span className="rounded-full bg-brand-gold-tint px-2.5 py-1 font-semibold text-brand-gold-ink">{copy.systemHidden}</span>
                <ServerTime value={message.created} language={language} showTime />
              </div>
              <h3 className="font-semibold wrap-anywhere">{message.job_title}</h3>
              <p className="text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap text-brand-muted">{message.reason}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
