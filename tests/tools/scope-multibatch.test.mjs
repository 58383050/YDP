// 显式多批次范围：合法跨批、未授权路径/seq、单批锚点冒充、只读保护、历史批准记录与旧单批回归。
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { ROOT } from './helpers/effective-fixture.mjs';
import {
  loadPlan, loadPathSeqs, judgeScope, parseScope, emitScope, hasScope, parseBatchList, deriveSeq,
} from '../../tools/lib/scope.mjs';

const { seqBatch } = loadPlan();
const pathSeqs = loadPathSeqs();

function singleBatchFile(batch) {
  for (const [file, seqs] of pathSeqs) {
    const bs = new Set([...seqs].map((s) => seqBatch.get(s)).filter(Boolean));
    if (bs.size === 1 && bs.has(batch)) {
      const seq = [...seqs].find((s) => seqBatch.get(s) === batch);
      return { file, seq };
    }
  }
  throw new Error(`现行用例引用里没有单批文件：${batch}`);
}

function multiBatchFile() {
  for (const [file, seqs] of pathSeqs) {
    const bs = [...new Set([...seqs].map((s) => seqBatch.get(s)).filter(Boolean))].sort();
    if (bs.length >= 2) {
      const seqByBatch = {};
      for (const b of bs) seqByBatch[b] = [...seqs].find((s) => seqBatch.get(s) === b);
      return { file, batches: bs, seqByBatch };
    }
  }
  throw new Error('现行用例引用里没有跨批路径');
}

const b03 = singleBatchFile('B03');
const b04 = singleBatchFile('B04');
const b05 = singleBatchFile('B05');
const both = { BATCH: 'B03,B04', SEQ: [String(b03.seq), String(b04.seq)], MUTATE: [b03.file, b04.file] };

test('multibatch: 显式多批次合法路径与真实 seq 通过', () => {
  const r = judgeScope(both);
  assert.deepEqual(r.problems, []);
  const withPublic = judgeScope({ ...both, MUTATE: [...both.MUTATE, 'tools/lib/scope.mjs'] });
  assert.deepEqual(withPublic.problems, []);
});

test('multibatch: 真实跨批路径在声明批次包含其全部归属时通过', () => {
  const m = multiBatchFile();
  const scope = {
    BATCH: m.batches.join(','),
    SEQ: m.batches.map((b) => String(m.seqByBatch[b])),
    MUTATE: [m.file],
  };
  const r = judgeScope(scope);
  assert.deepEqual(r.problems, []);
  assert.deepEqual(r.mutates[0].batches, m.batches);
});

test('multibatch: 未声明批次路径 FAIL 并指出真实归属', () => {
  const r = judgeScope({ ...both, MUTATE: [b03.file, b05.file] });
  assert.ok(r.problems.some((p) => /B05/.test(p) && /未声明|不在声明批次/.test(p)), r.problems.join(' / '));
});

test('multibatch: 未声明批次 seq FAIL', () => {
  const r = judgeScope({ ...both, SEQ: [...both.SEQ, String(b05.seq)] });
  assert.ok(r.problems.some((p) => p.includes(`SEQ ${b05.seq}`) && /B05/.test(p)), r.problems.join(' / '));
});

test('multibatch: 禁止单批 seq 锚点冒充多批全范围', () => {
  const r = judgeScope({ ...both, SEQ: [String(b03.seq)] });
  assert.ok(r.problems.some((p) => /B04/.test(p) && /锚点/.test(p)), r.problems.join(' / '));
});

test('multibatch: 旧单批范围仍拒绝跨批路径与未授权路径', () => {
  const r = judgeScope({ BATCH: 'B03', SEQ: [String(b03.seq)], MUTATE: [b04.file] });
  assert.ok(r.problems.some((p) => /B04/.test(p)), r.problems.join(' / '));
  const ro = judgeScope({ BATCH: 'B03,B04', SEQ: both.SEQ, MUTATE: ['_intake/extracted/**'] });
  assert.ok(ro.problems.some((p) => /只读分区/.test(p)), ro.problems.join(' / '));
  const frozen = judgeScope({ BATCH: 'B03,B04', SEQ: both.SEQ, MUTATE: ['sources/frozen/**'] });
  assert.ok(frozen.problems.some((p) => /只读分区/.test(p)), frozen.problems.join(' / '));
});

