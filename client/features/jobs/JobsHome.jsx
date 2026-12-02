import { useMemo, useRef } from 'react';
import QueryResult from '../../shared/QueryResult.jsx';
import HomeIcon from './HomeIcon.jsx';
import HomeJobResults from './HomeJobGrid.jsx';
import { describeJob, filterJobs, getJobOptions, initialJobSearch } from './jobDiscovery.js';
import './jobs-home.css';

function SearchField({ name, icon, label, placeholder, value, onChange }) {
  return (
    <label className="flex min-w-0 items-center gap-3 px-3 py-2 text-brand-link sm:px-4">
      <HomeIcon name={icon} size={21} />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-[0.65rem] font-bold tracking-[0.1em] text-brand-muted uppercase">{label}</span>
        <input
          type="search" name={name} value={value} placeholder={placeholder} onChange={(event) => onChange(name, event.target.value)}
          className="w-full min-w-0 rounded-sm py-1 text-sm text-brand-navy placeholder:text-brand-muted sm:text-base"
        />
      </span>
    </label>
  );
}

function SearchFilters({ filters, options, text, onChange, onClear }) {
  function optionLabel(name, value) {
    return name === 'payPeriod' ? text[value] : value;
  }

  return (
    <div className="mt-4 flex flex-wrap items-center gap-2 sm:gap-2.5">
      {options.filter((option) => option.values.length > 0).map(({ name, label, values }) => (
        <label key={name} className="relative inline-flex min-h-10 min-w-0 max-w-full items-center gap-1.5 rounded-full border border-brand-line bg-white/85 px-2.5 text-xs text-brand-navy transition hover:border-brand-blue focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand-link sm:gap-2 sm:px-3.5 sm:text-sm">
          <span aria-hidden="true" className="truncate">{optionLabel(name, filters[name]) || label}</span>
          <HomeIcon name="chevron" size={16} />
          <select
            name={name} aria-label={label} value={filters[name]} onChange={(event) => onChange(name, event.target.value)}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          >
            <option value="">{label}</option>
            {values.map((value) => <option key={value} value={value}>{optionLabel(name, value)}</option>)}
          </select>
        </label>
      ))}
      {options.some(({ name }) => filters[name]) && (
        <button type="button" onClick={onClear} className="min-h-10 cursor-pointer rounded-full px-3 text-sm font-semibold text-brand-link underline underline-offset-4">{text.clearJobFilters}</button>
      )}
    </div>
  );
}

function JobSearch({ filters, options, text, onChange, onClear, onSubmit }) {
  return (
    <form role="search" onSubmit={onSubmit} className="mt-8 max-w-250 sm:mt-9">
      <div className="grid divide-y divide-brand-line rounded-[1.125rem] border border-brand-line bg-white p-2.5 shadow-[0_24px_64px_rgba(11,37,64,0.14)] md:grid-cols-[1.35fr_1fr_auto] md:divide-x md:divide-y-0">
        <SearchField name="keyword" icon="search" label={text.jobSearchLabel} placeholder={text.jobSearchPlaceholder} value={filters.keyword} onChange={onChange} />
        <SearchField name="location" icon="pin" label={text.jobLocationLabel} placeholder={text.jobLocationPlaceholder} value={filters.location} onChange={onChange} />
        <button type="submit" className="mt-2 flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-blue px-6 font-bold text-brand-navy transition hover:bg-brand-blue-hover md:mt-0 md:ml-2 md:min-h-15">
          {text.findJobs}<HomeIcon name="arrow" size={18} />
        </button>
      </div>
      <SearchFilters filters={filters} options={options} text={text} onChange={onChange} onClear={onClear} />
    </form>
  );
}

function JobStats({ stats, language, text }) {
  if (!stats) return null;
  const format = new Intl.NumberFormat(language);
  const items = [['openJobsCount', stats.jobs], ['companiesCount', stats.companies], ['locationsCount', stats.locations]];

  return (
    <dl className="mt-9 flex flex-wrap gap-y-4 sm:mt-11">
      {items.map(([key, count]) => (
        <div key={key} className="flex flex-col-reverse gap-1 border-r border-brand-line px-4 first:pl-0 last:border-r-0 sm:px-10">
          <dt className="text-xs text-brand-muted">{text[key]}</dt>
          <dd className="font-serif text-2xl leading-none font-semibold sm:text-3xl">{format.format(count)}</dd>
        </div>
      ))}
    </dl>
  );
}

