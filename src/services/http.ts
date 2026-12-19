export function normalizeApiUrl(value: string, production: boolean, browserOrigin = typeof window === 'undefined' ? undefined : window.location.origin): string {
  if (value.startsWith('//')) throw new Error('Invalid API URL configuration');
  const url = new URL(value, browserOrigin);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) throw new Error('Invalid API URL configuration');
  if (production && url.protocol !== 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) throw new Error('The deployed API URL must use HTTPS');
  const path = url.pathname.replace(/\/+$/, '').replace(/\/api$/, '/api/v1');
  return url.origin + path;
}

export function resolveApiUrl(configured: string | undefined, production: boolean, browserOrigin = typeof window === 'undefined' ? undefined : window.location.origin): string {
  // The Vercel proxy keeps the browser's strict session cookie first-party.
  const value = production && browserOrigin === 'https://processhubwebapp.vercel.app' ? '/api/v1' : configured || 'http://localhost:5001/api/v1';
  return normalizeApiUrl(value, production, browserOrigin);
}

export const API = resolveApiUrl(import.meta.env.VITE_API_URL, import.meta.env.PROD);

export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly requestId?: string, readonly requestPath?: string, readonly retryAfterSeconds?: number) {
    super(requestId ? `${message} (Request ID: ${requestId})` : message);
    this.name = 'ApiError';
  }
}

type ErrorBody = { error?: unknown; requestId?: unknown };

export async function request(path: string, token: string, options: RequestInit = {}): Promise<Response> {
  if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\')) throw new Error('Invalid API request path');
  const url = new URL(API + path);
  const base = new URL(API);
  const basePath = base.pathname.replace(/\/+$/, '');
  if (url.origin !== base.origin || !url.pathname.startsWith(`${basePath}/`) || url.hash) throw new Error('Invalid API request path');
  const headers = new Headers(options.headers);
  if (token && token !== 'cookie-session') headers.set('Authorization', `Bearer ${token}`);
  headers.set('X-Process-Hub-Request', '1');
  let response: Response;
  try {
    response = await fetch(url.href, { ...options, headers, cache: 'no-store', credentials: 'include', redirect: 'error', referrerPolicy: 'no-referrer' });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new Error('Unable to reach the server. Check your connection and try again.');
  }
  if (!response.ok) {
    const data: ErrorBody | null = await response.json().catch(() => null);
    const fallback: Record<number, string> = { 401: 'Session expired. Please sign in again.', 403: 'You do not have access to this action.', 404: 'The requested item is no longer available.', 409: 'The request conflicts with the current data.', 413: 'The uploaded file is too large.', 422: 'Check the information and try again.', 429: 'Too many requests. Please wait and try again.', 503: 'The service is temporarily unavailable. Please try again.' };
    const rawRetry = response.headers.get('Retry-After');
    const retryAfterSeconds = response.status === 429 && rawRetry && /^\d+$/.test(rawRetry) ? Math.min(3600, Math.max(1, Number(rawRetry))) : undefined;
    const message = response.status === 429 ? (retryAfterSeconds ? `Too many requests. Please try again in ${retryAfterSeconds} seconds.` : fallback[429]) : typeof data?.error === 'string' && data.error.trim() ? data.error : fallback[response.status] || `Request failed (${response.status})`;
    const id = response.headers.get('X-Request-Id') || (typeof data?.requestId === 'string' ? data.requestId : undefined);
    throw new ApiError(message, response.status, id || undefined, path, retryAfterSeconds);
  }
  return response;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  try {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
