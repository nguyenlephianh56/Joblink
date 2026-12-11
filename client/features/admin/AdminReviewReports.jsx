import { useMemo, useState } from 'react';
import { Button } from '../../shared/FormControls.jsx';
import QueryResult from '../../shared/QueryResult.jsx';
import ServerTime from '../../shared/ServerTime.jsx';
import { useApiMutation } from '../../shared/useApiMutation.js';
import { useApiQuery } from '../../shared/useApiQuery.js';
import HomeIcon from '../jobs/HomeIcon.jsx';
import { ReviewPagination, ReviewRole, ReviewStars } from '../jobs/JobReviewPresentation.jsx';

function ReviewReportCard({ report, text, language, pending, onDismiss, onDelete }) {
  return (
    <li className="grid min-w-0 gap-4 rounded-[20px] border border-brand-line bg-brand-surface p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-serif text-xl font-semibold wrap-anywhere">{report.title}</h3>
          <p className="mt-1 text-xs wrap-anywhere text-brand-muted">
            Báo cáo bởi <strong className="font-semibold text-brand-ink">{report.reporter_name}</strong>
            {' · '}<ServerTime value={report.created} language={language} />
          </p>
        </div>
        {report.status === 'approved' && <a href={`#/jobs/${report.job_id}`} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-brand-link hover:bg-brand-tint">
          Xem tin <HomeIcon name="arrow" size={15} />
        </a>}
      </div>
      <div className="grid gap-2 rounded-xl border border-brand-line bg-brand-background p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold wrap-anywhere">{report.author_name}</span>
          <ReviewRole role={report.role} text={text} />
          <ReviewStars rating={report.rating} />
        </div>
        <p className="text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap">{report.comment}</p>
      </div>
      <div className="rounded-xl bg-brand-gold-tint p-4 text-brand-gold-ink">
        <h4 className="mb-1 flex items-center gap-1.5 text-sm font-semibold"><HomeIcon name="flag" size={15} />Lý do báo cáo</h4>
        <p className="text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap">{report.reason}</p>
      </div>
      <div className="flex flex-wrap justify-end gap-2 text-sm">
        <Button secondary disabled={pending} onClick={onDismiss}>Bỏ qua báo cáo</Button>
        <button type="button" disabled={pending} onClick={onDelete}
          className="min-h-11 cursor-pointer rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 font-semibold text-rose-800 hover:underline disabled:opacity-55">
          Xóa bình luận
        </button>
      </div>
    </li>
  );
}

export default function AdminReviewReports({ text, language, refreshSession }) {
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState('');
  const params = useMemo(() => ({ page }), [page]);
  const query = useApiQuery('admin_job_review_reports', undefined, params);

  function finish(message) {
    if (query.data?.reports.length === 1 && page > 1) setPage(page - 1);
    setNotice(message);
    query.retry();
  }

  const dismiss = useApiMutation('admin_dismiss_job_review_report', () => finish('Đã bỏ qua báo cáo. Bình luận vẫn hiển thị.'), refreshSession);
  const deletion = useApiMutation('admin_delete_job_review', () => finish('Đã xóa bình luận.'), refreshSession);
  const pending = dismiss.pending || deletion.pending;

  return (
    <section aria-labelledby="review-report-list" className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="review-report-list" className="font-serif text-xl font-semibold">Báo cáo chờ xử lý</h2>
        {query.data && <span className="rounded-full bg-brand-gold-tint px-3 py-1 text-sm font-semibold text-brand-gold-ink">{query.data.total}</span>}
      </div>
      <p role="status" className="text-sm font-medium text-emerald-800 empty:hidden">{notice}</p>
      {(dismiss.error || deletion.error) && <p role="alert" className="text-sm text-rose-800">Chưa thể xử lý báo cáo. Vui lòng thử lại.</p>}
      <QueryResult query={query} text={text} errorMessage="Chưa tải được báo cáo bình luận." onPermissionError={refreshSession}>
        {({ reports, pages }) => (
          <>
            {reports.length > 0 ? (
              <ul className="grid gap-4">
                {reports.map((report) => (
                  <ReviewReportCard key={report.review_id} report={report} text={text} language={language} pending={pending}
                    onDismiss={() => dismiss.submit({ review_id: report.review_id })}
                    onDelete={() => {
                      if (window.confirm(`Xóa bình luận của ${report.author_name}?`)) deletion.submit({ review_id: report.review_id });
                    }} />
                ))}
              </ul>
            ) : (
              <p className="rounded-2xl border border-brand-line bg-brand-surface px-5 py-6 text-sm text-brand-muted">Hiện không có báo cáo bình luận chờ xử lý.</p>
            )}
            <ReviewPagination page={page} pages={pages} onPage={(next) => { setPage(next); query.retry(); }} />
          </>
        )}
      </QueryResult>
    </section>
  );
}
