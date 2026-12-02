import { useMemo } from 'react';
import { selectList } from '../../shared/api.js';
import { languageNames } from '../../shared/i18n/messages.js';
import QueryResult from '../../shared/QueryResult.jsx';
import ServerTime from '../../shared/ServerTime.jsx';
import { useApiQuery } from '../../shared/useApiQuery.js';

const readApplicants = selectList('applicants');

function ApplicantCard({ applicant, language, text }) {
  const hasCv = Number(applicant.has_cv) === 1;

  return (
    <li className="grid min-w-0 gap-3 rounded-2xl border border-brand-line bg-white p-5">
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
    </li>
  );
}

export default function ApplicantsPage({ job, language, refreshSession, text }) {
  const params = useMemo(() => ({ job_id: job.id }), [job.id]);
  const query = useApiQuery('applicants', readApplicants, params);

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
            {applicants.map((applicant) => <ApplicantCard key={applicant.user_id} applicant={applicant} language={language} text={text} />)}
          </ul>
        ) : <p role="status" className="text-brand-muted">{text.applicantsEmpty}</p>}
      </QueryResult>
    </>
  );
}
