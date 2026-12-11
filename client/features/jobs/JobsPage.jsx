import { useState } from 'react';
import { selectList } from '../../shared/api.js';
import QueryResult from '../../shared/QueryResult.jsx';
import { useApiQuery } from '../../shared/useApiQuery.js';
import JobDetail from './JobDetail.jsx';
import { initialJobSearch } from './jobDiscovery.js';
import JobsHome from './JobsHome.jsx';

const readJobs = selectList('jobs');

export default function JobsPage({ text, language, jobId, candidateId, viewerId, viewerRole, refreshSession }) {
  const query = useApiQuery('jobs', readJobs);
  const [search, setSearch] = useState(initialJobSearch);

  if (!jobId) {
    return <JobsHome query={query} search={search} setSearch={setSearch} text={text} language={language} viewerRole={viewerRole} refreshSession={refreshSession} />;
  }

  return (
    <section className="grid gap-5" aria-label={text.jobs}>
      <QueryResult query={query} text={text} errorMessage={text.jobsError} loadingMessage={text.jobsLoading}>
        {(jobs) => <JobDetail job={jobs.find((job) => String(job.id) === jobId)} text={text} language={language} candidateId={candidateId} viewerId={viewerId} viewerRole={viewerRole} refreshSession={refreshSession} />}
      </QueryResult>
    </section>
  );
}
