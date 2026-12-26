import { test } from 'node:test';
import { createServer } from 'node:http';
import { listenFree } from '../_listen.js';
import { createMoebooruClient } from '../../../src/server/platform/adapters/yandere.js';
import { createDanbooruClient } from '../../../src/server/platform/adapters/danbooru.js';
import assert from 'node:assert/strict';
import { setupCrawl } from '../../unit/crawl/_crawl-fixture.js';
import { createSettingsRoutes } from '../../../src/server/settings/routes.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';
import { createCrawlEngineWiring } from '../../../src/server/wiring/crawl-engine.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createIdentityRoutes } from '../../../src/server/identity/routes.js';
import { createHandler } from '../../../src/server/http.js';
import { writeBinding } from '../../../src/server/identity/binding.js';
import { resolveIdentifyInput } from '../../../src/server/identity/input-resolve.js';
import { createAuthorization } from '../../../src/server/platform/authorization.js';
import { createBackfill } from '../../../src/server/platform/works/backfill.js';

test('611 classified sites keep priority on the next normal visit without duplicating works or downloads', async (t) => {
  const { db, repository, rounds, scheduler, queue, clock } = setupCrawl(t);
  const priority = createPriorityResolver(db);
  db.prepare("INSERT INTO source_adapter (source, state) VALUES ('X', 'active')").run();
  priority.registerNewSource('X');
  const server = createServer(createHandler({ routes: createSettingsRoutes({ priority, db }) }));
  const priorityUrl = `http://127.0.0.1:${await listenFree(server)}/api/settings/source-priorities`;
  t.after(async () => {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
  });
  let visit = 0;
  const fetcher = createRecordFetcher({ clients: (source) => ({
    fetchPosts: async () => ({ ok: true, works: [{
      sourcePid: '5', contentKey: 'same-content', tags: [source + visit],
      originUrl: 'https://example.test/5', width: 10, height: 20,
    }] }),
  }) });
  const { engine } = createCrawlEngineWiring({
    db, crawlRepo: repository, crawlRounds: rounds, crawlScheduler: scheduler, crawlQueue: queue, clock,
    accountRecordsOf: fetcher.fetchAccountRecords,
    accountsOf: () => ['Y', 'X'].map((platform) => ({ platform, accountUid: '42' })),
  });
  async function scan() {
    visit += 1;
    const round = rounds.openRescanRound();
    const { task } = scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'full_history' });
    await engine.executeTask(task);
  }
  const tags = () => db.prepare('SELECT tags_json FROM work_meta ORDER BY work_id').all().map((r) => {
    const parsed = JSON.parse(r.tags_json);
    return Array.isArray(parsed) ? parsed : parsed.tags;
  });
  const count = (table) => db.prepare('SELECT count(*) AS n FROM ' + table).get().n;
  await scan();
  assert.deepEqual(tags(), [['Y1']]);
  const response = await fetch(priorityUrl, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ image: ['X', 'Y', 'P', 'D'] }),
  });
  assert.equal(response.status, 200);
  const downloads = count('download_task');
  await scan();
  assert.deepEqual(tags(), [['Y2']]);
  assert.equal(count('work'), 1);
  assert.equal(count('download_task'), downloads);
});


