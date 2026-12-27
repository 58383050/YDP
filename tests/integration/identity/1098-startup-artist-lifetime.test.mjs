import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { createNotificationWiring } from '../../../src/server/wiring/notification-domain.js';
import { sourceHref } from '../../../src/server/attribution/source-links.js';
import { A, B, call, makeFolder, startServer } from '../library/_fixture.js';
import { fixture } from './_startup-source-discovery-fixture.mjs';

function pixiv(id, userId) {
  return [200, { error: false, body: { id, userId } }];
}

async function actions(t, f) {
  const notices = createNotificationWiring({
    db: f.db, repo: f.repo, review: { sourceHref, listView: () => ({ items: [] }) },
    crawlRepo: f.crawl, faultNotices: () => [], clock: Date.now,
  });
  const base = await startServer(t, [...f.routes, ...notices]);
  const rescan = async () => assert.equal((await call(base, '/api/library/rescan', { method: 'POST' })).status, 200);
  return {
    async replace(oldId, before, after) {
      const oldFolder = path.join(f.libraryRoot, 'old');
      for (const name of before) fs.unlinkSync(path.join(oldFolder, name));
      fs.rmdirSync(oldFolder);
      await rescan();
      assert.equal(f.repo.getArtist(oldId), null);
      const [removed] = f.repo.listEvents('artist_removed');
      assert.equal(removed.subject, `artist:${oldId}`);
      makeFolder(f.libraryRoot, 'fresh', { [after]: B });
      await rescan();
      const [fresh] = f.repo.listArtists();
      assert.equal(fresh.id, oldId, 'SQLite reuses the deleted artist ID');
      assert.equal(f.repo.currentName(oldId), 'fresh');
    },
    async bindFreshY(id) {
      const result = await call(base, '/api/accounts', {
        method: 'POST', body: { artistId: id, platform: 'Y', accountUid: '711' },
      });
      assert.equal(result.body.created, true);
    },
    async pending() {
      const response = await call(base, '/api/notifications');
      assert.equal(response.status, 200);
      const targets = response.body.cards.filter(({ target }) => target?.kind === 'binding-candidate');
      return Promise.all(targets.map(async ({ target }) => {
        const result = await call(base, `/api/notifications/binding-candidates/${target.id}`);
        assert.equal(result.status, 200);
        const { artistName, platform, accountUid, evidence } = result.body;
        return { artistName, platform, accountUid, works: evidence.map(({ workId }) => workId) };
      }));
    },
  };
}

test('1098 F-01 retry for removed P61 never appears in the replacement artist review queue', async (t) => {
  let old;
  let ui;
  let recovered = false;
  const f = await fixture(t, (url) => {
    if (url.endsWith('/62')) return pixiv(62, 620);
    return recovered ? pixiv(61, 610) : [503, {}];
  }, {
    async wait() {
      assert.equal(recovered, false);
      await ui.replace(old, ['61 p0 old.jpg'], '62 p0 fresh.jpg');
      await ui.bindFreshY(old);
      recovered = true;
    },
  });
  ({ old } = await f.seed({ old: { '61 p0 old.jpg': A } }));
  ui = await actions(t, f);
  await f.run();
  const pending = await ui.pending();
  t.diagnostic(JSON.stringify({ requests: f.requests, published: f.events, pending }));
  assert.deepEqual(pending, []);
  assert.deepEqual(f.requests, ['/ajax/illust/61']);
  assert.deepEqual(f.events, []);
  assert.deepEqual(f.repo.listArtistCandidates(old), []);
  await f.run();
  assert.deepEqual(f.requests, ['/ajax/illust/61', '/ajax/illust/62']);
  assert.deepEqual(f.repo.listAccounts(old).map(({ platform, accountUid }) => [platform, accountUid]),
    [['Y', '711'], ['P', '620']]);
});

test('1098 F-01 a late P response cannot bind a replacement with the same PID or start the old second request', async (t) => {
  const started = Promise.withResolvers();
  const release = Promise.withResolvers();
  const f = await fixture(t, async (url) => {
    if (url.endsWith('/61')) {
      started.resolve();
      await release.promise;
      return pixiv(61, 610);
    }
    return pixiv(62, 610);
  });
  const { old } = await f.seed({ old: { '61 p0 old.jpg': A, '62 p0 old.jpg': B } });
  const ui = await actions(t, f);
  const discovery = f.run();
  try {
    await Promise.race([started.promise, discovery.then(() => assert.fail('missing P61 request'))]);
    await ui.replace(old, ['61 p0 old.jpg', '62 p0 old.jpg'], '61 p0 fresh.jpg');
  } finally {
    release.resolve();
    await discovery;
  }
  const pending = await ui.pending();
  t.diagnostic(JSON.stringify({ requests: f.requests, published: f.events, pending }));
  assert.deepEqual(pending, []);
  assert.deepEqual(f.repo.listArtistCandidates(old), []);
  assert.deepEqual(f.repo.listAccounts(old), []);
  assert.equal(f.repo.getFetchScope(old), null);
  assert.deepEqual(f.repo.listEvents('binding_auto'), []);
  assert.deepEqual(f.events, []);
  assert.deepEqual(f.requests, ['/ajax/illust/61']);
});

test('1098 F-01 an in-flight Y response cannot issue a follow-up author request for a removed lifetime', async (t) => {
  const started = Promise.withResolvers();
  const release = Promise.withResolvers();
  const f = await fixture(t, async (raw) => {
    if (raw.startsWith('/post.json')) {
      started.resolve();
      await release.promise;
      return [200, { posts: [{ id: 71, tags: 'author_y' }], tags: { author_y: 'artist' } }];
    }
    return [200, [{ id: 710, name: 'author_y' }]];
  });
  const { old } = await f.seed({ old: { 'yande.re 71 old.jpg': A } });
  const ui = await actions(t, f);
  const discovery = f.run();
  try {
    await Promise.race([started.promise, discovery.then(() => assert.fail('missing Y71 request'))]);
    await ui.replace(old, ['yande.re 71 old.jpg'], 'yande.re 71 fresh.jpg');
  } finally {
    release.resolve();
    await discovery;
  }
  t.diagnostic(JSON.stringify({ requests: f.requests, published: f.events }));
  assert.deepEqual(f.repo.listEvents('binding_auto'), []);
  assert.deepEqual(await ui.pending(), []);
  assert.deepEqual(f.repo.listAccounts(old), []);
  assert.equal(f.repo.getFetchScope(old), null);
  assert.deepEqual(f.events, []);
  assert.deepEqual(f.requests.map((url) => new URL(url, 'http://127.0.0.1').pathname), ['/post.json']);
});
