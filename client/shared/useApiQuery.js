import { useEffect, useState } from 'react';
import { requestApi } from './api.js';

export function useApiQuery(action, select) {
  const [result, setResult] = useState({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    requestApi(action, { signal: controller.signal })
      .then(select)
      .then((data) => {
        if (!controller.signal.aborted) setResult({ status: 'ready', data });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setResult({ status: 'error', error });
      });
    return () => controller.abort();
  }, [action, attempt, select]);

  function retry() {
    setResult({ status: 'loading' });
    setAttempt((current) => current + 1);
  }

  return { ...result, retry };
}
