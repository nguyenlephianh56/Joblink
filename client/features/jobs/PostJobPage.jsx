import { useRef, useState } from 'react';
import { Button, Field, fieldStyle } from '../../shared/FormControls.jsx';
import { useApiMutation } from '../../shared/useApiMutation.js';

export default function PostJobPage({ text, refreshSession }) {
  const form = useRef(null);
  const [posted, setPosted] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const mutation = useApiMutation('job_add', () => {
    form.current?.reset();
    setPosted(true);
  }, refreshSession);

  function submitPosting(event) {
    event.preventDefault();
    if (mutation.pending) return;
    setPosted(false);
    const values = new FormData(event.currentTarget);
    const title = values.get('title').trim();
    const company = values.get('company').trim();
    const description = values.get('description').trim();
    const isInvalid = !title || !company || !description || new TextEncoder().encode(description).length > 65535;
    setInvalid(isInvalid);
    if (!isInvalid) mutation.submit({ title, company, description });
  }

  return (
    <section className="grid w-full max-w-3xl gap-5" aria-labelledby="post-job-heading">
      <h1 id="post-job-heading" className="font-serif text-3xl font-bold sm:text-4xl">{text['post-job']}</h1>
      <form ref={form} onSubmit={submitPosting} aria-busy={mutation.pending} className="grid gap-4 rounded-2xl border border-brand-line bg-brand-surface p-5 shadow-xs sm:p-7">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field name="title" label={text.jobTitle} required maxLength={255} disabled={mutation.pending} />
          <Field name="company" label={text.company} required maxLength={255} disabled={mutation.pending} />
        </div>
        <label className="grid gap-1.5 text-sm font-medium">
          <span>{text.jobDetails}</span>
          <textarea name="description" rows={7} required disabled={mutation.pending} className={`${fieldStyle} resize-y py-3`} />
        </label>
        {(invalid || mutation.error) && (
          <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">
            {invalid || mutation.error?.status === 400 ? text.invalidJob : text.saveError}
          </p>
        )}
        {posted && <p role="status" className="rounded-lg bg-brand-tint p-3 text-sm">{text.postedForReview}</p>}
        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" disabled={mutation.pending}>{mutation.pending ? text.accountWorking : text.sendForReview}</Button>
          <a className="font-semibold text-brand-link underline underline-offset-4" href="#/my-jobs">{text['my-jobs']}</a>
        </div>
      </form>
    </section>
  );
}
