// 456（G-CAND-477）：S04 仪表盘直接入口与「下载任务与进度」相邻，中间不插入其他入口；
// 两者各自独立点击，不合并下载与抓取，也不把 S04 内部页签搬进顶栏。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ACTIONS } from '../../../src/web/shell/topbar-model.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');

test('456 下载与 S04 相邻（中间无其他项），六项入口全序唯一且运行时不可变', () => {
  const ids = ACTIONS.map((action) => action.id);
  assert.equal(ids.length, 6);
  const downloads = ids.indexOf('downloads');
  const s04 = ids.indexOf('s04');
  assert.equal(Math.abs(s04 - downloads), 1, `下载(${downloads}) 与 S04(${s04}) 必须相邻`);
  assert.equal(new Set(ids).size, ids.length, '入口不重复');
  assert.equal(Object.isFrozen(ACTIONS), true);
  assert.equal(ACTIONS.every(Object.isFrozen), true);
});

test('456 顶栏只按同一 ACTIONS 表 v-for 渲染；两项各自独立派发 action', () => {
  const source = fs.readFileSync(path.join(ROOT, 'src/web/shell/TopBarActions.vue'), 'utf8');
  assert.match(source, /v-for="action in actions"/);
  assert.match(source, /:data-testid="action\.testid"/);
  assert.match(source, /@click="\$emit\('action', action\.id\)"/);
  const actions = fs.readFileSync(path.join(ROOT, 'src/web/shell/topbar-model.js'), 'utf8');
  assert.match(actions, /testid: 'topbar-downloads'/);
  assert.match(actions, /testid: 'dashboard-toggle'/);
});
