import { useState } from 'react';
import { selectList } from '../../shared/api.js';
import { useApiQuery } from '../../shared/useApiQuery.js';
import { cvTemplates } from '../cv/cvDraft.js';
import { setDefaultWebCv, webCvLibrary } from '../cv/cvLibrary.js';
import ProfileApplications, { applicationTotals } from './ProfileApplications.jsx';
import ProfileCv from './ProfileCv.jsx';
import ProfileDocuments, { suggestedDocuments } from './ProfileDocuments.jsx';
import ProfileOverview from './ProfileOverview.jsx';
import ProfileTabs from './ProfileTabs.jsx';

const readApplications = selectList('applications');
const readDocuments = selectList('documents');

function readCv(response) {
  if (typeof response?.has_cv !== 'boolean') throw new Error('Trạng thái CV không hợp lệ.');
  return response;
}

function documentCounts(items, copy) {
  const count = items?.filter(({ category }) => category === 'language').length;
  const missing = items && suggestedDocuments.filter((key) => !items.some(({ category }) => category === key)).length;
  return [[copy.documents, items?.length], [copy.categories.language, count, true], [copy.missing, missing]];
}

export default function CandidateProfile({ userId, text, language, refreshSession, active = 'documents' }) {
  const [library, setLibrary] = useState(() => webCvLibrary(userId));
  const [draftError, setDraftError] = useState(false);
  const cv = useApiQuery(active === 'cv' ? 'my_cv' : null, readCv);
  const documents = useApiQuery(active === 'documents' ? 'profile_documents' : null, readDocuments);
  const applications = useApiQuery(active === 'applications' ? 'my_applications' : null, readApplications);
  const copy = text.profileWorkspace[active];
  const cvCopy = text.profileWorkspace.cv;
  const appCopy = text.profileWorkspace.applications;
  const appTotals = applicationTotals(applications.data);
  const byTab = {
    cv: [[cvCopy.web, library.items.length], [cvCopy.uploaded, cv.data && Number(cv.data.has_cv)], [cvCopy.templates, cvTemplates.length]],
    documents: documentCounts(documents.data, text.profileWorkspace.documents),
    applications: [[appCopy.total, applications.data?.length], [appCopy.reviewing, applications.data && appTotals.reviewing], [appCopy.interview, applications.data && appTotals.interview, true]],
  };

  function changeDefault(id) {
    try {
      setLibrary(setDefaultWebCv(userId, library, id));
      setDraftError(false);
    } catch {
      setDraftError(true);
    }
  }

  return <section className="mx-auto grid w-full max-w-[1184px] min-w-0 gap-4 sm:gap-6" aria-labelledby="profile-workspace-heading">
    <ProfileOverview id="profile-workspace-heading" title={copy.title} accent={copy.accent} intro={copy.intro} counts={byTab[active]}
      label={text.favoritesPage.profile} language={language} />
    <ProfileTabs active={active} text={text} />
    {active === 'cv' && <ProfileCv cv={cv} library={library} changeDefault={changeDefault} draftError={draftError} text={text} language={language} refreshSession={refreshSession} />}
    {active === 'documents' && <ProfileDocuments query={documents} text={text} language={language} refreshSession={refreshSession} />}
    {active === 'applications' && <ProfileApplications query={applications} userId={userId} text={text} language={language} refreshSession={refreshSession} />}
  </section>;
}
