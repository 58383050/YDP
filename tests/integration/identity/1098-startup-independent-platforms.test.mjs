import assert from 'node:assert/strict';
import test from 'node:test';
import { createIdentityRoutes } from '../../../src/server/identity/routes.js';
import { autoAssociate, LOCAL_WORK_EVIDENCE, writeBinding } from '../../../src/server/identity/binding.js';
import { A, B } from '../library/_fixture.js';
import { fixture } from './_startup-source-discovery-fixture.mjs';

const yWorks = { 'yande.re 71 artist.jpg': A, 'yande.re 72 artist.jpg': B };
const pWorks = { '61 p0 artist.jpg': Buffer.concat([A, Buffer.from('P')]),
  '62 p0 artist.jpg': Buffer.concat([B, Buffer.from('P')]) };
const accounts = (f, artist) => f.repo.listAccounts(artist)
  .map(({ platform, accountUid, binding_origin }) => [platform, accountUid, binding_origin]);

function pixiv(raw, userId = 610) {
  const id = Number(raw.split('/').at(-1));
  return [200, { error: false, body: { id, userId } }];
}

function yande(raw) {
  const url = new URL(raw, 'http://localhost');
  if (url.pathname === '/post.json') {
    const id = Number(url.searchParams.get('tags').slice(3));
    return [200, { posts: [{ id, tags: 'artist_y' }], tags: { artist_y: 'artist' } }];
  }
  assert.equal(url.pathname, '/artist.json');
  return [200, [{ id: 710, name: 'artist_y' }]];
}

test('1098 #715 two Y works promote the existing candidate before either P work recovers', async (t) => {
  let artist;
  let candidateId;
  let recovered = false;
  const f = await fixture(t, (url) => url.startsWith('/ajax/')
    ? (recovered ? pixiv(url) : [503, {}]) : yande(url), {
    wait: async () => {
      assert.equal(f.repo.getArtist(artist).status, 'confirmed');
      assert.deepEqual(accounts(f, artist), [['Y', '710', 'auto']]);
      assert.equal(f.repo.getCandidate(candidateId).status, 'confirmed');
      assert.ok(f.repo.getFetchScope(artist));
      await Promise.resolve();
      await Promise.all(f.wakeups);
      assert.deepEqual(f.crawl.listAllTasks().map(({ artist_id, scope, status }) => [artist_id, scope, status]),
        [[artist, 'full_history', 'done']]);
      assert.deepEqual(f.fetched, [['Y', '710']]);
      recovered = true;
    },
  });
  ({ artist } = await f.seed({ artist: { ...pWorks, ...yWorks } }));
  ({ candidateId } = autoAssociate(f.repo, {
    artistId: artist, platform: 'Y', accountUid: '710',
    evidence: [{ kind: LOCAL_WORK_EVIDENCE.candidate, workId: '71' }],
  }));
  f.startup.register();
  await f.run();
  await Promise.all(f.wakeups);
  assert.deepEqual(accounts(f, artist), [['Y', '710', 'auto'], ['P', '610', 'auto']]);
  assert.deepEqual(f.candidates(), []);
  assert.equal(f.requests.filter((url) => url.startsWith('/post.json')).length, 2);
  for (const id of [61, 62]) {
    assert.equal(f.requests.filter((url) => url === `/ajax/illust/${id}`).length, 2);
  }
});

test('1098 distinct strong accounts on Y and P both bind and enter the artist startup task', async (t) => {
  const f = await fixture(t, (url) => url.startsWith('/ajax/') ? pixiv(url) : yande(url));
  const { artist } = await f.seed({ artist: { ...pWorks, ...yWorks } });
  f.startup.register();
  await f.run();
  await Promise.all(f.wakeups);
  assert.deepEqual(accounts(f, artist).sort(), [['P', '610', 'auto'], ['Y', '710', 'auto']]);
  assert.deepEqual(f.fetched.sort(), [['P', '610'], ['Y', '710']]);
  assert.equal(f.crawl.listAllTasks().length, 1);
  assert.deepEqual(f.candidates(), []);
});

test('1098 P disagreement leaves both P candidates while Y binds', async (t) => {
  const f = await fixture(t, (url) => url.startsWith('/ajax/')
    ? pixiv(url, url.endsWith('61') ? 610 : 611) : yande(url));
  const { artist } = await f.seed({ artist: { ...pWorks, ...yWorks } });
  await f.run();
  assert.deepEqual(accounts(f, artist), [['Y', '710', 'auto']]);
  assert.deepEqual(f.candidates().map(({ platform, account_uid }) => [platform, account_uid]),
    [['P', '610'], ['P', '611']]);
});

for (const shared of [true, false]) {
  const guard = shared ? 'shared work' : 'account belonging to another artist';
  test(`1098 Y ${guard} leaves P independent`, async (t) => {
    const f = await fixture(t, (url) => url.startsWith('/ajax/') ? pixiv(url) : yande(url));
    const { artist, other } = await f.seed({
      artist: { ...pWorks, ...yWorks }, other: shared ? { 'yande.re 71 other.jpg': B } : { 'other.jpg': B },
    });
    if (!shared) writeBinding(f.repo, { artistId: other, platform: 'Y', accountUid: '710' });
    await f.run();
    assert.deepEqual(accounts(f, artist), [['P', '610', 'auto']]);
    assert.deepEqual(accounts(f, other), shared ? [] : [['Y', '710', 'manual']]);
    assert.ok(f.candidates().some(({ artist_id, platform }) => artist_id === artist && platform === 'Y'));
  });
}

for (const format of ['platform', 'lifetime', 'legacy']) {
  test(`1098 ${format} manual unbind protects the reliably attributed platform`, async (t) => {
    const f = await fixture(t, (url) => url.startsWith('/ajax/') ? pixiv(url) : yande(url));
    const { artist } = await f.seed({ artist: { ...pWorks, ...yWorks } });
    const { account } = writeBinding(f.repo, { artistId: artist, platform: 'P', accountUid: '610' });
    const remove = createIdentityRoutes({ repo: f.repo }).find(({ method }) => method === 'DELETE');
    assert.equal(remove.handler({ params: { id: String(account.id) } }).removed, true);
    if (format !== 'platform') {
      const [event] = f.repo.listEvents('binding_removed');
      const detail = `${format === 'lifetime' ? 'lifetime:' : ''}artist:${artist}`;
      f.db.prepare('UPDATE identity_event SET detail = ? WHERE id = ?').run(detail, event.id);
    }
    await f.run();
    assert.deepEqual(accounts(f, artist), format === 'platform' ? [['Y', '710', 'auto']] : []);
    assert.ok(f.candidates().some(({ platform, account_uid }) => platform === 'P' && account_uid === '610'));
  });
}

test('1098 an existing manual Y binding leaves other sources discoverable at startup', async (t) => {
  const f = await fixture(t, (raw) => {
    const url = new URL(raw, 'http://localhost');
    if (url.pathname !== '/post.json') return pixiv(raw);
    const id = url.searchParams.get('tags').slice(3);
    return [200, { posts: [{ id }] }];
  });
  const { artist } = await f.seed({ artist: { ...pWorks, ...yWorks } });
  writeBinding(f.repo, { artistId: artist, platform: 'Y', accountUid: '711' });
  await f.run();
  assert.deepEqual(accounts(f, artist), [['Y', '711', 'manual'], ['P', '610', 'auto']]);
  assert.deepEqual(f.requests.filter((url) => url.startsWith('/ajax/')), ['/ajax/illust/61', '/ajax/illust/62']);
});
