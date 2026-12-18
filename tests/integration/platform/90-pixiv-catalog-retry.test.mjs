import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, loginAndWait } from './_refresh-helpers.js';

test('90 profile/all merges illustration and manga IDs, excluding novels and duplicate IDs', async t => {
  const { fakeP, clients } = await setup(t);
  const read = () => clients('P').fetchProfileAll('777', { cookies: 'PHPSESSID=777_sid-ok-1' });
  fakeP.state.catalogResponse = { body: { illusts: { 8: null }, manga: { 8: null, 9: null }, novels: { 10: null } } };
  assert.deepEqual((await read()).illustIds, ['8', '9']);
  fakeP.state.catalogResponse = { body: { illustIds: [9, '9', 8] } };
  assert.deepEqual((await read()).illustIds, ['9', '8']);
  fakeP.state.catalogResponse = { body: { illusts: [], manga: [] } };
  assert.equal((await read()).ok, true);
  for (const reply of [{ error: true, body: { illustIds: [] } }, { body: {} }, { body: { illustIds: ['bad'] } }]) {
    fakeP.state.catalogResponse = reply;
    assert.equal((await read()).outcome, 'read_failed');
  }
});

test('90 pages 429 respects pool cooldown, duplicate IDs do not resend, removed PID drops out', async t => {
  const { login, refresh, fakeP, pool } = await setup(t, { illustIds: [7, '7'] });
  await loginAndWait(login);
  fakeP.state.pages429 = true;
  await refresh.startRound().done;
  assert.deepEqual(pool.cooled, [{ port: 0, ms: 2000 }]);
  fakeP.state.illustIds = [];
  await refresh.startRound().done;
  assert.deepEqual(fakeP.requests.filter(r => r.path.startsWith('/ajax/illust')).map(r => r.path), ['/ajax/illust/7/pages']);
});

test('90 next check retries only missing detail without recounting a new work', async t => {
  const { login, refresh, fakeP } = await setup(t, { illustIds: [7, 8] });
  await loginAndWait(login);
  fakeP.state.illustStatus = { 7: 503 };
  const run = async () => (await refresh.startRound().done).completed[0].newWorks;
  assert.equal(await run(), 2);
  fakeP.state.illustStatus = {};
  assert.equal(await run(), 0);
  assert.equal(await run(), 0);
  const details = fakeP.requests.filter(r => /^\/ajax\/illust\/\d+$/.test(r.path));
  assert.deepEqual(details.map(r => r.path), ['/ajax/illust/7', '/ajax/illust/8', '/ajax/illust/7']);
});

test('90 truncated pages are revisited until the declared page count is satisfied', async t => {
  const page = { urls: { original: 'https://i.pximg.net/page.jpg' }, width: 30, height: 40 };
  const { login, refresh, fakeP, db } = await setup(t, { illustIds: [7], illustPages: { 7: [page] } });
  await loginAndWait(login);
  fakeP.state.illustPageCounts = { 7: 2 };
  await refresh.startRound().done;
  fakeP.state.illustPages[7].push(page);
  await refresh.startRound().done;
  await refresh.startRound().done;
  assert.equal(fakeP.requests.filter(r => r.path.endsWith('/pages')).length, 2);
  assert.equal(db.prepare("SELECT count(*) AS n FROM work_version WHERE page_key='p1'").get().n, 1);
});
