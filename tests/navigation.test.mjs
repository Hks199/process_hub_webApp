import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

test('role navigation and stale case action checks', async () => {
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' });
  try {
    const { canNavigate, navigationFor, tabForRoute } = await server.ssrLoadModule('/src/app/navigation.ts');
    assert.equal(tabForRoute('/settings'), 'master');
    assert.equal(navigationFor('MD').some(entry => entry.id === 'settings'), false);
    const { matchingActions } = await server.ssrLoadModule('/src/features/cases/actions.ts');
    for (const role of ['MD','PC','AH','AE','BH','BE','OH','OE','VDR','DISCOM']) {
      assert.equal(canNavigate(role, 'cases'), true);
      assert.equal(canNavigate(role, 'users'), role === 'MD');
      assert.equal(canNavigate(role, 'master'), ['MD', 'PC'].includes(role));
      assert.equal(canNavigate(role, 'customers'), ['MD', 'PC', 'AH'].includes(role));
    }
    assert.deepEqual(canNavigate('UNKNOWN', 'cases'), false);
    const actions = { caseId: 'one', status: 'BANK_LOAN', version: 1, availableTransitions: ['DISBURSEMENT_SUBMITTED'], currentDepartments: [], responsibleRoles: [] };
    assert.deepEqual(matchingActions('one', 'BANK_LOAN', 1, ['DISBURSEMENT_SUBMITTED'], actions), actions);
    assert.deepEqual(matchingActions('one', 'BANK_LOAN', 1, [], actions).availableTransitions, []);
    assert.equal(matchingActions('one', 'BANK_LOAN', 2, ['DISBURSEMENT_SUBMITTED'], actions), null);
    assert.equal(matchingActions('other', 'BANK_LOAN', 1, ['DISBURSEMENT_SUBMITTED'], actions), null);
  } finally { await server.close(); }
});
