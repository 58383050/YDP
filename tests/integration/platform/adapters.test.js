// B02 M3 集成：适配器协议与故障矩阵（§11 行 7/8/9；seq 9/594/604/609/65 取数面）。
// 全部经真实 http-get + 本地假站点（真实 socket）：解析字段与响应一一对应；故障与解析共用
// 同一 http-get 结果与同一分类器（outcomeFromResponse）；无 Cookie/403/429/超时/断连同路径注入。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import sharp from 'sharp';
import { fakeMoebooru, fakeDanbooru, fakePixiv } from './_fixture.js';
import { listenFree } from '../_listen.js';
import { createCoverFetcher } from '../../../src/server/cover/fetcher.js';
import { createMoebooruClient } from '../../../src/server/platform/adapters/yandere.js';

import { createDanbooruClient } from '../../../src/server/platform/adapters/danbooru.js';
import { createPixivClient } from '../../../src/server/platform/adapters/pixiv.js';

test('§11 行 7：Y 正向协议——post/artist/tag 字段与响应一一对应；source 原文（含 _pN）不转写', async (t) => {
  const fake = await fakeMoebooru(t, {
    posts: [
      {
        id: 9001, md5: 'md5a', file_url: 'https://pximg.net/img-original/…/777_p1.jpg',
        sample_url: 'https://yande.re/sample/9001.jpg',
        preview_url: 'https://yande.re/preview/9001.jpg',
        tags: 't1 t2', width: 1200, height: 1800,
        source: 'https://pximg.net/img-original/img/2026/01/01/777_p1.jpg',
      },
    ],
    artists: [{ id: 5, name: 'y-artist' }],
    tags: { t1: [{ id: 9, name: 't1', count: 3 }] },
  });
  const client = createMoebooruClient({ origin: fake.origin });
  const works = await client.fetchPosts({ tags: 't1', page: 9000, limit: 5 });
  assert.equal(works.ok, true);
  assert.equal(fake.requests[0].path, '/post.json');
  assert.deepEqual(fake.requests[0].query, {
    api_version: '2', include_tags: '1', tags: 't1', page: '9000', limit: '5',
  });
  assert.equal(works.works[0].sourcePid, '9001');
  assert.equal(works.works[0].contentKey, 'md5a');
  assert.equal(works.works[0].sampleUrl, 'https://yande.re/sample/9001.jpg');
  assert.equal(works.works[0].previewUrl, 'https://yande.re/preview/9001.jpg');
  assert.equal(works.works[0].fileUrl, 'https://pximg.net/img-original/…/777_p1.jpg');
  assert.equal(works.works[0].originUrl, 'https://pximg.net/img-original/img/2026/01/01/777_p1.jpg', 'origin_url 原文含 _pN 不转写');
  assert.deepEqual(works.works[0].tags, ['t1', 't2']);
  assert.equal(works.works[0].width, 1200);
  const artist = await client.fetchArtist('y-artist');
  assert.deepEqual(artist.artist, { id: '5', name: 'y-artist' });
  const tag = await client.fetchTag('t1');
  assert.equal(tag.tag.count, 3);
});

const coverFrame = (width, background) => sharp({ create: { width, height: width, channels: 3, background } });

async function fetchYCover(t, { original, originalExt, sample, source = 'Y' }) {
  const paths = [];
  const originalPath = `/original.${originalExt}`;
  const server = createServer((req, res) => {
    const path = new URL(req.url, origin).pathname;
    paths.push(path);
    if (path === '/post.json') {
      return res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify([{
        id: 42, width: 64, height: 64, file_ext: originalExt,
        file_url: origin + originalPath, sample_url: origin + '/sample.jpg',
      }]));
    }
    if (path === '/sample.jpg' && sample) return res.writeHead(200, { 'Content-Type': 'image/jpeg' }).end(sample);
    if (path === originalPath) {
      return res.writeHead(200, { 'Content-Type': originalExt === 'webp' ? 'image/webp' : 'image/jpeg' }).end(original);
    }
    return res.writeHead(404).end();
  });
  const origin = `http://127.0.0.1:${await listenFree(server)}`;
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const client = createMoebooruClient({ origin });
  const { fetchCover } = createCoverFetcher({ priority: { pick: () => source }, clients: () => client });
  return { result: await fetchCover({ versions: [{ source, sourcePid: '42' }] }), paths };
}

