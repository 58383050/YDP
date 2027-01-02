import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createAdmission } from '../../../src/server/platform/works/admission.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';
import { createBackfill } from '../../../src/server/platform/works/backfill.js';
import { createPageIdentity } from '../../../src/server/waterfall/page-identity.js';
import { createReleasedFacts } from '../../../src/server/waterfall/released-facts.js';
import { createWaterfallRepository } from '../../../src/server/waterfall/repository.js';
import { createRecordPairs } from '../../../src/server/crawl/record-pairs.js';
import { createVisitAdmission } from '../../../src/server/platform/works/metadata.js';
import { fixture } from '../identity/_startup-source-discovery-fixture.mjs';
import { A, B } from '../library/_fixture.js';

const image = (pid, page) => `https://i.pximg.net/img-original/img/2026/01/01/00/00/00/${pid}_p${page}.jpg`;
const artwork = pid => `https://www.pixiv.net/artworks/${pid}`;
function database(context) {
  const db = openDatabase(':memory:');
  migrate(db);
  context.after(() => db.close());
  return db;
}

const records = [
  { source: 'Y', sourcePid: '11', originUrl: image(61, 1), contentKey: 'one' },
  { source: 'Y', sourcePid: '12', originUrl: image(61, 0), contentKey: 'zero' },
  { source: 'D', sourcePid: '21', originUrl: artwork(61), contentKey: 'one' },
  { source: 'D', sourcePid: '22', originUrl: image(61, 0), contentKey: 'other' },
  { source: 'P', sourcePid: '61', pages: [{ resolution: '3x4' }, { resolution: '4x5' }] },
];

function cards(db, workId) {
  const released = createReleasedFacts({ db, roundIds: () => [1], gates: {
    releaseSet: () => [{ work_id: workId, artist_id: 1, source: 'Y' }],
  } });
  return createWaterfallRepository({ db, released, pageIdentity: createPageIdentity({ db }),
    libraryRepo: { listFiles: () => [] } }).cardsOf(1);
}

test('221 page-specific sources and cover receipts never borrow another page', async context => {
  const db = database(context);
  const seen = [];
  const admission = createVisitAdmission(db);
  const { workId } = admission.admitSourceRecord(records[4], { now: 1 });
  const pairs = createRecordPairs({ admission, clock: () => 1, gates: { submitCandidate() {} },
    repository: { appendTaskEvent() {} }, pairs: {
      cover(ref) { seen.push(ref.pageKey); return { ok: true }; }, similarity: () => ({ ok: true }),
    } });
  for (const record of records.slice(0, 4)) await pairs.processRecord({ id: 1, round_id: 1, artist_id: 1 }, { ...record, resolution: '3x4' });
  assert.deepEqual(seen, ['p1','p0','p1','p0']);
  assert.deepEqual(cards(db, workId).map(card => card.sources.map(row => row.sourcePid).sort()),
    [['12','22','61'], ['11','21','61']]);
});

test('221 different unnumbered images remain distinct and equal bytes converge', context => {
  const db = database(context);
  const admission = createAdmission(db);
  const ids = records.slice(0, 3).map(record => admission.admitSourceRecord({ ...record, originUrl: artwork(61) }, { now: 1 }).workId);
  assert.equal(new Set(ids).size, 1);
  assert.deepEqual(cards(db, ids[0]).map(card => card.sources.map(row => row.sourcePid).sort()), [['11','21'], ['12']]);
});

test('221 Y catalog requests only Y', async () => {
  const calls = [];
  const clients = source => ({ async fetchPosts() {
    calls.push(source);
    return { ok: true, works: records.slice(0, 2) };
  } });
  const result = await createRecordFetcher({ clients }).fetchAccountRecords('Y', 'artist');
  assert.deepEqual(calls, ['Y']);
  assert.deepEqual(result.map(record => record.sourcePid), ['11','12']);
});

test('221 stronger page evidence on a revisit resolves earlier hash matches without new versions', context => {
  const db = database(context);
  const admission = createAdmission(db);
  const add = record => admission.admitSourceRecord(record, { now: 1 });
  const { workId } = add({ ...records[0], originUrl: artwork(61) });
  add(records[2]);
  assert.equal(add(records[0]).result, 'revisited');
  assert.deepEqual(createPageIdentity({ db }).versionRowsOf(workId).map(row => row.pageKey), ['p1','p1']);
});

