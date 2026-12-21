import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

test('transport sends bearer tokens and preserves backend errors', async () => {
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' });
  const originalFetch = globalThis.fetch;
  try {
    const { request, ApiError, normalizeApiUrl, resolveApiUrl } = await server.ssrLoadModule('/src/services/http.ts');
    const originalFetchForRate = globalThis.fetch;
    globalThis.fetch = async () => new Response(JSON.stringify({ error: 'Too many requests' }), { status: 429, headers: { 'Retry-After': '45', 'Content-Type': 'application/json' } });
    try { await assert.rejects(request('/me','cookie-session'), error => error instanceof ApiError && error.status === 429 && error.retryAfterSeconds === 45 && error.message.includes('45 seconds')); }
    finally { globalThis.fetch = originalFetchForRate; }

    assert.equal(normalizeApiUrl('https://api.example.com/api/', true), 'https://api.example.com/api/v1');
    assert.equal(normalizeApiUrl('/api/v1', true, 'https://web.example.com'), 'https://web.example.com/api/v1');
    assert.equal(resolveApiUrl('https://processhubmanagement.sunvika.in/api', true, 'https://processhubwebapp.vercel.app'), 'https://processhubwebapp.vercel.app/api/v1');
    assert.equal(resolveApiUrl('https://api.example.com/api', true, 'https://other.example.com'), 'https://api.example.com/api/v1');
    assert.throws(() => normalizeApiUrl('//other.example.com/api', true, 'https://web.example.com'), /Invalid/);
    assert.throws(() => normalizeApiUrl('http://api.example.com/api', true), /HTTPS/);
    assert.throws(() => normalizeApiUrl('https://user:secret@api.example.com/api', true), /Invalid/);
    await assert.rejects(request('//other.example.com/path', 'test-token'), /Invalid API request path/);
    await assert.rejects(request('/%2e%2e/outside', 'test-token'), /Invalid API request path/);
    globalThis.fetch = async (_url, options) => {
      assert.equal(options.headers.get('Authorization'), 'Bearer test-token');
      assert.equal(options.cache, 'no-store');
      assert.equal(options.credentials, 'include');
      assert.equal(options.headers.get('X-Process-Hub-Request'), '1');
      assert.equal(options.redirect, 'error');
      return new Response(JSON.stringify({ error: 'Version conflict', requestId: 'request-123' }), {
        status: 409, headers: { 'content-type': 'application/json' },
      });
    };
    await assert.rejects(request('/cases/1', 'test-token'), error =>
      error instanceof ApiError && error.status === 409 && error.message.includes('Version conflict') && error.requestId === 'request-123' && error.requestPath === '/cases/1');
    globalThis.fetch = async () => new Response(null, { status: 204 });
    assert.equal((await request('/logout', 'test-token', { method: 'POST' })).status, 204);
    for (const status of [401, 403, 404, 413, 422, 429, 503]) {
      globalThis.fetch = async () => new Response('not json', { status });
      await assert.rejects(request('/cases', 'test-token'), error => error instanceof ApiError && error.status === status && !error.message.includes('not json'));
    }
    globalThis.fetch = async () => { throw new TypeError('network error'); };
    await assert.rejects(request('/cases', 'test-token'), /Unable to reach the server/);
  } finally {
    globalThis.fetch = originalFetch;
    await server.close();
  }
});
