// B06 M1 整改 r4-K5（最高要求 2「状态纪律」）：模块级可变状态的代码内登记必须与代码一致。
// 判据只取结构事实，不解析中文散文（守 2026-11-03 裁定）：
//   ① 每个模块级 `Vue.observable` 声明上方必须有 `@state-holder` 标记行，且字段名对得上；
//   ② 标记行自报的 write=/read= 必须与「代码里实际触碰该字段的函数」完全相等——
//      新增未登记的写入方或读取方即红；
//   ③ `tools/export-contract.mjs` 快照的 stateHolders 必须逐条对上文件与行号。
// 扫描面＝`src/web/waterfall`（本单边界：两处违规都在此目录；`src/web/shell/exit-flow.js`
// 同类未标注已登记 `ledger/legacy-audit.md`，不在本单写面，不在此重复计）。
// 覆盖：seq 41/51/1040（tag-cn 映射表）、REQ-D019-1（预览旋转角度）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const WF_DIR = path.join(ROOT, 'src/web/waterfall');
const MARKER = '@state-holder';

const read = (abs) => readFileSync(abs, 'utf8');
const linesOf = (text) => text.split('\n');
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// 注释不参与读写方反推（注释里提字段名属文档，不是触碰点）；字符串内的 // 不误删。
const stripComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');

// 顶层具名函数块（export 与否同视）。本目录的写点都在具名函数体内，嵌套箭头不另成块。
function functionBlocks(text) {
  const re = /^(?:export\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/gm;
  const marks = [...text.matchAll(re)].map((m) => ({ name: m[1], at: m.index }));
  return marks.map((m, i) => ({ name: m.name, body: text.slice(m.at, i + 1 < marks.length ? marks[i + 1].at : text.length) }));
}

// 由代码反推：触碰该字段的函数，分成「含写」与「只读」两组。
function touchersOf(text, field) {
  const fieldRe = new RegExp(escapeRe(field), 'g');
  const writeRe = new RegExp(`${escapeRe(field)}\\s*=(?!=)`, 'g');
  const reads = [];
  const writes = [];
  for (const block of functionBlocks(text)) {
    const total = (block.body.match(fieldRe) ?? []).length;
    const assigned = (block.body.match(writeRe) ?? []).length;
    if (assigned > 0) writes.push(block.name);
    if (total > assigned) reads.push(block.name);
  }
  return { reads, writes };
}

const splitNames = (s) => (s ?? '').split(',').map((n) => n.trim()).filter(Boolean);

// 收集本目录的模块级 observable 持有者：声明行 ＋ 紧邻上方的标记行（解析出字段与读写方）。
function holdersOf() {
  const found = [];
  for (const name of readdirSync(WF_DIR).filter((n) => n.endsWith('.js')).sort()) {
    const abs = path.join(WF_DIR, name);
    const text = read(abs);
    const lines = linesOf(text);
    lines.forEach((line, i) => {
      if (!/^const\s+\w+\s*=\s*Vue\.observable\(/.test(line)) return;
      const markerIdx = lines.slice(0, i).findLastIndex((l) => l.includes(MARKER));
      found.push({
        file: name,
        text,
        declLine: i + 1,
        marker: markerIdx >= 0 ? lines[markerIdx] : null,
        markerLine: markerIdx + 1,
      });
    });
  }
  return found;
}

test('K5 每个模块级 Vue.observable 都有紧邻的 @state-holder 登记行', () => {
  const holders = holdersOf();
  assert.ok(holders.length >= 2, `本目录应有持有者（实得 ${holders.length}），扫描面失效即红`);
  for (const h of holders) {
    assert.ok(h.marker, `${h.file}:${h.declLine} 无 ${MARKER} 登记行`);
    const parsed = h.marker.match(new RegExp(`^//\\s*${MARKER}\\s+(\\S+)\\s+write=(\\S*)\\s+read=(\\S*)`));
    assert.ok(parsed, `${h.file} 登记行格式须为「// ${MARKER} <字段> write=a,b read=c,d」，实得：${h.marker}`);
    assert.ok(h.declLine - h.markerLine <= 3, `${h.file} 登记行（:${h.markerLine}）须紧邻声明行（:${h.declLine}）`);
  }
});

test('K5 登记自报的读写方与代码实际触碰点完全相等（漏登记即红）', () => {
  for (const h of holdersOf()) {
    const parsed = h.marker?.match(new RegExp(`^//\\s*${MARKER}\\s+(\\S+)\\s+write=(\\S*)\\s+read=(\\S*)`));
    assert.ok(parsed, `${h.file} 登记行不可解析`);
    const field = parsed[1];
    const actual = touchersOf(stripComments(h.text), field);
    assert.deepEqual(actual.writes.sort(), splitNames(parsed[2]).sort(), `${h.file} 写方不一致`);
    assert.deepEqual(actual.reads.sort(), splitNames(parsed[3]).sort(), `${h.file} 读方不一致`);
    assert.deepEqual(
      stripComments(h.text).match(/^(?:let|var)\s+[A-Za-z_$][\w$]*/gm) ?? [],
      [],
      `${h.file} 出现未登记的模块级 let/var`,
    );
  }
});

test('K5 归属快照 stateHolders 与代码登记行逐条对上（seq 726/736/1066）', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'k5-contract-'));
  try {
    const out = path.join(dir, 'contract.json');
    const run = spawnSync(process.execPath, ['tools/export-contract.mjs', '--out', out, '--seqs', '726,736,1066'], {
      cwd: ROOT,
      encoding: 'utf8',
    });
    assert.equal(run.status, 0, `export-contract 失败：${run.stderr}`);
    const snapshot = JSON.parse(read(out));
    const holders = holdersOf();
    assert.deepEqual(snapshot.seqMissing, [], 'seq 726/736/1066 均有用例归属');
    for (const file of new Set(holders.map((h) => h.file))) {
      const rel = `src/web/waterfall/${file}`;
      const expected = holders.filter((h) => h.file === file).map((h) => h.markerLine).sort((a, b) => a - b);
      const actual = snapshot.stateHolders.filter((s) => s.path === rel).map((s) => s.line).sort((a, b) => a - b);
      assert.deepEqual(actual, expected, `${rel} 快照行号须等于代码内登记行`);
      for (const s of snapshot.stateHolders.filter((x) => x.path === rel)) {
        assert.ok(s.text.length > 0, `${rel} 登记行须带持有者说明`);
      }
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
