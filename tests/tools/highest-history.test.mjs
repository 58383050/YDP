// 最高要求五项头：现行默认、历史复验入口、旧头不可默认通过、strict 改法词保留。
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT } from './helpers/effective-fixture.mjs';
import { requiredLines, dispatchHead, HISTORY_AGENTS_PATH } from '../../tools/lib/highest.mjs';

const CURRENT_DISPATCH = 'artifacts/B03/circle-y123-20261218/dispatch-group-agents-validator-alignment.md';
const OLD_DISPATCH = 'artifacts/B03/circle-y123-20261218/dispatch-group-full-grill-acceptance-rebuild.md';
const runCheck = (args) => spawnSync(process.execPath, ['tools/check-dispatch.mjs', ...args], {
  cwd: ROOT,
  encoding: 'utf8',
});

test('highest: 现行五项动态抽取来自精简 AGENTS.md', () => {
  const lines = requiredLines();
  assert.equal(lines.length, 5);
  assert.ok(lines[0].startsWith('1. **功能完整**'));
  assert.ok(lines.every((line, index) => line.startsWith(`${index + 1}. **`)));
  const head = dispatchHead();
  assert.ok(head.startsWith('判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：'));
  for (const l of lines) assert.ok(head.includes(l));
});

test('highest: 历史复验只读指定归档旧原文，且与现行头不同', () => {
  assert.ok(existsSync(HISTORY_AGENTS_PATH));
  const oldLines = requiredLines({ source: 'history' });
  const curLines = requiredLines();
  assert.equal(oldLines.length, 11);
  assert.ok(oldLines[0].startsWith('1. **功能完整**'));
  assert.ok(oldLines.some((l) => l.includes('原始 grill 勾选表')));
  assert.notDeepEqual(oldLines, curLines);
  assert.throws(() => requiredLines({ source: 'unknown' }), /未知最高要求来源/);
});

test('highest CLI: 旧头默认 FAIL，显式 --history 才复验通过', () => {
  const cur = runCheck([CURRENT_DISPATCH]);
  assert.equal(cur.status, 0, cur.stdout + cur.stderr);
  assert.match(cur.stdout, /OK .*\(5 lines\)/);

  const oldDefault = runCheck([OLD_DISPATCH]);
  assert.equal(oldDefault.status, 1, oldDefault.stdout + oldDefault.stderr);
  assert.match(oldDefault.stdout, /FAIL .*missing \d+\/5/);

  const oldHistory = runCheck(['--history', OLD_DISPATCH]);
  assert.equal(oldHistory.status, 0, oldHistory.stdout + oldHistory.stderr);
  assert.match(oldHistory.stdout, /MODE 历史复验/);
  assert.match(oldHistory.stdout, /仅比对旧派单五项头/);
  assert.match(oldHistory.stdout, /OK .*\(11 lines\)/);

  const oldHistoryStrict = runCheck(['--history', '--strict', OLD_DISPATCH]);
  assert.equal(oldHistoryStrict.status, 0, oldHistoryStrict.stdout + oldHistoryStrict.stderr);
  assert.match(oldHistoryStrict.stdout, /PASS .*five-lines=11/);
  assert.match(oldHistoryStrict.stdout, /PASS .*scope BATCH=B03/);
  assert.match(oldHistoryStrict.stdout, /PASS .*method-words=0/);
});

test('highest CLI: 现行头不因 --history 放行，--history 不能生成新派单头', () => {
  const curAsHistory = runCheck(['--history', CURRENT_DISPATCH]);
  assert.equal(curAsHistory.status, 1, curAsHistory.stdout + curAsHistory.stderr);
  assert.match(curAsHistory.stdout, /FAIL .*missing \d+\/11/);

  const dir = mkdtempSync(join(tmpdir(), 'r275-highest-'));
  try {
    const out = join(dir, 'head.md');
    const r = runCheck(['--history', '--emit', out]);
    assert.equal(r.status, 2);
    assert.match(r.stderr, /--history 只用于既有派单复验/);
    assert.equal(existsSync(out), false);

    const emit = runCheck(['--emit']);
    assert.equal(emit.status, 0, emit.stdout + emit.stderr);
    assert.equal(emit.stdout, dispatchHead());
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('highest CLI: --strict 仍扫非引用行改法词，引用区豁免', () => {
  const dir = mkdtempSync(join(tmpdir(), 'r275-highest-'));
  try {
    const bad = join(dir, 'bad.md');
    writeFileSync(bad, `${dispatchHead()}\n## 任务\n\n请改为另一种做法。\n\nBATCH=B03\nSEQ=\nMUTATE=tools/lib/scope.mjs\n`, 'utf8');
    const badRes = runCheck(['--strict', bad]);
    assert.equal(badRes.status, 1, badRes.stdout + badRes.stderr);
    assert.match(badRes.stdout, /FAIL .*改法词 1 处/);

    const ok = join(dir, 'ok.md');
    writeFileSync(ok, `${dispatchHead()}\n## 任务\n\n> 改为（引用区豁免）\n保持现状。\n\nBATCH=B03\nSEQ=\nMUTATE=tools/lib/scope.mjs\n`, 'utf8');
    const okRes = runCheck(['--strict', ok]);
    assert.equal(okRes.status, 0, okRes.stdout + okRes.stderr);
    assert.match(okRes.stdout, /PASS .*method-words=0/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
