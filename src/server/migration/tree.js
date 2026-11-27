// 迁移目录事实读取（seq 519/520）：问题＝「源目录里有什么、目标目录里对应的是否同一份字节」。
// 只读不写；同一份内容的判定唯一在此（大小相同且 SHA-256 相同），预检与复制共用。
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { conflict } from '../errors.js';

export async function sha256File(file) {
  const hash = crypto.createHash('sha256');
  for await (const chunk of fs.createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
}

// 目标侧项按其自身判定（不跟随链接）：目标里的目录联接/符号链接会把写入引到别处，按冲突处理。
async function statOf(file) {
  try {
    return await fs.promises.lstat(file);
  } catch (err) {
    if (err.code === 'ENOENT' || err.code === 'ENOTDIR') return null;
    throw err;
  }
}

// root 之内按相对路径取一项：逐级按自身判定，任一级缺失或是目录联接/符号链接，
// 该项就不算位于这个目录内（返回 null）。
export function entryWithin(root, rel) {
  let current = root;
  let found = null;
  for (const part of rel.split('/')) {
    current = path.join(current, part);
    found = fs.lstatSync(current, { throwIfNoEntry: false });
    if (!found || found.isSymbolicLink()) return null;
  }
  return found;
}

// 目录与文件的相对路径清单（'/' 分隔、原名逐字保留，含空目录）。
// 链接等非普通项无法逐字节复制，直接停住，不静默漏搬。
export async function walkTree(root) {
  const dirs = [];
  const files = [];
  const walk = async (rel) => {
    const entries = await fs.promises.readdir(path.join(root, rel), { withFileTypes: true });
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      const child = rel === '' ? entry.name : `${rel}/${entry.name}`;
      if (entry.isDirectory()) {
        dirs.push(child);
        await walk(child);
      } else if (entry.isFile()) {
        const { size } = await fs.promises.stat(path.join(root, child));
        files.push({ rel: child, size });
      } else {
        throw conflict('migration_unsupported_entry');
      }
    }
  };
  await walk('');
  return { dirs, files };
}

// 'absent' 目标不存在；'same' 同一份内容；'different' 同名但不是同一份内容（含被目录占位）。
export async function compareFile(source, target) {
  const found = await statOf(target);
  if (!found) return 'absent';
  if (!found.isFile() || found.size !== (await fs.promises.stat(source)).size) return 'different';
  return (await sha256File(source)) === (await sha256File(target)) ? 'same' : 'different';
}

export async function diffTree(source, target) {
  const tree = await walkTree(source);
  const diff = { total: tree.files.length, identical: [], absent: [], different: [], missingDirs: [] };
  for (const dir of tree.dirs) {
    const found = await statOf(path.join(target, dir));
    if (!found) diff.missingDirs.push(dir);
    else if (!found.isDirectory()) diff.different.push(dir);
  }
  for (const file of tree.files) {
    const state = await compareFile(path.join(source, file.rel), path.join(target, file.rel));
    if (state === 'same') diff.identical.push(file.rel);
    else if (state === 'absent') diff.absent.push(file);
    else diff.different.push(file.rel);
  }
  return diff;
}
