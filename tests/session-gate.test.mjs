import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

test('old session requests cannot block or release new session operations', async () => {
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' });
  try {
    const { OperationGate } = await server.ssrLoadModule('/src/features/auth/operationGate.ts');
    const gate = new OperationGate();
    const old = gate.begin();
    assert.ok(old);
    assert.equal(gate.begin(), null);
    gate.reset();
    const current = gate.begin();
    assert.ok(current);
    assert.equal(gate.finish(old), false);
    assert.equal(gate.begin(), null);
    assert.equal(gate.finish(current), true);
    assert.ok(gate.begin());
  } finally { await server.close(); }
});
