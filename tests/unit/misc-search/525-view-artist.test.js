import test from 'node:test';
import assert from 'node:assert/strict';
import { createResultView } from '../../../src/server/misc-search/view.js';

// 525：结果页的「查看画师」判定只认稳定身份（来源平台 + 画师稳定 ID），
// 由 identity 域既有读面回答「是否已登记」。不得按重名、父目录名定位。
function identityStub({ accounts = [], conflicts = [], names = {} } = {}) {
  const lookups = [];
  return {
    lookups,
    listAccountsByPlatformUid(platform, accountUid) {
      lookups.push([platform, accountUid]);
      return accounts.filter((a) => a.platform === platform && a.account_uid === accountUid);
    },
    listConflictRows({ platform, accountUid }) {
      return conflicts.filter((c) => c.platform === platform && c.accountUid === accountUid);
    },
    currentName(artistId) {
      return names[artistId] ?? null;
    },
  };
}

const verified = (relPath, artistId, artistName, source = 'yande') => ({
  relPath,
  status: 'verified',
  verifiedSourceId: source,
  verifiedArtist: { id: artistId, name: artistName },
  originalUrl: `https://yande.re/post/show/${relPath}`,
});

test('525 已登记：按来源稳定 ID 命中现有画师，返回可查看的画师身份', () => {
  const identity = identityStub({
    accounts: [{ platform: 'Y', account_uid: 'a1', artist_id: 7, display_name: '库内名' }],
    names: { 7: '标准名' },
  });
  const view = createResultView({ identityRepo: identity });

  const result = view.viewOf([verified('i1', 'a1', 'Artist A')]);
  assert.equal(result.groups.length, 1);
  assert.deepEqual(result.groups[0].viewArtist, {
    state: 'registered',
    artistId: 7,
    name: '标准名',
    platform: 'Y',
    accountUid: 'a1',
  });
  assert.deepEqual(identity.lookups, [['Y', 'a1']], '只按稳定身份查，不按名称');
});

test('525 未登记：可信但库内无该身份，只给出单画师核实流程的候选', () => {
  const identity = identityStub();
  const view = createResultView({ identityRepo: identity });

  const result = view.viewOf([verified('i1', 'a9', 'Artist New')]);
  assert.equal(result.groups[0].viewArtist.state, 'unregistered');
  assert.equal(result.groups[0].viewArtist.artistId, undefined, '未登记不得凭空给出库内画师 ID');
  assert.deepEqual(result.groups[0].viewArtist.artist, { id: 'a9', name: 'Artist New' });
  assert.equal(result.groups[0].viewArtist.platform, 'Y');
  assert.equal(result.groups[0].viewArtist.accountUid, 'a9');
});

test('525 冲突：同一稳定身份被绑定到多个画师时判 disputed，不指认任何一个', () => {
  const identity = identityStub({
    accounts: [
      { platform: 'Y', account_uid: 'a1', artist_id: 7, display_name: 'A' },
      { platform: 'Y', account_uid: 'a1', artist_id: 8, display_name: 'B' },
    ],
    conflicts: [{ platform: 'Y', accountUid: 'a1', members: [{ artist_id: 7 }, { artist_id: 8 }] }],
  });
  const view = createResultView({ identityRepo: identity });

  const result = view.viewOf([verified('i1', 'a1', 'Artist A')]);
  assert.equal(result.groups[0].viewArtist.state, 'disputed');
  assert.equal(result.groups[0].viewArtist.artistId, undefined);
});

test('525 同组证据指向多个稳定身份时判 disputed，不挑一个当答案', () => {
  const identity = identityStub();
  const view = createResultView({ identityRepo: identity });

  const result = view.viewOf([
    verified('i1', 'a1', 'Artist A'),
    { ...verified('i2', 'a2', 'Artist B'), verifiedSourceId: 'saucenao' },
  ]);
  // groupByArtist 以画师 ID 分组；两个 ID 各成一组，各自的判定互不影响。
  assert.equal(result.groups.length, 2);
  const saucenao = result.groups.find((g) => g.images[0].verifiedSourceId === 'saucenao');
  assert.equal(saucenao.viewArtist.state, 'unregistered', '无稳定平台映射的来源不得冒充已登记');
  assert.equal(saucenao.viewArtist.platform, null);
  assert.deepEqual(identity.lookups, [['Y', 'a1']], '无平台映射不查身份');
});

test('525 未核实记录不进画师组，也不给「查看画师」入口', () => {
  const identity = identityStub();
  const view = createResultView({ identityRepo: identity });

  const result = view.viewOf([
    { relPath: 'u1', status: 'no_match' },
    { relPath: 'c1', status: 'conflict' },
    { relPath: 'f1', status: 'failed' },
  ]);
  assert.deepEqual(result.groups, []);
  assert.deepEqual(result.unknown.map((r) => r.relPath), ['u1']);
  assert.deepEqual(result.conflict.map((r) => r.relPath), ['c1']);
  assert.deepEqual(result.failed.map((r) => r.relPath), ['f1']);
  for (const record of [...result.unknown, ...result.conflict, ...result.failed]) {
    assert.equal(Object.hasOwn(record, 'viewArtist'), false);
  }
  assert.deepEqual(identity.lookups, []);
});

test('525 重名不合并、不定位：两个同名不同稳定 ID 的画师各自判定', () => {
  const identity = identityStub({
    accounts: [{ platform: 'Y', account_uid: 'a1', artist_id: 7, display_name: '同名' }],
    names: { 7: '同名' },
  });
  const view = createResultView({ identityRepo: identity });

  const result = view.viewOf([
    verified('i1', 'a1', '同名'),
    verified('i2', 'a2', '同名'),
  ]);
  assert.deepEqual(result.groups.map((g) => g.artist.id), ['a1', 'a2']);
  assert.equal(result.groups[0].viewArtist.state, 'registered');
  assert.equal(result.groups[1].viewArtist.state, 'unregistered');
  assert.deepEqual(identity.lookups, [['Y', 'a1'], ['Y', 'a2']], '每个 ID 各查一次，不按名称合并');
});

test('525 跨来源不合并：不同来源的相同 ID 数值各成一组，不当作同一画师', () => {
  const identity = identityStub({
    accounts: [{ platform: 'Y', account_uid: 'a1', artist_id: 7, display_name: '库内' }],
    names: { 7: '库内' },
  });
  const view = createResultView({ identityRepo: identity });

  const result = view.viewOf([
    verified('i1', 'a1', 'Artist A', 'yande'),
    verified('i2', 'a1', 'Artist A', 'saucenao'),
  ]);
  assert.equal(result.groups.length, 2, '跨来源同 ID 数值不得合并成一组');
  assert.deepEqual(result.groups.map((group) => group.images[0].relPath), ['i1', 'i2']);
  assert.equal(result.groups[0].viewArtist.state, 'registered');
  assert.equal(result.groups[1].viewArtist.state, 'unregistered', '算法来源的同 ID 不冒充已登记');
});
