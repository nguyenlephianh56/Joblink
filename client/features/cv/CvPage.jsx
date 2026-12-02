import { useRef, useState } from 'react';
import { Button, Field, fieldStyle } from '../../shared/FormControls.jsx';
import { useApiMutation } from '../../shared/useApiMutation.js';
import CvEditor from './CvEditor.jsx';
import CvPortrait from './CvPortrait.jsx';
import CvPreview, { CvTemplates } from './CvPreview.jsx';
import { loadCvDraft } from './cvDraft.js';
import './cv.css';

const maxCvBytes = 5 * 1024 * 1024;
const uploadErrors = { 400: 'chooseCv', 413: 'cvTooLarge', 415: 'cvWrongType' };

function validateCv(file) {
  if (!file?.name || file.size === 0) return 'chooseCv';
  if (!/\.pdf$/i.test(file.name)) return 'cvWrongType';
  if (file.size > maxCvBytes) return 'cvTooLarge';
  return '';
}

function CvUpload({ refreshSession, text }) {
  const form = useRef(null);
  const [saved, setSaved] = useState(false);
  const [invalid, setInvalid] = useState('');
  const mutation = useApiMutation('upload_cv', () => {
    form.current?.reset();
    setSaved(true);
  }, refreshSession);

  function changeFile() {
    setSaved(false);
    setInvalid('');
    mutation.clearError();
  }

  function upload(event) {
    event.preventDefault();
    changeFile();
    const data = new FormData(event.currentTarget);
    const validation = validateCv(data.get('cv'));
    if (validation) setInvalid(validation);
    else mutation.submit(data);
  }

  const error = invalid || (mutation.error && (uploadErrors[mutation.error.status] ?? 'cvUploadError'));

  return (
    <section className="grid w-full max-w-2xl gap-5" aria-labelledby="cv-upload-heading">
      <h2 id="cv-upload-heading" className="font-serif text-2xl font-semibold sm:text-3xl">{text.cvBuilder.upload}</h2>
      <form ref={form} onSubmit={upload} aria-busy={mutation.pending} className="grid gap-4 rounded-2xl border border-brand-line bg-white p-5 sm:p-7">
        <p className="text-sm text-brand-muted">{text.cvHelp}</p>
        <Field
          name="cv" type="file" accept=".pdf,application/pdf" label={text.cvFile}
          className={`${fieldStyle} p-2 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-brand-tint file:px-3 file:py-2 file:font-semibold file:text-brand-link`}
          required disabled={mutation.pending} onChange={changeFile}
        />
        {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{text[error]}</p>}
        {saved && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{text.cvSaved}</p>}
        <div><Button type="submit" disabled={mutation.pending}>{mutation.pending ? text.accountWorking : text.uploadCv}</Button></div>
      </form>
    </section>
  );
}

function CvToolbar({ copy, mode, setMode, status, saveDraft, exportPdf }) {
  const modeStyle = 'min-h-11 cursor-pointer rounded-lg px-3 text-sm font-semibold text-brand-link hover:bg-white aria-pressed:bg-white aria-pressed:text-brand-navy aria-pressed:shadow-sm';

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

export default function CvPage({ currentUserId, refreshSession, text }) {
  const draftKey = `joblink:cv-draft:${currentUserId}`;
  const copy = text.cvBuilder;
  const [draft, setDraft] = useState(() => loadCvDraft(draftKey));
  const [mode, setMode] = useState('build');
  const [step, setStep] = useState('personal');
  const [status, setStatus] = useState('');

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
      localStorage.setItem(draftKey, JSON.stringify(draft));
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
          <CvPreview draft={draft} copy={copy} />
        </div>
      </div>
      <div id="cv-upload-panel" className="cv-shell pb-12" hidden={mode !== 'upload'}>
        <CvUpload refreshSession={refreshSession} text={text} />
      </div>
    </section>
  );
}
