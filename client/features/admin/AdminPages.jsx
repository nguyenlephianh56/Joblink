import { useEffect, useEffectEvent, useMemo, useState } from 'react';
import { selectList } from '../../shared/api.js';
import { Button, fieldStyle } from '../../shared/FormControls.jsx';
import QueryResult from '../../shared/QueryResult.jsx';
import ServerTime from '../../shared/ServerTime.jsx';
import { useApiMutation } from '../../shared/useApiMutation.js';
import { useApiQuery } from '../../shared/useApiQuery.js';
import { ChatTime } from '../chat/ChatConversation.jsx';
import { useChat } from '../chat/ChatProvider.jsx';
import { JobGrid } from '../jobs/JobCard.jsx';

const readJobs = selectList('jobs');
const readUsers = selectList('users');
const readLogs = selectList('logs');
const readReports = selectList('reports');
const readViolations = selectList('violations');
const reviewStatuses = ['allStatuses', 'pending', 'approved', 'rejected'];

function AdminTable({ label, columns, children }) {
  return (
    <div role="region" aria-label={label} tabIndex={0} className="min-w-0 overflow-x-auto rounded-2xl border border-brand-line bg-white">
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
      <h1 className="font-serif text-3xl font-bold sm:text-4xl">{title}</h1>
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

export function JobReviewPage({ text, language, refreshSession }) {
  const query = useApiQuery('admin_jobs', readJobs);
  const mutation = useApiMutation('job_status', query.retry, refreshSession);
  const [selected, setSelected] = useState('allStatuses');

  function renderJobs(jobs) {
    const visible = selected === 'allStatuses' ? jobs : jobs.filter((job) => job.status === selected);
    if (!visible.length) return <p role="status" className="text-brand-muted">{text.jobsNoMatch}</p>;
    return <JobGrid jobs={visible} text={text} language={language} renderActions={(job) => <ReviewActions job={job} mutation={mutation} text={text} />} />;
  }

  return (
    <AdminSection title={text['admin/jobs']}>
      <label className="grid w-full max-w-xs gap-1.5 text-sm font-medium">
        <span>{text.jobStatus}</span>
        <select className={fieldStyle} value={selected} onChange={(event) => setSelected(event.target.value)}>
          {reviewStatuses.map((status) => <option key={status} value={status}>{text[status]}</option>)}
        </select>
      </label>
      <SaveError error={mutation.error} text={text} />
      <QueryResult query={query} text={text} errorMessage={text.recordsError} onPermissionError={refreshSession}>{renderJobs}</QueryResult>
    </AdminSection>
  );
}

function UserActions({ account, currentUserId, mutation, text, locked }) {
  if (String(account.id) === String(currentUserId)) return <span className="text-brand-muted">{text.currentAccount}</span>;
  return (
    <div className="flex flex-wrap gap-2" aria-busy={mutation.pending}>
      {!locked && <Button secondary disabled={mutation.pending} onClick={() => mutation.submit({ user_id: account.id, locked: true })}>{text.lockAccount}</Button>}
      {(locked || account.locked_until) && <Button secondary disabled={mutation.pending} onClick={() => mutation.submit({ user_id: account.id, locked: false })}>{text.unlockAccount}</Button>}
    </div>
  );
}

function AccountRow({ account, currentUserId, mutation, text, language }) {
  const locked = Number(account.locked) === 1;
  return (
    <tr>
      <td className="max-w-48 font-semibold wrap-anywhere">{account.username}</td>
      <td>{text[account.role]}</td>
      <td>
        <p className={locked ? 'font-semibold text-rose-800' : 'text-brand-muted'}>{locked ? text.lockedState : text.unlockedState}</p>
        {account.locked_until && (
          <p className="mt-1 text-brand-muted">{text.lockedUntil} <ServerTime value={account.locked_until} language={language} showTime /></p>
        )}
      </td>
      <td><UserActions account={account} currentUserId={currentUserId} mutation={mutation} text={text} locked={locked} /></td>
    </tr>
  );
}

export function AdminUsersPage({ text, language, currentUserId, refreshSession }) {
  const query = useApiQuery('admin_users', readUsers);
  const mutation = useApiMutation('admin_lock', query.retry, refreshSession);

  return (
    <AdminSection title={text['admin/users']}>
      <SaveError error={mutation.error} text={text} />
      <QueryResult query={query} text={text} errorMessage={text.recordsError} onPermissionError={refreshSession}>
        {(users) => users.length > 0 ? (
          <AdminTable label={text['admin/users']} columns={[text.username, text.role, text.accountLock, text.actions]}>
            {users.map((account) => <AccountRow key={account.id} account={account} currentUserId={currentUserId} mutation={mutation} text={text} language={language} />)}
          </AdminTable>
        ) : <p role="status" className="text-brand-muted">{text.noAccounts}</p>}
      </QueryResult>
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

export function AdminChatReportsPage({ text, language, currentUserId, refreshSession }) {
  const query = useApiQuery('admin_chat_reports', readReports);
  const mutation = useApiMutation('admin_lock', query.retry, refreshSession);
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
            <article key={account.id} className="grid gap-4 rounded-2xl border border-brand-line bg-white p-4 sm:p-5">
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
        }) : <p role="status" className="rounded-2xl border border-brand-line bg-white p-5 text-brand-muted">{copy.noReports}</p>}
      </QueryResult>
    </AdminSection>
  );
}
