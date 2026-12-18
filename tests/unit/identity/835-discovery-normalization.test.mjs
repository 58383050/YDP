import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveIdentifyInput } from '../../../src/server/identity/input-resolve.js';
import { danbooruArtistNames, resolveWorkArtist } from '../../../src/server/identity/work-artist.js';
import { confirmedPixivWork, pixivShortLinkOf } from '../../../src/server/platform/source-url.js';
import { createDiscoveryRequests } from '../../../src/server/identity/discovery-requests.js';
import { independentWorkCount } from '../../../src/server/identity/cross-source-evidence.js';

test('835 pure normalization keeps credit order and requires a final direct Pixiv work', () => {
  assert.deepEqual(danbooruArtistNames(' z  a\nz\tA '), ['z', 'a', 'A']);
  assert.deepEqual(danbooruArtistNames(undefined), []);
  const lead = pixivShortLinkOf('//www.pixiv.net/i/42');
  assert.deepEqual(confirmedPixivWork(lead, 'https://pixiv.net/en/artworks/42'), { source: 'P', workId: '42' });
  for (const url of [lead.url, 'https://pixiv.net/artworks/43', 'https://pixiv.net.example/artworks/42']) {
    assert.equal(confirmedPixivWork(lead, url), null);
  }
});

test('835 a Pixiv short link cannot nominate another PID, site, or account after redirect', async () => {
  const calls = [];
  const clientFor = source => {
    calls.push(source);
    return null;
  };
  for (const finalUrl of ['https://www.pixiv.net/artworks/8', 'https://yande.re/post/show/7', 'https://www.pixiv.net/users/7']) {
    const result = await resolveIdentifyInput({ url: 'https://www.pixiv.net/i/7' }, {
      clientFor, fetchGet: async () => ({ ok: true, status: 200, finalUrl, headers: { accountUid: '' } }),
    });
    assert.equal(result.outcome, 'uncertain');
  }
  assert.deepEqual(calls, []);
});

test('835 repeated D credits resolve once, distinct names remain ambiguous', async () => {
  const calls = [];
  let artistTag = ' A_b\tA_b  ';
  const clientFor = () => ({
    origin: 'https://danbooru.donmai.us',
    fetchPost: async () => ({ ok: true, work: { artistTag } }),
    fetchArtist: async name => {
      calls.push(name);
      return { ok: true, artist: { id: 7, name } };
    },
  });
  const input = { source: 'D', workId: '5', clientFor };
  const found = await resolveIdentifyInput({ did: '5' }, { clientFor });
  assert.deepEqual(calls, ['A_b']);
  assert.equal(found.candidates[0].accountUid, '7');
  assert.deepEqual(await resolveWorkArtist(input), { ok: true, name: 'A_b' });
  artistTag += 'a_b';
  assert.equal((await resolveWorkArtist(input)).reason, 'artist_uncertain');
});

test('835 one visit coalesces short links and UID checks, retry opens fresh evidence', async () => {
  let links = 0;
  let users = 0;
  const visit = createDiscoveryRequests({
    readPixivLink: async () => ({ retry: ++links === 1 }),
    verifyPixivAccount: async uid => ({ ok: true, uid, name: String(++users) }),
    waitForRetry: async (_, site) => assert.equal(site, 'P'),
  });
  const current = () => true;
  const first = visit(1, current);
  const url = 'https://www.pixiv.net/i/7';
  const replies = await Promise.all([first.readPixivLink(url), first.readPixivLink(url)]);
  assert.deepEqual(replies.map(r => r.retry), [true, true]);
  await Promise.all([first.verifyPixivAccount('7', current), first.verifyPixivAccount('7', current)]);
  assert.equal(users, 1);
  await first.waitForRetry(1);
  assert.equal((await visit(1, current).readPixivLink(url)).retry, false);
  assert.equal(links, 2);
});

test('835 shared source PID and shared bytes join transitively across different targets', () => {
  const pair = (source, id, contentKey, target) => ({ anchor: { source, id, contentKey }, target: { id: target } });
  assert.equal(independentWorkCount([
    pair('Y', '1', 'a', '7'), pair('Y', '1', 'b', '8'), pair('D', '2', 'b', '9'),
    pair('D', '1', 'c', '10'),
  ]), 2);
});
