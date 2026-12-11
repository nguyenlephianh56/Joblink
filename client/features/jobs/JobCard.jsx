import ServerTime from '../../shared/ServerTime.jsx';
import { DemoJobLabel, JobCover } from './JobMedia.jsx';

const statusStyles = {
  pending: 'bg-amber-50 text-amber-900',
  approved: 'bg-emerald-50 text-emerald-900',
  rejected: 'bg-rose-50 text-rose-900',
  hidden: 'bg-slate-100 text-slate-700',
};

export function JobStatusBadge({ status, text }) {
  return <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[status]}`}>{text[status]}</span>;
}

export default function JobCard({ job, text, language, publicLink, children }) {
  return (
    <article className="grid gap-3 rounded-2xl border border-brand-line bg-brand-surface p-5 shadow-xs sm:p-6">
      <JobCover file={job.cover_image} />
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold wrap-anywhere">{job.title}</h2>
          <p className="mt-1 text-sm wrap-anywhere text-brand-muted">{job.company}</p>
        </div>
        {!publicLink && <JobStatusBadge status={job.status} text={text} />}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-brand-muted">
        <DemoJobLabel job={job} text={text} />
        <ServerTime value={job.created} language={language} />
        {job.recruiter_username && <span className="wrap-anywhere">{text.postedBy} {job.recruiter_username}</span>}
      </div>
      {publicLink ? (
        <a className="w-fit rounded-sm font-semibold text-brand-link underline-offset-4 hover:underline" href={`#/jobs/${job.id}`}>
          {text.viewJob}
        </a>
      ) : (
        <details>
          <summary className="w-fit cursor-pointer rounded-sm font-semibold text-brand-link">{text.jobDescription}</summary>
          <p className="mt-3 leading-7 wrap-anywhere whitespace-pre-wrap text-brand-muted">{job.description}</p>
        </details>
      )}
      {children}
    </article>
  );
}

export function JobGrid({ jobs, language, text, publicLinks, renderActions }) {
  return (
    <ul className={`grid grid-cols-1 items-start gap-4 sm:grid-cols-2 ${publicLinks ? 'xl:grid-cols-3' : ''}`}>
      {jobs.map((job) => (
        <li key={job.id} className="min-w-0">
          <JobCard job={job} text={text} language={language} publicLink={publicLinks}>{renderActions?.(job)}</JobCard>
        </li>
      ))}
    </ul>
  );
}
