#!/usr/bin/env node
// 生成批次「方案审核共用清单」——一审与二审派单只引用本文件，不各自重写判据。
// 用法：
//   node tools/build-review-checklist.mjs --batch B06 [--chunk 120]
//   node tools/build-review-checklist.mjs --seq 124,125,675-689 --label B05M5 --out-dir artifacts/B05/m5 [--chunk 120]
// 产物（按句数切卷，每卷结构完整、可独立判定）：
//   <out-dir>/review-checklist-part01.md / .json ...
// 来源：ledger/BATCH_PLAN.json（seq→批次，仅 --batch 模式）+ ledger/rules.jsonl（原文 record）
// 只做机械生成：切句复用 tools/lib/obligations.mjs，不解析散文语义（守 2026-11-03 裁定）。
import { readFileSync, writeFileSync, mkdirSync, existsSync, unlinkSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { splitSentences, classify, paragraphsOf } from './lib/obligations.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const getArg = (n) => {
  const i = argv.indexOf(n);
  return i >= 0 ? argv[i + 1] : null;
};
const batch = getArg('--batch');
const seqSpec = getArg('--seq');
if (!batch && !seqSpec) {
  console.error('usage: node tools/build-review-checklist.mjs (--batch B06 | --seq 1-2,5 --label X --out-dir D) [--chunk 120]');
  process.exit(2);
}
const label = getArg('--label') ?? batch;
const outDirRel = getArg('--out-dir') ?? `artifacts/${batch}`;
const chunkLimit = Number(getArg('--chunk') ?? 120);

const ruleRows = new Map();
for (const line of readFileSync(resolve(ROOT, 'ledger/rules.jsonl'), 'utf8').split(/\r?\n/)) {
  if (line.trim() === '') continue;
  const rec = JSON.parse(line);
  ruleRows.set(rec.seq, rec);
}

// 审核对象：--batch 取该批全部 seq；--seq 取显式集合（用于 M 级子集，如 B05 M5）。
let mine;
if (seqSpec) {
  const set = new Set();
  for (const part of seqSpec.split(',')) {
    const m = part.trim().match(/^(\d+)(?:-(\d+))?$/);
    if (!m) {
      console.error(`FAIL bad seq spec: ${part}`);
      process.exit(2);
    }
    const a = Number(m[1]);
    const b = m[2] == null ? a : Number(m[2]);
    for (let n = a; n <= b; n += 1) set.add(n);
  }
  mine = [...set].sort((a, b) => a - b).map((s) => ({ seq: s, id: ruleRows.get(s)?.id ?? null }));
} else {
  const plan = JSON.parse(readFileSync(resolve(ROOT, 'ledger/BATCH_PLAN.json'), 'utf8'));
  mine = plan.assignments.filter((a) => a.batch === batch).sort((a, b) => a.seq - b.seq);
}
if (mine.length === 0) {
  console.error(`FAIL no seq to review (batch=${batch ?? '—'} seq=${seqSpec ?? '—'})`);
  process.exit(1);
}

