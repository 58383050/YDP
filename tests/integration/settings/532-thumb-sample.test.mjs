// 532（G-CAND-553）：isThumbSampleUrl 作为全局展示偏好生效——
// 默认缩略图取 preview 显示资源，开启后取 sample 显示资源；两路来自不同远端地址、各用独立缓存身份，
// 所有来源共用同一封面生成器与同一偏好读面。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, test } from 'node:test';
import sharp from 'sharp';
import { startMockHttp } from '../../helpers/server-contract.mjs';
import { createSharedApp, seedArtist, seedReleasedWork } from './_app-process.mjs';
import { createCoverScheduler, fetchCoverBlob } from '../../../src/web/waterfall/cover-api.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const getApp = createSharedApp(before, after, { prefix: 'r275-532-thumb-' });

test('532 样本图偏好默认关、可持久化为开，并经同一 ui-prefs 读面回读', async () => {
  const { request } = getApp();
  const get = async () => (await request('GET', '/api/ui-prefs/waterfall_thumb_sample')).body.value;
  const put = (value) => request('PUT', '/api/ui-prefs/waterfall_thumb_sample', { value });
  assert.equal(await get(), false);
  assert.equal((await put(true)).body.value, true);
  assert.equal(await get(), true);
  assert.equal((await put(false)).body.value, false);
  assert.equal((await put('true')).status, 400);
});

test('532 封面路由明确拒绝未知变体', async () => {
  const { request } = getApp();
  const bad = await request('GET', '/api/cover/5?pageKey=p1&variant=huge');
  assert.equal(bad.status, 400);
  assert.equal(bad.body?.error, 'invalid_variant');
  const missing = await request('GET', '/api/cover/999999?pageKey=p1&variant=thumb');
  assert.equal(missing.status, 404);
});

