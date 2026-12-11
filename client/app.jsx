import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import AuthPage from './features/auth/AuthPage.jsx';
import ProfilePage from './features/auth/ProfilePage.jsx';
import ChatPage, { AdminChatReportNotice, ChatWidget } from './features/chat/ChatPage.jsx';
import { ChatProvider } from './features/chat/ChatProvider.jsx';
import CvPage from './features/cv/CvPage.jsx';
import FavoritesPage from './features/favorites/FavoritesPage.jsx';
import JobsHomeFooter from './features/jobs/JobsHomeFooter.jsx';
import JobsPage from './features/jobs/JobsPage.jsx';
import PostJobPage from './features/jobs/PostJobPage.jsx';
import RecruiterJobsPage from './features/jobs/RecruiterJobsPage.jsx';
import { ApiError } from './shared/api.js';
import AppHeader from './shared/AppHeader.jsx';
import { useLanguage } from './shared/i18n/useLanguage.js';
import { adminPages, getApplicantJobId, getConversationPeerId, getCvRoute, getProfileTab, getPublicJobId, knownPages, readPage, rolePages, usePage } from './shared/navigation.js';
import { selectPortrait } from './shared/portrait.js';
import RetryNotice from './shared/RetryNotice.jsx';
import { useApiQuery } from './shared/useApiQuery.js';
import './shared/style.css';

const AdminWorkspace = lazy(() => import('./features/admin/AdminWorkspace.jsx'));

const protectedPages = {
  favorites: FavoritesPage,
  'post-job': PostJobPage,
};

function readUser(data) {
  const user = data?.user;
  if (typeof user?.username !== 'string' || user.role === 'guest' || !Object.hasOwn(rolePages, user.role)) {
    throw new Error('Phản hồi phiên đăng nhập không hợp lệ.');
  }
  return user;
}

function PageMessage({ title, children }) {
  return (
    <section className="rounded-2xl border border-brand-line bg-white p-6 sm:p-8">
      <h1 className="font-serif text-3xl font-bold sm:text-4xl">{title}</h1>
      <div className="mt-4 text-brand-muted">{children}</div>
    </section>
  );
}

function PageLink({ page, children }) {
  return <a className="font-semibold text-brand-link underline underline-offset-4" href={`#/${page}`}>{children}</a>;
}

function AppPage({ page, route, jobId, applicantJobId, peerId, pages, user, avatar, sessionStatus, refreshSession, onProfileSaved, returnToJobs, language, text }) {
  if (page === 'jobs' || jobId) {
    const candidateId = user?.role === 'candidate' ? user.id : null;
    const viewerRole = sessionStatus === 'ready' ? user?.role ?? 'guest' : null;
    return <JobsPage text={text} language={language} jobId={jobId} candidateId={candidateId} viewerRole={viewerRole} refreshSession={refreshSession} />;
  }
  if (!knownPages.has(route)) {
    return <PageMessage title={text.pageNotFound}><PageLink page="jobs">{text.backToJobs}</PageLink></PageMessage>;
  }
  if (sessionStatus === 'loading') return <p role="status">{text.checkingSession}</p>;
  if (sessionStatus === 'error') return null;
  if (!pages.includes(route)) {
    return user
      ? <PageMessage title={text.accessDenied}><PageLink page="jobs">{text.backToJobs}</PageLink></PageMessage>
      : <PageMessage title={text.loginRequired}><PageLink page="login">{text.login}</PageLink></PageMessage>;
  }
  if (page === 'login') return <AuthPage text={text} language={language} onSignedIn={returnToJobs} />;
  if (route === 'profile') {
    return <ProfilePage key={user.id} user={user} avatar={avatar} text={text} language={language} tab={getProfileTab(page)} onProfileChange={refreshSession} onProfileSaved={onProfileSaved} onSignedOut={returnToJobs} />;
  }
  if (route === 'cv') {
    return <CvPage key={`${user.id}:${page}`} route={getCvRoute(page)} user={user} refreshSession={refreshSession} text={text} language={language} />;
  }
  if (route === 'messages') return <ChatPage peerId={peerId} text={text} language={language} />;
  if (route === 'my-jobs') {
    return <RecruiterJobsPage applicantJobId={applicantJobId} text={text} language={language} refreshSession={refreshSession} />;
  }
  if (adminPages.includes(route)) {
    return (
      <Suspense fallback={<p role="status">{text.loadingData}</p>}>
        <AdminWorkspace key={user.id} page={route} text={text} language={language} currentUserId={user.id} refreshSession={refreshSession} />
      </Suspense>
    );
  }
  const FeaturePage = protectedPages[page];
  if (FeaturePage) return <FeaturePage text={text} language={language} refreshSession={refreshSession} currentUserId={user.id} />;

  return <PageMessage title={text[page]}><p>{text.pagePending}</p></PageMessage>;
}

