import { JobGrid } from '../jobs/JobCard.jsx';
import { useState } from 'react';
import { selectList } from '../../shared/api.js';
import { Button } from '../../shared/FormControls.jsx';
import QueryResult from '../../shared/QueryResult.jsx';
import { useApiMutation } from '../../shared/useApiMutation.js';
import { useApiQuery } from '../../shared/useApiQuery.js';
import ApplyButton from '../applications/ApplyButton.jsx';
import ProfileOverview from '../auth/ProfileOverview.jsx';
import { useChat } from '../chat/ChatProvider.jsx';
import { webCvLibrary } from '../cv/cvLibrary.js';
import HomeIcon from '../jobs/HomeIcon.jsx';
import { DemoJobLabel, JobCover } from '../jobs/JobMedia.jsx';
import { getJobOptions } from '../jobs/jobDiscovery.js';
import { favoriteEntries, visibleFavorites } from './favoriteJobs.js';
import FavoritesSidebar from './FavoritesSidebar.jsx';

const readFavorites = selectList('jobs');
const readApplications = selectList('applications');
const readCv = (data) => data?.has_cv === true;
const emptyFilters = { keyword: '', sector: '', deadline: '', sort: 'newest' };

export function useFavorites(refreshSession) {
  const query = useApiQuery('fav', readFavorites);
  const mutation = useApiMutation('fav', ({ saved, job_id }) => {
    if (saved) query.retry();
    else query.updateData((jobs) => jobs.filter((job) => String(job.id) !== String(job_id)));
  }, refreshSession);
  return { query, mutation };
}

export function FavoriteError({ error, text }) {
  if (!error) return null;
  return <p role="alert" className="text-sm text-rose-800">{error.status === 404 ? text.jobUnavailable : text.saveError}</p>;
}

export function FavoriteJobButton({ jobId, refreshSession, text, icon }) {
  const { query, mutation } = useFavorites(refreshSession);

  return (
    <div className="grid items-start gap-2">
      <QueryResult query={query} text={text} errorMessage={text.recordsError} onPermissionError={refreshSession}>
        {(jobs) => {
          const saved = jobs.some((job) => String(job.id) === String(jobId));
          return (
            <Button secondary aria-pressed={saved} disabled={mutation.pending} onClick={() => mutation.submit({ job_id: jobId, saved: !saved })}>
              {icon}{saved ? text.unsaveJob : text.saveJob}
            </Button>
          );
        }}
      </QueryResult>
      <FavoriteError error={mutation.error} text={text} />
    </div>
  );
}

function SavedHeader({ totals, language, text }) {
  const copy = text.favoritesPage;
  const counts = [[text.favorites, totals.saved], [copy.soon, totals.soon, true], [text.profilePage.applications, totals.applied]];
  return <ProfileOverview id="favorites-heading" title={copy.title} accent={copy.accent} intro={copy.intro} label={copy.profile} counts={counts} language={language} />;
}

function FilterSelect({ label, options, value, onChange, primary }) {
  const colors = primary ? 'border-brand-navy bg-brand-navy text-white' : 'border-brand-line bg-white text-brand-navy';
  return (
    <label className="relative flex min-w-0 grow sm:grow-0">
      <select aria-label={label} value={value} onChange={onChange}
        className={`min-h-11 w-full min-w-0 cursor-pointer appearance-none rounded-full border py-2 pr-8 pl-3 text-xs font-semibold sm:pl-4 sm:text-sm ${colors}`}>
        {options.map(([key, title]) => <option key={key} value={key} className="bg-white text-brand-navy">{title}</option>)}
      </select>
      <span className={`pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 ${primary ? 'text-white' : 'text-brand-link'}`}><HomeIcon name="chevron" size={13} /></span>
    </label>
  );
}

