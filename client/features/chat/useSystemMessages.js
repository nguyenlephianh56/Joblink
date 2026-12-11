import { useEffect, useEffectEvent, useState } from 'react';
import { postJson, requestApi } from '../../shared/api.js';

export function useSystemMessages(enabled, open, refreshSession) {
  const [inbox, setInbox] = useState({ unread: 0, messages: null, error: null });
  const [attempt, setAttempt] = useState(0);
  const sessionChanged = useEffectEvent(refreshSession);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const { signal } = controller;
    let pending = false;

    async function refresh() {
      if (pending || document.hidden) return;
      pending = true;
      try {
        const query = open ? { history: 1 } : undefined;
        const data = await requestApi('system_messages', { query, signal });
        if (signal.aborted) return;
        setInbox((current) => ({ ...current, ...data, error: null }));
        if (open && !document.hidden && data.messages?.some((item) => !item.read_at)) {
          const { unread } = await postJson('read_system_messages', { through_id: data.messages[0].id }, { signal });
          if (!signal.aborted) setInbox((current) => ({ ...current, unread }));
        }
      } catch (error) {
        if (signal.aborted) return;
        if ([401, 403].includes(error.status)) sessionChanged();
        else if (open) setInbox((current) => ({ ...current, error }));
      } finally {
        pending = false;
      }
    }

    refresh();
    const timer = setInterval(refresh, 10_000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller.abort();
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [enabled, open, attempt]);

  return { ...inbox, retry: () => setAttempt((current) => current + 1) };
}
