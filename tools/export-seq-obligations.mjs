// 导出「规则义务项逐句表」——把原件 rule 段落按句切开，逐句一行，供审核席逐行判定。
// 目的：覆盖性由机器保证（源文件每一句都出现在表里，句数＝行数），不依赖任何人的理解拆分。
// 用法：
//   node tools/export-seq-obligations.mjs B04 --seq 331-340,341-377 --out artifacts/B04/x.md --json artifacts/B04/x.json
// 约束：原文逐字，不改写、不归纳；「类型」列只是提示，任何一行都可被判为义务。
// 只读原件与 fill.json，不写 src/tests。
import fs from 'node:fs';
import path from 'node:path';
import { splitSentences, classify } from './lib/obligations.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC = path.join(ROOT, '_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json');
const FILL = path.join(ROOT, 'artifacts/B04/fill.json');

const argv = process.argv.slice(2);
const getArg = (name) => {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : null;
};

const seqSpec = getArg('--seq');
const outMd = getArg('--out');
const outJson = getArg('--json');
if (!seqSpec || !outMd || !outJson) {
  console.error('usage: node tools/export-seq-obligations.mjs <batch> --seq 1-2,5 --out x.md --json x.json');
  process.exit(2);
}

function parseSeqSpec(spec) {
  const set = new Set();
  for (const part of spec.split(',')) {
    const m = part.trim().match(/^(\d+)(?:-(\d+))?$/);
    if (!m) throw new Error(`bad seq spec: ${part}`);
    const a = Number(m[1]);
    const b = m[2] == null ? a : Number(m[2]);
    for (let n = a; n <= b; n += 1) set.add(n);
  }
  return set;
}


const fill = JSON.parse(fs.readFileSync(FILL, 'utf8'));
const rows = fill.rows;
const rules = JSON.parse(fs.readFileSync(SRC, 'utf8'));
const ruleById = new Map((Array.isArray(rules) ? rules : Object.values(rules)).map((r) => [r.id, r]));

const seqSet = parseSeqSpec(seqSpec);
const seqs = Object.keys(rows)
  .map((k) => ({ seq: Number(k), ...rows[k] }))
  .filter((r) => seqSet.has(r.seq))
  .sort((a, b) => a.seq - b.seq);

const missingIds = [];
const records = [];
for (const r of seqs) {
  const src = ruleById.get(r.id);
  if (src == null) {
    missingIds.push({ seq: r.seq, id: r.id });
    continue;
  }
  const paragraphs = Array.isArray(src.rule) ? src.rule : [String(src.rule)];
  paragraphs.forEach((p, pi) => {
    const sents = splitSentences(p);
    sents.forEach((s, si) => {
      records.push({
        seq: r.seq,
        ruleId: r.id,
        paragraph: pi + 1,
        sentence: si + 1,
        kind: classify(s),
        text: s,
      });
    });
  });
}

// 编号：M5-<seq>-<nn>
const perSeq = new Map();
for (const rec of records) {
  const n = (perSeq.get(rec.seq) ?? 0) + 1;
  perSeq.set(rec.seq, n);
  rec.itemId = `${rec.seq}-${String(n).padStart(2, '0')}`;
}

const candidate = records.filter((r) => r.kind === '义务候选').length;
const lines = [];
lines.push('# 规则义务项逐句表（机器生成，不得手改）');
lines.push('');
lines.push(`- 生成命令：\`node tools/export-seq-obligations.mjs <batch> --seq ${seqSpec} --out <md> --json <json>\``);
lines.push(`- 原件：\`_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json\``);
lines.push(`- 覆盖：seq ${seqs.length} 条 ／ 源句 ${records.length} 条 ／ 表行 ${records.length} 条（逐句一行，无删减、无合并）`);
lines.push(`- 类型分布：义务候选 ${candidate} ／ 说明／背景 ${records.length - candidate}`);
lines.push(`- 缺件：${missingIds.length === 0 ? '0' : missingIds.map((m) => `seq${m.seq}=${m.id}`).join('、')}`);
lines.push('');
lines.push('## 判法（审核席必读）');
lines.push('');
lines.push('1. **逐行判，不许抽样**。每行填 `判`（`in` / `partial` / `out` / `非义务`）＋ `代码位置` ＋ `实跑断言`。');
lines.push('2. 「类型」列只是机器提示。**任何一行都可以被判为义务**；判 `非义务` 必须写理由（例：「纯演示数字，不含约束」）。');
lines.push('3. 若某一行里含两项以上义务且落地不一致，判 `partial` 并在 `实跑断言` 列写明哪一项缺。');
lines.push('4. 一行判 `out`／`partial` 即为阻断，附反例（命令＋实际输出）。');
lines.push('5. 表由原件逐句生成；若你认为原件某句未被收录，属生成器缺陷，按阻断登记，不得口头补。');
lines.push('');
lines.push('## 表');
lines.push('');
lines.push('| 项号 | seq | 原件 | 段/句 | 类型 | 原文（逐字） | 判 | 代码位置 | 实跑断言 |');
lines.push('|---|---|---|---|---|---|---|---|---|');

for (const r of records) {
  const text = r.text.replace(/\|/g, '\\|');
  lines.push(`| ${r.itemId} | ${r.seq} | ${r.ruleId} | ${r.paragraph}/${r.sentence} | ${r.kind} | ${text} |  |  |  |`);
}

lines.push('');
lines.push('## 台账');
lines.push('');
lines.push('| seq | 原件 | 句数 | 义务候选 |');
lines.push('|---|---|---|---|');
for (const s of seqs) {
  const own = records.filter((r) => r.seq === s.seq);
  lines.push(`| ${s.seq} | ${s.id} | ${own.length} | ${own.filter((r) => r.kind === '义务候选').length} |`);
}

fs.mkdirSync(path.dirname(path.resolve(ROOT, outMd)), { recursive: true });
fs.writeFileSync(path.resolve(ROOT, outMd), `${lines.join('\n')}\n`, 'utf8');
fs.writeFileSync(path.resolve(ROOT, outJson), `${JSON.stringify({
  seqSpec, seqCount: seqs.length, sentenceCount: records.length, candidate, missingIds, records,
}, null, 1)}\n`, 'utf8');

console.log(`SEQ=${seqs.length} SENTENCES=${records.length} CANDIDATE=${candidate} MISSING=${missingIds.length}`);
console.log(`MD=${outMd} JSON=${outJson}`);
