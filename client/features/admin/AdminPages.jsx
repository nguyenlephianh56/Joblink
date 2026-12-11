import { useEffect, useEffectEvent, useId, useMemo, useRef, useState } from 'react';
import { selectList } from '../../shared/api.js';
import { Button } from '../../shared/FormControls.jsx';
import QueryResult from '../../shared/QueryResult.jsx';
import ServerTime from '../../shared/ServerTime.jsx';
import { useApiMutation } from '../../shared/useApiMutation.js';
import { useApiQuery } from '../../shared/useApiQuery.js';
import { ChatTime } from '../chat/ChatConversation.jsx';
import { useChat } from '../chat/ChatProvider.jsx';
import HomeIcon from '../jobs/HomeIcon.jsx';
import { JobStatusBadge } from '../jobs/JobCard.jsx';
import { searchText } from '../jobs/jobDiscovery.js';
import { DemoJobLabel, JobCover } from '../jobs/JobMedia.jsx';

const readJobs = selectList('jobs');
const readUsers = selectList('users');
const readLogs = selectList('logs');
const readReports = selectList('reports');
const readViolations = selectList('violations');
const reviewStatuses = ['pending', 'approved', 'rejected'];
const accountRoles = ['candidate', 'recruiter', 'admin'];
const reviewPanel = 'min-w-0 rounded-[20px] border border-brand-line bg-brand-surface p-4 shadow-[0_8px_24px_rgba(11,37,64,.06)] sm:p-5';

