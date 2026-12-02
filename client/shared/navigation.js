import { useEffect, useState } from 'react';

export const rolePages = {
  guest: ['jobs', 'login'],
  candidate: ['jobs', 'favorites', 'cv', 'messages'],
  recruiter: ['jobs', 'my-jobs', 'post-job', 'messages'],
  admin: ['jobs', 'admin/jobs', 'admin/users', 'admin/logs'],
};

export const knownPages = new Set(Object.values(rolePages).flat());

function readPage() {
  return window.location.hash.replace(/^#\/?/, '') || 'jobs';
}

export function usePage() {
  const [page, setPage] = useState(readPage);

  useEffect(() => {
    function updatePage() {
      setPage(readPage());
    }

    window.addEventListener('hashchange', updatePage);
    updatePage();
    return () => window.removeEventListener('hashchange', updatePage);
  }, []);

  return page;
}
