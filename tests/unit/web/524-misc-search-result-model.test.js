// B09 第三段 seq 524（G-CAND-545）：结果页四区渲染数据。
// 只重排服务端返回的事实：已核实画师分组、未知、冲突、失败各自独立；数量只取返回载荷。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { resultZones, zoneTotals } from '../../../src/web/misc-search/result-model.js';
import { thumbUrlOf } from '../../../src/web/misc-search/misc-search-api.js';

function record(imageId, status, extra = {}) {
  return {
    imageId,
    ordinal: imageId,
    relPath: `sub/${imageId}.jpg`,
    sha256: `sha-${imageId}`,
    status,
    verifiedSourceId: null,
    verifiedArtist: null,
    originalUrl: null,
    failureReason: null,
    attempts: [],
    notQueried: [],
    ...extra,
  };
}

function payload() {
  const verifiedA = record(1, 'verified', {
    verifiedSourceId: 'yande',
    verifiedArtist: { id: '501', name: '画师甲' },
    originalUrl: 'post/501',
    attempts: [
      { sourceId: 'yande', status: 'ok', reason: null, candidates: [], verdict: 'verified' },
    ],
    notQueried: [
      { sourceId: 'iqdb', reason: 'stopped_after_verified' },
      { sourceId: 'saucenao', reason: 'stopped_after_verified' },
    ],
  });
  const verifiedB = record(2, 'verified', {
    verifiedSourceId: 'yande',
    verifiedArtist: { id: '501', name: '画师甲' },
    originalUrl: 'post/502',
    attempts: [
      { sourceId: 'yande', status: 'ok', reason: null, candidates: [], verdict: 'verified' },
    ],
    notQueried: [
      { sourceId: 'iqdb', reason: 'stopped_after_verified' },
      { sourceId: 'saucenao', reason: 'stopped_after_verified' },
    ],
  });
  return {
    batchId: 7,
    status: 'open',
    root: 'D:/misc',
    counts: { pending: 0, no_match: 1, conflict: 1, failed: 1, verified: 2 },
    groups: [
      {
        key: 'yande|501',
        artist: { id: '501', name: '画师甲' },
        images: [verifiedA, verifiedB],
        viewArtist: { state: 'registered', artistId: 12, name: '画师甲', platform: 'Y', accountUid: '501' },
      },
    ],
    unknown: [record(3, 'no_match', {
      attempts: [
        { sourceId: 'yande', status: 'ok', reason: null, candidates: [], verdict: 'none' },
        { sourceId: 'iqdb', status: 'ok', reason: null, candidates: [], verdict: 'none' },
        { sourceId: 'saucenao', status: 'ok', reason: null, candidates: [], verdict: 'none' },
      ],
    })],
    conflict: [record(4, 'conflict', {
      attempts: [
        { sourceId: 'yande', status: 'ok', reason: null, candidates: [], verdict: 'conflict' },
      ],
      notQueried: [{ sourceId: 'iqdb', reason: 'stopped_after_verified' }],
    })],
    failed: [record(5, 'failed', {
      failureReason: 'timeout',
      attempts: [
        { sourceId: 'yande', status: 'timeout', reason: null, candidates: [], verdict: 'none' },
      ],
      notQueried: [{ sourceId: 'iqdb', reason: 'stopped_after_verified' }],
    })],
  };
}

test('524 四区互斥独立：已核实分组不进未知/冲突/失败，反之亦然', () => {
  const zones = resultZones(payload());
  const ids = (rows) => rows.map((row) => row.imageId);
  assert.deepEqual(ids(zones.groups.flatMap((group) => group.images)), [1, 2]);
  assert.deepEqual(ids(zones.unknown), [3]);
  assert.deepEqual(ids(zones.conflict), [4]);
  assert.deepEqual(ids(zones.failed), [5]);
});

test('524 分组数量只取返回载荷：组内 images.length，区总数取 counts', () => {
  const data = payload();
  const zones = resultZones(data);
  assert.equal(zones.groups[0].count, 2);
  assert.equal(zones.groups[0].name, '画师甲');
  assert.deepEqual(zoneTotals(data), { verified: 2, pending: 0, unknown: 1, conflict: 1, failed: 1 });
});

