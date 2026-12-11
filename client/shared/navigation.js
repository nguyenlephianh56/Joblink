import { useEffect, useState } from 'react';

export const adminPages = ['admin', 'admin/jobs', 'admin/postings', 'admin/users', 'admin/reviews', 'admin/chat-reports', 'admin/logs'];

export const rolePages = {
  guest: ['jobs', 'login'],
  candidate: ['jobs', 'favorites', 'cv', 'messages', 'profile'],
  recruiter: ['jobs', 'my-jobs', 'post-job', 'messages', 'profile'],
  admin: ['jobs', ...adminPages, 'messages', 'profile'],
};

export const knownPages = new Set(Object.values(rolePages).flat());

export function getPublicJobId(page) {
  return /^jobs\/([1-9]\d*)$/.exec(page)?.[1] ?? null;
}

export function getApplicantJobId(page) {
  return /^my-jobs\/([1-9]\d*)\/applicants$/.exec(page)?.[1] ?? null;
}

export function getProfileTab(page) {
  return /^profile\/(settings|cv|documents|applications)$/.exec(page)?.[1];
}

export function getCvRoute(page) {
  if (page === 'cv') return {};
  if (page === 'cv/upload') return { upload: true };
  const create = /^cv\/new(?:\/([a-z]+))?$/.exec(page);
  if (create) return { create: true, template: create[1] };
  const edit = /^cv\/(edit|pdf)\/([\w-]{1,40})$/.exec(page);
  return edit ? { draftId: edit[2], print: edit[1] === 'pdf' } : null;
}

export function getConversationPeerId(page) {
  if (page === 'messages/system') return 'system';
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