function App() {
  const session = useApiQuery('me', readUser);
  const guest = session.error instanceof ApiError && session.error.status === 401;
  const sessionStatus = guest ? 'ready' : session.status;
  const user = session.data ?? null;
  const avatar = useApiQuery(user ? 'avatar' : null, selectPortrait);
  const pages = sessionStatus === 'ready' ? rolePages[user?.role ?? 'guest'] : ['jobs'];
  const page = usePage();
  const jobId = getPublicJobId(page);
  const applicantJobId = getApplicantJobId(page);
  const peerId = getConversationPeerId(page);
  const isHome = page === 'jobs';
  const cvRoute = getCvRoute(page);
  const isCvBuilder = cvRoute && pages.includes('cv');
  const profilePage = getProfileTab(page) ? 'profile' : page;
  const navigationPage = cvRoute ? 'cv' : (peerId ? 'messages' : (jobId ? 'jobs' : (applicantJobId ? 'my-jobs' : profilePage)));
  const chatUserId = pages.includes('messages') ? Number(user.id) : null;
  const isMessagesPage = navigationPage === 'messages' && chatUserId !== null;
  const workspacePage = ['favorites', 'profile', ...adminPages].includes(navigationPage);
  const regularSpacing = workspacePage ? 'pt-5 pb-16 sm:pt-6 sm:pb-20' : 'py-10 sm:py-14';
  const pageSpacing = jobId ? 'pt-5 pb-16 sm:pt-7 sm:pb-[90px]' : regularSpacing;
  const { language, changeLanguage, text } = useLanguage(user?.lang);

  function returnToJobs() {
    if (readPage() === page) window.location.hash = '/jobs';
    session.retry();
  }

  function updateProfile(response) {
    const updated = readUser(response);
    session.updateData((current) => current.id === updated.id ? updated : current);
  }

  return (
    <ChatProvider key={chatUserId ?? 'no-chat'} userId={chatUserId} role={user?.role} isFullPage={isMessagesPage} peerId={peerId} refreshSession={session.retry}>
      <AppHeader page={navigationPage} pages={pages} user={user} avatar={avatar.data} language={language} changeLanguage={changeLanguage} text={text} onSignedOut={returnToJobs} />
      <AdminChatReportNotice page={navigationPage} text={text} />
      <main className={isHome || isCvBuilder ? undefined : `mx-auto grid max-w-326 gap-6 px-4 sm:px-6 ${pageSpacing}`}>
        {sessionStatus === 'error' && (
          <div className={isHome ? 'job-home-shell py-3' : undefined}>
            <RetryNotice message={text.sessionError} onRetry={session.retry} retryLabel={text.retry} />
          </div>
        )}
        <AppPage page={page} route={navigationPage} jobId={jobId} applicantJobId={applicantJobId} peerId={peerId} pages={pages} user={user} avatar={avatar} sessionStatus={sessionStatus} refreshSession={session.retry} onProfileSaved={updateProfile} returnToJobs={returnToJobs} language={language} text={text} />
      </main>
      {isHome && <JobsHomeFooter pages={pages} text={text} />}
      {!isMessagesPage && <ChatWidget text={text} language={language} />}
    </ChatProvider>
  );
}

createRoot(document.getElementById('app')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
