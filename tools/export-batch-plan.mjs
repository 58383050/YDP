#!/usr/bin/env node
/**
 * 导出「规则分批计划」：把规则账（ledger/rules.jsonl）中的每条记录分配到唯一批次。
 *
 * 判定优先级（自上而下，命中即止）：
 *   1) G-CAND-*            → 验收矩阵 `需求模块` 列（包内权威）
 *   2) 记录含 decision_ref  → 被引用 G 的模块（包内权威）
 *   3) RECORD_BATCH 显式表 → 逐条归属（DOMAIN / S / UI 无引用者）
 *   4) GM_FILE_BATCH 文件表 → GM_F01…F15 整册归属
 *   5) GENERAL 逐条覆盖   → 命中者单拆，未命中者与 FILE_BATCH（PF / FS / RULE_PRECEDENCE）整册归属
 *
 * 产出：
 *   ledger/BATCH_PLAN.json  逐条归属（seq/id/file/batch/basis）
 *   ledger/BATCH_PLAN.csv   同上，便于人工查阅
 *   ledger/BATCH_SUMMARY.json 批次清单与计数
 *
 * 只读输入：ledger/rules.jsonl、_intake/.../G_需求到新实现_验收矩阵.csv
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(import.meta.dirname, '..');
const LEDGER = path.join(ROOT, 'ledger', 'rules.jsonl');
const MATRIX = path.join(
  ROOT, '_intake', 'extracted', 'R275_D018', '04_开发执行与验收', 'G_需求到新实现_验收矩阵.csv',
);

/** 批次定义。order 为施工顺序；deps 为必须已收口的前置批次。
 *  note 只写 `[选择]` 说明（仅 B00/B04/B12 有）；批次构成的唯一权威是 ledger/BATCH_PLAN.md §2，本文件不再产出构成串。 */
const BATCHES = [
  { id: 'B00', name: '效力、结案与待决登记（不施工）', order: 0, deps: [], modules: [],
    note: '[选择] 不施工单列：只登记「哪些规则有效、哪些尚未决」，另登记 09 目录 E1-D012-01/02/03 三项未决边界（不在账内，无记录行）' },
  { id: 'B01', name: '基线盘点与全局约束', order: 1, deps: ['B00'], modules: ['M00'] },
  { id: 'B02', name: '来源适配与网络', order: 2, deps: ['B00'], modules: ['M03'] },
  { id: 'B03', name: '画师身份与本地目录', order: 3, deps: ['B00', 'B02'], modules: ['M02'] },
  { id: 'B04', name: '抓取轮次与 S04 仪表盘', order: 4, deps: ['B01', 'B02', 'B03'], modules: ['M05'],
    note: '[选择] 不拆：包内无客观二级分区键' },
  { id: 'B05', name: '瀑布流、排序与预览', order: 5, deps: ['B03', 'B04'], modules: ['M01'] },
  { id: 'B06', name: '下载与缓存', order: 6, deps: ['B02', 'B03', 'B04'], modules: ['M04'] },
  { id: 'B07', name: '备份与迁移', order: 7, deps: ['B03', 'B04', 'B06'], modules: ['M07'] },
  { id: 'B08', name: '通知与人工审核', order: 8, deps: ['B04', 'B05'], modules: ['M09'] },
  { id: 'B09', name: '杂图反向搜图', order: 9, deps: ['B03'], modules: ['M08'] },
  { id: 'B10', name: '设置与界面', order: 10, deps: ['B05'], modules: ['M06'] },
  { id: 'B11', name: '排除项与已撤销入口', order: 11, deps: ['B03', 'B05', 'B06'], modules: ['M10'] },
  { id: 'B12', name: '功能清单回扫', order: 12,
    deps: ['B01', 'B02', 'B03', 'B04', 'B05', 'B06', 'B07', 'B08', 'B09', 'B10', 'B11'], modules: [],
    note: '[选择] 置于末批：PF 原版功能清单按 status 判、FS 业务能力清单按 decision 判，跨模块而非单模块约束，只能在全产品成型后逐条回扫' },
];

