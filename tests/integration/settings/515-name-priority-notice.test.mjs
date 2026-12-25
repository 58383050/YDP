import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import {
  createSharedApp, restorePriorities, seedArtist, seedSource, snapshotPrefsAndOrders,
} from './_app-process.mjs';

const SAVED = '/api/settings/source-priorities';
const BASE = {
  image: ['Y', 'P', 'D', 'G', 'R34', 'X'],
  name: ['Y', 'D', 'P', 'G', 'R34', 'X'],
  tag: ['Y', 'D', 'G', 'R34', 'P', 'X'],
};
const X_NAME_FIRST = { ...BASE, name: ['X', 'Y', 'D', 'P', 'G', 'R34'] };

let initialOrders;
const getApp = createSharedApp(before, after, {
  prefix: 'r275-515-notice-',
  setup: ({ db }) => {
    seedSource(db, 'X', { state: 'active' });
    initialOrders = snapshotPrefsAndOrders(db).orders;
  },
});

async function panelNamesOf(request, ids) {
  const panel = await request('GET', '/api/artist-panel');
  assert.equal(panel.status, 200);
  const byId = new Map(panel.body.artists.map((row) => [row.artistId, row.name]));
  return ids.map((id) => byId.get(id));
}

// 订阅真实进程的单条 SSE 流，只收名称序引起的 panel-changed。
async function watchRenames(openSse) {
  const sse = await openSse('/api/artist-panel/stream');
  const count = () => sse.events.filter((item) => item.event === 'panel-changed'
    && item.data?.kind === 'name-priority').length;
  // 到数后再静置一段，多发的那条也会被计入。
  const wait = async (expected) => {
    const deadline = Date.now() + 5000;
    while (count() < expected && Date.now() < deadline) await sleep(20);
    await sleep(200);
    return count();
  };
  wait.close = () => sse.close();
  return wait;
}

test('515 a save that renames artists publishes one panel notice; no rename or a failed save publishes none', async (t) => {
  const { db, request, openSse } = getApp();
  restorePriorities(db, initialOrders);
  const artists = ['one', 'two'].map((label) =>
    seedArtist(db, { currentName: `D-${label}`, sourceNames: { d: `D-${label}`, x: `X-${label}` } }));
  const names = () => panelNamesOf(request, artists);
  const save = async (orders) => (await request('PUT', SAVED, orders)).status;
  const renames = await watchRenames(openSse);
  t.after(() => renames.close());

  // 只动图片序：名称不变，不发。
  assert.equal(await save({ image: ['X', 'Y', 'P', 'D', 'G', 'R34'] }), 200);
  assert.equal(await renames(0), 0);

  // 名称重算与三序写入同一事务：后续写入失败则名称不变、不发。
  db.exec(`CREATE TRIGGER reject_name BEFORE UPDATE ON artist_name
    BEGIN SELECT RAISE(ABORT, 'rename failed'); END`);
  try {
    assert.equal(await save(X_NAME_FIRST), 500);
  } finally {
    db.exec('DROP TRIGGER IF EXISTS reject_name');
  }
  assert.deepEqual(await names(), ['D-one', 'D-two']);
  assert.deepEqual((await request('GET', SAVED)).body.name, BASE.name);
  assert.equal(await renames(0), 0);

  // 两位画师换名，一次保存只发一条。
  assert.equal(await save(X_NAME_FIRST), 200);
  assert.deepEqual(await names(), ['X-one', 'X-two']);
  assert.equal(await renames(1), 1);

  // 原样再存：无改名，不再发。
  assert.equal(await save(X_NAME_FIRST), 200);
  assert.equal(await renames(1), 1);

  // 换回原序再改名一次：计数恰为 2，同时证明上一步静默时订阅仍然在收。
  assert.equal(await save(BASE), 200);
  assert.deepEqual(await names(), ['D-one', 'D-two']);
  assert.equal(await renames(2), 2);
});

test('515 a same-name source switch is no rename on either entry; a real rename publishes once on each', async (t) => {
  const { db, request, openSse } = getApp();
  restorePriorities(db, initialOrders);
  db.exec('DELETE FROM artist_selection; DELETE FROM artist_name; DELETE FROM artist;');
  const save = async (orders) => assert.equal((await request('PUT', SAVED, orders)).status, 200);
  const apply = async (orders) => {
    const exported = (await request('GET', '/api/settings/preference-package')).body;
    const response = await request('POST', '/api/settings/preference-package/apply', {
      package: { ...exported, sourcePriorities: orders },
      overwrite: ['sourcePriorities'],
    });
    assert.equal(response.status, 200);
    assert.deepEqual(response.body.applied, ['sourcePriorities']);
  };
  const same = seedArtist(db, { currentName: 'Same', sourceNames: { d: 'Same', x: 'Same' } });
  const renames = await watchRenames(openSse);
  t.after(() => renames.close());

  // 胜出来源换了但名字相同：现用名没有改变，两个入口都不发。
  await save(X_NAME_FIRST);
  assert.equal(await renames(0), 0);
  await apply(BASE);
  assert.equal(await renames(0), 0);
  assert.deepEqual(await panelNamesOf(request, [same]), ['Same']);

  const other = seedArtist(db, { currentName: 'D-other', sourceNames: { d: 'D-other', x: 'X-other' } });
  await save(X_NAME_FIRST);
  assert.deepEqual(await panelNamesOf(request, [other]), ['X-other']);
  assert.equal(await renames(1), 1);
  await apply(BASE);
  assert.deepEqual(await panelNamesOf(request, [other]), ['D-other']);
  assert.equal(await renames(2), 2);
});
