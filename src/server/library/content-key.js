import crypto from 'node:crypto';
import fs from 'node:fs';
import { setImmediate as yieldTurn } from 'node:timers/promises';

// 内容摘要的算法唯一处（GM-207/GM-024：同一份字节的内容身份）：整包与流式共用。
export function createContentHash() {
  return crypto.createHash('md5');
}

export function contentKeyOfBytes(bytes) {
  return createContentHash().update(bytes).digest('hex');
}

export async function scanContentKey(bytes) {
  const hash = createContentHash();
  const chunk = 1024 * 1024;
  for (let offset = 0; offset < bytes.length; offset += chunk) {
    if (offset) await yieldTurn();
    hash.update(bytes.subarray(offset, offset + chunk));
  }
  return hash.digest('hex');
}

export function contentKeyOfFile(absPath) {
  return contentKeyOfBytes(fs.readFileSync(absPath));
}
