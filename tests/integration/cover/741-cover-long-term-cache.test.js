// B06 M3 seq 741 (GM-139): 普通封面长期缓存持久化、原子写无 .part- 残留、按画师清理、与高清预览缓存相互独立。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createCoverCache } from '../../../src/server/cover/cache.js';
import { createCoverGenerator } from '../../../src/server/cover/generator.js';
import { createPreviewCache } from '../../../src/server/preview/cache.js';

test('741 disk reads yield and a purge cannot resurrect an in-flight hit', async context => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-async-'));
  context.after(() => fs.rmSync(dataDir, { recursive: true, force: true }));
  const cache = createCoverCache({ dataDir });
  cache.write({ workId: 1, artistId: 10, bytes: Buffer.from('a1') });
  const pending = cache.read(1);
  cache.purgeArtist(10);
  assert.equal(await pending, null);
});

test('741 普通封面长期缓存跨重启保留，写盘失败无 .part- 残留，按画师清理且与高清预览缓存独立', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-741-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  const c1 = createCoverCache({ dataDir: dir });
  c1.write({ workId: 1, pageKey: null, artistId: 10, contentType: 'image/webp', bytes: Buffer.from('a1') });
  c1.write({ workId: 2, pageKey: 'p1', artistId: 10, contentType: 'image/jpeg', bytes: Buffer.from('a2') });
  c1.write({ workId: 3, pageKey: null, artistId: 20, contentType: 'image/png', bytes: Buffer.from('b1') });

  // 非法写输入触发失败时绝不残留 .part- 文件
  assert.throws(() => c1.write({ workId: 4, pageKey: null, artistId: 10, contentType: 'image/png', bytes: null }));
  const coverDir = path.join(dir, 'cover');
  assert.equal(fs.readdirSync(coverDir).some((n) => n.includes('.part-')), false, '不得残留 .part- 临时文件');

  // 新建实例（模拟重启）：条目仍完整可读
  const c2 = createCoverCache({ dataDir: dir });
  assert.equal((await c2.read(1, null)).bytes.toString(), 'a1');
  assert.equal((await c2.read(2, 'p1')).contentType, 'image/jpeg');
  assert.equal((await c2.read(3, null)).bytes.toString(), 'b1');

  // 高清临时缓存完全独立：先入 HD 缓存，再清理画师 10 普通封面，HD 缓存不受任何影响
  let hdCalls = 0;
  const hd = createPreviewCache({
    fetchPreview: async () => {
      hdCalls += 1;
      return { ok: true, body: new Uint8Array(10), contentType: 'image/png' };
    },
  });
  await hd.get({ workId: 1 });
  assert.equal(hdCalls, 1);

  assert.equal(c2.purgeArtist(10), undefined);
  assert.equal((await c2.read(1, null)), null);
  assert.equal((await c2.read(2, 'p1')), null);
  assert.equal((await c2.read(3, null)).bytes.toString(), 'b1', '其他画师长期封面不受影响');

  await hd.get({ workId: 1 });
  assert.equal(hdCalls, 1, '清理普通封面不得波及高清临时预览缓存');
});

test('741 F04 第二阶段 meta 替换失败时回滚已落盘 .bin 且后台排程无 unhandledRejection', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-741-f04-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  const cache = createCoverCache({ dataDir: dir });
  const coverDir = path.join(dir, 'cover');
  // 注入第二阶段 renameSync(tmpMeta, metaPath) 故障
  fs.mkdirSync(path.join(coverDir, '9_single.meta.json'));

  assert.throws(() => cache.write({ workId: 9, pageKey: null, artistId: 1, contentType: 'image/png', bytes: Buffer.from([1, 2, 3]) }));
  assert.equal(fs.existsSync(path.join(coverDir, '9_single.bin')), false, 'meta 写入失败必须回滚删除孤立 .bin');
  assert.equal(fs.readdirSync(coverDir).some((n) => n.includes('.part-')), false);

  let unhandled = null;
  const onUnhandled = (err) => { unhandled = err; };
  process.once('unhandledRejection', onUnhandled);
  t.after(() => process.removeListener('unhandledRejection', onUnhandled));

  const timers = [];
  const generator = createCoverGenerator({
    cache,
    factsOf: (workId) => ({ workId, artistId: 1, pageKey: null, relPath: null, versions: [{ source: 'Y', sourcePid: '9', status: 'ok' }] }),
    priority: { pick: () => 'Y' },
    clients: () => ({ fetchPosts: async () => ({ ok: true, works: [{ fileUrl: 'http://127.0.0.1/9.png' }] }) }),
    session: () => null,
    readBytes: () => { throw new Error('ENOENT'); },
    fetchRemote: async () => ({ ok: true, status: 200, errorKind: null, headers: { contentType: 'image/png' }, body: Buffer.from('x') }),
    scheduleTimer: (fn) => { timers.push(fn); return fn; },
  });
  generator.schedule({ rest: [{ workId: 9 }] });
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(unhandled, null, '后台写盘失败不得逃逸为 unhandledRejection');
  assert.equal(fs.existsSync(path.join(coverDir, '9_single.bin')), false);
});
