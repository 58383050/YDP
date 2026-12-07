// seq 536（G-CAND-557 / R273-ARB-01=A 第 5 段）：证据不足的历史冲突进入五字段待核队列，
// 不得由开发侧自由解释；队列为独立可读载体，缺字段拒收、重复编号拒绝、解决只追加事实。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createPendingArbitrationQueue } from '../../../src/server/arbitration/pending-queue.js';
import { createArbitrationRoutes } from '../../../src/server/arbitration/routes.js';

function queueIn(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-arb-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }));
  const file = path.join(dir, 'pending-arbitration.jsonl');
  return { file, queue: createPendingArbitrationQueue({ file, now: () => 1000 }) };
}

const entry = {
  id: 'ARB-001',
  conflict: '旧文称 G-001 已被覆盖，但未给出后发编号。',
  evidencePath: '_intake/extracted/R275_D018/09_需求补全与用户裁决/',
  risk: '误删仍有效的旧功能。',
  verification: '检索后发 Locked 与撤销记录，找到唯一编号后逐条核验。',
};

test('536 五字段缺一即拒收，不把证据空白转成新功能', (t) => {
  const { queue } = queueIn(t);
  for (const field of ['id', 'conflict', 'evidencePath', 'risk', 'verification']) {
    const broken = { ...entry, [field]: ' ' };
    assert.throws(() => queue.add(broken), new RegExp(`pending_arbitration_missing:${field}`));
  }
  assert.deepEqual(queue.list(), []);
});

test('536 登记、读取、解决与重复编号：只追加事实，不改写原冲突行', (t) => {
  const { file, queue } = queueIn(t);
  const added = queue.add(entry);
  assert.equal(added.status, 'open');
  assert.deepEqual(queue.list({ status: 'open' }).map((row) => row.id), ['ARB-001']);
  assert.throws(() => queue.add(entry), /pending_arbitration_duplicate/);

  const resolved = queue.resolve('ARB-001', '后发 G-999 明确撤销；旧文不再执行。');
  assert.equal(resolved.status, 'resolved');
  assert.equal(resolved.conflict, entry.conflict, '解决不覆盖原冲突事实');
  assert.deepEqual(queue.list({ status: 'open' }), []);
  assert.throws(() => queue.resolve('ARB-001', '再次解决'), /pending_arbitration_already_resolved/);
  assert.throws(() => queue.resolve('ARB-404', '不存在'), /pending_arbitration_not_found/);

  const lines = fs.readFileSync(file, 'utf8').trim().split('\n').map((line) => JSON.parse(line));
  assert.deepEqual(lines.map((line) => line.type), ['add', 'resolve']);
});

test('536 队列有独立 HTTP 读写面（列表、登记、解决）', () => {
  const routes = createArbitrationRoutes({ queue: { list: () => [], add: () => ({}), resolve: () => ({}) } });
  assert.deepEqual(routes.map((route) => `${route.method} ${route.path}`), [
    'GET /api/arbitration/pending',
    'POST /api/arbitration/pending',
    'POST /api/arbitration/pending/:id/resolve',
  ]);
});
