export default function ServerTime({ value, language, showTime = false }) {
  if (!value) return null;

  // Giữ nguyên giờ máy chủ vì DATETIME không chứa múi giờ.
  const dateTime = value.replace(' ', 'T');
  const date = new Date(`${dateTime}Z`);
  if (Number.isNaN(date.valueOf())) return value;
  const format = new Intl.DateTimeFormat(language, {
    dateStyle: 'medium', timeStyle: showTime ? 'short' : undefined, timeZone: 'UTC',
  });

  return <time dateTime={dateTime}>{format.format(date)}</time>;
}
