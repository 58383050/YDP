// 结论服务门面（方案 §3.1/§3.2）：受理（kind/subject 唯一、SUP-06 去重、498 独立审核、
// 478 集合边界）、结论应用分派（verdict→各 kind 公开面）、撤销、审计、导入导出台账。
// 事项 open/resolved 的 status 列只由本文件与 confirm.js 改；生效归属写入只经 ownership.js 两口（§3.2）。
// 结论/撤销的全部业务写入与决策审计在同一数据库事务内（G513 §3：审计不可部分提交），
// 事务提交成功后才发变更事件。撤销恢复写入前快照覆盖的全部受影响 pid/事项（G513 §2 作用范围完整）。
// 确认类结论写入面拆至 confirm.js（各 kind 写入体：确认即绑定、账号级继承、relink 快照、
// 495 闸门、497 封印）；kind→写入逻辑的分派点留在本文件（与 KINDS 权威同文件，无第二份 kind 表示）。
// 台账导入导出拆至 transfer.js（文件契约两端）；本文件不持有它们的重复表示。
// 跨域调用（§3.3 登记）：identity/binding.js#writeBinding·unbindAccount（绑定唯一写路径）、
// library/repair.js#buildRepairPlan（经组合根注入，本文件不 import library）。
import { badRequest, notFound, conflict } from '../errors.js';
import { writeBinding, unbindAccount } from '../identity/binding.js';
import * as ownership from './ownership.js';
import { sourceHref, authorUidField } from './source-links.js';
import { createTask } from './ai-proposals.js';
import { confirmWorkOwner, confirmArtistLabel, confirmSourceLink, confirmAccountBinding, confirmSocietyRuling, confirmFileRepair, latestRepairPlan, sha256Of } from './confirm.js';
import { exportRecords, importRecords } from './transfer.js';

// [选择] S1：review_item.kind 的统一枚举（唯一权威）。八类＝本批受理面实际需要全集；
// 63 负向断言由 tests/unit/attribution/reminder-type-negative.test.js 承载（清单外 0 命中）。
export const KINDS = Object.freeze([
  'work_owner_pending',   // 475/478 待核集合与边界；473/487 结论作用对象
  'work_coop',            // 481 整 PID 确认
  'source_link',          // 498 新来源记录受理；482/488 Y→P 纠错/解除、486 争议位的作用对象
  'artist_label',         // 483
  'account_ownership',    // 484/489
  'source_conflict',      // 495 冲突闸门前提；confirm＝人工裁决关闭（唯一合法关闭路径）
  'society_tag_conflict', // 496 冲突社团指定
  'file_repair',          // 497 纠错清单
]);
export const VERDICTS = Object.freeze(['confirm', 'pause', 'other_note']);

const OPERATOR = 'local'; // 本工程无多用户/鉴权（construction-plan §12），操作者以常量记入 payload。
const nowIso = () => new Date().toISOString();

function requireStringSubject(subjectKey) {
  if (typeof subjectKey !== 'string' || subjectKey.trim() === '') throw badRequest('invalid_subject');
  return subjectKey;
}

