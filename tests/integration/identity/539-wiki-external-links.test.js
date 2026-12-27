import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createProfileCache } from '../../../src/server/identity/profile-cache.js';
import { createPlatformAccess, createPlatformClientFactory } from '../../../src/server/wiring/platform-clients.js';
import { createGalleryAccounts } from '../../../src/server/platform/accounts/gallery-accounts.js';
import { profileRequester } from '../../../src/server/wiring/startup-identity.js';
import { fixture } from './_startup-source-discovery-fixture.mjs';
import { A, B } from '../library/_fixture.js';

const html = (...urls) => `<html><body>${urls.map(url => `<a href="${url}">link</a>`).join('')}</body></html>`;

test('539 all artist_profile sources (Y/D/S/EX/G/R34) persist uncollected external links without polluting account', async t => {
  const db = openDatabase(':memory:');
  t.after(() => db.close());
  migrate(db);
  createPlatformAccess(db, { credentialKey: 'fixture' });
  const galleryPool = createGalleryAccounts(db, 'fixture', async () => 'valid');
  for (const platform of ['G', 'R34']) galleryPool.save({ platform, accountUid: '42', credential: 'key' });
  db.exec(`UPDATE source_adapter SET target_domain = 'https://yande.re' WHERE source = 'Y';
    INSERT INTO source_adapter (source, state, target_domain) VALUES ('EX', 'active', 'https://ex.booru.org');
    INSERT INTO artist_name (artist_id, name) VALUES (1, 'art');`);

  const repo = createIdentityRepository(db);
  const clients = createPlatformClientFactory(db, async function* ({ url }) {
    const parsed = new URL(url);
    if (parsed.hostname === 'gelbooru.com') {
      yield { id: 101, tags_artist: 'art', source: 'https://x.com/art/status/1', file_url: 'https://cdn.test/101.jpg' };
      yield { id: 102, tags_artist: 'art', source: 'https://art.fanbox.cc/posts/999', file_url: 'https://cdn.test/102.jpg' };
      return;
    }
    if (parsed.hostname === 'rule34.xxx') {
      yield { id: 201, tags_artist: 'art', source: 'https://ci-en.dlsite.com/creator/77', file_url: 'https://cdn.test/201.jpg' };
    }
  }, galleryPool);

  const request = profileRequester(clients, async raw => {
    const u = new URL(raw);
    if (u.hostname === 'yande.re') {
      return {
        status: 200,
        body: JSON.stringify([{
          id: 10,
          name: 'art',
          urls: [
            'https://www.pixiv.net/users/111',
            'https://x.com/art',
            'https://Art.Fanbox.cc/',
            'https://fantia.jp/fanclubs/12345/',
            'https://www.patreon.com/art/',
            'https://gumroad.com/art',
            'https://afdian.com/a/art',
            'https://www.pixiv.net/fanbox/creator/12345',
            'https://yande.re/wiki/show?title=art',
          ],
        }]),
      };
    }
    if (u.pathname === '/artists.json') {
      return {
        status: 200,
        body: JSON.stringify([{
          id: 20,
          name: 'art',
          urls: [
            { url: 'https://twitter.com/art', is_active: true },
            { url: 'http://art.fanbox.cc', is_active: true },
            { url: 'https://fantia.jp/fanclubs/9', is_active: false },
            { url: 'https://skeb.jp/@off', is_active: false },
            { url: 'https://danbooru.donmai.us/wiki_pages/art', is_active: true },
          ],
          url_string: 'https://boosty.to/art\n-https://old.patreon.com/art',
        }]),
      };
    }
    if (u.hostname === 'www.sakugabooru.com') {
      return { status: 200, body: JSON.stringify([{ id: 30, name: 'art', urls: ['https://ko-fi.com/art'] }]) };
    }
    if (u.hostname === 'ex.booru.org') {
      return { status: 200, body: JSON.stringify([{ id: 40, name: 'art', urls: ['https://subscribestar.adult/art'] }]) };
    }
    return { status: 200, body: '[]' };
  });

  await repo.profiles(request, Infinity);

  assert.equal(repo.profileExternalLinks != null, true);
  assert.deepEqual(
    repo.profileExternalLinks.listByProfile('Y', '10').map(row => [row.normalized_url, row.host, row.is_active]),
    [
      ['https://afdian.com/a/art', 'afdian.com', 1],
      ['https://art.fanbox.cc', 'art.fanbox.cc', 1],
      ['https://fantia.jp/fanclubs/12345', 'fantia.jp', 1],
      ['https://gumroad.com/art', 'gumroad.com', 1],
      ['https://patreon.com/art', 'patreon.com', 1],
      ['https://pixiv.net/fanbox/creator/12345', 'pixiv.net', 1],
    ],
  );
  assert.deepEqual(
    repo.profileExternalLinks.listByProfile('D', '20').map(row => [row.normalized_url, row.is_active]),
    [
      ['https://art.fanbox.cc', 1],
      ['https://boosty.to/art', 1],
      ['https://fantia.jp/fanclubs/9', 0],
      ['https://old.patreon.com/art', 0],
    ],
  );
  assert.deepEqual(
    repo.profileExternalLinks.listByProfile('S', '30').map(row => row.normalized_url),
    ['https://ko-fi.com/art'],
  );
  assert.deepEqual(
    repo.profileExternalLinks.listByProfile('EX', '40').map(row => row.normalized_url),
    ['https://subscribestar.adult/art'],
  );
  assert.deepEqual(
    repo.profileExternalLinks.listByProfile('G', 'art').map(row => row.normalized_url),
    ['https://art.fanbox.cc/posts/999'],
  );
  assert.deepEqual(
    repo.profileExternalLinks.listByProfile('R34', 'art').map(row => row.normalized_url),
    ['https://ci-en.dlsite.com/creator/77'],
  );

  // Cross-site lookup by normalized URL and by parent host
  assert.deepEqual(
    repo.profileExternalLinks.findByUrl('http://art.fanbox.cc/').map(row => [row.site, row.uid, row.profile_name]),
    [['D', '20', 'art'], ['Y', '10', 'art']],
  );
  assert.deepEqual(
    repo.profileExternalLinks.listByHost('fanbox.cc').map(row => [row.site, row.uid, row.normalized_url]),
    [
      ['D', '20', 'https://art.fanbox.cc'],
      ['G', 'art', 'https://art.fanbox.cc/posts/999'],
      ['Y', '10', 'https://art.fanbox.cc'],
    ],
  );

  // Uncollected external sites never leak into account table
  assert.equal(db.prepare('SELECT count(*) AS n FROM account').get().n, 0);
  // Existing artist_profile_key contract stays intact
  assert.ok(db.prepare("SELECT 1 FROM artist_profile_key WHERE site='Y' AND uid='10' AND lookup IS NULL AND raw='https://Art.Fanbox.cc/'").get());
});

