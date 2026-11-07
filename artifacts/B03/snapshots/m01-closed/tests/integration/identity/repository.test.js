import test from 'node:test';
import assert from 'node:assert/strict';
import { identityFixture } from './_fixture.js';
import {
  archiveAccount,
  autoAssociate,
  confirmArtist,
  registerArtist,
  requestArchive,
  restoreAccount,
  unbindAccount,
  writeBinding,
} from '../../../src/server/identity/binding.js';
import { applyArtistNames, renamePlatformAccount, searchArtists } from '../../../src/server/identity/names.js';
import { listArtistPanel } from '../../../src/server/artist-panel/query.js';
import { createIdentityRoutes } from '../../../src/server/identity/routes.js';

const STRONG = [{ kind: 'homepage_link', url: 'https://example.test/1' }];

test('543 绑定成功即进入抓取集合，勾选集合与抓取集合相互独立', (t) => {
  const { repo } = identityFixture(t);
  const artistId = registerArtist(repo);
  const bound = writeBinding(repo, { artistId, platform: 'p', accountUid: 'p-1' });
  assert.notEqual(bound.account, null);
  assert.notEqual(repo.getFetchScope(artistId), null);
  assert.equal(repo.isSelected(artistId), false);

  repo.setSelection(artistId, true);
  repo.setSelection(artistId, false);
  assert.notEqual(repo.getFetchScope(artistId), null);
});

test('544 首次全量标记按账号维度建立，互不覆盖', (t) => {
  const { repo } = identityFixture(t);
  const artistId = registerArtist(repo);
  const first = writeBinding(repo, { artistId, platform: 'p', accountUid: 'p-1' });
  const second = writeBinding(repo, { artistId, platform: 'p', accountUid: 'p-2' });
  assert.equal(repo.getAccount(first.account.id).first_full_done, 0);
  assert.equal(repo.getAccount(second.account.id).first_full_done, 0);

  repo.setAccountFirstFullDone(first.account.id, 1);
  assert.equal(repo.getAccount(first.account.id).first_full_done, 1);
  assert.equal(repo.getAccount(second.account.id).first_full_done, 0);
});

// R03：545 只断言「收录即存在 scope 行」；完成位只在账号维度，画师级标记不存在。
test('545 新画师首次收录即登记全量任务', (t) => {
  const { repo } = identityFixture(t);
  const artistId = registerArtist(repo);
  // node:sqlite 的 get() 返回 null-prototype 行；先转普通对象再比，避免与对象字面量
  // deepEqual 因原型不同而失败（可比断言，不删任何断言）。
  const scopeRow = repo.getFetchScope(artistId);
  assert.notEqual(scopeRow, null);
  const scope = { ...scopeRow };
  assert.equal(scope.artist_id, artistId);
  assert.deepEqual(Object.keys(scope), ['artist_id']);
  assert.deepEqual(scope, { artist_id: artistId });
});

test('546 重新添加生成新画师记录，不复活旧记录', (t) => {
  const { repo } = identityFixture(t);
  const first = repo.createArtist();
  applyArtistNames(repo, first, { y: '旧画师' });
  writeBinding(repo, { artistId: first, platform: 'p', accountUid: 'p-1' });
  const nameCount = repo.listNames(first).length;

  const second = repo.createArtist();
  assert.notEqual(second, first);
  assert.equal(repo.listNames(second).length, 0);
  assert.equal(repo.countAccounts(second), 0);
  assert.equal(repo.listNames(first).length, nameCount);
  assert.equal(repo.countAccounts(first), 1);
});

test('547 待识别画师不进抓取集合，自动识别不改状态，人工确认后转正常', (t) => {
  const { repo } = identityFixture(t);
  const artistId = repo.createArtist();
  assert.equal(repo.getArtist(artistId).status, 'pending_identity');
  assert.equal(repo.getFetchScope(artistId), null);

  autoAssociate(repo, { artistId, platform: 'p', accountUid: 'p-1', evidence: STRONG });
  assert.equal(repo.getArtist(artistId).status, 'pending_identity');
  assert.equal(repo.getFetchScope(artistId), null);

  confirmArtist(repo, artistId);
  assert.equal(repo.getArtist(artistId).status, 'confirmed');
  assert.notEqual(repo.getFetchScope(artistId), null);
});

