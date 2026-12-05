import { describeJob, searchText } from '../jobs/jobDiscovery.js';

const day = 86_400_000;
const vietnamDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit',
});

function dateNumber(year, month, date) {
  const utc = new Date(Date.UTC(year, month - 1, date));
  if (utc.getUTCFullYear() !== year || utc.getUTCMonth() + 1 !== month || utc.getUTCDate() !== date) return null;
  return utc.valueOf() / day;
}

function parseDeadline(value = '') {
  const iso = /^(\d{4})-(\d{2})-(\d{2})\b/.exec(value);
  if (iso) return dateNumber(...iso.slice(1).map(Number));
  const local = /^(\d{1,2})([/-])(\d{1,2})\2(\d{4})\b/.exec(value);
  if (!local) return null;
  return dateNumber(Number(local[4]), Number(local[3]), Number(local[1]));
}

export function favoriteEntries(jobs, now = new Date()) {
  const todayParts = Object.fromEntries(vietnamDate.formatToParts(now).map(({ type, value }) => [type, Number(value)]));
  const today = dateNumber(todayParts.year, todayParts.month, todayParts.day);
  return jobs.map((job) => {
    const entry = describeJob(job);
    const deadline = parseDeadline(entry.deadline);
    const days = deadline === null ? null : deadline - today;
    return { ...entry, days, expired: days !== null && days < 0, soon: days !== null && days >= 0 && days <= 7 };
  });
}

export function visibleFavorites(entries, { keyword, sector, deadline, sort }) {
  const search = searchText(keyword);
  const selected = entries.filter((entry) => entry.keywords.includes(search) && (!sector || entry.sector === sector) && (
    !deadline || (deadline === 'soon' && entry.soon) || (deadline === 'open' && !entry.expired) || (deadline === 'expired' && entry.expired)
  ));
  if (sort === 'oldest') return selected.reverse();
  if (sort === 'deadline') return selected.sort((first, second) => {
    const activeDate = (entry) => entry.days !== null && !entry.expired ? entry.days : Infinity;
    const firstDate = activeDate(first);
    const secondDate = activeDate(second);
    return firstDate === secondDate ? 0 : firstDate - secondDate;
  });
  return selected;
}
