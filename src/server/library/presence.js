// 本地正式原图存在性核查（方案 §2.5；seq 569/585/586）。
// 585：时机只限于后端启动 / 手动刷新；不注册文件系统监听、浏览卡片路径不发起检查。
// 586：核验使用异步文件系统查询，不阻塞前台；
//       只回写缺失状态，不改作品记录与下载历史。
// 本函数是 present 标志的唯一写入口；由组合根在启动、由 rescan 在手动刷新时调用。
import fs from 'node:fs';
import path from 'node:path';
import { setImmediate as yieldTurn } from 'node:timers/promises';
import { pathUnavailable } from './path-config.js';

// 在盘普通文件的唯一判定（目录或其他非文件项不算）。
export function isFile(fsOps, abs) {
  try {
    return fsOps.statSync(abs).isFile();
  } catch (err) {
    return pathUnavailable(err);
  }
}

export function createPresence({ repo, pathConfig, fsOps = fs, yieldBackground = yieldTurn }) {
  async function verifyPresence() {
    const root = pathConfig.root();
    const updates = [];
    const { stat } = fsOps.promises;
    // 整个图库根暂时不可访问（离线）不是逐图丢失：不改写任何记录。
    const rootAvailable = () => stat(root).then((entry) => entry.isDirectory(), pathUnavailable);
    if (!await rootAvailable()) return { checked: 0, updates };
    let checked = 0;
    await yieldBackground();
    let visited = 0;
    for (const f of repo.scanFiles()) {
      if (++visited % 32 === 0) {
        await yieldBackground();
        if (pathConfig.root() !== root) break;
      }
      const present = await stat(path.join(root, f.rel_path)).then((entry) => entry.isFile(), pathUnavailable);
      if (!present && !await rootAvailable()) break;
      if (pathConfig.root() !== root) break;
      const current = repo.getFile(f.artist_id, f.rel_path);
      if (current?.id !== f.id || current.contentKey !== f.contentKey || current.present !== f.present) continue;
      checked++;
      const next = present ? 1 : 0;
      if (next !== current.present) {
        // 569：缺失只标状态，作品记录（local_file 行）与 owned/下载标记保留，不自动重下。
        repo.setFilePresent(f.id, present);
        updates.push({ relPath: f.rel_path, present });
      }
    }
    return { checked, updates };
  }

  return { verifyPresence };
}
