// 三序表来源优先级解析器（G09 seq 1036 / RUN-06 seq 1072 / S03-2 seq 1091 / G-CAND-82 seq 76 /
// GM-310 seq 610；方案卷一 §1.1）。
// - 三张序表（image/name/tag）各自独立可配，存 source_priority 表；设置调整入口属 B10，
//   本批落存储与解析器（§3.1 不新增设置端点）。
// - 76 (1)：新来源登记默认在各序列队尾；(3)/1091 (2)：旧三源为不可破坏子序列——调序落表前校验，
//   违反相对次序的配置被拒绝（判据＝落盘生效序列）。
// - 1091 (4)：可选枚举只含已验收源（source_adapter.state='active'；K=pending_verification 不冒充可用）。
// - 610/611：标签维序表 Y>D>P，解析按序取「当前有效」最高源；不作跨源混合。
// - 1072：正式面选源只经本解析器；预览回退是 failure.js 的许可判定，不改本解析器输入与结果。

import { withTransaction } from '../db.js';

export function createPriorityResolver(db) {
  // 落盘生效序列（dimension 内按 position 升序）。
  function orderFor(dimension) {
    return db
      .prepare('SELECT source FROM source_priority WHERE dimension = ? ORDER BY position')
      .all(dimension)
      .map((r) => r.source);
  }

  // 可选来源枚举（1091 (4)/76 (4)）：仅已验收源，候选/未验收不冒充可用。
  function availableSources() {
    return db
      .prepare("SELECT source FROM source_adapter WHERE state = 'active' ORDER BY source")
      .all()
      .map((r) => r.source);
  }

  // 76 (1)：新来源登记——默认追加到三条序列队尾。
  function registerNewSource(source, { now } = {}) {
    withTransaction(db, () => {
      for (const dimension of ['image', 'name', 'tag']) {
        const max = db
          .prepare('SELECT MAX(position) AS m FROM source_priority WHERE dimension = ?')
          .get(dimension).m;
        db.prepare(
          'INSERT INTO source_priority (dimension, source, position) VALUES (?, ?, ?)',
        ).run(dimension, source, (max ?? -1) + 1);
      }
      db.prepare(
        "INSERT INTO source_adapter (source, state, target_domain) VALUES (?, 'pending_verification', NULL)",
      ).run(source);
    });
  }

  // 76 (3)/1091 (2)：调序校验——旧三源相对次序为不可破坏子序列；违反即拒绝（不静默规范化）。
  // image 维：P>Y>D；name/tag 维：Y>D>P。
  function assertPreservesBaseSubsequence(dimension, nextOrder) {
    const base = dimension === 'image' ? ['P', 'Y', 'D'] : ['Y', 'D', 'P'];
    const positions = base.map((s) => nextOrder.indexOf(s));
    if (positions.includes(-1)) {
      throw Object.assign(new Error('missing_base_source'), { status: 400 });
    }
    for (let i = 1; i < positions.length; i += 1) {
      if (positions[i] <= positions[i - 1]) {
        throw Object.assign(new Error('irreversible_subsequence'), { status: 400 });
      }
    }
  }

  // 调序（B10 将来接线；76 (2)：各维独立调整，互不联动——只写传入的 dimension）。
  function reorder(dimension, nextOrder) {
    assertPreservesBaseSubsequence(dimension, nextOrder);
    const rows = db
      .prepare('SELECT source FROM source_priority WHERE dimension = ?')
      .all(dimension)
      .map((r) => r.source);
    if (rows.length !== nextOrder.length || [...nextOrder].sort().join() !== [...rows].sort().join()) {
      throw Object.assign(new Error('order_must_cover_same_sources'), { status: 400 });
    }
    withTransaction(db, () => {
      nextOrder.forEach((source, index) => {
        db.prepare('UPDATE source_priority SET position = ? WHERE dimension = ? AND source = ?').run(
          index,
          dimension,
          source,
        );
      });
    });
  }

  // 按维取「当前有效」的最高优先源（610 (1)：取序中当前可用的最高一源）。
  // isValid(source) 由调用方提供（如 work_source.status 非失效、适配器可用）。
  function pick(dimension, isValid) {
    for (const source of orderFor(dimension)) {
      if (isValid(source)) return source;
    }
    return null;
  }

  return { orderFor, availableSources, registerNewSource, reorder, pick };
}
