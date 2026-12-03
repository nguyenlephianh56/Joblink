import { useEffect, useState } from 'react';
import { requestApi } from './api.js';

export function useApiQuery(action, select, query) {
  const [result, setResult] = useState({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (action === null) {
      setResult((current) => current.status === 'loading' ? current : { status: 'loading' });
      return;
    }
    const controller = new AbortController();
    requestApi(action, { signal: controller.signal, query })
      .then(select)
      .then((data) => {
        if (!controller.signal.aborted) setResult({ status: 'ready', data });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setResult({ status: 'error', error });
      });
    return () => controller.abort();
  }, [action, attempt, select, query]);

  function retry() {
    setResult({ status: 'loading' });
    setAttempt((current) => current + 1);
  }

  function updateData(update) {
    setResult((current) => current.status === 'ready' ? { ...current, data: update(current.data) } : current);
  }

  return { ...result, retry, updateData };
}
