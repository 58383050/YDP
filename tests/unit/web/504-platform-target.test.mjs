import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseHash } from '../../../src/web/shell/routes.js';
import { entryActionOf } from '../../../src/web/shell/notification-targets.js';

test('504 notification A02 resolves to the account tab and the standalone platform route is gone', () => {
  const action = entryActionOf({ target: { kind: 'platform-login', platform: 'P' } });
  assert.deepEqual(parseHash(action.hash), { extension: 'account' });
  assert.deepEqual(parseHash('#/platform'), { page: 'home' });
});
