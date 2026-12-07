// seq 536 / G-CAND-557：队列内部 get 不得进入公开返回面；生产路由只用 list/add/resolve。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createPendingArbitrationQueue } from '../../../src/server/arbitration/pending-queue.js';

test('536 待核队列公开面只有 list/add/resolve', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-arb-surface-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }));
  const queue = createPendingArbitrationQueue({ file: path.join(dir, 'pending.jsonl') });
  assert.deepEqual(Object.keys(queue).sort(), ['add', 'list', 'resolve']);
});
