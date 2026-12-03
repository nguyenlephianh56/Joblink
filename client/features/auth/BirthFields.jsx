import { Field, fieldStyle } from '../../shared/FormControls.jsx';

function accountToday() {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit',
  });
  const parts = Object.fromEntries(formatter.formatToParts(new Date()).map(({ type, value }) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export default function BirthFields({ birthDate, onChange, required, text, language }) {
  const today = accountToday();
  const valid = /^[1-9]\d{3}-\d{2}-\d{2}$/.test(birthDate) && birthDate <= today;
  const age = valid
    ? Number(today.slice(0, 4)) - Number(birthDate.slice(0, 4)) - Number(today.slice(5) < birthDate.slice(5))
    : null;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_minmax(4.25rem,auto)] gap-3">
      <Field name="birth_date" label={text.birthDate} type="date" autoComplete="bday" min="1000-01-01" max={today}
        value={birthDate} onChange={(event) => onChange(event.target.value)} className={`${fieldStyle} min-w-0`} required={required} />
      <label className="grid gap-1.5 text-sm font-medium">
        <span>{text.age}</span>
        <output className="flex min-h-11 items-center rounded-xl border border-brand-line bg-brand-background px-3 text-brand-muted tabular-nums">
          {age === null ? '—' : new Intl.NumberFormat(language).format(age)}
        </output>
      </label>
    </div>
  );
}
