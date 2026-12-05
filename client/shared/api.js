export class ApiError extends Error {
  constructor(status, message) {
    super(message || `HTTP ${status}`);
    this.status = status;
  }
}

export function apiUrl(action, query) {
  // Bản build nằm trong client/dist/, cách API PHP hai cấp thư mục.
  const url = new URL('../../server/api.php', window.location.href);
  for (const [name, value] of new URLSearchParams(query)) url.searchParams.set(name, value);
  url.searchParams.set('a', action);
  return url;
}

export async function requestApi(action, { query, ...options } = {}) {
  const response = await fetch(apiUrl(action, query), { credentials: 'same-origin', ...options });
  const data = await response.json().catch((error) => {
    if (response.ok || error.name === 'AbortError') throw error;
    return null;
  });
  if (!response.ok) {
    throw new ApiError(response.status, data?.error);
  }

  return data;
}

export function postJson(action, data, { signal } = {}) {
  return requestApi(action, {
    signal,
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

export function selectList(field) {
  return (response) => {
    if (!Array.isArray(response?.[field])) throw new Error('Dữ liệu danh sách không hợp lệ.');
    return response[field];
  };
}
