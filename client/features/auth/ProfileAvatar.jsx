import { useState } from 'react';
import { Button } from '../../shared/FormControls.jsx';
import PortraitEditor, { PortraitFrame, PortraitPicker } from '../../shared/PortraitEditor.jsx';
import RetryNotice from '../../shared/RetryNotice.jsx';
import { portraitUploadData, selectPortrait } from '../../shared/portrait.js';
import { useApiMutation } from '../../shared/useApiMutation.js';
import { useApiQuery } from '../../shared/useApiQuery.js';

export default function ProfileAvatar({ username, text, refreshSession }) {
  const copy = text.portrait;
  const query = useApiQuery('avatar', selectPortrait);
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
    <section aria-labelledby="profile-avatar-heading" className="grid gap-3 rounded-2xl border border-brand-line bg-brand-background p-4 sm:p-5">
      <div className="flex flex-wrap items-start gap-4">
        {query.data ? (
          <PortraitFrame photo={query.data} alt={copy.profile} className="size-20 ring-2 ring-white" />
        ) : (
          <span aria-hidden="true" className="grid size-20 place-items-center rounded-full bg-brand-tint font-serif text-3xl font-semibold text-brand-link">{username.charAt(0).toUpperCase()}</span>
        )}
        <div className="grid min-w-0 flex-1 basis-42 gap-2">
          <h2 id="profile-avatar-heading" className="text-lg font-semibold">{copy.profile}</h2>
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
