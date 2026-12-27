// AI 任务与建议、人工闸门状态机（方案 §3.1：pending_ai→proposed→approved/rejected）。
// 建议永不自动写入：本文件对归属/绑定表零写入（写入路径 0 命中，491(2)）；
// approve 经注入的 applyDecision（review.js 同一结论应用路径）执行（§3.2）。
// 无外部 AI 时任务持久「待 AI 处理」（C11：本域不出网）。
import { badRequest, conflict } from '../errors.js';

// 490：任务唯一入口（review.js other_note 调用；任务原文即备注文本）。
export function createTask(attributionRepo, { itemId, taskText }) {
  const item = attributionRepo.getItem(itemId);
  if (!item) throw badRequest('item_not_found');
  return attributionRepo.addProposal({ itemId, taskText, status: 'pending_ai' });
}

// applyDecision 由组合根注入（review.js 的结论应用唯一路径）；publish 由组合根注入。
export function createAiGate({ attributionRepo, applyDecision, publish }) {
  const changed = (source = 'manual') => publish({ kind: 'review', at: new Date().toISOString(), source });

  // 491(1)：外部 AI 唯一写入面（端点 #6）。输出结构＝纠错建议/作用范围/证据/不确定性；
  // 仅持久化建议文本，不产生任何归属/绑定副作用。
  // F-13：建议按「具体任务标识」写回该任务行——任务原文保持建立时的事实，事项备注后续编辑
  // 不会改写建议所针对的对象（同一审计链：任务原文＋建议＋证据＋人工确认结果）。
  function submit({ taskId, proposal, evidence = [] }) {
    if (!Number.isInteger(taskId) || taskId <= 0) throw badRequest('invalid_id');
    // 输入形状先判：坏建议一律 400，与任务当下状态无关（不把输入错误报成状态冲突）。
    if (proposal === null || typeof proposal !== 'object' || Array.isArray(proposal)) {
      throw badRequest('empty_proposal');
    }
    if (typeof proposal.suggestion !== 'string' || proposal.suggestion.trim() === '') {
      throw badRequest('empty_proposal');
    }
    const task = attributionRepo.getProposal(taskId);
    if (!task) throw badRequest('task_not_found');
    // F-13：所属结论已撤销的任务只作历史，不再接受新建议（如实拒绝，不复活）。
    if (task.withdrawn) throw conflict('task_withdrawn');
    if (task.status !== 'pending_ai') throw conflict('task_not_pending');
    const created = attributionRepo.attachProposal(taskId, { proposal, evidence, status: 'proposed' });
    changed('background');
    return { proposal: created };
  }

  // 491(3)：人工闸门（端点 #7）。approve→按建议携带的具体方案经 applyDecision 执行；
  // reject→回 open 待核（建议拒绝、事项保持待核）；已决→409。
  function decide(proposalId, verdict) {
    if (verdict !== 'approve' && verdict !== 'reject') throw badRequest('invalid_verdict');
    const proposal = attributionRepo.getProposal(proposalId);
    if (!proposal) throw badRequest('proposal_not_found');
    // F-13：建立该任务的结论已撤销——历史行可回读，但不再具备当前建议资格（如实拒绝，不执行）。
    if (proposal.withdrawn) throw conflict('task_withdrawn');
    if (proposal.status !== 'proposed') throw conflict('already_decided');
    if (verdict === 'reject') {
      attributionRepo.setProposalStatus(proposalId, 'rejected');
      changed();
      return { proposal: attributionRepo.getProposal(proposalId), item: attributionRepo.getItem(proposal.itemId) };
    }
    // approve：证据不足/方案非法时 applyDecision 抛错透传，建议保持 proposed 继续待核。
    const result = applyDecision(proposal.itemId, {
      verdict: proposal.proposal.verdict,
      payload: proposal.proposal.payload ?? {},
    });
    attributionRepo.setProposalStatus(proposalId, 'approved');
    // 491(4)：任务原文、AI 建议、引用证据、确认者与处理结果的可审计链＝ai_proposal 行
    // ＋经同一结论应用产生的 decision 行，处理结果在事项 evidence 中关联两者。
    attributionRepo.appendEvidence(proposal.itemId, {
      type: 'ai_gate', proposalId, decisionId: result.decision.id, operator: 'local', at: new Date().toISOString(),
    });
    changed();
    return { proposal: attributionRepo.getProposal(proposalId), item: result.item, decision: result.decision };
  }

  return { submit, decide };
}
