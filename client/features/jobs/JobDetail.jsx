import ServerTime from '../../shared/ServerTime.jsx';
import ApplyButton from '../applications/ApplyButton.jsx';
import { useChat } from '../chat/ChatProvider.jsx';
import { FavoriteJobButton } from '../favorites/FavoritesPage.jsx';
import HomeIcon from './HomeIcon.jsx';
import { companyInitials, DemoJobLabel, JobCover } from './JobMedia.jsx';
import JobReviews from './JobReviews.jsx';
import { describeJob, readJobSections } from './jobDiscovery.js';

const cardStyle = 'min-w-0 rounded-2xl border border-brand-line bg-brand-surface';

function JobBreadcrumb({ job, sector, text }) {
  return (
    <nav aria-label={text.jobBreadcrumb} className="w-full min-w-0 text-xs text-brand-muted">
      <ol className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <li><a href="#/jobs" className="inline-flex min-h-9 items-center rounded-sm font-semibold text-brand-link hover:underline hover:underline-offset-4">{text.jobs}</a></li>
        {sector && <li className="flex min-w-0 gap-2.5 wrap-anywhere"><span aria-hidden="true">/</span>{sector}</li>}
        {job && <li aria-current="page" className="flex min-w-0 gap-2.5 font-semibold wrap-anywhere text-brand-ink"><span aria-hidden="true">/</span>{job.title}</li>}
      </ol>
    </nav>
  );
}

function JobDetailHero({ job, schedule, text }) {
  const arrangements = [...new Set(schedule?.split(',').map((label) => label.trim()).filter(Boolean))];
  return (
    <header className="relative isolate flex min-h-[340px] flex-col justify-end overflow-hidden rounded-[1.25rem] bg-brand-navy text-white sm:min-h-90 lg:min-h-[410px]">
      <div className="absolute inset-0 -z-2 [&>img]:size-full [&>img]:rounded-none">
        <JobCover file={job.cover_image} fallback="joblink-workplace.jpg" eager />
      </div>
      <div className="absolute inset-0 -z-1 bg-linear-to-b from-[#061a2b]/0 via-[#061a2b]/33 via-45% to-[#061a2b]/92" aria-hidden="true" />
      <div className="relative grid gap-2 px-5 pb-6 sm:px-8 sm:pb-8 lg:px-11 lg:pb-9">
        <p className="text-xs font-semibold tracking-widest wrap-anywhere text-white/90 uppercase">{job.company}</p>
        <h1 className="font-serif text-[clamp(2rem,4vw,2.75rem)] leading-[1.13] font-semibold wrap-anywhere">{job.title}</h1>
        {(arrangements.length > 0 || Number(job.is_demo) === 1) && (
          <div className="mt-1 flex min-w-0 flex-wrap gap-2">
            {arrangements.map((label) => <span key={label} className="rounded-full bg-brand-tint px-3 py-1 text-xs font-semibold wrap-anywhere text-brand-link">{label}</span>)}
            <DemoJobLabel job={job} text={text} gold />
          </div>
        )}
      </div>
    </header>
  );
}

function JobContent({ sections, text }) {
  const content = [
    ['description', text.jobDetails, sections.description || text.contactMissing],
    ['requirements', text.jobRequirements, sections.requirements],
    ['benefits', text.jobBenefits, sections.benefits],
  ];
  return (
    <div className="grid min-w-0 content-start gap-4 sm:gap-5">
      {content.filter(([, , value]) => value).map(([key, heading, value]) => (
        <section key={key} className={`${cardStyle} p-5 sm:p-8`}>
          <h2 className="mb-4 font-serif text-[1.65rem] leading-tight font-semibold tracking-tight">{heading}</h2>
          <p className="text-sm leading-[1.85] wrap-anywhere whitespace-pre-wrap text-brand-muted">{value}</p>
        </section>
      ))}
    </div>
  );
}

function JobFacts({ entry, text, language }) {
  const { job, location, schedule, experience, vacancies, deadline } = entry;
  const facts = [
    ['pin', text.jobLocationLabel, location],
    ['briefcase', text.jobSchedule, schedule],
    ['briefcase', text.jobExperience, experience],
    ['people', text.jobVacancies, vacancies],
    ['clock', text.jobDeadline, deadline],
    ['clock', text.jobPostedDate, job.created && <ServerTime value={job.created} language={language} />],
  ].filter(([, , value]) => value);

  return (
    <dl className="grid gap-3.5">
      {facts.map(([icon, label, value]) => (
        <div className="flex min-w-0 items-start gap-2.5" key={label}>
          <span className="mt-0.5 text-brand-link"><HomeIcon name={icon} size={18} /></span>
          <div className="min-w-0">
            <dt className="text-xs text-brand-muted">{label}</dt>
            <dd className="text-sm font-medium wrap-anywhere">{value}</dd>
          </div>
        </div>
      ))}
    </dl>
  );
}

