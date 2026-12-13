import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate } from 'node:timers/promises';
import { startStartupJobs } from '../../../src/server/wiring/startup-jobs.js';
import { A, B } from '../library/_fixture.js';
import { fixture } from './_startup-source-discovery-fixture.mjs';

function start(f, publishIdentity) {
  const idle = () => {};
  const resume = { resume: idle };
  startStartupJobs({
    db: f.db, library: f.services, identityRepo: f.repo, platformClient: f.clientFor,
    migration: { startupReady: Promise.resolve(true) },
    download: { start: idle }, backupDomain: { daily: { start: idle } },
    cacheGovernor: { sweep: idle, compress: idle },
    health: { runDueProbes: async () => {}, startProbeScheduler: idle },
    authorization: { prepareStartupPorts: async () => {}, pixivAuthorization: () => null },
    portObserver: {}, platformPool: { acquire: () => ({ wait: Promise.resolve(), hasEligible: false }) },
    publishPanel: idle, publishIdentity,
    startupRefresh: { startRound: idle }, crawlStartup: { register: idle }, crawlWiring: { runTasks: idle },
    dpyFoundation: { computation: resume }, similarityDomain: { drive: resume },
  });
}

test('25 startup jobs recheck 159 pending Y artists before the first unrelated backlink scan', { timeout: 30000 }, async t => {
  const rows = Array.from({ length: 159 }, (_, i) => i === 6
    ? { name: '2sham', uid: 37633, ids: ['1136180', '1073414'] }
    : { name: 'a' + String(i).padStart(3, '0'), uid: 50000 + i, ids: [String(20000 + i)] });
  // Scan the first six folders before #7 so directory enumeration order cannot change its ID.
  const tail = '9999999';
  rows[0].ids.push('21000');
  const byWork = new Map(rows.flatMap(row => row.ids.map(id => [id, row])));
  byWork.set(tail, rows[0]);
  let atTail;
  const f = await fixture(t, raw => {
    const url = new URL(raw, 'http://localhost');
    if (url.pathname === '/artist.json') {
      const name = url.searchParams.get('name');
      return [200, [{ id: rows.find(row => row.name === name).uid, name }]];
    }
    const id = url.searchParams.get('tags').slice(3);
    if (id === tail) atTail = f.repo.pendingArtistIds().size;
    const { name } = byWork.get(id);
    return [200, { posts: [{ id: Number(id), tags: name }], tags: { [name]: 'artist' } }];
  });
  for (const group of [rows.slice(0, 6), rows.slice(6, 7), rows.slice(7)]) {
    const folders = Object.fromEntries(group.map(row => [row.name, {
      ...Object.fromEntries(row.ids.map((id, i) => [id + ' ' + row.name + '.jpg', i ? B : A])),
      ...(row === rows[0] && { [tail + ' a000.jpg']: A }),
    }]));
    const artists = await f.seed(folders);
    for (const { name, uid, ids } of group) {
      f.repo.addCandidate({
        artistId: artists[name], platform: 'Y', accountUid: String(uid), displayName: name,
        evidence: ids.map(workId => ({ kind: 'local_work_candidate', source: 'Y', workId,
          url: f.origin + '/post/show/' + workId })),
      });
    }
  }
  assert.equal(f.repo.currentName(7), '2sham');
  assert.equal(f.repo.pendingArtistIds().size, 159);
  const done = Promise.withResolvers();
  let links = 0;
  f.clientFor('Y').fetchArtistLinks.mock.mockImplementation(() => {
    if (++links === rows.length) done.resolve();
    return { ok: true, outcome: 'ok', urls: [], wikiUrls: [] };
  });
  let published = 0;
  start(f, () => published++);
  await done.promise;
  await setImmediate();
  t.diagnostic(JSON.stringify({ atTail, published, links, pending: f.repo.pendingArtistIds().size }));
  assert.equal(atTail, 0);
  assert.equal(published, 159);
  assert.equal(f.requests.filter(raw => raw.startsWith('/post.json')).length, byWork.size);
  assert.deepEqual(f.candidates(), []);
  assert.deepEqual(f.repo.listAccounts(7).map(a => [a.account_uid, a.binding_origin]), [['37633', 'auto']]);
  assert.equal(f.repo.listArtistCandidates(7)[0].status, 'confirmed');
  assert.ok(f.repo.getFetchScope(7));
});

for (const timing of ['before', 'during']) {
  test('25 Y and P share one startup crawl when registration runs ' + timing + ' discovery', t => mixed(t, timing));
}

async function mixed(t, timing) {
  const f = await fixture(t, raw => {
    const url = new URL(raw, 'http://localhost');
    if (url.pathname === '/artist.json') return [200, [{ id: 37633, name: '2sham' }]];
    if (url.pathname === '/ajax/illust/61') {
      if (timing === 'during') f.startup.register();
      return [200, { error: false, body: { id: 61, userId: 610 } }];
    }
    return [200, { posts: [{ id: 1136180, tags: '2sham' }], tags: { '2sham': 'artist' } }];
  });
  const id = (await f.seed({ '2sham': { '1136180 2sham.jpg': A, '61 p0 2sham.jpg': B } }))['2sham'];
  f.repo.addCandidate({ artistId: id, platform: 'Y', accountUid: '37633', displayName: '2sham', evidence: [] });
  if (timing === 'before') f.startup.register();
  await f.run();
  await Promise.all(f.wakeups);
  assert.deepEqual(f.fetched.sort(), [['P', '610'], ['Y', '37633']]);
  assert.equal(f.crawl.listAllTasks().length, 1);
}
