import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { apiUrl } from '../../shared/api.js';
import { Button, fieldStyle } from '../../shared/FormControls.jsx';
import QueryResult from '../../shared/QueryResult.jsx';
import ServerTime from '../../shared/ServerTime.jsx';
import { useApiMutation } from '../../shared/useApiMutation.js';
import { useApiQuery } from '../../shared/useApiQuery.js';
import HomeIcon from './HomeIcon.jsx';
import { companyInitials } from './JobMedia.jsx';
import { ratingOptions, ReviewPagination, ReviewRole, ReviewStars } from './JobReviewPresentation.jsx';

const averageFormatter = new Intl.NumberFormat('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const filterOptions = [...ratingOptions, null].reverse();

function ReviewSummary({ average, total }) {
  return (
    <div className="flex w-fit items-center gap-3 rounded-xl border border-brand-gold-line bg-brand-gold-tint px-4 py-2.5 text-brand-gold-ink">
      <HomeIcon name="star" size={21} filled />
      <div>
        {total > 0 && (
          <p className="font-bold tabular-nums">{averageFormatter.format(average)} <span className="text-xs font-medium">/ 5</span></p>
        )}
        <p className="text-xs font-medium">{total > 0 ? `${total} đánh giá` : 'Chưa có đánh giá'}</p>
      </div>
    </div>
  );
}

function RatingField({ rating, setRating, disabled }) {
  const name = useId();
  const [hover, setHover] = useState(0);
  return (
    <fieldset disabled={disabled}>
      <legend className="text-sm font-semibold">Chọn số sao</legend>
      <div className="mt-1 flex flex-wrap gap-1" onMouseLeave={() => setHover(0)}>
        {ratingOptions.map((value) => (
          <label key={value} className="cursor-pointer" onMouseEnter={() => setHover(value)}>
            <input className="peer sr-only" type="radio" name={name} value={value} checked={rating === value}
              aria-label={`${value} sao`} required onChange={() => setRating(value)} />
            <span className={`grid size-10 place-items-center rounded-lg peer-focus-visible:ring-2 peer-focus-visible:ring-brand-link peer-disabled:cursor-not-allowed ${value <= (hover || rating) ? 'bg-brand-gold-tint text-brand-gold-ink' : 'text-brand-muted'}`}>
              <HomeIcon name="star" size={25} filled={value <= (hover || rating)} />
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function ReviewForm({ jobId, review, onSaved, onCancel, refreshSession }) {
  const [rating, setRating] = useState(review?.rating ?? 0);
  const [comment, setComment] = useState(review?.comment ?? '');
  const mutation = useApiMutation(review ? 'update_job_review' : 'post_job_review', onSaved, refreshSession);
  const changed = !review || rating !== review.rating || comment.trim() !== review.comment;
  const canSave = rating > 0 && comment.trim() && changed && !mutation.pending;

  function submit(event) {
    event.preventDefault();
    if (!canSave) return;
    const target = review ? { review_id: review.id } : { job_id: jobId };
    mutation.submit({ ...target, rating, comment });
  }

  return (
    <form onSubmit={submit} aria-busy={mutation.pending} className="grid gap-4 rounded-2xl border border-brand-line bg-brand-background p-4 sm:p-5">
      <h3 className="font-semibold">{review ? 'Chỉnh sửa đánh giá' : 'Viết đánh giá'}</h3>
      <RatingField rating={rating} setRating={setRating} disabled={mutation.pending} />
      <label className="grid gap-1.5 text-sm font-semibold">
        Bình luận
        <textarea rows={3} required maxLength={2000} value={comment} disabled={mutation.pending}
          placeholder="Bạn đánh giá thế nào về công việc này?"
          onChange={(event) => { setComment(event.target.value); mutation.clearError(); }}
          className={`${fieldStyle} resize-y py-2.5 font-normal`} />
      </label>
      {mutation.error && <p role="alert" className="text-sm font-medium text-rose-800">{mutation.error.status < 500 ? mutation.error.message : 'Chưa thể lưu đánh giá. Vui lòng thử lại.'}</p>}
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <Button type="submit" disabled={!canSave}>
          {mutation.pending ? 'Đang xử lý…' : (review ? 'Lưu thay đổi' : 'Đăng đánh giá')}
        </Button>
        {review && <Button secondary onClick={onCancel} disabled={mutation.pending}>Hủy</Button>}
      </div>
    </form>
  );
}

function ReviewFilters({ selected, counts, total, onSelect }) {
  return (
    <div role="group" aria-label="Lọc theo số sao" className="flex flex-wrap gap-2 border-t border-brand-line pt-4">
      {filterOptions.map((rating) => {
        const active = selected === rating;
        const count = rating === null ? total : counts[rating];
        const colors = active
          ? 'border-brand-selection bg-brand-selection text-white'
          : 'border-brand-line bg-brand-surface text-brand-ink hover:border-brand-blue hover:bg-brand-tint';
        return (
          <button key={rating ?? 'all'} type="button" aria-pressed={active} onClick={() => onSelect(rating)}
            className={`inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-2 text-xs sm:px-4 sm:text-sm ${colors}`}>
            {rating !== null && <span className={active ? 'text-amber-300' : 'text-brand-gold-ink'}><HomeIcon name="star" size={14} filled /></span>}
            <span className="font-semibold">{rating === null ? 'Tất cả' : `${rating} sao`}</span>
            <span className="opacity-80">· {count} đánh giá</span>
          </button>
        );
      })}
    </div>
  );
}

function OwnReviewActions({ review, pending, onEdit, onDelete }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-line bg-brand-background px-4 py-3">
      <div className="flex flex-wrap items-center gap-2.5">
        <p className="text-sm font-semibold">Đánh giá của bạn</p>
        <ReviewStars rating={review.rating} />
      </div>
      <div className="flex flex-wrap gap-2 text-sm">
        <Button secondary disabled={pending} onClick={onEdit}>Chỉnh sửa</Button>
        <button type="button" disabled={pending} onClick={onDelete}
          className="min-h-11 cursor-pointer rounded-xl px-3 font-semibold text-rose-800 hover:bg-rose-50 disabled:opacity-55">
          Xóa đánh giá
        </button>
      </div>
    </div>
  );
}

function ReviewAvatar({ review }) {
  const [failed, setFailed] = useState(false);
  const crop = review.crop;
  const position = crop ? `${crop.x}% ${crop.y}%` : undefined;
  return (
    <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-full bg-brand-tint text-sm font-bold text-brand-link" aria-hidden="true">
      {crop && !failed ? (
        <img src={apiUrl('job_review_avatar', { id: review.id }).href} alt="" loading="lazy" decoding="async"
          onError={() => setFailed(true)} className="size-full object-cover"
          style={{ objectPosition: position, transformOrigin: position, transform: `scale(${crop.zoom})` }} />
      ) : companyInitials(review.author_name)}
    </span>
  );
}

function ReviewItem({ review, text, canReport, canDelete, onReport, onDelete, pending }) {
  return (
    <li className="grid gap-3 rounded-xl border border-brand-line bg-brand-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 items-center gap-3">
          <ReviewAvatar review={review} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <p className="font-semibold wrap-anywhere">{review.author_name}</p>
              <ReviewRole role={review.role} text={text} />
            </div>
            <div className="mt-1 text-xs text-brand-muted"><ServerTime value={review.created} language="vi" /></div>
          </div>
        </div>
        <ReviewStars rating={review.rating} />
      </div>
      <p className="text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap">{review.comment}</p>
      {(canReport || canDelete) && (
        <div className="flex flex-wrap items-center justify-end gap-3 text-sm">
          {canReport && (Boolean(review.reported) ? <span className="text-brand-muted">Đã báo cáo</span> : (
            <button type="button" onClick={onReport} className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg px-2 font-semibold text-brand-link hover:bg-brand-tint">
              <HomeIcon name="flag" size={15} />Báo cáo
            </button>
          ))}
          {canDelete && (
            <button type="button" disabled={pending} onClick={onDelete} className="min-h-10 cursor-pointer rounded-lg px-2 font-semibold text-rose-800 hover:bg-rose-50 disabled:opacity-55">
              Xóa bình luận
            </button>
          )}
        </div>
      )}
    </li>
  );
}

function ReportReviewDialog({ review, refreshSession, onCancel, onReported }) {
  const dialog = useRef(null);
  const titleId = useId();
  const [reason, setReason] = useState('');
  const mutation = useApiMutation('report_job_review', onReported, () => { onCancel(); refreshSession(); });
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  function submit(event) {
    event.preventDefault();
    if (reason.trim()) mutation.submit({ review_id: review.id, reason });
  }

  return (
    <dialog ref={dialog} aria-labelledby={titleId} onCancel={(event) => { event.preventDefault(); if (!mutation.pending) onCancel(); }}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-brand-line bg-brand-surface p-5 text-brand-ink shadow-2xl backdrop:bg-brand-navy/60 sm:p-6">
      <h3 id={titleId} className="font-serif text-2xl font-semibold">Báo cáo bình luận</h3>
      <p className="mt-1 text-sm wrap-anywhere text-brand-muted">Gửi lý do về bình luận của {review.author_name} cho quản trị viên.</p>
      <form className="mt-4 grid gap-4" onSubmit={submit} aria-busy={mutation.pending}>
        <label className="grid gap-1.5 text-sm font-semibold">
          Lý do báo cáo
          <textarea autoFocus required rows={4} maxLength={1000} disabled={mutation.pending} value={reason}
            onChange={(event) => setReason(event.target.value)} className={`${fieldStyle} resize-y py-2.5 font-normal`} />
        </label>
        {mutation.error && <p role="alert" className="text-sm text-rose-800">{mutation.error.message || 'Chưa thể gửi báo cáo. Vui lòng thử lại.'}</p>}
        <div className="flex flex-wrap justify-end gap-2 text-sm">
          <Button secondary onClick={onCancel} disabled={mutation.pending}>Hủy</Button>
          <Button type="submit" disabled={mutation.pending || !reason.trim()}>{mutation.pending ? 'Đang gửi…' : 'Gửi báo cáo'}</Button>
        </div>
      </form>
    </dialog>
  );
}

export default function JobReviews({ job, viewerId, viewerRole, refreshSession, text }) {
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState(null);
  const [editing, setEditing] = useState(false);
  const [report, setReport] = useState(null);
  const [notice, setNotice] = useState('');
  const queryParams = useMemo(() => ({
    job_id: job.id, page, ...(filter === null ? {} : { rating: filter }),
  }), [job.id, page, filter]);
  const query = useApiQuery('job_reviews', undefined, queryParams);
  const adminDeletion = useApiMutation('admin_delete_job_review', () => refreshReviews('Đã xóa bình luận.'), refreshSession);
  const ownDeletion = useApiMutation('remove_job_review', () => refreshReviews('Đã xóa đánh giá của bạn.'), refreshSession);
  const canReport = viewerId != null && Number(viewerId) === Number(job.recruiter_id);

  function refreshReviews(message) {
    setEditing(false);
    setNotice(message);
    query.retry();
  }

  function posted() {
    setFilter(null);
    setPage(1);
    refreshReviews('Đã đăng đánh giá của bạn.');
  }

  function selectFilter(rating) {
    setFilter(rating);
    setPage(1);
  }

  function reported() {
    query.updateData((data) => ({ ...data, reviews: data.reviews.map((item) => item.id === report.id ? { ...item, reported: true } : item) }));
    setReport(null);
    setNotice('Đã gửi báo cáo cho quản trị viên.');
  }

  function remove(review) {
    if (window.confirm(`Xóa bình luận của ${review.author_name}?`)) adminDeletion.submit({ review_id: review.id });
  }

  function removeOwn(review) {
    if (window.confirm('Bạn có muốn xóa đánh giá của mình?')) ownDeletion.submit({ review_id: review.id });
  }

  return (
    <section aria-labelledby="job-reviews-heading" className="grid min-w-0 gap-4 rounded-2xl border border-brand-line bg-brand-surface p-4 sm:gap-5 sm:p-7 lg:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="job-reviews-heading" className="font-serif text-2xl leading-tight font-semibold sm:text-3xl">Đánh giá công việc</h2>
        {query.data && <ReviewSummary average={query.data.average} total={query.data.total} />}
      </div>
      <p role="status" className="text-sm font-medium text-emerald-800 empty:hidden">{notice}</p>
      {(adminDeletion.error || ownDeletion.error) && <p role="alert" className="text-sm text-rose-800">Chưa thể xóa đánh giá. Vui lòng thử lại.</p>}
      <QueryResult query={query} text={text} errorMessage="Chưa tải được đánh giá. Vui lòng thử lại.">
        {({ reviews, pages, page: resultPage, filter_rating, my_review, rating_counts, total }) => (
          <>
            {viewerRole === 'guest' && <a href="#/login" className="w-fit rounded-xl border border-brand-line px-4 py-2.5 text-sm font-semibold text-brand-link hover:bg-brand-tint">Đăng nhập để đánh giá</a>}
            {viewerId && !my_review && <ReviewForm jobId={job.id} onSaved={posted} refreshSession={refreshSession} />}
            {viewerId && my_review && (editing ? (
              <ReviewForm key={my_review.id} review={my_review} onSaved={() => refreshReviews('Đã cập nhật đánh giá của bạn.')}
                onCancel={() => setEditing(false)} refreshSession={refreshSession} />
            ) : (
              <OwnReviewActions review={my_review} pending={ownDeletion.pending} onEdit={() => setEditing(true)} onDelete={() => removeOwn(my_review)} />
            ))}
            <ReviewFilters selected={filter} counts={rating_counts} total={total} onSelect={selectFilter} />
            {filter_rating === filter && resultPage === Math.min(page, pages) ? (
              <>
                {reviews.length > 0 ? (
                  <ul aria-label="Danh sách đánh giá" className="grid gap-3">
                    {reviews.map((review) => (
                      <ReviewItem key={review.id} review={review} text={text} canReport={canReport}
                        canDelete={viewerRole === 'admin' && my_review?.id !== review.id} pending={adminDeletion.pending}
                        onReport={() => setReport(review)} onDelete={() => remove(review)} />
                    ))}
                  </ul>
                ) : (
                  <p role="status" className="rounded-xl border border-brand-line bg-brand-background px-4 py-3 text-sm text-brand-muted">
                    {filter === null ? 'Chưa có đánh giá nào.' : `Chưa có đánh giá ${filter} sao.`}
                  </p>
                )}
                <ReviewPagination page={resultPage} pages={pages} onPage={setPage} />
              </>
            ) : <p role="status" className="text-sm text-brand-muted">Đang tải đánh giá…</p>}
          </>
        )}
      </QueryResult>
      {report && <ReportReviewDialog review={report} refreshSession={refreshSession} onCancel={() => setReport(null)} onReported={reported} />}
    </section>
  );
}
