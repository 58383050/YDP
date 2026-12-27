// 有效验收矩阵结构校验：带引号/多行 CSV、独立 ID/状态、来源 ID 前导零折叠、源映射与替换去向、
// 19 历史后发、1120 完整覆盖、引用有效性及各类负例；历史 555 行矩阵不得冒充新矩阵。
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  ROOT, loadLedger, toCsv, buildValidFixture, EFFECTIVE_HEADER, COVERAGE_HEADER,
} from './helpers/effective-fixture.mjs';
import { parseCsv, csvRecords } from '../../tools/lib/csv.mjs';
import {
  validateEffectiveAcceptance, loadLedgerRecords, parseSeqCell, splitRefs, HISTORICAL_POST_IDS,
} from '../../tools/lib/effective-acceptance.mjs';

const ledger = loadLedger();
const validate = (eff, cov) => validateEffectiveAcceptance({
  effectiveText: toCsv(EFFECTIVE_HEADER, eff),
  coverageText: toCsv(COVERAGE_HEADER, cov),
  ledgerRecords: ledger,
});
const hasProblem = (r, prefix, re) => r.problems.some((p) => p.startsWith(prefix) && re.test(p));

test('effective: CSV 解析支持引号、逗号、双引号转义、多行与 BOM', () => {
  const text = '\uFEFFa,b,c\r\n"x,1","line1\nline2 ""q""","tail"\r\n';
  const { rows, errors } = parseCsv(text);
  assert.deepEqual(errors, []);
  assert.deepEqual(rows, [['a', 'b', 'c'], ['x,1', 'line1\nline2 "q"', 'tail']]);
  const rec = csvRecords(text);
  assert.deepEqual(rec.header, ['a', 'b', 'c']);
  assert.equal(rec.records.length, 1);
  assert.equal(rec.records[0].cells[1], 'line1\nline2 "q"');
  assert.ok(parseCsv('"unclosed').errors.length > 0);
});

test('effective: 引用/序号解析辅助函数', () => {
  assert.deepEqual(splitRefs('EA-1; EA-2，EA-3、—'), ['EA-1', 'EA-2', 'EA-3']);
  assert.deepEqual(parseSeqCell('1,3-5;SUP-01/新增').seqs, [1, 3, 4, 5]);
  assert.deepEqual(parseSeqCell('1,3-5;SUP-01/新增').tokens, ['SUP-01', '新增']);
  assert.equal(HISTORICAL_POST_IDS.length, 19);
});

test('effective: 合成完整样本（真实 1120 账本 + 19 后发）结构 PASS', () => {
  const f = buildValidFixture(ledger);
  const r = validateEffectiveAcceptance({ effectiveText: f.effectiveText, coverageText: f.coverageText, ledgerRecords: ledger });
  assert.deepEqual(r.problems, []);
  assert.equal(r.stats.ledgerRecords, 1120);
  assert.equal(r.stats.originalCovered, 1120);
  assert.equal(r.stats.postCovered, 19);
  assert.equal(r.stats.latestRulingRows, 1);
  assert.equal(r.stats.dispositionCounts['全部覆盖'], 1);
  assert.equal(r.stats.dispositionCounts['重复'], 1);
  assert.equal(r.stats.dispositionCounts['非验收元数据'], 1);
});

