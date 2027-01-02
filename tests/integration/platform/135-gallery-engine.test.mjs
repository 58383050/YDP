import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createPlatformClientFactory } from '../../../src/server/wiring/platform-clients.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';
import { createVisitAdmission } from '../../../src/server/platform/works/metadata.js';
import { auxiliaryEgressOf } from '../../../src/server/platform/egress-ports.js';
import { createPixivClient } from '../../../src/server/platform/adapters/pixiv.js';
import { createServer } from 'node:http';
import { listenFree } from '../_listen.js';

test('135 qualified browser session reads the Pixiv catalog with its own credentials', async context => {
  const requests = [];
  const server = createServer((request, response) => {
    requests.push([request.url, request.headers.cookie]);
    response.end(JSON.stringify({ error: false, body: { illusts: { 99: null }, manga: [] } }));
  });
  const origin = 'http://127.0.0.1:' + await listenFree(server);
  context.after(() => server.close());
  const client = createPixivClient({ origin, gallery: () => assert.fail('web session cannot authorize App API') });
  const result = await client.fetchProfileAll('42', { cookies: 'PHPSESSID=test', egress: { kind: 'direct' } });
  assert.deepEqual(result.illustIds, ['99']);
  assert.deepEqual(requests, [['/ajax/user/42/profile/all','PHPSESSID=test']]);
});

function fixture(context, extract) {
  const db = openDatabase(':memory:');
  migrate(db);
  context.after(() => db.close());
  const clients = createPlatformClientFactory(db, extract);
  const pool = { async run(task, request) {
    if (task.category === 'detail') return { ok: true, result: {
      pages: [800, 900].map(width => ({ originUrl: 'https://i.pximg.net/' + width + '.png', width, height: 600 })),
    } };
    const result = await request({ kind: 'port', port: 7911 });
    return { ok: result.ok, result, outcome: result.outcome, tried: [7911] };
  } };
  return { db, clients, ...createRecordFetcher({ clients, pool, auxiliaryEgressOf }) };
}

test('135 gallery factory → admission preserves Y/D metadata and source identity', async context => {
  const calls = [];
  const { db, fetchAccountRecords } = fixture(context, async function* (query) {
    calls.push(query);
    const post = query.url.includes('donmai')
      ? { tag_string: 'abc art', tag_string_artist: 'abc', image_width: 40, image_height: 50 }
      : { tags: 'abc art', width: 60, height: 70, created_at: 123 };
    const row = { id: 31, ...post, md5: query.url, file_url: 'https://img.example/31.png' };
    yield row;
    yield row;
  });
  const admission = createVisitAdmission(db, { now: () => 100 });
  const works = [];
  for (const source of ['Y', 'D']) {
    const records = await fetchAccountRecords(source, 'abc & art');
    assert.equal(records.length, 1);
    assert.deepEqual(records[0].tags, ['abc', 'art']);
    assert.equal(records[0].resolution, source === 'Y' ? '60x70' : '40x50');
    if (source === 'Y') assert.equal(records[0].postedAt, 123000);
    else assert.equal(records[0].tagTypes.abc, 'artist');
    const visit = () => admission.admitSourceRecord(records[0], { now: 100 });
    works.push(visit().workId);
    assert.equal(visit().workId, works.at(-1));
  }
  assert.notEqual(...works);
  assert.deepEqual(calls.map(call => call.proxy), ['http://127.0.0.1:8377', 'http://127.0.0.1:7907']);
  assert.equal(new URL(calls[0].url).searchParams.get('tags'), 'abc & art');
});

test('135 incomplete gallery output fails the entire catalog', async context => {
  const { fetchAccountRecords } = fixture(context, async function* () {
    yield { id: 1, file_url: 'https://img.example/1.png' };
    throw new Error('truncated');
  });
  await assert.rejects(fetchAccountRecords('Y', 'abc'), /posts_failed:read_failed/);
});

test('135 Pixiv groups pages by work and rejects holes', async context => {
  const calls = [];
  const { db, fetchAccountRecords } = fixture(context, async function* (query) {
    calls.push(query);
    for (const num of query.url.includes('/42/') ? [1, 0] : [1]) {
      yield { id: 77, num, count: 2, user: { id: Number(query.url.split('/')[4]) }, tags: ['猫'],
        date: '2024-03-01T01:02:03Z',
        file_url: 'https://i.pximg.net/img-original/77_p' + num + '.png', width: 800, height: 600 };
    }
  });
  db.prepare("UPDATE source_adapter SET state='disabled' WHERE source='D'").run();
  const [record] = await fetchAccountRecords('P', '42', '9');
  assert.equal(calls[0].url, 'https://www.pixiv.net/users/42/artworks');
  assert.equal(calls[0].proxy, 'http://127.0.0.1:7911');
  assert.deepEqual(record.pages.map(page => page.resolution), ['800x600', '900x600']);
  assert.deepEqual(record.tags, ['猫']);
  assert.equal(record.postedAt, Date.parse('2024-03-01T01:02:03Z'));
  await assert.rejects(fetchAccountRecords('P', '43', '9'), /read_failed/);
});

