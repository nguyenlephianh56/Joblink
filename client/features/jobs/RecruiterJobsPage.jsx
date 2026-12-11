import { selectList } from '../../shared/api.js';
import QueryResult from '../../shared/QueryResult.jsx';
import { useApiQuery } from '../../shared/useApiQuery.js';
import ApplicantsPage from '../applications/ApplicantsPage.jsx';
import { JobGrid } from './JobCard.jsx';

const readJobs = selectList('jobs');

function RecruiterJobList({ jobs, text, language }) {
  if (!jobs.length) return <p role="status" className="text-brand-muted">{text.myJobsEmpty}</p>;

  return <JobGrid jobs={jobs} text={text} language={language} renderActions={(job) => (
    <div className="flex flex-wrap gap-x-5 gap-y-2">
      <a className="rounded-sm font-semibold text-brand-link underline-offset-4 hover:underline" href={`#/my-jobs/${job.id}/applicants`}>{text.viewApplicants}</a>
      {job.status === 'hidden' && <a className="rounded-sm font-semibold text-brand-link underline-offset-4 hover:underline" href="#/messages/system">{text.chatPage.system}</a>}
    </div>
  )} />;
}

export default function RecruiterJobsPage({ applicantJobId, text, language, refreshSession }) {
  const query = useApiQuery('my_jobs', readJobs);

  function renderJobs(jobs) {
    if (!applicantJobId) return <RecruiterJobList jobs={jobs} text={text} language={language} />;
    const job = jobs.find((item) => String(item.id) === applicantJobId);
    if (!job) return <h1 className="font-serif text-3xl font-bold">{text.jobUnavailable}</h1>;
    return <ApplicantsPage key={job.id} job={job} language={language} text={text} refreshSession={refreshSession} />;
  }

  return (
    <section className="grid gap-5" aria-label={applicantJobId ? text.applicants : text['my-jobs']}>
      {applicantJobId ? (
        <a className="w-fit rounded-sm font-semibold text-brand-link underline underline-offset-4" href="#/my-jobs">{text.backToOwnJobs}</a>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-serif text-3xl font-bold sm:text-4xl">{text['my-jobs']}</h1>
          <a className="rounded-xl bg-brand-blue px-4 py-3 font-semibold text-brand-navy hover:bg-brand-blue-hover" href="#/post-job">{text['post-job']}</a>
        </div>
      )}
      <QueryResult query={query} text={text} errorMessage={text.jobsError} onPermissionError={refreshSession}>
        {renderJobs}
      </QueryResult>
    </section>
  );
}
