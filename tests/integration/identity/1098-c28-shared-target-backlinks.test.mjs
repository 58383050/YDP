import assert from 'node:assert/strict';
import test from 'node:test';
import { A, B, C } from '../library/_fixture.js';
import { fixture } from './_startup-source-discovery-fixture.mjs';

const pixiv = (id) => `https://www.pixiv.net/artworks/${id}`;

test('1098 R6-01 distinct local backlinks sharing a target Pixiv URL keep both verified works', async (t) => {
  let round = 1;
  const f = await fixture(t, (raw) => {
    const { pathname, searchParams } = new URL(raw, 'http://localhost');
    if (pathname === '/post.json') {
      const id = Number(searchParams.get('tags').slice(3));
      const pid = ({ 71: round === 2 && 61, 72: 61, 73: round === 2 && 62 })[id];
      const tags = { y_artist: 'artist', y_alias: 'artist' };
      return [200, { posts: [{ id, tags, ...(pid ? { source: pixiv(pid) } : {}) }], tags }];
    }
    if (pathname === '/artist.json') return [200, [{ id: 710, name: searchParams.get('name'), urls: [] }]];
    if (pathname.startsWith('/ajax/illust/')) {
      const id = Number(pathname.split('/').at(-1));
      return [200, { error: false, body: { id, userId: 610, userName: 'p_artist' } }];
    }
    throw new Error(`Unexpected request ${raw}`);
  });

  const { artist } = await f.seed({ artist: {
    'yande.re 71 artist.jpg': A, 'yande.re 72 artist.jpg': B, 'yande.re 73 artist.jpg': C,
  } });
  await f.run();

  const summarize = (items) => items.map(({ kind, source, workId, url }) => [kind, source, workId, url.replace(f.origin, '')]);
  const prior = f.repo.listArtistCandidates(artist).find(({ platform }) => platform === 'P');
  assert.equal(prior.status, 'pending');
  assert.deepEqual(summarize(prior.evidence), [['local_work_candidate', 'Y', '72', '/artworks/61']]);

  const start = f.requests.length;
  round = 2;
  f.startup.register();
  await f.run();
  await Promise.all(f.wakeups);

  const bound = f.repo.listAccounts(artist).find(({ platform }) => platform === 'P');
  assert.equal(bound.account_uid, '610');
  const row = f.db.prepare('SELECT binding_evidence FROM account WHERE id = ?').get(bound.id);
  const after = summarize(JSON.parse(row.binding_evidence));
  assert.deepEqual(after, summarize(bound.bindingEvidence));
  assert.equal(f.repo.getCandidate(prior.id).status, 'confirmed');

  const byWork = (kind) => after
    .filter(([entryKind]) => entryKind === kind)
    .sort(([, sourceA, workA], [, sourceB, workB]) => `${sourceA}${workA}`.localeCompare(`${sourceB}${workB}`));
  assert.deepEqual(byWork('local_work_author'), [
    ['local_work_author', 'Y', '71', '/artworks/61'],
    ['local_work_author', 'Y', '72', '/artworks/61'],
    ['local_work_author', 'Y', '73', '/artworks/62'],
  ]);
  assert.deepEqual(byWork('local_work_candidate'), []);

  const requests = f.requests.slice(start).filter((path) => path.startsWith('/ajax/illust/'));
  assert.deepEqual([...new Set(requests)].sort(), ['/ajax/illust/61', '/ajax/illust/62']);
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
