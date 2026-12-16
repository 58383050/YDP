import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { downloadIntegrationFixture, tick } from './_fixture.js';
import { createCardResolver } from '../../../src/server/download/card-resolver.js';

test('708/907 详情选档强制下载只覆盖服务端当前页原图，忽略客户端路径', async t => {
  const relPath = '画师甲/2/907_p0.jpg';
  const resolver = createCardResolver({
    cardOf: () => ({ artistId: 1, relPath, sources: [{ source: 'P', sourcePid: '907' }] }),
    priority: { pick: () => 'P' },
    session: () => ({ cookies: 'fixture' }),
    artistNameOf: () => '画师甲',
    clients: () => ({ fetchIllustPages: async () => ({
      ok: true, pages: [{ originUrl: 'https://i.pximg.net/img-original/907_p0.jpg' }],
    }) }),
  });
  const f = downloadIntegrationFixture(t, { resolveCard: resolver });
  const file = path.join(f.libraryRoot, relPath);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, 'old');
  const other = '画师甲/2/907_p1.jpg';
  fs.writeFileSync(path.join(f.libraryRoot, other), 'untouched');
  f.library.repo.upsertFile({ artistId: 1, relPath, present: 1, owned: 1 });
  const req = { workId: 907, pageKey: 'p0', tier: 5, force: true, relPath: other };
  const { task } = await f.service.requestCard(req);
  assert.equal(task.target_rel_path, relPath);
  assert.equal(task.tier, 5);
  assert.equal((await f.service.requestCard(req)).reason, 'task_exists');
  assert.equal(fs.readFileSync(file, 'utf8'), 'old');
  f.service.start();
  await tick();
  assert.equal(f.repo.getTask(task.id).status, 'completed');
  assert.deepEqual(fs.readFileSync(file), Buffer.from([1, 2, 3]));
  assert.equal(fs.readFileSync(path.join(f.libraryRoot, other), 'utf8'), 'untouched');
  assert.deepEqual(fs.readdirSync(path.dirname(file)).sort(), ['907_p0.jpg', '907_p1.jpg']);
  assert.equal(f.library.repo.listFiles(1).length, 1);
});
