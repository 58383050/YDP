// 包根联动（seq 518—520、549）：问题＝「画师改名、合并或拆分时，包根里同名画师目录与匹配的
// .mpkg/.bin 如何跟着走」。只规划路径移动并管理它用到的目录；文件移动与失败回退由改名链统一执行，
// 字节不读不写。目标已占用一律拒绝，不覆盖、不另起名。
import path from 'node:path';
import { conflict } from '../errors.js';
import { isDirectory } from './path-config.js';
import { replaceArtistName } from './naming.js';

const PACKAGE_FILE = /\.(?:mpkg|bin)$/i;

function assertPackageRoot(fsOps, packageRoot) {
  if (packageRoot !== '' && !isDirectory(fsOps, packageRoot)) throw conflict('package_root_unavailable');
}

// 拆分只跟随选中的图片，目标名已包含画师改名和副本消歧结果。
export function planSplitPackage(fsOps, packageRoot, sourceRel, targetRel) {
  if (!packageRoot) return [];
  assertPackageRoot(fsOps, packageRoot);
  const packageOf = image => path.join(packageRoot, path.dirname(image), path.parse(image).name + '.mpkg');
  const from = packageOf(sourceRel);
  const source = fsOps.lstatSync(from, { throwIfNoEntry:false });
  if (!source) return [];
  const realRoot = fsOps.realpathSync(packageRoot);
  if (!source.isFile() || fsOps.realpathSync(from) !== path.join(realRoot, path.relative(packageRoot, from))) {
    throw conflict('source_changed');
  }
  const to = packageOf(targetRel);
  const steps = [];
  let dir = packageRoot;
  for (const part of path.posix.dirname(targetRel).split('/')) {
    dir = path.join(dir, part);
    const entry = fsOps.lstatSync(dir, { throwIfNoEntry:false });
    if (!entry) steps.push({ kind:'mkdir', to:dir });
    else if (!entry.isDirectory()) throw conflict('package_target_exists');
  }
  if (fsOps.lstatSync(to, { throwIfNoEntry:false })) throw conflict('package_target_exists');
  return [...steps, { kind:'move', from, to }];
}

// 父目录先于子目录，供调用方按同一顺序建目录；非目录项一律按文件移动。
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
export function planPackageLink(fsOps, { packageRoot, sourceFolders, targetName, standardName, oldNames, exclusive, tagFactsForSource = () => null, renamePackageFiles = new Map() }) {
  const moves = [];
  const targetDirs = [];
  const sourceDirs = [];
  // 已配置却不可访问时拒绝整次改名：只改图库会丢掉联动。
  assertPackageRoot(fsOps, packageRoot);
  const taken = new Set();
  for (const folder of packageRoot === '' ? [] : sourceFolders) {
    const from = path.join(packageRoot, folder);
    if (!isDirectory(fsOps, from)) continue;
    const to = path.join(packageRoot, targetName);
    if (exclusive && fsOps.existsSync(to)) throw conflict('package_target_exists');
    const { dirs, files } = walk(fsOps, from);
    targetDirs.push(...dirs.map((dir) => path.join(to, dir)));
    sourceDirs.push(...dirs.map((dir) => path.join(from, dir)));
    for (const file of files) {
      const name = path.basename(file);
      // R-08：改名范围只到画师目录顶层；深层内容搬入新根但内部名不变。
      const topLevel = file === name;
      const normalizedFile = file.replace(/\\/g, '/');
      const mappedName = renamePackageFiles.get(normalizedFile);
      const next = (PACKAGE_FILE.test(name) && mappedName)
        || ((topLevel && PACKAGE_FILE.test(name))
          && replaceArtistName(name, { oldNames, standardName, tagFactsForSource })) || name;
      const target = path.join(to, path.dirname(file), next);
      if (taken.has(target) || fsOps.existsSync(target)) throw conflict('package_target_exists');
      taken.add(target);
      moves.push({ from: path.join(from, file), to: target });
    }
  }

  return {
    moves,
    targetDirs,
    sourceDirs,
  };
}