test('539 ywiki, dwiki and Pixiv profile pages persist uncollected external links without breaking auto-binding', async t => {
  const f = await fixture(t, raw => {
    const url = new URL(raw, 'http://localhost');
    if (url.pathname === '/post.json') {
      const id = Number(url.searchParams.get('tags').match(/\d+/)[0]);
      const tags = { y_artist: 'artist' };
      return [200, { posts: [{ id, tags }], tags }];
    }
    if (url.pathname.startsWith('/posts/')) {
      const id = Number(url.pathname.split('/').at(-1).split('.')[0]);
      return [200, { id, tag_string_artist: 'd_artist' }];
    }
    if (url.pathname === '/artist.json') {
      return [200, [{ id: 710, name: 'y_artist', urls: [{ url: 'https://www.pixiv.net/users/610' }] }]];
    }
    if (url.pathname === '/artists.json') {
      return [200, [{ id: 810, name: 'd_artist', urls: [{ url: 'https://www.pixiv.net/users/610' }] }]];
    }
    if (url.pathname === '/artist/show/710') {
      return [200, html(
        'https://ywiki-art.fanbox.cc/',
        'https://fantia.jp/fanclubs/555',
        'https://yande.re/post?tags=y_artist',
        'https://www.pixiv.net/artworks/61',
      ), { 'content-type': 'text/html' }];
    }
    if (url.pathname === '/wiki_pages/d_artist') {
      return [200, html(
        'https://www.patreon.com/dwiki_art',
        'https://afdian.com/a/dwiki_art',
        'https://danbooru.donmai.us/artists/810',
      ), { 'content-type': 'text/html' }];
    }
    if (url.pathname === '/ajax/illust/61') {
      return [200, { error: false, body: { id: 61, userId: 610, userName: 'p_artist' } }];
    }
    if (url.pathname === '/ajax/user/610') {
      return [200, {
        error: false,
        body: {
          userId: 610,
          name: 'p_artist',
          webpage: 'https://gumroad.com/p_art',
          social: { twitter: { url: 'https://x.com/p_art' } },
        },
      }];
    }
    return [404, {}];
  }, { artistLinks: true });

  const { artist } = await f.seed({
    artist: {
      'yande.re 71 artist.jpg': A,
      'yande.re 72 artist.jpg': B,
      'D_81 artist.jpg': A,
      'D_82 artist.jpg': B,
    },
  });
  await f.run();

  assert.deepEqual(
    f.repo.listAccounts(artist).map(row => [row.platform, row.account_uid]).sort(),
    [['D', '810'], ['P', '610'], ['TWITTER', 'p_art'], ['Y', '710']],
  );
  assert.deepEqual(
    f.repo.profileExternalLinks.listByProfile('Y', '710').map(row => [row.normalized_url, row.profile_name]),
    [
      ['https://fantia.jp/fanclubs/555', 'y_artist'],
      ['https://ywiki-art.fanbox.cc', 'y_artist'],
    ],
  );
  assert.deepEqual(
    f.repo.profileExternalLinks.listByProfile('D', '810').map(row => [row.normalized_url, row.profile_name]),
    [
      ['https://afdian.com/a/dwiki_art', 'd_artist'],
      ['https://patreon.com/dwiki_art', 'd_artist'],
    ],
  );
  assert.deepEqual(
    f.repo.profileExternalLinks.listByProfile('P', '610').map(row => [row.normalized_url, row.profile_name]),
    [['https://gumroad.com/p_art', 'p_artist']],
  );
});