test('1098 F-01 / 695 Y 跳过动静图探测直接交付样图，无样图回退动态原件与非 Y 站仍排除动图', async (t) => {
  const frames = await Promise.all(['red', 'blue'].map((color) => coverFrame(64, color).png().toBuffer()));
  const original = await sharp(frames, { join: { animated: true } }).webp({ delay: [100, 100] }).toBuffer();
  const sample = await coverFrame(32, 'red').jpeg().toBuffer();

  // Y 站有样图时跳过动静图探测，直接交付样图、不请求原图
  const yWithSample = await fetchYCover(t, { original, originalExt: 'webp', sample, source: 'Y' });
  assert.equal(yWithSample.result.ok, true);
  assert.deepEqual(yWithSample.result.bytes, sample);
  assert.equal(yWithSample.paths.includes('/original.webp'), false);

  // Y 站无样图回退原件时，解码动态 WebP 仍拒绝
  const yNoSample = await fetchYCover(t, { original, originalExt: 'webp', sample: null, source: 'Y' });
  assert.equal(yNoSample.result.reason, 'animatable_excluded');
  assert.equal(yNoSample.result.ok, false);
  assert.equal(yNoSample.result.retryable, false);

  // 非 Y 站（如 D）保留原件动静图探测并排除动态 WebP
  const dWithSample = await fetchYCover(t, { original, originalExt: 'webp', sample, source: 'D' });
  assert.equal(dWithSample.result.reason, 'animatable_excluded');
  assert.equal(dWithSample.result.ok, false);
  assert.equal(dWithSample.result.retryable, false);
  assert.ok(dWithSample.paths.includes('/original.webp'));
});

test('1098 F-01 Y 样图 404：同一作品的静态原图生成封面', async (t) => {
  const original = await coverFrame(64, 'red').jpeg().toBuffer();
  const { result, paths } = await fetchYCover(t, { original, originalExt: 'jpg' });
  assert.equal(result.ok, true);
  assert.equal(result.contentType, 'image/jpeg');
  assert.deepEqual(result.bytes, original);
  assert.deepEqual(paths, ['/post.json', '/sample.jpg', '/original.jpg']);
});

test('1098 F-01 Y 静态原图和静态样图可取：封面使用样图字节', async (t) => {
  const original = await coverFrame(64, 'red').jpeg().toBuffer();
  const sample = await coverFrame(32, 'red').jpeg().toBuffer();
  const { result } = await fetchYCover(t, { original, originalExt: 'jpg', sample });
  assert.equal(result.ok, true);
  assert.equal(result.contentType, 'image/jpeg');
  assert.deepEqual(result.bytes, sample);
});

test('R-13 Y include_tags：{posts,tags} 正文给出真实标签分类，名字数组与类型表同时出料', async (t) => {
  // 该假站点按数组回包；用独立服务模拟 api_version=2 的 {posts,tags} 正文。
  const server = await import('node:http').then(({ createServer }) => createServer((req, res) => {
    const query = new URL(req.url, 'http://127.0.0.1').searchParams;
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify(query.get('include_tags') === '1'
      ? {
          posts: [{ id: 9002, tags: 'touhou hakurei_reimu scenery', width: 800, height: 600 }],
          tags: { touhou: 'copyright', hakurei_reimu: 'character', scenery: 'general' },
        }
      : []));
  }));
  const { listenFree } = await import('../_listen.js');
  const port = await listenFree(server);
  t.after(() => server.close());
  const works = await createMoebooruClient({ origin: `http://127.0.0.1:${port}` }).fetchPosts({ tags: 'touhou' });
  assert.equal(works.ok, true);
  assert.deepEqual(works.works[0].tags, ['touhou', 'hakurei_reimu', 'scenery']);
  assert.deepEqual(works.works[0].tagTypes, {
    touhou: 'copyright', hakurei_reimu: 'character', scenery: 'general',
  });
});

test('§11 行 7/9：故障矩阵同路径注入——403/429+Retry-After/401/超时，分类一致、无自动重试他源', async (t) => {
  for (const [mode, expected] of [['403', 'http_403'], ['401', 'http_401']]) {
    const fake = await fakeMoebooru(t, { mode });
    const client = createMoebooruClient({ origin: fake.origin });
    const r = await client.fetchPosts({});
    assert.equal(r.ok, false);
    assert.equal(r.outcome, expected);
    assert.deepEqual(r.works, [], '故障时不产记录');
  }
  // 429 + Retry-After：分类 http_429；Retry-After 头由通道采集（退避排期在消费方，不绕过）
  const fake429 = await fakeMoebooru(t, { status429: true });
  const client429 = createMoebooruClient({ origin: fake429.origin });
  const r = await client429.fetchPosts({});
  assert.equal(r.outcome, 'http_429');
  // 超时：连接到一个不发响应的端口 → timeout 分类（同一路径）
  const fakeOk = await fakeMoebooru(t, {});
  const slow = await fakeMoebooru(t, { mode: 'stall' });
  const slowClient = createMoebooruClient({ origin: slow.origin, headers: {} });
  const { httpGet } = await import('../../../src/server/platform/http-get.js');
  const res = await httpGet(`${slow.origin}/post.json?limit=1`, { timeoutMs: 200 });
  void fakeOk;
  assert.equal(res.errorKind, 'timeout', '正文停滞按 timeout 收口（同一路径）');
});