test('effective CLI: 合成样本 PASS，输出明确仅结构校验', () => {
  const f = buildValidFixture(ledger);
  const dir = mkdtempSync(join(tmpdir(), 'r275-eff-'));
  try {
    const effPath = join(dir, 'effective-acceptance.csv');
    const covPath = join(dir, 'source-coverage.csv');
    writeFileSync(effPath, f.effectiveText, 'utf8');
    writeFileSync(covPath, f.coverageText, 'utf8');
    const res = spawnSync(process.execPath, ['tools/verify-effective-acceptance.mjs', '--effective', effPath, '--coverage', covPath], {
      cwd: ROOT,
      encoding: 'utf8',
    });
    assert.equal(res.status, 0, res.stdout + res.stderr);
    assert.match(res.stdout, /PASS E5 1120 源记录完整覆盖/);
    assert.match(res.stdout, /PASS EFFECTIVE-ACCEPTANCE（仅结构校验/);
    const noArgs = spawnSync(process.execPath, ['tools/verify-effective-acceptance.mjs'], { cwd: ROOT, encoding: 'utf8' });
    assert.equal(noArgs.status, 2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('effective 负例：缺失/重复/坏引用/空状态/坏处置', () => {
  const f = buildValidFixture(ledger);
  const clone = () => ({ eff: f.eff.map((r) => [...r]), cov: f.cov.map((r) => [...r]) });

  {
    const { eff, cov } = clone();
    const r = validate(eff, cov.filter((row) => row[0] !== '100'));
    assert.ok(hasProblem(r, 'E5', /漏 1 条/), r.problems.join(' / '));
  }
  {
    const { eff, cov } = clone();
    cov.push([...cov.find((row) => row[0] === '2')]);
    const r = validate(eff, cov);
    assert.ok(hasProblem(r, 'E4', /来源ID 重复：2/), r.problems.join(' / '));
  }
  {
    const { eff, cov } = clone();
    const dup = [...cov.find((row) => row[0] === '2')];
    dup[0] = 'seq:02';
    cov.push(dup);
    const r = validate(eff, cov);
    assert.ok(hasProblem(r, 'E4', /来源ID 重复：2/), r.problems.join(' / '));
  }
  {
    const { eff, cov } = clone();
    const row = eff.find((x) => x[0] === 'EA-2');
    eff.push([...row]);
    const r = validate(eff, cov);
    assert.ok(hasProblem(r, 'E2', /验收条款ID 重复：EA-2/), r.problems.join(' / '));
  }
  {
    const { eff, cov } = clone();
    eff.find((x) => x[0] === 'EA-2')[11] = '';
    const r = validate(eff, cov);
    assert.ok(hasProblem(r, 'E2', /缺独立状态/), r.problems.join(' / '));
  }
  {
    const { eff, cov } = clone();
    cov.find((x) => x[0] === '5')[3] = 'EA-NOPE';
    const r = validate(eff, cov);
    assert.ok(hasProblem(r, 'E7', /引用不存在的验收条款ID：EA-NOPE/), r.problems.join(' / '));
  }
  {
    const { eff, cov } = clone();
    cov.find((x) => x[0] === '2')[2] = '随便';
    const r = validate(eff, cov);
    assert.ok(hasProblem(r, 'E4', /处置「随便」越界/), r.problems.join(' / '));
  }
  {
    const { eff, cov } = clone();
    cov.find((x) => x[0] === '2')[1] = '最新裁决';
    const r = validate(eff, cov);
    assert.ok(hasProblem(r, 'E4', /来源类别应为「原始1120」/), r.problems.join(' / '));
  }
});

test('effective 负例：全部覆盖/重复/非验收元数据处置约束', () => {
  const f = buildValidFixture(ledger);
  const clone = () => ({ eff: f.eff.map((r) => [...r]), cov: f.cov.map((r) => [...r]) });

  {
    const { eff, cov } = clone();
    const row = cov.find((x) => x[2] === '全部覆盖');
    row[4] = '—';
    const r = validate(eff, cov);
    assert.ok(hasProblem(r, 'E8', /全部覆盖.*缺替代条款ID/), r.problems.join(' / '));
  }
  {
    const { eff, cov } = clone();
    const row = cov.find((x) => x[2] === '全部覆盖');
    row[3] = 'EA-0001';
    const r = validate(eff, cov);
    assert.ok(hasProblem(r, 'E8', /全部覆盖.*不得保留旧有效条款ID/), r.problems.join(' / '));
  }
  {
    const { eff, cov } = clone();
    cov.find((x) => x[2] === '重复')[5] = '';
    const r = validate(eff, cov);
    assert.ok(hasProblem(r, 'E8', /重复.*缺说明/), r.problems.join(' / '));
  }
  {
    const { eff, cov } = clone();
    cov.find((x) => x[2] === '非验收元数据')[5] = '';
    const r = validate(eff, cov);
    assert.ok(hasProblem(r, 'E8', /非验收元数据.*缺原因说明/), r.problems.join(' / '));
  }
});

test('effective 负例：原始规则序号坏引用、19 历史后发缺失、孤立条款、缺列', () => {
  const f = buildValidFixture(ledger);
  const clone = () => ({ eff: f.eff.map((r) => [...r]), cov: f.cov.map((r) => [...r]) });

  {
    const { eff, cov } = clone();
    eff.find((x) => x[0] === 'EA-2')[1] = '99999';
    const r = validate(eff, cov);
    assert.ok(hasProblem(r, 'E3', /99999 不在 ledger\/rules\.jsonl/), r.problems.join(' / '));
  }
  {
    const { eff, cov } = clone();
    eff.find((x) => x[0] === 'EA-2')[1] = '—';
    const r = validate(eff, cov);
    assert.ok(hasProblem(r, 'E3', /无有效引用/), r.problems.join(' / '));
  }
  {
    const { eff, cov } = clone();
    eff.find((x) => x[0] === 'EA-2')[1] = 'UNKNOWN-9';
    const r = validate(eff, cov);
    assert.ok(hasProblem(r, 'E3', /引用未知：UNKNOWN-9/), r.problems.join(' / '));
  }
  {
    const { eff, cov } = clone();
    const r = validate(eff.filter((x) => x[0] !== 'EA-SUP-01'), cov.filter((x) => x[0] !== 'SUP-01'));
    assert.ok(hasProblem(r, 'E6', /SUP-01/), r.problems.join(' / '));
  }
  {
    const { eff, cov } = clone();
    eff.push(['EA-ORPHAN', '新增', '新增', 'x', 'B03', '孤立条款', '—', '计划', '—', '—', '—', '待复核', '第二阶段']);
    const r = validate(eff, cov);
    assert.ok(hasProblem(r, 'E7', /未被 source-coverage 引用：EA-ORPHAN/), r.problems.join(' / '));
  }
  {
    const effText = toCsv(EFFECTIVE_HEADER.filter((h) => h !== '状态'), f.eff.map((r) => r.filter((_, i) => i !== 11)));
    const r = validateEffectiveAcceptance({ effectiveText: effText, coverageText: f.coverageText, ledgerRecords: ledger });
    assert.ok(hasProblem(r, 'E1', /缺列：状态/), r.problems.join(' / '));
  }
  {
    const { cov } = clone();
    const r = validate([], cov);
    assert.ok(hasProblem(r, 'E2', /有效矩阵无验收条款/), r.problems.join(' / '));
  }
});

test('effective: 历史 555 行旧矩阵不能冒充新有效矩阵（CLI 与函数均 FAIL）', () => {
  const legacyPath = join(ROOT, 'artifacts/acceptance/G_需求到新实现_验收矩阵.csv');
  const legacyText = readFileSync(legacyPath, 'utf8');
  const r = validateEffectiveAcceptance({ effectiveText: legacyText, coverageText: legacyText, ledgerRecords: ledger });
  assert.ok(r.problems.some((p) => p.startsWith('E1') && /缺列/.test(p)), r.problems.slice(0, 3).join(' / '));
  const res = spawnSync(process.execPath, [
    'tools/verify-effective-acceptance.mjs', '--effective', legacyPath, '--coverage', legacyPath,
  ], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(res.status, 1, res.stdout + res.stderr);
  assert.match(res.stdout, /FAIL EFFECTIVE-ACCEPTANCE/);
});

test('effective: 真实原始规则账可读且为 1120 条', () => {
  const real = loadLedgerRecords(join(ROOT, 'ledger/rules.jsonl'));
  assert.equal(real.length, 1120);
  assert.equal(new Set(real.map((x) => x.seq)).size, 1120);
});

test('effective: 兼容规则ID/原始出处合并表头与 seq: 前缀来源ID', () => {
  const f = buildValidFixture(ledger);
  const effHeader = [...EFFECTIVE_HEADER.slice(0, 2), '规则ID/原始出处', ...EFFECTIVE_HEADER.slice(4)];
  const effRows = f.eff.map((r) => [...r.slice(0, 2), `${r[2]}/${r[3]}`, ...r.slice(4)]);
  const covRows = f.cov.map((r) => [/^\d+$/.test(r[0]) ? `seq:${r[0]}` : r[0], ...r.slice(1)]);
  const r = validateEffectiveAcceptance({
    effectiveText: toCsv(effHeader, effRows),
    coverageText: toCsv(COVERAGE_HEADER, covRows),
    ledgerRecords: ledger,
  });
  assert.deepEqual(r.problems, []);
});
