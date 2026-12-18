// 533（G-CAND-554）：最高层扩展设置以顶部横向一级标签切换账号管理、来源优先级、数据管理；
// 切标签只改变可见分区，不自动执行保存/备份/导入/账号操作。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const source = fs.readFileSync(
  path.join(ROOT, 'src/web/shell/settings-extension/ExtensionOverlay.vue'), 'utf8',
);

test('533 顶部一级标签固定为账号管理→来源优先级→数据管理', () => {
  const block = source.match(/EXTENSION_TABS = Object\.freeze\(\[([\s\S]*?)\]\);/)?.[1] ?? '';
  const ids = [...block.matchAll(/id: '([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual(ids, ['account', 'priority', 'data']);
  assert.match(source, /class="extension-tabs" role="tablist"/);
  assert.match(source, /role="tab"/);
  assert.match(source, /role="tabpanel"/);
  assert.match(source, /v-show="item\.id === tab"/, '标签只切换可见分区');
});

test('533 切换标签只发 select 事件，不触发任何写操作', () => {
  const select = source.slice(source.indexOf('selectTab(next)'), source.indexOf('focusTab(id)'));
  assert.match(select, /\$emit\('select', next\)/);
  assert.doesNotMatch(select, /fetch\(|save\(|PUT|POST|DELETE/, '切标签不得自动提交或写盘');
  assert.match(source, /v-if="item\.id === 'data' && tab === 'data'"/, '数据管理仍是一个一级入口');
  assert.match(source, /v-if="item\.id === 'priority' && priorityVisited"/);
});

test('533 键盘左右/Home/End 在顶部标签内移动焦点，不改变已选分区', () => {
  assert.match(source, /ArrowRight: \(current \+ 1\) % this\.tabs\.length/);
  assert.match(source, /ArrowLeft: \(current \+ this\.tabs\.length - 1\) % this\.tabs\.length/);
  assert.match(source, /Home: 0/);
  assert.match(source, /End: this\.tabs\.length - 1/);
  const keyHandler = source.slice(source.indexOf('onTabKey(event)'), source.indexOf('stay()'));
  assert.doesNotMatch(keyHandler, /\$emit\('select'/, '焦点移动不自动切换分区');
});
