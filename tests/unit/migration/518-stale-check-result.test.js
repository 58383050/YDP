// B07 M3 seq 518 STALE_CHECK_RESULT：核查结果只在输入仍等于发出它的请求时展示，并写明核查对象。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { currentChecks, modeLabel } from '../../../src/web/settings/migration-model.js';
import { read, stripComments } from './_scan.js';

const request = { root: 'gallery', mode: 'copy', target: 'D:\\first' };
const checks = [{ request, report: { root: 'gallery', configured: { gallery: 'D:\\lib', package: '' }, ok: true } }];
const draft = (overrides) => ({
  gallery: { selected: true, mode: 'copy', target: 'D:\\first', ...overrides },
});
const current = { gallery: 'D:\\lib', package: '' };
const valid = (drafts, now = current) => currentChecks(checks, drafts, now);

test('518 任一根当前目录、目标、方式或勾选改动即失效，改回原输入才对应', () => {
  assert.equal(valid(draft()).length, 1);
  assert.equal(valid(draft({ target: ' D:\\first ' })).length, 1);
  assert.deepEqual(valid(draft({ target: 'D:\\second' })), []);
  assert.deepEqual(valid(draft({ mode: 'manual' })), []);
  assert.deepEqual(valid(draft({ selected: false })), []);
  assert.deepEqual(valid(draft(), { gallery: 'D:\\other', package: '' }), []);
  assert.deepEqual(valid(draft(), { gallery: 'D:\\lib', package: 'D:\\first' }), []);
});

test('518 面板只渲染仍有效的结果，写明目标与方式，失效时要求重新核查', () => {
  const panel = stripComments(read('src/web/settings/MigrationPanel.vue'));
  assert.match(panel, /v-for="\{ report \} in validChecks"/);
  assert.match(panel, /return currentChecks\(this\.checks, this\.drafts, this\.current\);/);
  assert.match(panel, /migration-report-target[\s\S]*report\.target[\s\S]*modeLabel\(report\.mode\)/);
  assert.match(panel, /migration-check-stale/);
  // 请求在途时改表单：结果带着发出时的请求入列，由同一判定过滤。
  assert.match(panel, /this\.checks\.push\(\{ request, report \}\)/);
  assert.match(modeLabel('manual'), /核验后切换/);
});