function HomeHero({ filters, options, stats, language, text, onChange, onClear, onSubmit }) {
  return (
    <section className="job-home-hero relative isolate overflow-hidden border-b border-brand-line">
      <div className="job-home-orbs" aria-hidden="true" />
      <div className="job-home-shell relative z-1 pt-14 pb-14 sm:pt-20 sm:pb-20 lg:min-h-[650px] lg:pt-24">
        <h1 className="max-w-195 font-serif text-[clamp(2.6rem,5.25vw,4.75rem)] leading-[1.08] font-semibold tracking-[-0.035em]">
          {text.homeTitle}<br /><em className="text-brand-link">{text.homeTitleAccent}</em>
        </h1>
        <p className="mt-5 max-w-152 text-base leading-relaxed text-brand-muted sm:mt-6 sm:text-[1.05rem]">{text.homeIntro}</p>
        <JobSearch filters={filters} options={options} text={text} onChange={onChange} onClear={onClear} onSubmit={onSubmit} />
        <JobStats stats={stats} language={language} text={text} />
      </div>
    </section>
  );
}

function CvCallout({ viewerRole, text }) {
  if (viewerRole !== 'candidate' && viewerRole !== 'guest') return null;

  return (
    <section className="job-home-shell relative mb-16 flex min-h-72 items-center justify-between gap-6 overflow-hidden rounded-3xl bg-brand-navy px-6 py-10 text-white sm:mb-24 sm:min-h-[360px] sm:px-11 lg:px-[4.5rem]">
      <div className="relative z-1 max-w-120">
        <h2 className="font-serif text-3xl leading-tight font-semibold sm:text-5xl">{text.homeCvHeading}</h2>
        <p className="mt-4 max-w-104 text-sm leading-relaxed text-[#c0d2e0] sm:text-base">{text.homeCvIntro}</p>
        <a href={viewerRole === 'candidate' ? '#/cv' : '#/login'} className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-blue px-5 font-bold text-brand-navy transition hover:bg-brand-blue-hover">
          {viewerRole === 'candidate' ? text.uploadCv : text.loginToUploadCv}<HomeIcon name="arrow" size={18} />
        </a>
      </div>
      <div aria-hidden="true" className="job-home-papers hidden sm:block"><div /><div /><div><i /><i /><i /><i /></div></div>
    </section>
  );
}

function ResultsHeader({ ready, count, language, text }) {
  const format = new Intl.NumberFormat(language);
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-3 sm:mb-9">
      <h2 id="job-results-heading" className="font-serif text-[clamp(2rem,3.2vw,2.5rem)] leading-tight font-semibold tracking-tight">{text.latestJobs}</h2>
      {ready && <p role="status" className="text-sm text-brand-muted">{text.jobResultsCount.replace('{count}', format.format(count))}</p>}
    </div>
  );
}

export default function JobsHome({ query, search, setSearch, language, text, viewerRole, refreshSession }) {
  const results = useRef(null);
  const jobs = useMemo(() => (query.data ?? []).map(describeJob), [query.data]);
  const matching = filterJobs(jobs, search);
  const options = [
    ['sector', text.jobSector], ['payPeriod', text.jobPay], ['schedule', text.jobSchedule], ['experience', text.jobExperience],
  ].map(([name, label]) => ({ name, label, values: getJobOptions(jobs, name, language) }));
  const ready = query.status === 'ready';
  const stats = ready ? {
    jobs: jobs.length,
    companies: new Set(jobs.map(({ job }) => job.company)).size,
    locations: getJobOptions(jobs, 'location', language).length,
  } : null;

  function changeFilter(name, value) {
    setSearch((current) => ({ ...current, [name]: value, visible: initialJobSearch.visible }));
  }

  function jumpToResults(event) {
    event.preventDefault();
    results.current?.focus({ preventScroll: true });
    results.current?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }

  return (
    <>
      <HomeHero filters={search} options={options} stats={stats} language={language} text={text} onChange={changeFilter} onSubmit={jumpToResults} onClear={() => setSearch(initialJobSearch)} />
      <section ref={results} tabIndex={-1} aria-labelledby="job-results-heading" className="job-home-shell scroll-mt-24 py-14 sm:py-20 lg:py-24">
        <ResultsHeader ready={ready} count={matching.length} language={language} text={text} />
        <QueryResult query={query} text={text} errorMessage={text.jobsError} loadingMessage={text.jobsLoading}>
          {() => matching.length ? (
            <>
              <HomeJobResults jobs={matching.slice(0, search.visible)} language={language} text={text} viewerRole={viewerRole} refreshSession={refreshSession} />
              {search.visible < matching.length && (
                <div className="mt-10 text-center">
                  <button type="button" onClick={() => setSearch((current) => ({ ...current, visible: current.visible + initialJobSearch.visible }))} className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border border-[#a9c7dc] bg-white px-5 font-semibold text-brand-link transition hover:border-brand-blue hover:bg-brand-tint">
                    {text.moreJobs}<HomeIcon name="arrow" size={18} />
                  </button>
                </div>
              )}
            </>
          ) : <p role="status" className="rounded-2xl border border-brand-line bg-white p-6 text-brand-muted">{jobs.length ? text.jobsNoMatch : text.jobsEmpty}</p>}
        </QueryResult>
      </section>
      <CvCallout viewerRole={viewerRole} text={text} />
    </>
  );
}
