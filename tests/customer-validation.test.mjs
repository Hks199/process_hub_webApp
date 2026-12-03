import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

test('customer form validates phone, optional fields and positive capacity', async () => {
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' });
  try {
    const { validateCustomer } = await server.ssrLoadModule('/src/features/customers/validation.ts');
    assert.equal(validateCustomer('Customer', '+91 98765 43210', '', '', '2.5'), null);
    assert.match(validateCustomer('Customer', '123', '', '', ''), /mobile/);
    assert.match(validateCustomer('Customer', '9876543210', '', '', '-1'), /positive/);
    assert.match(validateCustomer(' ', '9876543210', '', '', ''), /name/);
  } finally { await server.close(); }
});
