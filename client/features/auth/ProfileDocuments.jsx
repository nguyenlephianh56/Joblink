import { useRef, useState } from 'react';
import { apiUrl } from '../../shared/api.js';
import { Button, Field } from '../../shared/FormControls.jsx';
import QueryResult from '../../shared/QueryResult.jsx';
import ServerTime from '../../shared/ServerTime.jsx';
import { useApiMutation } from '../../shared/useApiMutation.js';

export const suggestedDocuments = ['language', 'degree', 'professional'];
const fileTypes = { 'application/pdf': 'PDF', 'image/jpeg': 'JPG', 'image/png': 'PNG', 'image/webp': 'WebP' };
const panel = 'rounded-[20px] border border-brand-line bg-brand-surface p-5 shadow-[0_8px_24px_rgba(11,37,64,.06)]';

function DocumentUpload({ query, text, refreshSession }) {
  const copy = text.profileWorkspace.documents;
  const picker = useRef(null);
  const [category, setCategory] = useState('');
  const [file, setFile] = useState(null);
  const [link, setLink] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const upload = useApiMutation('profile_documents', () => { setFile(null); setLink(false); query.retry(); }, refreshSession);

  function choose(next) {
    if (!next || upload.pending) return;
    setLink(false);
    upload.clearError();
    const valid = /\.(pdf|jpe?g|png|webp)$/i.test(next.name) && next.size > 0 && next.size <= 10 * 1024 * 1024;
    setInvalid(!valid);
    setFile(valid ? next : null);
  }

  function submit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (link) upload.submit(Object.fromEntries(data));
    else if (file) {
      data.set('document', file);
      upload.submit(data);
    }
  }

  const message = invalid || [413, 415].includes(upload.error?.status) ? copy.badFile : upload.error && text.recordsError;
  return <form aria-busy={upload.pending} onSubmit={submit} onDragOver={(event) => event.preventDefault()}
    onDrop={(event) => { event.preventDefault(); choose(event.dataTransfer.files[0]); }}
    className="grid min-h-40 content-center justify-items-center gap-3 rounded-[20px] border-2 border-dashed border-brand-blue bg-brand-surface p-5 text-center sm:p-6">
    <div><p className="font-bold">{copy.drop}</p><p className="mt-1 text-xs text-brand-muted">{copy.limit}</p></div>
    <div className="flex flex-wrap items-center justify-center gap-2">
      <select aria-label={copy.label} value={category} name="category" required onChange={(event) => setCategory(event.target.value)} className="min-h-11 max-w-full cursor-pointer rounded-full border border-brand-line bg-brand-surface px-3 text-sm font-medium">
        <option value="">{copy.label}</option>
        {Object.entries(copy.categories).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>
      <Button onClick={() => picker.current?.click()} disabled={upload.pending}>{copy.pick}</Button>
      <input ref={picker} type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" aria-label={copy.pick} hidden onChange={(event) => { choose(event.target.files[0]); event.target.value = ''; }} />
      {category === 'portfolio' && !link && <button type="button" onClick={() => { setLink(true); setFile(null); setInvalid(false); upload.clearError(); }} className="min-h-10 cursor-pointer px-1 text-sm font-semibold text-brand-link hover:underline">{copy.addLink}</button>}
    </div>
    {file && <p className="max-w-full text-sm font-medium wrap-anywhere">{file.name}</p>}
    {link && <div className="grid w-full max-w-md gap-2 text-left"><Field label={copy.name} name="name" maxLength={180} required /><Field label={copy.url} name="url" type="url" maxLength={2048} required /></div>}
    {(file || link) && <Button type="submit" disabled={upload.pending}>{upload.pending ? text.accountWorking : copy.save}</Button>}
    {message && <p role="alert" className="text-sm text-rose-800">{message}</p>}
  </form>;
}

