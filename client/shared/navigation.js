import { useEffect, useState } from 'react';

export const rolePages = {
  guest: ['jobs', 'login'],
  candidate: ['jobs', 'favorites', 'cv', 'messages', 'profile'],
  recruiter: ['jobs', 'my-jobs', 'post-job', 'messages', 'profile'],
  admin: ['jobs', 'admin/jobs', 'admin/users', 'admin/logs', 'profile'],
};

export const knownPages = new Set(Object.values(rolePages).flat());

export function getPublicJobId(page) {
  return /^jobs\/([1-9]\d*)$/.exec(page)?.[1] ?? null;
}

export function getApplicantJobId(page) {
  return /^my-jobs\/([1-9]\d*)\/applicants$/.exec(page)?.[1] ?? null;
}

export function getConversationPeerId(page) {
  const id = Number(/^messages\/([1-9]\d{0,9})$/.exec(page)?.[1]);
  return id > 0 && id <= 4294967295 ? id : null;
}

export function readPage() {
  return window.location.hash.replace(/^#\/?/, '') || 'jobs';
}

export function usePage() {
  const [page, setPage] = useState(readPage);

  useEffect(() => {
    function updatePage() {
      setPage(readPage());
      window.scrollTo(0, 0);
    }

    window.addEventListener('hashchange', updatePage);
    setPage(readPage());
    return () => window.removeEventListener('hashchange', updatePage);
  }, []);

  return page;
}
