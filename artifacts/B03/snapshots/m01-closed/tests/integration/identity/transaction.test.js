// R06 / §6.3：名称域五个复合写入函数各自整体包进同一个 repo.transaction。
// 用临时库触发器注入「事件写失败 / 插名失败」，直接领域调用（不经 HTTP/路由层），
// 断言状态、scope、名称、当前名、审计同步回滚，无半写入。用例结束即 DROP TRIGGER。
import test from 'node:test';
import assert from 'node:assert/strict';
import { identityFixture } from './_fixture.js';
import { writeBinding } from '../../../src/server/identity/binding.js';
import {
  applyArtistNames,
  falsifyAlias,
  renameArtist,
  renamePlatformAccount,
  restoreAlias,
} from '../../../src/server/identity/names.js';
import { detectConflicts } from '../../../src/server/identity/conflicts.js';

const EVENT_TRIGGER = `CREATE TRIGGER fail_event BEFORE INSERT ON identity_event
BEGIN SELECT RAISE(ABORT, 'event_write_failed'); END;`;
const NAME_TRIGGER = `CREATE TRIGGER fail_name BEFORE INSERT ON artist_name
BEGIN SELECT RAISE(ABORT, 'name_insert_failed'); END;`;

const nameShape = (repo, artistId) => repo.listNames(artistId).map((r) => `${r.name}:${r.kind}`);

test('R06 事件写失败：writeBinding 的账号/状态/scope/事件/冲突全部回滚', (t) => {
  const { db, repo } = identityFixture(t);
  const artistId = repo.createArtist();
  const statusBefore = repo.getArtist(artistId).status;
  assert.equal(repo.listEvents().length, 0);

  db.exec(EVENT_TRIGGER);
  assert.throws(
    () => writeBinding(repo, { artistId, platform: 'p', accountUid: 'p-1', displayName: '甲' }),
    /event_write_failed/,
  );
  assert.equal(repo.countAccounts(artistId), 0);
  assert.equal(repo.getArtist(artistId).status, statusBefore);
  assert.equal(repo.getFetchScope(artistId), null);
  assert.equal(repo.listEvents().length, 0);
  assert.equal(detectConflicts(repo).length, 0);
  db.exec('DROP TRIGGER fail_event');
});

test('R06 插名失败：直接领域调用 renamePlatformAccount 名称/别名零残留', (t) => {
  const { db, repo } = identityFixture(t);
  const artistId = repo.createArtist();
  const accountId = repo.addAccount({
    artistId,
    platform: 'p',
    accountUid: 'p-1',
    displayName: '旧名',
    origin: 'manual',
  });
  const namesBefore = nameShape(repo, artistId);
  assert.equal(repo.listEvents().length, 0);

  db.exec(NAME_TRIGGER);
  assert.throws(() => renamePlatformAccount(repo, accountId, '新名'), /name_insert_failed/);
  assert.equal(repo.getAccount(accountId).display_name, '旧名');
  assert.deepEqual(nameShape(repo, artistId), namesBefore);
  assert.equal(repo.listEvents().length, 0);
  db.exec('DROP TRIGGER fail_name');
});

test('R06 事件写失败：直接领域调用 falsifyAlias 状态与审计同步回滚（不分裂）', (t) => {
  const { db, repo } = identityFixture(t);
  const artistId = repo.createArtist();
  const nameId = repo.addName({ artistId, name: '别名', kind: 'alias', source: 'manual' });
  const before = repo.getName(nameId).is_falsified;
  assert.equal(repo.listEvents().length, 0);

  db.exec(EVENT_TRIGGER);
  assert.throws(() => falsifyAlias(repo, nameId), /event_write_failed/);
  assert.equal(repo.getName(nameId).is_falsified, before);
  assert.equal(repo.listEvents('alias_falsified').length, 0);
  assert.equal(repo.listEvents().length, 0);
  db.exec('DROP TRIGGER fail_event');
});

test('R06 事件写失败：直接领域调用 restoreAlias 状态与审计同步回滚（不分裂）', (t) => {
  const { db, repo } = identityFixture(t);
  const artistId = repo.createArtist();
  const nameId = repo.addName({ artistId, name: '别名', kind: 'alias', source: 'manual' });
  falsifyAlias(repo, nameId);
  const before = repo.getName(nameId).is_falsified;
  assert.equal(before, 1);

  db.exec(EVENT_TRIGGER);
  assert.throws(() => restoreAlias(repo, nameId), /event_write_failed/);
  assert.equal(repo.getName(nameId).is_falsified, before);
  assert.equal(repo.listEvents('alias_restored').length, 0);
  db.exec('DROP TRIGGER fail_event');
});

test('R06 插名失败：直接领域调用 renameArtist 后 currentName 保持旧值、无半写入别名', (t) => {
  const { db, repo } = identityFixture(t);
  const artistId = repo.createArtist();
  repo.setCurrentName(artistId, '旧名', 'manual');
  const namesBefore = nameShape(repo, artistId);
  assert.equal(repo.currentName(artistId), '旧名');

  db.exec(NAME_TRIGGER);
  assert.throws(() => renameArtist(repo, artistId, '新名'), /name_insert_failed/);
  assert.equal(repo.currentName(artistId), '旧名');
  assert.deepEqual(nameShape(repo, artistId), namesBefore);
  db.exec('DROP TRIGGER fail_name');
});

test('R06 插名失败：直接领域调用 applyArtistNames 后 currentName 保持旧值、无半写入别名', (t) => {
  const { db, repo } = identityFixture(t);
  const artistId = repo.createArtist();
  repo.setCurrentName(artistId, '旧名', 'manual');
  const namesBefore = nameShape(repo, artistId);

  db.exec(NAME_TRIGGER);
  assert.throws(() => applyArtistNames(repo, artistId, { y: '新名' }), /name_insert_failed/);
  assert.equal(repo.currentName(artistId), '旧名');
  assert.deepEqual(nameShape(repo, artistId), namesBefore);
  db.exec('DROP TRIGGER fail_name');
});