const MODULE_BATCH = {
  M00: 'B01', M01: 'B05', M02: 'B03', M03: 'B02', M04: 'B06',
  M05: 'B04', M06: 'B10', M07: 'B07', M08: 'B09', M09: 'B08', M10: 'B11',
};

/** GM_F01…F15 整册归属。依据见 ledger/BATCH_PLAN.md §3。 */
const GM_FILE_BATCH = {
  'GM_F01.json': 'B03', 'GM_F02.json': 'B03', 'GM_F03.json': 'B02', 'GM_F04.json': 'B04',
  'GM_F05.json': 'B05', 'GM_F06.json': 'B05', 'GM_F07.json': 'B05', 'GM_F08.json': 'B06',
  'GM_F09.json': 'B06', 'GM_F10.json': 'B05', 'GM_F11.json': 'B07', 'GM_F12.json': 'B06',
  'GM_F13.json': 'B08', 'GM_F14.json': 'B02', 'GM_F15.json': 'B04',
};

/** 整册归属的非 GM 文件。 */
const FILE_BATCH = {
  'GENERAL_LOCKED.json': 'B01',
  'PF_CURRENT.json': 'B12',
  'FS_CURRENT_EFFECTIVE.json': 'B12',
  'RULE_PRECEDENCE_G557.json': 'B00',
};

/**
 * GENERAL_LOCKED 逐条覆盖（seq → 目标批）：表源 artifacts/B01/remap-proposal.md §2，逐条读入，不在代码内另抄一份。
 * 未命中的 GENERAL 记录仍走 FILE_BATCH 整册归 B01。
 */
const GENERAL_RECORD_BATCH = new Map([...fs.readFileSync(path.join(ROOT, 'artifacts', 'B01', 'remap-proposal.md'), 'utf8')
  .matchAll(/^\|\s*(\d{4})\s*\|[^|]*\|[^|]*\|\s*(B\d\d)/gm)].map(m => [Number(m[1]), m[2]]));

/** 逐条归属：无 decision_ref 可推导、或推导结果不适用的记录。 */
const RECORD_BATCH = {
  // DOMAIN_LOCKED：refs 指向多条 G 或为 Q 编号，按主题逐条归位
  'DL-01': 'B06', 'RUN-01': 'B04', 'RUN-02': 'B05', 'RUN-03': 'B05',
  'RUN-04': 'B06', 'RUN-05': 'B07', 'RUN-06': 'B02', 'RUN-07': 'B05',
  'RUN-08': 'B11', 'RUN-09': 'B00', 'RUN-10': 'B00', 'RUN-11': 'B00',
  'RUN-12': 'B04', 'RUN-13': 'B10', 'RUN-14': 'B11',
  'R09-CACHE-01': 'B02',
  // S_CURRENT：系统级决议，逐条按主题归位
  'S03-1': 'B02', 'S03-2': 'B02', 'S04': 'B04', 'S05': 'B11', 'S06': 'B02',
  'S08': 'B02', 'S08-1': 'B02', 'S08-2': 'B02', 'S08-3/Pixiv': 'B02', 'S08-3': 'B02',
  'S09': 'B04', 'S10': 'B00', 'S10-1': 'B04', 'S10-2': 'B08', 'S11': 'B04',
  'S12': 'B10', 'S12-A': 'B11', 'S13': 'B11', 'S14': 'B04',
  // UI_CHOICES：38 条中唯一既不命中同编号 G、也不含 decision_ref 的一条（DEFERRED，待决不施工）
  'F17-UI01-NAVIGATION-REGRILL-01': 'B00',
};

// ---------- 读入 ----------
const records = fs.readFileSync(LEDGER, 'utf8').trim().split(/\r?\n/).map(JSON.parse);

