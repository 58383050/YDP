import test from 'node:test';
import assert from 'node:assert/strict';
import { identityFixture } from './_fixture.js';
import {
  applyArtistNames,
  hoverNames,
  recomputeStandardName,
  searchArtists,
} from '../../../src/server/identity/names.js';
import {
  applyAccountChange,
  autoAssociate,
  confirmCandidate,
  writeBinding,
} from '../../../src/server/identity/binding.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';

function addAccount(repo, { artistId, platform, accountUid, displayName }) {
  return writeBinding(repo, { artistId, platform, accountUid, displayName }).account;
}

function registerActiveSource(db, source) {
  const priority = createPriorityResolver(db);
  priority.registerNewSource(source);
  db.prepare("UPDATE source_adapter SET state = 'active' WHERE source = ?").run(source);
  return priority;
}

test('562 新增首个 P 账号后持久主名按现行名称序写回', (t) => {
  const { repo } = identityFixture(t);
  const artistId = repo.createArtist();

  addAccount(repo, { artistId, platform: 'P', accountUid: 'p-first', displayName: 'P 主名' });

  assert.equal(repo.currentName(artistId), 'P 主名');
  assert.equal(repo.getArtist(artistId).status, 'confirmed');
});

test('562 人工旧主名下新增 D 账号仍按名称序重算，旧名保留检索', (t) => {
  const { repo } = identityFixture(t);
  const artistId = repo.createArtist();
  repo.setCurrentName(artistId, '人工旧主名', 'manual');

  addAccount(repo, { artistId, platform: 'P', accountUid: 'p-old', displayName: 'P 名' });
  addAccount(repo, { artistId, platform: 'D', accountUid: 'd-new', displayName: 'D 名' });

  assert.equal(repo.currentName(artistId), 'D 名');
  assert.deepEqual(searchArtists(repo, '人工旧主名').map((row) => row.artistId), [artistId]);
});

test('562 空画师依次新增 P/D/Y 账号，主名严格按现行名称序推进', (t) => {
  const { repo } = identityFixture(t);
  const artistId = repo.createArtist();

  addAccount(repo, { artistId, platform: 'P', accountUid: 'p-flow', displayName: 'P 名' });
  assert.equal(repo.currentName(artistId), 'P 名');
  addAccount(repo, { artistId, platform: 'D', accountUid: 'd-flow', displayName: 'D 名' });
  assert.equal(repo.currentName(artistId), 'D 名');
  addAccount(repo, { artistId, platform: 'Y', accountUid: 'y-flow', displayName: 'Y 名' });
  assert.equal(repo.currentName(artistId), 'Y 名');
});

test('562 已登记插位来源账号按动态名称序重算', (t) => {
  const { repo, db } = identityFixture(t);
  const priority = registerActiveSource(db, 'X');
  priority.reorder('name', ['Y', 'X', 'D', 'P']);
  const artistId = repo.createArtist();
  repo.setCurrentName(artistId, '人工旧主名', 'manual');

  addAccount(repo, { artistId, platform: 'X', accountUid: 'x-inserted', displayName: 'X 名' });

  assert.equal(repo.currentName(artistId), 'X 名');
});

test('562 候选确认与人工新增共用唯一重算入口，重复确认不重复建档', (t) => {
  const { repo } = identityFixture(t);
  const artistId = repo.createArtist();
  const queued = autoAssociate(repo, {
    artistId,
    platform: 'P',
    accountUid: 'p-candidate',
    displayName: '候选 P',
    evidence: [{ kind: 'weak_link' }],
  });
  assert.equal(queued.queued, true);

  const result = confirmCandidate(repo, queued.candidateId);
  assert.equal(result.account.artist_id, artistId);
  assert.equal(repo.currentName(artistId), '候选 P');
  assert.equal(repo.countAccounts(artistId), 1);
  assert.equal(repo.listArtists().length, 1);

  assert.throws(() => confirmCandidate(repo, queued.candidateId), /candidate_not_pending/);
  assert.equal(repo.countAccounts(artistId), 1);
  assert.equal(repo.listArtists().length, 1);
});

test('562 动态名称序下账号显示名更新仍由唯一重算入口生效', (t) => {
  const { repo, db } = identityFixture(t);
  const priority = registerActiveSource(db, 'X');
  priority.reorder('name', ['Y', 'X', 'D', 'P']);
  const artistId = repo.createArtist();
  const account = addAccount(repo, {
    artistId,
    platform: 'P',
    accountUid: 'p-rename',
    displayName: 'P 旧',
  });
  repo.setSourceName(artistId, 'X', 'X 名');

  applyAccountChange(repo, account.id, { displayName: 'P 新' });

  assert.equal(repo.currentName(artistId), 'X 名');
  assert.deepEqual(searchArtists(repo, 'P 旧').map((row) => row.artistId), [artistId]);
});

test('562 无有效来源名不编造主名，已证伪来源名不参与重算', (t) => {
  const { repo } = identityFixture(t);
  const artistId = repo.createArtist();

  addAccount(repo, { artistId, platform: 'D', accountUid: 'd-empty', displayName: '' });
  assert.equal(repo.currentName(artistId), null);

  repo.setSourceName(artistId, 'Y', '被证伪来源');
  const row = repo.listNames(artistId).find((name) => name.name === '被证伪来源');
  repo.setAliasFalsified(row.id, true);
  recomputeStandardName(repo, artistId);

  assert.equal(repo.currentName(artistId), null);
});

test('564 各站点用户名来自真实绑定并按名称平台优先级排序，历史名独立保留', (t) => {
  const { repo } = identityFixture(t);
  const artistId = repo.createArtist();
  applyArtistNames(repo, artistId, { y: 'Y 主名' });
  writeBinding(repo, { artistId, platform: 'P', accountUid: 'p-one', displayName: 'P-one' });
  writeBinding(repo, { artistId, platform: 'P', accountUid: 'p-two', displayName: 'P-two' });
  writeBinding(repo, { artistId, platform: 'D', accountUid: 'd-one', displayName: 'D 名' });
  repo.addName({ artistId, name: '历史旧名', kind: 'former', source: 'manual' });
  repo.addName({ artistId, name: '别名甲', kind: 'alias', source: 'manual' });

  const names = hoverNames(repo, artistId);

  assert.deepEqual(names.platformNames, ['D 名', 'P-one', 'P-two']);
  assert.deepEqual(names.formerNames, ['历史旧名']);
  assert.deepEqual(names.aliases, ['别名甲']);
  assert.deepEqual(searchArtists(repo, '历史旧名').map((row) => row.artistId), [artistId]);
});

test('564 名称序插位后各站点用户名按动态序输出，YWiki/Y 固定位置不变', (t) => {
  const { repo, db } = identityFixture(t);
  const priority = registerActiveSource(db, 'X');
  priority.reorder('name', ['Y', 'X', 'D', 'P']);
  const artistId = repo.createArtist();
  applyArtistNames(repo, artistId, { p: 'P 名', d: 'D 名', x: 'X 名' });
  writeBinding(repo, { artistId, platform: 'P', accountUid: 'p-order', displayName: 'P 名' });
  writeBinding(repo, { artistId, platform: 'D', accountUid: 'd-order', displayName: 'D 名' });
  writeBinding(repo, { artistId, platform: 'X', accountUid: 'x-order', displayName: 'X 名' });

  assert.deepEqual(hoverNames(repo, artistId).platformNames, ['X 名', 'D 名', 'P 名']);
});
