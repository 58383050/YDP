#!/usr/bin/env node
// 生成「一审/二审逐字对应」的审核派单对。判据不写进派单，只引用共用清单；
// 两份单除四节白名单外必须逐行相同，生成时自检，不同即 FAIL 退出。
// 用法：
//   node tools/mk-review-dispatch.mjs --batch B06 --part 01 [--round 1] [--prev-fail <path>] [--out-dir <dir>]
// 白名单节（允许不同）：`## 0 席位`、`## 3 输出`、`## 4.1 免验前置`、`## 5 上轮 FAIL 清单`
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, join, relative } from 'node:path';
import { ROOT, dispatchHead, requiredLines, normLines } from './lib/highest.mjs';
import { judgeScope, parseScope } from './lib/scope.mjs';

const argv = process.argv.slice(2);
const getArg = (n) => {
  const i = argv.indexOf(n);
  return i >= 0 ? argv[i + 1] : null;
};
const batch = getArg('--batch');
const part = getArg('--part');
if (!batch || !part) {
  console.error('usage: node tools/mk-review-dispatch.mjs --batch B06 --part 01 [--round 1] [--prev-fail <path>]');
  process.exit(2);
}
const round = getArg('--round') ?? '1';
const prevFail = getArg('--prev-fail');
const outDirRel = getArg('--out-dir') ?? 'artifacts/review-dispatch';
const outDir = resolve(ROOT, outDirRel);
mkdirSync(outDir, { recursive: true });

const partNo = String(part).padStart(2, '0');
const checklistDirRel = getArg('--checklist-dir') ?? `artifacts/${batch}`;
const checklistRel = `${checklistDirRel}/review-checklist-part${partNo}.md`;
const checklistJson = resolve(ROOT, `${checklistDirRel}/review-checklist-part${partNo}.json`);
if (!existsSync(checklistJson)) {
  console.error(`FAIL missing ${checklistJson}（先跑 build-review-checklist.mjs）`);
  process.exit(1);
}
const meta = JSON.parse(readFileSync(checklistJson, 'utf8'));
const planRel = getArg('--plan') ?? `artifacts/${batch}/plan.md`;
const base = getArg('--slug') ?? `${batch}-part${partNo}`;
// 方案指纹：报告必须首行转录，gate 拿它比对当前方案字节，防止「审旧稿、改新稿」。
// 被审对象可为单文件，也可为契约目录：目录指纹＝文件名排序后逐个 update(文件名 + 0x00 + 字节 + 0x00)。
const planAbs = resolve(ROOT, planRel);
if (!existsSync(planAbs)) {
  console.error(`FAIL missing ${planRel}`);
  process.exit(1);
}
const isDir = statSync(planAbs).isDirectory();
const planSha = (() => {
  if (!isDir) return createHash('sha256').update(readFileSync(planAbs)).digest('hex');
  const files = readdirSync(planAbs).filter((f) => f.endsWith('.json')).sort();
  if (files.length === 0) {
    console.error(`FAIL ${planRel} 目录内无 .json`);
    process.exit(1);
  }
  const h = createHash('sha256');
  for (const f of files) {
    h.update(f);
    h.update(Buffer.from([0]));
    h.update(readFileSync(join(planAbs, f)));
    h.update(Buffer.from([0]));
  }
  return h.digest('hex');
})();
// 报告与派单分目录：派单留在 review-dispatch，报告写进 <批>/review，避免审核席覆盖派单。
const reportDirRel = getArg('--report-dir') ?? `artifacts/${batch}/review`;
mkdirSync(resolve(ROOT, reportDirRel), { recursive: true });


const section = (title, body) => [`## ${title}`, '', ...body, ''];

// 范围块（第 4 层）：审核单也要能过发射口闸门，块由生成器自动产出，主控不必手写。
// BATCH 取清单批次的 B<NN> 前缀（如 B05M5 → B05）；SEQ 取清单本卷的 seq；MUTATE 只列报告写入面。
const scopeBatch = String(meta.batch ?? batch).match(/^(B\d{2})/)?.[1] ?? batch;
const scopeSeq = (meta.seqs ?? []).join(',');
// MUTATE 必须写成仓库相对路径：闸门的归属判据只认仓库内路径。
const reportAbs = resolve(ROOT, reportDirRel);
const reportRel = relative(ROOT, reportAbs).split('\\').join('/');
if (reportRel.startsWith('..')) {
  console.error(`FAIL --report-dir 必须在仓库内（当前 ${reportAbs}），否则范围块无法判定归属`);
  process.exit(1);
}
if (!scopeSeq) {
  console.error(`FAIL ${checklistJson} 无 seqs，无法产出范围块`);
  process.exit(1);
}
const scopeBlock = section('6 范围块', [
  '本节由生成器自动产出，供发射口闸门机检；不是判据，也不得手改。',
  '',
  `BATCH=${scopeBatch}`,
  `SEQ=${scopeSeq}`,
  `MUTATE=${reportRel}/**`,
]);

