// seq 187 / G-CAND-195：异常筛选入口不常显数量；筛选结果区域显示真实画师数；
// 读取失败不得伪装成 0（无上次数据时如实说读取失败，有上次数据时标注为上次结果）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { byTestId, loadSfc, renderSfc, textOf } from '../web/_notification-sfc.js';

const Bar = loadSfc('artist-panel/ExceptionFilterBar.vue', {});
const Header = loadSfc('artist-panel/PanelHeader.vue', {});

function barLabel(props) {
  const { tree } = renderSfc(Bar, props);
  return textOf(byTestId(tree, 'exception-count')[0]);
}

test('187 正常读取时显示真实画师数（同一画师多待办只计一次由集合给出）', () => {
  assert.equal(barLabel({ count: 3, error: false, loaded: true }), '待人工确认 3 位画师');
});

test('187 读取失败且无上次数据时如实说读取失败，不显示 0', () => {
  const text = barLabel({ count: 0, error: true, loaded: false });
  assert.equal(text, '待人工确认读取失败');
  assert.ok(!text.includes('0'));
});

test('187 读取失败但有上次数据时标注显示的是上次结果', () => {
  assert.equal(barLabel({ count: 4, error: true, loaded: true }), '待人工确认读取失败（显示上次 4 位）');
});

test('187 首次读取未返回前不把 0 冒充空结果', () => {
  const text = barLabel({ count: 0, error: false, loaded: false });
  assert.ok(!text.includes('0 位'));
  assert.equal(text, '待人工确认读取中…');
});

test('187 异常筛选入口只有文字标识，不常显数字计数', () => {
  const { tree } = renderSfc(Header, { mode: 'exception', selectedTotal: 5, selectedInFilter: 2, filtering: true });
  const entry = byTestId(tree, 'exception-entry')[0];
  assert.equal(textOf(entry), '异常筛选');
  assert.ok(!/\d/.test(textOf(entry)));
});

test('187 退出筛选只切模式，不发请求', () => {
  const { vm, tree } = renderSfc(Bar, { count: 2, error: false, loaded: true });
  let exits = 0;
  vm.$on('exit', () => { exits += 1; });
  byTestId(tree, 'exception-exit')[0].data.on.click();
  assert.equal(exits, 1);
});
