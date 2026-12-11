import { useEffect, useEffectEvent } from 'react';
import { adminPages } from '../../shared/navigation.js';
import QueryResult from '../../shared/QueryResult.jsx';
import { useApiQuery } from '../../shared/useApiQuery.js';
import ProfileOverview from '../auth/ProfileOverview.jsx';
import { WorkspaceTabs } from '../auth/ProfileTabs.jsx';
import { useChat } from '../chat/ChatProvider.jsx';
import HomeIcon from '../jobs/HomeIcon.jsx';
import { AdminChatReportsPage, AdminLogsPage, AdminUsersPage, JobReviewPage } from './AdminPages.jsx';
import AdminReviewReports from './AdminReviewReports.jsx';
import JobManagementPage from './JobManagementPage.jsx';

const panels = {
  'admin/jobs': JobReviewPage,
  'admin/postings': JobManagementPage,
  'admin/users': AdminUsersPage,
  'admin/reviews': AdminReviewReports,
  'admin/chat-reports': AdminChatReportsPage,
  'admin/logs': AdminLogsPage,
};

function readStats({ stats }) {
  if (!Number.isInteger(stats?.user_count)) throw new Error('Dữ liệu thống kê không hợp lệ.');
  return stats;
}

function DashboardCard({ title, icon, summary, children }) {
  return (
    <section className="grid min-w-0 content-start gap-4 rounded-[20px] border border-brand-line bg-brand-surface p-5 shadow-[0_8px_24px_rgba(11,37,64,.06)] sm:p-6">
      <div className="flex flex-wrap items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-tint text-brand-link"><HomeIcon name={icon} size={19} /></span>
        <h2 className="min-w-0 flex-1 font-serif text-xl font-semibold">{title}</h2>
        {summary && <span className="rounded-full bg-brand-tint px-2.5 py-1 text-xs font-semibold text-brand-link">{summary}</span>}
      </div>
      {children}
    </section>
  );
}

