import HomeIcon from './HomeIcon.jsx';
import { companyInitials } from './JobMedia.jsx';

const sectorIcons = {
  'Phát triển phần mềm': 'code',
  'Kiểm thử phần mềm': 'code',
  'Dữ liệu': 'chart',
  'Thiết kế sản phẩm': 'design',
  'Thiết kế đồ họa': 'design',
  'Kế toán': 'chart',
  'Tài chính': 'chart',
  'Marketing': 'megaphone',
  'Nhân sự': 'people',
};

export function CompanyStrip({ companies, text }) {
  return (
    <section aria-label={text.homeHiringCompanies} className="mt-6 border-y border-brand-line bg-brand-surface">
      <div className="job-home-shell flex flex-col gap-4 py-5 xl:flex-row xl:items-center xl:gap-8">
        <h2 className="shrink-0 text-xs font-bold tracking-wider text-brand-muted uppercase">{text.homeHiringCompanies}</h2>
        <ul className="grid flex-1 grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3 lg:grid-cols-6">
          {companies.map((company) => (
            <li key={company} className="flex min-w-0 items-center gap-2 font-serif text-sm leading-snug font-semibold wrap-anywhere text-brand-muted">
              <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full border border-brand-line bg-brand-background text-[0.65rem]">{companyInitials(company)}</span>
              {company}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function JobCategories({ categories, active, language, text, onSelect }) {
  const format = new Intl.NumberFormat(language);

  return (
    <section aria-labelledby="job-categories-heading" className="job-home-shell pt-12 sm:pt-16 lg:pt-20">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-2 sm:mb-8">
        <h2 id="job-categories-heading" className="font-serif text-[clamp(2rem,3.2vw,2.7rem)] leading-tight font-semibold tracking-tight">{text.homeCategories}</h2>
        <p className="max-w-100 text-sm leading-relaxed text-brand-muted">{text.homeCategoriesIntro}</p>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {categories.map(([sector, count]) => (
          <li key={sector} className="min-w-0">
            <button type="button" aria-pressed={active === sector} onClick={() => onSelect(sector)} className="group flex h-full min-h-24 w-full cursor-pointer items-center gap-3 rounded-2xl border border-brand-line bg-brand-surface p-4 text-start shadow-sm transition hover:border-brand-blue hover:bg-brand-tint aria-pressed:border-brand-link aria-pressed:bg-brand-tint">
              <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-tint text-brand-link group-hover:bg-brand-surface group-aria-pressed:bg-brand-surface">
                <HomeIcon name={Object.hasOwn(sectorIcons, sector) ? sectorIcons[sector] : 'briefcase'} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="font-serif text-base leading-snug font-semibold wrap-anywhere">{sector}</span>
                <span className="text-xs text-brand-muted">{text.jobResultsCount.replace('{count}', format.format(count))}</span>
              </span>
              <span className="text-brand-link"><HomeIcon name="arrow" size={16} /></span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function JobSearchSteps({ viewerRole, text }) {
  if (viewerRole !== 'candidate' && viewerRole !== 'guest') return null;
  const steps = [
    [text.uploadCv, text.homeCvIntro],
    [text.homeFindStep, text.homeFindStepIntro],
    [text.saveJob, text.homeSaveStepIntro],
    [text.applyForJob, text.homeApplyStepIntro],
  ];

  return (
    <section aria-labelledby="job-steps-heading" className="job-home-wide job-home-steps relative mb-12 overflow-hidden rounded-[1.75rem] bg-brand-navy px-6 py-10 text-white sm:mb-16 sm:px-10 sm:py-14 lg:px-14">
      <h2 id="job-steps-heading" className="mb-8 text-center font-serif text-3xl leading-tight font-semibold sm:mb-10 sm:text-4xl">{text.homeSteps}</h2>
      <ol className="grid gap-x-7 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map(([title, intro], index) => (
          <li key={title} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 lg:grid-cols-1 lg:justify-items-center lg:text-center">
            <span aria-hidden="true" className="job-home-step-number relative grid size-10 place-items-center rounded-full bg-brand-blue text-sm font-bold text-brand-navy">{index + 1}</span>
            <div>
              <h3 className="font-serif text-lg font-semibold">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#c4d5e5]">{intro}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-8 flex justify-center">
        <a href={viewerRole === 'candidate' ? '#/cv' : '#/login'} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-blue px-5 text-sm font-bold text-brand-navy transition hover:bg-brand-blue-hover focus-visible:outline-brand-blue">
          {viewerRole === 'candidate' ? text.uploadCv : text.loginToUploadCv}<HomeIcon name="arrow" size={18} />
        </a>
      </div>
    </section>
  );
}

export function RecruiterCallout({ viewerRole, text }) {
  if (viewerRole !== 'recruiter' && viewerRole !== 'guest') return null;
  const recruiter = viewerRole === 'recruiter';

  return (
    <section aria-labelledby="recruiter-heading" className="job-home-shell job-home-recruiter relative mb-12 overflow-hidden rounded-[1.75rem] border border-brand-surface bg-brand-blue px-6 py-9 sm:mb-20 sm:px-10 sm:py-12 lg:px-14">
      <div className="relative z-1 max-w-132">
        <h2 id="recruiter-heading" className="font-serif text-3xl leading-tight font-semibold sm:text-4xl">{text.homeRecruiter}</h2>
        <p className="mt-3 text-sm leading-relaxed text-brand-ink sm:text-base">{text.homeRecruiterIntro}</p>
        <a href={recruiter ? '#/post-job' : '#/login'} className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-navy px-5 text-sm font-bold text-white transition hover:bg-brand-link hover:text-brand-link-contrast focus-visible:outline-brand-link">
          {recruiter ? text['post-job'] : text.login}<HomeIcon name="arrow" size={18} />
        </a>
      </div>
      <div className="job-home-recruiter-mark absolute hidden place-items-center rounded-full bg-brand-surface text-brand-link shadow-lg lg:grid" aria-hidden="true"><HomeIcon name="briefcase" size={36} /></div>
    </section>
  );
}
