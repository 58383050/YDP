// 532（G-CAND-553）：isThumbSampleUrl 作为全局展示偏好生效——
// 默认缩略图取 preview 显示资源，开启后取 sample 显示资源；两路来自不同远端地址、各用独立缓存身份，
// 所有来源共用同一封面生成器与同一偏好读面。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { createCoverRoutes } from '../../../src/server/cover/routes.js';
import { createCoverCache } from '../../../src/server/cover/cache.js';
import { createCoverGenerator } from '../../../src/server/cover/generator.js';
import { createCoverScheduler, fetchCoverBlob } from '../../../src/web/waterfall/cover-api.js';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';
import { createUiPrefRoutes as createTaskRoutes } from '../../../src/server/crawl/ui-pref-routes.js';
import { listenFree } from '../_listen.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');

function endpoints(prefs) {
  const routes = createTaskRoutes({ view: {}, prefs }).filter(({ path: p }) => p === '/api/ui-prefs/:key');
  return {
    get: (key) => routes.find(({ method }) => method === 'GET').handler({ params: { key } }).value,
    put: (key, value) => routes.find(({ method }) => method === 'PUT').handler({
      params: { key }, body: { value },
    }).value,
  };
}

test('532 样本图偏好默认关、可持久化为开，并经同一 ui-prefs 读面回读', () => {
  const { prefs, dir } = createWaterfallEnv(test);
  const { get, put } = endpoints(prefs);
  assert.equal(get('waterfall_thumb_sample'), false);
  assert.equal(put('waterfall_thumb_sample', true), true);
  assert.equal(get('waterfall_thumb_sample'), true);
  assert.equal(put('waterfall_thumb_sample', false), false);
  assert.throws(() => put('waterfall_thumb_sample', 'true'), { status: 400 });
  assert.ok(dir);
});

test('532 封面路由把 thumb 变体传给唯一生成器；未知变体明确拒绝', async () => {
  const calls = [];
  const generator = {
    getCover: async (args) => {
      calls.push(args);
      return { ok: true, bytes: Buffer.from([1, 2, 3]), contentType: 'image/png' };
    },
    schedule: () => ({ scheduled: 0 }),
    purgeArtist: () => {},
  };
  const route = createCoverRoutes({ generator, viewItemsOf: () => [] })
    .find((r) => r.method === 'GET' && r.path === '/api/cover/:workId');
  const res = {
    status: null,
    headers: null,
    body: null,
    writeHead(status, headers) { this.status = status; this.headers = headers; },
    end(body) { this.body = body; },
  };
  await route.handler({ params: { workId: '5' }, query: new URLSearchParams('pageKey=p1&variant=thumb'), res });
  assert.deepEqual(calls, [{ workId: 5, pageKey: 'p1', variant: 'thumb' }]);
  assert.equal(res.status, 200);
  assert.equal(res.headers['Content-Type'], 'image/png');
  await assert.rejects(
    () => route.handler({ params: { workId: '5' }, query: new URLSearchParams('variant=huge'), res: {} }),
    (error) => error.status === 400 && error.payload?.error === 'invalid_variant',
  );
});

