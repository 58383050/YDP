import assert from 'node:assert/strict';
import test from 'node:test';
import sharp from 'sharp';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createSitePorts } from '../../../src/server/platform/site-ports.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { rankOf } from '../../../src/server/platform/port-arbitration.js';
import { fixture } from './_startup-source-discovery-fixture.mjs';
import { A, B } from '../library/_fixture.js';

function station(url, posts) {
  const { pathname, searchParams } = new URL(url, 'http://localhost');
  const id = Number(pathname.split('/').at(-1).split('.')[0]);
  if (pathname.startsWith('/ajax/illust/')) {
    return [200, { error: false, body: { id, userId: 610, userName: 'same' } }];
  }
  if (pathname === '/post.json') {
    const tags = searchParams.get('tags');
    if (tags.startsWith('source:')) return [200, { posts: [], tags: {} }];
    const post = posts[Number(tags.slice(3))];
    return [200, { posts: post ? [post] : [], tags: { y_artist: 'artist' } }];
  }
  if (pathname === '/artist.json') {
    return [200, [{ id: 710, name: 'y_artist' }]];
  }
  throw new Error(`Unexpected request ${url}`);
}

test('T3-1 identity tier ranks below background and yields to regular Y crawl/cover requests in sitePorts', async (t) => {
  assert.ok(rankOf('identity') > rankOf('background'), 'identity tier must rank lower than background');

  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => db.close());

  const ports = createSitePorts({
    db,
    pool: createPortPool(),
    wake() {},
    launch: async ({ ready }) => ready('8.8.8.8'),
  });

  // First request consumes the single Y port's initial request interval so subsequent jobs queue together.
  await ports.run('Y', async () => ({ ok: true }), { category: 'catalog', tier: 'background' });

  const order = [];
  const identityJob = ports.run('Y', async () => {
    order.push('identity');
    return { ok: true };
  }, { category: 'identity', tier: 'identity' });
  const coverJob = ports.run('Y', async () => {
    order.push('cover');
    return { ok: true };
  }, { category: 'cover', tier: 'background' });
  const catalogJob = ports.run('Y', async () => {
    order.push('catalog');
    return { ok: true };
  }, { category: 'catalog', tier: 'background' });

  await Promise.all([identityJob, coverJob, catalogJob]);
  assert.deepEqual(order, ['cover', 'catalog', 'identity']);
});

test('T3-2 readYandeImage uses extended timeout, low-priority identity lane, and stops retrying oversized timing-out image after cap', async (t) => {
  const localA = await sharp({ create: { width: 16, height: 16, channels: 3, background: 'red' } }).png().toBuffer();
  const localB = await sharp({ create: { width: 16, height: 16, channels: 3, background: 'blue' } }).png().toBuffer();
  const imageCalls = [];
  const runSiteCalls = [];
  let waits = 0;

  const posts = {
    71: { id: 71, source: null, tags: 'y_artist', md5: 'different-md5-71', file_url: 'https://files.yande.re/image/71.png' },
    72: { id: 72, source: null, tags: 'y_artist', md5: 'different-md5-72', file_url: 'https://files.yande.re/image/72.png' },
  };

  const f = await fixture(t, (url) => station(url, posts), {
    crossSource: true,
    searchYandeImages: async ({ id }) => [id === '61' ? '71' : '72'],
    fetchGet: async (url, options) => {
      imageCalls.push({ url, timeoutMs: options.timeoutMs, idleTimeoutMs: options.idleTimeoutMs });
      return { ok: false, status: 200, errorKind: 'timeout', headers: {}, body: '' };
    },
    wait: async () => {
      waits += 1;
      if (waits > 10) throw new Error('infinite_retry_loop');
    },
  });
  f.clientFor.runSite = (source, request, category, onlyPort, observation) => {
    runSiteCalls.push({ source, category, tier: observation?.tierOf?.() ?? null, phase: observation?.phase ?? null });
    return request({ kind: 'direct' });
  };

  await f.seed({ artist: { '61 p0 artist.png': localA, '62 p0 artist.png': localB } });
  await f.run();

  const imgSiteCalls = runSiteCalls.filter((c) => c.category === 'identity');
  assert.ok(imgSiteCalls.length >= 2, `readYandeImage must use dedicated identity category (got ${JSON.stringify(runSiteCalls)})`);
  assert.ok(imgSiteCalls.every((c) => c.tier === 'identity'), 'readYandeImage must run on low-priority identity tier');
  assert.ok(imageCalls.every((c) => c.timeoutMs >= 30_000), `readYandeImage timeout must be >= 30s (got ${JSON.stringify(imageCalls)})`);
  assert.ok(imageCalls.every((c) => c.idleTimeoutMs >= 10_000), 'readYandeImage must keep an idle timeout for stalled streams');

  const count71 = imageCalls.filter((c) => c.url.endsWith('/71.png')).length;
  const count72 = imageCalls.filter((c) => c.url.endsWith('/72.png')).length;
  assert.ok(count71 <= 3 && count71 >= 2, `per-image attempts must be capped (got 71=${count71})`);
  assert.ok(count72 <= 3 && count72 >= 2, `per-image attempts must be capped (got 72=${count72})`);
  assert.ok(waits <= 3, `backoff rounds must stop cleanly once image retry cap is reached (got waits=${waits})`);
});

test('T3-3 startup discovery bounds outer retry loop when upstream stays permanently retryable', async (t) => {
  let waits = 0;
  let attempts = 0;
  const f = await fixture(t, () => {
    attempts += 1;
    return [503, {}];
  }, {
    wait: async () => {
      waits += 1;
      if (waits > 10) throw new Error('infinite_outer_retry_loop');
    },
  });
  await f.seed({ artist: { 'D_31 artist.jpg': A, 'D_32 artist.jpg': B } });
  await f.run();

  assert.ok(waits >= 2 && waits <= 5, `outer retry loop must stop after bounded attempts (got waits=${waits})`);
  assert.ok(attempts >= 3 && attempts <= 16, `upstream attempts must stay bounded (got attempts=${attempts})`);
});
