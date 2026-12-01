// 图库画师目录内的改名规划（565/566/593）：问题＝「一组目录里哪个文件改成什么名」。
// 只读目录并产出计划，不移动、不写库；改名与合并（renamer.js）共用。
import path from 'node:path';
import { listSubdirs } from './directory.js';
import {
  parseImageName, replaceArtistName, dedupeName, isRotationSidecar, rotationSidecarOf,
} from './naming.js';

// 一层子目录的分组枚举：'' 表示画师目录顶层。D019:36 子目录只作容器，不单独成组记录。
export function groupsOf(fsOps, dir) {
  return ['', ...listSubdirs(fsOps, dir)];
}

export function groupDir(dir, group) {
  return group === '' ? dir : path.join(dir, group);
}

// 目录改名计划：目录自建与目标侧各组创建全部返回操作描述（from/to/kind），
// 与文件移动共用同一份操作日志；只有实际执行的操作才会被回滚。
// 目录内改名计划：图片按 566 替换/追加画师名，其他文件保持原名（566(4)）；
// .rot 旋转记录随主文件同步改名（566(3)）；同名冲突按 565/593 [选择](10) 去重。
// 只处理文件：一层子目录由调用方按组逐文件规划（D019:42）。
export function filePlan(fsOps, dir, { standardName, oldNames, taken }) {
  const entries = fsOps.readdirSync(dir, { withFileTypes: true });
  const present = new Set(entries.map((e) => e.name));
  const plan = [];
  for (const e of entries) {
    if (!e.isFile()) continue;
    if (isRotationSidecar(e.name)) continue;
    const parsed = parseImageName(e.name);
    let to = parsed ? replaceArtistName(e.name, { oldNames, standardName }) : null;
    if (to === null) to = e.name;
    // 565/593 [选择](10)：同名冲突以原始编号＋页码＋格式构造唯一名（新名去重），
    // 保留画师名替换结果，不覆盖既有文件。
    to = dedupeName(to, taken);
    taken.add(to);
    plan.push({ from: e.name, to });
    if (present.has(rotationSidecarOf(e.name))) {
      const sidecarTo = dedupeName(rotationSidecarOf(to), taken);
      taken.add(sidecarTo);
      plan.push({ from: rotationSidecarOf(e.name), to: sidecarTo });
    }
  }
  return plan;
}

// 单目录改名专用：源目录各组各自规划；新目标目录为空，占用名从空集起，按组独立。
export function planSource(fsOps, srcDir, { standardName, oldNames }) {
  const out = [];
  for (const group of groupsOf(fsOps, srcDir)) {
    const fromDir = groupDir(srcDir, group);
    const taken = new Set();
    for (const p of filePlan(fsOps, fromDir, { standardName, oldNames, taken })) {
      out.push({ group, ...p });
    }
  }
  return out;
}
