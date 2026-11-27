import assert from 'node:assert/strict';
import test from 'node:test';
import { createRunner } from '../../../src/server/download/runner.js';

test('a retry timer that fires during a pending import leaves failure intact until resume', async () => {
  let status = 'pending';
  let pendingImport = false;
  let retryTimer;
  const task = { id: 1 };
  const repo = {
    resumeUnfinished() {},
    nextPending: () => status === 'pending' ? task : null,
    markRunning: () => { status = 'running'; return true; },
    getTask: () => ({ ...task, status }),
    recordFailure: () => { status = 'failed'; return true; },
    retry: () => { status = 'pending'; },
    complete: () => { status = 'completed'; return true; },
  };
  let attempts = 0;
  const runner = createRunner({
    repo,
    transfer: async () => {
      if (++attempts === 1) throw new Error('temporary_failure');
      return { bytes: Buffer.from('image') };
    },
    write: () => ({ fileSize: 5 }),
    clock: () => 1,
    schedule: callback => { retryTimer = callback; },
    isImportPending: () => pendingImport,
  });
  runner.start();
  await new Promise(setImmediate);
  assert.equal(status, 'failed');
  pendingImport = true;
  retryTimer();
  assert.equal(status, 'failed');
  assert.equal(attempts, 1);
  pendingImport = false;
  runner.wake();
  await new Promise(setImmediate);
  assert.equal(status, 'completed');
});
