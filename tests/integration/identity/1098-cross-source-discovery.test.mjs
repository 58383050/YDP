import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import test from 'node:test';
import sharp from 'sharp';
import { contentKeyOfBytes } from '../../../src/server/library/content-key.js';
import { createDefaultSources } from '../../../src/server/misc-search/sources.js';
import { writeBinding } from '../../../src/server/identity/binding.js';
import { resolveIdentifyInput } from '../../../src/server/identity/input-resolve.js';
import { httpGet } from '../../../src/server/platform/http-get.js';
import { listenFree } from '../_listen.js';
import { A, B } from '../library/_fixture.js';
import { fixture } from './_startup-source-discovery-fixture.mjs';

const pixivFiles = { '61 p0 artist.jpg': A, '62 p0 artist.jpg': B };
const pixivLink = (id) => `https://www.pixiv.net/artworks/${id}`;
const yPost = (id, source, extra) => ({ id, source, tags: 'y_artist', ...extra });
const yBody = (...posts) => [200, { posts, tags: { y_artist: 'artist', other: 'artist' } }];
const accounts = (f, artist) => f.repo.listAccounts(artist)
  .map(({ platform, accountUid, binding_origin }) => [platform, accountUid, binding_origin]).sort();

function station(url, { search = () => [], posts = {}, pixivOwner = () => 610, dSources = {} } = {}) {
  const { pathname, searchParams } = new URL(url, 'http://localhost');
  const id = Number(pathname.split('/').at(-1).split('.')[0]);
  if (pathname.startsWith('/ajax/illust/')) {
    return [200, { error: false, body: { id, userId: pixivOwner(id), userName: 'same name' } }];
  }
  if (pathname === '/post.json') {
    const tags = searchParams.get('tags');
    if (tags.startsWith('source:')) return yBody(...search(Number(tags.match(/\d+/)[0])));
    const post = posts[Number(tags.slice(3))];
    return post ? yBody(post) : yBody();
  }
  if (pathname === '/artist.json') {
    const name = searchParams.get('name');
    return [200, [{ id: name === 'other' ? 711 : 710, name }]];
  }
  if (pathname.startsWith('/posts/')) return [200, { id, source: dSources[id], tag_string_artist: 'd_artist' }];
  if (pathname === '/artists.json') return [200, [{ id: 810, name: 'd_artist' }]];
  throw new Error(`Unexpected request ${url}`);
}

test('1098 Pixiv-only startup matches parsed source PIDs before searching images', async (t) => {
  const posts = { 71: yPost(71, pixivLink(61)), 72: yPost(72, 'https://i.pximg.net/img-original/img/2020/01/01/00/00/00/62_p0.png') };
  const f = await fixture(t, (url) => station(url, {
    posts,
    search: (id) => [yPost(77, pixivLink(6100 + id)), posts[id + 10]],
  }), { crossSource: true, searchYandeImages: async () => assert.fail('verified backlinks must bypass reverse search') });
  const { artist } = await f.seed({ artist: pixivFiles });
  await f.run();
  assert.deepEqual(accounts(f, artist), [['P', '610', 'auto'], ['Y', '710', 'auto']]);
  assert.deepEqual(f.candidates(), []);
  assert.ok(!f.requests.some((url) => new URL(url, 'http://localhost').searchParams.get('tags') === 'id:77'));
});

