export default function RetryNotice({ message, onRetry, retryLabel }) {
  return (
    <div className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-rose-900">
      <p role="alert">{message}</p>
      <button
        className="mt-3 min-h-11 cursor-pointer rounded-lg bg-[#881337] px-4 py-2 text-sm font-semibold text-white hover:bg-[#9f1239]"
        onClick={onRetry}
        type="button"
      >
        {retryLabel}
      </button>
    </div>
  );
}
