import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

test('upload validation respects file kind and size', async () => {
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' });
  try {
    const { validUpload } = await server.ssrLoadModule('/src/features/cases/uploadValidation.ts');
    assert.equal(validUpload('INSTALLATION_PHOTO', 'image/jpeg', 10 * 1024 * 1024), true);
    assert.equal(validUpload('INSTALLATION_PHOTO', 'application/pdf', 100), false);
    assert.equal(validUpload('DCR_CERTIFICATE', 'application/pdf', 100), true);
    assert.equal(validUpload('DCR_CERTIFICATE', 'image/png', 0), false);
    assert.equal(validUpload('INSTALLATION_PHOTO', 'image/webp', 10 * 1024 * 1024 + 1), false);
  } finally { await server.close(); }
});
