import { useMemo, useRef } from 'react';
import QueryResult from '../../shared/QueryResult.jsx';
import HomeIcon from './HomeIcon.jsx';
import HomeJobResults from './HomeJobGrid.jsx';
import { CompanyStrip, JobCategories, JobSearchSteps, RecruiterCallout } from './HomeSections.jsx';
import { describeJob, filterJobs, getJobOptions, initialJobSearch } from './jobDiscovery.js';
import './jobs-home.css';

function SearchField({ name, icon, label, placeholder, value, onChange }) {
  return (
    <label className="flex min-w-0 items-center gap-3 px-3 py-2 text-brand-link sm:px-4 lg:px-2.5 xl:px-4">
      <HomeIcon name={icon} size={21} />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-[0.65rem] font-bold tracking-[0.1em] text-brand-muted uppercase">{label}</span>
        <input
          type="search" name={name} value={value} placeholder={placeholder} onChange={(event) => onChange(name, event.target.value)}
          className="w-full min-w-0 rounded-sm py-1 text-sm text-brand-ink placeholder:text-brand-muted"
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
        <label key={name} className="relative inline-flex min-h-10 min-w-0 max-w-full items-center gap-1.5 rounded-full border border-brand-line bg-brand-surface/85 px-2.5 text-xs text-brand-ink transition hover:border-brand-blue focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand-link sm:gap-2 sm:px-3.5 sm:text-sm">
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

function JobSearch({ filters, options, text, onChange, onClear, onFind }) {
  function submitSearch(event) {
    event.preventDefault();
    onFind();
  }

  return (
    <form role="search" onSubmit={submitSearch} className="job-home-search min-w-0">
      <div className="job-home-search-panel grid divide-y divide-brand-line rounded-[1.25rem] border border-brand-surface bg-brand-surface p-2 ring-1 ring-brand-line shadow-[0_20px_45px_rgba(11,37,64,0.12)]">
        <SearchField name="keyword" icon="search" label={text.jobSearchLabel} placeholder={text.jobSearchPlaceholder} value={filters.keyword} onChange={onChange} />
        <SearchField name="location" icon="pin" label={text.jobLocationLabel} placeholder={text.jobLocationPlaceholder} value={filters.location} onChange={onChange} />
        <button type="submit" className="job-home-search-button flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-blue px-4 text-sm font-bold text-brand-navy transition hover:bg-brand-blue-hover">
          {text.findJobs}<HomeIcon name="arrow" size={18} />
        </button>
      </div>
      <SearchFilters filters={filters} options={options} text={text} onChange={onChange} onClear={onClear} />
    </form>
  );
}

function HeroMetric({ variant, icon, count, label }) {
  return (
    <div className={`job-home-metric job-home-metric-${variant} flex items-center gap-2.5 rounded-2xl border border-brand-surface bg-brand-surface/90 p-2.5 shadow-[0_12px_30px_rgba(11,37,64,0.13)] backdrop-blur-md sm:px-3.5`}>
      <span className="job-home-metric-icon grid size-9 shrink-0 place-items-center rounded-full sm:size-10"><HomeIcon name={icon} size={18} /></span>
      <div className="min-w-0">
        <p className="font-serif text-xl leading-none font-semibold sm:text-2xl">{count}</p>
        <p className="mt-1 text-xs leading-snug wrap-anywhere text-brand-muted">{label}</p>
      </div>
    </div>
  );
}

function HeroVisual({ stats, format, text }) {
  return (
    <div className="job-home-visual min-w-0">
      <div className="job-home-art relative">
        <div className="job-home-frame">
          <div className="job-home-photo relative overflow-hidden bg-brand-tint">
            <img src={`${import.meta.env.BASE_URL}joblink-portrait.jpg`} alt="" width="800" height="1200" fetchPriority="high" className="absolute inset-0 size-full object-cover" />
          </div>
        </div>
        <FrontendPreview text={text} />
      </div>
      <span className="job-home-sparkle" aria-hidden="true" />
      <svg aria-hidden="true" className="job-home-curve" viewBox="0 0 145 85" fill="none">
        <path d="M3 82C35 33 77 75 142 4" stroke="currentColor" strokeWidth="2" strokeDasharray="2 8" strokeLinecap="round" />
      </svg>
      {stats && (
        <>
          <HeroMetric variant="open" icon="trend" count={format.format(stats.jobs)} label={text.openJobsCount} />
          {stats.locations > 0 && <HeroMetric variant="locations" icon="pin" count={format.format(stats.locations)} label={text.locationsCount} />}
        </>
      )}
    </div>
  );
}

function FrontendPreview({ text }) {
  return (
    <div aria-hidden="true" className="job-home-preview pointer-events-none z-2 grid min-h-32 grid-cols-[auto_minmax(0,1fr)] items-start gap-2.5 rounded-[1.15rem] border border-brand-surface/80 bg-brand-surface/90 p-3.5 shadow-[0_18px_45px_rgba(11,37,64,0.14)] backdrop-blur-md sm:min-h-36 sm:p-4 xl:p-5">
      <span className="grid size-10 place-items-center rounded-xl bg-brand-navy font-serif text-sm font-semibold text-white xl:size-11">JL</span>
      <div className="grid min-w-0 gap-1">
        <p className="flex min-h-5 items-center justify-between gap-2 text-[0.62rem] font-semibold tracking-widest text-brand-link">
          NOVATECH <HomeIcon name="heart" size={21} />
        </p>
        <p className="font-serif text-lg leading-snug font-semibold wrap-anywhere">{text.homePreviewTitle}</p>
        <p className="text-sm leading-snug font-bold text-brand-link">{text.homePreviewSalary}</p>
        <p className="mt-1 w-fit rounded-full bg-brand-tint px-2.5 py-1.5 text-xs font-semibold text-brand-link">{text.homePreviewSchedule}</p>
      </div>
    </div>
  );
}

function HomeHero({ filters, options, stats, language, text, onChange, onClear, onFind }) {
  const format = new Intl.NumberFormat(language);
  return (
    <section className="job-home-wide job-home-hero relative isolate border border-brand-surface">
      <div className="job-home-hero-layout">
        <div className="grid min-w-0 gap-5">
          <div>
            <p className="mb-3 flex items-center gap-2.5 text-xs font-bold tracking-widest text-brand-link uppercase"><span className="h-px w-6 shrink-0 bg-[#c9a55c]" aria-hidden="true" />{text.homeEyebrow}</p>
            <h1 className="font-serif text-[clamp(2.25rem,5vw,4.5rem)] leading-[1.08] font-semibold tracking-[-0.04em]">
              {text.homeTitle}<br /><em className="text-brand-link">{text.homeTitleAccent}</em>
            </h1>
            <p className="mt-4 max-w-126 text-sm leading-relaxed text-brand-muted sm:text-base">{text.homeIntro}</p>
          </div>
          <JobSearch filters={filters} options={options} text={text} onChange={onChange} onClear={onClear} onFind={onFind} />
          {stats && stats.companies > 0 && (
            <p className="flex items-center gap-2.5 text-sm text-brand-muted">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-tint text-brand-link"><HomeIcon name="briefcase" size={16} /></span>
              <span><strong className="text-brand-ink">{format.format(stats.companies)}</strong> {text.companiesCount}</span>
            </p>
          )}
        </div>
        <HeroVisual stats={stats} format={format} text={text} />
      </div>
    </section>
  );
}

function ResultsHeader({ ready, count, language, text }) {
  const format = new Intl.NumberFormat(language);
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-3 border-b border-brand-line pb-5 sm:mb-8">
      <h2 id="job-results-heading" className="font-serif text-[clamp(2rem,3.2vw,2.7rem)] leading-tight font-semibold tracking-tight">{text.latestJobs}</h2>
      {ready && <p role="status" className="rounded-full border border-brand-line bg-brand-surface px-3.5 py-1.5 text-xs font-semibold text-brand-link">{text.jobResultsCount.replace('{count}', format.format(count))}</p>}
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
  const companies = [...new Set(jobs.map(({ job }) => job.company))];
  const sectors = new Map();
  for (const { sector } of jobs) {
    if (sector) sectors.set(sector, (sectors.get(sector) ?? 0) + 1);
  }
  const categories = [...sectors].sort((first, second) => second[1] - first[1]).slice(0, 8);
  const stats = ready ? {
    jobs: jobs.length,
    companies: companies.length,
    locations: getJobOptions(jobs, 'location', language).length,
  } : null;

  function changeFilter(name, value) {
    setSearch((current) => ({ ...current, [name]: value, visible: initialJobSearch.visible }));
  }

  function jumpToResults() {
    results.current?.focus({ preventScroll: true });
    results.current?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }

  function selectCategory(sector) {
    changeFilter('sector', search.sector === sector ? '' : sector);
    requestAnimationFrame(jumpToResults);
  }

  return (
    <>
      <HomeHero filters={search} options={options} stats={stats} language={language} text={text} onChange={changeFilter} onFind={jumpToResults} onClear={() => setSearch(initialJobSearch)} />
      {ready && companies.length > 0 && <CompanyStrip companies={companies.slice(0, 6)} text={text} />}
      {ready && categories.length > 0 && <JobCategories categories={categories} active={search.sector} language={language} text={text} onSelect={selectCategory} />}
      <section ref={results} tabIndex={-1} aria-labelledby="job-results-heading" className="job-home-shell scroll-mt-24 py-12 sm:py-16 lg:py-18">
        <ResultsHeader ready={ready} count={matching.length} language={language} text={text} />
        <QueryResult query={query} text={text} errorMessage={text.jobsError} loadingMessage={text.jobsLoading}>
          {() => matching.length ? (
            <>
              <HomeJobResults jobs={matching.slice(0, search.visible)} language={language} text={text} viewerRole={viewerRole} refreshSession={refreshSession} />
              {search.visible < matching.length && (
                <div className="mt-10 text-center">
                  <button type="button" onClick={() => setSearch((current) => ({ ...current, visible: current.visible + initialJobSearch.visible }))} className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border border-[#a9c7dc] bg-brand-surface px-5 font-semibold text-brand-link transition hover:border-brand-blue hover:bg-brand-tint">
                    {text.moreJobs}<HomeIcon name="arrow" size={18} />
                  </button>
                </div>
              )}
            </>
          ) : <p role="status" className="rounded-2xl border border-brand-line bg-brand-surface p-6 text-brand-muted">{jobs.length ? text.jobsNoMatch : text.jobsEmpty}</p>}
        </QueryResult>
      </section>
      <JobSearchSteps viewerRole={viewerRole} text={text} />
      <RecruiterCallout viewerRole={viewerRole} text={text} />
    </>
  );
}
