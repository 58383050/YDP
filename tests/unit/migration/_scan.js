// 缺席类断言共用：枚举 src 代码面（剥注释），按正则找命中。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(full);
    return /\.(js|vue)$/.test(entry.name) ? [full] : [];
  });
}

export function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

export function stripComments(text) {
  return text
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/[^\n]*/gm, '');
}

export function hits(relDir, pattern) {
  return walk(path.join(ROOT, relDir))
    .filter((file) => pattern.test(stripComments(fs.readFileSync(file, 'utf8'))))
    .map((file) => path.relative(ROOT, file));
}
