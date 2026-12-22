// 归属域表唯一读写口（方案 §3.1）：002/008 表（work_attribution / work_participant /
// review_item / review_decision / ai_proposal）只由本文件写。不 import 域内其他文件；
// ownership / review / ai-proposals 经本文件的读写函数取得持久投影与写入。
// 552 来源事实唯一写口：来源证据条目 append 进 review_item.evidence（[选择] S7，单一持久位置）。
import { withTransaction } from '../db.js';

function parseJson(text, fallback) {
  try {
    const v = JSON.parse(text);
    return v ?? fallback;
  } catch {
    return fallback;
  }
}

function toItem(row) {
  return row ? { ...row, evidence: parseJson(row.evidence, []) } : null;
}

function toDecision(row) {
  return row
    ? { ...row, payload: parseJson(row.payload, {}), before: parseJson(row.before, {}) }
    : null;
}

// F-13：withdrawn＝该任务所属结论已撤销（历史行保留，资格取消）。撤销事实只存一处：
// review_decision.status；任务读面按「建立它的 other_note 结论已 undone」派生，不另设任务状态位。
function toProposal(row) {
  return row
    ? {
        ...row,
        proposal: row.proposal === null ? null : parseJson(row.proposal, null),
        evidence: parseJson(row.evidence, []),
        withdrawn: row.withdrawn === 1,
      }
    : null;
}

// 任务读面的唯一列清单：withdrawn 是派生列（同一撤销事实不在 ai_proposal 重复持久化）。
const PROPOSAL_FIELDS = `p.id, p.item_id AS itemId, p.task_text AS taskText, p.proposal, p.evidence, p.status, p.at,
  EXISTS (SELECT 1 FROM review_decision d
           WHERE d.verdict = 'other_note' AND d.status = 'undone'
             AND json_extract(d.payload, '$.taskId') = p.id) AS withdrawn`;

const ATTRIBUTION_FIELDS = `pid, yid, main_artist_id AS mainArtistId,
           archive_society_id AS archiveSocietyId, p_link_state AS pLinkState`;

