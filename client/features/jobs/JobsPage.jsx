import RetryNotice from '../../shared/RetryNotice.jsx';
import { useApiQuery } from '../../shared/useApiQuery.js';

function readJobs(data) {
  if (!Array.isArray(data?.jobs)) throw new Error('Dữ liệu việc làm không hợp lệ.');
  return data.jobs;
}

function JobCard({ job, text }) {
  return (
    <article className="rounded-2xl border border-brand-line bg-white p-5 shadow-xs sm:p-6">
      <h2 className="text-lg font-semibold wrap-break-word">{job.title}</h2>
      <p className="mt-1 text-sm wrap-break-word text-brand-muted">{job.company}</p>
      <details className="mt-5">
        <summary className="cursor-pointer rounded-sm text-sm font-semibold text-brand-link">
          {text.jobDescription}
        </summary>
        <p className="mt-3 text-sm leading-6 wrap-break-word whitespace-pre-wrap text-brand-muted">
          {job.description}
        </p>
      </details>
    </article>
  );
}

function JobResults({ query, text }) {
  if (query.status === 'loading') return <p role="status" className="text-brand-muted">{text.jobsLoading}</p>;
  if (query.status === 'error') {
    return <RetryNotice message={text.jobsError} onRetry={query.retry} retryLabel={text.retry} />;
  }
  if (query.data.length === 0) return <p role="status" className="text-brand-muted">{text.jobsEmpty}</p>;

  return (
    <ul className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
      {query.data.map((job) => (
        <li key={job.id} className="min-w-0">
          <JobCard job={job} text={text} />
        </li>
      ))}
    </ul>
  );
}

export default function JobsPage({ text }) {
  const query = useApiQuery('jobs', readJobs);

  return (
    <section aria-labelledby="jobs-heading">
      <h1 id="jobs-heading" className="mb-6 font-serif text-3xl font-bold tracking-tight sm:text-4xl">
        {text.jobs}
      </h1>
      <JobResults query={query} text={text} />
    </section>
  );
}
