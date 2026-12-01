// 闸门路径归属判定：judgeMutate 对业务面与非业务面都必须给出确定结论。
// 非业务面（tools／ledger／artifacts／仓库根文档／仓库外）不是「按批次归属」，而是「批外公共面」，
// 因此本文件判的是「该路径落在哪一类」，不是「属于哪个 B<NN>」。
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadPlan, loadPathSeqs, judgeMutate, judgeScope, emitScope, hasScope, parseScope } from '../../tools/lib/scope.mjs';

const { seqBatch } = loadPlan();
const pathSeqs = loadPathSeqs();
const judge = (pattern, batch = 'B05') => judgeMutate(pattern, batch, { seqBatch, pathSeqs });

test('scope-gate: B10 M3 approval covers the declared literal path and seq only', () => {
  const path = 'src/server/http/routes.js';
  const approved = { BATCH: 'B10', SEQ: ['84', '1105'], MUTATE: [path] };

  assert.deepEqual(judgeScope(approved, [approved]).problems, []);
  assert.ok(judgeScope(approved).problems.length > 0);
  assert.ok(judgeScope({ ...approved, SEQ: ['84'] }, [approved]).problems.length > 0);
  assert.ok(judgeScope({ ...approved, MUTATE: ['src/server/http/**'] }, [approved]).problems.length > 0);
  const otherPath = 'src/server/platform/refresh.js';
  const result = judgeScope({ ...approved, MUTATE: [path, otherPath] }, [approved]);
  assert.deepEqual(result.usedApprovals.map(({ path }) => path), [path]);
  assert.equal(result.problems.length, 1);
  assert.ok(result.problems[0].includes(otherPath));
});

// 单批样本按现行用例引用现取：后续批次引用某目录会让它变跨批，写死目录名会随之失效。
function singleBatchSample() {
  const batchesByDir = new Map();
  for (const [file, seqs] of pathSeqs) {
    const segs = file.split('/');
    for (let depth = 2; depth < segs.length; depth += 1) {
      const dir = segs.slice(0, depth).join('/');
      if (!batchesByDir.has(dir)) batchesByDir.set(dir, new Set());
      for (const seq of seqs) batchesByDir.get(dir).add(seqBatch.get(seq));
    }
  }
  const found = [...batchesByDir.keys()].sort()
    .map((dir) => ({ glob: `${dir}/**`, batches: [...batchesByDir.get(dir)] }))
    .find(({ batches }) => batches.length === 1 && batches[0]);
  assert.ok(found, '现行用例引用里没有单批 src 目录');
  return { glob: found.glob, batch: found.batches[0] };
}

test('scope-gate: src 合法路径仍判归属批次', () => {
  const { glob, batch } = singleBatchSample();
  const r = judge(glob, batch);
  assert.equal(r.ok, true, r.reason);
  assert.deepEqual(r.batches, [batch]);
});

test('scope-gate: src 跨批路径 FAIL 且指出真实归属', () => {
  const r = judge('src/server/crawl/gates.js');
  assert.equal(r.ok, false);
  assert.match(r.reason, /B04/);
});

test('scope-gate: src 下无用例引用的文件 FAIL', () => {
  const r = judge('src/server/similarity/no-such-module.js');
  assert.equal(r.ok, false);
  assert.match(r.reason, /无|无法|没有/);
});

test('scope-gate: tools/ 是批外公共面，任何批次都放行且说明理由', () => {
  for (const p of ['tools/**', 'tools/lib/scope.mjs', 'tools/check-dispatch.mjs']) {
    for (const batch of ['B05', 'B09']) {
      const r = judge(p, batch);
      assert.equal(r.ok, true, `${p} @ ${batch}: ${r.reason}`);
      assert.match(r.reason, /批外公共面/);
    }
  }
});

test('scope-gate: tests/ ledger/ 与仓库根文档是批外公共面', () => {
  for (const p of ['tests/**', 'tests/tools/scope-gate.test.mjs', 'ledger/**', 'ledger/BATCH_PLAN.csv', 'AGENTS.md', 'PLAYBOOK.md']) {
    const r = judge(p);
    assert.equal(r.ok, true, `${p}: ${r.reason}`);
    assert.match(r.reason, /批外公共面/);
  }
});

test('scope-gate: artifacts 非 B<NN> 目录是批外公共面', () => {
  for (const p of ['artifacts/tools/**', 'artifacts/rule-ledger/**', 'artifacts/acceptance/**']) {
    const r = judge(p);
    assert.equal(r.ok, true, `${p}: ${r.reason}`);
    assert.match(r.reason, /批外公共面/);
  }
});

test('scope-gate: artifacts/B<NN> 仍按目录名判批次，跨批 FAIL', () => {
  assert.equal(judge('artifacts/B05/**').ok, true);
  const r = judge('artifacts/B06/**');
  assert.equal(r.ok, false);
  assert.match(r.reason, /B06/);
});

test('scope-gate: 仓库外路径不是批外公共面，须 FAIL', () => {
  for (const p of ['D:/tmp/x.cjs', 'D:\\tmp\\codex-group-nomcp.cjs', '/etc/passwd']) {
    const r = judge(p);
    assert.equal(r.ok, false, `${p} 不该放行：${r.reason}`);
  }
});

