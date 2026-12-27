import assert from 'node:assert/strict';
import test from 'node:test';
import { listArtistPanel } from '../../../src/server/artist-panel/query.js';
import { createIdentityRoutes } from '../../../src/server/identity/routes.js';
import { writeBinding } from '../../../src/server/identity/binding.js';
import { A, B } from '../library/_fixture.js';
import { fixture as baseFixture } from './_startup-source-discovery-fixture.mjs';

const fixture = (t, respond, options = {}) => baseFixture(t, respond, { artistLinks: true, ...options });

const accounts = (f, artist) => f.repo.listAccounts(artist)
  .map(({ platform, accountUid, binding_origin }) => [platform, accountUid, binding_origin]).sort();
const html = (...urls) => `<html><body>${urls.map((url) => `<a href="${url}">link</a>`).join('')}</body></html>`;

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

test('1098 Y artist.json urls and wiki links bind the unique Pixiv account', async (t) => {
  const f = await fixture(t, station({
    posts: { 71: { tag: 'y_artist' }, 72: { tag: 'y_artist' } },
    records: { y_artist: [{ id: 710, name: 'y_artist', urls: [{ url: 'https://www.pixiv.net/users/610' }] }] },
    wikis: { 710: html('https://twitter.com/elsewhere', 'https://www.pixiv.net/artworks/61') },
    pixivWorks: { 61: 610 },
    pixivUsers: { 610: 'pixiv_artist' },
  }));
  const { artist } = await f.seed({ artist: { 'yande.re 71 artist.jpg': A, 'yande.re 72 artist.jpg': B } });
  await f.run();
  assert.deepEqual(accounts(f, artist), [['P', '610', 'auto'], ['TWITTER', 'elsewhere', 'auto'], ['Y', '710', 'auto']]);
  assert.deepEqual(f.candidates(), []);
  assert.ok(f.requests.includes('/artist/show/710'));
  assert.ok(f.requests.includes('/ajax/user/610?full=1'));
  assert.ok(f.requests.includes('/ajax/illust/61'));
});

test('1098 conflicting artist record and wiki Pixiv links stay candidates', async (t) => {
  const f = await fixture(t, station({
    posts: { 71: { tag: 'y_artist' }, 72: { tag: 'y_artist' } },
    records: { y_artist: [{ id: 710, name: 'y_artist', urls: [{ url: 'https://www.pixiv.net/users/610' }] }] },
    wikis: { 710: html('https://www.pixiv.net/artworks/61') },
    pixivWorks: { 61: 611 },
    pixivUsers: { 610: 'pixiv_a', 611: 'pixiv_b' },
  }));
  const { artist } = await f.seed({ artist: { 'yande.re 71 artist.jpg': A, 'yande.re 72 artist.jpg': B } });
  await f.run();
  assert.deepEqual(accounts(f, artist), [['Y', '710', 'auto']]);
  assert.deepEqual(f.candidates().filter(({ platform }) => platform === 'P')
    .map(({ account_uid }) => account_uid).sort(), ['610', '611']);
});

test('1098 a work source backlink conflicting with artist links blocks the auto bind', async (t) => {
  const f = await fixture(t, station({
    posts: {
      71: { tag: 'y_artist', source: 'https://www.pixiv.net/artworks/61' },
      72: { tag: 'y_artist' },
    },
    records: { y_artist: [{ id: 710, name: 'y_artist', urls: [{ url: 'https://www.pixiv.net/users/611' }] }] },
    wikis: { 710: html() },
    pixivWorks: { 61: 610 },
    pixivUsers: { 610: 'pixiv_a', 611: 'pixiv_b' },
  }));
  const { artist } = await f.seed({ artist: { 'yande.re 71 artist.jpg': A, 'yande.re 72 artist.jpg': B } });
  await f.run();
  assert.deepEqual(accounts(f, artist), [['Y', '710', 'auto']]);
  assert.deepEqual(f.candidates().filter(({ platform }) => platform === 'P')
    .map(({ account_uid }) => account_uid).sort(), ['610', '611']);
});

test('1098 a work source backlink agreeing with artist links confirms the same account', async (t) => {
  const f = await fixture(t, station({
    posts: {
      71: { tag: 'y_artist', source: 'https://www.pixiv.net/artworks/61' },
      72: { tag: 'y_artist' },
    },
    records: { y_artist: [{ id: 710, name: 'y_artist', urls: [{ url: 'https://www.pixiv.net/users/610' }] }] },
    wikis: { 710: html() },
    pixivWorks: { 61: 610 },
    pixivUsers: { 610: 'pixiv_artist' },
  }));
  const { artist } = await f.seed({ artist: { 'yande.re 71 artist.jpg': A, 'yande.re 72 artist.jpg': B } });
  await f.run();
  assert.deepEqual(accounts(f, artist), [['P', '610', 'auto'], ['Y', '710', 'auto']]);
  assert.deepEqual(f.candidates().filter(({ platform }) => platform === 'P'), []);
});

