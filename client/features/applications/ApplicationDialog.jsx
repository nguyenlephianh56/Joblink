import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '../../shared/FormControls.jsx';
import { selectList } from '../../shared/api.js';
import QueryResult from '../../shared/QueryResult.jsx';
import { useApiMutation } from '../../shared/useApiMutation.js';
import { useApiQuery } from '../../shared/useApiQuery.js';
import { normalizeCvDraft } from '../cv/cvDraft.js';
import { defaultWebCv, webCvLibrary, webCvName } from '../cv/cvLibrary.js';
import HomeIcon from '../jobs/HomeIcon.jsx';

const accept = '.pdf,.docx';
const maxFileBytes = 5 * 1024 * 1024;
const fileIcon = 'grid size-10 shrink-0 place-items-center rounded-xl bg-brand-tint text-brand-link';
const tag = 'shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold';
const blueTag = `${tag} bg-brand-tint text-brand-link`;
const readLibrary = selectList('documents');

function readOptions(response) {
  if (!Array.isArray(response?.documents)) throw new Error('Dữ liệu hồ sơ ứng tuyển không hợp lệ.');
  return response;
}

function fileIssue(file) {
  if (!file?.size || !/\.(pdf|docx)$/i.test(file.name)) return 'fileType';
  return file.size > maxFileBytes ? 'fileLimit' : null;
}

