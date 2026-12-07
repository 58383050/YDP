// 已完成详情缓存的落盘载体（seq 106/107/109/110）：进程退出只清内存与未校验在途字节，
// 已校验完成条目留在磁盘，下一次进程按需读回。键＝详情身份+版本，元数据与字节分文件。
// 配对事实：字节文件名带内容摘要，元数据写明所配对的字节文件名——提交点＝元数据改名。
// 元数据提交前中断时，旧元数据仍只指向旧字节，新字节是无人引用的孤儿（启动盘点清除）。
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { overflowKeys } from './cache-capacity.js';

function metaFileOf(dir, key) {
  const hash = createHash('sha256').update(key).digest('hex');
  return path.join(dir, `${hash}.json`);
}

function binNameOf(key, body) {
  const hash = createHash('sha256').update(key).digest('hex');
  const digest = createHash('sha256').update(body).digest('hex').slice(0, 16);
  return `${hash}.${digest}.bin`;
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    return null;
  }
}

export function createFilePreviewStore({ dir }) {
  function fileNames() {
    try {
      return fs.readdirSync(dir);
    } catch (err) {
      if (err.code === 'ENOENT') return [];
      throw err;
    }
  }

  function read(key) {
    const meta = readJson(metaFileOf(dir, key));
    if (!meta || typeof meta.bin !== 'string') return null;
    const bin = path.join(dir, path.basename(meta.bin));
    let body;
    try {
      body = fs.readFileSync(bin);
    } catch (err) {
      if (err.code === 'ENOENT') return null;
      throw err;
    }
    // 命中即刷新磁盘 LRU 次序；容量统计只认这一处 mtime。
    try {
      fs.utimesSync(bin, new Date(), new Date());
    } catch {
      /* 文件刚被并发清理：本次仍按已读字节返回，下一次按未命中处理 */
    }
    return {
      result: { ok: true, body, contentType: meta.contentType },
      bytes: body.length,
      expiresAt: meta.expiresAt,
      version: meta.version,
    };
  }

  function write(key, entry) {
    fs.mkdirSync(dir, { recursive: true });
    const previous = readJson(metaFileOf(dir, key));
    const binName = binNameOf(key, entry.result.body);
    const bin = path.join(dir, binName);
    const meta = metaFileOf(dir, key);
    const tmpBin = `${bin}.part`;
    const tmpMeta = `${meta}.part`;
    fs.writeFileSync(tmpBin, entry.result.body);
    fs.writeFileSync(tmpMeta, JSON.stringify({
      key,
      bin: binName,
      contentType: entry.result.contentType,
      expiresAt: entry.expiresAt,
      version: entry.version ?? null,
    }));
    fs.renameSync(tmpBin, bin);
    fs.renameSync(tmpMeta, meta);
    // 元数据已提交到新配对；旧配对的字节不再被引用。
    if (previous?.bin && previous.bin !== binName) {
      fs.rmSync(path.join(dir, path.basename(previous.bin)), { force: true });
    }
  }

  function remove(key) {
    const meta = readJson(metaFileOf(dir, key));
    if (meta && typeof meta.bin === 'string') {
      fs.rmSync(path.join(dir, path.basename(meta.bin)), { force: true });
    }
    fs.rmSync(metaFileOf(dir, key), { force: true });
  }

  // 全盘容量盘点：过期条目先清，再按 mtime 最旧优先逐出；上限与内存缓存同一来源。
  function enforce({ maxEntries = Infinity, maxBytes = Infinity, now = Date.now } = {}) {
    const at = typeof now === 'function' ? now() : now;
    const names = fileNames();
    const metas = new Set(names.filter((name) => name.endsWith('.json')));
    // 未完成提交的临时字节与没有元数据的孤立字节不构成完整缓存：启动盘点时清掉，
    // 不留在盘上绕过容量上限（F-06）。删除发生在容量统计之前。
    for (const name of names) {
      if (name.endsWith('.part')) {
        fs.rmSync(path.join(dir, name), { force: true });
      }
    }
    const rows = [];
    const referenced = new Set();
    for (const name of metas) {
      const metaPath = path.join(dir, name);
      const meta = readJson(metaPath);
      if (!meta || typeof meta.key !== 'string' || typeof meta.bin !== 'string') {
        fs.rmSync(metaPath, { force: true });
        continue;
      }
      const bin = path.join(dir, path.basename(meta.bin));
      let stat;
      try {
        stat = fs.statSync(bin);
      } catch {
        fs.rmSync(metaPath, { force: true });
        continue;
      }
      if (meta.expiresAt <= at) {
        remove(meta.key);
        continue;
      }
      referenced.add(path.basename(meta.bin));
      rows.push({ key: meta.key, bytes: stat.size, lastUsedAt: stat.mtimeMs });
    }
    for (const name of names) {
      if (name.endsWith('.bin') && !referenced.has(name)) {
        fs.rmSync(path.join(dir, name), { force: true });
      }
    }
    const evicted = overflowKeys(rows, { maxEntries, maxBytes });
    for (const key of evicted) remove(key);
    return { removed: evicted.length, kept: rows.length - evicted.length };
  }

  return { read, write, remove, enforce };
}