function JobDocuments({ value, text }) {
  if (!value) return null;
  return (
    <div className="mt-5 border-t border-brand-line pt-5">
      <h2 className="text-sm font-semibold">{text.jobRequiredDocuments}</h2>
      <ul className="mt-2.5 flex flex-wrap gap-1.5">
        {value.split('\n').map((line) => line.replace(/^\s*[-•*]\s+/, '').trim()).filter(Boolean).map((line, index) => (
          <li key={index} className="rounded-full bg-brand-tint px-3 py-1 text-xs font-semibold wrap-anywhere text-brand-link">{line}</li>
        ))}
      </ul>
    </div>
  );
}

function JobActions({ job, candidateId, viewerRole, text, refreshSession }) {
  const chat = useChat();
  const { id: jobId, recruiter_id: recruiterId } = job;
  const canApply = candidateId !== null;
  if (!canApply && viewerRole !== 'guest') return null;
  const loginStyle = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2 text-center font-semibold';
  const chatStyle = `${loginStyle} border border-brand-line bg-brand-surface text-sm text-brand-link hover:border-brand-blue hover:bg-brand-tint`;

  return (
    <div className="mt-5 grid gap-2.5 border-t border-brand-line pt-5 [&_button]:inline-flex [&_button]:w-full [&_button]:items-center [&_button]:justify-center [&_button]:gap-2">
      {canApply ? (
        <ApplyButton job={job} candidateId={candidateId} refreshSession={refreshSession} text={text}>{text.applyNow}<HomeIcon name="arrow" size={18} /></ApplyButton>
      ) : (
        <a href="#/login" className={`${loginStyle} bg-brand-blue text-brand-navy hover:bg-brand-blue-hover`}>{text.loginToApply}<HomeIcon name="arrow" size={18} /></a>
      )}
      {recruiterId && (chat ? (
        <button type="button" onClick={() => chat.openWidget(Number(recruiterId))} className={`${chatStyle} cursor-pointer`}>
          <HomeIcon name="chat" size={18} />{text.chatWithRecruiter}
        </button>
      ) : (
        <a href="#/login" className={chatStyle}><HomeIcon name="chat" size={18} />{text.chatWithRecruiter}</a>
      ))}
      {canApply ? (
        <FavoriteJobButton jobId={jobId} refreshSession={refreshSession} text={text} icon={<HomeIcon name="heart" size={18} />} />
      ) : (
        <a href="#/login" className={`${loginStyle} text-brand-link hover:bg-brand-tint`}><HomeIcon name="heart" size={18} />{text.loginToSave}</a>
      )}
    </div>
  );
}

function JobSidebar({ entry, sections, language, text, candidateId, viewerRole, refreshSession }) {
  const { job, salary } = entry;
  return (
    <aside aria-label={text.jobSummary} className="grid min-w-0 content-start gap-4 lg:sticky lg:top-24 lg:self-start">
      <div className={`${cardStyle} p-5 sm:p-7 lg:p-8`}>
        <dl className="mb-5">
          <dt className="text-xs font-medium text-brand-muted">{text.jobPay}</dt>
          <dd className="mt-1 font-serif text-[clamp(1.55rem,3vw,1.85rem)] leading-tight font-semibold wrap-anywhere text-brand-link">{salary || text.jobSalaryUnknown}</dd>
        </dl>
        <JobFacts entry={entry} text={text} language={language} />
        <JobDocuments value={sections.documents} text={text} />
        <JobActions key={`${candidateId}:${job.id}`} job={job} candidateId={candidateId} viewerRole={viewerRole} text={text} refreshSession={refreshSession} />
      </div>
      <div className={`${cardStyle} flex items-start gap-3 p-5`}>
        <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-tint text-sm font-bold text-brand-link">{companyInitials(job.company)}</span>
        <div className="min-w-0">
          <h2 className="font-semibold wrap-anywhere">{job.company}</h2>
          <p className="mt-1 text-xs text-brand-muted">{text.recruiter}</p>
        </div>
      </div>
    </aside>
  );
}

export default function JobDetail({ job, text, viewerId, ...props }) {
  const entry = job && describeJob(job);
  if (!entry) {
    return (
      <div className="grid gap-4">
        <JobBreadcrumb text={text} />
        <h1 className={`${cardStyle} p-6 font-serif text-3xl font-semibold`}>{text.jobUnavailable}</h1>
      </div>
    );
  }
  const sections = readJobSections(job.description);
  return (
    <article className="mx-auto grid w-full max-w-[1240px] min-w-0 gap-3 sm:gap-4">
      <JobBreadcrumb job={job} sector={entry.sector} text={text} />
      <JobDetailHero job={job} schedule={entry.schedule} text={text} />
      <div className="mt-2 grid min-w-0 items-start gap-4 sm:mt-3 sm:gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(290px,370px)]">
        <JobContent sections={sections} text={text} />
        <JobSidebar entry={entry} sections={sections} text={text} {...props} />
      </div>
      <JobReviews key={`${job.id}:${viewerId ?? 'guest'}`} job={job} text={text} viewerId={viewerId}
        viewerRole={props.viewerRole} refreshSession={props.refreshSession} />
    </article>
  );
}
