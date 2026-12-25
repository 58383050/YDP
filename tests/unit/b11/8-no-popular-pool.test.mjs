import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createSharedServer, REPO_ROOT } from '../../helpers/server-contract.mjs';

const getServer = createSharedServer(before, after, { prefix: 'r275-b11-seq8-' });

test('B11-seq8 无热门榜/作品池浏览入口且保留瀑布流外链', async () => {
  const srv = getServer();

  for (const routePath of [
    '/api/popular',
    '/api/pool',
    '/api/pools',
    '/api/ranking',
    '/api/rankings',
    '/api/hot',
    '/api/date-popular',
    '/api/waterfall/popular',
    '/api/waterfall/pool',
    '/api/waterfall/ranking',
  ]) {
    const res = await srv.request('GET', routePath);
    assert.equal(res.status, 404, `不得注册热门/作品池路由：${routePath}`);
  }

  const priorities = await srv.request('GET', '/api/settings/source-priorities');
  assert.equal(priorities.status, 200);
  assert.deepEqual(priorities.body.image.slice(0, 3), ['Y', 'P', 'D'], '不得把热门/池加入主来源图片序');
  assert.deepEqual(priorities.body.name.slice(0, 3), ['Y', 'D', 'P'], '不得把热门/池加入主来源名称序');
  for (const key of [...priorities.body.image, ...priorities.body.name]) {
    assert.equal(/popular|pool|ranking|hot|date-popular/i.test(key), false, `优先级不得含热门/作品池：${key}`);
  }

  const sources = await srv.request('GET', '/api/sources');
  assert.equal(sources.status, 200);
  for (const item of sources.body.sources ?? []) {
    assert.equal(/popular|pool|ranking|hot|date-popular/i.test(item.source), false, `适配器列表不得含热门/作品池：${item.source}`);
  }

  const topbar = fs.readFileSync(path.join(REPO_ROOT, 'src', 'web', 'shell', 'topbar-model.js'), 'utf8');
  assert.deepEqual(
    [...topbar.matchAll(/\{\s*id:\s*'([^']+)'/g)].map((m) => m[1]),
    ['misc-search', 'artists', 'downloads', 's04', 'theme', 'fullscreen', 'settings', 'exit'],
    '右侧快捷区无热门或作品池入口',
  );
  const dashboard = fs.readFileSync(path.join(REPO_ROOT, 'src', 'web', 'dashboard', 'labels.js'), 'utf8');
  assert.deepEqual(
    [...dashboard.matchAll(/\{\s*key:\s*'([^']+)',\s*label:/g)].map((m) => m[1]),
    ['ports', 'tasks', 'results', 'runtime'],
    'S04 四页签保持不变',
  );
  assert.equal(fs.existsSync(path.join(REPO_ROOT, 'src', 'web', 'waterfall', 'WaterfallCard.vue')), true, '保留瀑布流卡片');
  assert.equal(fs.existsSync(path.join(REPO_ROOT, 'src', 'web', 'waterfall', 'external-links.js')), true, '保留原站外链');
});

test('B11-seq8 保留已核实来源主页直达（不因取消热门/池而删除）', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const artistId = Number(db.prepare("INSERT INTO artist (source_names, status) VALUES ('{}', 'confirmed')").run().lastInsertRowid);
  db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, 'VerifiedHomeArtist', 'current', 'P')").run(artistId);
  const evidence = JSON.stringify([
    { kind: 'homepage_link', url: 'https://www.pixiv.net/users/12345' },
  ]);
  db.prepare(
    "INSERT INTO account (artist_id, platform, account_uid, display_name, status, binding_origin, binding_evidence) VALUES (?, 'P', '12345', 'VerifiedHomeArtist', 'active', 'manual', ?)",
  ).run(artistId, evidence);
  db.close();

  const panel = await srv.request('GET', '/api/artist-panel');
  assert.equal(panel.status, 200);
  const artist = panel.body.artists.find((row) => row.artistId === artistId);
  assert.ok(artist, '侧栏返回已建画师');
  assert.ok(Array.isArray(artist.accounts), '侧栏画师包含 accounts 列表');
  const pixiv = artist.accounts.find((s) => s.platform === 'P');
  assert.equal(pixiv?.homepageUrl, 'https://www.pixiv.net/users/12345', '已核实主页成为真实链接数据');
  const buttons = fs.readFileSync(path.join(REPO_ROOT, 'src', 'web', 'artist-panel', 'SourceButtons.vue'), 'utf8');
  assert.match(buttons, /:href="item\.homepageUrl/, '已核实主页成为真实链接');
});
