import { selectList } from '../../shared/api.js';
import { Button } from '../../shared/FormControls.jsx';
import QueryResult from '../../shared/QueryResult.jsx';
import { useApiMutation } from '../../shared/useApiMutation.js';
import { useApiQuery } from '../../shared/useApiQuery.js';
import { JobGrid } from '../jobs/JobCard.jsx';

const readFavorites = selectList('jobs');

export function useFavorites(refreshSession) {
  const query = useApiQuery('fav', readFavorites);
  const mutation = useApiMutation('fav', query.retry, refreshSession);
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

export default function FavoritesPage({ language, refreshSession, text }) {
  const favorites = useFavorites(refreshSession);
  return (
    <section className="grid gap-5" aria-labelledby="favorites-heading">
      <h1 id="favorites-heading" className="font-serif text-3xl font-bold sm:text-4xl">{text.favorites}</h1>
      <SavedJobs favorites={favorites} language={language} refreshSession={refreshSession} text={text} />
    </section>
  );
}
