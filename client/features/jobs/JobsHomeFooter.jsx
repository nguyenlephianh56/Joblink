function FooterLinks({ title, pages, text }) {
  if (!pages.length) return null;
  return (
    <div>
      <p className="mb-3 text-sm font-semibold text-white">{title}</p>
      <ul className="grid gap-2.5 text-sm">
        {pages.map((page) => (
          <li key={page}>
            <a href={`#/${page}`} onClick={page === 'jobs' ? () => window.scrollTo(0, 0) : undefined} className="hover:text-white hover:underline hover:underline-offset-4">
              {page === 'jobs' ? text.latestJobs : text[page]}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function JobsHomeFooter({ pages, text }) {
  return (
    <footer className="bg-[#071c30] text-[#bdcbd8]">
      <div className="job-home-shell grid gap-8 py-12 sm:grid-cols-2 sm:py-16 lg:grid-cols-[1.5fr_repeat(3,1fr)]">
        <a href="#/jobs" onClick={() => window.scrollTo(0, 0)} className="w-fit font-serif text-3xl font-bold tracking-tight text-white">
          JobLink<span className="text-brand-blue" aria-hidden="true">.</span>
        </a>
        <FooterLinks title={text.exploreJobs} pages={['jobs', 'favorites'].filter((page) => pages.includes(page))} text={text} />
        <FooterLinks title={text.accountLinks} pages={['login', 'cv', 'profile'].filter((page) => pages.includes(page))} text={text} />
        <FooterLinks title={pages.includes('post-job') ? text.recruiter : text.admin} pages={['post-job', 'my-jobs', 'admin/jobs', 'admin/users', 'admin/logs'].filter((page) => pages.includes(page))} text={text} />
      </div>
      <p className="job-home-shell border-t border-[#263b4e] py-5 text-xs">© {new Date().getFullYear()} JobLink</p>
    </footer>
  );
}
