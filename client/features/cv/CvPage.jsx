import { useRef, useState } from 'react';
import { Button, Field } from '../../shared/FormControls.jsx';
import { useApiMutation } from '../../shared/useApiMutation.js';

const maxCvBytes = 5 * 1024 * 1024;
const uploadErrors = { 400: 'chooseCv', 413: 'cvTooLarge', 415: 'cvWrongType' };

function validateCv(file) {
  if (!file?.name || file.size === 0) return 'chooseCv';
  if (!/\.pdf$/i.test(file.name)) return 'cvWrongType';
  if (file.size > maxCvBytes) return 'cvTooLarge';
  return '';
}

export default function CvPage({ refreshSession, text }) {
  const form = useRef(null);
  const [saved, setSaved] = useState(false);
  const [invalid, setInvalid] = useState('');
  const mutation = useApiMutation('upload_cv', () => {
    form.current?.reset();
    setSaved(true);
  }, refreshSession);

  function changeFile() {
    setSaved(false);
    setInvalid('');
    mutation.clearError();
  }

  function upload(event) {
    event.preventDefault();
    changeFile();
    const data = new FormData(event.currentTarget);
    const validation = validateCv(data.get('cv'));
    if (validation) setInvalid(validation);
    else mutation.submit(data);
  }

  const error = invalid || (mutation.error && (uploadErrors[mutation.error.status] ?? 'cvUploadError'));

  return (
    <section className="grid w-full max-w-2xl gap-5" aria-labelledby="cv-heading">
      <h1 id="cv-heading" className="font-serif text-3xl font-bold sm:text-4xl">{text.cv}</h1>
      <form ref={form} onSubmit={upload} aria-busy={mutation.pending} className="grid gap-4 rounded-2xl border border-brand-line bg-white p-5 sm:p-7">
        <p className="text-sm text-brand-muted">{text.cvHelp}</p>
        <Field name="cv" type="file" accept=".pdf,application/pdf" label={text.cvFile} required disabled={mutation.pending} onChange={changeFile} />
        {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{text[error]}</p>}
        {saved && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{text.cvSaved}</p>}
        <div><Button type="submit" disabled={mutation.pending}>{mutation.pending ? text.accountWorking : text.uploadCv}</Button></div>
      </form>
    </section>
  );
}
