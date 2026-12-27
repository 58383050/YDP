// 708 + 第三阶段裁决：直接下载（不带数字档）落在画师目录根；详情页强制重下原位覆盖原图，
// 覆盖路径只认服务端解析到的本页文件，不接收请求体自带的 relPath，不产生第二份。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { downloadIntegrationFixture, tick } from './_fixture.js';
import { createCardResolver } from '../../../src/server/download/card-resolver.js';
import { createLocalPlacement } from '../../../src/server/download/local-placement.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';

async function until(done) {
  for (let i = 0; i < 500 && !done(); i += 1) await tick();
}

test('708 直接强制重下原位覆盖画师根目录原图，忽略请求体 relPath，不建第二份', async (t) => {
  const relPath = '画师甲/yande.re 907 画师甲 tag.jpg';
  const newBytes = Buffer.from('new-root-bytes');
  let resolver = null;
  const f = downloadIntegrationFixture(t, {
    resolveCard: (card) => resolver(card),
    transfer: async () => ({ bytes: newBytes }),
  });
  fs.mkdirSync(path.join(f.libraryRoot, '画师甲'), { recursive: true });
  fs.writeFileSync(path.join(f.libraryRoot, relPath), 'old-root-bytes');
  f.db.prepare('INSERT INTO work (id, created_at) VALUES (907, 1)').run();
  const versions = createVersions(f.db);
  const versionId = versions.insertVersion({
    workId: 907,
    source: 'Y',
    sourcePid: '907',
    resolution: '1800x800',
    pageKey: null,
    pageBasis: null,
    now: 2,
  });
  f.library.repo.upsertFolder({ artistId: 1, relPath: '画师甲' });
  f.library.repo.upsertFile({ artistId: 1, relPath, present: 1, owned: 1, versionId });

  resolver = createCardResolver({
    cardOf: () => ({ artistId: 1, relPath, sources: [{ source: 'Y', sourcePid: '907' }] }),
    priority: { pick: () => 'Y' },
    session: () => ({}),
    artistNameOf: () => '画师甲',
    clients: () => ({
      fetchPosts: async () => ({
        ok: true,
        works: [{
          fileUrl: 'https://files.yande.re/image/907.jpg',
          fileSize: 100,
          width: 1800,
          height: 800,
          tags: ['画师甲', 'tag'],
        }],
      }),
    }),
    placeLocal: createLocalPlacement({ library: f.library, versions, repo: f.repo, publish: () => {} }),
  });

  const req = { workId: 907, pageKey: null, force: true, relPath: '画师甲/2/907_p1.jpg' };
  const result = await f.service.requestCard(req);
  assert.equal(result.created, true, '强制重下建任务');
  assert.equal(result.task.target_rel_path, relPath, '覆盖服务端解析到的根目录原图');
  assert.equal(result.task.target_rel_path.includes('/2/'), false, '不采信请求体 relPath');

  f.service.start();
  await until(() => f.repo.getTask(result.task.id).status === 'completed');
  assert.deepEqual(fs.readFileSync(path.join(f.libraryRoot, relPath)), newBytes, '根目录原图被新字节覆盖');
  assert.equal(fs.existsSync(path.join(f.libraryRoot, '画师甲/2')), false, '不创建请求体指向的目录');
  assert.deepEqual(fs.readdirSync(path.join(f.libraryRoot, '画师甲')), [path.basename(relPath)], '只保留一份');
  const files = f.library.repo.listFiles(1);
  assert.equal(files.length, 1);
  assert.equal(files[0].rel_path, relPath);
  assert.equal(files[0].present, 1);
});

test('708 直接下载（非强制）目标为画师目录根，无数字档子目录', async (t) => {
  let resolver = null;
  const f = downloadIntegrationFixture(t, {
    resolveCard: (card) => resolver(card),
    transfer: async () => ({ bytes: Buffer.from('direct') }),
  });
  f.db.prepare('INSERT INTO work (id, created_at) VALUES (907, 1)').run();
  const versions = createVersions(f.db);
  versions.insertVersion({
    workId: 907,
    source: 'Y',
    sourcePid: '907',
    resolution: '1800x800',
    pageKey: null,
    pageBasis: null,
    now: 2,
  });
  f.library.repo.upsertFolder({ artistId: 1, relPath: '画师甲' });
  resolver = createCardResolver({
    cardOf: () => ({ artistId: 1, relPath: null, sources: [{ source: 'Y', sourcePid: '907' }] }),
    priority: { pick: () => 'Y' },
    session: () => ({}),
    artistNameOf: () => '画师甲',
    clients: () => ({
      fetchPosts: async () => ({
        ok: true,
        works: [{
          fileUrl: 'https://files.yande.re/image/907.jpg',
          fileSize: 100,
          width: 1800,
          height: 800,
          tags: ['画师甲', 'tag'],
        }],
      }),
    }),
    placeLocal: createLocalPlacement({ library: f.library, versions, repo: f.repo, publish: () => {} }),
  });

  const result = await f.service.requestCard({ workId: 907, pageKey: null });
  assert.equal(result.created, true);
  assert.equal(result.task.target_rel_path, '画师甲/yande.re 907 tag 画师甲.jpg');
  assert.equal(result.task.tier, null);
});