test('scope-gate: 批外公共面分类里不含任何路径→批次映射', () => {
  // 若某路径被判为批外公共面，它对任意批次都必须同样放行——出现差别即说明藏了批次映射。
  const samples = ['tools/lib/scope.mjs', 'ledger/BATCH_PLAN.csv', 'artifacts/tools/x.md', 'AGENTS.md'];
  for (const p of samples) {
    const verdicts = ['B00', 'B05', 'B12'].map((b) => judge(p, b));
    assert.deepEqual(
      verdicts.map((v) => v.ok),
      [true, true, true],
      `${p} 的放行结果随批次变化，说明存在批次映射`,
    );
    assert.equal(new Set(verdicts.map((v) => v.reason)).size, 1, `${p} 的理由随批次变化`);
  }
});

test('scope-gate: 纯基建单可不带 SEQ（SEQ 留空仍 PASS）', () => {
  const r = judgeScope({ BATCH: 'B05', SEQ: [], MUTATE: ['tools/lib/scope.mjs'] });
  assert.deepEqual(r.problems, []);
});

test('scope-gate: 只要有一条 src 路径，SEQ 就仍强制', () => {
  const { glob, batch } = singleBatchSample();
  const r = judgeScope({ BATCH: batch, SEQ: [], MUTATE: ['tools/lib/scope.mjs', glob] });
  assert.equal(r.problems.length, 1, r.problems.join(' / '));
  assert.match(r.problems[0], /缺 SEQ/);
});

test('scope-gate: 缺 SEQ 且 MUTATE 跨批，仍报跨批而不是被空 SEQ 掩护', () => {
  const r = judgeScope({ BATCH: 'B05', SEQ: [], MUTATE: ['src/server/crawl/gates.js'] });
  assert.ok(r.problems.some((p) => /B04/.test(p)), r.problems.join(' / '));
  assert.ok(r.problems.some((p) => /缺 SEQ/.test(p)), r.problems.join(' / '));
});

test('scope-gate: 纯基建单的 MUTATE 含只读分区仍 FAIL', () => {
  const r = judgeScope({ BATCH: 'B05', SEQ: [], MUTATE: ['_intake/extracted/**'] });
  assert.ok(r.problems.some((p) => /只读分区/.test(p)), r.problems.join(' / '));
});

test('scope-gate: 空 SEQ= 的块可解析、算有块、且判 PASS', () => {
  const block = emitScope({ batch: 'B05', seq: [], mutate: ['tools/**'] });
  assert.equal(block, 'BATCH=B05\nSEQ=\nMUTATE=tools/**');
  assert.equal(hasScope(block), true);
  const parsed = parseScope(block);
  assert.deepEqual(parsed, { BATCH: 'B05', SEQ: [], MUTATE: ['tools/**'] });
  assert.deepEqual(judgeScope(parsed).problems, []);
});

test('scope-gate: 缺 MUTATE 的块仍算无块', () => {
  assert.equal(hasScope('BATCH=B05\nSEQ=\n'), false);
});

// —— r2：形状不得绕过 src/ 判定。判定必须按「实际落到的路径」，不是字面前缀。

test('scope-gate r2: 裸通配 ** 覆盖整仓，必须 FAIL', () => {
  const r = judge('**');
  assert.equal(r.ok, false, r.reason);
  assert.match(r.reason, /通配|覆盖/);
});

test('scope-gate r2: 裸通配 * 覆盖顶层（含 src/），必须 FAIL', () => {
  const r = judge('*');
  assert.equal(r.ok, false, r.reason);
  assert.match(r.reason, /通配|覆盖/);
});

test('scope-gate r2: tools/../src/... 消解后指向 B04，必须 FAIL 并指出 B04', () => {
  const r = judge('tools/../src/server/crawl/gates.js');
  assert.equal(r.ok, false, r.reason);
  assert.match(r.reason, /B04/);
});

test('scope-gate r2: tests/../src/... 同样消解到 src，必须 FAIL 并指出 B04', () => {
  const r = judge('tests/../src/server/crawl/gates.js');
  assert.equal(r.ok, false, r.reason);
  assert.match(r.reason, /B04/);
});

test('scope-gate r2: 带 .. 的 src 通配与直接写同判同理由', () => {
  const a = judge('tools/../src/server/similarity/**');
  const b = judge('src/server/similarity/**');
  assert.equal(a.ok, b.ok);
  assert.equal(a.reason, b.reason);
  assert.deepEqual(a.batches, b.batches);
});

test('scope-gate r2: 大小写不造成分叉（SRC/ 与 src/ 同判）', () => {
  const a = judge('SRC/server/crawl/gates.js');
  const b = judge('src/server/crawl/gates.js');
  assert.equal(a.ok, b.ok);
  assert.equal(a.reason, b.reason);
});

test('scope-gate r2: src/../tools/x 与 tools/x 同判', () => {
  const a = judge('src/../tools/x');
  const b = judge('tools/x');
  assert.equal(a.ok, b.ok);
  assert.equal(a.reason, b.reason);
});

test('scope-gate r2: 上跳越界的 .. 仍判仓库外', () => {
  const r = judge('../outside/x.js');
  assert.equal(r.ok, false, r.reason);
  assert.match(r.reason, /仓库外/);
});