const targetLabel = isDir ? '被审契约目录' : '被审方案';
const targetDesc = isDir
  ? '（`index.json` ＋ 各域模块表）全部通读'
  : '方案正文，全文通读';
const common = [
  section('1 审什么', [
    '| 项 | 路径 | 说明 |',
    '|---|---|---|',
    `| 清单 | \`${checklistRel}\` | 唯一判据载体，禁止修改 |`,
    `| ${targetLabel} | \`${planRel}\` | ${targetDesc}；SHA256 \`${planSha}\` |`,
    '| 规则原件 | `_intake/extracted/R275_D018/02_现行规则原件_已修正/` | 按清单「原件」列的 ruleId 回原件核原文 |',
    '',
    `清单指纹：\`sourceHash=${meta.sourceHash.slice(0, 16)}\` \`bodyHash=${meta.bodyHash.slice(0, 16)}\`；本卷 seq ${meta.seqCount} 条 / 源句 ${meta.sentenceCount} 条 / 反例槽 ${meta.slotCount} 条 / 全批 ${meta.parts} 卷。`,
    '',
    `方案指纹：\`PLAN_SHA=${planSha}\`（报告首行必须原样转录；${isDir ? '目录指纹＝json 按文件名排序后「文件名＋字节」拼接；任一文件变动即本次审核作废' : '方案字节一变，本次审核即作废'}，须重出派单）。`,
  ]),
  section('2 判法', [
    '严格按清单「判法」六条执行，不另行解释。要点：',
    '',
    '- §1 必审项 12 条逐条给「判 + 证据」，禁止抽样。',
    '- §2 逐句义务表逐行给判（`in` / `partial` / `out` / `非义务`），`out` 与 `partial` 必须附反例（命令＋实际输出）。',
    '- §3 反例槽逐槽三选一（`已排除` / `未排除` / `不可达`＋理由）。',
    '- §4 另提不少于 3 条清单外的可达反例并判定；一条提不出视为未审。',
    '- 结论只有 `PASS` 或 `FAIL/<阻断数>`；存在「未排除」且可达即必须 `FAIL`。',
    '',
    '一审与二审的判定内容完全相同，差距只在模型能力。',
  ]),
];

const forbid = section('4 禁止', [
  '- 不得修改清单、方案、规则原件、任何既有报告。',
  '- 不得以文档自洽为判据，一切回原件。',
  '- 不得写「抽验」「抽检」「认可作者自述」。',
  '- 不得提新分类、新批次、新机制、新文档层。',
]);

// 第 3 层：派单越界检查。本节两份单逐字相同（不进白名单），判的是「主控有没有越界」。
const dispatchAudit = section('派单越界检查', [
  '读派单全文（含五项头之后的每一节），逐项回答；任一项不成立即判「主控失误」退回，本轮不计。',
  '',
  '1. **是缺陷还是操作指令**：派单给出的是「可复现的缺陷现象＋复现命令输出＋报告锚点」，还是「先做 A 再做 B」的顺序安排？出现后者即越界。',
  '2. **有没有预下合规结论**：派单是否预先断言「已合规」「无缺陷」「必然 PASS」，或指定必须采用某种具体写法？出现即越界。',
  '3. **引用区是否规范**：派单引述报告／规则原文是否以 `>` 开头？未加引用符而把原文写成正文的，视为把证据当成指令。',
  '4. **范围块是否自洽**：`BATCH=`／`SEQ=`／`MUTATE=` 是否齐全、是否与本次被审对象的批次一致？（机检在发射口已拦一次，这里核人可读的一致性。）',
  '',
  '判定写法：`派单越界检查：无 / 主控失误（第 n 项：<原文摘录>）`。判「主控失误」时本报告结论行固定 `FAIL/1`，不进入实质审核。',
]);

