import assert from 'node:assert/strict';
import { setImmediate } from 'node:timers/promises';
import { A, B } from '../library/_fixture.js';
import { fixture } from './_startup-source-discovery-fixture.mjs';
import { writeBinding } from '../../../src/server/identity/binding.js';
import { start } from './_startup-jobs.mjs';

export async function runBlockedStartup(t, slow) {
  const f = await fixture(t, () => [200, []]);
  f.clientFor('D').fetchPost.mock.mockImplementation(async () => ({ ok: false, outcome: 'not_found' }));
  const { one, two } = await f.seed({ one: { 'D_31 one.jpg': A }, two: { 'D_32 two.jpg': B } });
  writeBinding(f.repo, { artistId: one, platform: 'D', accountUid: '101', displayName: 'one' });
  const round = f.rounds.ensureStartupRound();
  const task = f.crawl.createTask({ roundId: round.id, artistId: one, tier: 2,
    scope: 'full_history', now: Date.now() });
  f.crawl.updateTask(task.id, { status: 'running' });
  writeBinding(f.repo, { artistId: two, platform: 'D', accountUid: '102', displayName: 'two' });
  const blocked = Promise.withResolvers();
  const ports = Promise.withResolvers();
  const entered = Promise.withResolvers();
  const drained = Promise.withResolvers();
  start(f, () => {}, {
    authorization: { prepareStartupPorts: () => ports.promise, pixivAuthorization: () => null },
    library: { ...f.services, verifyAtStartup: async () => {
      if (slow === 'scan') {
        entered.resolve();
        return blocked.promise;
      }
      return { scan: { frozen: false }, presence: { checked: 2 } };
    } },
    platformPool: { acquire() {
      entered.resolve();
      return { wait: blocked.promise };
    } },
    crawlStartup: f.startup,
    crawlWiring: {
      runTasks() {
        const running = f.engine.runTasks();
        drained.resolve(running);
        return running;
      },
    },
  });
  await setImmediate();
  assert.deepEqual(f.fetched, []);
  ports.resolve();
  await entered.promise;
  await drained.promise;
  return f;
}