test('539 external links persist across generation retirement, track inactive transitions, and reject malformed URLs', async t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  const load = createProfileCache(db);
  const reply = rows => ({ status: 200, body: JSON.stringify(rows) });

  await load(site => site === 'Y'
    ? reply([{
      id: 10,
      name: 'art',
      urls: ['https://art.fanbox.cc', 'https://www.patreon.com/art'],
    }])
    : reply([]), Infinity);

  db.exec("UPDATE artist_profile_sync SET refreshed = 0 WHERE site = 'Y'");

  await load(site => site === 'Y'
    ? reply([
      {
        id: 10,
        name: 'art',
        urls: [
          'https://fantia.jp/fanclubs/88',
          { url: 'https://www.patreon.com/art', is_active: false },
          'mailto:artist@example.com',
          'javascript:alert(1)',
          'https://user:pass@fanbox.cc/secret',
          'https://bad.example/%ZZ',
          '/relative/path',
        ],
      },
      {
        id: 11,
        name: 'art_alias',
        alias_id: 10,
        urls: ['https://afdian.com/a/art_alias'],
      },
    ])
    : reply([]), Infinity);

  // Old generation in artist_profile_key is retired, but external links stay persisted
  assert.equal(db.prepare("SELECT count(*) AS n FROM artist_profile_key WHERE site='Y' AND generation=1").get().n, 0);
  const rows = db.prepare(
    "SELECT normalized_url, is_active, profile_name FROM artist_profile_external_link WHERE site='Y' AND uid='10' ORDER BY normalized_url",
  ).all();
  assert.deepEqual(
    rows.map(row => [row.normalized_url, row.is_active, row.profile_name]),
    [
      ['https://afdian.com/a/art_alias', 1, ''],
      ['https://art.fanbox.cc', 1, 'art'],
      ['https://fantia.jp/fanclubs/88', 1, 'art'],
      ['https://patreon.com/art', 0, 'art'],
    ],
  );
});
