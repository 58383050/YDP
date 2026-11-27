// B05 M5 整改 r16-b01（二审 r9 F-01）：整轮完成的刷新若被并发的保位刷新抢先，
// 完成响应只是「已被更新的视图取代」，不等于「本次完成已应用」。完成路径必须重发无锚刷新，
// 直到本次完成真正提交到视图（page=1）后才回顶，且只回顶一次。
// 夹具按派单钉死：可控 Promise 的假 fetch、假 applyView、scrollTo 计数器；
// 不起服务、不碰 SQLite。组件方法从 .vue 源码取出装配，不加载整份依赖图。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runCompletionRefresh } from '../../../src/web/waterfall/completion-refresh.js';
import { createRefreshChannel } from '../../../src/web/waterfall/refresh-channel.js';

const pagePath = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../src/web/waterfall/WaterfallPage.vue',
);
const source = fs.readFileSync(pagePath, 'utf8');

// 按括号配对取出方法原文（签名里可能有默认值对象，先跳过参数括号，再取方法体）：
// 取原文而非重写，保证测的是仓库里那一份。刷新通道本身在 refresh-channel.js，直接用其导出装配。
function methodSource(name) {
  const at = source.indexOf(`async ${name}(`);
  assert.ok(at > 0, `${name} 必须存在于 WaterfallPage.vue`);
  let i = source.indexOf('(', at);
  let depth = 0;
  for (; i < source.length; i += 1) {
    if (source[i] === '(') depth += 1;
    else if (source[i] === ')') {
      depth -= 1;
      if (depth === 0) {
        i += 1;
        break;
      }
    }
  }
  while (source[i] !== '{') i += 1;
  depth = 0;
  for (; i < source.length; i += 1) {
    if (source[i] === '{') depth += 1;
    else if (source[i] === '}') {
      depth -= 1;
      if (depth === 0) return source.slice(at, i + 1);
    }
  }
  throw new Error(`${name} 方法体未闭合`);
}

const applySrc = methodSource('applySimilarityCompletion');

// 用字符串拼接构造函数体：方法原文里有模板字面量（HTTP ${r.status}），不能塞进外层模板字符串。
const buildCompletion = (win) =>
  // eslint-disable-next-line no-new-func
  new Function(
    'runCompletionRefresh',
    'window',
    'return {' + applySrc + '};',
  )(runCompletionRefresh, win);

