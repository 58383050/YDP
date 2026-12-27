import assert from 'node:assert/strict';
import test from 'node:test';
import { createIdentifyRoutes } from '../../../src/server/identity/identify.js';
import { createIdentityRoutes } from '../../../src/server/identity/routes.js';
import { denyCandidate, queueCandidate, writeBinding } from '../../../src/server/identity/binding.js';
import { A, B } from '../library/_fixture.js';
import { fixture as baseFixture } from './_startup-source-discovery-fixture.mjs';

const fixture = (t, respond, options = {}) => baseFixture(t, respond, { artistLinks: true, ...options });

const accounts = (f, artist) => f.repo.listAccounts(artist)
  .map(({ platform, accountUid, binding_origin }) => [platform, accountUid, binding_origin]).sort();
const html = (...urls) => `<html><body>${urls.map((url) => `<a href="${url}">link</a>`).join('')}</body></html>`;
const pixivCandidates = (f) => f.candidates().filter(({ platform }) => platform === 'P')
  .map(({ account_uid }) => account_uid).sort();

function station({
  posts = {}, records = {}, wikis = {}, pixivWorks = {}, pixivUsers = {},
} = {}) {
  return (raw) => {
    const url = new URL(raw, 'http://localhost');
    if (url.pathname === '/post.json') {
      const id = Number(url.searchParams.get('tags').match(/\d+/)[0]);
      const post = posts[id];
      if (!post) return [200, { posts: [], tags: {} }];
      const tags = { [post.tag]: 'artist' };
      return [200, { posts: [{ id, tags, ...(post.source && { source: post.source }) }], tags }];
    }
    if (url.pathname.startsWith('/posts/')) {
      const id = Number(url.pathname.split('/').at(-1).split('.')[0]);
      const post = posts[id];
      return [200, { id, tag_string_artist: post?.tag ?? '' }];
    }
    if (url.pathname === '/artist.json' || url.pathname === '/artists.json') {
      const name = url.searchParams.get('name') ?? url.searchParams.get('search[name]');
      return [200, records[name] ?? []];
    }
    if (url.pathname.startsWith('/artist/show/')) {
      const page = wikis[url.pathname.split('/').at(-1)];
      return page ? [200, page, { 'content-type': 'text/html' }] : [404, {}];
    }
    if (url.pathname.startsWith('/wiki_pages/')) {
      const page = wikis[url.pathname.split('/').at(-1)];
      return page ? [200, page, { 'content-type': 'text/html' }] : [404, {}];
    }
    if (url.pathname.startsWith('/artists/')) {
      const page = wikis[url.pathname.split('/').at(-1)];
      return page ? [200, page, { 'content-type': 'text/html' }] : [404, {}];
    }
    if (url.pathname.startsWith('/ajax/illust/')) {
      const id = url.pathname.split('/').at(-1);
      const userId = pixivWorks[id];
      if (!userId) return [404, { error: true }];
      return [200, { error: false, body: { id: Number(id), userId, userName: 'pixiv_artist' } }];
    }
    if (url.pathname.startsWith('/ajax/user/')) {
      const uid = url.pathname.split('/').at(-1);
      const name = pixivUsers[uid];
      if (!name) {
        return [404, { error: true, message: 'User has left pixiv or the user ID does not exist.' }];
      }
      return [200, { error: false, body: { userId: Number(uid), name } }];
    }
    throw new Error(`Unexpected request ${raw}`);
  };
}

