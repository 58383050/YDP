// 作品失效状态机（GM-208 seq 603 / GM-231 seq 607 / GM-296 seq 608；方案卷一 §1.1、§2.1）。
// 唯一置失效入口＝来源确认删除（608 (1)）：置位经 failure.js 确认门，其余输入（扫描缺项、
// 临时故障、全部来源不可达）不得置位。失效是状态而非删除动作（608 (2)(3)）：本地字节与
// 记录的删除防护在 B05/B06，本批只保证本域无任何删除路径。
// 状态载体＝work_source.status（§2.1：available / failed_temporary / unavailable_confirmed）。

import { withTransaction } from '../../db.js';
import { isConfirmedDeletion, classifyOutcome } from '../failure.js';

export function createAvailability(db) {
  const sourcesByWork = db.prepare('SELECT * FROM work_source WHERE work_id = ? ORDER BY id');
  function getSource(workSourceId) {
    return db.prepare('SELECT * FROM work_source WHERE id = ?').get(workSourceId);
  }

  function listByWork(workId) {
    return sourcesByWork.all(workId);
  }

  // 临时故障标记（598：failed_temporary 状态载体；输入必须先分类为临时故障）。
  function markTemporaryFailure(workSourceId, { outcome, now }) {
    if (classifyOutcome(outcome) !== 'temporary') {
      throw Object.assign(new Error('not_a_temporary_outcome'), { status: 400 });
    }
    withTransaction(db, () => {
      db.prepare(
        "UPDATE work_source SET status = 'failed_temporary' WHERE id = ? AND status = 'available'",
      ).run(workSourceId);
    });
  }

  // 598 (5) 恢复与粘滞：恢复后状态回 available（预览按解析器现行序回切，无粘滞状态存储）。
  function markRecovered(workSourceId, { now } = {}) {
    withTransaction(db, () => {
      db.prepare("UPDATE work_source SET status = 'available' WHERE id = ?").run(workSourceId);
    });
  }

  // 唯一置失效入口（608 (1)）：只接受「来源确认删除」观测；确认门在 failure.js。
  function confirmSourceDeletion(workSourceId, { outcome, now }) {
    if (!isConfirmedDeletion(outcome)) {
      // 607 (3)：扫描缺项等不得被升级为永久删除判据——非确认输入到此即拒。
      throw Object.assign(new Error('not_a_confirmed_deletion'), { status: 400 });
    }
    withTransaction(db, () => {
      db.prepare("UPDATE work_source SET status = 'unavailable_confirmed' WHERE id = ?").run(
        workSourceId,
      );
    });
  }

  // 603 (1)：全部来源确认永久失效的判定（消费方 B05/B06；作品行不删、无作品级失效标记）。
  function isWorkFullyUnavailable(workId) {
    const rows = listByWork(workId);
    return rows.length > 0 && rows.every((r) => r.status === 'unavailable_confirmed');
  }

  return {
    getSource,
    listByWork,
    markTemporaryFailure,
    markRecovered,
    confirmSourceDeletion,
    isWorkFullyUnavailable,
  };
}
