import { useState } from 'react';
import { Button } from '../../shared/FormControls.jsx';
import ApplicationDialog from './ApplicationDialog.jsx';

export default function ApplyButton({ job, candidateId, refreshSession, text, children, applied = false, compact = false, onApplied }) {
  const [open, setOpen] = useState(false);
  const [submitted, setSubmitted] = useState(null);
  const state = submitted ?? (applied ? 'existing' : null);

  function markSubmitted(result) {
    setSubmitted(result);
    if (!state) onApplied?.(job.id);
  }

  return (
    <div className="grid items-start gap-2">
      {compact && state ? (
        <a href="#/profile/applications" className="grid min-h-11 place-items-center rounded-xl border border-brand-blue bg-brand-surface px-3 py-2 text-center font-semibold text-brand-link hover:bg-brand-tint">{text.applicationSubmitted}</a>
      ) : (
        <Button disabled={Boolean(state)} aria-haspopup="dialog" onClick={() => setOpen(true)}>
          {state ? text.applicationSubmitted : (children ?? text.applyForJob)}
        </Button>
      )}
      {submitted && !compact && <p role="status" className="text-sm text-emerald-800">{submitted === 'existing' ? text.alreadyApplied : text.applicationSent}</p>}
      {open && <ApplicationDialog job={job} candidateId={candidateId} submitted={submitted} onSubmitted={markSubmitted} onClose={() => setOpen(false)} text={text} refreshSession={refreshSession} />}
    </div>
  );
}
