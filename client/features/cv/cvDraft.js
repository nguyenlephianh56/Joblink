import { isPortraitJpeg, readPortrait } from '../../shared/portrait.js';

export const cvTemplates = ['elegant', 'minimal', 'modern', 'professional', 'creative', 'academic'];

export function cvDraftKey(userId) {
  return `joblink:cv-draft:${userId}`;
}

export const cvSections = [
  {
    id: 'personal',
    fields: [
      { key: 'fullName', autoComplete: 'name' },
      { key: 'role', autoComplete: 'organization-title' },
      { key: 'email', type: 'email', autoComplete: 'email', maxLength: 254 },
      { key: 'phone', type: 'tel', autoComplete: 'tel' },
      { key: 'birthDate', type: 'date', autoComplete: 'bday' },
      { key: 'address', autoComplete: 'street-address' },
      { key: 'summary', multiline: true },
    ],
  },
  {
    id: 'education', repeatable: true,
    fields: [{ key: 'school' }, { key: 'major' }, { key: 'period' }, { key: 'achievements', multiline: true }],
  },
  {
    id: 'experience', repeatable: true,
    fields: [{ key: 'company' }, { key: 'position' }, { key: 'period' }, { key: 'description', multiline: true }],
  },
  {
    id: 'skills',
    fields: [{ key: 'technical', multiline: true }, { key: 'soft', multiline: true }, { key: 'languages', multiline: true }],
  },
  {
    id: 'certificates', repeatable: true,
    fields: [{ key: 'certificate' }, { key: 'issuer' }, { key: 'issueDate' }],
  },
];

function readDraftSection(entries, fields) {
  if (!Array.isArray(entries) || !entries.length) return [{}];
  return entries.map((entry) => Object.fromEntries(fields.map(({ key }) => [
    key, typeof entry?.[key] === 'string' ? entry[key] : '',
  ])));
}

export function loadCvDraft(key) {
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(key));
  } catch {
    // Bản nháp cũ hoặc bộ nhớ bị chặn vẫn cho phép bắt đầu tạo CV.
    saved = null;
  }

  return normalizeCvDraft(saved);
}

export function normalizeCvDraft(saved) {
  const portrait = readPortrait(saved?.portrait);
  const draft = readSubmittedCv(saved);
  return { ...draft, portrait: portrait && draft.portrait ? { ...portrait, ...draft.portrait } : null };
}

export function prefillCvPersonal(draft, user) {
  const [personal, ...remaining] = draft.sections.personal;
  const profileFields = { fullName: user.full_name, email: user.email, phone: user.phone, birthDate: user.birth_date };
  const filled = { ...personal };
  for (const [field, value] of Object.entries(profileFields)) {
    if (!personal[field]?.trim() && typeof value === 'string' && value.trim()) filled[field] = value;
  }
  return { ...draft, sections: { ...draft.sections, personal: [filled, ...remaining] } };
}

export function readSubmittedCv(saved) {
  const preview = saved?.portrait?.preview;
  return {
    template: cvTemplates.includes(saved?.template) ? saved.template : cvTemplates[0],
    sections: Object.fromEntries(cvSections.map(({ id, fields }) => [id, readDraftSection(saved?.sections?.[id], fields)])),
    portrait: isPortraitJpeg(preview) ? { preview } : null,
  };
}
