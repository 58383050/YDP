// 回退/撤销体（存量整改 2-2）：改名 / 合并共用的失败回退唯一实现。
// 只依赖调用方注入的 fsOps；不 import renamer.js（依赖单向，无反向边）。

// 回退失败的单一权威信号：undoMoves 内任一步失败统一包成此类型，携带首个错误；
// 改名 / 合并的失败收敛处只认这一个类型，识别到即原样上抛，不做清理、不返回伪报结果。
export class UndoFailure extends Error {
  constructor(cause) {
    super(`undo_failed: ${cause.message}`);
    this.name = 'UndoFailure';
    this.cause = cause;
  }
}

// 改名 / 合并流程唯一的回退实现：把 moves 的前 count 项按逆序搬回原位，并重建 dirs 中的来源目录。
// 两类触发点共用同一份 moves 与同一套语义：
//   - moveAll 移动中断：count 为已完成前缀，dirs 为空（来源目录此时尚未删除）；
//   - moveAll 完成后的失败（改名 / 合并皆然）：count 为全部，dirs 为搬移前枚举到的来源目录
//     集合（含空子目录；改名为旧目录各组、合并为各来源各组）。
// dirs 先以 recursive mkdir 重建（空目录也回到原位），逐文件搬回时其父目录必已存在。
// 任一步失败即统一抛 UndoFailure（携带首个错误），不吞掉后谎报「已回退」。
export function undoMoves(fsOps, moves, count, dirs = []) {
  try {
    for (const dir of dirs) fsOps.mkdirSync(dir, { recursive: true });
    for (let i = count - 1; i >= 0; i -= 1) {
      fsOps.renameSync(moves[i].to, moves[i].from);
    }
  } catch (cause) {
    throw new UndoFailure(cause);
  }
}

// 逐文件移动 + 失败即回退已移动项（565(4) [选择](10)）。
// 任一时刻每张图片都在盘上且内容逐字节一致。
export function moveAll(fsOps, moves) {
  let done = 0;
  try {
    for (const m of moves) {
      fsOps.renameSync(m.from, m.to);
      done += 1;
    }
  } catch (err) {
    undoMoves(fsOps, moves, done);
    throw err;
  }
}
