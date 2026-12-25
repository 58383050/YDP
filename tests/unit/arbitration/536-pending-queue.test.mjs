// seq 536（G-CAND-557 / R273-ARB-01=A 第 5 段）：证据不足的历史冲突进入五字段待核队列，
// 不得由开发侧自由解释；队列为独立可读载体，缺字段拒收、重复编号拒绝、解决只追加事实。
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const getServer = createSharedServer(before, after, { prefix: 'r275-arb-' });

const entry = {
  id: 'ARB-001',
  conflict: '旧文称 G-001 已被覆盖，但未给出后发编号。',
  evidencePath: '_intake/extracted/R275_D018/09_需求补全与用户裁决/',
  risk: '误删仍有效的旧功能。',
  verification: '检索后发 Locked 与撤销记录，找到唯一编号后逐条核验。',
};

test('536 五字段缺一即拒收（HTTP 400），不把证据空白转成新功能', async () => {
  const srv = getServer();
  for (const field of ['id', 'conflict', 'evidencePath', 'risk', 'verification']) {
    const broken = { ...entry, [field]: ' ' };
    const res = await srv.request('POST', '/api/arbitration/pending', broken);
    assert.equal(res.status, 400, `缺失 ${field} 应返回 400`);
    assert.match(res.text, new RegExp(`pending_arbitration_missing:${field}`));
  }
  const listed = await srv.request('GET', '/api/arbitration/pending');
  assert.equal(listed.status, 200);
  assert.deepEqual(listed.body.items, []);
});

test('536 登记、读取、解决与重复编号：只追加事实，不改写原冲突行', async () => {
  const srv = getServer();
  const added = await srv.request('POST', '/api/arbitration/pending', entry);
  assert.equal(added.status, 200);
  assert.equal(added.body.status, 'open');

  const openList = await srv.request('GET', '/api/arbitration/pending?status=open');
  assert.equal(openList.status, 200);
  assert.deepEqual(openList.body.items.map((row) => row.id), ['ARB-001']);

  const dup = await srv.request('POST', '/api/arbitration/pending', entry);
  assert.equal(dup.status, 409);
  assert.match(dup.text, /pending_arbitration_duplicate/);

  const resolved = await srv.request('POST', '/api/arbitration/pending/ARB-001/resolve', {
    resolution: '后发 G-999 明确撤销；旧文不再执行。',
  });
  assert.equal(resolved.status, 200);
  assert.equal(resolved.body.status, 'resolved');
  assert.equal(resolved.body.conflict, entry.conflict, '解决不覆盖原冲突事实');

  const openAfter = await srv.request('GET', '/api/arbitration/pending?status=open');
  assert.deepEqual(openAfter.body.items, []);

  const again = await srv.request('POST', '/api/arbitration/pending/ARB-001/resolve', {
    resolution: '再次解决',
  });
  assert.equal(again.status, 409);
  assert.match(again.text, /pending_arbitration_already_resolved/);

  const missing = await srv.request('POST', '/api/arbitration/pending/ARB-404/resolve', {
    resolution: '不存在',
  });
  assert.equal(missing.status, 404);
  assert.match(missing.text, /pending_arbitration_not_found/);

  const jsonlPath = path.join(srv.dataDir, 'pending-arbitration.jsonl');
  const lines = fs.readFileSync(jsonlPath, 'utf8').trim().split('\n').map((line) => JSON.parse(line));
  assert.deepEqual(lines.map((line) => line.type), ['add', 'resolve']);
});