test('1098 C28-01 two works bind independently of another homepage-only UID', async (t) => {
  const f = await fixture(t, station({
    posts: {
      71: { tag: 'y_artist', source: 'https://www.pixiv.net/artworks/61' },
      72: { tag: 'y_artist', source: 'https://www.pixiv.net/artworks/62' },
    },
    records: { y_artist: [{ id: 710, name: 'y_artist', urls: [{ url: 'https://www.pixiv.net/users/610' }] }] },
    wikis: { 710: html() },
    pixivWorks: { 61: 611, 62: 611 },
    pixivUsers: { 610: 'pixiv_a', 611: 'pixiv_b' },
  }));
  const { artist } = await f.seed({ artist: { 'yande.re 71 artist.jpg': A, 'yande.re 72 artist.jpg': B } });
  await f.run();
  assert.deepEqual(accounts(f, artist), [['P', '611', 'auto'], ['Y', '710', 'auto']]);
  assert.deepEqual(pixivCandidates(f), ['610']);
  assert.ok(f.requests.includes('/artist/show/710'));
  assert.ok(f.requests.includes('/ajax/user/610?full=1'));
});

test('1098 C28-02 an existing conflict candidate keeps this round verified external links', async (t) => {
  const f = await fixture(t, station({
    posts: { 71: { tag: 'y_artist', source: 'https://www.pixiv.net/artworks/61' }, 72: { tag: 'y_artist' } },
    records: { y_artist: [{ id: 710, name: 'y_artist', urls: [{ url: 'https://www.pixiv.net/users/610' }] }] },
    wikis: { 710: html('https://www.pixiv.net/users/611') },
    pixivWorks: { 61: 610 },
    pixivUsers: { 610: 'pixiv_a', 611: 'pixiv_b' },
  }));
  const { artist } = await f.seed({ artist: { 'yande.re 71 artist.jpg': A, 'yande.re 72 artist.jpg': B } });
  await f.run();
  assert.deepEqual(accounts(f, artist), [['Y', '710', 'auto']]);
  assert.deepEqual(f.candidates().filter(({ platform }) => platform === 'P')
    .map(({ account_uid, evidence }) => [account_uid, evidence.map(({ kind, url }) => [kind, url]).sort()])
    .sort(), [
    ['610', [['homepage_link', 'https://www.pixiv.net/users/610'], ['local_work_candidate', `${f.origin}/artworks/61`]].sort()],
    ['611', [['homepage_link', 'https://www.pixiv.net/users/611']]],
  ]);
});

test('1098 C28-04 a retryable D wiki failure is not masked by the artist page', async (t) => {
  let wikiCalls = 0;
  const base = station({
    posts: { 81: { tag: 'd_artist' }, 82: { tag: 'd_artist' } },
    records: { d_artist: [{ id: 810, name: 'd_artist', urls: [{ url: 'https://www.pixiv.net/users/610' }] }] },
    wikis: { 'd_artist': html('https://www.pixiv.net/artworks/61'), 810: html() },
    pixivWorks: { 61: 611 },
    pixivUsers: { 610: 'pixiv_a', 611: 'pixiv_b' },
  });
  let f;
  let artist;
  f = await fixture(t, (raw) => {
    const url = new URL(raw, 'http://localhost');
    if (url.pathname === '/wiki_pages/d_artist' && ++wikiCalls === 1) {
      return [503, {}, { 'retry-after': '30' }];
    }
    return base(raw);
  }, { wait: async () => {
    assert.equal(wikiCalls, 1);
    assert.deepEqual(accounts(f, artist), [['D', '810', 'auto']]);
  } });
  ({ artist } = await f.seed({ artist: { 'D_81 artist.jpg': A, 'D_82 artist.jpg': B } }));
  await f.run();
  assert.equal(wikiCalls, 2);
  assert.deepEqual(accounts(f, artist), [['D', '810', 'auto']]);
  assert.deepEqual(pixivCandidates(f), ['610', '611']);
  assert.ok(f.requests.includes('/artists/810'));
});

