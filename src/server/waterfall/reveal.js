// B05 M1 资源管理器定位（方案 §3.1/§5.1；seq 696 服务端动作本体，24 跟随其确认保留段）。
// 路径由 local_file.rel_path＋library_config.library_root 单一构造点产出（§7 696）；
// spawn 一律数组参数、无 shell 拼接（命令注入防护，§3.1）；本文件不判许可、不读凭据。
// B05 M4：绝对路径构造抽为 absolutePathOf（preview/hd.js 读本地字节共用同一构造点，
// 不在预览域另写 path.resolve——§4.3 复用条目）。

import { spawn as nodeSpawn } from 'node:child_process';
import path from 'node:path';

export function createReveal({ libraryRoot, spawn = nodeSpawn } = {}) {
  // relPath 来自 WF/REPO#previewFacts／revealTarget（库内记录，非用户原文拼接）；libraryRoot 由
  // 组合根注入（pathConfig.root() 唯一事实源）。resolve 在构造点一次完成，后续只消费结果。
  function absolutePathOf(relPath, root = libraryRoot()) {
    return path.resolve(root, relPath);
  }

  return {
    absolutePathOf,
    folderPaths(rows) {
      const root = libraryRoot();
      return new Map(rows.map(row => [row.artist_id, absolutePathOf(row.rel_path, root)]));
    },
    revealByRelPath(relPath) {
      const absolutePath = absolutePathOf(relPath);
      // Windows 资源管理器定位：explorer /select,"<path>"（/select 与路径分列数组参数，
      // 逗号由 explorer 协议要求——不经 shell，路径不被二次解释）。
      spawn('explorer', ['/select,', absolutePath], { detached: true, stdio: 'ignore' });
      return { ok: true, path: absolutePath };
    },
  };
}
