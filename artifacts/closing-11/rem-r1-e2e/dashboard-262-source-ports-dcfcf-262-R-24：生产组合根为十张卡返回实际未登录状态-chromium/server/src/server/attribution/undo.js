// 撤销写入体（存量整改 2-3）：与 confirm.js 同构（confirm＝确认写入体，undo＝撤销写入体）。
// 依赖全经参数注入；本文件不 import review.js（依赖单向，无反向边）。
import { badRequest, notFound, conflict } from '../errors.js';
import * as ownership from './ownership.js';
import { writeBinding, unbindAccount } from '../identity/binding.js';

// 绑定确认撤销的同一语义：新建→解绑；改判→按 before 绑回原画师。只复用既有写路径。
function shouldRestoreBinding(decision, item) {
  return decision.verdict === 'confirm'
    && Array.isArray(decision.before.accounts)
    && (item.kind === 'account_ownership'
      || (item.kind === 'artist_label' && /^u-d-/i.test(item.subjectKey)));
}

export function createUndo({ attributionRepo, identityRepo, requireItem, repairExecuted, changed, operator }) {
  // ---- 撤销（端点 #5）：status 生命周期位＋before 真实恢复＋审计入链 ----
  function undoDecision(decisionId) {
    if (!Number.isInteger(decisionId) || decisionId <= 0) throw badRequest('invalid_id');
    const decision = attributionRepo.getDecision(decisionId);
    if (!decision) throw notFound('decision_not_found');
    if (decision.status !== 'applied') throw conflict('not_undoable');        // 已撤销：真实反馈
    if (decision.verdict === 'undo') throw conflict('not_undoable');           // 撤销记录自身无可恢复 before，不可再撤销
    if (attributionRepo.hasAppliedSuccessor(decisionId)) throw conflict('not_undoable'); // 已被后继覆盖
    const item = requireItem(decision.itemId);
    // 497/G513(3)：已执行文件操作不可逆恢复 → 明确拒绝普通撤销、不返回假 restored；
    // 合法安全纠错路径＝按 G518 重新受理并逐项批准新清单（执行回执在 evidence 可回查）。
    if (item.kind === 'file_repair' && decision.verdict === 'confirm' && repairExecuted(item, decisionId)) {
      throw conflict('repair_executed_not_undoable');
    }

    // 恢复写入同样统一事务（B03）：快照恢复+生命周期位+undo 审计行同生共死。
    attributionRepo.transaction(() => {
      if (decision.verdict === 'confirm' && Array.isArray(decision.before.ownership)) {
        for (const snapshot of decision.before.ownership) {
          ownership.restoreOwnershipSnapshot(attributionRepo, snapshot);
        }
      }
      if (shouldRestoreBinding(decision, item)) {
        // 新建绑定→解绑恢复；改判→按 before 绑回原画师。
        const touched = decision.payload.accountId;
        if (Number.isInteger(touched)) {
          const wasNew = !decision.before.accounts.some((a) => a.id === touched);
          if (wasNew) unbindAccount(identityRepo, touched);
          else {
            const prev = decision.before.accounts.find((a) => a.id === touched);
            const account = identityRepo.getAccount(touched);
            if (account && prev && account.artist_id !== prev.artistId) {
              writeBinding(identityRepo, {
                artistId: prev.artistId,
                platform: account.platform,
                accountUid: account.account_uid,
                displayName: account.display_name,
                origin: 'manual',
              });
            }
          }
        }
      }
      if (decision.verdict === 'other_note') {
        attributionRepo.setItemNote(item.id, decision.before.note);
        if (Number.isInteger(decision.before.taskId)) attributionRepo.deleteProposal(decision.before.taskId);
      }
      if (Array.isArray(decision.before.conflictsClosed)) {
        for (const c of decision.before.conflictsClosed) attributionRepo.setItemStatus(c.id, c.status);
      }
      if (decision.before.itemStatus) attributionRepo.setItemStatus(item.id, decision.before.itemStatus);

      attributionRepo.markDecisionUndone(decisionId);
      attributionRepo.addDecision({
        itemId: item.id,
        verdict: 'undo',
        payload: { undoOf: decisionId, operator },
        before: {},
        supersedes: decisionId,
      });
    });
    changed();
    return { restored: true, item: attributionRepo.getItem(item.id) };
  }

  return { undoDecision };
}
