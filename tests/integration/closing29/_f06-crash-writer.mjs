// F-06 子进程夹具：同键替换在「新字节改名后、元数据改名前」退出（79），
// 由父测试用新进程读回，验证持久层配对事实能区分本次提交与旧提交。
import fs from 'node:fs';
import { createFilePreviewStore } from '../../../src/server/preview/cache-store.js';

const [dir, key] = process.argv.slice(2);
const store = createFilePreviewStore({ dir });
const red = Buffer.from([255, 0, 0]);
const blue = Buffer.from([0, 0, 255, 255, 255]);

store.write(key, {
  result: { ok: true, body: red, contentType: 'image/png' },
  expiresAt: 1000,
  version: 'v1',
});

const realRename = fs.renameSync;
fs.renameSync = (from, to) => {
  if (String(to).endsWith('.json')) process.exit(79);
  return realRename(from, to);
};

store.write(key, {
  result: { ok: true, body: blue, contentType: 'image/png' },
  expiresAt: 2000,
  version: 'v1',
});

process.exit(0);
