// 第4阶段（用户 2026-12-19 裁决）：下载角标不得穿透画师面板。
// 规则原文：卡片下载状态角标层级不得高于画师侧栏面板，面板打开时角标不得叠在面板之上。
// 本文件核对层叠关系的结构事实（z-index 与定位上下文），不起浏览器；
// 真实覆盖关系由 e2e 用例在面板打开状态下实测（见缺测记录）。
// 拟定落点（阶段到达时按实际实现重新核对）：src/web/waterfall/WaterfallCard.vue、
// src/web/artist-panel/ArtistPanel.vue
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const WEB = new URL('../../../src/web/', import.meta.url);
const read = (rel) => fs.readFileSync(new URL(rel, WEB), 'utf8');
// 只读样式段：模板里的同名类名不参与层叠事实。
const cssOf = (rel) => read(rel).slice(read(rel).indexOf('<style'));

// 取某个选择器块内声明的 z-index。
function zIndexOf(css, selector) {
  const start = css.indexOf(selector);
  assert.ok(start >= 0, `缺少 ${selector}`);
  const block = css.slice(start, css.indexOf('}', start));
  const hit = /z-index\s*:\s*(-?\d+)/.exec(block);
  return hit ? Number(hit[1]) : null;
}

test('第4阶段 角标层级：下载角标 z-index 不高于画师面板', () => {
  const card = cssOf('waterfall/WaterfallCard.vue');
  const panel = cssOf('artist-panel/ArtistPanel.vue');
  const badge = zIndexOf(card, '.dl-badge');
  const panelZ = zIndexOf(panel, '.artist-panel');
  assert.ok(Number.isInteger(badge), '角标必须有显式层级');
  assert.ok(Number.isInteger(panelZ), '面板必须有显式层级');
  assert.ok(badge <= panelZ, `角标 ${badge} 不得高于面板 ${panelZ}`);
});

test('第4阶段 角标层级：角标相对卡片定位，其层级不越过面板层', () => {
  const card = cssOf('waterfall/WaterfallCard.vue');
  const panel = cssOf('artist-panel/ArtistPanel.vue');
  const panelZ = zIndexOf(panel, '.artist-panel');
  const badgeBlock = card.slice(card.indexOf('.dl-badge'), card.indexOf('.dl-badge[data-status'));
  assert.match(badgeBlock, /position:\s*absolute/, '角标相对卡片定位');
  const badgeZ = zIndexOf(badgeBlock, '.dl-badge');
  if (badgeZ !== null) assert.ok(badgeZ <= panelZ, `角标 ${badgeZ} 不得越过面板 ${panelZ}`);
});

test('第4阶段 角标层级：卡片悬停层不得高于面板层', () => {
  const card = cssOf('waterfall/WaterfallCard.vue');
  const panel = cssOf('artist-panel/ArtistPanel.vue');
  const panelZ = zIndexOf(panel, '.artist-panel');
  const hover = zIndexOf(card, '.posts-image-card:has(:focus-visible)');
  if (hover !== null) assert.ok(hover <= panelZ, `悬停层 ${hover} 不得高于面板 ${panelZ}`);
});