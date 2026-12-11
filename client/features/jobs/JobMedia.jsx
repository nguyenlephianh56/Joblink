export function companyInitials(company) {
  return company.trim().split(/\s+/).slice(0, 2).map((word) => word.charAt(0)).join('').toUpperCase();
}

export function JobCover({ file, eager = false, className = '', fallback }) {
  const source = typeof file === 'string' && /^[a-z0-9-]+\.jpg$/.test(file) ? `job-covers/${file}` : fallback;
  if (!source) return null;

  return (
    <img
      src={`${import.meta.env.BASE_URL}${source}`}
      alt=""
      width="900"
      height="506"
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      className={`aspect-video w-full rounded-xl bg-brand-tint object-cover ${className}`}
    />
  );
}

export function DemoJobLabel({ job, text, gold }) {
  if (Number(job.is_demo) !== 1) return null;
  const color = gold ? 'bg-brand-gold-tint text-brand-gold-ink' : 'bg-brand-tint text-brand-ink';
  return <span className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${color}`}>{text.demoJob}</span>;
}
