import { useRef, useState } from 'react';
import { postJson, requestApi } from './api.js';

export function useApiMutation(action, onSuccess, onPermissionError) {
  const active = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(null);

  async function submit(body) {
    if (active.current) return;
    active.current = true;
    setPending(true);
    setError(null);
    try {
      const result = body instanceof FormData
        ? await requestApi(action, { method: 'POST', body })
        : await postJson(action, body);
      onSuccess(result);
    } catch (requestError) {
      if ([401, 403].includes(requestError.status)) onPermissionError();
      else setError(requestError);
    } finally {
      active.current = false;
      setPending(false);
    }
  }

  return { submit, pending, error, clearError: () => setError(null) };
}
