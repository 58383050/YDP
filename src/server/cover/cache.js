// B06 M3 普通封面长期缓存（seq 741/743/745）：
// 磁盘布局＝dataDir/cover/<workId>_<safePageKey>.bin + .meta.json（私有实现，不对外暴露路径）。
// 原子写 .part- ＋ 写盘失败立即 safeUnlink，绝不残留半成品；仅提供按画师清理（无全站清空入口）；
// 与高清临时预览缓存（preview/cache.js）完全独立。
import fs from 'node:fs';
import path from 'node:path';

const KEY_SAFE_RE = /[^A-Za-z0-9._-]/g;

function safeKey(key) {
  return String(key).replace(KEY_SAFE_RE, '_');
}

// 变体是缓存身份的一部分：缩略图与样本图来自不同远端资源，不得互相顶替命中。
function coverId(workId, pageKey, variant = 'sample') {
  const pk = pageKey == null || pageKey === '' ? 'single' : `p_${safeKey(pageKey)}`;
  return `${workId}_${pk}${variant === 'thumb' ? '_thumb' : ''}`;
}

function safeUnlink(file) {
  if (!file) return;
  try {
    fs.rmSync(file, { force: true });
  } catch {
    /* 清理临时文件失败不掩盖原始写入错误 */
  }
}

function tempSuffix() {
  return `${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function createCoverCache({ dataDir }) {
  const dir = path.join(dataDir, 'cover');
  fs.mkdirSync(dir, { recursive: true });

  // 工厂闭包内索引（支持重启后直接按 artistId 清理，不驻模块级全局变量）。
  const entries = new Map();

  function pathsOf(id) {
    return {
      binPath: path.join(dir, `${id}.bin`),
      metaPath: path.join(dir, `${id}.meta.json`),
    };
  }

  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith('.meta.json')) continue;
    const id = name.slice(0, -'.meta.json'.length);
    try {
      const meta = JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'));
      if (meta && Number.isInteger(meta.workId) && Number.isInteger(meta.artistId)) {
        entries.set(id, {
          workId: meta.workId,
          pageKey: meta.pageKey ?? null,
          artistId: meta.artistId,
          contentType: meta.contentType || 'image/webp',
        });
      }
    } catch {
      /* 不可解析元信息忽略，视同未缓存 */
    }
  }

  function write({ workId, pageKey = null, artistId, contentType, bytes, variant = 'sample' }) {
    if (!(bytes instanceof Uint8Array) || bytes.byteLength === 0) {
      throw new Error('cover_bytes_required');
    }
    const id = coverId(workId, pageKey, variant);
    const { binPath, metaPath } = pathsOf(id);
    const suffix = tempSuffix();
    const tmpBin = `${binPath}.part-${suffix}`;
    const tmpMeta = `${metaPath}.part-${suffix}`;
    const normPageKey = pageKey == null || pageKey === '' ? null : String(pageKey);
    const meta = {
      workId,
      pageKey: normPageKey,
      artistId,
      variant,
      contentType: contentType || 'image/webp',
    };
    let binRenamed = false;
    try {
      fs.writeFileSync(tmpBin, bytes);
      fs.writeFileSync(tmpMeta, JSON.stringify(meta), 'utf8');
      fs.renameSync(tmpBin, binPath);
      binRenamed = true;
      fs.renameSync(tmpMeta, metaPath);
      entries.set(id, {
        workId,
        pageKey: normPageKey,
        artistId,
        contentType: meta.contentType,
      });
    } catch (err) {
      safeUnlink(tmpBin);
      safeUnlink(tmpMeta);
      if (binRenamed) safeUnlink(binPath);
      throw err;
    }
  }

  // 内容身份：同一档位名被重新写入（修复）后必须变。用文件 stat 而非摘要——read 在瀑布流热路径上，
  // 不能为标识多算一遍哈希；重写即产生新的 size 或 mtime。
  async function read(workId, pageKey = null, variant = 'sample') {
    const id = coverId(workId, pageKey, variant);
    const entry = entries.get(id);
    if (!entry) return null;
    const { binPath, metaPath } = pathsOf(id);
    try {
      const [metadata, bytes, stat] = await Promise.all([
        fs.promises.readFile(metaPath, 'utf8'), fs.promises.readFile(binPath), fs.promises.stat(binPath),
      ]);
      const meta = JSON.parse(metadata);
      if (entry !== entries.get(id) || !meta || !bytes.byteLength) return null;
      return { bytes, contentType: meta.contentType || 'image/webp', revision: stat.size + '-' + stat.mtimeMs };
    } catch {
      if (entry === entries.get(id)) entries.delete(id);
      return null;
    }
  }

  function has(workId, pageKey = null, variant = 'sample') {
    const id = coverId(workId, pageKey, variant);
    if (!entries.has(id)) return false;
    const { binPath } = pathsOf(id);
    if (!fs.existsSync(binPath)) {
      entries.delete(id);
      return false;
    }
    return true;
  }

  // 743：只清理指定画师的普通封面缓存，绝不提供全站清空入口。
  function purgeArtist(artistId) {
    for (const [id, entry] of [...entries.entries()]) {
      if (entry.artistId !== artistId) continue;
      const { binPath, metaPath } = pathsOf(id);
      safeUnlink(binPath);
      safeUnlink(metaPath);
      entries.delete(id);
    }
  }

  return { write, read, has, purgeArtist };
}
