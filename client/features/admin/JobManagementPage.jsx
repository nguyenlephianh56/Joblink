import { useEffect, useId, useRef, useState } from 'react';
import { selectList } from '../../shared/api.js';
import { Button, fieldStyle } from '../../shared/FormControls.jsx';
import QueryResult from '../../shared/QueryResult.jsx';
import { useApiMutation } from '../../shared/useApiMutation.js';
import { useApiQuery } from '../../shared/useApiQuery.js';
import HomeIcon from '../jobs/HomeIcon.jsx';
import { searchText } from '../jobs/jobDiscovery.js';
import { AdminJobCard } from './AdminPages.jsx';

const readJobs = selectList('jobs');

function HidePostingDialog({ job, mutation, text, onClose }) {
  const dialog = useRef(null);
  const title = useId();
  const copy = text.adminDashboard.visibility;
  const [reason, setReason] = useState('');

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  function submit(event) {
    event.preventDefault();
    if (reason.trim()) mutation.submit({ job_id: job.id, hidden: true, reason: reason.trim() });
  }

  return (
    <dialog ref={dialog} aria-labelledby={title} onCancel={(event) => { event.preventDefault(); if (!mutation.pending) onClose(); }}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-[20px] border border-brand-line bg-brand-surface p-5 text-brand-ink shadow-2xl backdrop:bg-brand-navy/55 sm:p-6">
      <h3 id={title} className="font-serif text-2xl font-semibold">{copy.hide}</h3>
      <p className="mt-2 text-sm font-semibold wrap-anywhere">{job.title}</p>
      <p className="mt-1 text-sm text-brand-muted">{copy.notice}</p>
      <form onSubmit={submit} aria-busy={mutation.pending} className="mt-4 grid gap-4">
        <label className="grid gap-1.5 text-sm font-semibold">
          <span>{copy.reason}</span>
          <textarea autoFocus required maxLength={1000} rows={4} disabled={mutation.pending} value={reason} onChange={(event) => setReason(event.target.value)}
            className={`${fieldStyle} resize-y py-2.5 font-normal`} />
        </label>
        {mutation.error && <p role="alert" className="text-sm text-rose-800">{text.saveError}</p>}
        <div className="flex flex-wrap justify-end gap-2 text-sm">
          <Button secondary onClick={onClose} disabled={mutation.pending}>{copy.cancel}</Button>
          <Button type="submit" disabled={mutation.pending || !reason.trim()}>{mutation.pending ? text.accountWorking : copy.hideAndSend}</Button>
        </div>
      </form>
    </dialog>
  );
}

export default function JobManagementPage({ text, language, refreshSession, onChange }) {
  const copy = text.adminDashboard.visibility;
  const query = useApiQuery('admin_postings', readJobs);
  const [status, setStatus] = useState('approved');
  const [keyword, setKeyword] = useState('');
  const [selectedJob, setSelectedJob] = useState(null);
  const mutation = useApiMutation('job_visibility', () => {
    setSelectedJob(null);
    query.retry();
    onChange();
  }, refreshSession);
  const term = searchText(keyword);

  return (
    <div className="grid min-w-0 gap-4 sm:gap-6">
      <div className="flex flex-wrap items-center gap-2.5">
        <div role="group" aria-label={text.jobStatus} className="flex flex-wrap gap-2">
          {[['approved', copy.visible], ['hidden', text.hidden]].map(([key, label]) => (
            <button key={key} type="button" aria-pressed={status === key} onClick={() => setStatus(key)}
              className="min-h-11 cursor-pointer rounded-full border border-brand-line bg-brand-surface px-4 text-sm font-semibold hover:border-brand-blue aria-pressed:border-brand-selection aria-pressed:bg-brand-selection aria-pressed:text-white">{label}</button>
          ))}
        </div>
        <label className="flex min-h-11 min-w-0 grow basis-56 items-center gap-2 rounded-full border border-brand-line bg-brand-surface px-4 text-brand-muted focus-within:border-brand-blue sm:max-w-sm">
          <HomeIcon name="search" size={17} />
          <input type="search" aria-label={copy.search} placeholder={copy.search} value={keyword} onChange={(event) => setKeyword(event.target.value)} className="min-w-0 flex-1 rounded-md py-2 text-sm text-brand-ink" />
        </label>
      </div>
      {mutation.error && !selectedJob && <p role="alert" className="text-sm text-rose-800">{text.saveError}</p>}
      <QueryResult query={query} text={text} errorMessage={text.recordsError} onPermissionError={refreshSession}>
        {(jobs) => {
          const visible = jobs.filter((job) => job.status === status && searchText(`${job.title} ${job.company}`).includes(term));
          return visible.length ? <ul className="grid gap-3 sm:gap-4">
            {visible.map((job) => (
              <AdminJobCard key={job.id} job={job} text={text} language={language}>
                {job.status === 'hidden'
                  ? <Button secondary disabled={mutation.pending} onClick={() => mutation.submit({ job_id: job.id, hidden: false })}>{copy.restore}</Button>
                  : <Button secondary disabled={mutation.pending} aria-haspopup="dialog" onClick={() => { mutation.clearError(); setSelectedJob(job); }}>{copy.hide}</Button>}
              </AdminJobCard>
            ))}
          </ul> : <p role="status" className="rounded-[20px] border border-brand-line bg-brand-surface p-5 text-sm text-brand-muted">{text.jobsNoMatch}</p>;
        }}
      </QueryResult>
      {selectedJob && <HidePostingDialog job={selectedJob} mutation={mutation} text={text} onClose={() => setSelectedJob(null)} />}
    </div>
  );
}