// 第 2 层：审核单不得出现「改法」类栏位（R3）。只扫节标题，不误伤正文引述。
const BANNED_FIELDS = ['改法', '修改方案', '建议做法', '实施步骤'];
const assertNoMethodField = (text, name) => {
  for (const line of text.split(/\r?\n/)) {
    if (!/^#{2,3}\s/.test(line)) continue;
    const hit = BANNED_FIELDS.find((w) => line.includes(w));
    if (hit) {
      console.error(`FAIL ${name} 出现「${hit}」类栏位：${line.trim()}`);
      process.exit(1);
    }
  }
  if (!text.includes('## 派单越界检查')) {
    console.error(`FAIL ${name} 缺「## 派单越界检查」节`);
    process.exit(1);
  }
};

const firstSections = [
  section('0 席位', [
    `- 席别：一审（独立会话）`,
    `- 轮次：r${round}`,
    `- 批次/分卷：${batch} / part${partNo}（共 ${meta.parts} 卷）`,
  ]),
  ...common,
  dispatchAudit,
  section('3 输出', [
    `允许写唯一交付物：\`${reportDirRel}/${base}-first-r${round}.md\``,
    '',
    '其余目录只读，不跑构建/测试/提交。',
    '',
    `交付物格式＝首行 \`PLAN_SHA=${planSha}\`，其后清单 §1—§5 原样填好，末行为结论行 \`${batch}_PLAN_REVIEW: <PASS|FAIL/n>\`。`,
  ]),
  forbid,
  section('4.1 免验前置', ['- 不得以主控自核免验；作者自查结论、既有报告的结论段均不构成免验依据。']),
  section(
    '5 上轮 FAIL 清单',
    round === '1' || !prevFail
      ? ['无（首轮全量）。一审输入不含任何历史报告；上轮阻断清单属二审对象，不进一审输入。']
      : [
          `见 \`${prevFail}\`（被审对象，不是新判据）。`,
          '',
          '本轮判定顺序固定：',
          '1. 先按该报告逐条核「原阻断点现在是否已闭合」，每条给行级证据（改后行号＋原文摘录），不得以整改报告的自述为证据。',
          '2. 再判本次改动是否只落在整改报告声称的落点内；出现未声明的改动即记阻断。',
          '3. 最后按清单全表重判；上轮判 in 的行若因本次改动而不再成立，同样记阻断。',
        ],
  ),
  scopeBlock,
];

const secondSections = [
  section('0 席位', [
    `- 席别：二审（独立会话，gpt-6.1-sol / ultra）`,
    `- 轮次：r${round}`,
    `- 批次/分卷：${batch} / part${partNo}（共 ${meta.parts} 卷）`,
  ]),
  ...common,
  dispatchAudit,
  section('3 输出', [
    `允许写唯一交付物：\`${reportDirRel}/${base}-second-r${round}.md\``,
    '',
    '其余目录只读，不跑构建/测试/提交。',
    '',
    `交付物格式＝首行 \`PLAN_SHA=${planSha}\`，其后清单 §1—§5 原样填好，末行为结论行 \`${batch}_PLAN_REVIEW: <PASS|FAIL/n>\`。`,
  ]),
  forbid,
  section('4.1 免验前置', ['- 不得以一审 PASS 免验；一审结论只说明「反例表在该席看来全绿」，不构成完备性凭证。']),
  section('5 上轮 FAIL 清单', [
    prevFail ? `见 \`${prevFail}\`（被审对象，不是新判据）。` : '无（首轮全量）。',
  ]),
  scopeBlock,
];

const compose = (which, sections) => {
  const head = `# ${batch} · part${partNo} 方案审核派单（${which} · 第 r${round} 轮）`;
  return [head, '', dispatchHead(), ...sections.flat()].join('\n').replace(/\n{3,}/g, '\n\n') + '\n';
};

const first = compose('一审', firstSections);
const second = compose('二审', secondSections);

// 自检一：两份都必须逐字含五项原文。
const req = requiredLines().map(normLines);
for (const [name, text] of [['first', first], ['second', second]]) {
  const got = normLines(text);
  const miss = req.filter((r) => !got.includes(r));
  if (miss.length > 0) {
    console.error(`FAIL ${name} 缺五项 ${miss.length}/${req.length}`);
    process.exit(1);
  }
  assertNoMethodField(text, name);
}

// 自检二：除四节白名单外逐行相同。
const WHITELIST = new Set(['## 0 席位', '## 3 输出', '## 4.1 免验前置', '## 5 上轮 FAIL 清单']);
const toSections = (text) => {
  const out = new Map();
  let key = '__head__';
  const buf = [];
  for (const line of text.split(/\r?\n/)) {
    if (/^## /.test(line)) {
      out.set(key, buf.slice());
      key = line.trim();
      buf.length = 0;
    } else buf.push(line);
  }
  out.set(key, buf.slice());
  return out;
};
const a = toSections(first);
const b = toSections(second);
const keys = new Set([...a.keys(), ...b.keys()]);
for (const k of keys) {
  if (WHITELIST.has(k)) continue;
  // 一级标题含「一审／二审」字样，本就应不同；比较时归一化掉标题行，其余逐字比。
  const norm = (arr) => (arr ?? []).join('\n').replace(/^# .*$/m, '# <title>').trim();
  const x = norm(a.get(k));
  const y = norm(b.get(k));
  if (x !== y) {
    console.error(`FAIL 对称性：节「${k}」两份不一致`);
    process.exit(1);
  }
}

const p1 = resolve(outDir, `${base}-first-r${round}.md`);
const p2 = resolve(outDir, `${base}-second-r${round}.md`);
writeFileSync(p1, first, 'utf8');
writeFileSync(p2, second, 'utf8');
console.log(`PASS PAIR ${base} r${round}`);
console.log(`  first =${outDirRel}/${base}-first-r${round}.md`);
console.log(`  second=${outDirRel}/${base}-second-r${round}.md`);