test('221 P catalog completes independently and identity lookup filters D backlinks', async context => {
  const db = database(context);
  const events = [];
  const clients = site => site === 'P' ? {
    fetchProfileAll: async () => ({ ok: true, illustIds: ['61'] }),
    origin: 'https://www.pixiv.net', fetchIllustPages: async () => ({ ok: true, pages: [{ width: 3, height: 4 }] }),
  } : { async fetchPosts(options) {
    events.push([options.tags, options.egress.port]);
    return { ok: true, works: [records[3], { sourcePid: '90', originUrl: 'https://www.pixiv.net/i/61' }] };
  } };
  const pool = { async run(task, run) { return { ok: true, result: await run({}) }; } };
  const fetcher = createRecordFetcher({ clients, pool, auxiliaryEgressOf: site => site === 'D' ? { port: 7907 } : null });
  await createBackfill(db).runBackfill('P', site => fetcher.fetchAccountRecords(site, '81', '17', {
    onProgress: () => events.push('detail'),
    onCatalogFetched: () => events.push('done'),
  }));
  assert.deepEqual(events, ['detail', 'done']);
  assert.deepEqual(db.prepare('SELECT source_pid FROM work_source').all().map(row => row.source_pid), ['61']);
  const found = await fetcher.findDanbooru('61');
  assert.deepEqual(events, ['detail', 'done', ['pixiv:61', 7907]]);
  assert.deepEqual(found.works.map(row => row.sourcePid), ['22']);
});
for (const order of [[0,1,2,3,4], [2,3,4,1,0], [4,3,2,1,0]]) {
  test(`221 one work with two independent pages in order ${order}`, context => {
    const db = database(context);
    const admission = createAdmission(db);
    const add = record => admission.admitSourceRecord(record, { now: 1 });
    const ids = order.map(index => add(records[index]).workId);
    assert.equal(new Set(ids).size, 1);
    for (const record of records) assert.equal(add(record).result, 'revisited');
    const pages = createPageIdentity({ db });
    const rows = pages.versionRowsOf(ids[0]);
    assert.deepEqual(pages.pageKeysOf(rows).sort(), ['p0', 'p1']);
    assert.deepEqual(rows.map(row => row.sourcePid + '/' + row.pageKey).sort(),
      ['11/p1', '12/p0', '21/p1', '22/p0', '61/p0', '61/p1']);
  });
}

test('221 pending P pages and later versions retain the source page', context => {
  const db = database(context);
  const add = record => createAdmission(db).admitSourceRecord(record, { now: 1 });
  const first = add(records[0]);
  assert.equal(add({ source: 'P', sourcePid: '61', pagesPending: true }).workId, first.workId);
  add(records[4]);
  add({ ...records[0], contentKey: 'replacement' });
  assert.deepEqual(db.prepare(`SELECT page_key FROM work_version WHERE source='Y'`).all().map(row => row.page_key), ['p1', 'p1']);
});

test('221 independent Y and D catalogs converge by Pixiv backlink', async context => {
  const db = database(context);
  const calls = [];
  const clients = site => ({ async fetchPosts({ tags }) {
    calls.push([site, tags]);
    return { ok: true, works: site === 'Y' ? records.slice(0, 2) : records.slice(2, 4) };
  } });
  const fetcher = createRecordFetcher({ clients });
  const result = await createBackfill(db).runBackfill('Y', site => fetcher.fetchAccountRecords(site, 'artist'));
  assert.deepEqual(calls, [['Y', 'artist']]);
  const d = await createBackfill(db).runBackfill('D', site => fetcher.fetchAccountRecords(site, 'artist'));
  assert.equal(d.total, 2);
  assert.deepEqual(calls, [['Y', 'artist'], ['D', 'artist']]);
  assert.equal(result.total, 2);
  assert.deepEqual(db.prepare('SELECT source_pid FROM work_source ORDER BY source_pid').all().map(row => row.source_pid), ['11','12','21','22']);
  assert.equal(db.prepare('SELECT count(*) AS count FROM work').get().count, 1);
});

for (const shared of [false, true]) {
  test(`221 Y to P to D requires independent PIDs, shared=${shared}`, async context => {
    const service = await fixture(context, raw => {
      const { pathname, searchParams } = new URL(raw, 'http://localhost');
      const tags = searchParams.get('tags');
      const id = Number(pathname.split('/').at(-1).split('.')[0]);
      if (pathname === '/post.json') {
        const yid = Number(tags.slice(3));
        return [200, { posts: [{ id: yid, source: image(shared ? 61 : yid + 50, yid - 11), tags: 'artist' }], tags: { artist: 'artist' } }];
      }
      if (pathname === '/artist.json') return [200, [{ id: 71, name: 'artist' }]];
      if (pathname.startsWith('/ajax/illust/')) return [200, { error: false, body: { id, userId: 81, userName: 'artist' } }];
      if (pathname === '/posts.json') {
        const pid = Number(tags.split(':')[1]);
        return [200, [0, 1].map(page => ({ id: pid * 10 + page, source: image(pid, page) }))];
      }
      if (pathname.startsWith('/posts/')) return [200, { id, source: image(Math.floor(id / 10), id % 10), tag_string_artist: 'artist' }];
      if (pathname === '/artists.json') return [200, [{ id: 142920, name: 'artist' }]];
      return [404, {}];
    }, { crossSource: true, records: createRecordFetcher({ clients: site => service.clientFor(site) }) });
    const { artist } = await service.seed({ artist: { 'yande.re 11 a.jpg': A, 'yande.re 12 b.jpg': B } });
    const pending = service.repo.addCandidate({ artistId: artist, platform: 'D', accountUid: '142920', displayName: 'artist',
      evidence: [{ kind: 'local_work_candidate', source: 'Y', workId: '11', url: service.origin + '/posts/610' }] });
    await service.run();
    assert.equal(service.repo.getCandidate(pending).status, shared ? 'pending' : 'confirmed');
    assert.equal(service.requests.filter(url => url.startsWith('/posts.json?')).length, shared ? 1 : 2);
    const account = service.repo.listAccounts(artist).find(row => row.platform === 'D');
    if (shared) {
      assert.equal(account, undefined);
      assert.ok(service.candidates().some(row => row.platform === 'D'));
    } else {
      assert.equal(account?.account_uid, '142920');
      assert.deepEqual(account.bindingEvidence.filter(item => item.kind === 'local_work_author').map(item => item.workId).sort(), ['11','12']);
    }
  });
}
