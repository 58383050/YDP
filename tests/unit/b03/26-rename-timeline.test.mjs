// seq 26 / G-CAND-31：保留各平台画师已知名/历史别名收集、改名记录及前端悬停展示能力。
// 原件明确「悬停仅显示已知其他名称，不断言悬停展示每次改名的时间/证据」——因此：
//   · 悬停内容（hoverNames）保持只有名称，不加时间（e2e row-state.spec.js 同条反例亦断言不含改名时间）；
//   · 改名时间作为持久审计事实单独读回（nameHistory），不新建表、不由前端补时间。
import test from 'node:test';
import assert from 'node:assert/strict';
import { identityFixture, seedBinding } from '../../integration/identity/_fixture.js';
import {
  applyArtistNames,
  hoverNames,
  nameHistory,
  renameArtist,
} from '../../../src/server/identity/names.js';

test('26 改名后旧标准名转曾用名，并留下带时间的改名审计（不新建表）', (t) => {
  const { repo } = identityFixture(t);
  const artistId = repo.createArtist();
  applyArtistNames(repo, artistId, { y: '旧名' });
  assert.equal(repo.currentName(artistId), '旧名');

  renameArtist(repo, artistId, '新名');
  assert.equal(repo.currentName(artistId), '新名');
  const former = repo.listNames(artistId).filter((row) => row.kind === 'former');
  assert.deepEqual(former.map((row) => row.name), ['旧名'], '旧名保留为曾用名，不删除');

  const events = repo.listEvents('artist_renamed');
  assert.equal(events.length, 1);
  assert.equal(events[0].subject, `artist:${artistId}`);
  assert.equal(events[0].detail, '旧名');
  assert.match(events[0].at, /^\d{4}-\d{2}-\d{2}T/, '审计时间由事件表落库');

  const history = nameHistory(repo, artistId);
  const entry = history.find((row) => row.name === '旧名');
  assert.deepEqual(entry, { id: entry.id, name: '旧名', kind: 'former', at: events[0].at, isFalsified: false });
  assert.equal(history.some((row) => row.kind === 'current'), false, '当前标准名不进历史读面');
});

test('26 悬停仍只给名称：曾用名＋其他平台名，不含时间字段', (t) => {
  const { repo } = identityFixture(t);
  const artistId = repo.createArtist();
  applyArtistNames(repo, artistId, { y: '旧名' });
  renameArtist(repo, artistId, '新名');
  seedBinding(repo, { artistId, platform: 'p', accountUid: 'p-1', displayName: 'P站名' });

  repo.addName({ artistId, name: '别名', kind: 'alias', source: 'manual' });
  const hover = hoverNames(repo, artistId);
  assert.deepEqual(hover, { formerNames: ['旧名'], aliases: ['别名'], platformNames: ['P站名'] });
  // 反向断言：悬停载荷里没有任何时间/证据字段（G-CAND-31 原文限定）
  assert.deepEqual(Object.keys(hover).sort(), ['aliases', 'formerNames', 'platformNames']);
});

test('26 别名没有改名审计时时间为未知（null），不补造时间', (t) => {
  const { repo } = identityFixture(t);
  const artistId = repo.createArtist();
  applyArtistNames(repo, artistId, { y: '当前名' });
  const aliasId = repo.addName({ artistId, name: '手工别名', kind: 'alias', source: 'manual' });

  const history = nameHistory(repo, artistId);
  const entry = history.find((row) => row.id === aliasId);
  assert.equal(entry.at, null, '没有持久审计时间即未知');
  assert.equal(entry.kind, 'alias');
});

test('26 多次改名：每条曾用名各自对应一次改离时刻，顺序按名称行', (t) => {
  const { repo } = identityFixture(t);
  const artistId = repo.createArtist();
  applyArtistNames(repo, artistId, { y: '名字一' });
  renameArtist(repo, artistId, '名字二');
  renameArtist(repo, artistId, '名字三');

  const events = repo.listEvents('artist_renamed');
  assert.deepEqual(events.map((event) => event.detail), ['名字一', '名字二']);
  const history = nameHistory(repo, artistId);
  assert.deepEqual(history.map((row) => row.name), ['名字一', '名字二']);
  assert.deepEqual(history.map((row) => row.at), events.map((event) => event.at));
  assert.equal(repo.currentName(artistId), '名字三');
});
