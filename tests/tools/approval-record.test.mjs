import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, judgeScope } from '../../tools/lib/scope.mjs';
import { loadApprovalRecords } from '../../tools/lib/approval-record.mjs';
import { requiredLines } from '../../tools/lib/highest.mjs';

const recordPath = 'artifacts/B03/circle-y123-20261218/approval-record-fixtures/simple.md';
const recordAbs = join(ROOT, recordPath);
const sharedPath = 'src/server/http/routes.js';
const fixtureDir = join(ROOT, 'artifacts/B03/circle-y123-20261218/approval-record-fixtures');
const dispatchPath = join(fixtureDir, 'dispatch.md');
const strictText = `${requiredLines().join('\n')}
APPROVAL=${recordPath}
BATCH=B03
SEQ=3
MUTATE=${sharedPath}
`;

test.before(() => {
  mkdirSync(fixtureDir, { recursive: true });
  writeFileSync(recordAbs, `BATCH=B03\nSEQ=3\nMUTATE=${sharedPath}\n`);
  writeFileSync(dispatchPath, strictText);
});

test.after(() => {
  rmSync(fixtureDir, { recursive: true, force: true });
});

function strictFile(approvalRecord) {
  const args = ['tools/check-dispatch.mjs', '--strict'];
  if (approvalRecord) args.push('--approval-record', approvalRecord);
  return spawnSync(process.execPath, [...args, dispatchPath], {
    cwd: ROOT, encoding: 'utf8', env: { ...process.env, TEST_APPROVAL_ONLY: '1' },
  });
}

test('approval-record: 显式新记录按结构化范围精确关联', () => {
  const strict = strictFile(recordPath);
  assert.equal(strict.status, 0, strict.stdout + strict.stderr);
  assert.match(strict.stdout, /approval artifacts\/B03[^\n]*simple\.md/);
});

test('approval-record: 单个 CLI 可同时显式提供多份记录', () => {
  const secondPath = 'artifacts/B03/circle-y123-20261218/approval-record-fixtures/second.md';
  writeFileSync(join(fixtureDir, 'second.md'), `BATCH=B03\nSEQ=3\nMUTATE=${sharedPath}\n`);
  const secondDispatch = join(fixtureDir, 'second-dispatch.md');
  writeFileSync(secondDispatch, `${strictText}APPROVAL=${secondPath}\n`);
  const result = spawnSync(process.execPath, [
    'tools/check-dispatch.mjs', '--strict', '--approval-record', recordPath,
    '--approval-record', secondPath, secondDispatch,
  ], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stdout + result.stderr);
});

test('approval-record: 允许批准尚待创建的新文件路径', () => {
  const newPath = 'src/server/new-approval-target.js';
  const newRecord = join(fixtureDir, 'new-file.md');
  const newDispatch = join(fixtureDir, 'new-file-dispatch.md');
  writeFileSync(newRecord, `BATCH=B03\nSEQ=3\nMUTATE=${newPath}\n`);
  writeFileSync(newDispatch, `${requiredLines().join('\n')}\nAPPROVAL=artifacts/B03/circle-y123-20261218/approval-record-fixtures/new-file.md\nBATCH=B03\nSEQ=3\nMUTATE=${newPath}\n`);
  const result = spawnSync(process.execPath, [
    'tools/check-dispatch.mjs', '--strict', '--approval-record', 'artifacts/B03/circle-y123-20261218/approval-record-fixtures/new-file.md', newDispatch,
  ], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stdout + result.stderr);
});

test('approval-record: 未显式提供时新路径仍拒绝', () => {
  const strict = strictFile();
  assert.equal(strict.status, 1);
  assert.match(strict.stdout, new RegExp(`MUTATE ${sharedPath}`));
});

test('approval-record: 无匹配记录仍拒绝', () => {
  writeFileSync(join(fixtureDir, 'no-match.md'), 'BATCH=B03\nSEQ=3\nMUTATE=src/server/crawl/gates.js\n');
  const base = 'artifacts/B03/circle-y123-20261218/approval-record-fixtures/';
  const noMatch = judgeScope(parseScopeText(), loadApprovalRecords([`${base}no-match.md`]));
  assert.ok(noMatch.problems.some((p) => p.includes(sharedPath)), noMatch.problems.join(' / '));
});

