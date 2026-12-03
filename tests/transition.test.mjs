import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

test('uncertain transition retries keep the same key and exact command', async () => {
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' });
  try {
    const { prepareTransition } = await server.ssrLoadModule('/src/features/cases/transition.ts');
    const first = prepareTransition('case-1', '{"status":"BANK_LOAN","expectedVersion":4}', null, () => 'key-1');
    const retry = prepareTransition('case-1', first.body, { ...first, uncertain: true }, () => 'key-2');
    assert.equal(retry.key, 'key-1');
    assert.equal(retry.body, first.body);
    assert.throws(() => prepareTransition('case-1', '{}', retry, () => 'key-3'), /Resolve/);
    assert.throws(() => prepareTransition('case-2', first.body, retry, () => 'key-3'), /Resolve/);
    assert.equal(prepareTransition('case-1', '{}', null, () => 'key-3').key, 'key-3');
  } finally { await server.close(); }
});