test('532 缩略图取 preview、样本图取 sample，两路资源各来源成立且缓存互不顶替', async (t) => {
  const png = (width, height, background) =>
    sharp({ create: { width, height, channels: 3, background } }).png().toBuffer();
  const assets = {
    '/y/preview': await png(400, 200, { r: 255, g: 0, b: 0 }),
    '/y/sample': await png(1000, 500, { r: 0, g: 0, b: 255 }),
    '/y/original': await png(1000, 500, { r: 0, g: 255, b: 0 }),
    '/d/preview': await png(400, 200, { r: 255, g: 0, b: 255 }),
    '/d/sample': await png(1000, 500, { r: 255, g: 255, b: 0 }),
    '/d/original': await png(1000, 500, { r: 0, g: 255, b: 255 }),
  };
  const hits = [];
  const srv = http.createServer((req, res) => {
    hits.push(req.url);
    const body = assets[req.url];
    if (!body) {
      res.writeHead(404);
      res.end();
      return;
    }
    res.writeHead(200, { 'Content-Type': 'image/png' });
    res.end(body);
  });
  const port = await listenFree(srv);
  t.after(() => new Promise((resolve) => srv.close(resolve)));
  const origin = `http://127.0.0.1:${port}`;

  const works = {
    Y: { 1: { previewUrl: `${origin}/y/preview`, sampleUrl: `${origin}/y/sample`, fileUrl: `${origin}/y/original` } },
    D: { 2: { previewUrl: `${origin}/d/preview`, sampleUrl: `${origin}/d/sample`, fileUrl: `${origin}/d/original` } },
  };
  const sourceOf = (workId) => (workId === 1 ? 'Y' : 'D');

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-532-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const cache = createCoverCache({ dataDir: dir });
  const generator = createCoverGenerator({
    cache,
    factsOf: (workId) => ({
      workId,
      artistId: workId === 1 ? 11 : 22,
      pageKey: null,
      relPath: null,
      versions: [{ source: sourceOf(workId), sourcePid: String(workId), status: 'ok' }],
    }),
    priority: { pick: (_kind, match) => ['P', 'Y', 'D'].find(match) },
    clients: (source) => ({
      fetchPosts: async ({ tags }) => {
        const id = Number(String(tags).replace('id:', ''));
        return { ok: true, works: [works[source][id]] };
      },
    }),
    session: () => null,
    readBytes: () => { throw new Error('ENOENT'); },
  });
  const getRoute = createCoverRoutes({ generator, viewItemsOf: () => [] })
    .find((r) => r.method === 'GET' && r.path === '/api/cover/:workId');

  async function get(workId, variant) {
    const res = {
      status: null,
      headers: null,
      body: null,
      writeHead(status, headers) { this.status = status; this.headers = headers; },
      end(body) { this.body = body; },
    };
    const query = variant == null ? new URLSearchParams() : new URLSearchParams(`variant=${variant}`);
    await getRoute.handler({ params: { workId: String(workId) }, query, res });
    return res;
  }

  const meanOf = async (bytes) => {
    const stats = await sharp(bytes).stats();
    return stats.channels.slice(0, 3).map((channel) => Math.round(channel.mean));
  };

  const yThumb = await get(1, 'thumb');
  const ySample = await get(1);
  assert.equal(yThumb.status, 200);
  assert.equal(ySample.status, 200);
  const yThumbMeta = await sharp(yThumb.body).metadata();
  const ySampleMeta = await sharp(ySample.body).metadata();
  assert.deepEqual([yThumbMeta.width, yThumbMeta.height], [320, 160], '缩略图取 preview 资源后缩到 320');
  assert.deepEqual([ySampleMeta.width, ySampleMeta.height], [800, 400], '样本图取 sample 资源后缩到常规封面尺寸');
  const yThumbMean = await meanOf(yThumb.body);
  const ySampleMean = await meanOf(ySample.body);
  assert.ok(yThumbMean[0] > 200 && yThumbMean[1] < 60 && yThumbMean[2] < 60, `thumb 应为 preview 红色，实际 ${yThumbMean}`);
  assert.ok(ySampleMean[2] > 200 && ySampleMean[0] < 60 && ySampleMean[1] < 60, `sample 应为 sample 蓝色，实际 ${ySampleMean}`);
  assert.notEqual(Buffer.compare(Buffer.from(yThumb.body), Buffer.from(ySample.body)), 0, '两个变体字节必须不同');

  const dThumb = await get(2, 'thumb');
  const dSample = await get(2);
  assert.equal(dThumb.status, 200);
  assert.equal(dSample.status, 200);
  const dThumbMean = await meanOf(dThumb.body);
  const dSampleMean = await meanOf(dSample.body);
  assert.ok(dThumbMean[0] > 200 && dThumbMean[2] > 200 && dThumbMean[1] < 60, `D thumb 应为 preview 品红，实际 ${dThumbMean}`);
  assert.ok(dSampleMean[0] > 200 && dSampleMean[1] > 200 && dSampleMean[2] < 60, `D sample 应为 sample 黄色，实际 ${dSampleMean}`);

  assert.equal(cache.has(1, null, 'thumb'), true);
  assert.equal(cache.has(1, null, 'sample'), true);
  assert.equal(cache.has(2, null, 'thumb'), true);
  assert.equal(cache.has(2, null, 'sample'), true);
  const count = (url) => hits.filter((hit) => hit === url).length;
  assert.equal(count('/y/preview'), 1, 'thumb 只读一次 preview');
  assert.equal(count('/y/sample'), 1, 'sample 只读一次 sample');
  assert.equal(count('/d/preview'), 1, 'D thumb 只读一次 preview');
  assert.equal(count('/d/sample'), 1, 'D sample 只读一次 sample');
  assert.equal(count('/y/original'), 2, '原图仅作每变体一次动画门，绝不当显示资源');
  assert.equal(count('/d/original'), 2, '原图仅作每变体一次动画门，绝不当显示资源');
});

test('532 卡片默认请求 thumb，开启样本图后请求常规封面；页面/布局/卡片同一偏好链', async (t) => {
  const urls = [];
  const realFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = realFetch; });
  globalThis.fetch = async (url) => {
    urls.push(url);
    return { ok: true, blob: async () => new Blob([new Uint8Array([1])]) };
  };
  await fetchCoverBlob({ workId: 5, pageKey: 'p1' }, { sample: false });
  await fetchCoverBlob({ workId: 5, pageKey: 'p1' }, { sample: true });
  assert.equal(urls[0], '/api/cover/5?pageKey=p1&variant=thumb');
  assert.equal(urls[1], '/api/cover/5?pageKey=p1');

  const sent = [];
  const scheduler = createCoverScheduler({ viewIdOf: () => null, send: (groups) => sent.push(groups) });
  scheduler.onViewport({ visible: [{ workId: 5 }], imminent: [], rest: [], variant: 'thumb' });
  scheduler.onViewport({ visible: [{ workId: 5 }], imminent: [], rest: [], variant: 'sample' });
  assert.equal(sent[0].variant, 'thumb');
  assert.equal(sent[1].variant, 'sample');

  const drawer = fs.readFileSync(path.join(ROOT, 'src/web/shell/SettingsDrawer.vue'), 'utf8');
  const page = fs.readFileSync(path.join(ROOT, 'src/web/waterfall/WaterfallPage.vue'), 'utf8');
  const masonry = fs.readFileSync(path.join(ROOT, 'src/web/waterfall/WaterfallMasonry.vue'), 'utf8');
  const card = fs.readFileSync(path.join(ROOT, 'src/web/waterfall/WaterfallCard.vue'), 'utf8');
  assert.match(drawer, /v-model="displayDraft\.thumbSample"/, '抽屉提供原版同义开关');
  assert.match(page, /v-bind="displayPrefs"/, '页面把同一读面下发给瀑布流');
  assert.match(page, /variant: this\.displayPrefs\?\.thumbSample === true \? 'sample' : 'thumb'/,
    '页面排程按同一偏好下发 variant');
  assert.match(masonry, /:thumb-sample="thumbSample"/);
  assert.match(card, /fetchCoverBlob\(this\.card, \{ sample: this\.thumbSample, signal: this\.coverRead\.signal \}\)/);
});
