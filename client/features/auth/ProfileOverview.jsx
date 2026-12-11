export default function ProfileOverview({ id, title, accent, intro, counts = [], language, label, summary }) {
  const numbers = new Intl.NumberFormat(language);
  return (
    <header className="relative isolate grid min-w-0 gap-6 overflow-hidden rounded-[28px] bg-brand-tint px-5 py-7 sm:px-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:px-10 lg:py-9">
      <div aria-hidden="true" className="pointer-events-none absolute -top-16 -right-12 -z-10 size-64 rounded-full bg-brand-overview" />
      <div className="min-w-0">
        <p className="mb-2 text-xs font-bold tracking-widest text-brand-link uppercase">{label}</p>
        <h1 id={id} className="font-serif text-[clamp(2rem,4.2vw,2.65rem)] leading-tight font-semibold tracking-tight">{title} <em className="text-brand-link">{accent}</em></h1>
        <p className="mt-1.5 text-sm leading-relaxed text-brand-muted">{intro}</p>
      </div>
      {summary ?? <dl className="grid grid-cols-3 gap-2 sm:w-fit sm:gap-3 lg:flex">
        {counts.map(([name, count, highlight]) => (
          <div key={name} className={`flex min-h-[74px] min-w-0 flex-col items-center justify-center gap-1 rounded-[19px] border bg-brand-surface/95 px-2 py-2.5 text-center shadow-[0_7px_20px_rgba(11,37,64,.05)] sm:min-w-25 sm:px-5 ${highlight ? 'border-brand-gold-line' : 'border-brand-surface/60'}`}>
            <dt className="order-2 text-[11px] leading-tight font-medium text-brand-muted sm:text-xs">{name}</dt>
            <dd className="text-2xl leading-none font-bold tabular-nums">{count == null ? '—' : numbers.format(count)}</dd>
          </div>
        ))}
      </dl>}
    </header>
  );
}
