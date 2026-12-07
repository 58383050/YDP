// B05 M4 seq 691/695/702 ＋ B05-R2：高清取图的候选顺序与回退许可。
// 真实 httpGet 打本机服务器（只验字节通路与判定，不连生产）；适配器用桩返回 URL 形状。

import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import sharp from 'sharp';
import { listenFree } from '../_listen.js';
import { createHdFetcher } from '../../../src/server/preview/hd.js';

// 完整缓存只收可完整解码的静态图像（F-06）：夹具必须是真实可解码字节，不能只有签名。
const PNG = new Uint8Array(await sharp({
  create: { width: 8, height: 8, channels: 3, background: { r: 255, g: 255, b: 255 } },
}).png().toBuffer());
const JPEG = new Uint8Array(await sharp({
  create: { width: 8, height: 8, channels: 3, background: { r: 0, g: 0, b: 0 } },
}).jpeg().toBuffer());

// 单帧 GIF：头 6 ＋ 逻辑屏幕描述符 7（无全局色表）＋ 一个图像描述符 ＋ trailer。
function gif(frames) {
  const head = [0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 1, 0, 1, 0, 0x00, 0x00, 0x00];
  const blocks = [];
  for (let i = 0; i < frames; i += 1) {
    blocks.push(0x2c, 0, 0, 0, 0, 1, 0, 1, 0, 0x00); // 图像描述符（无色表）
    blocks.push(0x02, 0x02, 0x44, 0x01, 0x00); // LZW 最小码长＋1 字节数据＋块终止
  }
  return new Uint8Array([...head, ...blocks, 0x3b]);
}

const servers = [];
async function serve(routes) {
  const hits = [];
  const server = http.createServer((req, res) => {
    hits.push(req.url);
    const route = routes[req.url];
    if (!route) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(route.status ?? 200, { 'content-type': route.type ?? 'application/octet-stream' });
    res.end(Buffer.from(route.bytes ?? []));
  });
  const port = await listenFree(server);
  servers.push(server);
  return { origin: `http://127.0.0.1:${port}`, hits };
}

afterEach(async () => {
  await Promise.all(servers.splice(0).map((s) => new Promise((r) => s.close(r))));
});

function fetcherOf({ facts, posts = {}, pages = {}, session = null, readBytes, pick = () => 'Y', origin }) {
  return createHdFetcher({
    factsOf: () => facts,
    priority: { pick },
    clients: (source) =>
      source === 'P'
        ? { origin, fetchIllustPages: async (pid) => pages[pid] ?? { ok: false, outcome: 'http_403' } }
        : { fetchPosts: async ({ tags }) => posts[tags.slice(3)] ?? { ok: false, outcome: 'http_403' } },
    session: () => session,
    readBytes: readBytes ?? (() => PNG),
  });
}

test('702 本地已有原图优先：直接读盘，一次上游都不发', async () => {
  const srv = await serve({});
  const { fetchPreview } = fetcherOf({
    facts: { workId: 1, pageKey: null, relPath: 'a/b.png', versions: [{ source: 'Y', sourcePid: '1', status: 'ok' }] },
    origin: srv.origin,
  });
  const r = await fetchPreview({ workId: 1 });
  assert.equal(r.ok, true);
  assert.equal(r.origin, 'local');
  assert.equal(r.contentType, 'image/png');
  assert.equal(srv.hits.length, 0, '本地命中不得出网');
});

test('702 本地读盘失败：如实失败，不改用远端（不悄悄换源）', async () => {
  const srv = await serve({ '/ok.png': { bytes: PNG, type: 'image/png' } });
  const { fetchPreview } = fetcherOf({
    facts: { workId: 1, pageKey: null, relPath: 'gone.png', versions: [{ source: 'Y', sourcePid: '1', status: 'ok' }] },
    posts: { 1: { ok: true, works: [{ fileUrl: `${srv.origin}/ok.png` }] } },
    origin: srv.origin,
    readBytes: () => {
      throw new Error('ENOENT');
    },
  });
  const r = await fetchPreview({ workId: 1 });
  assert.deepEqual(r, { ok: false, reason: 'fetch_failed', outcome: 'read_failed' });
  assert.equal(srv.hits.length, 0);
});

