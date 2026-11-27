// 本地正式原图存在性核查（方案 §2.5；seq 569/585/586）。
// 585：时机只限于后端启动 / 手动刷新；不注册文件系统监听、浏览卡片路径不发起检查。
// 586：核验放后台异步执行（setImmediate 让出事件循环），不阻塞前台；
//       只回写缺失状态，不改作品记录与下载历史。
// 本函数是 present 标志的唯一写入口；由组合根在启动、由 rescan 在手动刷新时调用。
import fs from 'node:fs';
import path from 'node:path';
import { isDirectory } from './path-config.js';

// 在盘普通文件的唯一判定（目录或其他非文件项不算）。
export function isFile(fsOps, abs) {
  try {
    return fsOps.statSync(abs).isFile();
  } catch (err) {
    if (['ENOENT', 'ENOTDIR', 'EACCES', 'EPERM'].includes(err.code)) return false;
    throw err;
  }
}

export function createPresence({ repo, pathConfig, fsOps = fs }) {
  function check() {
    const root = pathConfig.root();
    const updates = [];
    // 整个图库根暂时不可访问（离线）不是逐图丢失：不改写任何记录。
    if (!isDirectory(fsOps, root)) return { checked: 0, updates };
    for (const f of repo.listAllFiles()) {
      const present = isFile(fsOps, path.join(root, f.rel_path));
      const next = present ? 1 : 0;
      if (next !== f.present) {
        // 569：缺失只标状态，作品记录（local_file 行）与 owned/下载标记保留，不自动重下。
        repo.setFilePresent(f.id, present);
        updates.push({ relPath: f.rel_path, present });
      }
    }
    return { checked: repo.countFiles(), updates };
  }

  // 586(1)：后台执行，调用方可不 await；返回 Promise 以便手动刷新时等待结果。
  function verifyPresence() {
    return new Promise((resolve, reject) => {
      setImmediate(() => {
        try {
          resolve(check());
        } catch (err) {
          reject(err);
        }
      });
    });
  }

  return { verifyPresence };
}
