import { useState } from 'react';
import { selectList } from '../../shared/api.js';
import QueryResult from '../../shared/QueryResult.jsx';
import ServerTime from '../../shared/ServerTime.jsx';
import { useApiQuery } from '../../shared/useApiQuery.js';
import { cvDraftKey, loadCvDraft } from '../cv/cvDraft.js';
import { SavedJobs, useFavorites } from '../favorites/FavoritesPage.jsx';
import ProfileDocuments, { ProfileDocumentCard } from './ProfileDocuments.jsx';

const readApplications = selectList('applications');

function readCv(response) {
  if (typeof response?.has_cv !== 'boolean') throw new Error('Trạng thái CV không hợp lệ.');
  return response.has_cv;
}

function candidateDraft(userId) {
  const draft = loadCvDraft(cvDraftKey(userId));
  const filled = Object.values(draft.sections).some((entries) => entries.some((entry) => Object.values(entry).some((value) => value.trim())));
  return filled || draft.portrait ? draft : null;
}

function ProfileTabs({ tabs, active, setActive, language, label }) {
  const format = new Intl.NumberFormat(language);
  return (
    <div role="group" aria-label={label} className="flex overflow-x-auto border-b border-brand-line">
      {tabs.map(([key, title, count]) => (
        <button key={key} type="button" aria-pressed={active === key} aria-controls="profile-tab-panel"
          onClick={() => setActive(key)} className="inline-flex min-h-13 shrink-0 cursor-pointer items-center gap-1.5 border-b-2 border-transparent px-4 text-sm font-medium whitespace-nowrap text-brand-muted hover:text-brand-link focus-visible:outline-offset-[-3px] aria-pressed:border-brand-blue aria-pressed:font-semibold aria-pressed:text-brand-navy sm:px-5">
          {title}
          {count !== null && count !== undefined && <span className="rounded-full bg-brand-tint px-1.5 py-0.5 text-xs font-semibold text-brand-link">{format.format(count)}</span>}
        </button>
      ))}
    </div>
  );
}

function ProfileCv({ cv, draft, text, refreshSession }) {
  const copy = text.profilePage;
  return (
    <section aria-labelledby="profile-cv-heading" className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="profile-cv-heading" className="font-serif text-[1.75rem] font-semibold">{copy.cv}</h2>
        <a href="#/cv" className="inline-flex min-h-11 items-center rounded-xl bg-brand-blue px-4 font-semibold text-brand-navy hover:bg-brand-blue-hover">{text.cv}</a>
      </div>
      <QueryResult query={cv} text={text} errorMessage={text.recordsError} onPermissionError={refreshSession}>
        {(hasCv) => (
          <div className="grid gap-4 sm:grid-cols-2">
            {draft && <ProfileDocumentCard title={draft.sections.personal[0].fullName?.trim() || copy.draftCv} tag={copy.draftCv}
              description={text.cvBuilder.templates[draft.template]} href="#/cv" action={copy.editDraft} />}
            {hasCv && <ProfileDocumentCard title={copy.currentCv} tag="PDF" href="#/cv" action={copy.manageCv} />}
            {!draft && !hasCv && <p className="rounded-2xl border border-brand-line bg-white p-6 text-sm text-brand-muted sm:col-span-2">{text.noCv}</p>}
          </div>
        )}
      </QueryResult>
    </section>
  );
}

function AppliedJobs({ query, text, language, refreshSession }) {
  return (
    <section aria-labelledby="profile-applications-heading" className="grid gap-4">
      <h2 id="profile-applications-heading" className="font-serif text-[1.75rem] font-semibold">{text.profilePage.applications}</h2>
      <QueryResult query={query} text={text} errorMessage={text.recordsError} onPermissionError={refreshSession}>
        {(applications) => applications.length ? (
          <ul className="grid gap-3">
            {applications.map((job) => (
              <li key={job.job_id} className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-line bg-white p-5">
                <div className="min-w-0">
                  <h3 className="font-serif text-xl font-semibold wrap-anywhere">{job.title}</h3>
                  <p className="mt-1 text-sm wrap-anywhere text-brand-muted">{job.company}</p>
                  <p className="mt-1 text-xs text-brand-muted">{text.appliedAt} · <ServerTime value={job.created} language={language} /></p>
                </div>
                {Number(job.available) === 1
                  ? <a href={`#/jobs/${job.job_id}`} className="text-sm font-semibold text-brand-link hover:underline">{text.viewJob}</a>
                  : <p className="text-sm text-brand-muted">{text.jobUnavailable}</p>}
              </li>
            ))}
          </ul>
        ) : <p className="rounded-2xl border border-brand-line bg-white p-6 text-sm text-brand-muted">{text.profilePage.emptyApplications}</p>}
      </QueryResult>
    </section>
  );
}

export default function CandidateProfile({ userId, avatar, text, language, refreshSession }) {
  const [active, setActive] = useState('documents');
  const [draft] = useState(() => candidateDraft(userId));
  const cv = useApiQuery('my_cv', readCv);
  const favorites = useFavorites(refreshSession);
  const applications = useApiQuery('my_applications', readApplications);
  const copy = text.profilePage;
  const tabs = [
    ['cv', copy.cv, cv.status === 'ready' ? Number(cv.data) + Number(!!draft) : null],
    ['documents', copy.documents, cv.status === 'ready' && avatar.status === 'ready' ? Number(cv.data) + Number(!!avatar.data) : null],
    ['favorites', text.favorites, favorites.query.data?.length],
    ['applications', copy.applications, applications.data?.length],
  ];

  return (
    <div className="grid min-w-0 gap-6 sm:gap-8">
      <ProfileTabs tabs={tabs} active={active} setActive={setActive} language={language} label={text.profile} />
      <div id="profile-tab-panel">
        {active === 'cv' && <ProfileCv cv={cv} draft={draft} text={text} refreshSession={refreshSession} />}
        {active === 'documents' && <ProfileDocuments cv={cv} avatar={avatar} text={text} refreshSession={refreshSession} />}
        {active === 'favorites' && (
          <section className="grid gap-4" aria-labelledby="profile-favorites-heading">
            <h2 id="profile-favorites-heading" className="font-serif text-[1.75rem] font-semibold">{text.favorites}</h2>
            <SavedJobs favorites={favorites} text={text} language={language} refreshSession={refreshSession} />
          </section>
        )}
        {active === 'applications' && <AppliedJobs query={applications} text={text} language={language} refreshSession={refreshSession} />}
      </div>
    </div>
  );
}