test('691 远端取到高清：返回原始字节与内容类型，标明来源', async () => {
  const srv = await serve({ '/ok.png': { bytes: PNG, type: 'image/png' } });
  const { fetchPreview } = fetcherOf({
    facts: { workId: 2, pageKey: null, relPath: null, versions: [{ source: 'Y', sourcePid: '22', status: 'ok' }] },
    posts: { 22: { ok: true, works: [{ fileUrl: `${srv.origin}/ok.png` }] } },
    origin: srv.origin,
  });
  const r = await fetchPreview({ workId: 2 });
  assert.equal(r.ok, true);
  assert.equal(r.origin, 'remote');
  assert.equal(r.source, 'Y');
  assert.equal(r.contentType, 'image/png');
  assert.deepEqual(Array.from(r.body), Array.from(PNG));
});

test('695 远端动图：判 animatable_excluded，且不再尝试后续候选', async () => {
  const srv = await serve({ '/a.gif': { bytes: gif(3), type: 'image/gif' } });
  const { fetchPreview } = fetcherOf({
    facts: {
      workId: 3,
      pageKey: null,
      relPath: null,
      versions: [
        { source: 'Y', sourcePid: '33', status: 'ok' },
        { source: 'D', sourcePid: '33', status: 'ok' },
      ],
    },
    posts: { 33: { ok: true, works: [{ fileUrl: `${srv.origin}/a.gif` }] } },
    pick: () => 'Y',
    origin: srv.origin,
  });
  const r = await fetchPreview({ workId: 3 });
  assert.deepEqual(r, { ok: false, reason: 'animatable_excluded' });
  assert.equal(srv.hits.length, 1, '判定为动图即收口，不换候选重试');
});

test('695 本地动图同样排除（按内容，不看扩展名）', async () => {
  const srv = await serve({});
  const { fetchPreview } = fetcherOf({
    facts: { workId: 4, pageKey: null, relPath: 'x.png', versions: [] },
    origin: srv.origin,
    readBytes: () => gif(2),
  });
  const r = await fetchPreview({ workId: 4 });
  // 与远端共用同一完整性策略结果（F-06）：动画排除一律不可回退。
  assert.deepEqual(r, { ok: false, reason: 'animatable_excluded', retryable: false });
});

test('B05-R2 临时失败＋同页跨源：允许回退并成功', async () => {
  const srv = await serve({ '/d.png': { bytes: PNG, type: 'image/png' } });
  const { fetchPreview } = fetcherOf({
    facts: {
      workId: 5,
      pageKey: 'p0',
      relPath: null,
      versions: [
        { source: 'P', sourcePid: '55', page_key: 'p0', content_key: 'c5', status: 'failed_temporary' },
        { source: 'D', sourcePid: '55', page_key: 'p0', content_key: 'c5', status: 'ok' },
      ],
    },
    posts: { 55: { ok: true, works: [{ fileUrl: `${srv.origin}/d.png` }] } },
    pages: { 55: { ok: false, outcome: 'http_403' } },
    pick: () => 'P',
    session: { cookies: 'x=1' }, // P 有会话 → 真实失败（403）才进入回退判定
    origin: srv.origin,
  });
  const r = await fetchPreview({ workId: 5, pageKey: 'p0' });
  assert.equal(r.ok, true);
  assert.equal(r.source, 'D');
  assert.deepEqual(srv.hits, ['/d.png'], 'P 由适配器直接失败，未取图');
});