// §1 必审项：固定 12 条，对应最高要求五项 + 审核纪律。唯一来源在此，派单不得增删。
const ITEMS = [
  ['C01', '功能完整·seq 覆盖', '按交付阶段判，不得用后阶段判据卡前阶段交付：**契约阶段**＝本批每个适用 seq 至少一个模块归属，且每个 `in`/`partial` 义务项在某个测试模块 `asserts` 登记（`index.json` 的 `obligations` 与 `asserts` 互指，`check-contract` 机检）；**骨架阶段**＝声明的 `path` 实际存在、导出签名落地；**用例阶段**＝用例名以 seq 开头且红态可复现（同一命令给出红、绿两次输出）；**实现阶段**＝`node --test` 全量 0 fail。任何阶段都不接受施工声明或计划'],
  ['C02', '功能完整·逐句义务', '§2 每行给判（in / partial / out / 非义务），out 与 partial 必须附反例；判非义务须写理由'],
  ['C03', '模块化·依赖方向', '消费方只认导出签名与事件契约，不深引用对方内部路径、不读写对方内部字段；契约 `signatures` 必须逐导出声明的入参、返回值与事件载荷（只列名字不构成声明面，`check-contract` 机检）'],
  ['C04', '模块化·单一职责', '每个模块只承载一个问题（不是只有一份输出）：列出全部输出（返回值／事件／写库／通知），移走该模块承载的问题，全部输出一起失效＝一个职责；存在「该问题不存在时仍需该输出」＝过载，不通过。单返回值但字段分属两个 seq 族同样过载；多通道共灭同样合规；输出数量不构成判据。变更理由表（导出→触发条件→来源 seq）与共灭性清单为必备证据，证据引 `contract.json` 的 `exports`/`changeReason`/`seqs` 字段，不得只引方案职责自述。规格／方案文档章节同受此判。不得以导出个数、句中有无「还」、动词个数作通过或否决依据。**判定主体＝审核席**（每轮均判，均为全量）：主控与机检只提供候选信号（seq 数、依赖数、导出数排序），不作通过或否决结论'],
  ['C05', '模块化·组合优先', '新增代码不得出现 extends；复用走函数注入、事件或组合根装配'],
  ['C06', '模块化·状态纪律', '全局/模块级可变状态只允许方案登记在案的持有者，未登记即违规'],
  ['C07', '模块化·体积上限', '本批涉及的每个代码文件 ≤20000 B；本批新增或修改的规格/方案文档同样 ≤20000 B（单份超限只能按功能边界拆分为多份，主索引只留索引与归属）；`artifacts/` 下的历史证据（整改报告、断言脚本、整改前快照）按「证据只增不改」保留、工具生成的审核清单（`review-checklist-*.md`）由生成器决定体积，两类不受此限；超限只能按功能边界拆分'],
  ['C08', '禁止补丁套补丁', '同一业务规则只有一个权威实现，无覆写、旁路、兼容层、后置迁移修缮'],
  ['C09', '禁止给不存在的东西加判定', '不放零读者公开面，不对上层已保证的不变量重复校验，不写不可达分支'],
  ['C10', '修改空间', '同一事实不在多处重复表示；一个小改动的波及面与改动量相称'],
  ['C11', '反例完备', '§3 每槽给出判定与理由；§4 另提不少于 3 条清单外可达反例，一条提不出视为未审'],
  ['C12', '判定边界', '判定只覆盖 本清单 + 方案正文 + 原件；不得引用二审历史报告作为判据来源'],
];

const slotKind = (s) => {
  if (/(不得|禁止|不能|不可|不应|不允许|不许|不要|杜绝)/.test(s)) return '禁令反向';
  if (/(至少|最多|仅|只|一律|始终)/.test(s)) return '边界／唯一性';
  if (/默认/.test(s)) return '默认值';
  if (/(不得因|不因|无关|不受)/.test(s)) return '扰动不变';
  if (/(保留|保持|兼容|沿用)/.test(s)) return '既有行为保持';
  if (/(顺序|排序|先后|依次)/.test(s)) return '顺序';
  if (/(重试|失败|错误|异常|回退|降级)/.test(s)) return '失败路径';
  return '正例';
};

const SLOT_HOW = {
  禁令反向: '构造使该禁令成立的输入或调用，断言被拒绝／不可观测',
  '边界／唯一性': '取边界值上下各一档、或唯一性之外的样本，断言行为符合条款',
  默认值: '显式改写默认值，断言默认值未被硬编码',
  扰动不变: '改变该扰动源，断言可观测输出不变',
  既有行为保持: '改造前后可观测输出逐项对比，差异为零',
  顺序: '打乱输入顺序或并发时序，断言输出顺序仍符合条款',
  失败路径: '注入该失败，断言恢复／重试路径命中且无副作用残留',
  正例: '给出最小正例，断言可观测结果与条款一致',
};

