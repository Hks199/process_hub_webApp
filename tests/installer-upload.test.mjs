import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

test('selected installer photos survive input clearing and upload in sequence', async () => {
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' });
  try {
    const { snapshotSelectedFiles, uploadSequentially } = await server.ssrLoadModule('/src/features/installer/uploadQueue.ts');
    let live = [{ name: 'one.jpg' }, { name: 'two.jpg' }, { name: 'three.jpg' }];
    const fileList = { get length() { return live.length; }, get 0() { return live[0]; }, get 1() { return live[1]; }, get 2() { return live[2]; } };
    const selected = snapshotSelectedFiles(fileList);
    live = [];
    const uploaded = [], updates = [];
    await uploadSequentially(selected, async file => { await Promise.resolve(); uploaded.push(file.name); }, (index, total) => updates.push([index, total]));
    assert.deepEqual(uploaded, ['one.jpg', 'two.jpg', 'three.jpg']);
    assert.deepEqual(updates, [[1,3], [2,3], [3,3]]);
    const attempts = [];
    await assert.rejects(uploadSequentially(selected, async file => { attempts.push(file.name); if (file.name === 'two.jpg') throw new Error('Network unavailable'); }, () => {}), /1 of 3 uploaded.*two.jpg.*Network unavailable/);
    assert.deepEqual(attempts, ['one.jpg', 'two.jpg']);
  } finally { await server.close(); }
});
