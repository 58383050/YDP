// 审核台账导入导出（493 plan(3)、492 plan(5)、498 plan(2)）：文件契约的两端——exportRecords 的
// 返回形状即导入文件契约（B05：同一事实单一表示，导出文件可由导入端点原样导回）。由 review.js
// 注入 attributionRepo / KINDS / changed / nowIso 调用；本文件不 import review.js（依赖单向）。
import { badRequest } from '../errors.js';

// 493 plan(3) 导出：台账全量（items/decisions/proposals）。本返回对象即导入文件契约（B05：
// 同一事实单一表示——导出文件可由导入端点原样导回）。
export function exportRecords(attributionRepo) {
  return {
    items: attributionRepo.listItems(),
    decisions: attributionRepo.listAllDecisions(),
    proposals: attributionRepo.listAllProposals(),
  };
}

// 492 plan(5)/498 plan(2) 导入：文件契约＝exportRecords 的返回形状（{items, decisions, proposals}；
// proposals 仅供人工参考，不导入）。items 按既有 subject 并入/新建：已存在 subject→保留现况、
// 状态/备注不被覆盖；新记录一律 open 待核（[选择] S2）。清单外 kind→400 invalid_records。
// G-CAND-513/519：每条记录的来源证据、备注原文与历史结论一律以 import_reference 追加为追溯参考，
// 不作当前结论、不复活旧状态；再次导出经 items.evidence 原样取回。
// 全部写入同一事务：一条非法记录 → 整批不入库（不产生半批导入）。
export function importRecords({ attributionRepo, kinds, changed, nowIso }, file) {
  if (!file || typeof file !== 'object' || Array.isArray(file) || !Array.isArray(file.items)) {
    throw badRequest('invalid_records');
  }
  const decisionsByItem = new Map();
  if (Array.isArray(file.decisions)) {
    for (const d of file.decisions) {
      if (d && Number.isInteger(d.itemId)) {
        if (!decisionsByItem.has(d.itemId)) decisionsByItem.set(d.itemId, []);
        decisionsByItem.get(d.itemId).push(d);
      }
    }
  }
  const result = attributionRepo.transaction(() => {
    let imported = 0;
    let merged = 0;
    for (const record of file.items) {
      if (!record || !kinds.includes(record.kind) || typeof record.subjectKey !== 'string' || record.subjectKey === '') {
        throw badRequest('invalid_records');
      }
      const existing = attributionRepo.findItem(record.kind, record.subjectKey);
      const itemId = existing
        ? existing.id
        : attributionRepo.createItem({ kind: record.kind, subjectKey: record.subjectKey }).id;
      // G-CAND-513/519：来源证据一律只进参考条目（新建与已存在同一分支、同一表示）——
      // 历史执行回执/旧清单不得进入当前证据流参与 repairExecuted/latestRepairPlan 等当前判定；
      // 原文随 items.evidence 持久化，再次导出可取回。
      const reference = {
        type: 'import_reference',
        importedDecisions: decisionsByItem.get(record.id) ?? [],
        sourceEvidence: record.evidence ?? [],
        sourceNote: record.note ?? null,
        at: nowIso(),
      };
      attributionRepo.appendEvidence(itemId, reference);
      if (existing) merged += 1;
      else imported += 1;
    }
    return { imported, merged };
  });
  changed();
  return result;
}
