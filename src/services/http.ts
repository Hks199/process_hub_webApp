export const API = (import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1')
  .replace(/\/$/, '').replace(/\/api$/, '/api/v1');

export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly requestId?: string) {
    super(requestId ? `${message} (Request ID: ${requestId})` : message);
    this.name = 'ApiError';
  }
}

type ErrorBody = { error?: unknown; requestId?: unknown };

export async function request(path: string, token: string, options: RequestInit = {}): Promise<Response> {
  const headers = new Headers(options.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  let response: Response;
  try {
    response = await fetch(API + path, { ...options, headers, cache: 'no-store' });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new Error('Unable to reach the server. Check your connection and try again.');
  }
  if (!response.ok) {
    const data: ErrorBody | null = await response.json().catch(() => null);
    const message = typeof data?.error === 'string' ? data.error : `Request failed (${response.status})`;
    const id = response.headers.get('X-Request-Id') || (typeof data?.requestId === 'string' ? data.requestId : undefined);
    throw new ApiError(message, response.status, id || undefined);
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
