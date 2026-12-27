// 第三阶段裁决第 4 项（2026-12-19）：下载面板为每个在办任务提供单任务停止按钮，
// 只停止该任务；不恢复整队暂停/取消。点击后按任务 id 调用 POST /api/download/stop。
import test from 'node:test';
import assert from 'node:assert/strict';
import Vue from 'vue/dist/vue.common.js';
import tokens from '../../../src/web/shell/tokens.json' with { type: 'json' };
import { loadSfc, renderSfc, byTestId, textOf } from '../web/_notification-sfc.js';

function mountPanel(t, panel) {
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    calls.push({ url: String(url), init });
    return Response.json({ ok: true });
  };
  t.after(() => { globalThis.fetch = realFetch; });
  Vue.prototype.$vuetify = { theme: { dark: false } };
  const options = loadSfc('waterfall/DownloadPanel.vue', {
    tokens,
    fetchDownloadPanel: async () => panel,
    onDownloadChanged: () => () => {},
  });
  const { vm } = renderSfc(options);
  return { vm, calls };
}

const item = (overrides) => ({
  id: 7, workId: 9001, pageIndex: 0, status: 'running', attempts: 0,
  error: null, lossy: 0, fileRelPath: '画师甲/9001_p0.jpg', receivedBytes: 3, totalBytes: 9, ...overrides,
});

function clickNode(node) {
  node.data.on.click({ stopPropagation() {} });
}

test('1031 面板为在办任务渲染单任务停止按钮，点击只提交该任务 id', async (t) => {
  const running = [item(), item({ id: 8, workId: 9002, status: 'pending' })];
  const { vm, calls } = mountPanel(t, { running, history: [], badge: { running: 2, failed: 0, completed: 0 } });
  vm.panel = { running, history: [], badge: { running: 2, failed: 0, completed: 0 } };
  await vm.$nextTick();

  const stops = byTestId(vm._render(), 'download-item-stop');
  assert.equal(stops.length, 2, '每个在办任务各有一个停止按钮');
  assert.match(textOf(stops[0]), /停止/);

  clickNode(stops[1]);
  await new Promise((resolve) => setImmediate(resolve));
  const stopCall = calls.find((call) => call.url.includes('/api/download/stop'));
  assert.ok(stopCall, '停止按钮调用单任务停止端点');
  assert.equal(stopCall.init.method, 'POST');
  assert.deepEqual(JSON.parse(stopCall.init.body), { taskId: 8 }, '只提交被点任务的 id');
});

test('1031 停止按钮不重启整队暂停/取消入口，历史项不带停止按钮', async (t) => {
  const running = [item({ status: 'failed', attempts: 3, error: 'download_connection' })];
  const history = [item({ id: 9, workId: 9003, status: 'completed' })];
  const { vm } = mountPanel(t, { running, history, badge: { running: 0, failed: 1, completed: 1 } });
  vm.panel = { running, history, badge: { running: 0, failed: 1, completed: 1 } };
  await vm.$nextTick();
  const tree = vm._render();
  assert.equal(byTestId(tree, 'download-item-stop').length, 1, '失败重试任务同样可停止，已完成历史不带停止按钮');
  assert.equal(/暂停全部|取消全部|全部停止/.test(textOf(tree)), false, '不提供整队暂停/取消');
});
