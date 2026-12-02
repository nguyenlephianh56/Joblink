import { selectList } from '../../shared/api.js';
import QueryResult from '../../shared/QueryResult.jsx';
import { useApiQuery } from '../../shared/useApiQuery.js';
import { JobGrid } from './JobCard.jsx';

const readJobs = selectList('jobs');

export default function RecruiterJobsPage({ text, language, refreshSession }) {
  const query = useApiQuery('my_jobs', readJobs);

  return (
    <section className="grid gap-5" aria-labelledby="my-jobs-heading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 id="my-jobs-heading" className="font-serif text-3xl font-bold sm:text-4xl">{text['my-jobs']}</h1>
        <a className="rounded-xl bg-brand-blue px-4 py-3 font-semibold text-brand-navy hover:bg-brand-blue-hover" href="#/post-job">{text['post-job']}</a>
      </div>
      <QueryResult query={query} text={text} errorMessage={text.jobsError} onPermissionError={refreshSession}>
        {(jobs) => jobs.length > 0
          ? <JobGrid jobs={jobs} text={text} language={language} />
          : <p role="status" className="text-brand-muted">{text.myJobsEmpty}</p>}
      </QueryResult>
    </section>
  );
}
