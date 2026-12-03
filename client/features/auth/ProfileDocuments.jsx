import { useRef, useState } from 'react';
import { Button } from '../../shared/FormControls.jsx';
import QueryResult from '../../shared/QueryResult.jsx';
import { cvFileAccept, useCvUpload } from '../cv/useCvUpload.js';
import HomeIcon from '../jobs/HomeIcon.jsx';

export function ProfileDocumentCard({ title, tag, description, href, action }) {
  return (
    <article className="flex min-w-0 items-start gap-4 rounded-2xl border border-brand-line bg-white p-5">
      <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-tint text-brand-link"><HomeIcon name="file" size={20} /></span>
      <div className="grid min-w-0 gap-2">
        <span className="w-fit rounded-full bg-brand-tint px-2.5 py-1 text-xs font-semibold wrap-anywhere text-brand-link">{tag}</span>
        <h3 className="font-serif text-xl leading-snug font-semibold wrap-anywhere">{title}</h3>
        {description && <p className="text-sm text-brand-muted">{description}</p>}
        <a className="w-fit text-sm font-semibold text-brand-link underline-offset-4 hover:underline" href={href}>{action}</a>
      </div>
    </article>
  );
}

function DocumentLibrary({ cv, avatar, text, refreshSession }) {
  const copy = text.profilePage;
  return (
    <div className="grid min-w-0 content-start gap-4">
      <QueryResult query={cv} text={text} errorMessage={text.recordsError} onPermissionError={refreshSession}>
        {(hasCv) => (
          <div className="grid gap-4 sm:grid-cols-2">
            {hasCv && <ProfileDocumentCard title={copy.currentCv} tag="PDF" href="#/cv" action={copy.manageCv} />}
            {avatar.data && <ProfileDocumentCard title={text.portrait.profile} tag="JPEG" href="#/profile/settings" action={text.portrait.edit} />}
            {!hasCv && !avatar.data && avatar.status === 'ready' && <p className="rounded-2xl border border-brand-line bg-white p-6 text-sm text-brand-muted sm:col-span-2">{copy.emptyDocuments}</p>}
          </div>
        )}
      </QueryResult>
    </div>
  );
}

export default function ProfileDocuments({ cv, avatar, text, refreshSession }) {
  const copy = text.profilePage;
  const picker = useRef(null);
  const [file, setFile] = useState(null);
  const upload = useCvUpload(() => {
    setFile(null);
    cv.retry();
  }, refreshSession);

  function selectFile(next) {
    if (!next || upload.pending) return;
    upload.reset();
    setFile(next);
  }

  return (
    <section className="grid min-w-0 gap-6" aria-labelledby="profile-documents-heading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="profile-documents-heading" className="font-serif text-[1.75rem] font-semibold tracking-tight">{copy.library}</h2>
        <Button type="button" disabled={upload.pending} onClick={() => picker.current?.click()}>
          <span className="inline-flex items-center gap-2"><HomeIcon name="upload" size={18} />{copy.uploadDocument}</span>
        </Button>
      </div>
      <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_310px]">
        <DocumentLibrary cv={cv} avatar={avatar} text={text} refreshSession={refreshSession} />
        <form aria-busy={upload.pending} className="grid min-w-0 gap-3" onSubmit={(event) => { event.preventDefault(); upload.submit(file); }}>
          <input ref={picker} type="file" name="cv" accept={cvFileAccept} aria-label={text.cvFile} hidden disabled={upload.pending}
            onChange={(event) => { selectFile(event.currentTarget.files[0]); event.currentTarget.value = ''; }} />
          <button type="button" disabled={upload.pending} onClick={() => picker.current?.click()}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => { event.preventDefault(); selectFile(event.dataTransfer.files[0]); }}
            className="grid min-h-50 w-full cursor-pointer content-center justify-items-center gap-2 rounded-2xl border-2 border-dashed border-[#a5cce7] bg-brand-tint/45 px-5 py-6 text-center text-brand-link hover:bg-brand-tint disabled:cursor-wait">
            <HomeIcon name="upload" size={30} />
            <span className="mt-1 text-sm font-bold">{copy.dropDocument}</span>
            <span className="text-xs text-brand-muted">{copy.pickDocument}</span>
            <span className="text-xs text-brand-muted">{copy.pdfLimit}</span>
          </button>
          {file && (
            <div className="grid min-w-0 gap-2 rounded-xl border border-brand-line bg-white p-3">
              <p className="text-sm font-semibold wrap-anywhere">{file.name}</p>
              {cv.data && <p className="text-xs text-brand-muted">{text.cvHelp}</p>}
              <Button type="submit" disabled={upload.pending}>{upload.pending ? text.accountWorking : text.uploadCv}</Button>
            </div>
          )}
          {upload.error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{text[upload.error]}</p>}
          {upload.saved && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{text.cvSaved}</p>}
        </form>
      </div>
    </section>
  );
}
