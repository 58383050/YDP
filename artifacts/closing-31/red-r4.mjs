// F-07 红/绿对照（r4）：同一份缓存、同一档位名，字节被修复后
// 旧判定（整改前 coverThumbnailVariantsOf 原文：按 cache.read 是否非空筛出档位名）完全不变，
// 新判定（每档带缓存内容身份 revision）必须变化。只读缓存、不改 src。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createCoverCache } from '../../src/server/cover/cache.js';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'red-r4-'));
const cache = createCoverCache({ dataDir: dir });
const VARIANTS = ['thumb', 'sample'];
const write = (bytes) =>
  cache.write({ workId: 1, artistId: 7, variant: 'thumb', contentType: 'image/webp', bytes: Buffer.from(bytes) });

// 整改前实现（原文照抄）：只返回档位名。
const oldOf = () => VARIANTS.filter((variant) => cache.read(1, null, variant) !== null);
// 整改后实现：每档带 revision。
const newOf = () =>
  VARIANTS.flatMap((variant) => {
    const hit = cache.read(1, null, variant);
    return hit ? [{ variant, revision: hit.revision }] : [];
  });

write([4, 5, 6]);
const before = { old: oldOf(), new: newOf() };

// 同档修复：等长新字节 + 真实写入产生的更晚 mtime（utimes 只为消除同毫秒抖动）。
write([7, 8, 9]);
const binPath = path.join(dir, 'cover', '1_single_thumb.bin');
const later = new Date(Date.now() + 2000);
fs.utimesSync(binPath, later, later);
const after = { old: oldOf(), new: newOf() };

console.log(JSON.stringify({ before, after }, null, 2));
assert.deepEqual(after.old, before.old, '旧判定在字节修复后完全不变（红）');
assert.deepEqual(after.new.map((c) => c.variant), before.new.map((c) => c.variant), '档位名不变');
assert.notEqual(after.new[0].revision, before.new[0].revision, '新判定必须变化（绿）');
console.log('RED_CONFIRMED old projection cannot see repair; GREEN new projection can');

fs.rmSync(dir, { recursive: true, force: true });
