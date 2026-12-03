import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

test('formatting labels and external URLs', async () => {
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' });
  try {
    const { label, safeExternalUrl, formatPaise } = await server.ssrLoadModule('/src/utils/format.ts');
    assert.equal(label('ADMIN_REVIEW'), 'Admin Review');
    assert.equal(safeExternalUrl('https://example.com/document'), 'https://example.com/document');
    assert.throws(() => safeExternalUrl('javascript:alert(1)'), /HTTPS/);
    assert.throws(() => safeExternalUrl('https://user:secret@example.com/'), /credentials/);
    assert.throws(() => safeExternalUrl(null), /Invalid/);
    assert.equal(formatPaise(5), '0.05');
    assert.equal(formatPaise(9007199254740991), '90071992547409.91');
    assert.throws(() => formatPaise(0.1), /Invalid amount/);
  } finally { await server.close(); }
});
