// seq 100/101/1086–1088（CLOSING-29 F-06）：本地与远端共用同一完整性结果策略；
// 未完成提交的临时字节不得跨启动留盘或绕过容量上限；容量只认条目集合，不另存总量。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHdFetcher } from '../../../src/server/preview/hd.js';
import { createFilePreviewStore } from '../../../src/server/preview/cache-store.js';

const ZIP_HEAD = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x00, 0x00]);

test('1098 本地动画原图按同一排除策略返回，不降级换源', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-local-anim-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.writeFileSync(path.join(dir, '1.zip'), ZIP_HEAD);
  let fetched = 0;
  const hd = createHdFetcher({
    factsOf: () => ({
      workId: 1,
      pageKey: 'p0',
      relPath: '1.zip',
      versions: [{ source: 'P', sourcePid: '1', status: 'ok' }],
    }),
    priority: { pick: () => 'P' },
    clients: () => ({
      fetchPosts: async () => {
        fetched += 1;
        return { ok: true, works: [{ fileUrl: 'https://example.test/1.png' }] };
      },
    }),
    session: () => ({ cookies: 'session-cookie', accountUid: 'u1' }),
    readBytes: () => fs.readFileSync(path.join(dir, '1.zip')),
  });
  const result = await hd.fetchPreview({ workId: 1, pageKey: 'p0', scope: 'P:u1' });
  assert.equal(result.reason, 'animatable_excluded');
  assert.equal(fetched, 0, '动画排除不得降级成通用失败再换源');
});

test('1098 本地与远端共用单一完整性结果策略', () => {
  const source = fs.readFileSync(
    path.join(process.cwd(), 'src/server/preview/hd.js'),
    'utf8',
  );
  assert.equal((source.match(/decodeProbe\(/g) ?? []).length, 1, '解码判定只允许一处');
});

test('1098 未提交的临时字节与孤立文件跨启动清理并计入容量', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-store-parts-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.writeFileSync(path.join(dir, 'a.bin'), Buffer.alloc(128));
  fs.writeFileSync(path.join(dir, 'a.bin.part'), Buffer.alloc(128));
  fs.writeFileSync(path.join(dir, 'b.json.part'), '{}');
  fs.writeFileSync(path.join(dir, 'c.bin'), Buffer.alloc(64));

  const store = createFilePreviewStore({ dir });
  store.enforce({ maxEntries: 10, maxBytes: 32, now: () => 0 });
  assert.deepEqual(fs.readdirSync(dir), [], '临时与孤立字节不得留盘');
});

test('1098 预览缓存不维护自指的 totalBytes 状态', () => {
  const source = fs.readFileSync(
    path.join(process.cwd(), 'src/server/preview/cache.js'),
    'utf8',
  );
  assert.equal(source.includes('totalBytes'), false);
});

test('1098 同键替换在元数据提交前中断，读回仍配旧提交的字节', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-store-pair-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const store = createFilePreviewStore({ dir });
  const key = 'pair-key';
  const red = Buffer.from([255, 0, 0]);
  const blue = Buffer.from([0, 0, 255]);
  store.write(key, {
    result: { ok: true, body: red, contentType: 'image/png' },
    expiresAt: 2000,
    version: 'v1',
  });

  // 第二次提交：字节已改名落盘、元数据尚未提交即中断（退出/崩溃）。
  const realRename = fs.renameSync;
  let injected = false;
  fs.renameSync = (from, to) => {
    if (!injected && String(to).endsWith('.json')) {
      injected = true;
      throw Object.assign(new Error('crash_before_meta_commit'), { code: 'EIO' });
    }
    return realRename(from, to);
  };
  try {
    assert.throws(
      () => store.write(key, {
        result: { ok: true, body: blue, contentType: 'image/png' },
        expiresAt: 3000,
        version: 'v1',
      }),
      /crash_before_meta_commit/,
    );
  } finally {
    fs.renameSync = realRename;
  }
  assert.equal(injected, true);

  const next = createFilePreviewStore({ dir });
  const hit = next.read(key);
  assert.notEqual(hit, null, '已完成提交仍可读');
  assert.deepEqual([...hit.result.body], [...red], '旧元数据只能确认旧提交的字节');
  assert.equal(hit.expiresAt, 2000, '元数据仍是旧提交');

  next.enforce({ maxEntries: 10, maxBytes: 1024, now: () => 1500 });
  assert.equal(fs.readdirSync(dir).length, 2, '未提交的新字节在启动盘点时清除');
});

test('1098 同键替换在 .bin 改名后、.json 改名前退出 79，新进程读回旧提交', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-store-exit-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const key = 'pair-key';

  const child = spawnSync(
    process.execPath,
    [path.join(import.meta.dirname, '_f06-crash-writer.mjs'), dir, key],
    { encoding: 'utf8' },
  );
  assert.equal(child.status, 79, `写入进程必须在元数据改名处退出：${child.stderr}`);

  const leftovers = fs.readdirSync(dir).sort();
  assert.equal(leftovers.filter((name) => name.endsWith('.bin')).length, 2, '旧字节与新字节各一份');
  assert.equal(leftovers.filter((name) => name.endsWith('.json')).length, 1, '旧元数据仍指向旧字节');
  assert.equal(leftovers.filter((name) => name.endsWith('.json.part')).length, 1, '新元数据未提交');

  // 新进程（父进程）读回：元数据提交点未到，只能确认旧提交的字节与期限。
  const store = createFilePreviewStore({ dir });
  const hit = store.read(key);
  assert.notEqual(hit, null, '已完成提交仍可读');
  assert.deepEqual([...hit.result.body], [255, 0, 0], '不得用新字节冒充旧提交');
  assert.equal(hit.expiresAt, 1000, '有效期仍按旧提交的校验成功时刻');

  store.enforce({ maxEntries: 10, maxBytes: 1024, now: () => 500 });
  const after = fs.readdirSync(dir);
  assert.equal(after.length, 2, '只保留已提交的元数据与字节');
  assert.equal(after.filter((name) => name.endsWith('.bin')).length, 1, '无人引用的新字节在启动盘点时清除');
  assert.deepEqual([...store.read(key).result.body], [255, 0, 0], '盘点后旧提交仍可读');
});