test('1098 C28-05 data-href is not an external link', async (t) => {
  const f = await fixture(t, station({
    posts: { 71: { tag: 'y_artist' }, 72: { tag: 'y_artist' } },
    records: { y_artist: [{ id: 710, name: 'y_artist', urls: [] }] },
    wikis: { 710: '<div data-href="https://www.pixiv.net/users/610">Text only</div>' },
    pixivUsers: { 610: 'pixiv_artist' },
  }));
  const { artist } = await f.seed({ artist: { 'yande.re 71 artist.jpg': A, 'yande.re 72 artist.jpg': B } });
  await f.run();
  assert.deepEqual(accounts(f, artist), [['Y', '710', 'auto']]);
  assert.deepEqual(f.candidates(), []);
  assert.equal(f.requests.includes('/ajax/user/610?full=1'), false);
});

async function assertNoPixivBindingFromWiki(t, wiki) {
  const f = await fixture(t, station({
    posts: { 71: { tag: 'y_artist' }, 72: { tag: 'y_artist' } },
    records: { y_artist: [{ id: 710, name: 'y_artist', urls: [] }] },
    wikis: { 710: wiki },
    pixivUsers: { 610: 'pixiv_artist' },
  }));
  const { artist } = await f.seed({ artist: { 'yande.re 71 artist.jpg': A, 'yande.re 72 artist.jpg': B } });
  await f.run();
  assert.deepEqual(accounts(f, artist), [['Y', '710', 'auto']]);
  assert.deepEqual(f.candidates(), []);
  assert.equal(f.requests.includes('/ajax/user/610?full=1'), false);
}

test('1098 C28-05 an anchor inside an HTML comment does not bind P', async (t) => {
  await assertNoPixivBindingFromWiki(
    t,
    '<!-- old profile: <a href="https://www.pixiv.net/users/610">former</a> -->',
  );
});

test('1098 C28-05 href text inside another attribute value does not bind P', async (t) => {
  await assertNoPixivBindingFromWiki(
    t,
    `<div title="see href='https://www.pixiv.net/users/610'">Text only</div>`,
  );
});

test('1098 C28-05 an escaped code block does not bind P', async (t) => {
  await assertNoPixivBindingFromWiki(
    t,
    '<pre>&lt;a href="https://www.pixiv.net/users/610"&gt;link&lt;/a&gt;</pre>',
  );
});

test('1098 C28-05 an unclosed anchor start tag does not bind P', async (t) => {
  await assertNoPixivBindingFromWiki(
    t,
    '<p>Profile</p><a href="https://www.pixiv.net/users/610"',
  );
});

test('1098 C28-06 a same-name record with another id does not supply links', async (t) => {
  const f = await fixture(t, station({
    posts: { 71: { tag: 'y_artist' }, 72: { tag: 'y_artist' } },
    records: { sample_artist: [{ id: 799, name: 'sample_artist', urls: [{ url: 'https://www.pixiv.net/users/610' }] }] },
    wikis: { 710: html() },
    pixivUsers: { 610: 'pixiv_artist' },
  }));
  const { artist } = await f.seed({ artist: { 'yande.re 71 artist.jpg': A, 'yande.re 72 artist.jpg': B } });
  writeBinding(f.repo, { artistId: artist, platform: 'Y', accountUid: '710', displayName: 'sample_artist' });
  await f.run();
  assert.deepEqual(accounts(f, artist), [['Y', '710', 'manual']]);
  assert.deepEqual(f.candidates(), []);
  assert.equal(f.requests.includes('/ajax/user/610?full=1'), false);
});

test('1098 C28-07 a bound Y record without local samples still discovers its Pixiv account', async (t) => {
  const f = await fixture(t, station({
    records: { sample_artist: [{ id: 710, name: 'sample_artist', urls: [{ url: 'https://www.pixiv.net/users/610' }] }] },
    wikis: { 710: html() },
    pixivUsers: { 610: 'pixiv_artist' },
  }));
  const identify = createIdentifyRoutes({ repo: f.repo, clientFor: f.clientFor })
    .find(({ path }) => path === '/api/identify');
  const created = await identify.handler({ body: { yTag: 'sample_artist', createArtist: true } });
  const artist = created.candidates[0].account.artist_id;
  assert.deepEqual(accounts(f, artist), [['Y', '710', 'manual']]);
  await f.run();
  assert.deepEqual(accounts(f, artist), [['P', '610', 'auto'], ['Y', '710', 'manual']]);
  assert.deepEqual(f.candidates(), []);
  assert.ok(f.requests.includes('/ajax/user/610?full=1'));
});

