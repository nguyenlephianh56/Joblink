import { useState } from 'react';
import { useApiMutation } from '../../shared/useApiMutation.js';

export const cvFileAccept = '.pdf,application/pdf';
const maxCvBytes = 5 * 1024 * 1024;
const uploadErrors = { 400: 'chooseCv', 413: 'cvTooLarge', 415: 'cvWrongType' };

function validateCv(file) {
  if (!file?.name || file.size === 0) return 'chooseCv';
  if (!/\.pdf$/i.test(file.name)) return 'cvWrongType';
  if (file.size > maxCvBytes) return 'cvTooLarge';
  return '';
}

export function useCvUpload(onUploaded, refreshSession) {
  const [saved, setSaved] = useState(false);
  const [invalid, setInvalid] = useState('');
  const mutation = useApiMutation('upload_cv', () => {
    onUploaded();
    setSaved(true);
  }, refreshSession);

  function reset() {
    setSaved(false);
    setInvalid('');
    mutation.clearError();
  }

  function submit(file) {
    reset();
    const validation = validateCv(file);
    if (validation) {
      setInvalid(validation);
      return;
    }
    const data = new FormData();
    data.set('cv', file);
    return mutation.submit(data);
  }

  const error = invalid || (mutation.error && (uploadErrors[mutation.error.status] ?? 'cvUploadError'));
  return { submit, reset, pending: mutation.pending, error, saved };
}