const matrixCsv = fs.readFileSync(MATRIX, 'utf8').replace(/^\uFEFF/, '');
const matrixRows = matrixCsv.split(/\r?\n/).filter(Boolean).slice(1);
const gModule = new Map();
for (const line of matrixRows) {
  const cols = line.split(',');
  const id = cols[0];
  const mod = cols[1];
  if (!/^G-CAND-\d+$/.test(id)) continue;
  if (!MODULE_BATCH[mod]) throw new Error(`验收矩阵出现未知模块 ${mod}（${id}）`);
  gModule.set(id, mod);
}

// ---------- 归属 ----------
const out = [];
const unresolved = [];

for (const r of records) {
  const rec = r.record ?? {};
  const id = r.id ?? '';
  let batch = null;
  let basis = null;

  const ref = rec.decision_ref ?? (/^G-CAND-\d+$/.test(id) ? id : null);

  if (gModule.has(r.id)) {
    batch = MODULE_BATCH[gModule.get(r.id)];
    basis = `matrix:${gModule.get(r.id)}`;
  } else if (ref && gModule.has(ref)) {
    batch = MODULE_BATCH[gModule.get(ref)];
    basis = `ref:${ref}`;
  } else if (RECORD_BATCH[r.id]) {
    batch = RECORD_BATCH[r.id];
    basis = `record:${r.file}`;
  } else if (GENERAL_RECORD_BATCH.has(r.seq)) {
    batch = GENERAL_RECORD_BATCH.get(r.seq);
    basis = `record:${r.file}`;
  } else if (GM_FILE_BATCH[r.file]) {
    batch = GM_FILE_BATCH[r.file];
    basis = `file:${r.file}`;
  } else if (FILE_BATCH[r.file]) {
    batch = FILE_BATCH[r.file];
    basis = `file:${r.file}`;
  }

  if (!batch) {
    unresolved.push(`${r.seq} ${r.id} (${r.file})`);
    continue;
  }
  out.push({ seq: r.seq, id: r.id, file: r.file, batch, basis });
}

if (unresolved.length) {
  console.error(`未归属 ${unresolved.length} 条：`);
  for (const u of unresolved) console.error('  ' + u);
  process.exitCode = 1;
}

// ---------- 写出 ----------
fs.writeFileSync(path.join(ROOT, 'ledger', 'BATCH_PLAN.json'),
  JSON.stringify({ source: 'ledger/rules.jsonl', records: out.length, assignments: out }, null, 1) + '\n', 'utf8');

const csv = ['seq,id,file,batch,basis', ...out.map(a => `${a.seq},${a.id ?? ''},${a.file},${a.batch},${a.basis}`)].join('\n') + '\n';
fs.writeFileSync(path.join(ROOT, 'ledger', 'BATCH_PLAN.csv'), csv, 'utf8');

const counts = new Map(BATCHES.map(b => [b.id, 0]));
for (const a of out) counts.set(a.batch, (counts.get(a.batch) ?? 0) + 1);

/** 批次清单只给 id、名称、顺序、前置、模块与条数；构成串不在此产出（唯一权威：ledger/BATCH_PLAN.md §2）。 */
const summary = {
  source: 'ledger/rules.jsonl',
  total: out.length,
  batches: BATCHES.map(b => {
    const base = { id: b.id, name: b.name, order: b.order, deps: b.deps, modules: b.modules, records: counts.get(b.id) ?? 0 };
    return b.note ? { ...base, note: b.note } : base;
  }),
};
fs.writeFileSync(path.join(ROOT, 'ledger', 'BATCH_SUMMARY.json'), JSON.stringify(summary, null, 1) + '\n', 'utf8');

console.log(`records=${out.length} batches=${BATCHES.length} unresolved=${unresolved.length}`);
for (const b of summary.batches) console.log(`${b.id}\t${String(b.records).padStart(4)}\t${b.name}`);
const byBasis = {};
for (const a of out) { const k = a.basis.split(':')[0]; byBasis[k] = (byBasis[k] ?? 0) + 1; }
console.log('basis 分布', JSON.stringify(byBasis));
