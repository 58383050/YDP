// 撤销写入体（存量整改 2-3）：与 confirm.js 同构（confirm＝确认写入体，undo＝撤销写入体）。
// 依赖全经参数注入；本文件不 import review.js（依赖单向，无反向边）。
import { badRequest, notFound, conflict } from '../errors.js';
import { correctionAccount } from './confirm.js';
import * as ownership from './ownership.js';
import { writeBinding, unbindAccount } from '../identity/binding.js';

// 绑定确认撤销的同一语义：新建→解绑；改判→按 before 绑回原画师。只复用既有写路径。
function shouldRestoreBinding(decision, item) {
  return decision.verdict === 'confirm'
    && Array.isArray(decision.before.accounts)
    && (item.kind === 'account_ownership'
      || correctionAccount(item) !== null);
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
    // F-06：撤销 other_note 结论只恢复它当时写入的备注；若之后有更新的真实写入
    //（PATCH/另一结论）覆盖了同一备注，如实 409 note_changed，不回滚他人写入。
    // 旧库结论（038 之前）payload 没有写入时的原文/版本：两种观测（从未编辑 / 编辑后又改回
    // 同一文本）在库里完全相同，不能凭列默认值声称「未变」——如实 409 note_unverifiable，
    // 由用户核对当前备注后重新作出结论（安全纠错路径），不覆盖后次合法保存。
    if (decision.verdict === 'other_note') {
      const { taskText, noteVersion } = decision.payload;
      if (!Number.isInteger(noteVersion) || typeof taskText !== 'string') throw conflict('note_unverifiable');
      if (item.note !== taskText || item.noteVersion !== noteVersion) {
        throw conflict('note_changed');
      }
    }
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
        // 只恢复备注；任务行、AI 建议与引用证据保留可回读（F-13：审计链不断裂）。
        // F-13：该结论已撤销（markDecisionUndone）即该任务不再具当前建议资格——撤销事实只存
        // review_decision.status 一处，任务读面据此派生，不另写任务状态位。
        attributionRepo.setItemNote(item.id, decision.before.note);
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