test('551 同一画师同一平台多账号并存且统一管理', (t) => {
  const { repo } = identityFixture(t);
  const artistId = registerArtist(repo);
  writeBinding(repo, { artistId, platform: 'p', accountUid: 'p-1', displayName: 'P1' });
  writeBinding(repo, { artistId, platform: 'p', accountUid: 'p-2', displayName: 'P2' });
  assert.equal(repo.listAccounts(artistId).length, 2);

  const row = listArtistPanel(repo).artists.find((item) => item.artistId === artistId);
  assert.equal(row.accounts.length, 2);
  assert.notEqual(repo.getFetchScope(artistId), null);
  assert.throws(() => repo.addAccount({ artistId, platform: 'p', accountUid: 'p-1' }));
});

test('553 新增同平台账号补扫该账号全部历史，不受画师边界截断', (t) => {
  const { repo, db } = identityFixture(t);
  const artistId = registerArtist(repo);
  const first = writeBinding(repo, { artistId, platform: 'p', accountUid: 'p-1' });
  repo.setAccountFirstFullDone(first.account.id, 1);

  const second = writeBinding(repo, { artistId, platform: 'p', accountUid: 'p-2' });
  assert.equal(repo.getAccount(second.account.id).first_full_done, 0);
  assert.equal(repo.getAccount(first.account.id).first_full_done, 1);

  for (const table of ['artist', 'account', 'artist_fetch_scope']) {
    const names = db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name);
    assert.equal(names.filter((c) => /dpy|boundary|marker/i.test(c)).length, 0, table);
  }
});

test('556 平台账号改名不改绑定，显示名按命名优先级重算且旧名保留', (t) => {
  const { repo } = identityFixture(t);
  const artistId = registerArtist(repo);
  const bound = writeBinding(repo, {
    artistId,
    platform: 'p',
    accountUid: 'p-1',
    displayName: '旧名',
  });

  const renamed = renamePlatformAccount(repo, bound.account.id, '新名');
  assert.equal(renamed.account.account_uid, 'p-1');
  assert.equal(renamed.account.artist_id, artistId);
  assert.equal(renamed.account.display_name, '新名');
  assert.equal(renamed.standardName, '新名');
  assert.deepEqual(searchArtists(repo, '旧名').map((r) => r.artistId), [artistId]);
  assert.equal(repo.listAccounts(artistId).length, 1);
});

test('557 永久注销只产生待确认提示，归档需用户确认且未确认期间保留绑定', (t) => {
  const { repo } = identityFixture(t);
  const artistId = registerArtist(repo);
  const bound = writeBinding(repo, { artistId, platform: 'p', accountUid: 'p-1' });

  const pending = requestArchive(repo, bound.account.id);
  assert.equal(pending.account.status, 'pending_archive');
  assert.equal(repo.getAccount(bound.account.id).status, 'pending_archive');

  assert.throws(() => archiveAccount(repo, bound.account.id), /archive_requires_confirmation/);
  assert.equal(repo.getAccount(bound.account.id).status, 'pending_archive');
  assert.equal(repo.getAccount(bound.account.id).artist_id, artistId);

  const archived = archiveAccount(repo, bound.account.id, { confirmed: true });
  assert.equal(archived.account.status, 'archived');
  assert.equal(repo.listEvents('archive_confirmed').length, 1);
});

test('558 账号待确认状态随画师行显示，不落独立页面', (t) => {
  const { repo } = identityFixture(t);
  const artistId = registerArtist(repo);
  const bound = writeBinding(repo, { artistId, platform: 'p', accountUid: 'p-1' });
  requestArchive(repo, bound.account.id);

  const row = listArtistPanel(repo).artists.find((item) => item.artistId === artistId);
  assert.equal(row.pendingArchive, true);
  assert.equal(row.accounts[0].status, 'pending_archive');
  assert.equal(createIdentityRoutes({ repo }).filter((r) => /pending|archive/i.test(r.path)).length, 0);
});

// R08：559 用多账号画师，归档其一后仍有有效账号 → 保持已确认且仍在集合；恢复后不新建身份。
test('559 恢复后自动取消归档、回到原画师、纳入抓取且不新建身份', (t) => {
  const { repo } = identityFixture(t);
  const artistId = registerArtist(repo);
  const first = writeBinding(repo, { artistId, platform: 'p', accountUid: 'p-1' });
  writeBinding(repo, { artistId, platform: 'p', accountUid: 'p-2' });
  archiveAccount(repo, first.account.id, { confirmed: true });
  assert.equal(repo.getArtist(artistId).status, 'confirmed');
  assert.notEqual(repo.getFetchScope(artistId), null);

  const before = repo.listArtists().length;
  const restored = restoreAccount(repo, first.account.id);
  assert.equal(restored.account.status, 'active');
  assert.equal(restored.account.artist_id, artistId);
  assert.equal(repo.listArtists().length, before);
  assert.notEqual(repo.getFetchScope(artistId), null);
});

