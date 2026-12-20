import test from 'node:test';
import assert from 'node:assert/strict';
import { identityFixture, seedBinding } from './_fixture.js';
import {
  applyArtistNames,
  falsifyAlias,
  hoverNames,
  renameArtist,
  restoreAlias,
  searchArtists,
} from '../../../src/server/identity/names.js';
import { listArtistPanel } from '../../../src/server/artist-panel/query.js';
import { applyAccountChange, writeBinding } from '../../../src/server/identity/binding.js';

test('541 各平台名全部作为别名保留且可检索', (t) => {
  const { repo } = identityFixture(t);
  const artistId = repo.createArtist();
  applyArtistNames(repo, artistId, { y: 'Y名', d: 'D名', p: 'P名' });
  assert.equal(repo.currentName(artistId), 'Y名');
  for (const name of ['Y名', 'D名', 'P名']) {
    assert.deepEqual(searchArtists(repo, name).map((r) => r.artistId), [artistId]);
  }
});

test('72 别名证伪后退出检索与身份辅助判断，可撤销且原始记录留存', (t) => {
  const { repo } = identityFixture(t);
  const artistId = repo.createArtist();
  applyArtistNames(repo, artistId, { y: '正确名' });
  const wrongId = repo.addName({ artistId, name: '错误名', kind: 'alias', source: 'manual' });
  assert.equal(searchArtists(repo, '错误名').length, 1);

  falsifyAlias(repo, wrongId);
  assert.equal(searchArtists(repo, '错误名').length, 0);
  assert.equal(searchArtists(repo, '正确名').length, 1);
  const falsified = repo.getName(wrongId);
  assert.equal(falsified.is_falsified, 1);
  assert.equal(falsified.source, 'manual');
  assert.equal(repo.listEvents('alias_falsified').length, 1);

  const nameCount = repo.listNames(artistId).length;
  const bindings = JSON.stringify(repo.listAllAccounts());
  restoreAlias(repo, wrongId);
  assert.equal(repo.listNames(artistId).length, nameCount);
  assert.equal(searchArtists(repo, '错误名').length, 1);
  assert.equal(JSON.stringify(repo.listAllAccounts()), bindings);
  assert.equal(repo.listEvents('alias_restored').length, 1);
});

test('550 当前名、曾用名与模糊三路检索，且检索不写绑定', (t) => {
  const { repo } = identityFixture(t);
  const artistId = repo.createArtist();
  applyArtistNames(repo, artistId, { y: '当前名' });
  repo.addName({ artistId, name: '曾用名', kind: 'former', source: 'manual' });

  assert.deepEqual(searchArtists(repo, '当前名').map((r) => r.name), ['当前名']);
  assert.deepEqual(searchArtists(repo, '曾用名').map((r) => r.artistId), [artistId]);
  assert.deepEqual(searchArtists(repo, '当前名').map((r) => r.name), ['当前名']);
  assert.deepEqual(searchArtists(repo, '用名').map((r) => r.artistId), [artistId]);

  const snapshot = {
    artists: repo.listArtists().length,
    accounts: JSON.stringify(repo.listAllAccounts()),
    candidates: repo.getCandidate(1),
    events: repo.listEvents().length,
  };
  searchArtists(repo, '用名');
  searchArtists(repo, '不存在的名字');
  assert.equal(repo.listArtists().length, snapshot.artists);
  assert.equal(JSON.stringify(repo.listAllAccounts()), snapshot.accounts);
  assert.equal(repo.getCandidate(1), snapshot.candidates);
  assert.equal(repo.listEvents().length, snapshot.events);
});

test('563 旧名命中同一画师并显示当前名，不重复建档', (t) => {
  const { repo } = identityFixture(t);
  const artistId = repo.createArtist();
  applyArtistNames(repo, artistId, { y: '旧名' });
  renameArtist(repo, artistId, '新名');
  assert.equal(repo.currentName(artistId), '新名');
  const hits = searchArtists(repo, '旧名');
  assert.equal(hits.length, 1);
  assert.equal(hits[0].artistId, artistId);
  assert.equal(hits[0].name, '新名');
  assert.equal(repo.listArtists().length, 1);
});

test('564 悬停显示全部曾用名与其他平台名，无值时不显示空占位', (t) => {
  const { repo } = identityFixture(t);
  const artistId = repo.createArtist();
  applyArtistNames(repo, artistId, { y: '当前名' });
  repo.addName({ artistId, name: '旧名一', kind: 'former', source: 'manual' });
  repo.addName({ artistId, name: '旧名二', kind: 'former', source: 'manual' });
  seedBinding(repo, { artistId, platform: 'p', accountUid: 'p-1', displayName: 'P站名' });
  seedBinding(repo, { artistId, platform: 'd', accountUid: 'd-1', displayName: 'D站名' });

  repo.addName({ artistId, name: '笔名', kind: 'alias', source: 'manual' });
  assert.deepEqual(hoverNames(repo, artistId), {
    aliases: ['笔名'],
    formerNames: ['旧名一', '旧名二'],
    platformNames: ['D站名', 'P站名'],
  });

  const emptyArtist = repo.createArtist();
  assert.deepEqual(hoverNames(repo, emptyArtist), { formerNames: [], aliases: [], platformNames: [] });
});