test('532 缩略图取 preview、样本图取 sample，两路资源各来源成立且缓存互不顶替', async (t) => {
  const png = (width, height, background) =>
    sharp({ create: { width, height, channels: 3, background } }).png().toBuffer();
  const assets = {
    '/verify/original.png': await png(1700, 770, { r: 255, g: 255, b: 255 }),
    '/z/preview.png': await png(400, 200, { r: 255, g: 0, b: 0 }),
    '/z/sample.png': await png(1000, 500, { r: 0, g: 0, b: 255 }),
    '/z/original.png': await png(1000, 500, { r: 0, g: 255, b: 0 }),
    '/w/preview.png': await png(400, 200, { r: 255, g: 0, b: 255 }),
    '/w/sample.png': await png(1000, 500, { r: 255, g: 255, b: 0 }),
    '/w/original.png': await png(1000, 500, { r: 0, g: 255, b: 255 }),
  };
  const hits = [];
  let origin = '';
  const mock = await startMockHttp(t, (req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    hits.push(url.pathname);
    if (url.searchParams.get('login') === 'invalid') {
      res.writeHead(403).end();
      return;
    }
    if (url.pathname === '/artist.json') {
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify([{ id: 5, name: 'a' }]));
      return;
    }
    if (url.pathname === '/tag.json') {
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify([{ id: 1, name: 'tag' }]));
      return;
    }
    if (url.pathname === '/post.json') {
      const tags = url.searchParams.get('tags') ?? '';
      let post;
      if (tags === 'id:1') {
        post = {
          id: 1, md5: 'z1', width: 1000, height: 500, tags: 'a',
          preview_url: `${origin}/z/preview.png`,
          sample_url: `${origin}/z/sample.png`,
          file_url: `${origin}/z/original.png`,
        };
      } else if (tags === 'id:2') {
        post = {
          id: 2, md5: 'w2', width: 1000, height: 500, tags: 'a',
          preview_url: `${origin}/w/preview.png`,
          sample_url: `${origin}/w/sample.png`,
          file_url: `${origin}/w/original.png`,
        };
      } else {
        post = { id: 9, md5: 'verify9', width: 1700, height: 770, file_url: `${origin}/verify/original.png` };
      }
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify([post]));
      return;
    }
    const body = assets[url.pathname];
    if (!body) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { 'Content-Type': 'image/png' }).end(body);
  });
  origin = mock.baseUrl;

  const { db, request } = getApp();
  for (const source of ['Z', 'W']) {
    const res = await request('POST', '/api/sources/instances', { source, origin });
    assert.equal(res.status, 200);
    assert.equal(res.body.passed, true, source);
  }
  const artistZ = seedArtist(db, { currentName: 'artistZ', sourceNames: { z: 'artistZ' } });
  const artistW = seedArtist(db, { currentName: 'artistW', sourceNames: { w: 'artistW' } });
  const workZ = seedReleasedWork(db, { artistId: artistZ, sources: [{ source: 'Z', sourcePid: '1' }] });
  const workW = seedReleasedWork(db, { artistId: artistW, sources: [{ source: 'W', sourcePid: '2' }] });
  hits.length = 0;

  const getCover = (workId, variant) =>
    request('GET', variant == null ? `/api/cover/${workId}` : `/api/cover/${workId}?variant=${variant}`);
  const meanOf = async (bytes) => {
    const stats = await sharp(bytes).stats();
    return stats.channels.slice(0, 3).map((channel) => Math.round(channel.mean));
  };

  const zThumb = await getCover(workZ, 'thumb');
  const zSample = await getCover(workZ);
  assert.equal(zThumb.status, 200);
  assert.equal(zSample.status, 200);
  const zThumbMeta = await sharp(zThumb.buffer).metadata();
  const zSampleMeta = await sharp(zSample.buffer).metadata();
  assert.deepEqual([zThumbMeta.width, zThumbMeta.height], [320, 160], '缩略图取 preview 资源后缩到 320');
  assert.deepEqual([zSampleMeta.width, zSampleMeta.height], [800, 400], '样本图取 sample 资源后缩到常规封面尺寸');
  const zThumbMean = await meanOf(zThumb.buffer);
  const zSampleMean = await meanOf(zSample.buffer);
  assert.ok(zThumbMean[0] > 200 && zThumbMean[1] < 60 && zThumbMean[2] < 60, `Z thumb 应为 preview 红色，实际 ${zThumbMean}`);
  assert.ok(zSampleMean[2] > 200 && zSampleMean[0] < 60 && zSampleMean[1] < 60, `Z sample 应为 sample 蓝色，实际 ${zSampleMean}`);
  assert.notEqual(Buffer.compare(zThumb.buffer, zSample.buffer), 0, '两个变体字节必须不同');

  const wThumb = await getCover(workW, 'thumb');
  const wSample = await getCover(workW);
  assert.equal(wThumb.status, 200);
  assert.equal(wSample.status, 200);
  const wThumbMean = await meanOf(wThumb.buffer);
  const wSampleMean = await meanOf(wSample.buffer);
  assert.ok(wThumbMean[0] > 200 && wThumbMean[2] > 200 && wThumbMean[1] < 60, `W thumb 应为 preview 品红，实际 ${wThumbMean}`);
  assert.ok(wSampleMean[0] > 200 && wSampleMean[1] > 200 && wSampleMean[2] < 60, `W sample 应为 sample 黄色，实际 ${wSampleMean}`);

  // 再次读取必须命中各自独立缓存，不重取远端。
  assert.equal((await request('GET', `/api/cover/${workZ}?variant=thumb&localOnly=1`)).status, 200);
  assert.equal((await request('GET', `/api/cover/${workZ}?localOnly=1`)).status, 200);
  assert.equal((await request('GET', `/api/cover/${workW}?variant=thumb&localOnly=1`)).status, 200);
  assert.equal((await request('GET', `/api/cover/${workW}?localOnly=1`)).status, 200);
  const count = (url) => hits.filter((hit) => hit === url).length;
  assert.equal(count('/z/preview.png'), 1, 'Z thumb 只读一次 preview');
  assert.equal(count('/z/sample.png'), 1, 'Z sample 只读一次 sample');
  assert.equal(count('/w/preview.png'), 1, 'W thumb 只读一次 preview');
  assert.equal(count('/w/sample.png'), 1, 'W sample 只读一次 sample');
  assert.equal(count('/z/original.png'), 2, '原图仅作每变体一次动画门，绝不当显示资源');
  assert.equal(count('/w/original.png'), 2, '原图仅作每变体一次动画门，绝不当显示资源');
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
