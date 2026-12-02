import { useState } from 'react';
import { Button } from '../../shared/FormControls.jsx';
import { useApiMutation } from '../../shared/useApiMutation.js';

export default function ApplyButton({ jobId, refreshSession, text, children }) {
  const [applied, setApplied] = useState(false);
  const mutation = useApiMutation('apply', () => setApplied(true), refreshSession);
  const alreadyApplied = mutation.error?.status === 409;
  const submitted = applied || alreadyApplied;

  return (
    <div className="grid items-start gap-2">
      <Button disabled={mutation.pending || submitted} onClick={() => mutation.submit({ job_id: jobId })}>
        {submitted ? text.applicationSubmitted : (children ?? text.applyForJob)}
      </Button>
      {submitted && <p role="status" className="text-sm text-emerald-800">{alreadyApplied ? text.alreadyApplied : text.applicationSent}</p>}
      {mutation.error && !alreadyApplied && (
        <p role="alert" className="text-sm text-rose-800">{mutation.error.status === 404 ? text.jobUnavailable : text.applicationError}</p>
      )}
    </div>
  );
}
