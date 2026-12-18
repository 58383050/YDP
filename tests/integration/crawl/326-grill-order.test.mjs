import test from 'node:test';
import assert from 'node:assert/strict';
import { createTaskFixture } from './_task-fixture.js';

test('326 同刻按轮号倒序、同轮多任务不丢事件、排除当前及更晚轮', t => {
  const f = createTaskFixture(t);
  f.addArtist(1, '甲');
  const tasks = ['first', 'second', 'current', 'later'].map(batchId => {
    const { id } = f.addRound({ batchId });
    return f.addTask({ roundId: id, artistId: 1 });
  });
  const extra = f.addTask({ roundId: tasks[1].round_id, artistId: 1 });
  for (const task of [tasks[1], extra]) f.addEvent({ taskId: task.id });
  const { rounds } = f.view.taskDetail(tasks[2].id).history;
  assert.deepEqual(rounds.map(r => r.roundId), [tasks[1].round_id, tasks[0].round_id]);
  assert.deepEqual(rounds[0].taskEvents.map(e => e.taskId), [tasks[1].id, extra.id]);
});
