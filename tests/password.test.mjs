import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

test('password validation matches the backend length and byte limits', async () => {
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' });
  try {
    const { validateNewPassword } = await server.ssrLoadModule('/src/features/auth/password.ts');
    assert.equal(validateNewPassword('old password', 'new password 123'), null);
    assert.match(validateNewPassword('', 'new password 123'), /current password/);
    assert.match(validateNewPassword('old password', 'short'), /12 characters/);
    assert.match(validateNewPassword('same password 123', 'same password 123'), /different/);
    assert.match(validateNewPassword('old password', '😀'.repeat(19)), /72 UTF-8 bytes/);
  } finally { await server.close(); }
});