test('524 逐图证据按来源返回顺序呈现：已查询在前、未查询带原因，链接只取 originalUrl', () => {
  const zones = resultZones(payload());
  const conflictRow = zones.conflict[0];
  // 三站各占一行：未查询来源不省略，未被编排触及的来源如实标 absent。
  assert.deepEqual(conflictRow.sources.map((source) => source.label), ['Yande.re', 'IQDB', 'SauceNAO']);
  assert.equal(conflictRow.sources[0].state, 'queried');
  assert.equal(conflictRow.sources[0].verdictLabel, '冲突');
  assert.equal(conflictRow.sources[1].state, 'not_queried');
  assert.equal(conflictRow.sources[1].reasonLabel, '已核实原创，停止后续查询');
  assert.equal(conflictRow.sources[2].state, 'absent');
  assert.equal(conflictRow.relPath, 'sub/4.jpg');
  assert.equal(conflictRow.statusLabel, '候选冲突');

  const verifiedRow = zones.groups[0].images[0];
  assert.equal(verifiedRow.trustedUrl, 'post/501');
  assert.equal(verifiedRow.sources.length, 3, '三个来源各占一条状态，不省略未查询来源');
  assert.deepEqual(verifiedRow.sources.map((source) => source.state), ['queried', 'not_queried', 'not_queried']);
});

test('524 只有已核实分组带「查看画师」动作；未核实区行不携带任何画师动作', () => {
  const zones = resultZones(payload());
  assert.equal(zones.groups[0].action.state, 'registered');
  for (const row of [...zones.unknown, ...zones.conflict, ...zones.failed]) {
    assert.equal('action' in row, false);
  }
});

test('524 状态与原因只经一张词表：limited/deadline_exceeded/not_connected 不直出英文', () => {
  const row = record(6, 'failed', {
    failureReason: 'not_connected',
    attempts: [
      { sourceId: 'yande', status: 'limited', reason: 'rate_limited', candidates: [], verdict: 'none' },
      { sourceId: 'iqdb', status: 'timeout', reason: 'deadline_exceeded', candidates: [], verdict: 'none' },
    ],
  });
  const zones = resultZones({ groups: [], unknown: [], conflict: [], failed: [row], counts: {} });
  const failedRow = zones.failed[0];
  assert.equal(failedRow.failureLabel, '未接入');
  assert.deepEqual(failedRow.sources.map((source) => source.statusLabel), ['受限', '超时', '']);
  assert.deepEqual(failedRow.sources.slice(0, 2).map((source) => source.reasonLabel), ['来源限流', '查询超时']);
  assert.equal(failedRow.sources[2].state, 'absent');
});

test('524 候选数组逐条可读：来源站、候选链接、作者候选与冲突标记都来自真实载荷', () => {
  const row = record(7, 'conflict', {
    attempts: [
      {
        sourceId: 'yande',
        status: 'ok',
        reason: null,
        verdict: 'conflict',
        candidates: [
          { kind: 'original', workUrl: 'https://yande.re/post/show/1', originalUrl: 'https://a.example/1', artist: { id: 'a1', name: '甲' } },
          { kind: 'reprint', workUrl: 'https://yande.re/post/show/2', originalUrl: null, artist: { id: 'a2', name: '乙' } },
        ],
      },
    ],
  });
  const zones = resultZones({ groups: [], unknown: [], conflict: [row], failed: [], counts: {} });
  const conflictRow = zones.conflict[0];

  assert.deepEqual(conflictRow.candidates.map((candidate) => candidate.conflict), [true, true], '冲突标记只来自服务端 verdict');
  assert.deepEqual(conflictRow.candidates.map((candidate) => [candidate.sourceId, candidate.sourceLabel]), [
    ['yande', 'Yande.re'],
    ['yande', 'Yande.re'],
  ]);
  assert.deepEqual(conflictRow.candidates.map((candidate) => candidate.workUrl), [
    'https://yande.re/post/show/1',
    'https://yande.re/post/show/2',
  ]);
  assert.deepEqual(conflictRow.candidates.map((candidate) => [candidate.artistId, candidate.artistName]), [
    ['a1', '甲'],
    ['a2', '乙'],
  ]);
  assert.deepEqual(conflictRow.candidates.map((candidate) => candidate.kindLabel), ['原创', '转载']);
  assert.equal(conflictRow.verifyAction.label, '进入既有核实');
  assert.deepEqual(conflictRow.verifyAction.target, { kind: 'artist-search', term: '甲' });
});