test('1098 C28-07 record links do not auto-bind a denied P candidate without local samples', async (t) => {
  const f = await fixture(t, station({
    records: { sample_artist: [{ id: 710, name: 'sample_artist', urls: [{ url: 'https://www.pixiv.net/users/610' }] }] },
    wikis: { 710: html() },
    pixivUsers: { 610: 'pixiv_artist' },
  }));
  const identify = createIdentifyRoutes({ repo: f.repo, clientFor: f.clientFor })
    .find(({ path }) => path === '/api/identify');
  const created = await identify.handler({ body: { yTag: 'sample_artist', createArtist: true } });
  const artist = created.candidates[0].account.artist_id;
  const queued = queueCandidate(f.repo, {
    artistId: artist,
    platform: 'P',
    accountUid: '610',
    displayName: 'pixiv_artist',
    evidence: [{ kind: 'homepage_link', url: 'https://www.pixiv.net/users/610' }],
  });
  denyCandidate(f.repo, queued.candidateId);

  await f.run();

  assert.deepEqual(accounts(f, artist), [['Y', '710', 'manual']]);
  assert.deepEqual(f.repo.listArtistCandidates(artist)
    .filter(({ platform }) => platform === 'P')
    .map(({ account_uid, status }) => [account_uid, status]), [['610', 'denied']]);
  assert.ok(f.requests.includes('/ajax/user/610?full=1'));
});

test('1098 C28-07 record links do not auto-bind after a manual P unbind without local samples', async (t) => {
  const f = await fixture(t, station({
    records: { sample_artist: [{ id: 710, name: 'sample_artist', urls: [{ url: 'https://www.pixiv.net/users/610' }] }] },
    wikis: { 710: html() },
    pixivUsers: { 610: 'pixiv_artist' },
  }));
  const identify = createIdentifyRoutes({ repo: f.repo, clientFor: f.clientFor })
    .find(({ path }) => path === '/api/identify');
  const created = await identify.handler({ body: { yTag: 'sample_artist', createArtist: true } });
  const artist = created.candidates[0].account.artist_id;
  const routes = createIdentityRoutes({ repo: f.repo });
  const added = routes.find(({ method, path }) => method === 'POST' && path === '/api/accounts')
    .handler({ body: { artistId: artist, platform: 'P', accountUid: '610' } });
  const removeAccount = routes.find(({ method }) => method === 'DELETE');
  assert.equal(removeAccount.handler({ params: { id: String(added.account.id) } }).removed, true);

  await f.run();

  assert.deepEqual(accounts(f, artist), [['Y', '710', 'manual']]);
  assert.deepEqual(f.repo.listArtistCandidates(artist)
    .filter(({ platform }) => platform === 'P')
    .map(({ account_uid, status }) => [account_uid, status]), [['610', 'pending']]);
});