// 逐 seq 构建，随后按句数装箱切卷。
const missing = [];
let hashOfSource = createHash('sha256');
const blocks = [];
for (const a of mine) {
  const rec = ruleRows.get(a.seq);
  if (rec == null || rec.id !== a.id) {
    missing.push({ seq: a.seq, id: a.id, got: rec ? rec.id : null });
    continue;
  }
  const paras = paragraphsOf(rec.record, rec.fields);
  if (paras.length === 0) {
    missing.push({ seq: a.seq, id: a.id, got: 'empty-source' });
    continue;
  }
  hashOfSource.update(`${a.seq}\u0000${paras.map((p) => `${p.label}:${p.text}`).join('\u0001')}\u0002`);
  const ob = [];
  const sl = [];
  let n = 0;
  for (const p of paras) {
    for (const [si, s] of splitSentences(p.text).entries()) {
      n += 1;
      ob.push({ itemId: `${a.seq}-${String(n).padStart(2, '0')}`, seq: a.seq, ruleId: a.id, pos: `${p.label}/${si + 1}`, kind: classify(s), text: s });
      // 反例槽对每一句都生成，不按「义务候选」筛选：判类是正则提示、可能漏判，
      // 若用它决定槽的有无，漏判的句子就没有强制反例，等于给「没审」留后门。
      const k = slotKind(s);
      sl.push({
        slotId: `X-${a.seq}-${String(sl.length + 1).padStart(2, '0')}`,
        seq: a.seq,
        ruleId: a.id,
        pos: `${p.label}/${si + 1}`,
        kind: k,
        text: s,
        how: SLOT_HOW[k] ?? SLOT_HOW['正例'],
      });
    }
  }
  blocks.push({ seq: a.seq, ruleId: a.id, ob, sl });
}

// 贪心装箱：每卷句数不超过 chunkLimit（单 seq 超限时独占一卷）。
const parts = [];
let cur = [];
let curSize = 0;
for (const b of blocks) {
  const size = b.ob.length;
  if (cur.length > 0 && curSize + size > chunkLimit) {
    parts.push(cur);
    cur = [];
    curSize = 0;
  }
  cur.push(b);
  curSize += size;
}
if (cur.length > 0) parts.push(cur);
// 末尾小卷（不足阈值）并入前卷，避免出现只有 1 条 seq 的碎片卷。
if (parts.length > 1) {
  const size = (p) => p.reduce((s, b) => s + b.ob.length, 0);
  const last = parts.at(-1);
  const prev = parts.at(-2);
  if (size(last) < chunkLimit * 0.3 && size(prev) + size(last) <= chunkLimit * 1.5) {
    prev.push(...last);
    parts.pop();
  }
}

const esc = (s) => String(s).replace(/\|/g, '\\|');
const bodyHashOf = (obs) => createHash('sha256').update(obs.map((o) => o.text).join('\u0000')).digest('hex');
const srcHash = hashOfSource.digest('hex');
const outDir = resolve(ROOT, outDirRel);
mkdirSync(outDir, { recursive: true });

