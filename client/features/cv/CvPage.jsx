import { useEffect, useRef, useState } from 'react';
import { Button, Field, fieldStyle } from '../../shared/FormControls.jsx';
import CvEditor from './CvEditor.jsx';
import CvPortrait from './CvPortrait.jsx';
import CvPreview, { CvTemplates } from './CvPreview.jsx';
import { normalizeCvDraft, prefillCvPersonal } from './cvDraft.js';
import { defaultWebCv, saveWebCv, webCvLibrary } from './cvLibrary.js';
import { cvFileAccept, useCvUpload } from './useCvUpload.js';
import './cv.css';

function CvUpload({ refreshSession, text }) {
  const form = useRef(null);
  const upload = useCvUpload(() => form.current?.reset(), refreshSession);

  function submit(event) {
    event.preventDefault();
    upload.submit(new FormData(event.currentTarget).get('cv'));
  }

  return (
    <section className="grid w-full max-w-2xl gap-5" aria-labelledby="cv-upload-heading">
      <h2 id="cv-upload-heading" className="font-serif text-2xl font-semibold sm:text-3xl">{text.cvBuilder.upload}</h2>
      <form ref={form} onSubmit={submit} aria-busy={upload.pending} className="grid gap-4 rounded-2xl border border-brand-line bg-brand-surface p-5 sm:p-7">
        <p className="text-sm text-brand-muted">{text.cvHelp}</p>
        <Field
          name="cv" type="file" accept={cvFileAccept} label={text.cvFile}
          className={`${fieldStyle} p-2 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-brand-tint file:px-3 file:py-2 file:font-semibold file:text-brand-link`}
          required disabled={upload.pending} onChange={upload.reset}
        />
        {upload.error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{text[upload.error]}</p>}
        {upload.saved && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{text.cvSaved}</p>}
        <div><Button type="submit" disabled={upload.pending}>{upload.pending ? text.accountWorking : text.uploadCv}</Button></div>
      </form>
    </section>
  );
}

function CvToolbar({ copy, mode, setMode, status, saveDraft, exportPdf }) {
  const modeStyle = 'min-h-11 cursor-pointer rounded-lg px-3 text-sm font-semibold text-brand-link hover:bg-brand-surface aria-pressed:bg-brand-surface aria-pressed:text-brand-ink aria-pressed:shadow-sm';

  return (
    <div className="cv-toolbar cv-shell py-7 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <div>
          <p className="mb-1.5 text-xs font-bold tracking-widest text-brand-link uppercase">{copy.collection}</p>
          <h1 id="cv-heading" className="font-serif text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">{copy.heading}</h1>
        </div>
        {mode === 'build' && (
          <div className="flex flex-wrap gap-2.5">
            <Button secondary onClick={saveDraft}>{copy.saveDraft}</Button>
            <Button title={copy.printHint} onClick={exportPdf}>{copy.exportPdf}</Button>
          </div>
        )}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <div role="group" aria-label={copy.mode} className="flex flex-wrap gap-1 rounded-xl border border-brand-line bg-brand-tint/55 p-1">
          <button type="button" aria-pressed={mode === 'build'} aria-controls="cv-build-panel" className={modeStyle} onClick={() => setMode('build')}>{copy.build}</button>
          <button type="button" aria-pressed={mode === 'upload'} aria-controls="cv-upload-panel" className={modeStyle} onClick={() => setMode('upload')}>{copy.upload}</button>
        </div>
        {mode === 'build' && status && <p role={status === 'draftSaved' ? 'status' : 'alert'} className={status === 'draftSaved' ? 'text-sm text-emerald-800' : 'text-sm text-rose-800'}>{copy[status]}</p>}
      </div>
    </div>
  );
}

export default function CvPage({ user, refreshSession, text, language, route = {} }) {
  const copy = text.cvBuilder;
  const [entry] = useState(() => {
    const library = webCvLibrary(user.id);
    if (route.create) return null;
    return route.draftId ? library.items.find(({ id }) => id === route.draftId) : defaultWebCv(library);
  });
  const [draftId] = useState(() => entry?.id ?? (globalThis.crypto?.randomUUID?.() || `cv-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`));
  const [draft, setDraft] = useState(() => {
    const initial = entry?.draft ?? normalizeCvDraft({ template: route.template });
    return route.print || entry?.profilePrefilled ? initial : prefillCvPersonal(initial, user);
  });
  const [mode, setMode] = useState(route.upload ? 'upload' : 'build');
  const [step, setStep] = useState('personal');
  const [status, setStatus] = useState('');

  useEffect(() => {
    if (!route.print) return;
    if (!entry?.draft.sections.personal[0].fullName?.trim()) {
      setStatus('nameRequired');
      return;
    }
    let active = true;
    document.fonts.ready.then(() => { if (active) window.print(); });
    return () => { active = false; };
  }, [entry, route.print]);

  function selectTemplate(template) {
    setStatus('');
    setDraft((current) => ({ ...current, template }));
  }

  function updateSection(section, entries) {
    setStatus('');
    setDraft((current) => ({ ...current, sections: { ...current.sections, [section]: entries } }));
  }

  function updatePortrait(portrait) {
    setStatus('');
    setDraft((current) => ({ ...current, portrait }));
  }

  function saveDraft() {
    try {
      saveWebCv(user.id, draftId, draft);
      setStatus('draftSaved');
    } catch {
      setStatus('draftError');
    }
  }

  function exportPdf() {
    if (!draft.sections.personal[0].fullName?.trim()) {
      setStep('personal');
      setStatus('nameRequired');
      return;
    }
    setStatus('');
    window.print();
  }

  return (
    <section className="cv-page" data-mode={mode} aria-labelledby="cv-heading">
      <CvToolbar copy={copy} mode={mode} setMode={setMode} status={status} saveDraft={saveDraft} exportPdf={exportPdf} />
      <div id="cv-build-panel" hidden={mode !== 'build'}>
        <CvTemplates template={draft.template} copy={copy} onSelect={selectTemplate} />
        <div className="cv-builder grid lg:grid-cols-[44%_56%]">
          <CvEditor step={step} setStep={setStep} sections={draft.sections} copy={copy} onChange={updateSection}>
            {step === 'personal' && <CvPortrait portrait={draft.portrait} onChange={updatePortrait} text={text} />}
          </CvEditor>
          <CvPreview draft={draft} copy={copy} language={language} />
        </div>
      </div>
      <div id="cv-upload-panel" className="cv-shell pb-12" hidden={mode !== 'upload'}>
        <CvUpload refreshSession={refreshSession} text={text} />
      </div>
    </section>
  );
}
