export function AuthNotice({ error, pending, text }) {
  return (
    <>
      {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{text[error]}</p>}
      {pending && <p role="status" className="text-sm text-brand-muted">{text.accountWorking}</p>}
    </>
  );
}