const writePart = (bl, idx) => {
  const ob = bl.flatMap((b) => b.ob);
  const sl = bl.flatMap((b) => b.sl);
  const seqs = bl.map((b) => b.seq);
  const partNo = String(idx + 1).padStart(2, '0');
  const tag = `part${partNo}`;
  const md = [];
  md.push(`# ${label} 方案审核共用清单 · ${tag}/${String(parts.length).padStart(2, '0')}（机器生成，不得手改）`);
  md.push('');
  md.push(`- 生成命令：\`node tools/build-review-checklist.mjs ${argv.join(' ')}\``);
  md.push(`- 本卷 seq：${seqs.length} 条（${seqs[0]}—${seqs.at(-1)}）／源句 ${ob.length} 条／反例槽 ${sl.length} 条`);
  md.push(`- 全批：seq ${blocks.length} 条／源句 ${blocks.reduce((s, b) => s + b.ob.length, 0)} 条；原文指纹 \`${srcHash.slice(0, 16)}\``);
  md.push(`- 缺件：${missing.length === 0 ? '0' : missing.map((m) => `seq${m.seq}=${m.id}(${m.got})`).join('、')}`);
  md.push('');
  md.push('## 判法（两席通用，逐字同源）');
  md.push('');
  md.push('1. §1 逐条给「判 + 证据」，禁止抽样。');
  md.push('2. §2 逐行给判，`out` / `partial` 即阻断，必须附反例（命令＋实际输出）。');
  md.push('3. §3 每槽三选一：`已排除` / `未排除` / `不可达`（写理由）。任一行 `未排除` 且可达，结论必须 `FAIL`。');
  md.push('4. §4 另提不少于 3 条清单外的可达反例并判定；一条提不出视为未审。');
  md.push('5. 输入只有本清单、方案正文、规则原件。不得引用二审历史报告。');
  md.push('6. 结论栏只有两种：反例表全绿＝`PASS`；否则 `FAIL/<阻断数>`。');
  md.push('');
  md.push('## §1 必审项');
  md.push('');
  md.push('| 编号 | 必审项 | 判据 | 判 | 证据 |');
  md.push('|---|---|---|---|---|');
  for (const [id, name, how] of ITEMS) md.push(`| ${id} | ${name} | ${how} |  |  |`);
  md.push('');
  md.push('## §2 逐句义务表');
  md.push('');
  md.push('| 项号 | seq | 原件 | 段/句 | 类型 | 原文（逐字） | 判 | 代码位置 | 实跑断言 |');
  md.push('|---|---|---|---|---|---|---|---|---|');
  for (const o of ob) md.push(`| ${o.itemId} | ${o.seq} | ${o.ruleId} | ${o.pos} | ${o.kind} | ${esc(o.text)} |  |  |  |`);
  md.push('');
  md.push('## §3 反例槽（每条必判）');
  md.push('');
  md.push('| 槽号 | seq | 原件 | 段/句 | 槽型 | 针对原文（逐字） | 须具体化为 | 判定 | 理由／证据 |');
  md.push('|---|---|---|---|---|---|---|---|---|');
  for (const s of sl) md.push(`| ${s.slotId} | ${s.seq} | ${s.ruleId} | ${s.pos} | ${s.kind} | ${esc(s.text)} | ${s.how} |  |  |`);
  md.push('');
  md.push('## §4 自补反例（≥3 条，清单外）');
  md.push('');
  md.push('| 编号 | 反例（输入 → 预期可观测错误） | 判定 | 理由 |');
  md.push('|---|---|---|---|');
  for (let i = 1; i <= 3; i += 1) md.push(`| S-${String(i).padStart(2, '0')} |  |  |  |`);
  md.push('');
  md.push('## §5 结论');
  md.push('');
  md.push('```');
  md.push(`${label}_PLAN_REVIEW: <PASS|FAIL/n>`);
  md.push('```');
  md.push('');

  writeFileSync(resolve(outDir, `review-checklist-${tag}.md`), `${md.join('\n')}`, 'utf8');
  writeFileSync(
    resolve(outDir, `review-checklist-${tag}.json`),
    `${JSON.stringify({
      batch: label,
      part: idx + 1,
      parts: parts.length,
      seqCount: seqs.length,
      seqs,
      sentenceCount: ob.length,
      candidateCount: ob.filter((o) => o.kind === '义务候选').length,
      slotCount: sl.length,
      itemCount: ITEMS.length,
      sourceHash: srcHash,
      bodyHash: bodyHashOf(ob),
      missing,
      items: ITEMS.map(([id]) => id),
      slots: sl.map((s) => ({ slotId: s.slotId, seq: s.seq, ruleId: s.ruleId, pos: s.pos, kind: s.kind })),
      obligations: ob.map((o) => ({ itemId: o.itemId, seq: o.seq, ruleId: o.ruleId, pos: o.pos, kind: o.kind })),
    }, null, 1)}\n`,
    'utf8',
  );
  return { tag, seqs: seqs.length, ob: ob.length, sl: sl.length };
};

// 旧的单文件清单若存在，一并清掉，避免同目录出现两套清单。
for (const stale of ['review-checklist.md', 'review-checklist.json']) {
  const p = resolve(outDir, stale);
  if (existsSync(p)) unlinkSync(p);
}

const summary = parts.map((bl, i) => writePart(bl, i));
// 分卷数变少时，删掉超出本次卷数的旧分卷，避免同目录残留过期清单。
for (const name of readdirSync(outDir)) {
  const m = name.match(/^review-checklist-part(\d+)\.(md|json)$/);
  if (m && Number(m[1]) > parts.length) unlinkSync(resolve(outDir, name));
}
if (missing.length > 0) {
  console.error(`FAIL ${label} missing=${missing.length}`);
  process.exit(1);
}
console.log(`SEQ=${blocks.length} PARTS=${parts.length} CHUNK=${chunkLimit}`);
for (const s of summary) console.log(`  ${s.tag}\tseq=${s.seqs}\tsentences=${s.ob}\tslots=${s.sl}`);
