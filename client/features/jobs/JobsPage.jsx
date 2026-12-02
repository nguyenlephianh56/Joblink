import { useState } from 'react';
import { selectList } from '../../shared/api.js';
import QueryResult from '../../shared/QueryResult.jsx';
import ServerTime from '../../shared/ServerTime.jsx';
import { useApiQuery } from '../../shared/useApiQuery.js';
import ApplyButton from '../applications/ApplyButton.jsx';
import { FavoriteJobButton } from '../favorites/FavoritesPage.jsx';
import { DemoJobLabel, JobCover } from './JobMedia.jsx';
import { initialJobSearch } from './jobDiscovery.js';
import JobsHome from './JobsHome.jsx';

const readJobs = selectList('jobs');

function JobDetail({ job, text, language, candidateId, refreshSession }) {
  return (
    <div className="grid gap-5">
      <a href="#/jobs" className="w-fit rounded-sm font-semibold text-brand-link underline underline-offset-4">{text.backToJobs}</a>
      {job ? (
        <article className="grid gap-5">
          <header className="grid gap-2 rounded-2xl border border-brand-line bg-brand-tint p-6 sm:p-9">
            <JobCover file={job.cover_image} eager className="mb-4 max-h-80" />
            <p className="font-semibold wrap-anywhere text-brand-link">{job.company}</p>
            <h1 className="font-serif text-3xl font-bold wrap-anywhere sm:text-4xl">{job.title}</h1>
            <p className="text-sm text-brand-muted"><ServerTime value={job.created} language={language} /></p>
            <DemoJobLabel job={job} text={text} />
            {candidateId !== null && (
              <div key={`${candidateId}:${job.id}`} className="mt-3 flex flex-wrap items-start gap-3">
                <ApplyButton jobId={job.id} refreshSession={refreshSession} text={text} />
                <FavoriteJobButton jobId={job.id} refreshSession={refreshSession} text={text} />
              </div>
            )}
          </header>
          <div className="rounded-2xl border border-brand-line bg-white p-6 sm:p-9">
            <h2 className="text-xl font-semibold">{text.jobDetails}</h2>
            <p className="mt-3 leading-7 wrap-anywhere whitespace-pre-wrap text-brand-muted">{job.description}</p>
          </div>
        </article>
      ) : <h1 className="font-serif text-3xl font-bold">{text.jobUnavailable}</h1>}
    </div>
  );
}

export default function JobsPage({ text, language, jobId, candidateId, viewerRole, refreshSession }) {
  const query = useApiQuery('jobs', readJobs);
  const [search, setSearch] = useState(initialJobSearch);

  if (!jobId) {
    return <JobsHome query={query} search={search} setSearch={setSearch} text={text} language={language} viewerRole={viewerRole} refreshSession={refreshSession} />;
  }

  return (
    <section className="grid gap-5" aria-label={text.jobs}>
      <QueryResult query={query} text={text} errorMessage={text.jobsError} loadingMessage={text.jobsLoading}>
        {(jobs) => <JobDetail job={jobs.find((job) => String(job.id) === jobId)} text={text} language={language} candidateId={candidateId} refreshSession={refreshSession} />}
      </QueryResult>
    </section>
  );
}
