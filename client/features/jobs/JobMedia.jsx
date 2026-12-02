export function companyInitials(company) {
  return company.trim().split(/\s+/).slice(0, 2).map((word) => word.charAt(0)).join('').toUpperCase();
}

export function JobCover({ file, eager = false, className = '' }) {
  if (typeof file !== 'string' || !/^[a-z0-9-]+\.jpg$/.test(file)) return null;

  return (
    <img
      src={`${import.meta.env.BASE_URL}job-covers/${file}`}
      alt=""
      width="900"
      height="506"
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      className={`aspect-video w-full rounded-xl bg-brand-tint object-cover ${className}`}
    />
  );
}

export function DemoJobLabel({ job, text }) {
  if (Number(job.is_demo) !== 1) return null;
  return <span className="w-fit rounded-full bg-brand-tint px-3 py-1 text-xs font-semibold text-brand-navy">{text.demoJob}</span>;
}