test('524 未核实区都有进入既有核实的入口；没有候选作者时只开空检索，不预设身份', () => {
  const zones = resultZones({
    groups: [],
    unknown: [record(8, 'no_match')],
    conflict: [record(9, 'conflict')],
    failed: [record(10, 'failed', { failureReason: 'timeout' })],
    counts: {},
  });
  assert.deepEqual(zones.unknown[0].verifyAction.target, { kind: 'artist-search', term: '' });
  assert.deepEqual(zones.conflict[0].verifyAction.target, { kind: 'artist-search', term: '' });
  assert.deepEqual(zones.failed[0].verifyAction.target, { kind: 'artist-search', term: '' });
  assert.match(zones.unknown[0].verifyAction.hint, /人工确认/);
  assert.equal('artistId' in zones.unknown[0].verifyAction.target, false);
});

test('524 分组键带来源限定：同 ID 两来源在页面 key 互异', () => {
  const groupOf = (sourceId, imageId) => ({
    key: `${sourceId}|dup`,
    artist: { id: 'dup', name: '同名' },
    images: [record(imageId, 'verified', {
      verifiedSourceId: sourceId,
      verifiedArtist: { id: 'dup', name: '同名' },
      originalUrl: `post/${imageId}`,
    })],
    viewArtist: { state: 'unregistered', platform: null, accountUid: null, artist: { id: 'dup', name: '同名' } },
  });
  const zones = resultZones({
    groups: [groupOf('yande', 11), groupOf('saucenao', 12)],
    unknown: [], conflict: [], failed: [], counts: { verified: 2 },
  });

  assert.equal(zones.groups.length, 2);
  assert.deepEqual(zones.groups.map((group) => group.rowKey), ['yande|dup', 'saucenao|dup']);
  assert.equal(new Set(zones.groups.map((group) => group.rowKey)).size, 2, 'Vue key 全页唯一');
});

test('524 缩略图地址只由 batch+image 定位：同源相对路径，无外链', () => {
  assert.equal(thumbUrlOf(9, 42), '/api/misc-search/batches/9/images/42/thumb');
  assert.equal(thumbUrlOf('9', '42'), '/api/misc-search/batches/9/images/42/thumb');
  assert.doesNotMatch(thumbUrlOf(9, 42), /^https?:/);
});

test('524 详情模板真正读候选数组：逐条渲染来源/链接/作者，不是只读长度', () => {
  const detail = fs.readFileSync(
    new URL('../../../src/web/misc-search/MiscImageDetail.vue', import.meta.url),
    'utf8',
  );
  const list = fs.readFileSync(
    new URL('../../../src/web/misc-search/MiscCandidateList.vue', import.meta.url),
    'utf8',
  );
  assert.match(detail, /:candidates="source\.candidates"/, '详情把每站候选数组交给候选列表');
  assert.match(list, /v-for="\(candidate, index\) in candidates"/, '候选列表逐条渲染，不是只读长度');
  assert.match(list, /candidate\.sourceLabel/);
  assert.match(list, /candidate\.workUrl/);
  assert.match(list, /candidate\.artistName/);
  assert.match(list, /candidate\.originalUrl/);
});

test('524 详情来源行的候选与页面候选行同一形状：作者/来源/类型/冲突不丢', () => {
  const row = record(7, 'conflict', {
    attempts: [
      {
        sourceId: 'yande',
        status: 'ok',
        reason: null,
        verdict: 'conflict',
        candidates: [
          { kind: 'original', workUrl: 'https://yande.re/post/show/1', originalUrl: 'https://a.example/1', artist: { id: 'a1', name: '甲' } },
          { kind: 'reprint', workUrl: 'https://yande.re/post/show/2', originalUrl: null, artist: { id: 'a2', name: '乙' } },
        ],
      },
    ],
  });
  const [conflictRow] = resultZones({ groups: [], unknown: [], conflict: [row], failed: [], counts: {} }).conflict;
  const [source] = conflictRow.sources;
  assert.deepEqual(source.candidates.map((candidate) => candidate.sourceLabel), ['Yande.re', 'Yande.re']);
  assert.deepEqual(source.candidates.map((candidate) => candidate.kindLabel), ['原创', '转载']);
  assert.deepEqual(source.candidates.map((candidate) => candidate.artistName), ['甲', '乙']);
  assert.deepEqual(source.candidates.map((candidate) => candidate.artistId), ['a1', 'a2']);
  assert.deepEqual(source.candidates.map((candidate) => candidate.conflict), [true, true]);
  assert.deepEqual(source.candidates, conflictRow.candidates, '详情与页面候选行同一份摊平事实，不出现两套形状');
});