function deferred() {
  let resolve;
  const promise = new Promise((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

async function until(predicate, label) {
  for (let i = 0; i < 200; i += 1) {
    if (predicate()) return;
    await Promise.resolve();
  }
  assert.fail(`等待超时：${label}`);
}

function harness({ version = 1, page = 1, viewId = 'v-1' } = {}) {
  const seen = { applied: [], requests: [], scrolls: 0 };
  const calls = [];
  const wf = { viewId, version, page, pageCount: 3, strict: null, seekRequest: null };
  const win = {
    scrollTo: () => {
      seen.scrolls += 1;
    },
  };
  const inst = {
    wf,
    _isDestroyed: false,
    state: 'ready',
    refreshError: '',
    items: [],
    nav: { clearIntent: () => {} },
    visibleAnchorWorkId: () => 41,
    applyView(payload) {
      if (this._isDestroyed) return false;
      seen.applied.push({ version: payload.version, page: payload.page });
      this.items = payload.items;
      wf.version = payload.version;
      wf.page = payload.page;
      return true;
    },
    ...buildCompletion(win),
  };
  inst.refreshView = createRefreshChannel({
    view: () => wf,
    applyView: (payload) => inst.applyView(payload),
    clearSeekIntent: (seq) => inst.nav.clearIntent(seq),
    onReady: () => {
      inst.state = 'ready';
    },
    setError: (text) => {
      inst.refreshError = text;
    },
    visibleAnchor: () => inst.visibleAnchorWorkId(),
    fetchRefresh: (requestBody) => {
      const d = deferred();
      calls.push({ url: '/api/waterfall/refresh', body: requestBody, resolve: d.resolve });
      return d.promise;
    },
  });
  // 刷新通道的取数口已注入（不经过真 fetch），故这里直接回载荷本身。
  const reply = (index, payload) => calls[index].resolve(payload);
  return { inst, seen, calls, wf, reply };
}

const body = (version, page, items) => ({ viewId: 'v-1', version, page, pageCount: 3, items });

test('688 完成响应晚于保位刷新到达：重发无锚刷新并回第 1 页，回顶只一次', async () => {
  const { inst, seen, calls, wf, reply } = harness();
  const completion = inst.applySimilarityCompletion(); // 第 1 次：完成的无锚刷新
  const keep = inst.refreshView(); // 第 2 次：并发保位刷新（锚＝作品 41）
  assert.equal(calls.length, 2);
  assert.equal(calls[0].body.anchorWorkId, undefined, '完成刷新不带锚');
  assert.equal(calls[1].body.anchorWorkId, 41, '保位刷新带视口锚');

  reply(1, body(3, 2, [41])); // 保位刷新先落地：v3 / page=2
  await keep;
  assert.equal(wf.page, 2);

  reply(0, body(2, 1, [1])); // 完成响应 v2 迟到：已被 v3 取代
  await until(() => calls.length === 3, '完成路径重发无锚刷新');
  assert.equal(calls[2].body.anchorWorkId, undefined, '重取仍是无锚刷新（回第 1 页）');

  reply(2, body(4, 1, [1]));
  assert.equal(await completion, true, '提交成功才算已应用');
  assert.equal(wf.page, 1, 'GM-319：整轮完成回到第 1 页');
  assert.deepEqual(seen.applied.at(-1), { version: 4, page: 1 });
  assert.equal(seen.scrolls, 1, '提交成功后才回顶，且只一次');
});

test('688 完成刷新一次即成功（无交错）：行为不变，第 1 页且回顶一次', async () => {
  const { inst, seen, calls, wf, reply } = harness();
  const completion = inst.applySimilarityCompletion();
  assert.equal(calls.length, 1);
  reply(0, body(2, 1, [1]));
  assert.equal(await completion, true);
  assert.equal(calls.length, 1, '无交错不重取');
  assert.equal(wf.page, 1);
  assert.equal(seen.scrolls, 1);
});

test('688 被取代后组件销毁：停止重取，返回未应用，不回顶', async () => {
  const { inst, seen, calls, wf, reply } = harness();
  const completion = inst.applySimilarityCompletion();
  const keep = inst.refreshView();
  reply(1, body(3, 2, [41]));
  await keep;
  inst._isDestroyed = true;
  reply(0, body(2, 1, [1]));
  assert.equal(await completion, false, '销毁即停止，未提交');
  assert.equal(calls.length, 2, '不再发第二次刷新');
  assert.equal(wf.page, 2);
  assert.equal(seen.scrolls, 0);
});

test('688 被取代后浏览范围变化：停止重取，返回未应用，不回顶', async () => {
  const { inst, seen, calls, wf, reply } = harness();
  const completion = inst.applySimilarityCompletion();
  const keep = inst.refreshView();
  reply(1, body(3, 2, [41]));
  await keep;
  wf.viewId = 'v-2'; // 范围变化：本次完成不再属于当前文档
  reply(0, body(2, 1, [1]));
  assert.equal(await completion, false);
  assert.equal(calls.length, 2);
  assert.equal(wf.page, 2);
  assert.equal(seen.scrolls, 0);
});

test('688 保位刷新被取代仍按既有早退：不重取、不回顶', async () => {
  const { inst, seen, calls, reply } = harness({ version: 5 });
  const keep = inst.refreshView();
  reply(0, body(4, 2, [41]));
  assert.equal(await keep, 'superseded');
  assert.equal(calls.length, 1, '普通保位刷新不进入重取');
  assert.equal(seen.scrolls, 0);
});

test('688 完成入口只有一个提交点与一处回顶', () => {
  assert.equal([...applySrc.matchAll(/scrollTo\(/g)].length, 1, '回顶只在完成入口一处');
  assert.equal([...applySrc.matchAll(/refreshView\(/g)].length, 1, '完成入口只经一次刷新调用装配');
  assert.match(applySrc, /runCompletionRefresh\(/, '重取由完成刷新驱动承担，不散在本方法里');
});
