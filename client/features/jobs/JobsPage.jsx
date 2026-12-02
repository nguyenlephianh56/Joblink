import { useState } from 'react';
import { selectList } from '../../shared/api.js';
import { Field } from '../../shared/FormControls.jsx';
import QueryResult from '../../shared/QueryResult.jsx';
import ServerTime from '../../shared/ServerTime.jsx';
import { useApiQuery } from '../../shared/useApiQuery.js';
import ApplyButton from '../applications/ApplyButton.jsx';
import { FavoriteJobButton } from '../favorites/FavoritesPage.jsx';
import { JobGrid } from './JobCard.jsx';
import { DemoJobLabel, JobCover } from './JobMedia.jsx';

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

function PublicJobList({ jobs, keyword, changeKeyword, language, text }) {
  const term = keyword.trim().toLocaleLowerCase(language);
  const matching = jobs.filter((job) => `${job.title} ${job.company}`.toLocaleLowerCase(language).includes(term));

  return (
    <>
      <div className="rounded-2xl border border-brand-line bg-brand-tint p-5 sm:p-7">
        <h1 className="mb-4 font-serif text-3xl font-bold tracking-tight sm:text-4xl">{text.jobs}</h1>
        <div className="max-w-lg">
          <Field type="search" label={text.searchJobs} value={keyword} onChange={(event) => changeKeyword(event.target.value)} />
        </div>
      </div>
      {matching.length > 0
        ? <JobGrid jobs={matching} text={text} language={language} publicLinks />
        : <p role="status" className="text-brand-muted">{jobs.length ? text.jobsNoMatch : text.jobsEmpty}</p>}
    </>
  );
}

export default function JobsPage({ text, language, jobId, candidateId, refreshSession }) {
  const query = useApiQuery('jobs', readJobs);
  const [keyword, setKeyword] = useState('');

  return (
    <section className="grid gap-5" aria-label={text.jobs}>
      {query.status !== 'ready' && !jobId && <h1 className="font-serif text-3xl font-bold sm:text-4xl">{text.jobs}</h1>}
      <QueryResult query={query} text={text} errorMessage={text.jobsError} loadingMessage={text.jobsLoading}>
        {(jobs) => jobId
          ? <JobDetail job={jobs.find((job) => String(job.id) === jobId)} text={text} language={language} candidateId={candidateId} refreshSession={refreshSession} />
          : <PublicJobList jobs={jobs} keyword={keyword} changeKeyword={setKeyword} text={text} language={language} />}
      </QueryResult>
    </section>
  );
}