const reverseSearchCases = {
  verified: { secondTags: 'y_artist', bindsY: true },
  'different-image': { secondTags: 'y_artist', bindsY: false },
  // 两件作品首署同为 y_artist，第二作者 other 只是参与署名，不构成第二账号候选。
  'coauthor-second': { secondTags: 'y_artist other', bindsY: true },
  // 两件作品首署不同：y_artist 与 other 各有一件，证据不足，均留待确认。
  'first-author-different': { secondTags: 'other y_artist', bindsY: false, candidateUids: ['710', '711'] },
};
for (const [name, { secondTags, bindsY, candidateUids = ['710'] }] of Object.entries(reverseSearchCases)) {
  test(`1098 reverse-search hits require image and Y author verification (${name})`, async (t) => {
    const posts = {
      71: yPost(71, null, { md5: contentKeyOfBytes(A) }),
      72: yPost(72, null, { md5: contentKeyOfBytes(B), ...(secondTags !== 'y_artist' && { tags: secondTags }) }),
      77: yPost(77, null, { md5: contentKeyOfBytes(Buffer.from('different')) }),
    };
    const submissions = [];
    const f = await fixture(t, (url) => station(url, { posts }), {
      crossSource: true,
      searchYandeImages: async ({ relPath }) => {
        submissions.push(relPath);
        return [relPath.includes('61 p0') ? '71' : name === 'different-image' ? '77' : '72'];
      },
    });
    const { artist } = await f.seed({ artist: pixivFiles });
    await f.run();
    assert.equal(submissions.length, 2);
    assert.deepEqual(accounts(f, artist),
      bindsY ? [['P', '610', 'auto'], ['Y', '710', 'auto']] : [['P', '610', 'auto']]);
    assert.deepEqual(f.candidates().filter(({ platform }) => platform === 'Y')
      .map(({ account_uid }) => account_uid).sort(), bindsY ? [] : candidateUids);
    // 非首位参与作者 other 在任何情况下都不得被自动绑定。
    assert.deepEqual(f.repo.listAccountsByPlatformUid('Y', '711'), []);
    if (bindsY) {
      const y = f.repo.listAccounts(artist).find(({ platform }) => platform === 'Y');
      assert.deepEqual(y.bindingEvidence.filter((item) => item.kind === 'local_work_author')
        .map((item) => item.workId).sort(), ['61', '62']);
    }
  });
}

test('1098 a single verified Y hit cannot auto-bind without a second independent work', async (t) => {
  const posts = { 71: yPost(71, null, { md5: contentKeyOfBytes(A) }) };
  const f = await fixture(t, (url) => station(url, { posts }), {
    crossSource: true,
    searchYandeImages: async () => ['71'],
  });
  const { artist } = await f.seed({ artist: pixivFiles });
  await f.run();
  assert.deepEqual(accounts(f, artist), [['P', '610', 'auto']]);
  assert.deepEqual(f.candidates().filter(({ platform }) => platform === 'Y')
    .map(({ account_uid }) => account_uid), ['710']);
});

for (const [name, links] of Object.entries({ same: [61, 62], single: [61], duplicate: [61, 61], conflict: [61, 62, 63] })) {
  test(`1098 Y/D backlinks with ${name} Pixiv evidence`, async (t) => {
    const f = await fixture(t, (url) => station(url, {
      posts: { 71: yPost(71, pixivLink(links[0])) },
      dSources: { 81: links[1] && pixivLink(links[1]), 82: links[2] && pixivLink(links[2]) },
      pixivOwner: (id) => id === 63 ? 611 : 610,
    }));
    const { artist } = await f.seed({ artist: {
      'yande.re 71 artist.jpg': A,
      'D_81 artist.jpg': B,
      ...(links.length === 3 && { 'D_82 artist.jpg': Buffer.concat([B, Buffer.from('third')]) }),
    } });
    await f.run();
    assert.deepEqual(accounts(f, artist).filter(([source]) => source === 'P'), ['same', 'conflict'].includes(name) ? [['P', '610', 'auto']] : []);
    assert.equal(f.candidates().filter(({ platform }) => platform === 'P').length,
      name === 'same' ? 0 : 1);
  });
}

test('1098 two local Y works use direct evidence without reverse searches', async (t) => {
  const posts = { 71: yPost(71), 72: yPost(72) };
  const f = await fixture(t, (url) => station(url, { posts, search: () => assert.fail('unexpected backlink scan') }), {
    searchYandeImages: async () => assert.fail('unexpected reverse search'),
  });
  const { artist } = await f.seed({ artist: {
    ...pixivFiles, 'yande.re 71 artist.jpg': A, 'yande.re 72 artist.jpg': B,
  } });
  await f.run();
  assert.deepEqual(accounts(f, artist), [['P', '610', 'auto'], ['Y', '710', 'auto']]);
});

test('1098 a previously bound D source still contributes conflicting Pixiv evidence', async (t) => {
  const f = await fixture(t, (url) => station(url, {
    dSources: { 81: pixivLink(62) }, pixivOwner: (id) => id === 61 ? 610 : 611,
  }));
  const { artist } = await f.seed({ artist: { '61 p0 artist.jpg': A, 'D_81 artist.jpg': B } });
  writeBinding(f.repo, { artistId: artist, platform: 'D', accountUid: '810', displayName: 'd_artist' });
  await f.run();
  assert.deepEqual(accounts(f, artist), [['D', '810', 'manual']]);
  assert.deepEqual(f.candidates().filter(({ platform }) => platform === 'P').map(({ account_uid }) => account_uid).sort(), ['610', '611']);
});

