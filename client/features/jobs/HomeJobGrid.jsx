import ServerTime from '../../shared/ServerTime.jsx';
import { FavoriteError, useFavorites } from '../favorites/FavoritesPage.jsx';
import HomeIcon from './HomeIcon.jsx';
import { JobCover } from './JobMedia.jsx';

const coverColors = ['bg-brand-tint', 'bg-[#f7eedf]', 'bg-[#e9e4fa]', 'bg-[#e3f2e9]'];
const heartStyle = 'absolute top-3 right-3 grid size-10 place-items-center rounded-full bg-white/95 text-brand-navy shadow-sm transition hover:bg-white hover:text-rose-700';

function CardCover({ job, index, text }) {
  return (
    <div className={`job-home-cover relative aspect-video overflow-hidden ${coverColors[index % coverColors.length]}`}>
      <div className="job-home-cover-mark absolute inset-0 grid place-items-center" aria-hidden="true">
        <span className="grid size-14 place-items-center rounded-xl bg-white/90 font-serif text-xl font-semibold shadow-sm">
          {job.company.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join('').toUpperCase()}
        </span>
      </div>
      <JobCover file={job.cover_image} className="absolute inset-0 h-full" />
      {Number(job.is_demo) === 1 && (
        <span className="absolute top-3 left-3 rounded-full border border-[#dfc88d] bg-[#f4e8cb] px-3 py-1 text-xs font-bold text-[#765b22]">{text.demoJob}</span>
      )}
    </div>
  );
}

function CardFacts({ entry, language }) {
  const { job, salary, location, schedule } = entry;
  return (
    <div className="flex flex-1 flex-col gap-3 p-5 sm:p-6">
      <div>
        <p className="text-xs font-bold tracking-[0.08em] wrap-anywhere text-brand-link uppercase">{job.company}</p>
        <h3 className="mt-2 font-serif text-[1.45rem] leading-tight font-semibold wrap-anywhere">{job.title}</h3>
      </div>
      {salary && <p className="text-sm font-bold text-brand-link">{salary}</p>}
      <div className="mt-auto grid gap-3 text-sm text-brand-muted">
        {location ? <p className="flex items-center gap-2"><HomeIcon name="pin" size={17} />{location}</p> : <ServerTime value={job.created} language={language} />}
        {schedule && <span className="w-fit rounded-full bg-brand-tint px-3 py-1 text-xs font-semibold text-brand-link">{schedule}</span>}
      </div>
    </div>
  );
}

function HomeJobCard({ entry, index, language, text, favorite }) {
  return (
    <article className="relative h-full overflow-hidden rounded-2xl border border-brand-line bg-white transition duration-200 hover:border-brand-blue/70 hover:shadow-[0_18px_46px_rgba(11,37,64,0.13)] motion-safe:hover:-translate-y-1">
      <a href={`#/jobs/${entry.job.id}`} className="flex h-full flex-col outline-offset-[-4px]">
        <CardCover job={entry.job} index={index} text={text} />
        <CardFacts entry={entry} language={language} />
      </a>
      {favorite}
    </article>
  );
}

function HomeJobGrid({ jobs, language, text, renderFavorite }) {
  return (
    <ul className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
      {jobs.map((entry, index) => (
        <li key={entry.job.id} className="min-w-0">
          <HomeJobCard entry={entry} index={index} language={language} text={text} favorite={renderFavorite?.(entry.job.id)} />
        </li>
      ))}
    </ul>
  );
}

function CandidateJobGrid({ jobs, language, text, refreshSession }) {
  const { query, mutation } = useFavorites(refreshSession);
  const savedJobs = new Set(query.data?.map((job) => String(job.id)));

  function renderFavorite(jobId) {
    const saved = savedJobs.has(String(jobId));
    return (
      <button
        type="button" aria-label={saved ? text.unsaveJob : text.saveJob} title={saved ? text.unsaveJob : text.saveJob}
        disabled={query.status !== 'ready' || mutation.pending}
        onClick={() => mutation.submit({ job_id: jobId, saved: !saved })}
        className={`${heartStyle} cursor-pointer disabled:cursor-wait ${saved ? 'text-rose-700' : ''}`}
      >
        <HomeIcon name="heart" size={18} filled={saved} />
      </button>
    );
  }

  return (
    <>
      {query.status === 'error' && <button type="button" onClick={[401, 403].includes(query.error.status) ? refreshSession : query.retry} className="mb-4 cursor-pointer text-sm font-semibold text-brand-link underline">{text.retrySavedJobs}</button>}
      <FavoriteError error={mutation.error} text={text} />
      <HomeJobGrid jobs={jobs} language={language} text={text} renderFavorite={renderFavorite} />
    </>
  );
}

export default function HomeJobResults({ jobs, language, text, viewerRole, refreshSession }) {
  if (viewerRole === 'candidate') return <CandidateJobGrid jobs={jobs} language={language} text={text} refreshSession={refreshSession} />;

  const guestFavorite = viewerRole === 'guest' ? () => (
    <a href="#/login" className={heartStyle} aria-label={text.loginToSave} title={text.loginToSave}>
      <HomeIcon name="heart" size={18} />
    </a>
  ) : undefined;

  return <HomeJobGrid jobs={jobs} language={language} text={text} renderFavorite={guestFavorite} />;
}
