// 541/72/550/563/564/R2C-01/R2C-02：名称保留、证伪/恢复、检索与标准名优先级契约。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const getApp = createSharedServer(before, after, { prefix: 'r275-id-names-' });

function seedArtist(app, { status = 'confirmed', names = [], sourceNames = {} } = {}) {
  const db = app.openDb();
  const id = Number(db.prepare('INSERT INTO artist (status) VALUES (?)').run(status).lastInsertRowid);
  const map = {};
  for (const n of names) {
    const r = db.prepare(
      'INSERT INTO artist_name (artist_id, name, kind, source, is_falsified) VALUES (?, ?, ?, ?, 0)',
    ).run(id, n.name, n.kind ?? 'alias', n.source ?? 'manual');
    if (n.key) map[n.key] = Number(r.lastInsertRowid);
  }
  const merged = { ...map, ...sourceNames };
  if (Object.keys(merged).length > 0) {
    db.prepare('UPDATE artist SET source_names = ? WHERE id = ?').run(JSON.stringify(merged), id);
  }
  db.close();
  return id;
}

async function searchPanel(app, q) {
  const res = await app.request('GET', '/api/artist-panel?q=' + encodeURIComponent(q));
  assert.equal(res.status, 200);
  return res.body.artists;
}

test('541 各平台名全部作为别名保留且可检索', async () => {
  const app = getApp();
  const artistId = seedArtist(app, {
    names: [
      { key: 'y', name: 'Y名541', kind: 'current', source: 'y' },
      { key: 'd', name: 'D名541', kind: 'alias', source: 'd' },
      { key: 'p', name: 'P名541', kind: 'alias', source: 'p' },
    ],
  });
  for (const name of ['Y名541', 'D名541', 'P名541']) {
    const hits = await searchPanel(app, name);
    assert.ok(hits.some((r) => r.artistId === artistId), name);
  }
});

test('72 别名证伪后退出检索，可撤销且原始记录留存', async () => {
  const app = getApp();
  const artistId = seedArtist(app, {
    names: [
      { key: 'y', name: '正确名72', kind: 'current', source: 'y' },
      { name: '错误名72', kind: 'alias', source: 'manual' },
    ],
  });
  const listRes = await app.request('GET', `/api/artists/${artistId}/names`);
  assert.equal(listRes.status, 200);
  const wrongId = listRes.body.history.find((n) => n.name === '错误名72').id;
  assert.ok((await searchPanel(app, '错误名72')).some((r) => r.artistId === artistId));

  const falsified = await app.request('POST', `/api/artists/${artistId}/names/${wrongId}/falsify`);
  assert.equal(falsified.status, 200);
  assert.equal((await searchPanel(app, '错误名72')).some((r) => r.artistId === artistId), false);
  assert.ok((await searchPanel(app, '正确名72')).some((r) => r.artistId === artistId));

  const restored = await app.request('POST', `/api/artists/${artistId}/names/${wrongId}/restore`);
  assert.equal(restored.status, 200);
  assert.ok((await searchPanel(app, '错误名72')).some((r) => r.artistId === artistId));
});

test('550/563/564 模糊与大小写不敏感筛选、不按账号 UID 命中、悬停保留曾用名与平台名', async () => {
  const app = getApp();
  const artistId = seedArtist(app, {
    names: [
      { key: 'y', name: 'AlphaBeta550', kind: 'current', source: 'y' },
      { name: '曾用名550', kind: 'former', source: 'manual' },
      { name: '笔名550', kind: 'alias', source: 'manual' },
    ],
  });
  await app.request('POST', '/api/accounts', {
    artistId, platform: 'p', accountUid: 'uid-never-match-9999', displayName: 'P站名550',
  });

  assert.ok((await searchPanel(app, 'Beta550')).some((r) => r.artistId === artistId));
  assert.ok((await searchPanel(app, 'beta550')).some((r) => r.artistId === artistId));
  assert.ok((await searchPanel(app, '曾用名550')).some((r) => r.artistId === artistId));
  assert.equal((await searchPanel(app, 'uid-never-match-9999')).length, 0, '筛选不得按账号 UID 命中');

  const panel = await app.request('GET', '/api/artist-panel?q=' + encodeURIComponent('AlphaBeta550'));
  const row = panel.body.artists.find((r) => r.artistId === artistId);
  assert.ok(row);
  assert.equal(row.name, 'AlphaBeta550');
  assert.ok(row.formerNames.includes('曾用名550'));
  assert.ok(row.aliases.includes('笔名550'));
});

test('R2C-01/R4SR-02 标准名按 Y>D>P 优先级保持，改 P 显示名不降级', async () => {
  const app = getApp();
  const artistId = seedArtist(app, {
    names: [
      { key: 'y', name: 'Y_NAME_PRI', kind: 'current', source: 'y' },
    ],
  });
  const p = (await app.request('POST', '/api/accounts', {
    artistId, platform: 'p', accountUid: 'p-pri-1', displayName: 'P_OLD_PRI',
  })).body.account;
  const patch = await app.request('PATCH', `/api/accounts/${p.id}`, { displayName: 'P_NEW_PRI' });
  assert.equal(patch.status, 200);
  const row = (await app.request('GET', '/api/artist-panel?q=' + encodeURIComponent('Y_NAME_PRI')))
    .body.artists.find((r) => r.artistId === artistId);
  assert.equal(row.name, 'Y_NAME_PRI');
  assert.equal(patch.body.standardName, 'Y_NAME_PRI');
});