function SavedFilters({ filters, setFilters, sectors, text }) {
  const copy = text.favoritesPage;
  const change = (field) => (event) => setFilters({ ...filters, [field]: event.target.value });
  const deadlineOptions = [['', text.jobDeadline], ['soon', copy.soon], ['open', copy.open], ['expired', copy.expired]];
  const sortOptions = [['newest', copy.newest], ['oldest', copy.oldest], ['deadline', copy.dueFirst]];
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2.5">
      <label className="flex min-h-11 min-w-40 grow basis-full items-center gap-2 rounded-full border border-brand-line bg-white px-4 text-brand-muted focus-within:border-brand-blue sm:basis-48">
        <HomeIcon name="search" size={17} />
        <input type="search" aria-label={copy.search} placeholder={copy.search} value={filters.keyword} onChange={change('keyword')}
          className="min-w-0 flex-1 rounded-md py-2 text-sm text-brand-navy placeholder:text-brand-muted" />
      </label>
      <FilterSelect label={text.jobSector} options={[[ '', text.jobSector], ...sectors.map((sector) => [sector, sector])]} value={filters.sector} onChange={change('sector')} />
      <FilterSelect label={text.jobDeadline} options={deadlineOptions} value={filters.deadline} onChange={change('deadline')} />
      <FilterSelect label={copy.sorting} options={sortOptions} value={filters.sort} onChange={change('sort')} primary />
    </div>
  );
}

function SavedCard({ entry, applied, candidateId, onApplied, numbers, text, favoriteMutation, refreshSession }) {
  const { job, days, expired, soon, salary, location } = entry;
  const copy = text.favoritesPage;
  const chat = useChat();
  const due = expired ? copy.expired : (days === 0 ? copy.today : copy.remaining.replace('{days}', numbers.format(days)));
  return (
    <article className="flex h-full min-w-0 flex-col overflow-hidden rounded-[20px] border border-brand-line bg-white shadow-[0_8px_25px_rgba(11,37,64,.06)] transition-shadow hover:shadow-[0_10px_30px_rgba(11,37,64,.11)]">
      <div className="relative h-32 overflow-hidden bg-brand-tint">
        <div className={`h-full [&>img]:rounded-none ${expired ? 'opacity-45 saturate-50' : ''}`}><JobCover file={job.cover_image} fallback="joblink-workplace.jpg" className="h-full" /></div>
        {(soon || expired) && <span className="absolute top-3 left-3 rounded-full bg-[#f9f0d9] px-2.5 py-1 text-xs font-semibold text-[#765814]">{due}</span>}
        <button type="button" disabled={favoriteMutation.pending} aria-label={`${text.unsaveJob} · ${job.title}`} aria-pressed="true"
          onClick={() => favoriteMutation.submit({ job_id: job.id, saved: false })}
          className="absolute top-3 right-3 grid size-11 cursor-pointer place-items-center rounded-full bg-white text-brand-link shadow-sm transition-colors hover:bg-brand-tint disabled:cursor-wait disabled:opacity-70">
          <HomeIcon name="heart" size={18} filled />
        </button>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3 p-4">
        <div className="grid gap-1">
          <p className="text-xs wrap-anywhere text-brand-muted">{job.company}</p>
          <h2 className={`font-semibold leading-snug wrap-anywhere ${expired ? 'text-brand-muted' : 'text-brand-navy'}`}><a href={`#/jobs/${job.id}`} className="hover:text-brand-link hover:underline">{job.title}</a></h2>
          <p className="text-xs leading-relaxed wrap-anywhere text-brand-muted">{[salary || text.jobSalaryUnknown, location].filter(Boolean).join(' · ')}</p>
          <DemoJobLabel job={job} text={text} />
        </div>
        <div className="mt-auto grid grid-cols-[minmax(0,1fr)_auto] gap-2 text-sm">
          {expired ? <Button secondary={applied} disabled>{applied ? text.applicationSubmitted : text.applyForJob}</Button> : (
            <ApplyButton job={job} candidateId={candidateId} refreshSession={refreshSession} text={text} applied={applied} compact onApplied={onApplied} />
          )}
          <button type="button" aria-label={`${text.chatWithRecruiter} · ${job.company}`} disabled={!chat || !job.recruiter_id || expired}
            onClick={() => chat.openWidget(Number(job.recruiter_id))}
            className="grid size-11 cursor-pointer place-items-center rounded-xl border border-brand-blue bg-white text-brand-link hover:bg-brand-tint disabled:cursor-not-allowed disabled:opacity-55"><HomeIcon name="chat" size={17} /></button>
        </div>
      </div>
    </article>
  );
}