export function createReviewServices({ attributionRepo, identityRepo, publish, buildRepairPlan, getLibraryRoot }) {
  const changed = () => publish({ kind: 'review', at: nowIso() });

  function requireItem(id) {
    if (!Number.isInteger(id) || id <= 0) throw badRequest('invalid_id');
    const item = attributionRepo.getItem(id);
    if (!item) throw notFound('item_not_found');
    return item;
  }

  // ---- 受理（端点 #2）：kind/subject 唯一、SUP-06 去重、478 集合边界、497 清单生成 ----
  function receiveItem({ kind, subjectKey, evidence = [], participants, payload = {} }) {
    if (!KINDS.includes(kind)) throw badRequest('invalid_kind');
    requireStringSubject(subjectKey);
    const existing = attributionRepo.findItem(kind, subjectKey);
    if (existing) {
      // SUP-06：同 subject 已 open→并入参与者不建第二条（UNIQUE(kind,subject_key) 结构防线）。
      // 后续受理携带的证据（如 552 来源事实）逐条并入同一事项（append-only，不覆盖）。
      for (const entry of Array.isArray(evidence) ? evidence : []) {
        attributionRepo.appendEvidence(existing.id, entry);
      }
      if (participants !== undefined) {
        attributionRepo.appendEvidence(existing.id, { type: 'participant_update', participants, at: nowIso() });
      }
      changed();
      return { item: attributionRepo.getItem(existing.id), created: false, merged: true };
    }
    if (kind === 'source_conflict') {
      // 495 前提：evidence 必填（冲突来源 ID/原始标签/作者 UID/历史人工结论及出处）。
      if (!Array.isArray(evidence) || evidence.length === 0) throw badRequest('evidence_required');
    }
    if (kind === 'work_owner_pending') {
      // 478：有可信社团归属的作品不因个人主作者未知进入社团归属待核实（受理时判定）。
      // 可信社团归属＝ownership 唯一谓词（与归档目标/画师视图同一判定，open 冲突即不成立）。
      if (ownership.trustedSocietyAttribution(attributionRepo, attributionRepo.getAttribution(Number(subjectKey)))) {
        throw badRequest('trusted_society_attribution');
      }
    }
    if (kind === 'file_repair') {
      // 497(1)：受理时经注入的 buildRepairPlan 生成标准待纠错清单（含预期大小/摘要/冲突风险）。
      if (!Array.isArray(payload.corrections) || payload.corrections.length === 0) {
        throw badRequest('corrections_required');
      }
      const plan = buildRepairPlan({ root: getLibraryRoot(), corrections: payload.corrections });
      evidence = [...evidence, { type: 'repair_plan', plan, at: nowIso() }];
    }
    const item = attributionRepo.createItem({ kind, subjectKey, evidence });
    if (participants !== undefined) {
      attributionRepo.appendEvidence(item.id, { type: 'participant_update', participants, at: nowIso() });
    }
    changed();
    return { item: attributionRepo.getItem(item.id), created: true };
  }

  // ---- 结论应用（端点 #4）：verdict→各 kind 的公开面；before 快照支撑真实撤销 ----
  function applyDecision(itemId, { verdict, payload = {}, note }) {
    const item = requireItem(itemId);
    if (!VERDICTS.includes(verdict)) throw badRequest('invalid_verdict');
    const applied = attributionRepo
      .listDecisions(itemId)
      .filter((d) => d.status === 'applied');
    const supersedes = applied.length ? applied[applied.length - 1].id : null;

    if (verdict === 'pause') {
      // 494：留待办并计数（status 保持 open）；无授权副作用（不写归属/绑定）。
      const decision = attributionRepo.addDecision({
        itemId, verdict, payload: { ...payload, operator: OPERATOR }, before: { itemStatus: item.status }, supersedes,
      });
      changed();
      return { decision, item: attributionRepo.getItem(itemId) };
    }

    // confirm/other_note：全部业务写入与决策审计在同一事务（B03：审计写失败→整体回滚，
    // 不留「归属已写入、审计丢失」的部分提交）；事务提交成功后才发变更事件。
    const outcome = attributionRepo.transaction(() => {
      if (verdict === 'other_note') {
        // 485：备注必须有意义文本；不隐式转动作、不标完成（status 保持 open）；
        // 490：备注转 AI 待处理任务（task_text 即备注原文），任务建立经 ai-proposals 唯一入口。
        if (typeof note !== 'string' || note.trim() === '') throw badRequest('invalid_note');
        const before = { note: item.note, taskId: null };
        attributionRepo.setItemNote(itemId, note);
        const task = createTask(attributionRepo, { itemId, taskText: note });
        before.taskId = task.id;
        const decision = attributionRepo.addDecision({
          itemId, verdict, payload: { taskId: task.id, operator: OPERATOR }, before, supersedes,
        });
        return { decision, item: attributionRepo.getItem(itemId) };
      }
      return applyConfirm(item, payload, verdict, supersedes);
    });
    changed();
    return outcome;
  }

  // verdict === 'confirm'：kind→写入逻辑分派（分派点与 KINDS 权威同文件，无第二份 kind 表示）；
  // 各 kind 写入体在 confirm.js。before/effect 组装与决策审计行由本门面统一收口。
  function applyConfirm(item, payload, verdict, supersedes) {
    let before = {};
    let effect = {};
    const ctx = { attributionRepo, identityRepo };
    switch (item.kind) {
      case 'work_owner_pending':
      case 'work_coop':
        ({ before, effect } = confirmWorkOwner(ctx, item, payload));
        break;
      case 'artist_label':
        ({ before, effect } = confirmArtistLabel(ctx, item, payload));
        break;
      case 'source_link':
        ({ before, effect } = confirmSourceLink(ctx, item, payload));
        break;
      case 'account_ownership':
        ({ before, effect } = confirmAccountBinding(ctx, item, payload));
        break;
      case 'society_tag_conflict':
        ({ before, effect } = confirmSocietyRuling(ctx, item, payload));
        break;
      case 'source_conflict':
        // 495/G516：confirm＝人工核查完成、明确裁决的关闭动作（唯一合法关闭路径）；
        // 实际归属修复仍按 G509/G504/G510 经各自记录执行。无归属写入。
        before = { itemStatus: item.status };
        effect = {};
        attributionRepo.setItemStatus(item.id, 'resolved');
        break;
      case 'file_repair':
        ({ before, effect } = confirmFileRepair(ctx, item, payload));
        break;
      default:
        throw badRequest('invalid_kind');
    }

    const decision = attributionRepo.addDecision({
      itemId: item.id,
      verdict,
      payload: { ...payload, ...effect, operator: OPERATOR },
      before,
      supersedes,
    });
    return { decision, item: attributionRepo.getItem(item.id), ownership: effect.attribution ?? null };
  }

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
      if (decision.verdict === 'confirm' && item.kind === 'account_ownership') {
        // account_ownership：新建绑定→解绑恢复；改判→按 before 绑回原画师。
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
        payload: { undoOf: decisionId, operator: OPERATOR },
        before: {},
        supersedes: decisionId,
      });
    });
    changed();
    return { restored: true, item: attributionRepo.getItem(item.id) };
  }

  // 497 执行闭合判定（repairApproval.read 与 undoDecision 共用同一谓词，单一表示）
  function repairExecuted(item, decisionId) {
    return item.evidence.some(
      (e) => e.type === 'repair_execution' && e.decisionId === decisionId && e.applied > 0,
    );
  }

  // ---- 497 批准/执行闭合：reader 只信批准记录，请求体清单不作依据（§9.2-5）----
  const repairApproval = {
    read(decisionId) {
      const decision = attributionRepo.getDecision(decisionId);
      if (!decision) throw notFound('decision_not_found');
      const item = attributionRepo.getItem(decision.itemId);
      const approved = decision.verdict === 'confirm'
        && item !== null && item.kind === 'file_repair'
        && decision.status === 'applied';
      if (!approved) throw conflict('plan_not_approved'); // 未批准/已撤销：真实拒绝
      const { plan, planDigest } = decision.payload;
      if (sha256Of(plan) !== planDigest) throw conflict('plan_changed'); // 封印不符（不 expected）
      if (repairExecuted(item, decisionId)) throw conflict('repair_already_executed'); // 重复执行：真实拒绝
      return { decisionId, plan };
    },
    // 成败回执均关联原 decisionId 追加进 review_item.evidence（append-only），不伪报成功。
    recordExecution(decisionId, receipt) {
      const decision = attributionRepo.getDecision(decisionId);
      if (!decision) throw notFound('decision_not_found');
      attributionRepo.appendEvidence(decision.itemId, {
        type: 'repair_execution', decisionId, ...receipt, at: nowIso(),
      });
      changed();
    },
  };

  // ---- 端点 #1/#3/#8/#9 ----
  function listView({ status, kind, subject } = {}) {
    const items = attributionRepo.listItems({ status, kind, subject });
    return {
      items: items.map((item) => ({
        // 493（G-CAND-514 §3）：Y/P 来源链接 href 与作者 UID 字段＝读时派生（source-links.js 唯一实现），
        // 不改 append-only 存储形状；仅本读面携带，export/import 台账保持原始 evidence。
        item: {
          ...item,
          evidence: item.evidence.map((e) => (e.type === 'source' ? { ...e, href: sourceHref(e) } : e)),
          // 497/G518：当前纠错清单与摘要随读面派生（唯一选取点）；界面只渲染，不重算。
          repairPlan: latestRepairPlan(item),
        },
        authorUid: authorUidField(item),
        latestDecision: attributionRepo.latestDecision(item.id),
        ai: attributionRepo.latestProposal(item.id),
      })),
      counts: attributionRepo.countItems(),
    };
  }

  function editNote(itemId, note) {
    const item = requireItem(itemId);
    if (typeof note !== 'string') throw badRequest('invalid_note');
    attributionRepo.setItemNote(itemId, note);
    changed();
    return { item: attributionRepo.getItem(itemId) };
  }

  return {
    receiveItem,
    applyDecision,
    undoDecision,
    repairApproval,
    listView,
    editNote,
    exportRecords: () => exportRecords(attributionRepo),
    importRecords: (file) => importRecords({ attributionRepo, kinds: KINDS, changed, nowIso }, file),
  };
}