function DocumentCard({ item, text, language, remove }) {
  const copy = text.profileWorkspace;
  const kind = item.url ? 'URL' : fileTypes[item.mime];
  const amount = new Intl.NumberFormat(language, { maximumFractionDigits: 1 });
  let size = `${amount.format(item.size)} B`;
  if (item.size >= 1024 ** 2) size = `${amount.format(item.size / 1024 ** 2)} MiB`;
  else if (item.size >= 1024) size = `${amount.format(item.size / 1024)} KiB`;
  return <article className={`grid min-w-0 gap-3 ${panel}`}>
    <header className="flex min-w-0 items-center gap-3">
      <span className="grid h-14 w-12 shrink-0 place-items-center rounded-xl bg-brand-tint text-xs font-bold text-brand-link">{kind}</span>
      <div className="min-w-0">
        <h2 className="text-sm font-semibold wrap-anywhere">{item.name}</h2>
        <p className="text-xs wrap-anywhere text-brand-muted">{item.url ? new URL(item.url).hostname : <><ServerTime value={item.created} language={language} /> · {size}</>}</p>
      </div>
    </header>
    <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs">
      <span className="rounded-full bg-brand-tint px-2 py-1 font-semibold text-brand-link">{copy.documents.categories[item.category]}</span>
      <span className="text-brand-muted">{copy.documents.used.replace('{count}', amount.format(item.used))}</span>
    </div>
    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 self-end text-sm">
      <a href={item.url || apiUrl('profile_document', { id: item.id }).href} target="_blank" rel="noopener noreferrer" className="grid min-h-11 place-items-center rounded-xl border border-brand-blue px-3 font-semibold text-brand-link hover:bg-brand-tint">{copy.view}</a>
      <Button secondary disabled={remove.pending} onClick={() => { if (window.confirm(copy.confirm)) remove.submit({ id: item.id }); }}>{copy.remove}</Button>
    </div>
  </article>;
}

function DocumentSidebar({ documents, copy }) {
  return <aside className="grid content-start gap-4">
    <section className={panel}>
      <h2 className="font-serif text-xl font-semibold">{copy.recommend}</h2>
      <ul className="mt-3 grid gap-3 text-sm">
        {suggestedDocuments.map((key) => {
          const present = documents?.some((item) => item.category === key);
          return <li key={key} className="flex items-center justify-between gap-2">
            <span>{copy.categories[key]}</span>
            {present !== undefined && <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${present ? 'bg-brand-tint text-brand-link' : 'bg-brand-gold-tint text-brand-gold-ink'}`}>{present ? copy.have : copy.missing}</span>}
          </li>;
        })}
      </ul>
    </section>
    <section className="rounded-[20px] bg-brand-navy p-6 text-white">
      <div aria-hidden="true" className="mb-3 h-0.5 w-10 bg-[#dfbc72]" />
      <h2 className="font-serif text-xl font-semibold">{copy.tips}</h2><p className="mt-2 text-sm leading-relaxed text-[#dbeaf5]">{copy.tip}</p>
    </section>
  </aside>;
}

export default function ProfileDocuments({ query, text, language, refreshSession }) {
  const copy = text.profileWorkspace.documents;
  const [filter, setFilter] = useState('');
  const remove = useApiMutation('remove_document', query.retry, refreshSession);
  return <section className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,26%)] xl:grid-cols-[minmax(0,1fr)_20rem] xl:gap-8">
    <div className="grid min-w-0 gap-5">
      <DocumentUpload query={query} text={text} refreshSession={refreshSession} />
      <div className="flex flex-wrap gap-2" role="group" aria-label={copy.label}>
        {[['', copy.all], ...Object.entries(copy.categories)].map(([key, label]) => <button type="button" key={key} aria-pressed={filter === key} onClick={() => setFilter(key)} className="min-h-11 cursor-pointer rounded-full border border-brand-line bg-brand-surface px-4 text-sm font-semibold text-brand-ink hover:border-brand-blue aria-pressed:border-brand-selection aria-pressed:bg-brand-selection aria-pressed:text-white">{label}</button>)}
      </div>
      {remove.error && <p role="alert" className="text-sm text-rose-800">{text.recordsError}</p>}
      <QueryResult query={query} text={text} errorMessage={text.recordsError} onPermissionError={refreshSession}>
        {(documents) => {
          const visible = documents.filter((item) => !filter || item.category === filter);
          return visible.length ? <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-3 xl:gap-5">
            {visible.map((item) => <DocumentCard key={item.id} item={item} text={text} language={language} remove={remove} />)}
          </div> : <p role="status" className={`${panel} text-sm text-brand-muted`}>{text.profilePage.emptyDocuments}</p>;
        }}
      </QueryResult>
    </div>
    <DocumentSidebar documents={query.data} copy={copy} />
  </section>;
}
