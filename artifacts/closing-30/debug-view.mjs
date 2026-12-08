import { createTaskFixture, NOW } from '../../tests/integration/crawl/_task-fixture.js';
const t = { after() {} };
const f = createTaskFixture(t, { now: NOW });
f.addArtist(1, 'A');
const round = f.addRound({ batchId: 'b' });
const task = f.addTask({ roundId: round.id, artistId: 1, status: 'running', progress: { account: 0, record: 7 } });
f.addWork({ roundId: round.id, artistId: 1, source: 'Y', workId: 21 });
f.addEvent({ taskId: task.id, ts: NOW - 500, kind: 'failure', detail: { reason: 'timeout', source: 'P' } });
f.addEvent({ taskId: task.id, ts: NOW - 400, kind: 'pair', detail: { source: 'P', sourcePid: 'x' } });
const d = f.view.taskDetail(task.id);
console.log(JSON.stringify(d.sourceProgress, null, 1));
console.log(JSON.stringify(d.events, null, 1));

