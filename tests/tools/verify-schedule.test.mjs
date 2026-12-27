// verify-schedule：默认历史过渡模式明确标历史；候选模式接入有效矩阵结构校验并拒绝旧矩阵冒充。
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT, loadLedger, toCsv, buildValidFixture, EFFECTIVE_HEADER, COVERAGE_HEADER } from './helpers/effective-fixture.mjs';

const run = (args) => spawnSync(process.execPath, ['tools/verify-schedule.mjs', ...args], {
  cwd: ROOT,
  encoding: 'utf8',
});

test('verify-schedule: 默认过渡模式保留 S1–S5 与历史 S6，并明确未验证有效矩阵', () => {
  const r = run([]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  for (const id of ['S1', 'S2', 'S3', 'S4', 'S5']) assert.match(r.stdout, new RegExp(`PASS ${id} `));
  assert.match(r.stdout, /PASS S6 后发需求对应（历史过渡）/);
  assert.match(r.stdout, /MODE 历史过渡/);
  assert.match(r.stdout, /未验证有效矩阵/);
  assert.match(r.stdout.trim().split(/\r?\n/).pop(), /^PASS SCHEDULE/);
});

test('verify-schedule: 候选模式用真实账本 + 合成有效矩阵复验 PASS', () => {
  const f = buildValidFixture(loadLedger());
  const dir = mkdtempSync(join(tmpdir(), 'r275-sched-'));
  try {
    const eff = join(dir, 'effective-acceptance.csv');
    const cov = join(dir, 'source-coverage.csv');
    writeFileSync(eff, f.effectiveText, 'utf8');
    writeFileSync(cov, f.coverageText, 'utf8');
    const r = run(['--effective', eff, '--coverage', cov]);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /MODE 候选模式/);
    assert.match(r.stdout, /SKIP S6 后发需求对应（历史过渡）/);
    assert.match(r.stdout, /PASS E5 1120 源记录完整覆盖/);
    assert.match(r.stdout.trim().split(/\r?\n/).pop(), /^PASS SCHEDULE/);

    const missing = run(['--effective', eff]);
    assert.equal(missing.status, 2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('verify-schedule: 候选模式对缺失覆盖与旧 555 行矩阵 FAIL', () => {
  const f = buildValidFixture(loadLedger());
  const dir = mkdtempSync(join(tmpdir(), 'r275-sched-'));
  try {
    const eff = join(dir, 'effective-acceptance.csv');
    const cov = join(dir, 'source-coverage.csv');
    writeFileSync(eff, f.effectiveText, 'utf8');
    writeFileSync(cov, toCsv(COVERAGE_HEADER, f.cov.filter((row) => row[0] !== '50')), 'utf8');
    const bad = run(['--effective', eff, '--coverage', cov]);
    assert.equal(bad.status, 1, bad.stdout + bad.stderr);
    assert.match(bad.stdout, /FAIL E5 1120 源记录完整覆盖/);
    assert.match(bad.stdout.trim().split(/\r?\n/).pop(), /^FAIL SCHEDULE/);

    const legacy = join(ROOT, 'artifacts/acceptance/G_需求到新实现_验收矩阵.csv');
    const legacyRun = run(['--effective', legacy, '--coverage', legacy]);
    assert.equal(legacyRun.status, 1, legacyRun.stdout + legacyRun.stderr);
    assert.match(legacyRun.stdout, /FAIL SCHEDULE/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
