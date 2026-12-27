// 541：已核实 Y 名称在其他来源变更时保持稳定，归档或解绑后退出标准名选举。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const getApp = createSharedServer(before, after, { prefix: 'r275-541-gallery-name-' });

test('541 verified Y survives changes to other sources and leaves the election on archive', async () => {
  const app = getApp();
  const db = app.openDb();
  const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  db.close();

  const bind = async (platform, displayName) => (await app.request('POST', '/api/accounts', {
    artistId, platform, displayName, accountUid: '541-1',
  })).body.account;

  const currentName = async () => {
    const res = await app.request('GET', '/api/artist-panel');
    return res.body.artists.find((r) => r.artistId === artistId)?.name ?? null;
  };

  await bind('P', 'pixiv');
  const yAcc = await bind('Y', 'artist');
  await bind('D', 'dan');
  assert.equal(await currentName(), 'artist');

  assert.equal((await app.request('PATCH', `/api/accounts/${yAcc.id}`, { status: 'archived', confirmArchive: true })).status, 200);
  assert.equal(await currentName(), 'dan');

  assert.equal((await app.request('PATCH', `/api/accounts/${yAcc.id}`, { status: 'active' })).status, 200);
  assert.equal(await currentName(), 'artist');

  assert.equal((await app.request('DELETE', `/api/accounts/${yAcc.id}`)).status, 200);
  assert.equal(await currentName(), 'dan');
  const db2 = app.openDb({ readOnly: true });
  const sn = JSON.parse(db2.prepare('SELECT source_names FROM artist WHERE id = ?').get(artistId).source_names || '{}');
  db2.close();
  assert.equal(sn.y ?? null, null);
});