for (const delayed of [false, true]) {
  test(`1098 F-01 ${delayed ? 'delayed' : 'immediate'} booru reads defer Pixiv binding until conflicting backlinks are checked`, async (t) => {
    let dReads = 0;
    let waits = 0;
    const f = await fixture(t, (url) => {
      if (url === '/posts/81.json' && delayed && ++dReads === 1) return [503, {}];
      return station(url, { dSources: { 81: pixivLink(62) }, pixivOwner: (id) => id === 61 ? 610 : 611 });
    }, { wait: async () => { waits++; } });
    const { artist } = await f.seed({ artist: { '61 p0 artist.jpg': A, 'D_81 artist.jpg': B } });
    await f.run();
    assert.equal(waits, delayed ? 1 : 0);
    assert.deepEqual(accounts(f, artist).filter(([source]) => source === 'P'), []);
    assert.deepEqual(f.candidates().filter(({ platform }) => platform === 'P').map(({ account_uid }) => account_uid).sort(), ['610', '611']);
    assert.equal(f.requests.filter((url) => url === '/ajax/illust/61').length, 1);
    assert.equal(f.requests.filter((url) => url === '/ajax/illust/62').length, 1);
  });
}

test('1098 F-02 a repost preserves two independent Pixiv backlinks to the same author', async (t) => {
  const f = await fixture(t, (url) => station(url, {
    posts: { 71: yPost(71, pixivLink(61)) },
    dSources: { 81: pixivLink(61), 82: pixivLink(62) },
  }));
  const { artist } = await f.seed({ artist: { 'yande.re 71 artist.jpg': A, 'D_81 artist.jpg': A, 'D_82 artist.jpg': B } });
  await f.run();
  assert.deepEqual(accounts(f, artist).filter(([source]) => source === 'P'), [['P', '610', 'auto']]);
  assert.ok(!f.candidates().some(({ platform }) => platform === 'P'));
  assert.deepEqual(f.requests.filter((url) => url.startsWith('/ajax/illust/')).sort(),
    ['/ajax/illust/61', '/ajax/illust/62']);
});

for (const samePixels of [true, false]) {
  test(`1098 F-03 reverse search checks decoded pixels (${samePixels ? 'lossless re-encoding' : 'different image'})`, async (t) => {
    const encode = (background, compressionLevel) => sharp({ create: { width: 32, height: 32, channels: 3, background } })
      .png({ compressionLevel }).toBuffer();
    const local = await Promise.all(['red', 'blue'].map((color) => encode(color, 0)));
    const remote = await Promise.all(['red', samePixels ? 'blue' : 'green'].map((color) => encode(color, 9)));
    for (const [index, bytes] of remote.entries()) {
      assert.notEqual(contentKeyOfBytes(bytes), contentKeyOfBytes(local[index]));
      const [a, b] = await Promise.all([local[index], bytes].map((image) => sharp(image).raw().toBuffer()));
      assert.equal(a.equals(b), index === 0 || samePixels);
    }
    const f = await fixture(t, (url) => {
      const index = ['/image/71.png', '/image/72.png'].indexOf(url);
      if (index >= 0) return [200, remote[index], { 'content-type': 'image/png' }];
      return station(url, {
        posts: Object.fromEntries(remote.map((bytes, i) => [71 + i, yPost(71 + i, null, {
          md5: contentKeyOfBytes(bytes), file_url: `${f.origin}/image/${71 + i}.png`,
        })])),
      });
    }, {
      crossSource: true,
      searchYandeImages: async ({ id }) => [String(Number(id) + 10)],
      fetchGet: (url, options) => httpGet(url, { ...options, egress: { kind: 'direct' } }),
    });
    const { artist } = await f.seed({ artist: { '61 p0 artist.png': local[0], '62 p0 artist.png': local[1] } });
    await f.run();
    assert.deepEqual(accounts(f, artist).filter(([source]) => source === 'Y'), samePixels ? [['Y', '710', 'auto']] : []);
    assert.deepEqual(f.requests.filter((url) => url.startsWith('/image/')).sort(), ['/image/71.png', '/image/72.png']);
  });
}

