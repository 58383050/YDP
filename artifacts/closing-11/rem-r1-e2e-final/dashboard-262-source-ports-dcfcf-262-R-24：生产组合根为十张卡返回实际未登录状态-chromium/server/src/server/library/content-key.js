import crypto from 'node:crypto';
import fs from 'node:fs';

// 内容摘要的算法唯一处（GM-207/GM-024：同一份字节的内容身份）：整包与流式共用。
export function createContentHash() {
  return crypto.createHash('md5');
}

export function contentKeyOfBytes(bytes) {
  return createContentHash().update(bytes).digest('hex');
}

export function contentKeyOfFile(absPath) {
  return contentKeyOfBytes(fs.readFileSync(absPath));
}