test('1098 C28-07 work backlinks do not auto-bind a denied P candidate with local samples', async (t) => {
  const f = await fixture(t, station({
    posts: {
      71: { tag: 'sample_artist', source: 'https://www.pixiv.net/artworks/61' },
      72: { tag: 'sample_artist' },
    },
    records: { sample_artist: [{ id: 710, name: 'sample_artist', urls: [{ url: 'https://www.pixiv.net/users/610' }] }] },
    wikis: { 710: html() },
    pixivWorks: { 61: 610 },
    pixivUsers: { 610: 'pixiv_artist' },
  }));
  const { artist } = await f.seed({ artist: { 'yande.re 71 artist.jpg': A, 'yande.re 72 artist.jpg': B } });
  writeBinding(f.repo, { artistId: artist, platform: 'Y', accountUid: '710', displayName: 'sample_artist' });
  const queued = queueCandidate(f.repo, {
    artistId: artist,
    platform: 'P',
    accountUid: '610',
    displayName: 'pixiv_artist',
    evidence: [{ kind: 'homepage_link', url: 'https://www.pixiv.net/users/610' }],
  });
  denyCandidate(f.repo, queued.candidateId);

  await f.run();

  assert.deepEqual(accounts(f, artist), [['Y', '710', 'manual']]);
  assert.deepEqual(f.repo.listArtistCandidates(artist)
    .filter(({ platform }) => platform === 'P')
    .map(({ account_uid, status }) => [account_uid, status]), [['610', 'denied']]);
  assert.ok(f.requests.includes('/ajax/user/610?full=1'));
});

test('1098 C28-08 a pending same-account candidate keeps its evidence when auto-bound', async (t) => {
  const f = await fixture(t, station({
    records: { sample_artist: [{ id: 710, name: 'sample_artist', urls: [{ url: 'https://www.pixiv.net/users/610' }] }] },
    wikis: { 710: html() },
    pixivUsers: { 610: 'pixiv_artist' },
  }));
  const identify = createIdentifyRoutes({ repo: f.repo, clientFor: f.clientFor })
    .find(({ path }) => path === '/api/identify');
  const created = await identify.handler({ body: { yTag: 'sample_artist', createArtist: true } });
  const artist = created.candidates[0].account.artist_id;
  queueCandidate(f.repo, {
    artistId: artist,
    platform: 'P',
    accountUid: '610',
    displayName: 'pixiv_artist',
    evidence: [{ kind: 'cross_link', url: 'https://www.pixiv.net/artworks/61' }],
  });

  await f.run();

  assert.deepEqual(accounts(f, artist), [['P', '610', 'auto'], ['Y', '710', 'manual']]);
  assert.deepEqual(f.repo.listAccounts(artist).find(({ platform }) => platform === 'P')
    .bindingEvidence.map(({ kind, url }) => [kind, url]).sort(), [
    ['cross_link', 'https://www.pixiv.net/artworks/61'],
    ['homepage_link', 'https://www.pixiv.net/users/610'],
  ]);
  assert.deepEqual(f.repo.listArtistCandidates(artist)
    .filter(({ platform }) => platform === 'P')
    .map(({ account_uid, status }) => [account_uid, status]), [['610', 'confirmed']]);
});

test('1098 C28-09 a denied other account does not block the only verified account', async (t) => {
  const f = await fixture(t, station({
    records: { sample_artist: [{ id: 710, name: 'sample_artist', urls: [{ url: 'https://www.pixiv.net/users/610' }] }] },
    wikis: { 710: html() },
    pixivUsers: { 610: 'pixiv_artist', 611: 'other_artist' },
  }));
  const identify = createIdentifyRoutes({ repo: f.repo, clientFor: f.clientFor })
    .find(({ path }) => path === '/api/identify');
  const created = await identify.handler({ body: { yTag: 'sample_artist', createArtist: true } });
  const artist = created.candidates[0].account.artist_id;
  const queued = queueCandidate(f.repo, {
    artistId: artist,
    platform: 'P',
    accountUid: '611',
    displayName: 'other_artist',
    evidence: [{ kind: 'homepage_link', url: 'https://www.pixiv.net/users/611' }],
  });
  denyCandidate(f.repo, queued.candidateId);

  await f.run();

  assert.deepEqual(accounts(f, artist), [['P', '610', 'auto'], ['Y', '710', 'manual']]);
  assert.deepEqual(f.repo.listArtistCandidates(artist)
    .filter(({ platform }) => platform === 'P')
    .map(({ account_uid, status }) => [account_uid, status]), [['611', 'denied']]);
  assert.ok(f.requests.includes('/ajax/user/610?full=1'));
});
