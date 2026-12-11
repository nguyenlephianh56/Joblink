import { lazy, Suspense } from 'react';
import { languageNames } from '../../shared/i18n/messages.js';
import { Button as AuthButton } from '../../shared/FormControls.jsx';
import { PortraitFrame } from '../../shared/PortraitEditor.jsx';
import { companyInitials } from '../jobs/JobMedia.jsx';
import { AuthNotice } from './AuthControls.jsx';
import FaceCapture from './FaceCapture.jsx';
import ProfileAvatar from './ProfileAvatar.jsx';
import ProfileDetailsForm from './ProfileDetailsForm.jsx';
import ProfileOverview from './ProfileOverview.jsx';
import ProfileTabs from './ProfileTabs.jsx';
import { useAuthRequest } from './useAuthRequest.js';

const CandidateProfile = lazy(() => import('./CandidateProfile.jsx'));
const panel = 'grid min-w-0 gap-4 rounded-[20px] border border-brand-line bg-brand-surface p-5 shadow-[0_8px_24px_rgba(11,37,64,.06)] sm:p-6';

function AccountDetails({ user, text, onSignedOut }) {
  const request = useAuthRequest();
  const details = [
    [text.username, user.username],
    [text.accountLanguage, languageNames[user.lang]],
  ];

  return (
    <section aria-labelledby="profile-account-heading" className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="profile-account-heading" className="font-serif text-xl font-semibold">{text.profilePage.settings}</h2>
        <AuthButton secondary disabled={request.pending} onClick={() => request.submit('logout', {}, onSignedOut)}>{text.logout}</AuthButton>
      </div>
      <dl className="grid gap-3 sm:grid-cols-2">
        {details.map(([label, value]) => (
          <div key={label} className="min-w-0 rounded-xl bg-brand-background px-4 py-3">
            <dt className="text-xs font-medium text-brand-muted">{label}</dt>
            <dd className="mt-1 text-sm font-semibold wrap-anywhere">{value}</dd>
          </div>
        ))}
      </dl>
      <AuthNotice error={request.error} pending={request.pending} text={text} />
    </section>
  );
}

function ProfileIdentity({ name, role, photo }) {
  return (
    <div className="flex w-full min-w-0 items-center gap-3 rounded-[19px] border border-brand-surface/70 bg-brand-surface/95 p-3 shadow-[0_7px_20px_rgba(11,37,64,.05)] sm:w-fit sm:max-w-xs sm:min-w-50 sm:px-4">
      {photo ? (
        <PortraitFrame photo={photo} className="size-12" />
      ) : (
        <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-tint font-serif text-lg font-semibold text-brand-link">{companyInitials(name)}</span>
      )}
      <div className="min-w-0">
        <p className="font-semibold leading-snug wrap-anywhere">{name}</p>
        <p className="mt-1 text-xs text-brand-muted">{role}</p>
      </div>
    </div>
  );
}

function FaceSignIn({ registered, text, refreshSession }) {
  const request = useAuthRequest();

  return (
    <section aria-labelledby="biometrics-heading" className={panel}>
      <h2 id="biometrics-heading" className="font-serif text-xl font-semibold">{text.biometrics}</h2>
      {registered ? (
        <p role="status" className="rounded-xl bg-brand-tint p-3 text-sm font-medium text-brand-link">{text.faceEnabled}</p>
      ) : (
        <>
          <p className="text-sm leading-relaxed text-brand-muted">{text.faceEnrollHint}</p>
          <FaceCapture
            startLabel={text.enrollFace}
            disabled={request.pending}
            text={text}
            onCapture={(face) => request.submit('enroll_face', { face }, refreshSession, refreshSession)}
          />
        </>
      )}
      <AuthNotice error={request.error} pending={request.pending} text={text} />
    </section>
  );
}

export default function ProfilePage({ user, avatar, text, language, tab = 'settings', onProfileChange, onProfileSaved, onSignedOut }) {
  const candidate = user.role === 'candidate';
  const displayName = user.full_name?.trim() || text.accountLinks;
  const copy = text.profilePage;

  if (candidate && tab !== 'settings') return <Suspense fallback={<p role="status">{text.loadingData}</p>}>
    <CandidateProfile userId={user.id} text={text} language={language} active={tab} refreshSession={onProfileChange} />
  </Suspense>;

  return (
    <section className="mx-auto grid w-full max-w-[1184px] min-w-0 gap-4 sm:gap-6" aria-labelledby="profile-workspace-heading">
      <ProfileOverview id="profile-workspace-heading" title={copy.detailsTitle} accent={copy.detailsAccent} intro={copy.detailsIntro}
        language={language} label={text.favoritesPage.profile} summary={<ProfileIdentity name={displayName} role={text[user.role]} photo={avatar.data} />} />
      {candidate && <ProfileTabs active="settings" text={text} />}
      <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(19rem,31%)] xl:gap-8">
        <div className="grid min-w-0 content-start gap-5">
          <ProfileDetailsForm user={user} text={text} language={language} onProfileSaved={onProfileSaved} refreshSession={onProfileChange} />
          <AccountDetails user={user} text={text} onSignedOut={onSignedOut} />
        </div>
        <div className="grid min-w-0 content-start gap-5">
          <ProfileAvatar name={displayName} text={text} refreshSession={onProfileChange} query={avatar} />
          <FaceSignIn registered={user.face_registered} text={text} refreshSession={onProfileChange} />
        </div>
      </div>
    </section>
  );
}