function AdminTable({ label, columns, children }) {
  return (
    <div role="region" aria-label={label} tabIndex={0} className="min-w-0 overflow-x-auto rounded-2xl border border-brand-line bg-brand-surface">
      <table className="w-full min-w-xl text-left text-sm" aria-label={label}>
        <thead className="bg-brand-tint">
          <tr>{columns.map((column) => <th key={column} scope="col" className="px-4 py-3 font-semibold">{column}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-brand-line [&_td]:px-4 [&_td]:py-3">{children}</tbody>
      </table>
    </div>
  );
}

function AdminSection({ title, children }) {
  return (
    <section className="grid min-w-0 gap-5">
      <h2 className="font-serif text-2xl font-semibold sm:text-3xl">{title}</h2>
      {children}
    </section>
  );
}

function SaveError({ error, text }) {
  return error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{text.saveError}</p>;
}

function ReviewActions({ job, mutation, text }) {
  return (
    <div className="flex flex-wrap gap-2" aria-busy={mutation.pending}>
      <Button disabled={mutation.pending || job.status === 'approved'} onClick={() => mutation.submit({ job_id: job.id, status: 'approved' })}>
        {text.approveJob}
      </Button>
      <Button secondary disabled={mutation.pending || job.status === 'rejected'} onClick={() => mutation.submit({ job_id: job.id, status: 'rejected' })}>
        {text.rejectJob}
      </Button>
    </div>
  );
}

export function AdminJobCard({ job, text, language, children }) {
  return (
    <li>
      <article className={reviewPanel}>
        <div className="grid min-w-0 items-center gap-3 sm:grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,1fr)_minmax(9rem,auto)_auto] lg:gap-5">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <div className="h-18 w-20 shrink-0 overflow-hidden rounded-xl bg-brand-tint sm:h-20 sm:w-26 [&>img]:rounded-none">
              <JobCover file={job.cover_image} fallback="joblink-workplace.jpg" className="h-full" />
            </div>
            <div className="min-w-0">
              <p className="text-xs wrap-anywhere text-brand-muted">{job.company}</p>
              <h2 className="mt-0.5 font-semibold leading-snug wrap-anywhere">{job.title}</h2>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-brand-muted">
                {job.recruiter_username && <span className="wrap-anywhere">{text.postedBy} {job.recruiter_username}</span>}
                <ServerTime value={job.created} language={language} />
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:justify-self-end lg:justify-self-start">
            <JobStatusBadge status={job.status} text={text} />
            <DemoJobLabel job={job} text={text} />
          </div>
          <div className="text-sm sm:col-span-2 lg:col-span-1">{children}</div>
        </div>
        {job.hidden_reason && (
          <div className="mt-3 rounded-xl bg-brand-background px-4 py-3 text-sm text-brand-muted">
            <p className="font-semibold text-brand-ink">{text.adminDashboard.visibility.reason} · <ServerTime value={job.hidden_at} language={language} showTime /></p>
            <p className="mt-1 wrap-anywhere whitespace-pre-wrap">{job.hidden_reason}</p>
          </div>
        )}
        <details className="group mt-3 border-t border-brand-line">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-sm text-sm font-semibold text-brand-link hover:underline [&::-webkit-details-marker]:hidden">
            {text.jobDescription}
            <span className="motion-safe:transition-transform group-open:rotate-180"><HomeIcon name="chevron" size={16} /></span>
          </summary>
          <p className="pb-1 text-sm leading-7 wrap-anywhere whitespace-pre-wrap text-brand-muted">{job.description}</p>
        </details>
      </article>
    </li>
  );
}

function JobReviewFilters({ selected, onSelect, count, text, language }) {
  const total = count == null ? '' : ` (${new Intl.NumberFormat(language).format(count)})`;
  return (
    <div role="group" aria-label={text.jobStatus} className="flex flex-wrap gap-2">
      {['allStatuses', ...reviewStatuses].map((status) => (
        <button key={status} type="button" aria-pressed={selected === status} onClick={() => onSelect(status)}
          className="min-h-11 cursor-pointer rounded-full border border-brand-line bg-brand-surface px-3 text-sm font-semibold hover:border-brand-blue aria-pressed:border-brand-selection aria-pressed:bg-brand-selection aria-pressed:text-white sm:px-4">
          {text[status]}{status === 'allStatuses' && total}
        </button>
      ))}
    </div>
  );
}

export function JobReviewPage({ text, language, refreshSession, onChange }) {
  const query = useApiQuery('admin_jobs', readJobs);
  const mutation = useApiMutation('job_status', ({ job_id, status }) => {
    query.updateData((jobs) => jobs.map((job) => String(job.id) === String(job_id) ? { ...job, status } : job));
    onChange();
  }, refreshSession);
  const [selected, setSelected] = useState('allStatuses');

  return (
    <div className="grid min-w-0 gap-4 sm:gap-6">
      <JobReviewFilters selected={selected} onSelect={setSelected} count={query.data?.length} text={text} language={language} />
      <SaveError error={mutation.error} text={text} />
      <QueryResult query={query} text={text} errorMessage={text.recordsError} onPermissionError={refreshSession}>
        {(jobs) => {
          const visible = selected === 'allStatuses' ? jobs : jobs.filter((job) => job.status === selected);
          return visible.length ? (
            <ul className="grid gap-3 sm:gap-4">
              {visible.map((job) => <AdminJobCard key={job.id} job={job} text={text} language={language}><ReviewActions job={job} mutation={mutation} text={text} /></AdminJobCard>)}
            </ul>
          ) : <p role="status" className={`${reviewPanel} text-sm text-brand-muted`}>{text.jobsNoMatch}</p>;
        }}
      </QueryResult>
    </div>
  );
}

function UserActions({ account, currentUserId, mutation, text, locked, onGrant }) {
  if (String(account.id) === String(currentUserId)) return <span className="text-brand-muted">{text.currentAccount}</span>;
  return (
    <div className="flex flex-wrap gap-2" aria-busy={mutation.pending}>
      {onGrant && account.role !== 'admin' && (
        <Button secondary aria-haspopup="dialog" disabled={mutation.pending} onClick={() => onGrant(account)}>{text.adminDashboard.promotion.action}</Button>
      )}
      {!locked && <Button secondary disabled={mutation.pending} onClick={() => mutation.submit({ user_id: account.id, locked: true })}>{text.lockAccount}</Button>}
      {(locked || account.locked_until) && <Button secondary disabled={mutation.pending} onClick={() => mutation.submit({ user_id: account.id, locked: false })}>{text.unlockAccount}</Button>}
    </div>
  );
}

function AccountRow({ account, currentUserId, mutation, text, language, onGrant }) {
  const locked = Number(account.locked) === 1;
  return (
    <tr>
      <td className="max-w-48 wrap-anywhere">
        <p className="font-semibold">{account.full_name || account.username}</p>
        {account.full_name && account.full_name !== account.username && <p className="text-xs text-brand-muted">{account.username}</p>}
      </td>
      <td>{account.role === 'admin' ? <span className="inline-flex rounded-full bg-brand-tint px-2.5 py-1 text-xs font-semibold text-brand-link">{text.admin}</span> : text[account.role]}</td>
      <td>
        <p className={locked ? 'font-semibold text-rose-800' : 'text-brand-muted'}>{locked ? text.lockedState : text.unlockedState}</p>
        {account.locked_until && (
          <p className="mt-1 text-brand-muted">{text.lockedUntil} <ServerTime value={account.locked_until} language={language} showTime /></p>
        )}
      </td>
      <td><UserActions account={account} currentUserId={currentUserId} mutation={mutation} text={text} locked={locked} onGrant={onGrant} /></td>
    </tr>
  );
}

function AccountFilters({ keyword, role, onSearch, onRole, text }) {
  const copy = text.adminDashboard;
  return (
    <div className="flex min-w-0 flex-wrap gap-2.5">
      <label className="flex min-h-11 min-w-0 grow basis-64 items-center gap-2 rounded-full border border-brand-line bg-brand-surface px-4 text-brand-muted focus-within:border-brand-blue sm:max-w-md">
        <HomeIcon name="search" size={17} />
        <input type="search" aria-label={copy.searchAccounts} placeholder={copy.searchAccounts} value={keyword} onChange={(event) => onSearch(event.target.value)}
          className="min-w-0 flex-1 rounded-md py-2 text-sm text-brand-ink" />
      </label>
      <select aria-label={text.role} className="min-h-11 max-w-full cursor-pointer rounded-full border border-brand-line bg-brand-surface px-4 text-sm" value={role} onChange={(event) => onRole(event.target.value)}>
        <option value="">{copy.allRoles}</option>
        {accountRoles.map((key) => <option key={key} value={key}>{text[key]}</option>)}
      </select>
    </div>
  );
}

function GrantAdminDialog({ account, mutation, text, onClose }) {
  const dialog = useRef(null);
  const title = useId();
  const description = useId();
  const copy = text.adminDashboard.promotion;

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  function submit(event) {
    event.preventDefault();
    mutation.submit({ user_id: account.id });
  }

  return (
    <dialog ref={dialog} aria-labelledby={title} aria-describedby={description}
      onCancel={(event) => { event.preventDefault(); if (!mutation.pending) onClose(); }}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-[20px] border border-brand-line bg-brand-surface p-5 text-brand-ink shadow-2xl backdrop:bg-brand-navy/55 sm:p-6">
      <h3 id={title} className="font-serif text-2xl font-semibold">{copy.title}</h3>
      <div className="mt-3 rounded-xl bg-brand-background p-3 text-sm wrap-anywhere">
        <p className="font-semibold">{account.full_name || account.username}</p>
        {account.full_name && account.full_name !== account.username && <p className="mt-0.5 text-xs text-brand-muted">{account.username}</p>}
      </div>
      <p id={description} className="mt-3 text-sm leading-relaxed text-brand-muted">{copy.description.replace('{role}', text[account.role])}</p>
      <form onSubmit={submit} aria-busy={mutation.pending} className="mt-4 grid gap-3">
        <SaveError error={mutation.error} text={text} />
        <div className="flex flex-wrap justify-end gap-2 text-sm">
          <Button secondary autoFocus onClick={onClose} disabled={mutation.pending}>{copy.cancel}</Button>
          <Button type="submit" disabled={mutation.pending}>{mutation.pending ? text.accountWorking : copy.action}</Button>
        </div>
      </form>
    </dialog>
  );
}

export function AdminUsersPage({ text, language, currentUserId, refreshSession, onChange }) {
  const query = useApiQuery('admin_users', readUsers);
  const mutation = useApiMutation('admin_lock', () => { query.retry(); onChange(); }, refreshSession);
  const [keyword, setKeyword] = useState('');
  const [role, setRole] = useState('');
  const [grantTarget, setGrantTarget] = useState(null);
  const [granted, setGranted] = useState(null);
  const grant = useApiMutation('admin_grant_role', ({ user_id, role: updatedRole }) => {
    query.updateData((users) => users.map((account) => String(account.id) === String(user_id) ? { ...account, role: updatedRole } : account));
    setGranted(grantTarget.username);
    setGrantTarget(null);
    onChange();
  }, refreshSession);
  const term = searchText(keyword);

  function openGrant(account) {
    grant.clearError();
    setGranted(null);
    setGrantTarget(account);
  }

  return (
    <AdminSection title={text['admin/users']}>
      <AccountFilters keyword={keyword} role={role} onSearch={setKeyword} onRole={setRole} text={text} />
      <SaveError error={mutation.error} text={text} />
      {granted && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm wrap-anywhere text-emerald-900">{text.adminDashboard.promotion.success.replace('{username}', granted)}</p>}
      <QueryResult query={query} text={text} errorMessage={text.recordsError} onPermissionError={refreshSession}>
        {(users) => {
          const visible = users.filter((account) => (!role || account.role === role) && searchText(`${account.full_name ?? ''} ${account.username}`).includes(term));
          return visible.length ? (
            <AdminTable label={text['admin/users']} columns={[text['admin/users'], text.role, text.accountLock, text.actions]}>
              {visible.map((account) => <AccountRow key={account.id} account={account} currentUserId={currentUserId} mutation={mutation} text={text} language={language} onGrant={openGrant} />)}
            </AdminTable>
          ) : <p role="status" className={`${reviewPanel} text-sm text-brand-muted`}>{users.length ? text.adminDashboard.emptyAccounts : text.noAccounts}</p>;
        }}
      </QueryResult>
      {grantTarget && <GrantAdminDialog account={grantTarget} mutation={grant} text={text} onClose={() => setGrantTarget(null)} />}
    </AdminSection>
  );
}

function LogRow({ log, language, text }) {
  const succeeded = Number(log.ok) === 1;
  return (
    <tr>
      <td className="max-w-48 font-medium wrap-anywhere">{log.username}</td>
      <td>{log.method === 'face' ? text.faceLogin : text.password}</td>
      <td className={succeeded ? 'text-emerald-800' : 'text-rose-800'}>{succeeded ? text.signInSucceeded : text.signInFailed}</td>
      <td className="max-w-36 wrap-anywhere">{log.ip}</td>
      <td><ServerTime value={log.created} language={language} showTime /></td>
    </tr>
  );
}

export function AdminLogsPage({ text, language, refreshSession }) {
  const query = useApiQuery('admin_logs', readLogs);

  return (
    <AdminSection title={text['admin/logs']}>
      <QueryResult query={query} text={text} errorMessage={text.recordsError} onPermissionError={refreshSession}>
        {(logs) => logs.length > 0 ? (
          <AdminTable label={text['admin/logs']} columns={[text.username, text.signInMethod, text.signInResult, text.ipAddress, text.eventTime]}>
            {logs.map((log) => <LogRow key={log.id} log={log} language={language} text={text} />)}
          </AdminTable>
        ) : <p role="status" className="text-brand-muted">{text.noLogs}</p>}
      </QueryResult>
    </AdminSection>
  );
}

function ViolationHistory({ userId, text, language, refreshSession }) {
  const params = useMemo(() => ({ user_id: userId }), [userId]);
  const query = useApiQuery('admin_chat_violations', readViolations, params);
  const copy = text.chatPage;
  return (
    <QueryResult query={query} text={text} errorMessage={text.recordsError} onPermissionError={refreshSession}>
      {(violations) => violations.length ? (
        <ol className="grid gap-2">
          {violations.map((violation) => (
            <li key={violation.id} className="grid gap-2 rounded-xl bg-brand-background p-3">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-brand-muted">
                <span className="font-semibold">{copy.violationLabel.replace('{count}', violation.violation_number)}</span>
                <ChatTime ts={Number(violation.ts)} language={language} detailed />
                {Number(violation.recalled) === 1 && <span>{copy.recalledPeer}</span>}
              </div>
              <p className="text-sm wrap-anywhere whitespace-pre-wrap">{violation.text}</p>
            </li>
          ))}
        </ol>
      ) : <p role="status" className="text-sm text-brand-muted">{copy.noViolations}</p>}
    </QueryResult>
  );
}

export function AdminChatReportsPage({ text, language, currentUserId, refreshSession, onChange }) {
  const query = useApiQuery('admin_chat_reports', readReports);
  const mutation = useApiMutation('admin_lock', () => { query.retry(); onChange(); }, refreshSession);
  const { reportVersion, connectionCount, markReportsSeen } = useChat();
  const [expanded, setExpanded] = useState(null);
  const copy = text.chatPage;
  const refreshReports = useEffectEvent(() => query.retry());
  const acknowledgeReports = useEffectEvent(markReportsSeen);

  useEffect(() => {
    acknowledgeReports();
    if (reportVersion || connectionCount) refreshReports();
  }, [reportVersion, connectionCount]);

  return (
    <AdminSection title={text['admin/chat-reports']}>
      <SaveError error={mutation.error} text={text} />
      <QueryResult query={query} text={text} errorMessage={text.recordsError} onPermissionError={refreshSession}>
        {(reports) => reports.length ? reports.map((account) => {
          const locked = Number(account.locked) === 1;
          const open = expanded === account.id;
          return (
            <article key={account.id} className="grid gap-4 rounded-2xl border border-brand-line bg-brand-surface p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-semibold wrap-anywhere">{account.username}</h2>
                  <p className="mt-1 text-sm text-brand-muted">{text[account.role]} · {locked ? text.lockedState : text.unlockedState}</p>
                </div>
                <p className="rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-950">{copy.violationCount.replace('{count}', account.violations)}</p>
              </div>
              <div className="flex flex-wrap gap-2 text-sm">
                <Button secondary aria-expanded={open} onClick={() => setExpanded(open ? null : account.id)}>
                  {open ? copy.hideViolations : copy.showViolations}
                </Button>
                <UserActions account={account} currentUserId={currentUserId} mutation={mutation} text={text} locked={locked} />
              </div>
              {open && <ViolationHistory userId={account.id} text={text} language={language} refreshSession={refreshSession} />}
            </article>
          );
        }) : <p role="status" className="rounded-2xl border border-brand-line bg-brand-surface p-5 text-brand-muted">{copy.noReports}</p>}
      </QueryResult>
    </AdminSection>
  );
}