test('1098 D artist record urls and wiki links bind the unique Pixiv account', async (t) => {
  const f = await fixture(t, station({
    posts: { 81: { tag: 'd_artist' }, 82: { tag: 'd_artist' } },
    records: { d_artist: [{ id: 810, name: 'd_artist', urls: [{ url: 'https://www.pixiv.net/users/610' }] }] },
    wikis: { d_artist: html('https://www.pixiv.net/artworks/61') },
    pixivWorks: { 61: 610 },
    pixivUsers: { 610: 'pixiv_artist' },
  }));
  const { artist } = await f.seed({ artist: { 'D_81 artist.jpg': A, 'D_82 artist.jpg': B } });
  await f.run();
  assert.deepEqual(accounts(f, artist), [['D', '810', 'auto'], ['P', '610', 'auto']]);
  assert.deepEqual(f.candidates(), []);
  assert.ok(f.requests.includes('/wiki_pages/d_artist'));
});

test('1098 a manual Pixiv unbind suppresses the artist-link auto bind but keeps the candidate', async (t) => {
  const f = await fixture(t, station({
    posts: { 71: { tag: 'y_artist' }, 72: { tag: 'y_artist' } },
    records: { y_artist: [{ id: 710, name: 'y_artist', urls: [{ url: 'https://www.pixiv.net/users/610' }] }] },
    wikis: { 710: html() },
    pixivUsers: { 610: 'pixiv_artist' },
  }));
  const { artist } = await f.seed({ artist: { 'yande.re 71 artist.jpg': A, 'yande.re 72 artist.jpg': B } });
  const { account } = writeBinding(f.repo, { artistId: artist, platform: 'P', accountUid: '610' });
  const remove = createIdentityRoutes({ repo: f.repo }).find(({ method }) => method === 'DELETE');
  assert.equal(remove.handler({ params: { id: String(account.id) } }).removed, true);
  await f.run();
  assert.deepEqual(accounts(f, artist), [['Y', '710', 'auto']]);
  assert.deepEqual(f.candidates().filter(({ platform }) => platform === 'P')
    .map(({ account_uid }) => account_uid), ['610']);
});

test('1098 an already bound Pixiv account is not replaced by a different artist link', async (t) => {
  const f = await fixture(t, station({
    posts: { 71: { tag: 'y_artist' }, 72: { tag: 'y_artist' } },
    records: { y_artist: [{ id: 710, name: 'y_artist', urls: [{ url: 'https://www.pixiv.net/users/611' }] }] },
    wikis: { 710: html() },
    pixivUsers: { 610: 'pixiv_a', 611: 'pixiv_b' },
  }));
  const { artist } = await f.seed({ artist: { 'yande.re 71 artist.jpg': A, 'yande.re 72 artist.jpg': B } });
  writeBinding(f.repo, { artistId: artist, platform: 'P', accountUid: '610' });
  await f.run();
  assert.deepEqual(accounts(f, artist), [['P', '610', 'manual'], ['Y', '710', 'auto']]);
  assert.deepEqual(f.candidates().filter(({ platform }) => platform === 'P'), []);
});

test('1098 a missing wiki page does not discard artist.json Pixiv links', async (t) => {
  const f = await fixture(t, station({
    posts: { 71: { tag: 'y_artist' }, 72: { tag: 'y_artist' } },
    records: { y_artist: [{ id: 710, name: 'y_artist', urls: [{ url: 'https://www.pixiv.net/users/610' }] }] },
    pixivUsers: { 610: 'pixiv_artist' },
  }));
  const { artist } = await f.seed({ artist: { 'yande.re 71 artist.jpg': A, 'yande.re 72 artist.jpg': B } });
  await f.run();
  assert.deepEqual(accounts(f, artist), [['P', '610', 'auto'], ['Y', '710', 'auto']]);
});

test('1098 a Pixiv work link in the wiki resolves the account owner', async (t) => {
  const f = await fixture(t, station({
    posts: { 71: { tag: 'y_artist' }, 72: { tag: 'y_artist' } },
    records: { y_artist: [{ id: 710, name: 'y_artist', urls: [{ url: 'https://twitter.com/elsewhere' }] }] },
    wikis: { 710: html('https://www.pixiv.net/artworks/61') },
    pixivWorks: { 61: 610 },
    pixivUsers: { 610: 'pixiv_artist' },
  }));
  const { artist } = await f.seed({ artist: { 'yande.re 71 artist.jpg': A, 'yande.re 72 artist.jpg': B } });
  await f.run();
  assert.deepEqual(accounts(f, artist), [['P', '610', 'auto'], ['TWITTER', 'elsewhere', 'auto'], ['Y', '710', 'auto']]);
});

