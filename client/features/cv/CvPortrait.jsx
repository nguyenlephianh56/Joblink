import { useState } from 'react';
import { Button } from '../../shared/FormControls.jsx';
import PortraitEditor, { PortraitPicker } from '../../shared/PortraitEditor.jsx';
import RetryNotice from '../../shared/RetryNotice.jsx';
import { renderPortraitCrop, selectPortrait } from '../../shared/portrait.js';
import { useApiQuery } from '../../shared/useApiQuery.js';

export default function CvPortrait({ portrait, onChange, text }) {
  const copy = text.portrait;
  const query = useApiQuery('avatar', selectPortrait);
  const [editing, setEditing] = useState(null);

  async function apply(photo) {
    const preview = await renderPortraitCrop(photo);
    onChange({ ...photo, preview });
    setEditing(null);
  }

  return (
    <section aria-labelledby="cv-portrait-heading" className="grid gap-3 rounded-xl border border-brand-line bg-brand-background p-4">
      <div className="flex items-center gap-3">
        {portrait && <img src={portrait.preview} alt="" className="size-14 shrink-0 rounded-full object-cover" />}
        <div>
          <h3 id="cv-portrait-heading" className="font-semibold">{copy.cv}</h3>
          <p className="mt-1 text-sm text-brand-muted">{copy.fileHelp}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-start gap-2">
        <Button secondary disabled={!query.data} onClick={() => setEditing(query.data)}>{copy.useProfile}</Button>
        <PortraitPicker label={copy.chooseFile} copy={copy} onSelect={setEditing} />
      </div>
      {query.status === 'ready' && !query.data && <p className="text-sm text-brand-muted">{copy.noProfile}</p>}
      {query.status === 'error' && <RetryNotice message={copy.loadError} onRetry={query.retry} retryLabel={text.retry} />}
      {portrait && (
        <div className="flex flex-wrap items-center gap-2 border-t border-brand-line pt-2">
          <Button secondary onClick={() => setEditing(portrait)}>{copy.edit}</Button>
          <button type="button" className="min-h-11 cursor-pointer rounded-lg px-3 text-sm font-semibold text-rose-700 hover:bg-rose-50" onClick={() => onChange(null)}>{copy.remove}</button>
        </div>
      )}
      {editing && <PortraitEditor photo={editing} copy={copy} onApply={apply} onClose={() => setEditing(null)} />}
    </section>
  );
}
