export const fieldStyle = 'min-h-11 w-full rounded-xl border border-brand-line bg-white px-3 text-brand-navy';

export function Field({ label, ...props }) {
  return (
    <label className="grid gap-1.5 text-sm font-medium">
      <span>{label}</span>
      <input className={fieldStyle} {...props} />
    </label>
  );
}

export function AuthButton({ secondary, type = 'button', children, ...props }) {
  const variant = secondary
    ? 'border border-brand-line bg-white text-brand-link hover:bg-brand-tint'
    : 'bg-brand-blue text-brand-navy hover:bg-brand-blue-hover';

  return (
    <button type={type} className={`min-h-11 cursor-pointer rounded-xl px-4 py-2 font-semibold disabled:cursor-not-allowed disabled:opacity-55 ${variant}`} {...props}>
      {children}
    </button>
  );
}

export function AuthNotice({ error, pending, text }) {
  return (
    <>
      {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{text[error]}</p>}
      {pending && <p role="status" className="text-sm text-brand-muted">{text.accountWorking}</p>}
    </>
  );
}
