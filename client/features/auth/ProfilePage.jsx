import { languageNames } from '../../shared/i18n/messages.js';
import { Button as AuthButton } from '../../shared/FormControls.jsx';
import { PortraitFrame } from '../../shared/PortraitEditor.jsx';
import RetryNotice from '../../shared/RetryNotice.jsx';
import { companyInitials } from '../jobs/JobMedia.jsx';
import { AuthNotice } from './AuthControls.jsx';
import CandidateProfile from './CandidateProfile.jsx';
import FaceCapture from './FaceCapture.jsx';
import ProfileAvatar from './ProfileAvatar.jsx';
import ProfileDetailsForm from './ProfileDetailsForm.jsx';
import { useAuthRequest } from './useAuthRequest.js';

function profileBirthDetails(user, text, language) {
  const birthDate = user.birth_date
    ? new Intl.DateTimeFormat(language, { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'UTC' })
        .format(new Date(`${user.birth_date}T00:00:00Z`))
    : null;
  const age = Number.isInteger(user.age) ? new Intl.NumberFormat(language).format(user.age) : text.contactMissing;
  return [
    [text.birthDate, birthDate ? <time dateTime={user.birth_date}>{birthDate}</time> : text.contactMissing],
    [text.age, age],
  ];
}

function AccountDetails({ user, text }) {
  const details = [
    [text.username, user.username],
    [text.role, text[user.role]],
    [text.accountLanguage, languageNames[user.lang]],
  ];

  return (
    <dl className="grid gap-4 sm:grid-cols-2">
      {details.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-sm text-brand-muted">{label}</dt>
          <dd className="mt-1 font-medium wrap-break-word">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function ProfileHeader({ user, displayName, candidate, settings, avatar, text, language }) {
  const copy = text.profilePage;
  return (
    <header className="flex min-w-0 flex-wrap items-center gap-4 rounded-[1.125rem] border border-brand-line bg-white p-5 sm:gap-6 sm:p-7">
      {avatar ? (
        <PortraitFrame photo={avatar} alt={text.portrait.profile} className="size-17 sm:size-20" />
      ) : (
        <span aria-hidden="true" className="grid size-17 shrink-0 place-items-center rounded-full bg-brand-navy font-serif text-2xl font-semibold text-white sm:size-20">{companyInitials(displayName)}</span>
      )}
      <div className="min-w-0 flex-1 basis-34">
        <p className="mb-1.5 text-xs font-bold tracking-widest text-brand-link uppercase">{candidate ? copy.candidateHeading : text.profile}</p>
        <h1 className="font-serif text-3xl leading-tight font-semibold tracking-tight wrap-anywhere sm:text-[2.125rem]">{displayName}</h1>
        <p className="mt-1.5 text-sm wrap-anywhere text-brand-muted">{text[user.role]}{user.email && ` · ${user.email}`}</p>
        {!settings && (
          <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {profileBirthDetails(user, text, language).map(([label, value]) => (
              <div key={label} className="flex flex-wrap items-baseline gap-x-2">
                <dt className="text-brand-muted">{label}</dt>
                <dd className="font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      {candidate && (
        <a href={settings ? '#/profile' : '#/profile/settings'} className="inline-flex min-h-11 items-center rounded-xl border border-brand-line bg-white px-4 py-2 text-sm font-semibold text-brand-link hover:bg-brand-tint">
          {settings ? copy.backProfile : copy.editProfile}
        </a>
      )}
    </header>
  );
}

function ProfileSettings({ user, displayName, text, language, avatar, onProfileChange, onProfileSaved, onSignedOut }) {
  const request = useAuthRequest();

  return (
    <section aria-labelledby="profile-settings-heading" className="grid w-full gap-6 rounded-2xl border border-brand-line bg-white p-5 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="profile-settings-heading" className="font-serif text-2xl font-semibold">{text.profilePage.settings}</h2>
        <AuthButton secondary disabled={request.pending} onClick={() => request.submit('logout', {}, onSignedOut)}>
          {text.logout}
        </AuthButton>
      </div>
      <ProfileDetailsForm user={user} text={text} language={language} onProfileSaved={onProfileSaved} refreshSession={onProfileChange} />
      <ProfileAvatar name={displayName} text={text} refreshSession={onProfileChange} query={avatar} />
      <AccountDetails user={user} text={text} />
      <section aria-labelledby="biometrics-heading" className="grid gap-3 border-t border-brand-line pt-6">
        <h3 id="biometrics-heading" className="text-lg font-semibold">{text.biometrics}</h3>
        {user.face_registered ? (
          <p role="status" className="rounded-lg bg-brand-tint p-3 text-sm">{text.faceEnabled}</p>
        ) : (
          <>
            <p className="text-sm text-brand-muted">{text.faceEnrollHint}</p>
            <FaceCapture
              startLabel={text.enrollFace}
              disabled={request.pending}
              text={text}
              onCapture={(face) => request.submit('enroll_face', { face }, onProfileChange, onProfileChange)}
            />
          </>
        )}
      </section>
      <AuthNotice error={request.error} pending={request.pending} text={text} />
    </section>
  );
}

export default function ProfilePage({ user, avatar, text, language, settings, onProfileChange, onProfileSaved, onSignedOut }) {
  const candidate = user.role === 'candidate';
  const showSettings = settings || !candidate;
  const displayName = user.full_name?.trim() || text.accountLinks;

  return (
    <div className="mx-auto grid w-full max-w-[1240px] min-w-0 gap-4 pb-6 sm:gap-6 sm:pb-8">
      <ProfileHeader user={user} displayName={displayName} candidate={candidate} settings={showSettings} avatar={avatar.data} text={text} language={language} />
      {showSettings ? (
        <ProfileSettings user={user} displayName={displayName} text={text} language={language} avatar={avatar} onProfileChange={onProfileChange} onProfileSaved={onProfileSaved} onSignedOut={onSignedOut} />
      ) : (
        <>
          {avatar.status === 'error' && <RetryNotice message={text.portrait.loadError} retryLabel={text.retry} onRetry={avatar.retry} />}
          <CandidateProfile userId={user.id} text={text} avatar={avatar} language={language} refreshSession={onProfileChange} />
        </>
      )}
    </div>
  );
}