function SavedListing({ entries, applied, currentUserId, language, numbers, text, mutation, refreshSession, onApplied }) {
  const [filters, setFilters] = useState(emptyFilters);
  const visible = visibleFavorites(entries, filters);
  return (
    <section className="grid min-w-0 content-start gap-5" aria-label={text.favorites}>
      <SavedFilters filters={filters} setFilters={setFilters} sectors={getJobOptions(entries, 'sector', language)} text={text} />
      {visible.length ? (
        <ul className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 xl:gap-5">
          {visible.map((entry) => <li className="min-w-0" key={entry.job.id}>
            <SavedCard entry={entry} applied={applied.has(String(entry.job.id))} candidateId={currentUserId} onApplied={onApplied}
              numbers={numbers} text={text} favoriteMutation={mutation} refreshSession={refreshSession} />
          </li>)}
        </ul>
      ) : <div className="grid justify-items-center gap-3 rounded-[20px] border border-brand-line bg-white px-5 py-9 text-center">
        <span aria-hidden="true" className="grid size-12 place-items-center rounded-full bg-brand-tint text-brand-link"><HomeIcon name={entries.length ? 'search' : 'heart'} size={22} /></span>
        <p role="status" className="text-sm text-brand-muted">{entries.length ? text.favoritesPage.noMatches : text.favoritesEmpty}</p>
        {entries.length
          ? <Button secondary onClick={() => setFilters(emptyFilters)}>{text.favoritesPage.clearFilters}</Button>
          : <a href="#/jobs" className="grid min-h-11 place-items-center rounded-xl bg-brand-blue px-4 text-sm font-semibold hover:bg-brand-blue-hover">{text.backToJobs}</a>}
      </div>}
    </section>
  );
}

export default function FavoritesPage({ language, refreshSession, text, currentUserId }) {
  const { query, mutation } = useFavorites(refreshSession);
  const applications = useApiQuery('my_applications', readApplications);
  const cv = useApiQuery('my_cv', readCv);
  const [savedDraft] = useState(() => webCvLibrary(currentUserId).items.some(({ draft }) => draft.sections.personal[0].fullName?.trim()));
  const numbers = new Intl.NumberFormat(language);
  const entries = favoriteEntries(query.data ?? []);
  const applied = new Set(applications.data?.map(({ job_id }) => String(job_id)));
  const upcoming = entries.filter((entry) => entry.soon).sort((first, second) => first.days - second.days);
  const ready = query.status === 'ready';
  const totals = {
    saved: ready ? entries.length : null,
    soon: ready ? upcoming.length : null,
    applied: ready && applications.status === 'ready' ? entries.filter(({ job }) => applied.has(String(job.id))).length : null,
  };

  function markApplied(jobId) {
    if (!applied.has(String(jobId))) applications.updateData((items) => [...items, { job_id: jobId }]);
  }

  return (
    <section className="mx-auto grid w-full max-w-[1184px] min-w-0 gap-4 sm:gap-6" aria-labelledby="favorites-heading">
      <SavedHeader totals={totals} language={language} text={text} />
      <FavoriteError error={mutation.error} text={text} />
      <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,26%)] xl:grid-cols-[minmax(0,1fr)_20rem] xl:gap-8">
        <QueryResult query={query} text={text} errorMessage={text.recordsError} onPermissionError={refreshSession}>
          {() => <SavedListing entries={entries} applied={applied} currentUserId={currentUserId} onApplied={markApplied} numbers={numbers}
            text={text} language={language} mutation={mutation} refreshSession={refreshSession} />}
        </QueryResult>
        <FavoritesSidebar upcoming={upcoming} loading={!ready} showCv={cv.data === false && !savedDraft} text={text} numbers={numbers} refreshSession={refreshSession} />
      </div>
    </section>
  );
}

export function SavedJobs({ favorites, language, refreshSession, text }) {
  const { query, mutation } = favorites;
  return (
    <>
      <FavoriteError error={mutation.error} text={text} />
      <QueryResult query={query} text={text} errorMessage={text.recordsError} onPermissionError={refreshSession}>
        {(jobs) => jobs.length ? (
          <JobGrid jobs={jobs} language={language} text={text} publicLinks renderActions={(job) => (
            <div>
              <Button secondary disabled={mutation.pending} onClick={() => mutation.submit({ job_id: job.id, saved: false })}>
                {text.unsaveJob}
              </Button>
            </div>
          )} />
        ) : <p role="status" className="text-brand-muted">{text.favoritesEmpty}</p>}
      </QueryResult>
    </>
  );
}