test('approval-record: 错误批次/错误seq/只读/通配/仓库外记录 CLI 拒绝', () => {
  const cases = {
    'fake-batch.md': `BATCH=B99\nSEQ=3\nMUTATE=${sharedPath}\n`,
    'wrong-seq.md': `BATCH=B03\nSEQ=131\nMUTATE=${sharedPath}\n`,
    'readonly.md': 'BATCH=B03\nSEQ=3\nMUTATE=_intake/extracted/**\n',
    'wildcard.md': 'BATCH=B03\nSEQ=3\nMUTATE=artifacts/B03/circle-y123-20261218/approval-record-fixtures/*\n',
    'traversal.md': 'BATCH=B03\nSEQ=3\nMUTATE=artifacts/B03/../B03/circle-y123-20261218/approval-record-fixtures/report.md\n',
    'invalid.md': 'BATCH=B03\nSEQ=3\nMUTATE=.\n',
    'no-seq.md': `BATCH=B03\nSEQ=\nMUTATE=${sharedPath}\n`,
    'dir-target.md': 'BATCH=B03\nSEQ=3\nMUTATE=artifacts/B03/circle-y123-20261218/\n',
  };
  for (const [name, body] of Object.entries(cases)) {
    writeFileSync(join(fixtureDir, name), body);
    const result = strictFile(`artifacts/B03/circle-y123-20261218/approval-record-fixtures/${name}`);
    assert.equal(result.status, 2, `${name}: ${result.stdout}${result.stderr}`);
    assert.match(result.stderr, /FAIL approval-record/, name);
  }
});

test('approval-record: 真实但不匹配的批次记录只不覆盖，不冒充授权', () => {
  writeFileSync(join(fixtureDir, 'other-batch.md'), `BATCH=B04\nSEQ=131\nMUTATE=${sharedPath}\n`);
  const result = strictFile('artifacts/B03/circle-y123-20261218/approval-record-fixtures/other-batch.md');
  assert.equal(result.status, 1, result.stdout + result.stderr);
    assert.match(result.stdout, new RegExp(sharedPath));
});

test('approval-record: 显式传入但派单未 APPROVAL= 时不得静默放行', () => {
  const undeclaredPath = join(fixtureDir, 'undeclared.md');
  writeFileSync(undeclaredPath, `${requiredLines().join('\n')}\nBATCH=B03\nSEQ=3\nMUTATE=${sharedPath}\n`);
  const result = spawnSync(process.execPath, [
    'tools/check-dispatch.mjs', '--strict', '--approval-record', recordPath, undeclaredPath,
  ], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, new RegExp(`MUTATE ${sharedPath}`));
});

test('approval-record: 显式传入与派单声明不一致时，未声明记录不生效', () => {
  const result = spawnSync(process.execPath, [
    'tools/check-dispatch.mjs', '--strict', '--approval-record', recordPath, dispatchPath,
  ], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const mismatched = spawnSync(process.execPath, [
    'tools/check-dispatch.mjs', '--strict', '--approval-record', recordPath,
    'artifacts/B03/circle-y123-20261218/approval-record-fixtures/undeclared.md',
  ], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(mismatched.status, 1, mismatched.stdout + mismatched.stderr);
});

test('approval-record: 目录穿越与仓库外记录 CLI 拒绝', () => {
  const directory = strictFile('artifacts/B03/circle-y123-20261218/approval-record-fixtures');
  assert.equal(directory.status, 2, directory.stdout + directory.stderr);
  for (const outside of ['D:/tmp/outside.md', '../outside.md', 'docs/../artifacts/B03/circle-y123-20261218/approval-record-fixtures/simple.md']) {
    const result = strictFile(outside);
    assert.equal(result.status, 2, `${outside}: ${result.stdout}${result.stderr}`);
    assert.match(result.stderr, /FAIL approval-record/);
  }
});

test('approval-record: 多批记录必须每批都有真实 seq 锚点', () => {
  writeFileSync(join(fixtureDir, 'multi.md'), 'BATCH=B03,B04\nSEQ=3\nMUTATE=artifacts/B03/circle-y123-20261218/approval-record-fixtures/simple.md\n');
  const result = strictFile('artifacts/B03/circle-y123-20261218/approval-record-fixtures/multi.md');
  assert.equal(result.status, 2, result.stdout + result.stderr);
  assert.match(result.stderr, /B04/);
});

test('approval-record: 历史九份记录均可经显式入口加载', () => {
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
  assert.equal(loadApprovalRecords(records).length, records.length);
});

test('approval-record: 记录目标必须是具体文件，不得含通配或目录', () => {
  const cases = ['artifacts/B03/**', 'artifacts/B03/circle-y123-20261218/'];
  for (const target of cases) {
    writeFileSync(join(fixtureDir, 'bad-target.md'), `BATCH=B03\nSEQ=3\nMUTATE=${target}\n`);
    const result = strictFile('artifacts/B03/circle-y123-20261218/approval-record-fixtures/bad-target.md');
    assert.equal(result.status, 2, `${target}: ${result.stdout}${result.stderr}`);
  }
});

function parseScopeText() {
  return {
    BATCH: 'B03',
    SEQ: ['3'],
    MUTATE: [sharedPath],
  };
}
