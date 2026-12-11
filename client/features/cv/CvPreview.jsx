import ServerTime from '../../shared/ServerTime.jsx';
import { cvTemplates } from './cvDraft.js';

export function CvTemplates({ template, copy, onSelect }) {
  return (
    <div className="cv-templates border-y border-brand-line bg-brand-surface">
      <div role="group" aria-label={copy.collection} className="cv-shell flex gap-2.5 overflow-x-auto py-3 sm:gap-3">
        {cvTemplates.map((id) => (
          <button key={id} type="button" aria-pressed={template === id} onClick={() => onSelect(id)} className="grid w-25 shrink-0 cursor-pointer content-start gap-1.5 rounded-xl border border-transparent p-2 text-xs font-semibold text-brand-muted hover:bg-brand-background focus-visible:outline-offset-[-3px] aria-pressed:border-brand-blue aria-pressed:bg-brand-tint/50 aria-pressed:text-brand-ink">
            <span className={`cv-mini cv-mini-${id}`} aria-hidden="true"><i /><i /><i /></span>
            <span>{copy.templates[id]}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function CvSection({ title, empty, children }) {
  return (
    <section className={`cv-doc-section${empty ? ' cv-preview-only' : ''}`}>
      <h4>{title}</h4>
      {empty ? <div className="cv-sample-lines" aria-hidden="true"><i /><i /></div> : children}
    </section>
  );
}

function CvEntries({ title, entries, headline, details, description }) {
  const filled = entries.filter((entry) => Object.values(entry).some((value) => value.trim()));
  return (
    <CvSection title={title} empty={filled.length === 0}>
      {filled.map((entry, index) => {
        const context = details.map((key) => entry[key]?.trim()).filter(Boolean).join(' · ');
        const notes = description && entry[description]?.trim();
        return (
          <div className="cv-doc-entry" key={index}>
            {entry[headline]?.trim() && <p className="cv-entry-title">{entry[headline].trim()}</p>}
            {context && <p className="cv-entry-context">{context}</p>}
            {notes && <p>{notes}</p>}
          </div>
        );
      })}
    </CvSection>
  );
}

function CvDocumentPhoto({ src }) {
  return <img className="cv-avatar cv-avatar-photo" src={src} width="480" height="480" alt="" />;
}

function CvDocumentAside({ personal, skills, copy, photo, language }) {
  const contacts = [personal.email, personal.phone, personal.address].map((value) => value?.trim()).filter(Boolean);
  const birthDate = personal.birthDate?.trim();
  const skillGroups = ['technical', 'soft', 'languages'].filter((key) => skills[key]?.trim());

  return (
    <aside className="cv-doc-aside">
      {photo ? <CvDocumentPhoto src={photo} /> : (
        <div className="cv-avatar cv-preview-only" aria-hidden="true">
          <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
            <circle cx="12" cy="8" r="4" /><path d="M4 22a8 8 0 0 1 16 0" />
          </svg>
        </div>
      )}
      <CvSection title={copy.contact} empty={contacts.length === 0 && !birthDate}>
        {birthDate && <p>{copy.fields.birthDate} · <ServerTime value={`${birthDate} 00:00:00`} language={language} /></p>}
        {contacts.map((contact, index) => <p key={index}>{contact}</p>)}
      </CvSection>
      <CvSection title={copy.sections.skills} empty={skillGroups.length === 0}>
        {skillGroups.map((key) => (
          <div className="cv-doc-entry" key={key}>
            <p className="cv-entry-title">{copy.fields[key]}</p>
            <p>{skills[key].trim()}</p>
          </div>
        ))}
      </CvSection>
    </aside>
  );
}

export default function CvPreview({ draft, copy, language }) {
  const { template, sections, portrait } = draft;
  const [personal] = sections.personal;
  const fullName = personal.fullName?.trim();
  const role = personal.role?.trim();
  const summary = personal.summary?.trim();
  const photo = portrait?.preview;
  const headerPhoto = photo && ['minimal', 'academic'].includes(template);
  return (
    <section className="cv-preview-panel min-w-0 bg-brand-canvas px-4 py-6 sm:px-7 sm:py-8" aria-labelledby="cv-preview-heading">
      <h2 id="cv-preview-heading" className="cv-preview-caption mb-4 text-center text-xs font-semibold tracking-wider text-brand-muted uppercase">{copy.preview}</h2>
      <div className="cv-paper">
        <article className={`cv-document cv-document-${template}`}>
          <header className={`cv-doc-header${headerPhoto ? ' cv-doc-header-with-photo' : ''}`}>
            <div className="min-w-0">
              <h3 className={fullName ? undefined : 'cv-preview-only'}>{fullName || copy.fields.fullName}</h3>
              <p className={role ? undefined : 'cv-preview-only'}>{role || copy.fields.role}</p>
            </div>
            {headerPhoto && <CvDocumentPhoto src={photo} />}
          </header>
          <CvDocumentAside personal={personal} skills={sections.skills[0]} copy={copy} photo={headerPhoto ? undefined : photo} language={language} />
          <div className="cv-doc-content">
            <CvSection title={copy.fields.summary} empty={!summary}>{summary && <p>{summary}</p>}</CvSection>
            <CvEntries title={copy.sections.experience} entries={sections.experience} headline="position" details={['company', 'period']} description="description" />
            <CvEntries title={copy.sections.education} entries={sections.education} headline="school" details={['major', 'period']} description="achievements" />
            <CvEntries title={copy.sections.certificates} entries={sections.certificates} headline="certificate" details={['issuer', 'issueDate']} />
          </div>
        </article>
      </div>
    </section>
  );
}