test('B05-R2 临时失败但候选不同页：不许可跨页充替身', async () => {
  const srv = await serve({ '/d.png': { bytes: PNG, type: 'image/png' } });
  const { fetchPreview } = fetcherOf({
    facts: {
      workId: 6,
      pageKey: 'p0',
      relPath: null,
      versions: [
        { source: 'P', sourcePid: '66', page_key: 'p0', content_key: 'c6', status: 'failed_temporary' },
        { source: 'D', sourcePid: '66', page_key: 'p1', content_key: 'other', status: 'ok' },
      ],
    },
    posts: { 66: { ok: true, works: [{ fileUrl: `${srv.origin}/d.png` }] } },
    pages: { 66: { ok: false, outcome: 'http_403' } },
    pick: () => 'P',
    session: { cookies: 'x=1' },
    origin: srv.origin,
  });
  const r = await fetchPreview({ workId: 6, pageKey: 'p0' });
  assert.deepEqual(r, { ok: false, reason: 'fetch_failed', outcome: 'http_403' });
  assert.equal(srv.hits.length, 0, '不同页候选不得取图');
});

test('永久失败 outcome（来源确认删除）阻断后续候选：一次失败即收口', async () => {
  const srv = await serve({ '/d.png': { bytes: PNG, type: 'image/png' } });
  const { fetchPreview } = fetcherOf({
    facts: {
      workId: 8,
      pageKey: 'p0',
      relPath: null,
      versions: [
        { source: 'P', sourcePid: '88', page_key: 'p0', content_key: 'c8', status: 'failed_temporary' },
        { source: 'D', sourcePid: '88', page_key: 'p0', content_key: 'c8', status: 'ok' },
      ],
    },
    posts: { 88: { ok: true, works: [{ fileUrl: `${srv.origin}/d.png` }] } },
    pages: { 88: { ok: false, outcome: 'source_confirmed_deleted' } },
    pick: () => 'P',
    session: { cookies: 'x=1' },
    origin: srv.origin,
  });
  const r = await fetchPreview({ workId: 8, pageKey: 'p0' });
  assert.deepEqual(r, { ok: false, reason: 'fetch_failed', outcome: 'source_confirmed_deleted' });
  assert.equal(srv.hits.length, 0, '非临时失败不得回退到同页他源');
});

test('已确认失效的来源行不进入候选：只在可用行里取图', async () => {
  const srv = await serve({ '/d.png': { bytes: PNG, type: 'image/png' } });
  const { fetchPreview } = fetcherOf({
    facts: {
      workId: 7,
      pageKey: null,
      relPath: null,
      versions: [
        { source: 'Y', sourcePid: '77', page_key: 'p0', content_key: 'c7', status: 'unavailable_confirmed' },
        { source: 'D', sourcePid: '77', page_key: 'p0', content_key: 'c7', status: 'ok' },
      ],
    },
    posts: { 77: { ok: true, works: [{ fileUrl: `${srv.origin}/d.png` }] } },
    pick: () => 'D',
    origin: srv.origin,
  });
  const ok = await fetchPreview({ workId: 7 });
  assert.equal(ok.ok, true);
  assert.equal(ok.source, 'D');
});

test('P 需授权会话：无会话时该候选不可用，不冒用他账号；仅 P 时判 no_source', async () => {
  const srv = await serve({});
  const { fetchPreview } = fetcherOf({
    facts: {
      workId: 9,
      pageKey: null,
      relPath: null,
      versions: [{ source: 'P', sourcePid: '99', page_key: 'p0', status: 'ok' }],
    },
    session: null,
    origin: srv.origin,
  });
  const r = await fetchPreview({ workId: 9 });
  assert.deepEqual(r, { ok: false, reason: 'no_source' });
  assert.equal(srv.hits.length, 0);
});

test('适配器解析为空＝候选不可用：不构造 URL，全空时判 no_source（不是失败）', async () => {
  const srv = await serve({});
  const { fetchPreview } = fetcherOf({
    facts: { workId: 10, pageKey: null, relPath: null, versions: [{ source: 'Y', sourcePid: '101', status: 'ok' }] },
    posts: { 101: { ok: true, works: [] } },
    origin: srv.origin,
  });
  const r = await fetchPreview({ workId: 10 });
  assert.deepEqual(r, { ok: false, reason: 'no_source' });
});