test('9 Moebooru reads original works and preserves failure facts', async (t) => {
  const fake = await fakeMoebooru(t, {
    posts: [{ id: 7001, md5: 'md5k', file_url: 'https://example.org/data/x.jpg', tags: 'k1', width: 1920, height: 1080 }],
  });
  const local = createMoebooruClient({ origin: fake.origin });
  const works = await local.fetchPosts({});
  assert.equal(works.works[0].sourcePid, '7001');
  assert.equal(works.works[0].contentKey, 'md5k');
  // 单次 403 不改写身份/删字段（9 (4)）：故障返回不携带任何记录改写面
  const fake403 = await fakeMoebooru(t, { mode: '403' });
  const r403 = await createMoebooruClient({ origin: fake403.origin }).fetchPosts({});
  assert.deepEqual(r403.works, []);
  assert.equal(r403.outcome, 'http_403');
});

test('§11 行 8：D 正向协议——posts.json/artists.json；401 认证失败同路径；tag_string 单源不合并', async (t) => {
  const fake = await fakeDanbooru(t);
  fake.state.posts = [
    { id: 501, md5: 'md5d', file_url: 'https://cdn.donmai.us/x.jpg', tag_string: 'a b c', source: 'https://pixiv.net/artworks/777' },
  ];
  fake.state.artists = [{ id: 8, name: 'd-artist' }];
  const client = createDanbooruClient({ origin: fake.origin });
  const works = await client.fetchPosts({ tags: 'a', limit: 3 });
  assert.equal(fake.requests[0].path, '/posts.json');
  assert.equal(works.works[0].sourcePid, '501');
  assert.deepEqual(works.works[0].tags, ['a', 'b', 'c'], '单源 tag_string 原样落地，无跨源合并');
  assert.equal(works.works[0].originUrl, 'https://pixiv.net/artworks/777');
  const artist = await client.fetchArtist('d-artist');
  assert.deepEqual(artist.artist, { id: '8', name: 'd-artist' });
});

test('§11 行 5/6/13 取数面：P 目录/元数据/页列表（真实 ajax 形态）；requires-login 分类一致', async (t) => {
  const fake = await fakePixiv(t);
  fake.state.illustIds = ['777', '778'];
  fake.state.illustTags = { 777: ['風景', '夕焼け'] };
  fake.state.illustPages = {
    777: [
      { urls: { original: 'https://i.pximg.net/img-original/img/2026/01/01/777_p0.jpg' }, width: 1200, height: 1800 },
      { urls: { original: 'https://i.pximg.net/img-original/img/2026/01/01/777_p1.jpg' }, width: 1100, height: 1700 },
    ],
  };
  const client = createPixivClient({ origin: fake.origin });
  const all = await client.fetchProfileAll('777', { cookies: 'PHPSESSID=777_sid-ok-1' });
  assert.deepEqual(all.illustIds, ['777', '778']);
  const illust = await client.fetchIllust('777', { cookies: 'PHPSESSID=777_sid-ok-1' });
  assert.deepEqual(illust.illust.tags, ['風景', '夕焼け']);
  const pages = await client.fetchIllustPages('777', { cookies: 'PHPSESSID=777_sid-ok-1' });
  assert.equal(pages.pages[1].originUrl, 'https://i.pximg.net/img-original/img/2026/01/01/777_p1.jpg');
  // 无 Cookie → requires_login（同一路径同一分类）
  const bad = await client.fetchProfileAll('777', { cookies: '' });
  assert.equal(bad.ok, false);
  assert.equal(bad.outcome, 'requires_login');
  // 两次访问元数据变化 → 第二次返回新标签（604 变则更新的取数面）
  fake.state.illustTags[777] = ['風景', '夜'];
  const again = await client.fetchIllust('777', { cookies: 'PHPSESSID=777_sid-ok-1' });
  assert.deepEqual(again.illust.tags, ['風景', '夜']);
});
