// 第4阶段（用户 2026-12-19 裁决）：原件社团标签圈色 #26C6DA 白字。
// 规则原文：UI 对齐原件，社团（circle）标签用 #26C6DA 底、白色字；
// 颜色值只在一处表示，组件不写第二份字面值。
// 本文件核对令牌与消费面，不起浏览器；浏览器实测颜色由 e2e 用例承接（见缺测记录）。
// 拟定落点（阶段到达时按实际实现重新核对）：src/web/shell/tokens.json、
// src/web/waterfall/PreviewDialog.vue、src/web/waterfall/PreviewToolbar.vue
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import tokens from '../../../src/web/shell/tokens.json' with { type: 'json' };

const WEB = new URL('../../../src/web/', import.meta.url);
const read = (rel) => fs.readFileSync(new URL(rel, WEB), 'utf8');

test('第4阶段 社团色：令牌是唯一来源，底 #26C6DA、字白色', () => {
  assert.equal(tokens.waterfall.tagTypeCircleBackground, '#26C6DA', '社团底色取自原件');
  assert.equal(tokens.waterfall.tagTypeCircleText, '#FFFFFF', '社团字白色');
});

test('第4阶段 社团色：预览弹层把令牌挂成同名 CSS 变量，不写第二份值', () => {
  const dialog = read('waterfall/PreviewDialog.vue');
  assert.match(dialog, /'--pt-tag-circle-background'\s*:\s*tokens\.waterfall\.tagTypeCircleBackground/);
  assert.match(dialog, /'--pt-tag-circle-text'\s*:\s*tokens\.waterfall\.tagTypeCircleText/);
  assert.doesNotMatch(dialog, /#26C6DA/, '弹层不得出现字面色值');
});

test('第4阶段 社团色：标签构件按变量取色，且保留 circle 类名', () => {
  const toolbar = read('waterfall/PreviewToolbar.vue');
  assert.match(toolbar, /\.img_detail_tag\.tag_type_circle\s*\{/, '必须有 circle 类样式');
  assert.match(toolbar, /var\(--pt-tag-circle-background\)/);
  assert.match(toolbar, /var\(--pt-tag-circle-text\)/);
  assert.doesNotMatch(toolbar, /#26C6DA|#c2e7ff|rgb\(194, *231, *255\)/, '构件不得写第二份色值');
});

test('第4阶段 社团色：同一事实不重复表示——全前端不出现第二处社团色字面量', () => {
  const files = [
    'waterfall/PreviewToolbar.vue', 'waterfall/PreviewDialog.vue', 'waterfall/WaterfallCard.vue',
    'waterfall/WaterfallMasonry.vue', 'shell/tokens.json',
  ];
  let hits = 0;
  for (const rel of files) {
    const text = read(rel);
    for (const line of text.split(/\r?\n/)) {
      if (/#26C6DA/i.test(line) && !/tokens\.json/.test(rel)) hits += 1;
    }
  }
  assert.equal(hits, 0, '除令牌外不得再有社团色字面量');
});