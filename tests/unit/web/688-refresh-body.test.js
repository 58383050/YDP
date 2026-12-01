// B05 M5 整改 r10-b01／r16-b01：刷新请求体的两类语义由「带不带 anchorWorkId」表达
// （服务端无锚即第 1 页，不加布尔开关让它判断）。请求体构造的唯一实现在 refresh-channel.js，
// 本用例直接调那个导出，断言两种入口的**实际请求体**——不是源码文本。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRefreshChannel } from '../../../src/web/waterfall/refresh-channel.js';

const pageSource = fs.readFileSync(
  new URL('../../../src/web/waterfall/WaterfallPage.vue', import.meta.url),
  'utf8',
);
const anchorSource = fs.readFileSync(new URL('../../../src/web/waterfall/view-anchor.js', import.meta.url), 'utf8');

function harness() {
  const sent = [];
  const view = { strict: null, viewId: 'v-1', version: 1, seekRequest: null };
  const refresh = createRefreshChannel({
    view: () => view,
    applyView: (payload) => {
      view.version = payload.version;
      return true;
    },
    clearSeekIntent: () => {},
    onReady: () => {},
    setError: () => {},
    visibleAnchor: () => 41,
    fetchRefresh: (body) => {
      sent.push(body);
      return Promise.resolve({ version: view.version + 1, page: 1, pageCount: 3, items: [] });
    },
  });
  return { sent, view, refresh };
}

test('688 保位刷新（普通后台更新／名单回执）请求体带视口锚', async () => {
  const { sent, refresh } = harness();
  assert.equal(await refresh(), 'applied');
  assert.deepEqual(sent[0], { strict: null, viewId: 'v-1', anchorWorkId: 41 });
});

test('688 回全流首屏（整轮完成／筛选切换）请求体不带 anchorWorkId 键', async () => {
  const { sent, refresh } = harness();
  assert.equal(await refresh({ keepPosition: false }), 'applied');
  assert.deepEqual(sent[0], { strict: null, viewId: 'v-1' });
  assert.ok(!('anchorWorkId' in sent[0]), '不带该键才是「无锚」语义；写成 null 服务端无法区分');
});

test('688 两个回全流首屏入口都走 keepPosition: false，且只有它们不带锚', () => {
  const withoutAnchor = [...pageSource.matchAll(/refreshView\(\{\s*keepPosition:\s*false\s*\}\)/g)];
  assert.equal(withoutAnchor.length, 2, '整轮完成与筛选切换各一处');
  const owners = withoutAnchor
    .map((call) => pageSource.slice(Math.max(0, call.index - 400), call.index))
    .map((before) => (before.match(/applySimilarityCompletion|rebuildFromTop/g) ?? []).pop());
  assert.deepEqual(owners.sort(), ['applySimilarityCompletion', 'rebuildFromTop'], '两处须分别属于这两个入口');
  // 筛选切换的两条来路（手动点击与偏好包导入）都经同一个回顶重建。
  assert.match(pageSource, /async onStrictChange\(value\)(?:(?!\n    async )[\s\S])*await this\.rebuildFromTop\(\);/);
  assert.match(pageSource, /'wf\.strictRevision': 'rebuildFromTop'/);
  // 其余 refreshView 调用一律保位（缺省 true）：名单变更回执走这条。定义本身已移入
  // refresh-channel.js，故本页出现数＝2 个回顶入口＋1 个保位入口。
  assert.equal([...pageSource.matchAll(/refreshView\(/g)].length, withoutAnchor.length + 1, '2 个回顶入口＋1 个保位入口');
});

test('688 视口锚的求取只有一处实现：定义在 view-anchor.js，组件只 import＋转调', () => {
  assert.match(pageSource, /import \{ visibleAnchorWorkId \} from '\.\/view-anchor\.js';/, '组件经同一导出取值');
  assert.equal([...pageSource.matchAll(/visibleAnchorWorkId\(/g)].length, 3, '方法声明 1＋转调 1＋装配 1');
  assert.equal(pageSource.includes('getBoundingClientRect'), false, '组件内不再有锚点实现，只剩转调');
  assert.equal([...anchorSource.matchAll(/visibleAnchorWorkId\(/g)].length, 1, '实现仍只有 1 处');
  assert.match(anchorSource, /export function visibleAnchorWorkId\(rootEl\)/, '定义签名即组件转调入口');
});
