// B06 M3 seq 740 (GM-120): 断网且封面未缓存时返回 cover_unavailable / 显示占位，不清空作品卡片。
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createSharedServer, REPO_ROOT } from '../../helpers/server-contract.mjs';
import { fetchCoverBlob } from '../../../src/web/waterfall/cover-api.js';

const getServer = createSharedServer(before, after, { prefix: 'r275-740-' });

test('740 断网且无缓存时 GET /api/cover/:workId 返回 404 cover_unavailable，且不写缓存', async () => {
  const srv = getServer();
  const db = srv.openDb();
  try {
    db.prepare("INSERT INTO artist (id, source_names, status) VALUES (1, '{}', 'confirmed')").run();
    db.prepare('INSERT INTO work (id, created_at) VALUES (10, 1000)').run();
    db.prepare("INSERT INTO work_source (work_id, source, source_pid, status) VALUES (10, 'Y', '100', 'available')").run();
    db.prepare("INSERT INTO work_version (work_id, source, source_pid, page_key, created_at) VALUES (10, 'Y', '100', NULL, 1000)").run();
  } finally {
    db.close();
  }

  const res = await srv.request('GET', '/api/cover/10?localOnly=1');
  assert.equal(res.status, 404);
  assert.equal(res.body?.error, 'cover_unavailable');

  const coverDir = path.join(srv.dataDir, 'cover');
  const cachedEntries = fs.existsSync(coverDir) ? fs.readdirSync(coverDir) : [];
  assert.deepEqual(cachedEntries, [], '未命中不得写入封面缓存');
});

test('740 前端 fetchCoverBlob 断网/404 返回 null 且 WaterfallCard 保持占位不清空卡片', async (t) => {
  const realFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = realFetch; });

  globalThis.fetch = async () => ({ ok: false, status: 404 });
  assert.equal(await fetchCoverBlob({ workId: 10, pageKey: null }), null);

  globalThis.fetch = async () => { throw new Error('network_down'); };
  assert.equal(await fetchCoverBlob({ workId: 10, pageKey: null }), null);

  const cardVue = fs.readFileSync(path.join(REPO_ROOT, 'src/web/waterfall/WaterfallCard.vue'), 'utf8');
  assert.match(cardVue, /<img[\s\S]*v-if="coverUrl"/);
  assert.match(cardVue, /<div[\s\S]*v-else[\s\S]*data-testid="card-cover"/);
  assert.match(cardVue, /fetchCoverBlob/);
});
