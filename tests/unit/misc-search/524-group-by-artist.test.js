import test from 'node:test';
import assert from 'node:assert/strict';
import { groupByArtist } from '../../../src/server/misc-search/group-results.js';

const rec = (imageId, status, extra = {}) => ({ imageId, status, ...extra });
const artist = (id, name) => ({ id, name });

test('524 按已核实画师分组，数量只来自真实结果', () => {
  const records = [
    rec('i1', 'verified', { verifiedArtist: artist('a1', 'Artist A'), originalUrl: 'https://a.example/1' }),
    rec('i2', 'verified', { verifiedArtist: artist('a1', 'Artist A'), originalUrl: 'https://a.example/2' }),
    rec('i3', 'verified', { verifiedArtist: artist('a2', 'Artist B'), originalUrl: 'https://b.example/1' }),
    rec('i4', 'no_match'),
    rec('i5', 'failed'),
  ];
  const grouped = groupByArtist(records);
  assert.deepEqual(
    grouped.groups.map((group) => [group.artist.id, group.images.length]),
    [
      ['a1', 2],
      ['a2', 1],
    ],
  );
  assert.deepEqual(grouped.groups[0].images.map((image) => image.imageId), ['i1', 'i2']);
  assert.equal(grouped.unknown.length, 1);
  assert.equal(grouped.failed.length, 1);
  const total = grouped.groups.reduce((sum, group) => sum + group.images.length, 0)
    + grouped.unknown.length + grouped.conflict.length + grouped.failed.length;
  assert.equal(total, records.length, '每张图恰好落一个区，不得重复计数');
});

test('524 证据不足进 unknown，与服务失败 failed 分开', () => {
  const grouped = groupByArtist([
    rec('i1', 'no_match'),
    rec('i2', 'failed', { attempts: [{ sourceId: 'iqdb', status: 'limited' }] }),
    rec('i3', 'verified', { verifiedArtist: artist('a1', 'Artist A') }),
  ]);
  assert.deepEqual(grouped.unknown.map((image) => image.imageId), ['i1']);
  assert.deepEqual(grouped.failed.map((image) => image.imageId), ['i2']);
  assert.deepEqual(grouped.groups.map((group) => group.artist.id), ['a1']);
});

test('524 多候选冲突单列 conflict，不并入任何画师组', () => {
  const grouped = groupByArtist([
    rec('i1', 'conflict', { conflictingArtists: [artist('a1', 'Artist A'), artist('a2', 'Artist B')] }),
    rec('i2', 'verified', { verifiedArtist: artist('a2', 'Artist B') }),
  ]);
  assert.deepEqual(grouped.conflict.map((image) => image.imageId), ['i1']);
  assert.deepEqual(grouped.groups.map((group) => group.artist.id), ['a2']);
  assert.equal(grouped.groups[0].images.length, 1);
});

test('524 未核实记录不得凭猜测归组：无 verifiedArtist 一律不进画师组', () => {
  const grouped = groupByArtist([
    rec('i1', 'no_match', { parentFolder: 'some-artist' }),
    rec('i2', 'failed', { verifiedArtist: null }),
    rec('i3', 'verified', { verifiedArtist: artist('a1', 'Artist A') }),
  ]);
  assert.deepEqual(grouped.groups.map((group) => group.artist.id), ['a1']);
  assert.deepEqual(grouped.unknown.map((image) => image.imageId), ['i1']);
  assert.deepEqual(grouped.failed.map((image) => image.imageId), ['i2']);
});

test('524 分组不合并原创网址：同一画师各图保留各自证据', () => {
  const records = [
    rec('i1', 'verified', { verifiedArtist: artist('a1', 'Artist A'), originalUrl: 'https://a.example/1' }),
    rec('i2', 'verified', { verifiedArtist: artist('a1', 'Artist A'), originalUrl: 'https://a.example/2' }),
  ];
  const [group] = groupByArtist(records).groups;
  assert.deepEqual(group.images.map((image) => image.originalUrl), ['https://a.example/1', 'https://a.example/2']);
  assert.equal(Object.hasOwn(group, 'originalUrl'), false);
});

test('524 分组顺序稳定：按首次出现，不依赖字典序', () => {
  const grouped = groupByArtist([
    rec('i1', 'verified', { verifiedArtist: artist('z9', 'Zeta') }),
    rec('i2', 'verified', { verifiedArtist: artist('a1', 'Alpha') }),
    rec('i3', 'verified', { verifiedArtist: artist('z9', 'Zeta') }),
  ]);
  assert.deepEqual(grouped.groups.map((group) => group.artist.id), ['z9', 'a1']);
  assert.deepEqual(grouped.groups[0].images.map((image) => image.imageId), ['i1', 'i3']);
});

test('524 空输入返回空分区', () => {
  const grouped = groupByArtist([]);
  assert.deepEqual(grouped, { groups: [], pending: [], unknown: [], conflict: [], failed: [] });
});

test('524 同 ID 不同来源各自成组：组键带来源限定，不因裸 ID 相同而合并', () => {
  const grouped = groupByArtist([
    rec('i1', 'verified', { verifiedSourceId: 'yande', verifiedArtist: artist('dup', '同名') }),
    rec('i2', 'verified', { verifiedSourceId: 'saucenao', verifiedArtist: artist('dup', '同名') }),
  ]);
  assert.equal(grouped.groups.length, 2, '数值相同的 ID 不代表同一人');
  assert.deepEqual(grouped.groups.map((group) => group.key), ['yande|dup', 'saucenao|dup']);
  assert.deepEqual(grouped.groups.map((group) => group.images.map((image) => image.imageId)), [['i1'], ['i2']]);
});
