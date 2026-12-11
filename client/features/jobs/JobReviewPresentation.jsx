import { Button } from '../../shared/FormControls.jsx';
import HomeIcon from './HomeIcon.jsx';

export const ratingOptions = [1, 2, 3, 4, 5];

const roles = {
  admin: ['shield', 'border-brand-gold-line bg-brand-gold-tint text-brand-gold-ink'],
  candidate: ['people', 'border-brand-line bg-brand-tint text-brand-link'],
  recruiter: ['briefcase', 'border-current/20 bg-emerald-50 text-emerald-800'],
};

export function ReviewRole({ role, text }) {
  const [icon, colors] = roles[role];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs leading-none font-semibold ${colors}`}>
      <HomeIcon name={icon} size={13} />{text[role]}
    </span>
  );
}

export function ReviewStars({ rating }) {
  return (
    <span role="img" aria-label={`${rating} trên 5 sao`} className="inline-flex gap-0.5">
      {ratingOptions.map((value) => (
        <span key={value} className={value <= rating ? 'text-brand-gold-ink' : 'text-brand-muted/65'}>
          <HomeIcon name="star" size={16} filled={value <= rating} />
        </span>
      ))}
    </span>
  );
}

export function ReviewPagination({ page, pages, onPage }) {
  if (pages < 2) return null;
  return (
    <nav aria-label="Phân trang bình luận" className="flex flex-wrap items-center justify-between gap-2 text-sm">
      <Button secondary disabled={page <= 1} onClick={() => onPage(page - 1)}>Trang trước</Button>
      <span className="text-brand-muted">Trang {page}/{pages}</span>
      <Button secondary disabled={page >= pages} onClick={() => onPage(page + 1)}>Trang sau</Button>
    </nav>
  );
}