function StatisticsList({ rows, numbers }) {
  const total = rows.reduce((sum, [, count]) => sum + count, 0) || 1;
  return (
    <dl className="grid gap-3.5 text-sm">
      {rows.map(([name, count, color]) => (
        <div key={name} className="relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 pb-3">
          <dt className="text-brand-muted">{name}</dt>
          <dd className="font-semibold tabular-nums">
            {numbers.format(count)}
            <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1.5 overflow-hidden rounded-full bg-brand-background">
              <span className={`block h-full rounded-full ${color}`} style={{ width: `${count / total * 100}%` }} />
            </span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

function ManagementLink({ page, title }) {
  return <a href={`#/${page}`} className="inline-flex min-h-10 w-fit items-center gap-2 rounded-lg text-sm font-semibold text-brand-link underline-offset-4 hover:underline">{title}<HomeIcon name="arrow" size={16} /></a>;
}

function AttentionCard({ stats, text, numbers }) {
  const copy = text.adminDashboard;
  const tasks = [
    ['admin/jobs', 'briefcase', text.pending, stats.pending_count],
    ['admin/chat-reports', 'file', copy.reportedAccounts, stats.report_count],
  ];
  return (
    <section className="grid content-start gap-4 rounded-[20px] bg-brand-navy p-5 text-white sm:p-6">
      <div>
        <div aria-hidden="true" className="mb-3 h-0.5 w-10 bg-[#dfbc72]" />
        <h2 className="font-serif text-xl font-semibold">{copy.moderation}</h2>
      </div>
      <ul className="grid gap-2">
        {tasks.map(([page, icon, label, count]) => (
          <li key={page}>
            <a href={`#/${page}`} className="grid min-h-14 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl bg-white/10 px-3 py-2 transition-colors hover:bg-white/20">
              <HomeIcon name={icon} size={19} />
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{text[page]}</span>
                <span className="block text-xs text-[#dbeaf5]">{numbers.format(count)} · {label}</span>
              </span>
              <HomeIcon name="arrow" size={16} />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function AdminOverview({ stats, text, language }) {
  const copy = text.adminDashboard;
  const numbers = new Intl.NumberFormat(language);
  return (
    <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,32%)] lg:gap-6">
      <div className="grid min-w-0 gap-4">
        <DashboardCard title={copy.postings} icon="briefcase" summary={`${numbers.format(stats.job_count)} · ${copy.total}`}>
          <StatisticsList numbers={numbers} rows={[
            [text.pending, stats.pending_count, 'bg-[#d7ae61]'],
            [text.approved, stats.approved_count, 'bg-brand-blue'],
            [text.rejected, stats.rejected_count, 'bg-rose-300'],
            [text.hidden, stats.hidden_count, 'bg-slate-400'],
          ]} />
          <ManagementLink page="admin/postings" title={text['admin/postings']} />
        </DashboardCard>
        <DashboardCard title={copy.accounts} icon="people">
          <StatisticsList numbers={numbers} rows={[
            [text.candidate, stats.candidate_count, 'bg-brand-blue'],
            [text.recruiter, stats.recruiter_count, 'bg-brand-link'],
            [text.admin, stats.admin_count, 'bg-brand-selection'],
          ]} />
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-brand-line pt-1">
            <p className="text-sm font-medium text-brand-muted">{text.lockedState} · {numbers.format(stats.locked_count)}</p>
            <ManagementLink page="admin/users" title={text['admin/users']} />
          </div>
        </DashboardCard>
      </div>
      <div className="grid min-w-0 gap-4">
        <AttentionCard stats={stats} text={text} numbers={numbers} />
        <DashboardCard title={copy.activity} icon="clock" summary={copy.lastWeek}>
          <StatisticsList numbers={numbers} rows={[
            [text.signInSucceeded, stats.successful_logins, 'bg-brand-blue'],
            [text.signInFailed, stats.failed_logins, 'bg-rose-300'],
          ]} />
          <ManagementLink page="admin/logs" title={text['admin/logs']} />
        </DashboardCard>
      </div>
    </div>
  );
}

export default function AdminWorkspace({ page, text, language, currentUserId, refreshSession }) {
  const query = useApiQuery('admin_overview', readStats);
  const { reportVersion } = useChat();
  const refreshStats = useEffectEvent(query.retry);
  useEffect(() => { if (reportVersion > 0) refreshStats(); }, [reportVersion]);

  const { data: stats } = query;
  const copy = text.adminDashboard;
  const review = page === 'admin/jobs';
  const postings = page === 'admin/postings';
  let heading = copy.heading;
  let counts = [[text['admin/users'], stats?.user_count], [text.pending, stats?.pending_count, true], [copy.applications, stats?.application_count]];
  if (review) {
    heading = text.reviewHeading;
    counts = [[text.pending, stats?.pending_count, true], [text.approved, stats?.approved_count], [text.rejected, stats?.rejected_count]];
  } else if (postings) {
    heading = copy.visibility.heading;
    counts = [[copy.total, stats && stats.approved_count + stats.hidden_count], [copy.visibility.visible, stats?.approved_count], [text.hidden, stats?.hidden_count, true]];
  } else if (page === 'admin/reviews') {
    heading = { title: 'Xử lý', accent: 'bình luận', intro: 'Xem báo cáo từ chủ tin tuyển dụng và quyết định giữ hay xóa bình luận.' };
    counts = [];
  }
  const tabs = adminPages.map((target) => [target, target === 'admin' ? copy.overview : text[target], `#/${target}`]);
  const Panel = panels[page];

  return (
    <section aria-labelledby="admin-heading" className="mx-auto grid w-full max-w-[1184px] min-w-0 gap-4 sm:gap-6">
      <ProfileOverview id="admin-heading" {...heading} label={text.adminManagement} counts={counts} language={language} />
      <WorkspaceTabs active={page} label={copy.nav} tabs={tabs} />
      {Panel ? <Panel text={text} language={language} currentUserId={currentUserId} refreshSession={refreshSession} onChange={query.retry} /> : (
        <QueryResult query={query} text={text} errorMessage={text.recordsError} onPermissionError={refreshSession}>
          {(data) => <AdminOverview stats={data} text={text} language={language} />}
        </QueryResult>
      )}
    </section>
  );
}
