import assert from 'node:assert/strict';
import test from 'node:test';
import { A, B } from '../library/_fixture.js';
import { fixture as baseFixture } from './_startup-source-discovery-fixture.mjs';

const OLD_WORK = 'https://www.pixiv.net/artworks/61';
const HOMEPAGE = 'https://www.pixiv.net/users/610';

test('1098 C28-10 a historical local-work candidate is not promoted by a homepage-link binding', async (t) => {
  let round = 1;
  const f = await baseFixture(t, (raw) => {
    const { pathname, searchParams } = new URL(raw, 'http://localhost');
    const tags = round === 1 ? { y_artist: 'artist', y_alias: 'artist' } : { other_artist: 'artist' };
    if (pathname === '/artists.json') return [200, []];
    if (pathname === '/post.json') {
      return [200, { posts: [{ id: 71, tags, ...(round === 1 ? { source: OLD_WORK } : {}) }], tags }];
    }
    if (pathname === '/artist.json') {
      const name = searchParams.get('name');
      if (name === 'other_artist') return [200, [{ id: 799, name: 'other_artist', urls: [] }]];
      return [200, [{ id: 710, name, urls: round === 2 ? [{ url: HOMEPAGE }] : [] }]];
    }
    if (pathname === '/artist/show/710' || pathname === '/artist/show/799') {
      return [200, '', { 'content-type': 'text/html' }];
    }
    if (pathname === '/ajax/illust/61') {
      return [200, { error: false, body: { id: 61, userId: 610, userName: 'p_artist' } }];
    }
    if (pathname === '/ajax/user/610') {
      return [200, { error: false, body: { userId: 610, name: 'p_artist' } }];
    }
    throw new Error(`Unexpected request ${raw}`);
  }, { artistLinks: true });

  const { artist } = await f.seed({ artist: { 'yande.re 71 artist.jpg': A } });
  await f.run();

  assert.deepEqual(f.repo.listAccounts(artist), []);
  assert.equal(f.repo.getArtist(artist).status, 'pending_identity');
  assert.equal(f.repo.getFetchScope(artist), null);
  const prior = f.repo.listArtistCandidates(artist).find((row) => row.platform === 'P');
  assert.equal(prior.account_uid, '610');
  assert.equal(prior.status, 'pending');
  assert.deepEqual(prior.evidence.map(({ kind, source, workId }) => [kind, source, workId]), [
    ['local_work_candidate', 'Y', '71'],
  ]);
  const startIndex = f.requests.length;

  round = 2;
  f.startup.register();
  await f.run();
  await Promise.all(f.wakeups);

  const recorded = f.repo.listAccounts(artist).find((row) => row.platform === 'P');
  assert.equal(recorded.account_uid, '610');
  assert.equal(f.repo.getCandidate(prior.id).status, 'confirmed');
  assert.deepEqual(recorded.bindingEvidence.map(({ kind }) => kind), ['homepage_link', 'local_work_candidate']);
  assert.deepEqual({
    artistState: f.repo.getArtist(artist).status,
    inFetchScope: Boolean(f.repo.getFetchScope(artist)),
    fetched: f.fetched,
    tasks: f.crawl.listAllTasks().map(({ scope, status }) => [scope, status]),
  }, {
    artistState: 'pending_identity',
    inFetchScope: false,
    fetched: [],
    tasks: [],
  });
  const secondRound = f.requests.slice(startIndex);
  assert.ok(secondRound.includes('/artist.json?name=other_artist'));
  assert.ok(secondRound.includes('/ajax/user/610?full=1'));
  assert.equal(secondRound.some((path) => path.startsWith('/ajax/illust/')), false);
});

test('1098 R5-01 a rechecked local work keeps one verified backlink instead of a duplicate candidate', async (t) => {
  let round = 1;
  const f = await baseFixture(t, (raw) => {
    const { pathname, searchParams } = new URL(raw, 'http://localhost');
    if (pathname === '/post.json') {
      const id = Number(searchParams.get('tags').slice(3));
      const tags = { y_artist: 'artist', y_alias: 'artist' };
      const pid = id === 71 ? 61 : round === 2 ? 62 : null;
      return [200, {
        posts: [{ id, tags, ...(pid ? { source: `https://www.pixiv.net/artworks/${pid}` } : {}) }],
        tags,
      }];
    }
    if (pathname === '/artist.json') return [200, [{ id: 710, name: searchParams.get('name'), urls: [] }]];
    if (pathname.startsWith('/ajax/illust/')) {
      const id = Number(pathname.split('/').at(-1));
      return [200, { error: false, body: { id, userId: 610, userName: 'p_artist' } }];
    }
    throw new Error(`Unexpected request ${raw}`);
  });

  const { artist } = await f.seed({
    artist: { 'yande.re 71 artist.jpg': A, 'yande.re 72 artist.jpg': B },
  });
  await f.run();

  const prior = f.repo.listArtistCandidates(artist).find((row) => row.platform === 'P');
  assert.equal(prior.account_uid, '610');
  assert.equal(prior.status, 'pending');
  assert.deepEqual(prior.evidence.map(({ kind, source, workId }) => [kind, source, workId]), [
    ['local_work_candidate', 'Y', '71'],
  ]);

  round = 2;
  f.startup.register();
  await f.run();
  await Promise.all(f.wakeups);

  const recorded = f.repo.listAccounts(artist).find((row) => row.platform === 'P');
  assert.equal(recorded.account_uid, '610');
  assert.equal(f.repo.getCandidate(prior.id).status, 'confirmed');
  assert.deepEqual(
    recorded.bindingEvidence
      .filter(({ kind }) => kind === 'local_work_author')
      .map(({ source, workId }) => [source, workId]),
    [['Y', '71'], ['Y', '72']],
  );
  assert.deepEqual(
    recorded.bindingEvidence
      .filter(({ source, workId }) => source === 'Y' && workId === '71')
      .map(({ kind, url }) => [kind, url.replace(f.origin, '')]),
    [['local_work_author', '/artworks/61']],
  );
  assert.deepEqual({
    state: f.repo.getArtist(artist).status,
    inFetchScope: Boolean(f.repo.getFetchScope(artist)),
    tasks: f.crawl.listAllTasks().map(({ scope }) => scope),
  }, {
    state: 'confirmed',
    inFetchScope: true,
    tasks: ['full_history'],
  });
});
