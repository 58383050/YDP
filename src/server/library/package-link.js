// 包根联动（seq 518—520，G539/G540/G541）：问题＝「画师改名或合并时，包根里同名画师目录与匹配的
// .mpkg/.bin 如何跟着走」。只规划路径移动并管理它用到的目录；文件移动与失败回退由改名链统一执行，
// 字节不读不写。目标已占用一律拒绝，不覆盖、不另起名。
import path from 'node:path';
import { conflict } from '../errors.js';
import { isDirectory } from './path-config.js';
import { replaceArtistName } from './naming.js';

const PACKAGE_FILE = /\.(?:mpkg|bin)$/i;

// 父目录先于子目录；非目录项一律按文件移动。
function walk(fsOps, base, rel = '') {
  const found = { dirs: [rel], files: [] };
  for (const entry of fsOps.readdirSync(path.join(base, rel), { withFileTypes: true })) {
    const child = path.join(rel, entry.name);
    if (!entry.isDirectory()) {
      found.files.push(child);
      continue;
    }
    const nested = walk(fsOps, base, child);
    found.dirs.push(...nested.dirs);
    found.files.push(...nested.files);
  }
  return found;
}

// exclusive＝改名：目标画师目录必须尚不存在（与图库改名同一安全口径）；合并允许并入既有目录。
export function planPackageLink(fsOps, { packageRoot, sourceFolders, targetName, standardName, oldNames, exclusive }) {
  const moves = [];
  const sourceDirs = [];
  const targetDirs = [];
  // 已配置却不可访问时拒绝整次改名：只改图库会丢掉联动。
  if (packageRoot !== '' && !isDirectory(fsOps, packageRoot)) throw conflict('package_root_unavailable');
  const taken = new Set();
  for (const folder of packageRoot === '' ? [] : sourceFolders) {
    const from = path.join(packageRoot, folder);
    if (!isDirectory(fsOps, from)) continue;
    const to = path.join(packageRoot, targetName);
    if (exclusive && fsOps.existsSync(to)) throw conflict('package_target_exists');
    const { dirs, files } = walk(fsOps, from);
    sourceDirs.push(...dirs.map((dir) => path.join(from, dir)));
    targetDirs.push(...dirs.map((dir) => path.join(to, dir)));
    for (const file of files) {
      const name = path.basename(file);
      const next = (PACKAGE_FILE.test(name) && replaceArtistName(name, { oldNames, standardName })) || name;
      const target = path.join(to, path.dirname(file), next);
      if (taken.has(target) || fsOps.existsSync(target)) throw conflict('package_target_exists');
      taken.add(target);
      moves.push({ from: path.join(from, file), to: target });
    }
  }

  const created = [];
  const dropIfEmpty = (dirs) => {
    for (const dir of [...dirs].reverse()) {
      if (fsOps.existsSync(dir) && fsOps.readdirSync(dir).length === 0) fsOps.rmdirSync(dir);
    }
  };
  return {
    moves,
    sourceDirs,
    prepare() {
      for (const dir of targetDirs) {
        if (fsOps.existsSync(dir)) continue;
        fsOps.mkdirSync(dir);
        created.push(dir);
      }
    },
    finish: () => dropIfEmpty(sourceDirs),
    discard: () => dropIfEmpty(created),
  };
}