test('作品/页不存在 → not_found；有作品但无候选来源 → no_source', async () => {
  const srv = await serve({});
  const missing = fetcherOf({ facts: null, origin: srv.origin });
  assert.deepEqual(await missing.fetchPreview({ workId: 404 }), { ok: false, reason: 'not_found' });

  const empty = fetcherOf({ facts: { workId: 11, pageKey: null, relPath: null, versions: [] }, origin: srv.origin });
  assert.deepEqual(await empty.fetchPreview({ workId: 11 }), { ok: false, reason: 'no_source' });
});

test('展示来源优先：即使行序在前的是别的来源，首取仍是 displaySourceOf 选中的来源', async () => {
  const srv = await serve({
    '/y.png': { bytes: JPEG, type: 'image/jpeg' },
    '/d.png': { bytes: PNG, type: 'image/png' },
  });
  const { fetchPreview } = fetcherOf({
    facts: {
      workId: 12,
      pageKey: null,
      relPath: null,
      versions: [
        { source: 'Y', sourcePid: '121', status: 'ok' },
        { source: 'D', sourcePid: '122', status: 'ok' },
      ],
    },
    posts: {
      121: { ok: true, works: [{ fileUrl: `${srv.origin}/y.png` }] },
      122: { ok: true, works: [{ fileUrl: `${srv.origin}/d.png` }] },
    },
    pick: () => 'D',
    origin: srv.origin,
  });
  const r = await fetchPreview({ workId: 12 });
  assert.equal(r.source, 'D');
  assert.deepEqual(Array.from(r.body), Array.from(PNG));
  assert.deepEqual(srv.hits, ['/d.png'], '先取展示来源，一次命中即收口');
});

test('同一来源多行去重：不因同源多版本行重复取图', async () => {
  const srv = await serve({ '/ok.png': { bytes: PNG, type: 'image/png' } });
  const { fetchPreview } = fetcherOf({
    facts: {
      workId: 13,
      pageKey: null,
      relPath: null,
      versions: [
        { source: 'Y', sourcePid: '131', status: 'ok' },
        { source: 'Y', sourcePid: '131', status: 'ok' },
      ],
    },
    posts: { 131: { ok: true, works: [{ fileUrl: `${srv.origin}/ok.png` }] } },
    pick: () => 'Y',
    origin: srv.origin,
  });
  const r = await fetchPreview({ workId: 13 });
  assert.equal(r.ok, true);
  assert.equal(srv.hits.length, 1);
});
test('691 目标页缺失不偷换 p0：p1 缺页＝候选不可用，不请求也不返回 p0', async () => {
  const srv = await serve({ '/p0.png': { bytes: PNG, type: 'image/png' } });
  const multi = fetcherOf({
    facts: {
      workId: 14,
      pageKey: 'p1',
      relPath: null,
      versions: [{ source: 'P', sourcePid: '141', page_key: 'p1', content_key: 'c14', status: 'ok' }],
    },
    pages: { 141: { ok: true, pages: [{ originUrl: `${srv.origin}/p0.png` }] } }, // 单作品重查只回 p0
    pick: () => 'P',
    session: { cookies: 'x=1' },
    origin: srv.origin,
  });
  const missing = await multi.fetchPreview({ workId: 14, pageKey: 'p1' });
  assert.deepEqual(missing, { ok: false, reason: 'no_source' });
  assert.deepEqual(srv.hits, [], '不得请求 p0 的 URL，更不得把 p0 成功体当 p1 返回');

  // 缺省单页（pageKey 为空）仍取索引 0：禁止的是跨页顶替，不是禁止取 p0
  const single = fetcherOf({
    facts: {
      workId: 15,
      pageKey: null,
      relPath: null,
      versions: [{ source: 'P', sourcePid: '142', page_key: 'p0', content_key: 'c15', status: 'ok' }],
    },
    pages: { 142: { ok: true, pages: [{ originUrl: `${srv.origin}/p0.png` }] } },
    pick: () => 'P',
    session: { cookies: 'x=1' },
    origin: srv.origin,
  });
  const ok = await single.fetchPreview({ workId: 15 });
  assert.equal(ok.ok, true);
  assert.equal(ok.source, 'P');
  assert.deepEqual(srv.hits, ['/p0.png']);
});
