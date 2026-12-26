import assert from 'node:assert/strict';
import { test } from 'node:test';
import { seedAccount, seedArtist, seedReleasedWork, seedSource, startApp } from './_app-process.mjs';

const SAVED = '/api/settings/source-priorities';
const X_FIRST = {
  image: ['X', 'Y', 'P', 'D', 'G', 'R34'],
  name: ['X', 'Y', 'D', 'P', 'G', 'R34'],
  tag: ['Y', 'D', 'G', 'R34', 'X', 'P'],
};

test('514/515 saving through the running app changes image and name results; a failed save changes nothing', async (t) => {
  const app = await startApp(t);
  const { db, request } = app;
  seedSource(db, 'X', { state: 'active' });

  const both = seedArtist(db, { currentName: 'Y-name', sourceNames: { y: 'Y-name', X: 'X-name' } });
  const onlyY = seedArtist(db, { currentName: 'Only-Y', sourceNames: { y: 'Only-Y' } });
  const account = seedAccount(db, { artistId: both, platform: 'Y', accountUid: 'u1', displayName: 'Y-name' });
  const workId = seedReleasedWork(db, {
    artistId: both,
    sources: ['Y', 'X'],
    tags: ['Y-tag'],
    metaSource: 'Y',
  });

  const nameOf = async (artistId) => (await request('GET', '/api/artist-panel')).body.artists
    .find((row) => row.artistId === artistId).name;
  const cardOf = async () => {
    const wf = await request('GET', `/api/waterfall?artistId=${both}`);
    assert.equal(wf.status, 200);
    return wf.body.items.find((item) => item.workId === workId);
  };
  const metaRow = () => db.prepare('SELECT meta_source, tags_json FROM work_meta WHERE work_id = ?').get(workId);

  assert.equal(await nameOf(both), 'Y-name');
  assert.equal((await cardOf()).displaySource, 'Y');
  assert.deepEqual((await cardOf()).tags, ['Y-tag']);

  db.exec(`CREATE TRIGGER reject_name BEFORE UPDATE ON source_priority
    WHEN NEW.dimension = 'name' BEGIN SELECT RAISE(ABORT, 'name write failed'); END`);
  try {
    assert.equal((await request('PUT', SAVED, X_FIRST)).status, 500);
  } finally {
    db.exec('DROP TRIGGER IF EXISTS reject_name');
  }
  assert.equal(await nameOf(both), 'Y-name');
  assert.equal((await cardOf()).displaySource, 'Y');
  assert.equal(metaRow().meta_source, 'Y');

  assert.equal((await request('PUT', SAVED, X_FIRST)).status, 200);
  assert.equal(await nameOf(both), 'Y-name');
  assert.equal(await nameOf(onlyY), 'Only-Y');
  assert.equal((await cardOf()).displaySource, 'X');

  // 标签：保存本身不改已存标签（611 只存一套），但派生标签序已随图片序更新。
  assert.deepEqual((await cardOf()).tags, ['Y-tag']);
  assert.equal(metaRow().meta_source, 'Y');
  assert.deepEqual((await request('GET', SAVED)).body.tag, X_FIRST.tag);

  assert.equal((await request('PATCH', `/api/accounts/${account}`, { displayName: 'Y-renamed' })).status, 200);
  assert.equal(await nameOf(both), 'Y-renamed');

  // 重启后新排序与改名仍然生效。
  await app.restart();
  assert.equal(await nameOf(both), 'Y-renamed');
  assert.equal((await cardOf()).displaySource, 'X');
  assert.deepEqual((await request('GET', SAVED)).body.tag, X_FIRST.tag);
});
