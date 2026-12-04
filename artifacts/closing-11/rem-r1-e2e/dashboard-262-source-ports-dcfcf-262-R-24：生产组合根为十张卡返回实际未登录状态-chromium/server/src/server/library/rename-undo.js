// 改名 / 合并共用的操作日志与回退执行体。
// 每次文件/目录操作记录 (from, to, kind)；回滚只逆序消费这份日志，不按名字重规划。
// 只依赖调用方注入的 fsOps；不 import renamer.js（依赖单向，无反向边）。

// 回退失败的单一权威信号：任一步失败统一包成此类型，携带首个错误；
// 调用方可按边界语义选择原样上抛或收敛为可观察结果。
export class UndoFailure extends Error {
  constructor(cause) {
    super(`undo_failed: ${cause.message}`);
    this.name = 'UndoFailure';
    this.cause = cause;
  }
}

const rmdirOutcome = (cause) => {
  if (cause?.code === 'ENOENT' || cause?.code === 'ENOTDIR') return 'absent';
  if (cause?.code === 'ENOTEMPTY' || cause?.code === 'EEXIST') return 'not-empty';
  return 'throw';
};
// 执行一个操作并把 undo 项入日志。rmdir 的逆操作记录 to，mkdir 的逆操作记录 from。
export function applyOperation(fsOps, operations, operation) {
  if (operation.kind === 'mkdir') {
    const isDirectoryAt = (target) => {
      try {
        return fsOps.statSync(target).isDirectory();
      } catch {
        return false;
      }
    };
    const existedAsDirectory = fsOps.existsSync(operation.to) && isDirectoryAt(operation.to);
    try {
      fsOps.mkdirSync(operation.to, { recursive: true });
    } catch (cause) {
      // 只有操作前已存在目录的递归 mkdir 静默成功才折叠为 noop；
      // 显式 EEXIST 是正向失败，stat 失败也不得替换原始 mkdir 错误。
      if (existedAsDirectory && cause?.code === 'EEXIST') {
        operations.push({ from: '', to: operation.to, kind: 'noop' });
        return;
      }
      throw cause;
    }
    if (existedAsDirectory) {
      operations.push({ from: '', to: operation.to, kind: 'noop' });
      return;
    }
    operations.push({ from: operation.to, to: '', kind: 'mkdir' });
    return;
  }
  if (operation.kind === 'rmdir-source') {
    try {
      fsOps.rmdirSync(operation.from);
    } catch (cause) {
      const outcome = rmdirOutcome(cause);
      if (outcome === 'throw') throw cause;
      if (outcome === 'absent') {
        operations.push({ from: '', to: operation.from, kind: 'noop' });
        return;
      }
      // 非空＝本次搬移没有搬净。改名（mustEmpty）按失败处理并整次回滚；
      // 合并允许更深层目录留在来源侧，保持既有语义。
      if (operation.mustEmpty) throw cause;
      return;
    }
    operations.push({ from: '', to: operation.from, kind: 'rmdir-source' });
    return;
  }
  fsOps.renameSync(operation.from, operation.to);
  operations.push({
    from: operation.to,
    to: operation.from,
    kind: 'move',
    ...(operation.oldRel === undefined ? {} : { oldRel: operation.newRel, newRel: operation.oldRel }),
  });
}

// 唯一的逆序执行器。日志项本身已是可直接执行的逆操作，逐条逆序执行即可。
export function undoOperations(fsOps, operations) {
  try {
    for (const entry of [...operations].reverse()) {
      if (entry.kind === 'mkdir') {
        try {
          fsOps.rmdirSync(entry.from);
        } catch (cause) {
          if (rmdirOutcome(cause) !== 'absent') throw cause;
        }
      } else if (entry.kind === 'rmdir-source') {
        fsOps.mkdirSync(entry.to, { recursive: true });
      } else if (entry.kind === 'barrier' || entry.kind === 'noop') continue;
      else fsOps.renameSync(entry.from, entry.to);
    }
  } catch (cause) {
    throw new UndoFailure(cause instanceof UndoFailure ? cause.cause : cause);
  }
}

