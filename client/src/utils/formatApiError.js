/**
 * Maps axios errors to a short user-facing string.
 * Network / connection failures get a hint to start the API.
 */
export function formatApiError(err) {
  const noResponse = !err.response;
  const isNetwork =
    err.code === 'ERR_NETWORK' ||
    err.message === 'Network Error' ||
    (noResponse && err.request);

  if (isNetwork) {
    return (
      'Cannot reach the API. Start the backend (from the project root: npm run dev, or npm run server ' +
      'in a separate terminal). It must listen on the same port Vite proxies to (default 5000). ' +
      'If your server uses another port, add a file client/.env with VITE_API_PORT=YOUR_PORT.'
    );
  }

  const status = err.response?.status;
  const d = err.response?.data;
  const base =
    d?.message ||
    (status === 500 ? 'Server error (500)' : null) ||
    err.message ||
    'Request failed';
  const reason = d?.reason ? ` — ${d.reason}` : '';
  const details =
    Array.isArray(d?.details) && d.details.length ? ` (${d.details.join('; ')})` : '';
  return `${base}${reason}${details}`.trim();
}
