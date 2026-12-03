import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

test('transport sends bearer tokens and preserves backend errors', async () => {
  const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
  const originalFetch = globalThis.fetch;
  try {
    const { request, ApiError } = await server.ssrLoadModule('/src/services/http.ts');
    globalThis.fetch = async (_url, options) => {
      assert.equal(options.headers.get('Authorization'), 'Bearer test-token');
      assert.equal(options.cache, 'no-store');
      return new Response(JSON.stringify({ error: 'Version conflict', requestId: 'request-123' }), {
        status: 409, headers: { 'content-type': 'application/json' },
      });
    };
    await assert.rejects(request('/cases/1', 'test-token'), error =>
      error instanceof ApiError && error.status === 409 && error.message.includes('Version conflict') && error.requestId === 'request-123');
    globalThis.fetch = async () => new Response(null, { status: 204 });
    assert.equal((await request('/logout', 'test-token', { method: 'POST' })).status, 204);
    globalThis.fetch = async () => { throw new TypeError('network error'); };
    await assert.rejects(request('/cases', 'test-token'), /Unable to reach the server/);
  } finally {
    globalThis.fetch = originalFetch;
    await server.close();
  }
});
