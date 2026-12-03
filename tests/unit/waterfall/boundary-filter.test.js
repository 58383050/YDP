// B05 M5 单元：DPY 边界筛选与合格补回突破（seq 755/756，GM-092/093 判据回原件）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  downloadFilterOf,
  applyDownloadFilter,
  applyBoundary,
} from '../../../src/server/waterfall/filter.js';
import { excludeDownloaded, onlyUndownloaded } from '../../../src/server/waterfall/filter.js';

const card = (workId, owned = null, present = null) => ({
  workId,
  artistId: 1,
  displaySource: 'Y',
  sources: [{ source: 'Y' }],
  tags: [],
  owned,
  present,
});

test('653 R-18 比较所有实际来源，且每次比较使用同一平台的日期', () => {
  const multiSource = { ...card('w1'), sources: [{ source: 'Y' }, { source: 'D' }] };
  const unrelated = { ...card('w2'), sources: [{ source: 'P' }] };
  const dates = { Y: { w1: 300 }, D: { w0: 200, w1: 100 } };
  const markers = { D: { boundaryWorkId: 'w0' } };
  const kept = applyBoundary([multiSource, unrelated], {
    markerOf: (_artistId, source) => markers[source],
    postedAtOfSource: ({ workId, source }) => dates[source]?.[workId],
    recoveryOf: () => false,
  });
  assert.deepEqual(kept, [unrelated]);
});

test('756 严格映射排除已下载、宽松映射只看未下载、其它不过滤', () => {
  const ownedPresent = card('w1', 1, 1);
  assert.equal(downloadFilterOf('strict'), excludeDownloaded);
  assert.equal(downloadFilterOf('lenient'), onlyUndownloaded);
  assert.equal(downloadFilterOf(null), null);
  assert.equal(downloadFilterOf('other'), null);
  const cards = [card('w1', 1, 1), card('w2', null, null)];
  assert.deepEqual(applyDownloadFilter(cards, { strict: 'strict' }).map((c) => c.workId), ['w2']);
  assert.deepEqual(applyDownloadFilter(cards, { strict: 'lenient' }).map((c) => c.workId), ['w2']);
  assert.deepEqual(applyDownloadFilter(cards, { strict: null }).map((c) => c.workId), ['w1', 'w2']);
});

test('755 无 marker→保留；seen→隐藏；非 seen→保留', () => {
  const markerOf = (artistId, platform) =>
    artistId === 1 && platform === 'Y' ? { artistId, platform, boundaryWorkId: 'w0' } : null;
  const postedAtOfSource = ({ workId, source }) => {
    const map = { w0: 100, w1: 50, w2: 150, w3: 100 };
    return source === 'Y' ? map[workId] ?? null : null;
  };
  const cards = [card('w1'), card('w2'), card('w3')];
  const kept = applyBoundary(cards, { markerOf, postedAtOfSource, recoveryOf: () => false });
  assert.deepEqual(kept.map((c) => c.workId), ['w2']); // w1 早于边界→seen 隐藏；w2 晚于边界→保留；w3 同日→seen 隐藏
});

test('755/756 合格补回突破历史边界（applyBoundary 的 recovery 侧）', () => {
  const markerOf = () => ({ artistId: 1, platform: 'Y', boundaryWorkId: 'w0' });
  const postedAtOfSource = ({ workId }) => ({ w0: 100, w1: 50 })[workId] ?? null;
  const cards = [card('w1')];
  const kept = applyBoundary(cards, { markerOf, postedAtOfSource, recoveryOf: (workId) => workId === 'w1' });
  assert.deepEqual(kept.map((c) => c.workId), ['w1']); // 合格补回突破 seen 隐藏
});
