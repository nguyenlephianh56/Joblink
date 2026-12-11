import { useState } from 'react';
import { Button, Field } from '../../shared/FormControls.jsx';
import { AuthNotice } from './AuthControls.jsx';
import BirthFields from './BirthFields.jsx';
import { useAuthRequest } from './useAuthRequest.js';

export default function ProfileDetailsForm({ user, text, language, onProfileSaved, refreshSession }) {
  const [edits, setEdits] = useState({});
  const [saved, setSaved] = useState(false);
  const request = useAuthRequest();
  const changes = Object.entries(edits)
    .map(([field, value]) => [field, value.trim()])
    .filter(([field, value]) => value !== (user[field] ?? ''));

  function change(field, value) {
    setEdits((current) => ({ ...current, [field]: value }));
    setSaved(false);
    request.setError('');
  }

  function input(field) {
    return {
      name: field,
      value: edits[field] ?? user[field] ?? '',
      onChange: (event) => change(field, event.target.value),
      required: Boolean(user[field]),
    };
  }

  function save(event) {
    event.preventDefault();
    if (!changes.length) return;
    request.submit('update_profile', Object.fromEntries(changes), (response) => {
      onProfileSaved(response);
      setEdits({});
      setSaved(true);
    }, refreshSession);
  }

  return (
    <form onSubmit={save} aria-busy={request.pending} aria-labelledby="profile-details-heading" className="grid min-w-0 gap-5 rounded-[20px] border border-brand-line bg-brand-surface p-5 shadow-[0_8px_24px_rgba(11,37,64,.06)] sm:p-6">
      <h2 id="profile-details-heading" className="font-serif text-xl font-semibold">{text.profilePage.editProfile}</h2>
      <fieldset disabled={request.pending} className="grid min-w-0 gap-4 sm:grid-cols-2">
        <Field label={text.fullName} autoComplete="name" maxLength={100} {...input('full_name')} />
        <BirthFields birthDate={edits.birth_date ?? user.birth_date ?? ''} onChange={(value) => change('birth_date', value)}
          required={Boolean(user.birth_date)} text={text} language={language} />
        <Field label={text.email} type="email" autoComplete="email" maxLength={254} {...input('email')} />
        <Field label={text.phone} type="tel" autoComplete="tel" maxLength={28} {...input('phone')} />
      </fieldset>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={request.pending || !changes.length}>{text.saveProfile}</Button>
        {saved && <p role="status" className="text-sm text-emerald-800">{text.profileSaved}</p>}
      </div>
      <AuthNotice error={request.error} pending={request.pending} text={text} />
    </form>
  );
}