test('1098 a retrying work backlink defers the artist-link auto bind to the next round', async (t) => {
  let f;
  let artist;
  let illustCalls = 0;
  const base = station({
    posts: {
      71: { tag: 'y_artist', source: 'https://www.pixiv.net/artworks/61' },
      72: { tag: 'y_artist' },
    },
    records: { y_artist: [{ id: 710, name: 'y_artist', urls: [{ url: 'https://www.pixiv.net/users/610' }] }] },
    wikis: { 710: html() },
    pixivWorks: { 61: 611 },
    pixivUsers: { 610: 'pixiv_a', 611: 'pixiv_b' },
  });
  f = await fixture(t, (raw) => {
    const url = new URL(raw, 'http://localhost');
    if (url.pathname === '/ajax/illust/61' && ++illustCalls === 1) return [503, {}];
    return base(raw);
  }, { wait: async () => {
    assert.equal(illustCalls, 1);
    assert.deepEqual(accounts(f, artist), [['Y', '710', 'auto']]);
    assert.deepEqual(f.repo.listArtistCandidates(artist).filter(({ platform }) => platform === 'P')
      .map(({ account_uid }) => account_uid), ['610']);
  } });
  ({ artist } = await f.seed({ artist: { 'yande.re 71 artist.jpg': A, 'yande.re 72 artist.jpg': B } }));
  await f.run();
  assert.equal(illustCalls, 2);
  assert.deepEqual(accounts(f, artist), [['Y', '710', 'auto']]);
  assert.deepEqual(f.candidates().filter(({ platform }) => platform === 'P')
    .map(({ account_uid }) => account_uid).sort(), ['610', '611']);
});

test('1098 conflicting artist-record and wiki links keep their extracted evidence on candidates', async (t) => {
  const f = await fixture(t, station({
    posts: { 71: { tag: 'y_artist' }, 72: { tag: 'y_artist' } },
    records: { y_artist: [{ id: 710, name: 'y_artist', urls: [{ url: 'https://www.pixiv.net/users/610' }] }] },
    wikis: { 710: html('https://www.pixiv.net/artworks/61') },
    pixivWorks: { 61: 611 },
    pixivUsers: { 610: 'pixiv_a', 611: 'pixiv_b' },
  }));
  const { artist } = await f.seed({ artist: { 'yande.re 71 artist.jpg': A, 'yande.re 72 artist.jpg': B } });
  await f.run();
  assert.deepEqual(accounts(f, artist), [['Y', '710', 'auto']]);
  assert.deepEqual(f.candidates().filter(({ platform }) => platform === 'P')
    .map(({ account_uid, evidence }) => [account_uid, evidence.map(({ kind, url }) => [kind, url])])
    .sort(), [
    ['610', [['homepage_link', 'https://www.pixiv.net/users/610']]],
    ['611', [['cross_link', 'https://www.pixiv.net/artworks/61']]],
  ]);
});

test('1098 verified Wiki artworks count per UID, duplicate backlink PID counts once', async t => {
  const f = await fixture(t, station({
    posts: { 71: { tag: 'y_artist', source: 'https://www.pixiv.net/artworks/63' }, 72: { tag: 'y_artist' } },
    records: { y_artist: [{ id: 710, name: 'y_artist' }] },
    wikis: { 710: html(...[61, 62, 63].map(id => 'https://www.pixiv.net/artworks/' + id)) },
    pixivWorks: { 61: 610, 62: 610, 63: 611 },
  }));
  const { artist } = await f.seed({ artist: { 'yande.re 71 artist.jpg': A, 'yande.re 72 artist.jpg': B } });
  await f.run();
  assert.deepEqual(accounts(f, artist), [['P', '610', 'auto'], ['Y', '710', 'auto']]);
  const panel = listArtistPanel(f.repo, { platformBaseUrl: 'https://www.pixiv.net' });
  assert.equal(panel.artists[0].accounts.find(a => a.platform === 'P').homepageUrl,
    'https://www.pixiv.net/users/610');
  assert.deepEqual(f.candidates().map(row => row.account_uid), ['611']);
});

test('1098 two profile leads and four local works bind both UIDs on first discovery', async t => {
  const f = await fixture(t, station({
    records: { y_artist: [{ id: 710, name: 'y_artist' }] },
    wikis: { 710: html('https://www.pixiv.net/users/610', 'https://www.pixiv.net/users/611') },
    pixivWorks: { 61: 610, 62: 610, 63: 611, 64: 611 },
    pixivUsers: { 610: 'p_one', 611: 'p_two' },
  }));
  const { artist } = await f.seed({ artist: {
    '61 p0 artist.jpg': A, '62 p0 artist.jpg': B,
    '63 p0 artist.jpg': Buffer.concat([A, B]), '64 p0 artist.jpg': Buffer.concat([B, A]),
  } });
  writeBinding(f.repo, { artistId: artist, platform: 'Y', accountUid: '710', displayName: 'y_artist' });
  await f.run();
  assert.deepEqual(accounts(f, artist), [['P', '610', 'auto'], ['P', '611', 'auto'], ['Y', '710', 'manual']]);
  assert.deepEqual(f.candidates(), []);
});
