import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '../../shared/FormControls.jsx';
import QueryResult from '../../shared/QueryResult.jsx';
import ServerTime from '../../shared/ServerTime.jsx';
import { ApplicantFiles, applicationStatuses } from '../applications/ApplicantsPage.jsx';
import { useChat } from '../chat/ChatProvider.jsx';
import { JobCover } from '../jobs/JobMedia.jsx';
import { describeJob } from '../jobs/jobDiscovery.js';

const panel = 'rounded-[20px] border border-brand-line bg-brand-surface p-5 shadow-[0_8px_24px_rgba(11,37,64,.06)]';
const statusColors = { submitted: 'bg-slate-100 text-brand-muted', reviewing: 'bg-brand-tint text-brand-link', interview: 'bg-brand-gold-tint text-brand-gold-ink', rejected: 'bg-slate-100 text-brand-muted' };

export function applicationTotals(items) {
  const totals = { submitted: 0, reviewing: 0, interview: 0, rejected: 0 };
  for (const item of items ?? []) totals[item.review_status || 'submitted'] += 1;
  return totals;
}

function ApplicationDetails({ item, userId, text, language, refreshSession, onClose }) {
  const dialog = useRef(null);
  const title = useId();
  const copy = text.profileWorkspace.applications;
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);
  return <dialog ref={dialog} aria-labelledby={title} onCancel={(event) => { event.preventDefault(); onClose(); }}
    className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-lg overflow-y-auto rounded-[20px] bg-brand-surface p-5 text-brand-ink shadow-2xl backdrop:bg-brand-navy/55 sm:p-6">
    <header className="mb-4 flex items-start justify-between gap-3">
      <div><h2 id={title} className="font-serif text-2xl font-semibold">{copy.view}</h2><p className="mt-1 text-sm wrap-anywhere text-brand-muted">{item.title}</p></div>
      <Button secondary onClick={onClose}>{text.profileWorkspace.close}</Button>
    </header>
    <p className="text-sm text-brand-muted">{text.appliedAt} · <ServerTime value={item.created} language={language} /></p>
    {item.files?.length ? <ApplicantFiles files={item.files} jobId={item.job_id} userId={userId} text={text} language={language} refreshSession={refreshSession} /> : <p className="mt-3 text-sm text-brand-muted">{copy.noFiles}</p>}
  </dialog>;
}

function ChatButton({ item, label }) {
  const chat = useChat();
  return <Button disabled={!chat || !item.recruiter_id} onClick={() => chat.openWidget(Number(item.recruiter_id))}>{label}</Button>;
}

function ApplicationCard({ item, text, language, numbers, onView }) {
  const copy = text.profileWorkspace.applications;
  const status = item.review_status || 'submitted';
  const cv = item.files?.[0];
  const salary = describeJob(item).salary;
  return <li className={`grid min-w-0 items-center gap-3 text-sm sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_auto] ${panel}`}>
    <div className="flex min-w-0 items-center gap-3">
      <div className="h-[76px] w-23 shrink-0 overflow-hidden rounded-xl bg-brand-tint [&>img]:rounded-none"><JobCover file={item.cover_image} fallback="joblink-workplace.jpg" className="h-full object-cover" /></div>
      <div className="min-w-0">
        <p className="text-xs wrap-anywhere text-brand-muted">{item.company}</p>
        <h2 className="mt-0.5 font-semibold leading-snug wrap-anywhere">{Number(item.available) === 1 ? <a href={`#/jobs/${item.job_id}`} className="hover:text-brand-link hover:underline">{item.title}</a> : item.title}</h2>
        <p className="mt-1 text-xs wrap-anywhere text-brand-muted">{salary && `${salary} · `}<ServerTime value={item.created} language={language} /></p>
      </div>
    </div>
    <div className="grid min-w-0 justify-items-start gap-1 text-xs text-brand-muted">
      <span className={`rounded-full px-2.5 py-1 font-semibold ${statusColors[status]}`}>{copy[status]}</span>
      {cv && <p className="wrap-anywhere">{text.cvFile} · {cv.name}</p>}
      {cv && <p>{copy.attachments.replace('{count}', numbers.format(item.files.length - 1))}</p>}
    </div>
    <div className="flex flex-wrap gap-2 sm:col-span-2 xl:col-span-1 xl:flex-nowrap">
      <Button secondary onClick={() => onView(item)}>{copy.view}</Button><ChatButton item={item} label={copy.chat} />
    </div>
  </li>;
}

