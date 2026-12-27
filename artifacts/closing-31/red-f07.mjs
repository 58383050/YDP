// F-07 红/绿对照：同一份缓存下，旧实现（cache.has）与整改后（cache.read）对可读变体的判断。
// 只读缓存，不改 src；用于记录整改前后的实际行为差异。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createCoverCache } from '../../src/server/cover/cache.js';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'red-f07-'));
const cache = createCoverCache({ dataDir: dir });
cache.write({ workId: 1, artistId: 7, variant: 'thumb', bytes: Buffer.from([4]) });
cache.write({ workId: 1, artistId: 7, variant: 'sample', bytes: Buffer.from([7]) });
fs.rmSync(path.join(dir, 'cover', '1_single_thumb.meta.json'));

const oldPick = ['thumb', 'sample'].find((variant) => cache.has(1, null, variant)) ?? null;
const newPick = ['thumb', 'sample'].filter((variant) => cache.read(1, null, variant) !== null);
console.log(JSON.stringify({ oldPick, newPick, thumbRead: cache.read(1, null, 'thumb') }));
fs.rmSync(dir, { recursive: true, force: true });
