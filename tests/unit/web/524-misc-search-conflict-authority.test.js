// B09 整改 r8（seq 524/525 / G545 第 2 段、G546）：冲突事实只有一处权威——服务端 judgeSourceResult
// 写在 attempt.verdict 上的判定；前端不得按候选作者重算，绑定冲突的候选画师 ID 必须有可见消费。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { imageRowOf } from '../../../src/web/misc-search/result-model.js';

const ROOT = new URL('../../../src/web/misc-search/', import.meta.url);

function attempt(verdict, candidates) {
  return { sourceId: 'yande', status: 'ok', reason: null, candidates, verdict };
}

function imageOf(status, attempts) {
  return {
    imageId: 1,
    relPath: 'a.png',
    sha256: 'h',
    status,
    verifiedSourceId: status === 'verified' ? 'yande' : null,
    verifiedArtist: status === 'verified' ? { id: 'A', name: 'A' } : null,
    originalUrl: null,
    failureReason: null,
    attempts,
    notQueried: [],
  };
}

const original = (id) => ({ kind: 'original', originalUrl: `https://x/${id}`, artist: { id, name: id } });
const repost = (id) => ({ kind: 'repost', workUrl: `https://w/${id}`, artist: { id, name: id } });

test('524 冲突单一权威：服务端判 verified 时前端不重算出冲突', () => {
  const row = imageRowOf(imageOf('verified', [attempt('verified', [original('A'), repost('B')])]));
  assert.deepEqual(
    row.candidates.map((item) => [item.artistId, item.conflict]),
    [['A', false], ['B', false]],
    '冲突由服务端 verdict 回答，前端只看它',
  );
});

test('524 冲突单一权威：服务端判 conflict 时逐条标冲突', () => {
  const row = imageRowOf(imageOf('conflict', [attempt('conflict', [original('A'), original('B')])]));
  assert.deepEqual(row.candidates.map((item) => [item.artistId, item.conflict]), [['A', true], ['B', true]]);
});

test('524 冲突单一权威：两个可核实作者但服务端给 verified，前端不另判', () => {
  const row = imageRowOf(imageOf('verified', [attempt('verified', [original('A'), original('B')])]));
  assert.deepEqual(
    row.candidates.map((item) => item.conflict),
    [false, false],
    '前端不按候选作者数推翻服务端结论',
  );
});

test('524 冲突文案：详情只在服务端判 conflict 时提示未指认', () => {
  const detail = fs.readFileSync(new URL('MiscImageDetail.vue', ROOT), 'utf8');
  assert.match(detail, /v-if="image\.status === 'conflict'"/, 'verified 图不得显示「未指认任何一位」');
});

test('524 绑定冲突可见：页面读取 target.candidates 并给出候选画师', () => {
  const page = fs.readFileSync(new URL('MiscSearchPage.vue', ROOT), 'utf8');
  assert.match(page, /action\.target\.candidates/, '绑定冲突候选 ID 必须有消费');
  const start = page.indexOf('    onViewArtist(group) {');
  const end = page.indexOf('    onVerify(image) {');
  assert.ok(start >= 0 && end > start, '页面仍保留 onViewArtist 方法');
  const methods = Function(`return ({${page.slice(start, end)}});`)();
  const vm = {
    openKeys: [],
    disputeNote: '',
    toggle(rowKey) { this.openKeys.push(rowKey); },
    openArtistTarget: () => Promise.resolve(true),
  };
  methods.onViewArtist.call(vm, { rowKey: 'yande|1', action: { target: { kind: 'evidence', candidates: [7, 9] } } });
  assert.match(vm.disputeNote, /#7/);
  assert.match(vm.disputeNote, /#9/);
  assert.deepEqual(vm.openKeys, ['yande|1']);
});
