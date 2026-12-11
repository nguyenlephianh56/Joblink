import { apiUrl } from '../../shared/api.js';
import { Button } from '../../shared/FormControls.jsx';
import QueryResult from '../../shared/QueryResult.jsx';
import { useApiMutation } from '../../shared/useApiMutation.js';
import { cvTemplates } from '../cv/cvDraft.js';
import { defaultWebCv, webCvName } from '../cv/cvLibrary.js';

const outline = 'inline-flex min-h-11 items-center justify-center rounded-xl border border-brand-blue bg-brand-surface px-3 text-center text-sm font-semibold text-brand-link hover:bg-brand-tint';
const primary = 'inline-flex min-h-11 items-center justify-center rounded-xl bg-brand-blue px-4 text-center text-sm font-semibold text-brand-navy hover:bg-brand-blue-hover';
const card = 'flex min-w-0 flex-col overflow-hidden rounded-[20px] border border-brand-line bg-brand-surface shadow-[0_8px_24px_rgba(11,37,64,.06)]';
const colors = { elegant: 'bg-brand-navy', minimal: 'bg-[#d6e4ef]', modern: 'bg-brand-blue', professional: 'bg-brand-link', creative: 'bg-[#c9a455]', academic: 'bg-[#8b9cad]' };

function CvMiniature({ template, large = false }) {
  return <span aria-hidden="true" className={`grid aspect-[.77] grid-cols-[30%_minmax(0,1fr)] gap-1.5 rounded-lg border border-brand-line bg-white p-2 shadow-[0_6px_16px_rgba(11,37,64,.09)] ${large ? 'w-32' : 'w-[100px]'}`}>
    <span className={`rounded-sm ${colors[template]}`} />
    <span className="grid content-start gap-1 pt-0.5"><i className="h-1.5 rounded-full bg-brand-navy/85" /><i className="h-1.5 rounded-full bg-[#d3e2ef]" /><i className="h-1.5 rounded-full bg-[#d3e2ef]" /><i className="h-1.5 w-3/4 rounded-full bg-[#d3e2ef]" /></span>
  </span>;
}

function CvCard({ entry, isDefault, changeDefault, text, dates }) {
  const { cv: copy, edit } = text.profileWorkspace;
  const { id, draft, updated } = entry;
  return <article className={card}>
    <div className="relative grid h-47 place-items-center bg-brand-tint p-3">
      {isDefault && <span className="absolute top-3 left-3 rounded-full bg-brand-gold-tint px-2.5 py-1 text-xs font-semibold text-brand-gold-ink">{copy.default}</span>}
      {!isDefault && <button type="button" onClick={() => changeDefault(id)} className="absolute top-3 left-3 cursor-pointer rounded-full border border-brand-line bg-brand-surface px-2.5 py-1 text-xs font-semibold text-brand-link hover:border-brand-blue hover:bg-brand-tint">{copy.makeDefault}</button>}
      <CvMiniature template={draft.template} large />
    </div>
    <div className="grid flex-1 gap-3 p-4">
      <div className="min-w-0">
        <h2 className="font-semibold wrap-anywhere">{webCvName(draft, text.profilePage.draftCv)}</h2>
        <p className="mt-1 text-xs wrap-anywhere text-brand-muted">{text.cvBuilder.templates[draft.template]}{updated ? ` · ${dates.format(new Date(updated))}` : ''}</p>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 self-end">
        <a href={`#/cv/edit/${id}`} className={primary}>{edit}</a><a href={`#/cv/pdf/${id}`} className={outline}>PDF</a>
      </div>
    </div>
  </article>;
}

function UploadedCv({ cv, text, refreshSession, dates }) {
  const copy = text.profileWorkspace;
  const mutation = useApiMutation('remove_cv', cv.retry, refreshSession);
  return <QueryResult query={cv} text={text} onPermissionError={refreshSession} errorMessage={text.recordsError}>
    {({ has_cv, updated, size }) => has_cv && <article className={card}>
      <div className="grid h-47 place-items-center bg-brand-tint text-sm font-semibold text-brand-muted">PDF</div>
      <div className="grid flex-1 gap-3 p-4">
        <div>
          <h2 className="font-semibold">{copy.cv.document}</h2>
          <p className="mt-1 text-xs text-brand-muted">{[updated && dates.format(new Date(updated * 1000)), size && `${Math.ceil(size / 1024)} KiB`].filter(Boolean).join(' · ')}</p>
        </div>
        {mutation.error && <p role="alert" className="text-sm text-rose-800">{text.recordsError}</p>}
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 self-end">
          <a href={apiUrl('my_cv_file').href} target="_blank" rel="noopener" className={outline}>{copy.view}</a>
          <Button secondary disabled={mutation.pending} onClick={() => { if (window.confirm(copy.confirm)) mutation.submit({}); }}>{copy.remove}</Button>
        </div>
      </div>
    </article>}
  </QueryResult>;
}

export default function ProfileCv({ cv, library, changeDefault, draftError, text, language, refreshSession }) {
  const copy = text.profileWorkspace.cv;
  const dates = new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeZone: 'Asia/Ho_Chi_Minh' });
  const defaultId = defaultWebCv(library)?.id;
  return <section className="grid min-w-0 gap-5">
    <div className="flex flex-wrap gap-3"><a href="#/cv/new" className={primary}>＋ {copy.new}</a><a href="#/cv/upload" className={outline}>{copy.upload}</a></div>
    {draftError && <p role="alert" className="text-sm text-rose-800">{text.cvBuilder.draftError}</p>}
    <div className="grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 xl:gap-5">
      {library.items.map((entry) => <CvCard key={entry.id} entry={entry} isDefault={entry.id === defaultId} changeDefault={changeDefault} text={text} dates={dates} />)}
      <UploadedCv cv={cv} text={text} refreshSession={refreshSession} dates={dates} />
    </div>
    <section className="grid gap-4 pt-2 sm:pt-4">
      <h2 className="font-serif text-2xl font-semibold">{copy.choose}</h2>
      <ul className="grid grid-cols-2 gap-4 rounded-[20px] border border-brand-line bg-brand-surface p-4 sm:grid-cols-3 lg:grid-cols-6 sm:p-6">
        {cvTemplates.map((template) => <li key={template} className="min-w-0">
          <a href={`#/cv/new/${template}`} className="flex h-full flex-col items-center gap-3 rounded-lg px-1 py-1 text-center text-xs font-medium text-brand-muted hover:bg-brand-background hover:text-brand-link">
            <CvMiniature template={template} /><span>{text.cvBuilder.templates[template]}</span>
          </a>
        </li>)}
      </ul>
    </section>
  </section>;
}