async function setupCatalog(t) {
  const { db, repository, rounds, scheduler, queue, clock } = setupCrawl(t);
  db.exec('INSERT INTO artist (id) VALUES (1), (2)');
  const requests = [];
  const ids = { artist_a: 41, artist_b: 52 };
  const server = createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    const name = url.searchParams.get('name') ?? url.searchParams.get('search[name]');
    const tag = url.searchParams.get('tags');
    if (!name) requests.push([url.pathname, tag]);
    const rows = url.pathname === '/artists/41.json' ? { id: 41, name: 'artist_a' }
      : name ? [{ id: ids[name], name }] : ids[tag]
      ? [{ id: ids[tag] + 100, tags: 'label', tag_string: 'label', width: 20, height: 10, image_width: 20, image_height: 10 }]
      : [];
    res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(rows));
  });
  const origin = `http://127.0.0.1:${await listenFree(server)}`;
  t.after(() => server.close());
  const clients = { Y: createMoebooruClient({ origin }), D: createDanbooruClient({ origin }) };
  const fetcher = createRecordFetcher({ clients: (source) => clients[source] });
  let finishBackfill;
  const backfillDone = () => new Promise((resolve) => { finishBackfill = resolve; });
  const authorization = createAuthorization({
    db, records: fetcher, backfill: createBackfill(db),
    journal: { append: (event) => finishBackfill(event) },
  });
  const identity = createIdentityRepository(db, { onAccountAdded: authorization.onArtistAccountBound });
  const round = rounds.ensureStartupRound();
  const { engine } = createCrawlEngineWiring({
    db, crawlRepo: repository, crawlRounds: rounds, crawlScheduler: scheduler, crawlQueue: queue, clock,
    accountRecordsOf: fetcher.fetchAccountRecords,
    accountsOf: identity.listAccounts,
  });
  const app = createServer(createHandler({ routes: createIdentityRoutes({ repo: identity }) }));
  t.after(() => app.close());
  const base = `http://127.0.0.1:${await listenFree(app)}`;
  const schedule = (artistId) => scheduler.ensureTask({ roundId: round.id, artistId, scope: 'incremental' });
  const crawlWorks = () => db.prepare(`
    SELECT cw.artist_id, ws.source_pid FROM crawl_work cw
    JOIN work_source ws ON ws.work_id = cw.work_id AND ws.source = cw.source
    ORDER BY cw.artist_id
  `).all().map(({ artist_id, source_pid }) => [artist_id, source_pid]);
  return { requests, ids, clients, backfillDone, identity, base, schedule, engine, repository, round, crawlWorks };
}

test('611 identified Y/D bindings use stored artist tags on backfill and normal crawl', async (t) => {
  const { requests, ids, clients, backfillDone, identity, base, schedule, engine, repository, round, crawlWorks } =
    await setupCatalog(t);
  const totals = [];
  for (const [artistId, field, tag, otherTag] of [
    [1, 'yTag', 'artist_a', 'artist_b'], [2, 'dTag', 'artist_b', 'artist_a'],
  ]) {
    const { candidates: [candidate] } = await resolveIdentifyInput({ [field]: tag }, { clientFor: (p) => clients[p] });
    const done = backfillDone();
    writeBinding(identity, { artistId, ...candidate });
    totals.push((await done).total);
    const [account] = identity.listAccounts(artistId);
    assert.equal(account.account_uid, String(ids[tag]));
    assert.equal(account.display_name, tag);
    const renamed = await fetch(`${base}/api/accounts/${account.id}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ displayName: otherTag }),
    });
    assert.equal(renamed.status, 200);
    await renamed.json();
    assert.equal(identity.getAccount(account.id).display_name, otherTag);
    assert.equal(identity.getAccount(account.id).account_uid, String(ids[tag]));
    schedule(artistId);
  }
  await engine.runTasks();
  assert.deepEqual(requests, [
    ['/post.json', 'artist_a'], ['/posts.json', 'artist_b'],
    ['/post.json', 'artist_a'], ['/posts.json', 'artist_b'],
  ]);
  assert.deepEqual(totals, [1, 1]);
  assert.deepEqual(repository.listWorksByRound(round.id).map(({ artist_id, source }) => [artist_id, source]), [[1, 'Y'], [2, 'D']]);
  assert.deepEqual(crawlWorks(), [[1, '141'], [2, '152']]);
});

test('1098 manual Danbooru UID resolves the catalog for binding backfill and normal crawl', async (t) => {
  const { requests, backfillDone, identity, base, schedule, engine, crawlWorks } = await setupCatalog(t);
  const backfills = [];
  for (const [artistId, platform] of [[1, 'Y'], [2, 'D']]) {
    const done = backfillDone();
    const response = await fetch(`${base}/api/accounts`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ artistId, platform, accountUid: '41', displayName: 'artist_b' }),
    });
    assert.equal(response.status, 200);
    await response.json();
    backfills.push(await done);
    schedule(artistId);
  }
  await engine.runTasks();
  assert.deepEqual(crawlWorks(), [[2, '141']]);
  assert.deepEqual(requests, [
    ['/post.json', '41'], ['/artists/41.json', null], ['/posts.json', 'artist_a'],
    ['/post.json', '41'], ['/artists/41.json', null], ['/posts.json', 'artist_a'],
  ]);
  assert.deepEqual(backfills.map(({ type, total }) => [type, total]), [
    ['backfill_completed', 0], ['backfill_completed', 1],
  ]);
  for (const artistId of [1, 2]) {
    const [account] = identity.listAccounts(artistId);
    assert.equal(account.accountUid, '41');
    assert.equal(account.display_name, 'artist_b');
    assert.equal(account.catalogTag, undefined);
  }
});
