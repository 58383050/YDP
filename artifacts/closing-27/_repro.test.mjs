import assert from 'node:assert/strict';
import test from 'node:test';
import { A, B } from '../../tests/integration/library/_fixture.js';
import { fixture } from '../../tests/integration/identity/_startup-source-discovery-fixture.mjs';

function respond(raw) {
  const url = new URL(raw, 'http://localhost');
  if (url.pathname.startsWith('/posts/')) {
    const id = url.pathname.split('/')[2].replace('.json', '');
    return [200, { id: Number(id), tag_string_artist: '2gong_(9ujin_)', source: null }];
  }
  if (url.pathname === '/artists.json') return [200, [{ id: 237869, name: '2gong_(9ujin_)' }]];
  if (url.pathname === '/post.json') {
    const id = url.searchParams.get('tags').slice(3);
    return [200, { posts: [{ id: Number(id), tags: '2gong_(9ujin_)', source: null }], tags: { '2gong_(9ujin_)': 'artist' } }];
  }
  if (url.pathname === '/artist.json') return [200, [{ id: 40375, name: '2gong_(9ujin_)' }]];
  if (url.pathname.startsWith('/ajax/illust/')) return [200, { error: false, body: { id: 137125764, userId: 12345 } }];
  assert.fail(raw);
}

for (const noPixiv of [true, false]) {
  test(`repro noPixiv=${noPixiv}`, async (t) => {
    const f = await fixture(t, respond, {
      noPixiv,
      wait: async () => { throw new Error('stop-after-first-pass'); },
    });
    const seeded = await f.seed({ '2gong_(9ujin_)': {
      '137125764 p0 2gong_(9ujin_).png': A,
      'D_10704654 2gong_(9ujin_).png': A,
      'D_10704709 2gong_(9ujin_).png': B,
      'yande.re 1105060 2gong_(9ujin_).jpg': A,
      'yande.re 1228113 2gong_(9ujin_).jpg': B,
    } });
    const artist = seeded['2gong_(9ujin_)'];
    await f.run().catch((err) => console.log('run stopped:', err.message));
    console.log('noPixiv', noPixiv, 'status', f.repo.getArtist(artist).status,
      'accounts', f.repo.listAccounts(artist).map((a) => [a.platform, a.accountUid]),
      'candidates', f.candidates().map((c) => [c.platform, c.account_uid, c.status]),
      'requests', f.requests);
  });
}