function ApplicationSidebar({ items, totals, text, language, numbers }) {
  const copy = text.profileWorkspace.applications;
  const upcoming = items?.filter((item) => item.review_status === 'interview' && Date.parse(`${item.interview_at?.replace(' ', 'T')}+07:00`) >= Date.now())
    .sort((first, second) => first.interview_at.localeCompare(second.interview_at))[0];
  return <aside className="grid content-start gap-4">
    <section className="rounded-[20px] bg-brand-navy p-6 text-white">
      <div className="mb-3 h-0.5 w-10 bg-[#dfbc72]" aria-hidden="true" />
      <h2 className="font-serif text-xl font-semibold">{copy.next}</h2>
      {upcoming ? <div className="mt-2.5 grid justify-items-start gap-2 text-sm text-[#dbeaf5]">
        <p className="font-semibold wrap-anywhere">{upcoming.title}</p>
        <p><ServerTime value={upcoming.interview_at} language={language} showTime /> · {upcoming.interview_format}</p>
        <ChatButton item={upcoming} label={copy.messageRecruiter} />
      </div> : items && <p className="mt-2 text-sm text-[#dbeaf5]">{copy.noneScheduled}</p>}
    </section>
    <section className={panel}>
      <h2 className="font-serif text-xl font-semibold">{copy.progress}</h2>
      <dl className="mt-3 grid gap-2.5 text-sm">
        {applicationStatuses.map((status) => <div key={status} className="flex justify-between gap-3"><dt>{copy[status]}</dt><dd className="font-semibold">{items ? numbers.format(totals[status]) : '—'}</dd></div>)}
      </dl>
    </section>
  </aside>;
}

export default function ProfileApplications({ query, userId, text, language, refreshSession }) {
  const [filter, setFilter] = useState('all');
  const [view, setView] = useState(null);
  const copy = text.profileWorkspace.applications;
  const numbers = new Intl.NumberFormat(language);
  const totals = applicationTotals(query.data);
  return <section className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,26%)] xl:grid-cols-[minmax(0,1fr)_20rem] xl:gap-8">
    <div className="grid min-w-0 gap-5">
      <div role="group" aria-label={copy.status} className="flex flex-wrap gap-2">
        {['all', ...applicationStatuses].map((key) => <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)} className="min-h-11 cursor-pointer rounded-full border border-brand-line bg-brand-surface px-4 text-sm font-semibold hover:border-brand-blue aria-pressed:border-brand-selection aria-pressed:bg-brand-selection aria-pressed:text-white">
          {copy[key]}{key === 'all' && query.data ? ` (${numbers.format(query.data.length)})` : ''}
        </button>)}
      </div>
      <QueryResult query={query} text={text} errorMessage={text.recordsError} onPermissionError={refreshSession}>
        {(items) => {
          const visible = items.filter((item) => filter === 'all' || filter === (item.review_status || 'submitted'));
          return visible.length ? <ul className="grid gap-4">{visible.map((item) => <ApplicationCard key={item.job_id} item={item} text={text} language={language} numbers={numbers} onView={setView} />)}</ul> :
            <p role="status" className={`${panel} text-sm text-brand-muted`}>{items.length ? copy.emptyFilter : text.profilePage.emptyApplications}</p>;
        }}
      </QueryResult>
    </div>
    <ApplicationSidebar items={query.data} totals={totals} text={text} language={language} numbers={numbers} />
    {view && <ApplicationDetails item={view} userId={userId} text={text} language={language} refreshSession={refreshSession} onClose={() => setView(null)} />}
  </section>;
}