function CvTabs({ tab, setTab, id, copy, disabled }) {
  const tabs = ['web', 'upload'];
  return (
    <div role="tablist" aria-label={copy.cvSource} className="flex border-b border-brand-line" onKeyDown={(event) => {
      if (disabled || !['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const next = { Home: 'web', End: 'upload' }[event.key] ?? tabs.find((item) => item !== tab);
      setTab(next);
      document.getElementById(`${id}-${next}`).focus();
    }}>
      {tabs.map((item) => (
        <button key={item} type="button" id={`${id}-${item}`} role="tab" tabIndex={tab === item ? 0 : -1} aria-selected={tab === item}
          aria-controls={`${id}-cv-panel`} disabled={disabled} onClick={() => setTab(item)}
          className="min-h-12 cursor-pointer border-b-2 border-transparent px-3 text-center text-sm font-semibold text-brand-muted hover:text-brand-link aria-selected:border-brand-blue aria-selected:text-brand-link sm:px-4">
          {copy[item]}
        </button>
      ))}
    </div>
  );
}

function CvChoice({ draft, file, copy, text, tab, disabled, onUpload }) {
  const { fullName, role } = draft.sections.personal[0];
  if (tab === 'web') {
    if (!fullName?.trim()) {
      return <div className="rounded-xl border border-brand-line bg-brand-background p-4 text-sm text-brand-muted">
        <p>{copy.noDraft}</p>
        <a href="#/cv" className="mt-2 inline-flex min-h-9 items-center font-semibold text-brand-link underline underline-offset-4">{text.cv}</a>
      </div>;
    }
    return <div className="flex items-center gap-3 rounded-xl border border-brand-line p-3.5">
      <span aria-hidden="true" className="size-4 shrink-0 rounded-full border-[5px] border-brand-link bg-brand-surface" />
      <span className={fileIcon}><HomeIcon name="file" /></span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold wrap-anywhere">CV · {role?.trim() || fullName}</p>
        <p className="mt-1 text-xs text-brand-muted">{text.cvBuilder.templates[draft.template]}</p>
      </div>
      <span className={blueTag}>{copy.selected}</span>
    </div>;
  }
  return (
    <label className="relative grid min-h-32 cursor-pointer place-items-center rounded-xl border border-dashed border-[#9cc8e5] bg-brand-tint/35 p-4 text-center text-brand-link hover:bg-brand-tint/65 focus-within:ring-2 focus-within:ring-brand-link">
      <input type="file" aria-label={copy.chooseFile} accept={accept} disabled={disabled} className="sr-only" onChange={(event) => {
        if (event.target.files[0]) onUpload(event.target.files[0]);
        event.target.value = '';
      }} />
      <HomeIcon name="upload" size={23} />
      <span className="max-w-full text-sm font-semibold wrap-anywhere">{file?.name ?? copy.chooseFile}</span>
      <span className="text-xs text-brand-muted">{copy.uploadHint}</span>
    </label>
  );
}

function LibraryPicker({ library, label, onChoose, disabled }) {
  if (!library.length) return null;
  return <select value="" aria-label={label} disabled={disabled} onChange={(event) => {
    const item = library.find(({ id }) => String(id) === event.target.value);
    if (item) onChoose(item);
  }} className="min-h-10 w-full min-w-0 rounded-lg border border-brand-line bg-brand-surface px-2 text-sm text-brand-link">
    <option value="">{label}</option>
    {library.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
  </select>;
}

function RequiredAttachment({ document, file, onChange, copy, disabled, library, libraryLabel, setLibraryFile }) {
  const picker = useRef(null);
  return (
    <div className="grid min-w-0 gap-2 rounded-xl border border-brand-line p-3">
      <div className="flex min-w-0 items-center gap-3">
      <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
        <input type="checkbox" checked={Boolean(file)} disabled={disabled} className="size-4 shrink-0 accent-brand-link"
          onChange={() => file ? onChange(null) : picker.current.click()} />
        <span className="min-w-0 text-sm font-medium wrap-anywhere">{document.name}{file && <small className="block font-normal text-brand-muted">{file.name}</small>}</span>
      </label>
      <input hidden ref={picker} type="file" aria-label={document.name} accept={accept} onChange={(event) => {
        if (event.target.files[0]) onChange(event.target.files[0]);
        event.target.value = '';
      }} />
      <span className={document.required ? `${tag} bg-brand-gold-tint text-brand-gold-ink` : blueTag}>{document.required ? copy.required : copy.recommended}</span>
      </div>
      {!file && <LibraryPicker library={library} label={libraryLabel} disabled={disabled} onChoose={setLibraryFile} />}
    </div>
  );
}

function Attachments({ documents, selected, setSelected, extras, setExtras, copy, disabled, chooseFile, library, libraryLabel }) {
  const missing = documents.find((item, index) => item.required && !selected[index]) ?? documents.find((_, index) => !selected[index]);
  const picker = useRef(null);
  return (
    <section className="grid gap-2.5">
      <h3 className="text-sm font-semibold">{copy.attachments}</h3>
      {documents.map((document, index) => {
        const choose = (value) => setSelected((current) => ({ ...current, [index]: value }));
        return <RequiredAttachment key={index} document={document} file={selected[index]} copy={copy} disabled={disabled}
          library={library} libraryLabel={libraryLabel} setLibraryFile={choose} onChange={(file) => chooseFile(file, choose)} />;
      })}
      {missing && <div className="flex items-start gap-2.5 rounded-xl border border-brand-gold-line bg-brand-gold-tint p-3 text-sm text-brand-gold-ink">
        <HomeIcon name="file" size={17} /><p>{copy.missing} <strong className="wrap-anywhere">{missing.name}</strong></p>
      </div>}
      {extras.map((file, index) => <div key={index} className="flex min-w-0 items-center gap-2 rounded-xl border border-brand-line px-3 py-1 text-sm">
        <span className="min-w-0 flex-1 wrap-anywhere">{file.name}</span>
        <button type="button" disabled={disabled} aria-label={`${copy.removeFile} ${file.name}`} onClick={() => setExtras(extras.filter((_, position) => position !== index))}
          className="grid size-9 place-items-center rounded-full text-brand-link hover:bg-brand-tint"><HomeIcon name="close" size={16} /></button>
      </div>)}
      <input hidden ref={picker} type="file" aria-label={copy.addFile} accept={accept} onChange={(event) => {
        if (event.target.files[0]) chooseFile(event.target.files[0], (file) => setExtras((current) => [...current, file]));
        event.target.value = '';
      }} />
      <button type="button" disabled={disabled} onClick={() => picker.current.click()} className="flex min-h-10 w-fit cursor-pointer items-center gap-2 rounded-md text-sm font-semibold text-brand-link hover:underline">
        <HomeIcon name="upload" size={16} />{copy.addFile}
      </button>
      <LibraryPicker library={library.filter((item) => !extras.some((file) => file.id === item.id))} label={libraryLabel} disabled={disabled}
        onChoose={(item) => setExtras((previous) => [...previous, item])} />
    </section>
  );
}

function ApplicationForm({ id, documents, job, candidateId, text, mutation }) {
  const copy = text.applyDialog;
  const [cvs] = useState(() => webCvLibrary(candidateId));
  const [draftId, setDraftId] = useState(() => defaultWebCv(cvs)?.id ?? '');
  const draft = cvs.items.find((item) => item.id === draftId)?.draft ?? normalizeCvDraft(null);
  const library = useApiQuery('profile_documents', readLibrary);
  const [tab, setTab] = useState('web');
  const [file, setFile] = useState(null);
  const [selected, setSelected] = useState({});
  const [extras, setExtras] = useState([]);
  const [error, setError] = useState(null);
  const disabled = mutation.pending;

  function chooseFile(value, save) {
    const issue = value && fileIssue(value);
    setError(issue);
    mutation.clearError();
    if (!issue) save(value);
  }

  function submit(event) {
    event.preventDefault();
    const web = tab === 'web';
    if (web && !draft.sections.personal[0].fullName?.trim()) return setError('noDraft');
    if (!web && !file) return setError('chooseFile');
    if (documents.some((item, index) => item.required && !selected[index])) return setError('requiredError');
    const data = new FormData();
    data.set('job_id', job.id);
    if (web) {
      const { template, sections, portrait } = draft;
      data.set('draft', JSON.stringify({ template, sections, portrait: portrait ? { preview: portrait.preview } : null }));
    } else {
      data.set('cv', file);
    }
    for (const [index, attachment] of Object.entries(selected)) {
      if (attachment) data.set(attachment.id ? `library[${index}]` : `attachments[${index}]`, attachment.id ?? attachment);
    }
    extras.forEach((attachment, index) => {
      const slot = documents.length + index;
      data.set(attachment.id ? `library[${slot}]` : `attachments[${slot}]`, attachment.id ?? attachment);
    });
    setError(null);
    mutation.submit(data);
  }

  const errorKey = error ?? { 400: 'fileType', 413: 'totalLimit', 415: 'fileType', 422: 'requiredError' }[mutation.error?.status];
  const message = errorKey ? copy[errorKey] : { 404: text.jobUnavailable, 412: text.profileWorkspace.documents.libraryError }[mutation.error?.status] ?? (mutation.error && text.applicationError);
  return (
    <form onSubmit={submit} aria-busy={disabled} className="mt-4 grid gap-4">
      <CvTabs id={id} tab={tab} setTab={(next) => { setTab(next); setError(null); mutation.clearError(); }} copy={copy} disabled={disabled} />
      <div role="tabpanel" id={`${id}-cv-panel`} aria-labelledby={`${id}-${tab}`}>
        {tab === 'web' && cvs.items.length > 1 && <select aria-label={copy.web} value={draftId} disabled={disabled}
          onChange={(event) => { setDraftId(event.target.value); setError(null); }} className="mb-2 min-h-11 w-full rounded-xl border border-brand-line bg-brand-surface px-3 text-sm">
          {cvs.items.map((item) => <option key={item.id} value={item.id}>{webCvName(item.draft, text.profilePage.draftCv)}</option>)}
        </select>}
        <CvChoice tab={tab} draft={draft} file={file} copy={copy} text={text} disabled={disabled} onUpload={(value) => chooseFile(value, setFile)} />
      </div>
      <Attachments documents={documents} selected={selected} setSelected={setSelected} extras={extras} setExtras={setExtras} copy={copy}
        disabled={disabled} chooseFile={chooseFile} library={library.data ?? []} libraryLabel={text.profileWorkspace.documents.fromLibrary} />
      {message && <p role="alert" className="text-sm text-rose-800">{message}</p>}
      <Button type="submit" disabled={disabled}><span className="flex items-center justify-center gap-2">{disabled ? text.accountWorking : copy.send}<HomeIcon name="send" size={17} /></span></Button>
    </form>
  );
}

function ApplicationSuccess({ existing, text, onClose }) {
  const copy = text.applyDialog;
  return <div className="grid justify-items-center gap-3 px-2 pt-7 pb-2 text-center" role="status">
    <span className="grid size-[70px] place-items-center rounded-full bg-emerald-50 text-emerald-700"><HomeIcon name="check" size={32} /></span>
    {!existing && <h3 className="font-serif text-2xl font-semibold">{copy.goodLuck}</h3>}
    <p className="max-w-sm text-sm leading-relaxed text-brand-muted">{existing ? text.alreadyApplied : copy.followUp}</p>
    <Button onClick={onClose}>{copy.done}</Button>
  </div>;
}

export default function ApplicationDialog({ job, candidateId, submitted, onSubmitted, onClose, text, refreshSession }) {
  const dialog = useRef(null);
  const id = useId();
  const params = useMemo(() => ({ job_id: job.id }), [job.id]);
  const query = useApiQuery('apply_options', readOptions, params);
  const mutation = useApiMutation('apply', () => onSubmitted('sent'), refreshSession);
  const state = submitted ?? (query.data?.applied || mutation.error?.status === 409 ? 'existing' : null);
  const copy = text.applyDialog;

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  function close() {
    if (mutation.pending) return;
    if (state) onSubmitted(state);
    onClose();
  }

  return createPortal(
    <dialog ref={dialog} aria-labelledby={`${id}-title`} onClick={(event) => { if (event.target === event.currentTarget) close(); }}
      onCancel={(event) => { event.preventDefault(); close(); }}
      className="fixed inset-0 m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-[600px] overflow-y-auto rounded-[20px] bg-brand-surface text-brand-ink shadow-2xl backdrop:bg-[#061828]/62 backdrop:backdrop-blur-[5px] sm:max-h-[90dvh]">
      <div className="p-5 sm:p-[30px]">
        <header className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-wider wrap-anywhere text-brand-link uppercase">{job.company}</p>
            <h2 id={`${id}-title`} className="mt-1 font-serif text-3xl font-semibold leading-tight">{state === 'sent' ? copy.sent : (state === 'existing' ? text.applicationSubmitted : copy.heading)}</h2>
            {!state && <p className="mt-1 text-sm wrap-anywhere text-brand-muted">{job.title}</p>}
          </div>
          <button type="button" aria-label={copy.close} disabled={mutation.pending} onClick={close} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-brand-background text-brand-link hover:bg-brand-tint"><HomeIcon name="close" /></button>
        </header>
        {state ? <ApplicationSuccess existing={state === 'existing'} text={text} onClose={close} /> : (
          <div className="mt-2">
            <QueryResult query={query} text={text} errorMessage={query.error?.status === 404 ? text.jobUnavailable : text.recordsError} onPermissionError={refreshSession}>
              {({ documents }) => <ApplicationForm id={id} documents={documents} job={job} candidateId={candidateId} text={text} mutation={mutation} />}
            </QueryResult>
          </div>
        )}
      </div>
    </dialog>, document.body,
  );
}
