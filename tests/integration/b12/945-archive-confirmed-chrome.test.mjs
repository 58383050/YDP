import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { chromium } from 'playwright';
import {
  createMockPlatform, profileReply, startApp, seedArtistAndAccounts,
  getAccountStatus, getHealthRecord,
} from './_945-fixture.mjs';

test('945-archive-confirmed real Chrome review preserves user-confirmed archive', async (t) => {
  const platform = await createMockPlatform(t);
  platform.set('/profile/p/94501', profileReply('94501'));
  const srv = await startApp(t, platform, {
    prefix: 'r275-b12-945-confirmed-chrome-',
    env: { R275_E2E_WEB_ROOT: path.resolve('dist/web') },
  });
  const { artistId, ids: [accountId], db } = await seedArtistAndAccounts(srv, ['94501']);

  const disable = await srv.request('POST', `/api/accounts/${accountId}/action`, { action: 'disable' });
  assert.equal(disable.body.applied, true);
  const pending = await srv.request('PATCH', `/api/accounts/${accountId}`, { status: 'pending_archive' });
  assert.equal(pending.status, 200);
  const confirm = await srv.request('PATCH', `/api/accounts/${accountId}`, {
    status: 'archived', confirmArchive: true,
  });
  assert.equal(confirm.status, 200);

  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--no-sandbox'] });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(srv.baseUrl);
  await page.getByTestId('panel-toggle').click({ timeout: 10000 });
  await page.getByTestId(`manage-a${artistId}`).click({ timeout: 10000 });
  const row = page.getByTestId('source-manager-account').filter({ hasText: '94501' });
  await row.waitFor({ state: 'visible', timeout: 10000 });
  const reviewButtons = await row.getByTestId('source-manager-review').count();
  const direct = await srv.request('POST', `/api/accounts/${accountId}/archived-review`);

  assert.deepEqual({
    reviewButtons,
    errors,
    body: direct.body,
    identity: getAccountStatus(db, accountId),
    health: getHealthRecord(db, accountId).state,
    requests: platform.requests.map((request) => request.path),
  }, {
    reviewButtons: 0,
    errors: [],
    body: { checked: 0, restored: 0 },
    identity: 'archived',
    health: 'disabled',
    requests: [],
  });
});
