// 701/692/698（二审 r6 §2「共灭」）：卡面角度与预览导航是两个问题、两个模块。
// 移走预览导航，卡面旋转仍独立运行；角度状态只登记在 rotation-model。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import * as rotation from '../../../src/web/waterfall/rotation-model.js';
import * as preview from '../../../src/web/waterfall/preview-model.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const sourceOf = (rel) => readFileSync(path.join(ROOT, rel), 'utf8');

test('701 角度接口只在 rotation-model：预览模型不持角度状态', () => {
  for (const name of ['rotationOf', 'rotate90', 'resetAngle']) {
    assert.equal(typeof rotation[name], 'function', `rotation-model 须导出 ${name}`);
    assert.equal(preview[name], undefined, `预览模型不得再出 ${name}`);
  }
  assert.equal(typeof preview.stepOf, 'function', '预览导航仍在 preview-model');
  assert.equal(sourceOf('src/web/waterfall/rotation-model.js').includes('@state-holder'), true);
  assert.equal(sourceOf('src/web/waterfall/preview-model.js').includes('Vue.observable'), false);
});

test('701 卡面角度消费方只认 rotation-model', () => {
  for (const [file, names] of [
    ['src/web/waterfall/CardActions.vue', ['rotate90']],
    ['src/web/waterfall/WaterfallMasonry.vue', ['rotationOf']],
  ]) {
    const src = sourceOf(file);
    const importLine = src.split('\n').find((line) => line.includes("from './rotation-model.js'")) ?? '';
    for (const name of names) assert.ok(importLine.includes(name), `${file} 须从 rotation-model 取 ${name}`);
  }
});