for (const valid of [true, false]) {
  test(`1098 F-04 Pixiv short backlinks require a matching final work (${valid ? 'matching PID' : 'different PID'})`, async (t) => {
    const short = (id) => `https://www.pixiv.net/i/${id}`;
    const checks = [];
    const f = await fixture(t, (url) => station(url, {
      posts: { 71: yPost(71, short(61)) }, dSources: { 81: short(62) },
    }), {
      fetchGet: async (url) => {
        checks.push(url);
        return { ok: true, status: 200, finalUrl: pixivLink(valid ? url.split('/').at(-1) : 63), headers: {} };
      },
    });
    const { artist } = await f.seed({ artist: { 'yande.re 71 artist.jpg': A, 'D_81 artist.jpg': B } });
    await f.run();
    assert.deepEqual(accounts(f, artist).filter(([source]) => source === 'P'), valid ? [['P', '610', 'auto']] : []);
    assert.deepEqual(checks.sort(), [short(61), short(62)]);
    assert.deepEqual(f.requests.filter((url) => url.startsWith('/ajax/illust/')).sort(),
      valid ? ['/ajax/illust/61', '/ajax/illust/62'] : []);
  });
}

test('1098 F-04 Pixiv short backlinks whose final page is not a success never bind', async (t) => {
  const short = (id) => `https://www.pixiv.net/i/${id}`;
  const destination = createServer((req, res) => {
    if (req.url.startsWith('/i/')) res.writeHead(302, { location: `/artworks/${req.url.split('/').at(-1)}` });
    else res.writeHead(404);
    res.end();
  });
  const loopback = `http://127.0.0.1:${await listenFree(destination)}`;
  t.after(() => destination.close());
  const reads = [];
  const fetchGet = async (url, options) => {
    const res = await httpGet(`${loopback}${new URL(url).pathname}`, { ...options, egress: { kind: 'direct' } });
    const path = new URL(res.finalUrl).pathname;
    reads.push([res.status, path]);
    return { ...res, finalUrl: `https://www.pixiv.net${path}` };
  };
  const f = await fixture(t, (url) => station(url, {
    posts: { 71: yPost(71, short(61)) }, dSources: { 81: short(62) },
  }), { fetchGet });
  const { artist } = await f.seed({ artist: { 'yande.re 71 artist.jpg': A, 'D_81 artist.jpg': B } });
  await f.run();
  assert.deepEqual(reads.sort(), [[404, '/artworks/61'], [404, '/artworks/62']]);
  assert.deepEqual(accounts(f, artist).filter(([source]) => source === 'P'), []);
  assert.deepEqual(f.candidates().filter(({ platform }) => platform === 'P'), []);
  assert.deepEqual(f.requests.filter((url) => url.startsWith('/ajax/illust/')), []);
  const manual = await resolveIdentifyInput({ url: short(61) }, {
    fetchGet, clientFor: () => assert.fail('manual path must reject the failed terminal page'),
  });
  assert.deepEqual(manual, { outcome: 'uncertain', candidates: [] });
});

test('1098 default IQDB source uploads library bytes and also accepts an image URL', async (t) => {
  const posts = { 71: yPost(71, null, { md5: contentKeyOfBytes(A) }), 72: yPost(72, null, { md5: contentKeyOfBytes(B) }) };
  const submissions = [];
  const iqdb = createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = Buffer.concat(chunks);
    submissions.push({ method: req.method, type: req.headers['content-type'], body });
    const id = body.includes(B) ? 72 : 71;
    res.end(`<a href="//yande.re/post/show/${id}">match</a><a href="https://danbooru.donmai.us/posts/999">other</a>`);
  });
  const endpoint = `http://127.0.0.1:${await listenFree(iqdb)}`;
  t.after(() => iqdb.close());
  const sources = createDefaultSources({ iqdbEndpoint: endpoint });
  const f = await fixture(t, (url) => station(url, { posts }), {
    crossSource: true, searchSources: sources, searchYandeImages: undefined,
  });
  const { artist } = await f.seed({ artist: pixivFiles });
  await f.run();
  const url = 'https://example.org/image.png';
  const byUrl = await sources.find(({ id }) => id === 'iqdb').query({ url });
  assert.deepEqual(accounts(f, artist), [['P', '610', 'auto'], ['Y', '710', 'auto']]);
  assert.deepEqual(byUrl.candidates.map(({ workId, kind }) => [workId, kind]), [['71', 'similar']]);
  assert.equal(submissions.length, 3);
  for (const submission of submissions) {
    assert.equal(submission.method, 'POST');
    assert.match(submission.type, /^multipart\/form-data; boundary=/);
  }
  assert.ok(submissions[0].body.includes(A));
  assert.ok(submissions[1].body.includes(B));
  assert.match(submissions[2].body.toString(), /name="url"\r\n\r\nhttps:\/\/example\.org\/image\.png/);
});
