import { useState } from 'react';
import { selectList } from '../../shared/api.js';
import { useApiMutation } from '../../shared/useApiMutation.js';

const readSuggestions = selectList('suggestions');

function UpcomingDeadlines({ entries, loading, copy, numbers }) {
  return (
    <section className="grid gap-3 rounded-[20px] border border-brand-line bg-brand-surface p-5 shadow-[0_7px_24px_rgba(11,37,64,.05)] sm:p-[22px]">
      <h2 className="font-serif text-xl font-semibold">{copy.soon}</h2>
      {entries.length > 0 ? (
        <ul className="grid gap-3 text-sm">
          {entries.map(({ job, days }) => (
            <li key={job.id} className="flex min-w-0 items-center justify-between gap-2">
              <a href={`#/jobs/${job.id}`} className="font-medium wrap-anywhere hover:text-brand-link hover:underline">{job.title}</a>
              <span className="shrink-0 rounded-full bg-brand-gold-tint px-2.5 py-1 text-xs font-semibold text-brand-gold-ink">
                {days === 0 ? copy.today : copy.days.replace('{days}', numbers.format(days))}
              </span>
            </li>
          ))}
        </ul>
      ) : !loading && <p className="text-sm text-brand-muted">{copy.noDeadline}</p>}
    </section>
  );
}

function JobSuggestions({ copy, refreshSession }) {
  const [suggestions, setSuggestions] = useState(null);
  const mutation = useApiMutation('suggest_jobs', (response) => setSuggestions(readSuggestions(response)), refreshSession);

  return (
    <section className="rounded-[20px] bg-brand-navy p-5 text-white sm:p-6">
      <div className="mb-3 h-0.5 w-10 bg-[#dfbc72]" aria-hidden="true" />
      <h2 className="font-serif text-xl font-semibold">{copy.ai}</h2>
      <p className="mt-2 text-sm leading-relaxed text-[#dbeaf5]">{copy.aiIntro}</p>
      <button type="button" disabled={mutation.pending} onClick={() => mutation.submit({})}
        className="mt-4 inline-flex min-h-11 cursor-pointer items-center rounded-xl bg-brand-blue px-4 text-sm font-semibold text-brand-navy hover:bg-brand-blue-hover disabled:cursor-wait disabled:opacity-65">
        {mutation.pending ? copy.aiPending : copy.viewSuggestions}
      </button>
      {mutation.error && <p role="alert" className="mt-3 text-sm text-[#fbe2b8]">{mutation.error.status === 404
        ? <a className="underline underline-offset-4" href="#/cv/upload">{copy.aiNeedsCv}</a>
        : copy.aiError}</p>}
      {suggestions && !mutation.pending && !mutation.error && (
        suggestions.length ? <ul aria-live="polite" className="mt-4 grid gap-3 border-t border-brand-surface/20 pt-3">
          {suggestions.map((job) => <li key={job.job_id} className="grid gap-1 text-sm">
            <a href={`#/jobs/${job.job_id}`} className="font-semibold wrap-anywhere text-[#bce8ff] hover:underline">{job.title}</a>
            <p className="wrap-anywhere text-[#dbeaf5]">{job.reason}</p>
          </li>)}
        </ul> : <p role="status" className="mt-3 text-sm text-[#dbeaf5]">{copy.aiEmpty}</p>
      )}
    </section>
  );
}

export default function FavoritesSidebar({ upcoming, loading, showCv, text, numbers, refreshSession }) {
  const copy = text.favoritesPage;
  return (
    <aside className="grid min-w-0 content-start gap-4" aria-label={copy.tab}>
      <UpcomingDeadlines entries={upcoming} loading={loading} copy={copy} numbers={numbers} />
      <JobSuggestions copy={copy} refreshSession={refreshSession} />
      {showCv && <section className="rounded-[20px] bg-brand-tint p-5 shadow-[0_8px_24px_rgba(11,37,64,.05)] sm:p-[22px]">
        <h2 className="text-sm font-bold">{copy.newCv}</h2>
        <p className="mt-1 text-sm text-brand-muted">{copy.cvIntro}</p>
        <a href="#/cv" className="mt-3 inline-flex min-h-11 items-center rounded-xl border border-brand-blue bg-brand-surface px-4 text-sm font-semibold text-brand-link hover:bg-brand-background">{copy.startCv}</a>
      </section>}
    </aside>
  );
}
