// 466（B03 待依赖项，依赖 B02 seq 76 已闭合）：画师主行「其他来源」入口的数据入口＝
// 真实已验收非主来源（source_adapter.state='active'），一源一条分组、单源多账号归同一组；
// 主来源（P/Y/D）不进其他来源浮层。黑盒验证真实 GET /api/artist-panel。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../../helpers/server-contract.mjs';

function seedArtistWithAccounts(db, accounts) {
  const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  const ids = [];
  for (const acc of accounts) {
    const id = Number(
      db.prepare(
        "INSERT INTO account (artist_id, platform, account_uid, display_name, status, binding_origin, binding_evidence) VALUES (?, ?, ?, ?, 'active', 'manual', '[]')",
      ).run(artistId, acc.platform, acc.accountUid, acc.displayName ?? '').lastInsertRowid,
    );
    ids.push(id);
  }
  return { artistId, ids };
}

test('465/466 其他来源＝真实 active 非主来源；一源一条、单源多账号同组', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-466-' });
  const db = srv.openDb();
  // 使用中性测试非主来源 X（不触碰禁用的 K 适配器规则）。
  db.prepare("INSERT INTO source_adapter(source, state) VALUES ('X', 'active')").run();
  const { artistId, ids } = seedArtistWithAccounts(db, [
    { platform: 'P', accountUid: 'p-1', displayName: '画师P' },
    { platform: 'X', accountUid: 'x-1', displayName: '画师X1' },
    { platform: 'X', accountUid: 'x-2', displayName: '画师X2' },
  ]);
  const [, x1, x2] = ids;

  const res = await srv.request('GET', '/api/artist-panel');
  assert.equal(res.status, 200);
  const row = res.body.artists.find((artist) => artist.artistId === artistId);
  assert.ok(row, '画师行必须存在');
  assert.deepEqual(row.otherSources.map((group) => group.platform), ['X']);
  const group = row.otherSources[0];
  assert.deepEqual(group.accounts.map((account) => account.id).sort((a, b) => a - b), [x1, x2].sort((a, b) => a - b));
  assert.equal(group.accounts.every((account) => account.platform === 'X'), true);
});

test('465/466 来源未验收为 active 时不出现其他来源分组（不虚构数据入口）', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-466-' });
  const db = srv.openDb();
  db.prepare("INSERT INTO source_adapter(source, state) VALUES ('X', 'pending_verification')").run();
  const { artistId } = seedArtistWithAccounts(db, [
    { platform: 'X', accountUid: 'x-1', displayName: '画师X1' },
  ]);

  const res = await srv.request('GET', '/api/artist-panel');
  assert.equal(res.status, 200);
  const row = res.body.artists.find((artist) => artist.artistId === artistId);
  assert.deepEqual(row.otherSources, [], 'X 仍为 pending_verification，不得出现在其他来源');
});

test('466/F-11 其他来源分组的账号全部停用后不再出现在读面（入口与浮层不保留空壳）', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-466-' });
  const db = srv.openDb();
  db.prepare("INSERT INTO source_adapter(source, state) VALUES ('X', 'active')").run();
  const { artistId, ids: [x1] } = seedArtistWithAccounts(db, [
    { platform: 'X', accountUid: 'x-1', displayName: '画师X1' },
  ]);
  const disabled = await srv.request('POST', `/api/accounts/${x1}/action`, { action: 'disable' });
  assert.equal(disabled.status, 200);
  assert.equal(disabled.body.applied, true);

  const res = await srv.request('GET', '/api/artist-panel');
  assert.equal(res.status, 200);
  const row = res.body.artists.find((artist) => artist.artistId === artistId);
  assert.deepEqual(row.otherSources, [], '唯一账号停用后该来源组不再产生入口');
  assert.equal(row.accounts.length, 1, '账号本身仍在读面（隐藏是显示规则，不删除记录）');
});

test('466/F-11 同来源仍有可用账号时保留分组，停用账号标记 disabled 交由渲染层隐藏', async (t) => {
  const srv = await startServer(t, { prefix: 'r275-466-' });
  const db = srv.openDb();
  db.prepare("INSERT INTO source_adapter(source, state) VALUES ('X', 'active')").run();
  const { artistId, ids: [x1, x2] } = seedArtistWithAccounts(db, [
    { platform: 'X', accountUid: 'x-1', displayName: '画师X1' },
    { platform: 'X', accountUid: 'x-2', displayName: '画师X2' },
  ]);
  const disabled = await srv.request('POST', `/api/accounts/${x1}/action`, { action: 'disable' });
  assert.equal(disabled.status, 200);
  assert.equal(disabled.body.applied, true);

  const res = await srv.request('GET', '/api/artist-panel');
  assert.equal(res.status, 200);
  const row = res.body.artists.find((artist) => artist.artistId === artistId);
  assert.equal(row.otherSources.length, 1, '仍有可用账号 → 入口保留');
  assert.equal(row.otherSources[0].accounts.length, 2, '读面不删记录，隐藏由共享按钮组件执行');
  assert.equal(row.otherSources[0].accounts.find((a) => a.id === x1).health.state, 'disabled');
  assert.equal(row.otherSources[0].accounts.find((a) => a.id === x2).health.state, 'active');
});
