// seq 1006 / G-CAND-128（F17 UI-04-ROW-MULTISTATE-01 A）：所有真实状态在主行直显；
// 错误文字是可点击按钮，复用 F13 右侧提醒栏点击同一报错所使用的错误标识、处理对象、路由和
// 打开动作，进入同一个处理区。
// 实现事实：B04「抓取失败」卡带它所属任务的 target（{kind:'crawl-failure', taskId}），
// 行内错误文字经 notification-targets 的同一入口得到同一 hash；任务标识缺失/目标不可达时
// 按失效分支如实提示，不跳泛化错误页、不假注册空目标。
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadB03Sfc } from './_sfc.mjs';
import { styleRules } from './_sfc.mjs';
import { openTarget, parseHash } from '../../../src/web/shell/routes.js';
import { buildCards } from '../../../src/server/notifications/cards.js';
import { entryActionOf } from '../../../src/web/shell/notification-targets.js';
import tokens from '../../../src/web/shell/tokens.json' with { type: 'json' };

const options = () => loadB03Sfc('artist-panel/RowStatus.vue', { openTarget, entryActionOf });

// 状态按钮的点击出口只经 location.hash（与 App 的 hash 路由一致）。
function withLocation() {
  const before = globalThis.location;
  const location = { hash: '#/home' };
  globalThis.location = location;
  return {
    location,
    restore() {
      globalThis.location = before;
    },
  };
}

const openOn = (task) => {
  const vm = { notice: '' };
  options().methods.open.call(vm, task);
  return vm.notice;
};

const failureCard = (taskId) => buildCards({
  crawlFailures: [{
    artistId: 1,
    taskId,
    status: 'failed',
    events: [{ kind: 'failure', ts: 1, detail: { type: 'fetch' } }],
  }],
})[0];

test('1006 F13 抓取失败卡带同一任务目标，点击入口直达该任务', () => {
  const card = failureCard(9102);
  assert.equal(card.code, 'B04');
  assert.deepEqual(card.target, { kind: 'crawl-failure', taskId: 9102 });
  assert.deepEqual(entryActionOf(card), { kind: 'hash', hash: '#/dashboard/task/9102' });
});

test('1006/F-01 同画师同类型多任务合并：目标指向最近一次失败的任务，不沿用首目标', () => {
  const cards = buildCards({
    crawlFailures: [
      {
        artistId: 1,
        taskId: 11,
        status: 'failed_retryable',
        events: [{ kind: 'failure', ts: 100, detail: { type: 'fetch' } }],
      },
      {
        artistId: 1,
        taskId: 12,
        status: 'failed_terminal',
        events: [{ kind: 'failure', ts: 200, detail: { type: 'fetch' } }],
      },
    ],
  });
  assert.equal(cards.length, 1, '同 key 合并为一张卡');
  assert.equal(cards[0].count, 2);
  assert.deepEqual(cards[0].target, { kind: 'crawl-failure', taskId: 12 }, '点击目标是最近失败的任务');
});

test('1006 错误文字与 F13 卡片打开同一目标（同一报错对象、同一路由）', () => {
  const { location, restore } = withLocation();
  try {
    const card = failureCard(9102);
    const viaCard = entryActionOf(card);
    const notice = openOn({ id: 9102, state: 'failed', errorEntry: true });
    assert.equal(notice, '');
    assert.equal(location.hash, viaCard.hash, '左右入口落到同一个处理区');
    assert.deepEqual(parseHash(location.hash), { page: 'dashboard', view: 'task', taskId: 9102 });
    // retry_failed 同样是错误态，走同一入口。
    location.hash = '#/home';
    assert.equal(openOn({ id: 9102, state: 'retry_failed', errorEntry: true }), '');
    assert.equal(location.hash, viaCard.hash);
    // 反例证据：泛化审核列表目标确实存在，正因如此才必须显式不跳它（G-CAND-128 禁止全导到一条泛化错误）。
    assert.equal(openTarget('review', undefined), '#/review');
  } finally {
    restore();
  }
});

test('1006 失效分支：任务标识缺失或已不是当前报错目标时如实提示，不跳错页', () => {
  const { location, restore } = withLocation();
  try {
    // 重扫队列已失败但尚未建立任务行：行内没有可定位的单一记录，不猜目标。
    const notice = openOn({ id: null, state: 'failed' });
    assert.equal(notice, '该报错已更新或暂不可处理');
    assert.equal(location.hash, '#/home');
    assert.equal(openOn({ id: null, state: 'retry_failed' }), '该报错已更新或暂不可处理');
    // F-01：同画师同类型已有更新的失败任务——该行报错已不是 F13 卡的目标，走同一失效提示，
    // 不凭自己的旧任务 id 拼一个与右侧不同的处理目标。
    assert.equal(openOn({ id: 9102, state: 'failed', errorEntry: false }), '该报错已更新或暂不可处理');
    assert.equal(location.hash, '#/home');
  } finally {
    restore();
  }
});

test('1006 非错误态：进度文字进入 S04 同一任务详情，解析出同一 taskId', () => {
  const { location, restore } = withLocation();
  try {
    for (const state of ['queued', 'scanning']) {
      location.hash = '#/home';
      const notice = openOn({ id: 9103, state });
      assert.equal(notice, '');
      assert.equal(location.hash, '#/dashboard/task/9103');
      assert.deepEqual(parseHash(location.hash), { page: 'dashboard', view: 'task', taskId: 9103 });
    }
  } finally {
    restore();
  }
});

test('1006 深色可读：状态按钮文字继承行/侧栏文字色，边框与底色只取 --ap-* 变量', () => {
  const rules = new Map(styleRules('artist-panel/RowStatus.vue'));
  const action = rules.get('.row-status__action');
  assert.match(action, /color:\s*inherit/);
  assert.match(action, /border:\s*1px solid var\(--ap-border\)/);
  assert.match(action, /background:\s*transparent/);
  assert.doesNotMatch(action, /#[0-9a-fA-F]{3,8}\b/);
  // 深色下 --ap-text 为 #FFFFFF、--ap-border 为暗色边框：文字色不写死，随主题变量走。
  assert.equal(tokens.colors.dark.text, '#FFFFFF');
  assert.equal(tokens.colors.dark.border, '#363636');
});
