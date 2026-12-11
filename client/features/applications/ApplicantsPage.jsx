import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { apiUrl, selectList } from '../../shared/api.js';
import { Button, Field, fieldStyle } from '../../shared/FormControls.jsx';
import { languageNames } from '../../shared/i18n/messages.js';
import QueryResult from '../../shared/QueryResult.jsx';
import ServerTime from '../../shared/ServerTime.jsx';
import { useApiMutation } from '../../shared/useApiMutation.js';
import { useApiQuery } from '../../shared/useApiQuery.js';
import CvPreview from '../cv/CvPreview.jsx';
import { readSubmittedCv } from '../cv/cvDraft.js';
import '../cv/cv.css';

const readApplicants = selectList('applicants');
export const applicationStatuses = ['submitted', 'reviewing', 'interview', 'rejected'];

function SubmittedCv({ params, text, language, onClose, refreshSession }) {
  const dialog = useRef(null);
  const title = useId();
  const query = useApiQuery('application_file', readSubmittedCv, params);

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  return (
    <dialog ref={dialog} aria-labelledby={title} onCancel={(event) => { event.preventDefault(); onClose(); }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-4xl overflow-y-auto rounded-2xl bg-brand-surface text-brand-ink shadow-xl backdrop:bg-brand-navy/55">
      <header className="flex items-center justify-between gap-3 p-4">
        <h2 id={title} className="font-serif text-xl font-semibold">{text.applyDialog.viewWebCv}</h2>
        <Button secondary onClick={onClose}>{text.applyDialog.close}</Button>
      </header>
      <QueryResult query={query} text={text} errorMessage={text.recordsError} onPermissionError={refreshSession}>
        {(draft) => <CvPreview draft={draft} copy={text.cvBuilder} language={language} />}
      </QueryResult>
    </dialog>
  );
}

export function ApplicantFiles({ files, jobId, userId, text, language, refreshSession }) {
  const [preview, setPreview] = useState(null);
  return (
    <>
      <ul className="grid gap-2 border-t border-brand-line pt-3 text-sm">
        {files.map((file, index) => {
          const params = { job_id: jobId, user_id: userId, file: index + 1 };
          return <li key={index}>
            {file.mime === 'application/json' ? (
              <button type="button" onClick={() => setPreview(params)} className="cursor-pointer font-semibold text-brand-link underline-offset-4 hover:underline">{text.applyDialog.viewWebCv}</button>
            ) : file.url ? (
              <a href={file.url} target="_blank" rel="noopener noreferrer" className="font-semibold wrap-anywhere text-brand-link hover:underline">{file.name}</a>
            ) : (
              <a href={apiUrl('application_file', params).href} download className="font-semibold wrap-anywhere text-brand-link underline-offset-4 hover:underline">{text.applyDialog.download} {file.name}</a>
            )}
          </li>;
        })}
      </ul>
      {preview && <SubmittedCv params={preview} text={text} language={language} onClose={() => setPreview(null)} refreshSession={refreshSession} />}
    </>
  );
}

function ApplicantReview({ applicant, jobId, text, onReviewed, refreshSession }) {
  const copy = text.profileWorkspace.applications;
  const [status, setStatus] = useState(applicant.review_status || 'submitted');
  const mutation = useApiMutation('review_application', (result) => onReviewed(applicant.user_id, result), refreshSession);
  return <form className="grid gap-2 border-t border-brand-line pt-3" onSubmit={(event) => {
    event.preventDefault();
    mutation.submit({ ...Object.fromEntries(new FormData(event.currentTarget)), job_id: jobId, user_id: applicant.user_id });
  }}>
    <label className="grid gap-1 text-sm font-semibold">{copy.status}
      <select className={fieldStyle} name="status" value={status} disabled={mutation.pending} onChange={(event) => setStatus(event.target.value)}>
        {applicationStatuses.map((value) => <option value={value} key={value}>{copy[value]}</option>)}
      </select>
    </label>
    {status === 'interview' && <>
      <Field label={copy.time} type="datetime-local" name="interview_at" defaultValue={applicant.interview_at?.replace(' ', 'T').slice(0, 16)} required />
      <Field label={copy.format} name="interview_format" defaultValue={applicant.interview_format ?? ''} maxLength={100} required />
    </>}
    <div><Button secondary type="submit" disabled={mutation.pending}>{mutation.pending ? text.accountWorking : copy.save}</Button></div>
    {mutation.error && <p role="alert" className="text-sm text-rose-800">{mutation.error.status === 400 ? copy.invalid : text.recordsError}</p>}
  </form>;
}

function ApplicantCard({ applicant, jobId, language, text, refreshSession, onReviewed }) {
  const hasCv = Number(applicant.has_cv) === 1;

  return (
    <li className="grid min-w-0 gap-3 rounded-2xl border border-brand-line bg-brand-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="font-semibold wrap-anywhere">{applicant.username}</h2>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${hasCv ? 'bg-emerald-50 text-emerald-900' : 'bg-slate-100 text-brand-muted'}`}>
          {hasCv ? text.hasCv : text.noCv}
        </span>
      </div>
      <dl className="grid gap-2 text-sm">
        <div className="flex flex-wrap gap-x-2">
          <dt className="text-brand-muted">{text.appliedAt}</dt>
          <dd><ServerTime value={applicant.created} language={language} showTime /></dd>
        </div>
        <div className="flex flex-wrap gap-x-2">
          <dt className="text-brand-muted">{text.accountLanguage}</dt>
          <dd lang={applicant.lang}>{languageNames[applicant.lang]}</dd>
        </div>
      </dl>
      {applicant.files?.length > 0 && <ApplicantFiles files={applicant.files} jobId={jobId} userId={applicant.user_id} text={text} language={language} refreshSession={refreshSession} />}
      <ApplicantReview applicant={applicant} jobId={jobId} text={text} refreshSession={refreshSession} onReviewed={onReviewed} />
    </li>
  );
}

export default function ApplicantsPage({ job, language, refreshSession, text }) {
  const params = useMemo(() => ({ job_id: job.id }), [job.id]);
  const query = useApiQuery('applicants', readApplicants, params);

  function onReviewed(id, fields) {
    query.updateData((rows) => rows.map((row) => row.user_id === id ? { ...row, ...fields } : row));
  }

  return (
    <>
      <header className="grid gap-2 rounded-2xl border border-brand-line bg-brand-tint p-5 sm:p-7">
        <h1 className="font-serif text-3xl font-bold sm:text-4xl">{text.applicants}</h1>
        <p className="font-semibold wrap-anywhere">{job.title}</p>
        <p className="text-sm wrap-anywhere text-brand-muted">{job.company}</p>
      </header>
      <QueryResult query={query} text={text} errorMessage={query.error?.status === 404 ? text.jobUnavailable : text.recordsError} onPermissionError={refreshSession}>
        {(applicants) => applicants.length ? (
          <ul className="grid gap-4 sm:grid-cols-2">
            {applicants.map((applicant) => <ApplicantCard key={applicant.user_id} applicant={applicant} jobId={job.id} language={language} text={text} refreshSession={refreshSession} onReviewed={onReviewed} />)}
          </ul>
        ) : <p role="status" className="text-brand-muted">{text.applicantsEmpty}</p>}
      </QueryResult>
    </>
  );
}
