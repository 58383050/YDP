import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { applyArtistNames } from '../../../src/server/identity/names.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';
import { startApp } from './_app-process.mjs';

const SAVED = '/api/settings/source-priorities';
const BASE = { image: ['Y', 'P', 'D', 'G', 'R34', 'X'], name: ['Y', 'D', 'P', 'G', 'R34', 'X'], tag: ['Y', 'P', 'D', 'G', 'R34', 'X'] };
const X_NAME_FIRST = { ...BASE, name: ['X', 'Y', 'D', 'P', 'G', 'R34'] };

// 订阅真实进程的单条 SSE 流，只收名称序引起的 panel-changed。
async function watchRenames(baseUrl) {
  const response = await fetch(`${baseUrl}/api/artist-panel/stream`);
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let text = (await reader.read()).value; // 首帧到达＝订阅已登记
  (async () => {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return;
      text += value;
    }
  })().catch(() => {}); // 收尾时应用进程先被结束，长连接随之中断
  const count = () => text.split('\n\n').filter((frame) => frame.startsWith('event: panel-changed\n')
    && frame.includes('"kind":"name-priority"')).length;
  // 到数后再静置一段，多发的那条也会被计入。
  return async (expected) => {
    const deadline = Date.now() + 5000;
    while (count() < expected && Date.now() < deadline) await sleep(20);
    await sleep(200);
    return count();
  };
}

test('515 a save that renames artists publishes one panel notice; no rename or a failed save publishes none', async (t) => {
  const { db, request, baseUrl } = await startApp(t);
  const repo = createIdentityRepository(db);
  createPriorityResolver(db).registerNewSource('X');
  db.exec("UPDATE source_adapter SET state = 'active' WHERE source = 'X'");
  const artists = ['one', 'two'].map((label) => {
    const id = repo.createArtist({ status: 'confirmed' });
    applyArtistNames(repo, id, { d: `D-${label}` });
    repo.setSourceName(id, 'X', `X-${label}`);
    return id;
  });
  const names = () => artists.map((id) => repo.currentName(id));
  const save = async (orders) => (await request('PUT', SAVED, orders)).status;
  const renames = await watchRenames(baseUrl);

  // 只动图片序：名称不变，不发。
  assert.equal(await save({ ...BASE, image: ['X', 'Y', 'P', 'D', 'G', 'R34'] }), 200);
  assert.equal(await renames(0), 0);

  // 名称重算与三序写入同一事务：后续写入失败则名称不变、不发。
  db.exec(`CREATE TRIGGER reject_name BEFORE UPDATE ON artist_name
    BEGIN SELECT RAISE(ABORT, 'rename failed'); END`);
  assert.equal(await save(X_NAME_FIRST), 500);
  db.exec('DROP TRIGGER reject_name');
  assert.deepEqual(names(), ['D-one', 'D-two']);
  assert.deepEqual((await request('GET', SAVED)).body.name, BASE.name);
  assert.equal(await renames(0), 0);

  // 两位画师换名，一次保存只发一条。
  assert.equal(await save(X_NAME_FIRST), 200);
  assert.deepEqual(names(), ['X-one', 'X-two']);
  assert.equal(await renames(1), 1);

  // 原样再存：无改名，不再发。
  assert.equal(await save(X_NAME_FIRST), 200);
  assert.equal(await renames(1), 1);

  // 换回原序再改名一次：计数恰为 2，同时证明上一步静默时订阅仍然在收。
  assert.equal(await save(BASE), 200);
  assert.deepEqual(names(), ['D-one', 'D-two']);
  assert.equal(await renames(2), 2);
});

test('515 a same-name source switch is no rename on either entry; a real rename publishes once on each', async (t) => {
  const { db, request, baseUrl } = await startApp(t);
  const repo = createIdentityRepository(db);
  createPriorityResolver(db).registerNewSource('X');
  db.exec("UPDATE source_adapter SET state = 'active' WHERE source = 'X'");
  const seed = (danbooru, extra) => {
    const id = repo.createArtist({ status: 'confirmed' });
    applyArtistNames(repo, id, { d: danbooru });
    repo.setSourceName(id, 'X', extra);
    return id;
  };
  // 两个入口：设置保存、偏好包应用（只覆盖来源排序）。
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
  const same = seed('Same', 'Same');
  const renames = await watchRenames(baseUrl);

  // 胜出来源换了但名字相同：现用名没有改变，两个入口都不发。
  await save(X_NAME_FIRST);
  assert.equal(await renames(0), 0);
  await apply(BASE);
  assert.equal(await renames(0), 0);
  assert.equal(repo.currentName(same), 'Same');

  const other = seed('D-other', 'X-other');
  await save(X_NAME_FIRST);
  assert.equal(repo.currentName(other), 'X-other');
  assert.equal(await renames(1), 1);
  await apply(BASE);
  assert.equal(repo.currentName(other), 'D-other');
  assert.equal(await renames(2), 2);
});