test('135 reject a wrong post, preview masquerading as original, and non-image-only results', async context => {
  const { clients } = fixture(context, async function* ({ url }) {
    const id = Number(new URL(url).searchParams.get('tags').split(':')[1]);
    if (id === 1) yield { id: 2, file_url: 'https://img.example/2.jpg' };
    if (id === 2) yield { id, file_url: 'https://img.example/s.jpg', sample_url: 'https://img.example/s.jpg' };
    if (id === 3) yield { id, file_url: 'https://img.example/3.webm' };
  });
  for (const id of [1, 2, 3]) {
    const result = await clients('Y').fetchPosts({ tags: 'id:' + id, limit: 1 });
    assert.equal(result.outcome, 'read_failed');
  }
});

test('135 allow yande.re unresized original whose sample_url equals file_url with matching dimensions', async context => {
  const { clients } = fixture(context, async function* () {
    yield {
      id: 288159,
      width: 1000,
      height: 1250,
      sample_width: 1000,
      sample_height: 1250,
      file_url: 'https://files.yande.re/image/91eeb0/yande.re%20288159.jpg',
      sample_url: 'https://files.yande.re/image/91eeb0/yande.re%20288159.jpg',
      preview_url: 'https://assets.yande.re/data/preview/91/ee/91eeb0.jpg',
    };
  });
  const result = await clients('Y').fetchPosts({ tags: 'miyazaki_byou', fullCatalog: true });
  assert.equal(result.ok, true);
  assert.equal(result.works.length, 1);
  assert.equal(result.works[0].sourcePid, '288159');
});

test('135 single Pixiv page uses gallery facts without detail traffic', async context => {
  const { db, fetchAccountRecords } = fixture(context, async function* () {
    yield { id: 81, count: 1, num: 0, user: { id: 11 }, width: 4200, height: 5200,
      tags: ['猫'], file_url: 'https://i.pximg.net/img-original/81_p0.png' };
  });
  db.prepare("UPDATE source_adapter SET state='disabled' WHERE source='D'").run();
  const [record] = await fetchAccountRecords('P', '11', '9');
  assert.deepEqual(record.pages, [{ resolution: '4200x5200' }]);
  assert.equal(record.onlineValidDetail, true);
});

test('135 Native Boorus and registered Sakugabooru use site URLs, preserve originals and skip video', async context => {
  const { db, clients } = fixture(context, async function* ({ url }) {
    yield { id: 4, file_url: new URL('/full.png', url).href };
    yield { id: 5, file_url: new URL('/animation.webm', url).href };
  });
  for (const site of ['G','R34']) db.prepare("INSERT INTO source_adapter(source,state) VALUES (?,'active')").run(site);
  db.prepare("INSERT INTO source_adapter (source, target_domain, state) VALUES ('S','https://www.sakugabooru.com','active')").run();
  for (const source of ['G', 'R34', 'S']) {
    const result = await clients(source).fetchPosts({ tags: 'abc', fullCatalog: true });
    assert.deepEqual(result.works.map(work => work.fileUrl), [clients.originOf(source) + '/full.png']);
  }
});

test('135 concurrent lookups for one original share work only until completion', async context => {
  let calls = 0;
  const { clients } = fixture(context, async function* () {
    calls++;
    yield { id: 6, file_url: 'https://img.example/6.png' };
  });
  const lookup = () => clients('Y').fetchPosts({ tags: 'id:6', limit: 1 });
  const replies = await Promise.all(Array.from({ length: 12 }, lookup));
  assert.equal(calls, 1);
  assert.ok(replies.every(reply => reply.works[0].fileUrl.endsWith('/6.png')));
  await lookup();
  assert.equal(calls, 2);
});

test('135 gallery Y tag classes survive admission and later visits without classes', async context => {
  let classified = true;
  const { db, fetchAccountRecords } = fixture(context, async function* () {
    yield { id: 31, tags: 'abc sky', ...(classified && { tags_artist: 'abc' }),
      file_url: 'https://img.example/31.png' };
  });
  const admission = createVisitAdmission(db, { now: () => 101 });
  for (const state of [true, false]) {
    classified = state;
    const [record] = await fetchAccountRecords('Y', 'abc');
    const { workId } = admission.admitSourceRecord(record, { now: 101 });
    const meta = db.prepare('SELECT tags_json FROM work_meta WHERE work_id=?').get(workId);
    assert.equal(JSON.parse(meta.tags_json).types.abc, 'artist');
  }
});

test('135 one extractor per exit, failures release the in-flight key', async context => {
  let calls = 0;
  const { clients } = fixture(context, async function* () {
    calls++;
    if (calls === 1) throw Object.assign(new Error(), { outcome: 'http_429' });
    yield { id: 90, file_url: 'https://img.example/90.png' };
  });
  const lookup = port => clients('D').fetchPosts({ tags: 'id:90', limit: 1, egress: { kind: 'port', port } });
  const [failed, other] = await Promise.all([lookup(7907), lookup(7908)]);
  assert.equal(failed.outcome, 'http_429');
  assert.equal(other.ok, true);
  assert.equal((await lookup(7907)).ok, true);
  assert.equal(calls, 3);
});
