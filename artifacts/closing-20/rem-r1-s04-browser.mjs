import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chromium } from 'playwright';
import { createCrawlRepository } from '../../src/server/crawl/repository.js';
import { startApp } from '../../tests/integration/settings/_app-process.mjs';

test('239 production S04 renders pending when an exit has no current node', async (t) => {
  const { db, baseUrl, request } = await startApp(t);
  createCrawlRepository(db).appendPortObservation({
    port: 7911, ts: Date.now(), kind: 'exit-check', outcome: 'ok', exitIp: '8.8.8.8', verified: 1,
  });
  const { body } = await request('GET', '/api/dashboard/ports');
  const port = body.pixiv.find(({ port }) => port === 7911);
  assert.equal(port.exit.ip, '8.8.8.8');
  assert.equal(port.nodeRef, null);
  assert.equal(port.status, 'pending');

  const browser = await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.goto(`${baseUrl}/#/dashboard`);
  const card = page.locator('[data-testid="port-card"][data-port="7911"]');
  await card.waitFor();
  const node = await card.getByTestId('port-card-node').textContent();
  assert.match(node, /当前节点未知/);
  assert.match(await card.innerText(), /待确认/);
  t.diagnostic(`api status=${port.status}, nodeRef=${port.nodeRef}, Chrome badge=待确认`);
});
