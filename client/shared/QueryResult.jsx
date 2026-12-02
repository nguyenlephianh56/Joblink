import RetryNotice from './RetryNotice.jsx';

export default function QueryResult({ query, text, errorMessage, loadingMessage, onPermissionError, children }) {
  if (query.status === 'loading') return <p role="status" className="text-brand-muted">{loadingMessage ?? text.loadingData}</p>;
  if (query.status === 'error') {
    const permissionError = onPermissionError && [401, 403].includes(query.error.status);
    return (
      <RetryNotice
        message={permissionError ? text.accessDenied : errorMessage}
        retryLabel={text.retry}
        onRetry={permissionError ? onPermissionError : query.retry}
      />
    );
  }

  return children(query.data);
}