test('multibatch: 列表格式拒绝通配/区间/重复/空项/非法批次', () => {
  assert.deepEqual(parseBatchList('B03,B04'), { batches: ['B03', 'B04'], problems: [] });
  for (const [raw, re] of [
    ['B03,B03', /重复/],
    ['B03,', /空项/],
    ['B03*,B04', /合法批次/],
    ['B03-B04', /合法批次/],
    ['B03,B99', /不在 ledger/],
  ]) {
    const r = judgeScope({ BATCH: raw, SEQ: both.SEQ, MUTATE: both.MUTATE });
    assert.ok(r.problems.some((p) => re.test(p)), `${raw}: ${r.problems.join(' / ')}`);
  }
});

test('multibatch: emitScope/parseScope/deriveSeq 支持显式多批', () => {
  const block = emitScope({ batch: ['B03', 'B04'], seq: ['1', '2'], mutate: ['tools/**'] });
  assert.equal(block, 'BATCH=B03,B04\nSEQ=1,2\nMUTATE=tools/**');
  assert.equal(hasScope(block), true);
  assert.deepEqual(parseScope(block), { BATCH: 'B03,B04', SEQ: ['1', '2'], MUTATE: ['tools/**'] });
  const seqs = deriveSeq('B03,B04', [b03.file, b04.file]);
  assert.ok(seqs.includes(b03.seq) && seqs.includes(b04.seq), seqs.join(','));
  const cli = spawnSync(process.execPath, [
    'tools/check-dispatch.mjs', '--scope-emit', '--batch', 'B03,B04', '--mutate', `${b03.file},${b04.file}`,
  ], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(cli.status, 0, cli.stdout + cli.stderr);
  assert.match(cli.stdout, /^BATCH=B03,B04\r?\nSEQ=.*\d/m);
});

test('multibatch: 既有九个历史批准记录仍可核', () => {
  const records = [
    'artifacts/B10/m3/shared-routes-change-declaration.md',
    'artifacts/B02/refresh-account-uid/shared-login-change-declaration.md',
    'artifacts/B10/m3/shared-login-change-declaration.md',
    'artifacts/B10/m3/exit-chain-remediation-declaration.md',
    'artifacts/B10/m3/ui-change-declaration.md',
    'artifacts/B10/m3/settings-remediation-declaration.md',
    'artifacts/B10/m3/settings-commit-boundary-declaration.md',
    'artifacts/B10/m3/baseline-sse-declaration.md',
    'artifacts/B10/m3/baseline-name-event-declaration.md',
  ];
  for (const record of records) {
    const scope = parseScope(readFileSync(`${ROOT}/${record}`, 'utf8'));
    const r = judgeScope(scope, [{ ...scope, record }]);
    assert.deepEqual(r.problems, [], `${record}: ${r.problems.join(' / ')}`);
    assert.ok(r.usedApprovals.length > 0, `${record} 未用到批准记录`);
  }
});

test('multibatch: 多批范围批准记录须与声明批次和真实 seq 关联', () => {
  const r1Path = 'artifacts/B10/m3/shared-routes-change-declaration.md';
  const r2Path = 'artifacts/B02/refresh-account-uid/shared-login-change-declaration.md';
  const s1 = parseScope(readFileSync(`${ROOT}/${r1Path}`, 'utf8'));
  const s2 = parseScope(readFileSync(`${ROOT}/${r2Path}`, 'utf8'));
  // 两条批准记录分别锚定 B10 与 B02，且各自的目标路径均落在声明批次 B10,B02 之外（routes.js 与 B05 路径），
  // 确保两条跨批批准记录在多批范围下均实际触发核验，而不受黑盒测试移除内部导入后 login.js 归属收敛的影响。
  const a1 = { ...s1, record: r1Path };
  const a2 = { ...s2, MUTATE: [b05.file], record: r2Path };
  const approvals = [a1, a2];
  const scope = {
    BATCH: 'B10,B02',
    SEQ: [...s1.SEQ, ...s2.SEQ],
    MUTATE: [...a1.MUTATE, ...a2.MUTATE],
  };
  const ok = judgeScope(scope, approvals);
  assert.deepEqual(ok.problems, []);
  assert.equal(ok.usedApprovals.length, 2);
  const missingSeq = judgeScope({ ...scope, SEQ: s2.SEQ }, approvals);
  assert.ok(missingSeq.problems.length > 0);
  const missingSecondSeq = judgeScope({ ...scope, SEQ: s1.SEQ }, approvals);
  assert.ok(missingSecondSeq.problems.length > 0);
  const undeclared = judgeScope({ ...scope, BATCH: 'B02' }, approvals);
  assert.ok(undeclared.problems.some((p) => /B10/.test(p)));
  const undeclaredSecond = judgeScope({ ...scope, BATCH: 'B10' }, approvals);
  assert.ok(undeclaredSecond.problems.some((p) => /B02/.test(p)));
});
