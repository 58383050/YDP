// 用户杂图目录的只读枚举（B09 第二段）：入参是用户给的目录路径，只列图片文件并算内容指纹。
// 只读：readdir/stat/read 三类调用，不创建、不改名、不移动、不删除任何条目；
// 不跟随符号链接（避免越出用户给定目录或成环）。
// 指纹＝整文件 sha256，是「图片内容变了没有」的唯一事实；同一事实只存这一处。
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { badRequest } from '../errors.js';

const IMAGE_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']);

function isSearchImage(name) {
  return IMAGE_EXT.has(path.extname(name).toLowerCase());
}

function contentHashOf(absolutePath, fsOps = fs) {
  return crypto.createHash('sha256').update(fsOps.readFileSync(absolutePath)).digest('hex');
}

// 文件读不到（被移走/无权限）不是「内容为空」，也不是可复用的旧结论：返回 null 由调用方如实落未决。
export function contentHashOrNull(absolutePath, fsOps = fs) {
  try {
    return contentHashOf(absolutePath, fsOps);
  } catch {
    return null;
  }
}

function directoryOf(root, fsOps) {
  let stat;
  try {
    stat = fsOps.statSync(root);
  } catch {
    throw badRequest('search_root_not_found');
  }
  if (!stat.isDirectory()) throw badRequest('search_root_not_directory');
}

// 返回按相对路径排序的 [{ relPath, sha256 }]；排序保证「同一目录两次枚举同一顺序」，
// 断点续跑因此只需要逐图状态，不需要另存游标。
export function enumerateImages({ root, fsOps = fs }) {
  if (typeof root !== 'string' || root.trim() === '') throw badRequest('search_root_required');
  const base = path.resolve(root);
  directoryOf(base, fsOps);
  const out = [];
  const walk = (dir, relDir) => {
    const entries = fsOps.readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    for (const entry of entries) {
      const absolute = path.join(dir, entry.name);
      const relPath = relDir === '' ? entry.name : `${relDir}/${entry.name}`;
      if (entry.isSymbolicLink()) continue;
      if (entry.isDirectory()) {
        walk(absolute, relPath);
        continue;
      }
      if (!entry.isFile() || !isSearchImage(entry.name)) continue;
      out.push({ relPath, sha256: contentHashOf(absolute, fsOps) });
    }
  };
  walk(base, '');
  return { root: base, images: out };
}