export function createAttributionRepository(db) {
  const one = (sql, ...args) => db.prepare(sql).get(...args);
  const all = (sql, ...args) => db.prepare(sql).all(...args);
  const run = (sql, ...args) => db.prepare(sql).run(...args);
  const byPid = db.prepare(`SELECT ${ATTRIBUTION_FIELDS} FROM work_attribution WHERE pid = ?`);
  const byYid = db.prepare(`SELECT ${ATTRIBUTION_FIELDS} FROM work_attribution WHERE yid = ? ORDER BY pid LIMIT 1`);

  const repository = {
    transaction(fn) {
      return withTransaction(db, fn);
    },

    // ---- work_attribution（归属事实唯一存储；写入只经 ownership.js 结论应用路径）----
    getAttribution(pid) {
      return byPid.get(pid) ?? null;
    },
    // [选择] 结论应用面的合并写：pid 主键行不存在则建，存在则只覆盖本次给出的列；
    // 未给出的列保持不变（473 主作者与 479 社团归属可分步到达同一行）。
    upsertAttribution(pid, patch) {
      const current = repository.getAttribution(pid);
      const next = current ?? { pid, yid: null, mainArtistId: null, archiveSocietyId: null, pLinkState: 'none' };
      const merged = { ...next, ...patch };
      run(
        `INSERT INTO work_attribution (pid, yid, main_artist_id, archive_society_id, p_link_state)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(pid) DO UPDATE SET
           yid = excluded.yid, main_artist_id = excluded.main_artist_id,
           archive_society_id = excluded.archive_society_id, p_link_state = excluded.p_link_state`,
        pid,
        merged.yid,
        merged.mainArtistId,
        merged.archiveSocietyId,
        merged.pLinkState,
      );
      return repository.getAttribution(pid);
    },
    deleteAttribution(pid) {
      run('DELETE FROM work_attribution WHERE pid = ?', pid);
    },
    listAttributionsByMainArtist(artistId) {
      return all(
        `SELECT ${ATTRIBUTION_FIELDS} FROM work_attribution WHERE main_artist_id = ? ORDER BY pid`,
        artistId,
      );
    },
    // 479：无 P 来源行的可信社团作品按 yid 定位归属行（Y 可独立入库；不要求同一 work 有 P 行）。
    getAttributionByYid(yid) {
      if (yid == null || yid === '') return null;
      return byYid.get(String(yid)) ?? null;
    },
    // 479 独立社团作品视图：该社团名下的全部归属行（按 pid 稳定序）。
    listAttributionsBySociety(societyId) {
      return all(
        `SELECT ${ATTRIBUTION_FIELDS} FROM work_attribution WHERE archive_society_id = ? ORDER BY pid`,
        societyId,
      );
    },

    // ---- work_participant（参与事实即行存在；证据存 review 侧，本表不加列）----
    addParticipant(pid, artistId) {
      run('INSERT OR IGNORE INTO work_participant (pid, artist_id) VALUES (?, ?)', pid, artistId);
    },
    removeParticipant(pid, artistId) {
      run('DELETE FROM work_participant WHERE pid = ? AND artist_id = ?', pid, artistId);
    },
    listParticipants(pid) {
      return all('SELECT pid, artist_id FROM work_participant WHERE pid = ? ORDER BY artist_id', pid);
    },
    listParticipantWorks(artistId) {
      return all('SELECT pid, artist_id FROM work_participant WHERE artist_id = ? ORDER BY pid', artistId);
    },
    removeParticipantsOfArtist(artistId) {
      run('DELETE FROM work_participant WHERE artist_id = ?', artistId);
    },
    removeMainArtistFromWorks(artistId) {
      run('UPDATE work_attribution SET main_artist_id = NULL WHERE main_artist_id = ?', artistId);
    },

    // ---- review_item（受理唯一结构：UNIQUE(kind, subject_key) 是 SUP-06 结构防线）----
    createItem({ kind, subjectKey, evidence = [] }) {
      const info = run(
        'INSERT INTO review_item (kind, subject_key, evidence) VALUES (?, ?, ?)',
        kind,
        subjectKey,
        JSON.stringify(evidence),
      );
      return repository.getItem(Number(info.lastInsertRowid));
    },
    getItem(id) {
      return toItem(one('SELECT id, kind, subject_key AS subjectKey, status, evidence, note, note_version AS noteVersion FROM review_item WHERE id = ?', id));
    },
    findItem(kind, subjectKey) {
      return toItem(
        one(
          'SELECT id, kind, subject_key AS subjectKey, status, evidence, note, note_version AS noteVersion FROM review_item WHERE kind = ? AND subject_key = ?',
          kind,
          subjectKey,
        ),
      );
    },
    // status 过滤只支持 open/resolved（列 CHECK 同界）；kind/subject 精确匹配（499/184 定位不猜测）。
    listItems({ status, kind, subject } = {}) {
      const wheres = [];
      const args = [];
      if (status !== undefined && status !== '') {
        wheres.push('status = ?');
        args.push(status);
      }
      if (kind !== undefined && kind !== '') {
        wheres.push('kind = ?');
        args.push(kind);
      }
      if (subject !== undefined && subject !== '') {
        wheres.push('subject_key = ?');
        args.push(subject);
      }
      const where = wheres.length ? `WHERE ${wheres.join(' AND ')}` : '';
      return all(
        `SELECT id, kind, subject_key AS subjectKey, status, evidence, note, note_version AS noteVersion
           FROM review_item ${where} ORDER BY id`,
        ...args,
      ).map(toItem);
    },
    countItems() {
      const row = one(
        `SELECT COUNT(*) AS total, SUM(CASE WHEN status = 'open' THEN 1 ELSE 0 END) AS open
           FROM review_item`,
      );
      return { total: row.total, open: row.open ?? 0 };
    },
    // evidence 是 append-only JSON 列：唯一写法＝读出、追加、整体写回（S7）。
    appendEvidence(id, entry) {
      const item = repository.getItem(id);
      if (!item) return null;
      const evidence = [...item.evidence, entry];
      run('UPDATE review_item SET evidence = ? WHERE id = ?', JSON.stringify(evidence), id);
      return repository.getItem(id);
    },
    setItemStatus(id, status) {
      run('UPDATE review_item SET status = ? WHERE id = ?', status, id);
    },
    // 492/493/F-06：备注写入的唯一底层口——每次真实写入自增 note_version，撤销据此判定
    // 「写入后是否已被后续写入覆盖」。版本号是备注可撤销边界的唯一事实，不另存快照链。
    setItemNote(id, note) {
      run('UPDATE review_item SET note = ?, note_version = note_version + 1 WHERE id = ?', note, id);
    },
    // 492/493/F-06：备注保存的唯一可追溯写入——前值＋新值＋操作者 append 进同一 evidence（同一事务）。
    // editIndex＝本次编辑在 evidence 内的序号，撤销行按它指回被撤销的那一次编辑（不按文本猜）。
    // 与当前值相同的重复提交不产生新编辑（changed=false），避免伪造一条可撤销的「无变化」写入。
    setItemNoteAudited({ itemId, note, operator, at }) {
      const item = repository.getItem(itemId);
      if (!item) return null;
      if (note === item.note) return { item, changed: false };
      const editIndex = item.evidence.filter((e) => e.type === 'note_edit').length;
      const noteVersion = item.noteVersion + 1;
      repository.transaction(() => {
        repository.setItemNote(itemId, note);
        repository.appendEvidence(itemId, {
          type: 'note_edit', editIndex, before: item.note, after: note, noteVersion, operator, at,
        });
      });
      return { item: repository.getItem(itemId), changed: true };
    },
    // 492/493/F-06：撤销最近一次未被撤销的备注保存——只在该次写入仍是当前备注版本时允许，
    // 被审核备注结论或后续编辑覆盖后如实 restored=false（note_changed），不回滚他人写入。
    undoNoteEdit({ itemId, operator, at }) {
      const item = repository.getItem(itemId);
      if (!item) return { item: null, restored: false, reason: 'item_not_found' };
      const edits = item.evidence.filter((e) => e.type === 'note_edit');
      const last = edits[edits.length - 1];
      if (!last) return { item, restored: false, reason: 'not_undoable' };
      if (item.evidence.some((e) => e.type === 'note_edit_undo' && e.editIndex === last.editIndex)) {
        return { item, restored: false, reason: 'not_undoable' };
      }
      if (last.noteVersion !== item.noteVersion || item.note !== last.after) {
        return { item, restored: false, reason: 'note_changed' };
      }
      repository.transaction(() => {
        repository.setItemNote(itemId, last.before);
        repository.appendEvidence(itemId, {
          type: 'note_edit_undo', editIndex: last.editIndex, restoredTo: last.before, operator, at,
        });
      });
      return { item: repository.getItem(itemId), restored: true };
    },
    hasOpenConflict(pid) {
      return Boolean(
        one(
          "SELECT 1 AS x FROM review_item WHERE kind = 'source_conflict' AND subject_key = ? AND status = 'open'",
          String(pid),
        ),
      );
    },

    // ---- review_decision（审计链：内容列只追加；status 是撤销生命周期位，由 undo 唯一翻转）----
    addDecision({ itemId, verdict, payload = {}, before = {}, supersedes = null }) {
      const info = run(
        `INSERT INTO review_decision (item_id, verdict, payload, "before", supersedes)
         VALUES (?, ?, ?, ?, ?)`,
        itemId,
        verdict,
        JSON.stringify(payload),
        JSON.stringify(before),
        supersedes,
      );
      return repository.getDecision(Number(info.lastInsertRowid));
    },
    getDecision(id) {
      return toDecision(
        one(
          `SELECT id, item_id AS itemId, verdict, payload, "before" AS before, supersedes, status, at
             FROM review_decision WHERE id = ?`,
          id,
        ),
      );
    },
    listDecisions(itemId) {
      return all(
        `SELECT id, item_id AS itemId, verdict, payload, "before" AS before, supersedes, status, at
           FROM review_decision WHERE item_id = ? ORDER BY id`,
        itemId,
      ).map(toDecision);
    },
    listAllDecisions() {
      return all(
        `SELECT id, item_id AS itemId, verdict, payload, "before" AS before, supersedes, status, at
           FROM review_decision ORDER BY id`,
      ).map(toDecision);
    },
    latestDecision(itemId) {
      return toDecision(
        one(
          `SELECT id, item_id AS itemId, verdict, payload, "before" AS before, supersedes, status, at
             FROM review_decision WHERE item_id = ? ORDER BY id DESC LIMIT 1`,
          itemId,
        ),
      );
    },
    // 撤销链判定：被某条 applied 后继（supersedes 指向它）覆盖 → 不可撤销。
    hasAppliedSuccessor(decisionId) {
      return Boolean(
        one(
          "SELECT 1 AS x FROM review_decision WHERE supersedes = ? AND status = 'applied'",
          decisionId,
        ),
      );
    },
    // 撤销生命周期位：唯一允许的 UPDATE（applied→undone）；内容列永不更新。
    markDecisionUndone(id) {
      run("UPDATE review_decision SET status = 'undone' WHERE id = ?", id);
    },

    // ---- ai_proposal（490/491：任务与建议、人工闸门状态机）----
    addProposal({ itemId, taskText, proposal = null, evidence = [], status = 'pending_ai' }) {
      const info = run(
        'INSERT INTO ai_proposal (item_id, task_text, proposal, evidence, status) VALUES (?, ?, ?, ?, ?)',
        itemId,
        taskText,
        proposal === null ? null : JSON.stringify(proposal),
        JSON.stringify(evidence),
        status,
      );
      return repository.getProposal(Number(info.lastInsertRowid));
    },
    getProposal(id) {
      return toProposal(one(`SELECT ${PROPOSAL_FIELDS} FROM ai_proposal p WHERE p.id = ?`, id));
    },
    latestProposal(itemId) {
      return toProposal(one(`SELECT ${PROPOSAL_FIELDS} FROM ai_proposal p WHERE p.item_id = ? ORDER BY p.id DESC LIMIT 1`, itemId));
    },
    listAllProposals() {
      return all(`SELECT ${PROPOSAL_FIELDS} FROM ai_proposal p ORDER BY p.id`).map(toProposal);
    },
    setProposalStatus(id, status) {
      run('UPDATE ai_proposal SET status = ? WHERE id = ?', status, id);
    },
    // 491/F-13：建议写回它针对的那条任务行——任务原文 task_text 保持提交时的事实，
    // 不因事项备注后续编辑而漂移（不为建议另建一行）。
    attachProposal(id, { proposal, evidence = [], status }) {
      run(
        'UPDATE ai_proposal SET proposal = ?, evidence = ?, status = ? WHERE id = ?',
        JSON.stringify(proposal),
        JSON.stringify(evidence),
        status,
        id,
      );
      return repository.getProposal(id);
    },

    // ---- §3.3 移除清理：范围只限该画师（removal.js 经组合根注入调用）----
    clearForArtist(artistId) {
      repository.removeParticipantsOfArtist(artistId);
      repository.removeMainArtistFromWorks(artistId);
    },
  };

  return repository;
}
