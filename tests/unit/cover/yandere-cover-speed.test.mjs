import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { createCoverFetcher } from '../../../src/server/cover/fetcher.js';
import { createMoebooruClient } from '../../../src/server/platform/adapters/yandere.js';
import { requestClock } from '../../../src/server/platform/request-lanes.js';

async function makePng() {
  return sharp({
    create: { width: 16, height: 16, channels: 3, background: { r: 20, g: 120, b: 220 } },
  }).png().toBuffer();
}

test('Y cover reuses cached catalog URLs and skips PNG original prefix probe', async () => {
  const png = await makePng();
  let apiCalls = 0;
  const client = createMoebooruClient({
    origin: 'https://yande.re',
    request: async () => {
      apiCalls += 1;
      return {
        ok: true,
        status: 200,
        headers: { contentType: 'application/json' },
        body: JSON.stringify({
          posts: [{
            id: 123456,
            md5: 'abcdef0123456789abcdef0123456789',
            file_url: 'https://files.yande.re/image/abcdef/yande.re%20123456.png',
            sample_url: 'https://files.yande.re/sample/abcdef/yande.re%20123456.jpg',
            preview_url: 'https://assets.yande.re/data/preview/ab/cd/abcdef.jpg',
            file_ext: 'png',
            tags: 'animated_gif tag_a',
            width: 1000,
            height: 1000,
          }],
          tags: { tag_a: 'general' },
        }),
      };
    },
  });

  const catalog = await client.fetchPosts({ tags: 'artist_a', limit: 20 });
  assert.equal(catalog.ok, true);
  assert.equal(apiCalls, 1);

  const siteCategories = [];
  const fetchedUrls = [];
  const fetcher = createCoverFetcher({
    priority: { pick: (sources) => sources[0] },
    clients: (source) => (source === 'Y' ? client : null),
    session: () => null,
    readBytes: async () => null,
    runSite: (source, fn, category) => {
      siteCategories.push(category);
      return fn({ kind: 'port', port: 9101, source });
    },
    fetchRemote: async (url, options) => {
      fetchedUrls.push({ url, range: options?.headers?.range ?? null });
      return { ok: true, status: 200, headers: { contentType: 'image/png' }, body: png };
    },
  });

  const res = await fetcher.fetchCover({
    workId: 1,
    pageKey: null,
    relPath: null,
    versions: [{ source: 'Y', sourcePid: '123456' }],
  }, 'background');

  assert.equal(res.ok, true);
  assert.equal(apiCalls, 1, 'must not call post.json?tags=id:123456 when cached');
  assert.deepEqual(siteCategories, ['cover'], 'must only run cover fetch, no detail metadata fetch');
  assert.equal(fetchedUrls.length, 1, 'must not send Range prefix probe to original PNG for Y');
  assert.equal(fetchedUrls[0].url, 'https://files.yande.re/sample/abcdef/yande.re%20123456.jpg');
  assert.equal(fetchedUrls[0].range, null);
});

test('Y cover evicts stale cached URL on failure and falls back to detail fetch once', async () => {
  const png = await makePng();
  let apiCalls = 0;
  const client = createMoebooruClient({
    origin: 'https://yande.re',
    request: async () => {
      apiCalls += 1;
      const sampleUrl = apiCalls === 1
        ? 'https://files.yande.re/sample/old/stale.jpg'
        : 'https://files.yande.re/sample/new/fresh.jpg';
      return {
        ok: true,
        status: 200,
        headers: { contentType: 'application/json' },
        body: JSON.stringify({
          posts: [{
            id: 777,
            file_url: 'https://files.yande.re/image/new/777.png',
            sample_url: sampleUrl,
            file_ext: 'png',
            tags: 'tag_a',
            width: 800,
            height: 800,
          }],
          tags: {},
        }),
      };
    },
  });

  await client.fetchPosts({ tags: 'artist_b', limit: 20 });
  assert.equal(apiCalls, 1);

  const fetchedUrls = [];
  const fetcher = createCoverFetcher({
    priority: { pick: (sources) => sources[0] },
    clients: () => client,
    session: () => null,
    readBytes: async () => null,
    runSite: (source, fn) => fn({ kind: 'port', port: 9101, source }),
    fetchRemote: async (url) => {
      fetchedUrls.push(url);
      if (url.includes('stale') || url.includes('/image/new/777.png')) {
        return { ok: false, status: 404, headers: {}, body: Buffer.alloc(0) };
      }
      return { ok: true, status: 200, headers: { contentType: 'image/png' }, body: png };
    },
  });

  const res = await fetcher.fetchCover({
    workId: 2,
    pageKey: null,
    relPath: null,
    versions: [{ source: 'Y', sourcePid: '777' }],
  }, 'background');

  assert.equal(res.ok, true);
  assert.equal(apiCalls, 2, 'must fall back to detail lookup after stale cache fails');
  assert.equal(fetchedUrls.includes('https://files.yande.re/sample/new/fresh.jpg'), true);
});

test('requestClock splits binary image lane from API lane for Y and booru sites', () => {
  for (const platform of ['Y', 'D', 'S', 'G', 'R34']) {
    const apiClock = requestClock({ platform, proxy: 'http://127.0.0.1:9199', binary: false });
    const imgClock = requestClock({ platform, proxy: 'http://127.0.0.1:9199', binary: true });
    assert.notEqual(apiClock, imgClock, `${platform} binary lane should be independent of API lane`);
  }
});
