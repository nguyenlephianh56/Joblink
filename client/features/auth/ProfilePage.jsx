import { languageNames } from '../../shared/i18n/messages.js';
import { Button as AuthButton } from '../../shared/FormControls.jsx';
import { AuthNotice } from './AuthControls.jsx';
import FaceCapture from './FaceCapture.jsx';
import ProfileAvatar from './ProfileAvatar.jsx';
import { useAuthRequest } from './useAuthRequest.js';

function AccountDetails({ user, text }) {
  const details = [
    [text.username, user.username],
    [text.role, text[user.role]],
    [text.email, user.email ?? text.contactMissing],
    [text.phone, user.phone ?? text.contactMissing],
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

export default function ProfilePage({ user, text, onProfileChange, onSignedOut }) {
  const request = useAuthRequest();

  return (
    <section className="mx-auto grid w-full max-w-3xl gap-6 rounded-2xl border border-brand-line bg-white p-5 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-3xl font-bold">{text.profile}</h1>
        <AuthButton secondary disabled={request.pending} onClick={() => request.submit('logout', {}, onSignedOut)}>
          {text.logout}
        </AuthButton>
      </div>
      <ProfileAvatar username={user.username} text={text} refreshSession={onProfileChange} />
      <AccountDetails user={user} text={text} />
      <section aria-labelledby="biometrics-heading" className="grid gap-3 border-t border-brand-line pt-6">
        <h2 id="biometrics-heading" className="text-lg font-semibold">{text.biometrics}</h2>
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
