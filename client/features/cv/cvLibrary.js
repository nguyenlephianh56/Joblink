import { cvDraftKey, loadCvDraft, normalizeCvDraft } from './cvDraft.js';

const libraryKey = (userId) => `joblink:cv-library:${userId}`;

export function webCvName(draft, fallback) {
  const personal = draft.sections.personal[0];
  return personal.role?.trim() || personal.fullName?.trim() || fallback;
}

export function webCvLibrary(userId) {
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(libraryKey(userId)));
  } catch {
    saved = null;
  }
  if (Array.isArray(saved?.items)) {
    return { defaultId: saved.defaultId, items: saved.items.filter((item) => /^[\w-]{1,40}$/.test(item?.id ?? '')).map((item) => ({ ...item, draft: normalizeCvDraft(item.draft) })) };
  }
  const draft = loadCvDraft(cvDraftKey(userId));
  const hasDraft = draft.portrait || Object.values(draft.sections).some((entries) => entries.some((entry) => Object.values(entry).some((value) => value.trim())));
  return { defaultId: 'legacy', items: hasDraft ? [{ id: 'legacy', draft, updated: null }] : [] };
}

export function defaultWebCv(library) {
  return library.items.find((item) => item.id === library.defaultId) ?? library.items[0];
}

export function saveWebCv(userId, id, draft) {
  const library = webCvLibrary(userId);
  const items = [{ id, draft, updated: Date.now(), profilePrefilled: true }, ...library.items.filter((item) => item.id !== id)];
  const defaultId = defaultWebCv(library)?.id ?? id;
  localStorage.setItem(libraryKey(userId), JSON.stringify({ defaultId, items }));
}

export function setDefaultWebCv(userId, library, id) {
  const next = { ...library, defaultId: id };
  localStorage.setItem(libraryKey(userId), JSON.stringify(next));
  return next;
}
