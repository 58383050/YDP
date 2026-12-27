import test from 'node:test';
import assert from 'node:assert/strict';
import { runBlockedStartup } from './_blocked-startup.mjs';

test('616 startup drains bound artists during slow rename', async t => {
  const f = await runBlockedStartup(t, 'rename');
  assert.deepEqual(f.taskReads[0], ['queued', 'queued']);
  assert.deepEqual(f.crawl.listAllTasks().map(row => row.status), ['done', 'done']);
});
