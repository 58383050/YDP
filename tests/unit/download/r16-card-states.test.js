// R-16：卡片下载任务状态读面。同一卡后建任务覆盖先前任务，完成清掉旧角标，中止标记已取消；
// 暂缓请求只在没有在办任务时显示为 waiting。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCardStates } from '../../../src/server/download/card-states.js';

function statesOf(tasks, deferred = []) {
  const repo = {
    listTasks: () => tasks,
    listDeferred: () => deferred,
  };
  return createCardStates({ repo }).statesOf([
    { workId: 7, pageKey: null },
    { workId: 8, pageKey: 'p1' },
  ]);
}

test('R-16 完成清角标，中止与断网分别标记取消和暂停', () => {
  const states = statesOf([
    { work_id: 7, page_key: null, status: 'completed' },
    { work_id: 8, page_key: 'p1', status: 'aborted' },
  ]);
  assert.deepEqual([...states], [['8#p1', 'cancelled']]);
  assert.equal(statesOf([], [{ workId: 7, offline: true }]).get('7#'), 'paused');
});

test('R-16 同一卡后建任务覆盖先前任务（旧 failed 不压新 running）', () => {
  const states = statesOf([
    { work_id: 7, page_key: null, status: 'failed' },
    { work_id: 7, page_key: null, status: 'running' },
  ]);
  assert.equal(states.get('7#'), 'running');
});

test('R-16 旧 failed 后已完成：角标清除而不是永久失败', () => {
  const states = statesOf([
    { work_id: 7, page_key: null, status: 'failed' },
    { work_id: 7, page_key: null, status: 'completed' },
  ]);
  assert.equal(states.get('7#'), undefined);
});

test('R-16 暂缓请求在无在办任务时为 waiting，让位给 pending/running', () => {
  const waiting = statesOf([], [{ workId: 7, pageKey: null }]);
  assert.equal(waiting.get('7#'), 'waiting');
  const busy = statesOf(
    [{ work_id: 7, page_key: null, status: 'pending' }],
    [{ workId: 7, pageKey: null }],
  );
  assert.equal(busy.get('7#'), 'pending');
});

test('R-16 只读请求中列出的卡片，不把其他卡的状态带出', () => {
  const states = statesOf([{ work_id: 99, page_key: null, status: 'running' }]);
  assert.equal(states.size, 0);
});