// R08 / 裁定七：归零 → 归档 → 恢复，画师回 confirmed 并入集合；账号级标记重置；不重复加 scope。
test('561 恢复按有效账号数重算画师状态并重置账号级全量标记', (t) => {
  const { repo, db } = identityFixture(t);
  const artistId = registerArtist(repo);
  const bound = writeBinding(repo, { artistId, platform: 'p', accountUid: 'p-1' });
  repo.setAccountFirstFullDone(bound.account.id, 1);
  archiveAccount(repo, bound.account.id, { confirmed: true });
  assert.equal(repo.getArtist(artistId).status, 'pending_identity');
  assert.equal(repo.getFetchScope(artistId), null);

  restoreAccount(repo, bound.account.id);
  assert.equal(repo.getAccount(bound.account.id).first_full_done, 0);
  assert.equal(repo.getArtist(artistId).status, 'confirmed');
  assert.notEqual(repo.getFetchScope(artistId), null);
  const scopeRows = () =>
    db.prepare('SELECT COUNT(*) AS n FROM artist_fetch_scope WHERE artist_id = ?').get(artistId).n;
  assert.equal(scopeRows(), 1);
  restoreAccount(repo, bound.account.id);
  assert.equal(scopeRows(), 1);
});

// R05：四条读路径键集一致、证据恒为已解码数组；幂等人工绑定返回同一形状。
test('账号四读路径键集一致且证据恒为数组', (t) => {
  const { repo } = identityFixture(t);
  const artistId = repo.createArtist();
  const bound = writeBinding(repo, { artistId, platform: 'p', accountUid: 'p-1', displayName: '甲' });
  const id = bound.account.id;
  const keys = (o) => Object.keys(o).sort();
  const viaGet = repo.getAccount(id);
  const viaList = repo.listAccounts(artistId)[0];
  const viaAll = repo.listAllAccounts()[0];
  const viaKey = repo.listAccountsByPlatformUid('p', 'p-1')[0];
  assert.deepEqual(keys(viaGet), keys(viaList));
  assert.deepEqual(keys(viaGet), keys(viaAll));
  assert.deepEqual(keys(viaGet), keys(viaKey));
  for (const row of [viaGet, viaList, viaAll, viaKey]) {
    assert.ok(Array.isArray(row.bindingEvidence));
  }
  const idem = writeBinding(repo, { artistId, platform: 'p', accountUid: 'p-1', displayName: '甲' });
  assert.equal(idem.created, false);
  assert.ok(Array.isArray(idem.account.bindingEvidence));
});

// R08：三出口归零后回待识别、移出集合、画师行仍在。
test('解绑归零后回待识别且画师行保留', (t) => {
  const { repo } = identityFixture(t);
  const artistId = registerArtist(repo);
  const bound = writeBinding(repo, { artistId, platform: 'p', accountUid: 'p-1' });
  unbindAccount(repo, bound.account.id);
  assert.equal(repo.getArtist(artistId).status, 'pending_identity');
  assert.equal(repo.getFetchScope(artistId), null);
  assert.notEqual(repo.getArtist(artistId), null);
});

// R08：自动绑定 + 待识别 + 解绑一个账号后仍待识别。
test('自动绑定待识别画师解绑其一后仍待识别', (t) => {
  const { repo } = identityFixture(t);
  const artistId = repo.createArtist();
  const first = autoAssociate(repo, { artistId, platform: 'p', accountUid: 'a-1', evidence: STRONG });
  autoAssociate(repo, { artistId, platform: 'p', accountUid: 'a-2', evidence: STRONG });
  assert.equal(repo.getArtist(artistId).status, 'pending_identity');
  unbindAccount(repo, first.account.id);
  assert.equal(repo.getArtist(artistId).status, 'pending_identity');
  assert.equal(repo.getFetchScope(artistId), null);
  assert.equal(repo.countAccounts(artistId), 1);
});