// R17：两侧共用一份匹配语义（任意位置连续子串、拉丁字母大小写不敏感），各自按 02 的字段范围断言。
test('550 侧栏筛选任意位置子串且拉丁字母大小写不敏感', (t) => {
  const { repo } = identityFixture(t);
  const artistId = repo.createArtist();
  applyArtistNames(repo, artistId, { y: 'AlphaBeta' });
  assert.deepEqual(listArtistPanel(repo, { q: 'Beta' }).artists.map((r) => r.artistId), [artistId]);
  assert.deepEqual(listArtistPanel(repo, { q: 'betA' }).artists.map((r) => r.artistId), [artistId]);
});

// R17 / S7：侧栏字段范围不含账号 UID；账号显示名也不单独作为第二条通道。
test('550 侧栏筛选不按账号 UID 命中', (t) => {
  const { repo } = identityFixture(t);
  const artistId = repo.createArtist();
  applyArtistNames(repo, artistId, { y: '画师' });
  seedBinding(repo, { artistId, platform: 'p', accountUid: 'p-9999' });
  assert.equal(listArtistPanel(repo, { q: 'p-9999' }).artists.length, 0);
});

// R17：已证伪别名不命中侧栏筛选（与身份检索同一份 SQL）。
test('550 已证伪别名不命中侧栏筛选', (t) => {
  const { repo } = identityFixture(t);
  const artistId = repo.createArtist();
  applyArtistNames(repo, artistId, { y: '正确名' });
  const wrongId = repo.addName({ artistId, name: '错误别名', kind: 'alias', source: 'manual' });
  assert.equal(listArtistPanel(repo, { q: '错误别名' }).artists.length, 1);
  falsifyAlias(repo, wrongId);
  assert.equal(listArtistPanel(repo, { q: '错误别名' }).artists.length, 0);
  assert.equal(listArtistPanel(repo, { q: '正确名' }).artists.length, 1);
});

// R2C-01 E01a：WIKI_OLD→WIKI_NEW 后再改 P 显示名，标准名不回退。
test('R2C-01 E01a 更新 YWiki 后再改平台名，标准名保持最新 WIKI_NEW', (t) => {
  const { repo } = identityFixture(t);
  const a = repo.createArtist();
  const p = writeBinding(repo, { artistId: a, platform: 'p', accountUid: 'p-1', displayName: 'P_OLD' }).account.id;
  applyArtistNames(repo, a, { ywiki: 'WIKI_OLD', p: 'P_OLD' });
  applyArtistNames(repo, a, { ywiki: 'WIKI_NEW', p: 'P_OLD' });
  assert.equal(repo.currentName(a), 'WIKI_NEW');
  applyAccountChange(repo, p, { displayName: 'P_NEW' });
  assert.equal(repo.currentName(a), 'WIKI_NEW');
  assert.deepEqual(searchArtists(repo, 'WIKI_OLD').map((r) => r.artistId), [a]);
});

// R2C-01 E01b：已登记 Y_NAME（无 y 账号）时改 P 名，标准名不降级。
test('R2C-01 E01b 来源名已登记但无账号时改平台名，标准名保持 Y_NAME', (t) => {
  const { repo } = identityFixture(t);
  const a = repo.createArtist();
  const p = writeBinding(repo, { artistId: a, platform: 'p', accountUid: 'p-1', displayName: 'P_OLD' }).account.id;
  applyArtistNames(repo, a, { y: 'Y_NAME', p: 'P_OLD' });
  assert.equal(repo.currentName(a), 'Y_NAME');
  applyAccountChange(repo, p, { displayName: 'P_NEW' });
  assert.equal(repo.currentName(a), 'Y_NAME');
});

// R2C-02 E02：Y 改名→P 临时采用其旧名→P 再改名，悬停仍保留曾用标准名。
test('R2C-02 E02 三次改名序列后曾用标准名不被平台同名写入抹掉', (t) => {
  const { repo } = identityFixture(t);
  const a = repo.createArtist();
  const p = writeBinding(repo, { artistId: a, platform: 'p', accountUid: 'p-1', displayName: 'P_OLD' }).account.id;
  const y = writeBinding(repo, { artistId: a, platform: 'y', accountUid: 'y-1', displayName: 'Y_OLD' }).account.id;
  applyArtistNames(repo, a, { y: 'Y_OLD', p: 'P_OLD' });
  applyAccountChange(repo, y, { displayName: 'Y_NEW' });
  assert.deepEqual(hoverNames(repo, a).formerNames, ['P_OLD', 'Y_OLD']);
  applyAccountChange(repo, p, { displayName: 'Y_OLD' });
  applyAccountChange(repo, p, { displayName: 'P_NEW' });
  assert.equal(repo.currentName(a), 'Y_NEW');
  assert.deepEqual(hoverNames(repo, a).formerNames, ['P_OLD', 'Y_OLD']);
  assert.deepEqual(hoverNames(repo, a).platformNames, ['Y_NEW', 'P_NEW']);
  assert.deepEqual(searchArtists(repo, 'Y_OLD').map((r) => r.artistId), [a]);
});

// R4SR-02 B01：绑定后不先调 applyArtistNames，直接改名仍取已知 Y 名。
test('R4SR-02 B01 绑定后直接改名仍取已知 Y 名', (t) => {
  const { repo } = identityFixture(t);
  const a = repo.createArtist();
  writeBinding(repo, { artistId: a, platform: 'y', accountUid: 'y-1', displayName: 'Y_BOUND' });
  const p = writeBinding(repo, { artistId: a, platform: 'p', accountUid: 'p-1', displayName: 'P_OLD' }).account.id;
  applyAccountChange(repo, p, { displayName: 'P_NEW' });
  assert.equal(repo.currentName(a), 'Y_BOUND');
});
