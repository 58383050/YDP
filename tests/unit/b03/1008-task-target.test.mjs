// seq 1008 / G-CAND-130（F17 UI-04-ROW-NONERROR-CLICK-01 B）：非错误全量重扫进度文字可点击，
// 进入 S04 并定位「触发文字所代表的同一任务」，不按画师/名称猜。
// 缺口原文：「已执行轮次有实际任务关联，排队未建任务时目标为 null。无任务或多候选分支未证明
// 精确进入同一任务详情」。依赖 B04 已收口（#/dashboard/task/:id 已注册，§5.4）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadB03Sfc } from './_sfc.mjs';
import { openTarget, parseHash } from '../../../src/web/shell/routes.js';
import { entryActionOf } from '../../../src/web/shell/notification-targets.js';

const options = () => loadB03Sfc('artist-panel/RowStatus.vue', { openTarget, entryActionOf });

function withLocation() {
  const before = globalThis.location;
  const location = { hash: '#/home' };
  globalThis.location = location;
  return { location, restore: () => { globalThis.location = before; } };
}

const openOn = (task) => {
  const vm = { notice: '' };
  options().methods.open.call(vm, task);
  return vm.notice;
};

test('1008 排队未建任务（task.id 为 null）：不拼假目标，如实提示任务尚未建立', () => {
  const { location, restore } = withLocation();
  try {
    // 真实形状来自 crawl/artist-panel-read.js：rescan_queue 有行、crawl_task 尚未建立 → id null
    const notice = openOn({ id: null, queueId: 7, state: 'queued' });
    assert.equal(notice, '任务尚未建立，暂不可进入详情');
    assert.equal(location.hash, '#/home', '不跳到 #/dashboard/task/null 之类假目标');
    assert.equal(openTarget('task', null), null);
  } finally {
    restore();
  }
});

test('1008 有真实任务 id：精确进入 #/dashboard/task/<id>（与 629 的 parseHash 断言同一形态）', () => {
  const { location, restore } = withLocation();
  try {
    assert.equal(openOn({ id: 2, queueId: 7, state: 'scanning' }), '');
    assert.equal(location.hash, '#/dashboard/task/2');
    assert.equal(parseHash(location.hash).taskId, 2);
    assert.deepEqual(parseHash(location.hash), { page: 'dashboard', view: 'task', taskId: 2 });
  } finally {
    restore();
  }
});

test('1008 多候选只按被点击的那一条 task.id 定位，不按画师/名称猜', () => {
  const { location, restore } = withLocation();
  try {
    const tasks = [
      { id: 9101, queueId: 1, state: 'scanning' },
      { id: 9104, queueId: 2, state: 'queued' },
      { id: null, queueId: 3, state: 'queued' },
    ];
    // 逐条点击：每次只落到该条自己的 id；null 那条只给提示
    const targets = tasks.map((task) => {
      location.hash = '#/home';
      const notice = openOn(task);
      return { notice, hash: location.hash };
    });
    assert.deepEqual(targets, [
      { notice: '', hash: '#/dashboard/task/9101' },
      { notice: '', hash: '#/dashboard/task/9104' },
      { notice: '任务尚未建立，暂不可进入详情', hash: '#/home' },
    ]);
  } finally {
    restore();
  }
});

test('1008 错误态的目标来自 F13 同报错入口，不另建第二个处理页（与 1006 同一判据）', () => {
  const { location, restore } = withLocation();
  try {
    const notice = openOn({ id: 9102, queueId: 1, state: 'failed', errorEntry: true });
    assert.equal(notice, '');
    const action = entryActionOf({ target: { kind: 'crawl-failure', taskId: 9102 } });
    assert.deepEqual(action, { kind: 'hash', hash: '#/dashboard/task/9102' });
    assert.equal(location.hash, action.hash, '行内错误文字落到 F13 卡片的同一目标');
  } finally {
    restore();
  }
});
