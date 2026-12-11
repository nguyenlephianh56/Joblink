import { useState } from 'react';
import { Button } from '../../shared/FormControls.jsx';
import PortraitEditor, { PortraitFrame, PortraitPicker } from '../../shared/PortraitEditor.jsx';
import RetryNotice from '../../shared/RetryNotice.jsx';
import { portraitUploadData } from '../../shared/portrait.js';
import { useApiMutation } from '../../shared/useApiMutation.js';

export default function ProfileAvatar({ name, text, refreshSession, query }) {
  const copy = text.portrait;
  const [editing, setEditing] = useState(null);
  const [saved, setSaved] = useState(false);
  const mutation = useApiMutation('avatar', () => {
    setEditing(null);
    setSaved(true);
    query.retry();
  }, refreshSession);

  function open(photo) {
    setSaved(false);
    mutation.clearError();
    setEditing(photo);
  }

  return (
    <section aria-labelledby="profile-avatar-heading" className="grid min-w-0 gap-3 rounded-[20px] border border-brand-line bg-brand-surface p-5 shadow-[0_8px_24px_rgba(11,37,64,.06)] sm:p-6">
      <div className="flex flex-wrap items-start gap-4">
        {query.data ? (
          <PortraitFrame photo={query.data} alt={copy.profile} className="size-20 ring-2 ring-white" />
        ) : (
          <span aria-hidden="true" className="grid size-20 place-items-center rounded-full bg-brand-tint font-serif text-3xl font-semibold text-brand-link">{name.charAt(0).toUpperCase()}</span>
        )}
        <div className="grid min-w-0 flex-1 basis-42 gap-2">
          <h2 id="profile-avatar-heading" className="font-serif text-xl font-semibold">{copy.profile}</h2>
          <p className="text-sm text-brand-muted">{copy.fileHelp}</p>
          <div className="flex flex-wrap items-start gap-2">
            <PortraitPicker label={query.data ? copy.replace : copy.chooseFile} copy={copy} onSelect={open} />
            {query.data && <Button secondary onClick={() => open(query.data)}>{copy.edit}</Button>}
          </div>
        </div>
      </div>
      {saved && <p role="status" className="text-sm text-emerald-800">{copy.saved}</p>}
      {query.status === 'error' && <RetryNotice message={copy.loadError} onRetry={query.retry} retryLabel={text.retry} />}
      {editing && <PortraitEditor photo={editing} copy={copy} error={mutation.error && copy.saveError} onApply={(photo) => mutation.submit(portraitUploadData(photo))} onClose={() => setEditing(null)} />}
    </section>
  );
}
