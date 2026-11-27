// 审核清单／审核报告的结构判定，唯一实现。
// 供 tools/check-checklist.mjs（单文件机检）与 tools/check-review-gate.mjs（批次解锁闸）共用。
// 只做结构比对：编号序列是否与生成时全等、原文哈希是否一致、判定取值是否合法、结论与反例表是否自洽。
// 不解析散文含义（守 2026-11-03 裁定）。
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';

const splitRow = (line) => line.replace(/\\\|/g, '\u0000').split('|').map((s) => s.replace(/\u0000/g, '|').trim());

const OK2 = new Set(['in', 'partial', 'out', '非义务']);
const OK3 = new Set(['已排除', '未排除', '不可达']);

export function inspect(mdPath, { report = false, jsonPath = null } = {}) {
  const problems = [];
  const fail = (msg) => problems.push(msg);
  if (!existsSync(mdPath)) return { ok: false, problems: [`missing ${mdPath}`], meta: null };

  const metaPath = jsonPath ?? mdPath.replace(/\.md$/i, '.json');
  if (!existsSync(metaPath)) return { ok: false, problems: [`missing ${metaPath}`], meta: null };
  const meta = JSON.parse(readFileSync(metaPath, 'utf8'));

  const rows = readFileSync(mdPath, 'utf8').split(/\r?\n/);
  const cRows = [];
  const oRows = [];
  const xRows = [];
  const sRows = [];
  for (const line of rows) {
    if (!line.startsWith('|')) continue;
    const c = splitRow(line);
    const id = c[1] ?? '';
    if (/^C\d{2}$/.test(id)) cRows.push({ id, verdict: c[4] ?? '', evidence: c[5] ?? '' });
    else if (/^\d+-\d{2}$/.test(id)) oRows.push({ id, verdict: c[7] ?? '', text: c[6] ?? '', loc: c[8] ?? '', assertion: c[9] ?? '' });
    else if (/^X-\d+-\d{2}$/.test(id)) xRows.push({ id, verdict: c[8] ?? '', reason: c[9] ?? '' });
    else if (/^S-\d{2}$/.test(id)) sRows.push({ id, verdict: c[3] ?? '', body: c[2] ?? '', reason: c[4] ?? '' });
  }

  const expectSeqs = (got, want, label) => {
    if (got.join(',') === want.join(',')) return;
    const ga = new Set(got);
    const gb = new Set(want);
    const miss = want.filter((x) => !ga.has(x)).slice(0, 5);
    const extra = got.filter((x) => !gb.has(x)).slice(0, 5);
    fail(`${label} 序列不符：缺 ${miss.join(' ') || '—'}；多 ${extra.join(' ') || '—'}`);
  };
  expectSeqs(cRows.map((r) => r.id), meta.items, '§1');
  expectSeqs(oRows.map((r) => r.id), meta.obligations.map((o) => o.itemId), '§2');
  expectSeqs(xRows.map((r) => r.id), meta.slots.map((s) => s.slotId), '§3');
  if (sRows.length < 3) fail(`§4 行数 ${sRows.length} < 3（须另提不少于 3 条清单外反例）`);

  if (meta.bodyHash) {
    const got = createHash('sha256').update(oRows.map((r) => r.text).join('\u0000')).digest('hex');
    if (got !== meta.bodyHash) fail('§2 原文列与生成时不一致（清单被手改或原文被改动）');
  }

  const verdictLine = rows.map((l) => l.trim()).find((l) => /^[A-Z0-9]+_PLAN_REVIEW:\s*\S+/.test(l)) ?? '';
  const concl = verdictLine.split(':')[1]?.trim() ?? '';
  let notExcluded = 0;

  if (report) {
    for (const r of cRows) {
      if (r.verdict === '') fail(`§1 ${r.id} 未判`);
      else if (r.evidence === '') fail(`§1 ${r.id} 缺证据`);
    }
    for (const r of oRows) if (!OK2.has(r.verdict)) fail(`§2 ${r.id} 判值非法「${r.verdict}」`);
    for (const r of oRows) {
      if ((r.verdict === 'out' || r.verdict === 'partial') && r.loc === '' && r.assertion === '') {
        fail(`§2 ${r.id} 判 ${r.verdict} 但「代码位置」与「实跑断言」皆空（须附反例）`);
      }
    }
    for (const r of xRows) {
      if (!OK3.has(r.verdict)) fail(`§3 ${r.id} 判定非法「${r.verdict}」`);
      if (r.verdict === '未排除') notExcluded += 1;
      if (r.verdict !== '' && r.reason === '') fail(`§3 ${r.id} 缺理由`);
    }
    for (const r of sRows) {
      if (!OK3.has(r.verdict)) fail(`§4 ${r.id} 判定非法「${r.verdict}」`);
      if (r.verdict === '未排除') notExcluded += 1;
      if (r.body === '') fail(`§4 ${r.id} 反例内容为空（不得用空行凑数）`);
      if (r.reason === '') fail(`§4 ${r.id} 缺理由`);
    }
    if (concl === '') fail('缺结论行（形如 B06_PLAN_REVIEW: PASS 或 FAIL/n）');
    if (/^PASS/.test(concl) && notExcluded > 0) fail(`结论写 PASS 但 §3／§4 有 ${notExcluded} 条「未排除」`);
    if (/^FAIL/.test(concl) && !/^FAIL\/\d+$/.test(concl)) fail(`结论格式非法「${concl}」（须 FAIL/<阻断数>）`);
  } else {
    for (const r of cRows) if (r.verdict !== '' || r.evidence !== '') fail(`§1 ${r.id} 模板应为空`);
    for (const r of oRows) if (r.verdict !== '') fail(`§2 ${r.id} 模板应为空`);
    for (const r of xRows) if (r.verdict !== '') fail(`§3 ${r.id} 模板应为空`);
    for (const r of sRows) if (r.verdict !== '') fail(`§4 ${r.id} 模板应为空`);
  }

  return {
    ok: problems.length === 0,
    problems,
    meta,
    concl,
    counts: { items: cRows.length, obligations: oRows.length, slots: xRows.length, notExcluded },
  };
}
