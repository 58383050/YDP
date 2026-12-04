// B09 整改 r2b（seq 524 G-CAND-545 第 3 段「本地路径/文件标识、缩略图」）：
// 批次内单张图片的字节读面。唯一职责＝按「批次根目录 + 库内相对路径」定位并读出一个文件；
// 不列目录、不写盘、不缓存第二份、不另建根。路径构造也只有这一处，推进与缩略图共用。
import fs from 'node:fs';

const CONTENT_TYPES = Object.freeze({
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
});

export function absoluteImagePath(rootPath, relPath) {
  return `${rootPath}/${relPath}`;
}

function fail(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function contentTypeOf(relPath) {
  const dot = relPath.lastIndexOf('.');
  return dot < 0 ? null : CONTENT_TYPES[relPath.slice(dot).toLowerCase()] ?? null;
}

// 文件不在原路径＝404（与「没有这张图」区分：行仍在，读面照常列出）；
// 非图像扩展名＝415（行若来自非枚举路径，不得当成图片字节外送）。
export function createImageReader({ fsOps = fs } = {}) {
  return {
    read({ rootPath, relPath }) {
      const contentType = contentTypeOf(relPath);
      if (contentType === null) throw fail(415, 'image_not_supported');
      try {
        return { body: fsOps.readFileSync(absoluteImagePath(rootPath, relPath)), contentType };
      } catch (error) {
        if (error.code === 'ENOENT' || error.code === 'EISDIR' || error.code === 'ENOTDIR') {
          throw fail(404, 'image_file_missing');
        }
        throw error;
      }
    },
  };
}
