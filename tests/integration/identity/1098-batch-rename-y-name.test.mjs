import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { createArtistExistenceProbe } from '../../../src/server/identity/artist-existence.js';
import { createArtistRenameLookup } from '../../../src/server/identity/artist-rename-service.js';
import { writeBinding } from '../../../src/server/identity/binding.js';
import { httpGet } from '../../../src/server/platform/http-get.js';
import { createStartupArtistRename } from '../../../src/server/wiring/artist-rename.js';
import { createStartupArtistRenameWiring } from '../../../src/server/wiring/startup-artist-rename.js';
import { A, B } from '../library/_fixture.js';
import { fixture } from './_startup-source-discovery-fixture.mjs';

const artists = {
  a: { tag: 'y_artist_a', id: 710, name: 'y_artist_a', works: [71, 72] },
  b: { tag: 'y_artist_b', id: 711, name: 'y_artist_b', works: [73, 74] },
  c: { tag: 'y_artist_c', id: 712, name: 'y_artist_c', works: [75, 76] },
};
const works = Object.fromEntries(Object.values(artists).flatMap((artist) =>
  artist.works.map((id) => [id, artist])));

function station(raw) {
  const url = new URL(raw, 'http://localhost');
  if (url.pathname === '/post.json') {
    const id = Number(url.searchParams.get('tags').match(/\d+/)[0]);
    const artist = works[id];
    const tags = { [artist.tag]: 'artist' };
    return [200, { posts: [{ id, tags }], tags }];
  }
  if (url.pathname === '/artist.json') {
    const name = url.searchParams.get('name');
    const artist = Object.values(artists).find((row) => row.name === name);
    return [200, artist ? [{ id: artist.id, name: artist.name }] : []];
  }
  if (url.pathname.startsWith('/artist/show/')) return [404, {}];
  throw new Error(`Unexpected request ${raw}`);
}

test('1098 P-named folders are batch renamed back to Y names after Y binding', async (t) => {
  const f = await fixture(t, station);
  const folders = {
    'Pixiv A': { 'yande.re 71 artist.jpg': A, 'yande.re 72 artist.jpg': B },
    'Pixiv B': { 'yande.re 73 artist.jpg': B, 'yande.re 74 artist.jpg': A },
    'Pixiv C': { 'yande.re 75 artist.jpg': A, 'yande.re 76 artist.jpg': B },
  };
  const seeded = await f.seed(folders);
  await f.run();
  assert.deepEqual(Object.fromEntries(Object.entries(seeded).map(([name, id]) => [name, f.repo.listAccounts(id)
    .map(({ platform, accountUid }) => [platform, accountUid])])), {
    'Pixiv A': [['Y', '710']],
    'Pixiv B': [['Y', '711']],
    'Pixiv C': [['Y', '712']],
  });

  const observations = new Map();
  const lookup = createArtistRenameLookup({
    clientFor: (source) => f.clientFor(source),
    observations,
  });
  const probe = createArtistExistenceProbe({ originOf: () => f.origin, httpGet, headers: {} });
  const job = createStartupArtistRename({
    identityRepo: f.repo,
    library: f.services,
    resolveNames: ({ source, workId }) => lookup.resolveNames({ source, workId }),
    exists: (target) => probe.probe({ ...target, egress: { kind: 'direct' } }),
    markUnavailable: async () => {},
    publish: () => {},
  });

  const before = fs.readdirSync(f.libraryRoot).sort();
  const result = await job.run();
  const after = fs.readdirSync(f.libraryRoot).sort();

  assert.deepEqual(before, ['Pixiv A', 'Pixiv B', 'Pixiv C']);
  assert.deepEqual(after, ['y_artist_a', 'y_artist_b', 'y_artist_c']);
  assert.equal(result.renamed, 3);
  assert.deepEqual(result.skipped, []);
  for (const [folder, files] of Object.entries({
    y_artist_a: ['yande.re 71 artist.jpg', 'yande.re 72 artist.jpg'],
    y_artist_b: ['yande.re 73 artist.jpg', 'yande.re 74 artist.jpg'],
    y_artist_c: ['yande.re 75 artist.jpg', 'yande.re 76 artist.jpg'],
  })) {
    assert.deepEqual(fs.readdirSync(path.join(f.libraryRoot, folder)).sort(), files);
  }
  for (const id of Object.values(seeded)) {
    assert.equal(f.repo.currentName(id).startsWith('y_artist_'), true);
  }
});

const GROUP_SIZE = 30;
const mixed = (n) => n <= 10 || n >= 21;
const pixivName = (n) => (n >= 21 ? `pixiv_live_${n}` : `Pixiv_${n}`);

function groupStation() {
  const yWorks = new Map();
  const dWorks = new Map();
  const pixivWorks = new Map();
  const pixivUsers = new Map();
  const yRecords = new Map();
  const dRecords = new Map();
  for (let n = 1; n <= GROUP_SIZE; n += 1) {
    pixivWorks.set(String(1000 + n), `p${n}`);
    pixivUsers.set(`p${n}`, pixivName(n));
    yRecords.set(`y_artist_${n}`, [{ id: 710 + n, name: `y_artist_${n}` }]);
    if (!mixed(n)) continue;
    yWorks.set(String(2000 + n), `y_artist_${n}`);
    dWorks.set(String(3000 + n), `d_artist_${n}`);
    dRecords.set(`d_artist_${n}`, [{ id: 810 + n, name: `d_artist_${n}` }]);
  }
  return (raw) => {
    const url = new URL(raw, 'http://localhost');
    if (url.pathname === '/post.json') {
      const id = url.searchParams.get('tags').match(/\d+/)[0];
      const tag = yWorks.get(id);
      return [200, { posts: [{ id: Number(id), tags: { [tag]: 'artist' } }], tags: { [tag]: 'artist' } }];
    }
    if (url.pathname.startsWith('/posts/')) {
      const id = url.pathname.split('/').at(-1).split('.')[0];
      return [200, { id: Number(id), tag_string_artist: dWorks.get(id) }];
    }
    if (url.pathname === '/artist.json') {
      return [200, yRecords.get(url.searchParams.get('name')) ?? []];
    }
    if (url.pathname === '/artists.json') {
      return [200, dRecords.get(url.searchParams.get('search[name]')) ?? []];
    }
    if (url.pathname.startsWith('/artist/show/')) return [404, {}];
    if (url.pathname.startsWith('/ajax/illust/')) {
      const id = url.pathname.split('/').at(-1);
      return [200, { error: false, body: { id: Number(id), userId: pixivWorks.get(id), userName: 'pixiv_artist' } }];
    }
    if (url.pathname.startsWith('/ajax/user/')) {
      const uid = url.pathname.split('/').at(-1);
      return [200, { error: false, body: { userId: uid, name: pixivUsers.get(uid) } }];
    }
    throw new Error(`Unexpected request ${raw}`);
  };
}

test('1098 C28-03 every P-named folder of a Y-bound mixed library is renamed back to its Y name', async (t) => {
  const f = await fixture(t, groupStation());
  const folders = {};
  for (let n = 1; n <= GROUP_SIZE; n += 1) {
    folders[`Pixiv_${n}`] = {
      [`${1000 + n} p0 Pixiv_${n}.jpg`]: A,
      ...(mixed(n) && {
        [`yande.re ${2000 + n} y_artist_${n}.jpg`]: B,
        [`D_${3000 + n} d_artist_${n}.jpg`]: A,
      }),
    };
  }
  const seeded = await f.seed(folders);
  for (let n = 1; n <= GROUP_SIZE; n += 1) {
    const artist = seeded[`Pixiv_${n}`];
    writeBinding(f.repo, { artistId: artist, platform: 'P', accountUid: `p${n}`, displayName: pixivName(n) });
    writeBinding(f.repo, { artistId: artist, platform: 'Y', accountUid: String(710 + n), displayName: `y_artist_${n}` });
    if (mixed(n)) {
      writeBinding(f.repo, { artistId: artist, platform: 'D', accountUid: String(810 + n), displayName: `d_artist_${n}` });
    }
  }

  const lookup = createArtistRenameLookup({ clientFor: f.clientFor, observations: new Map() });
  const probe = createArtistExistenceProbe({ originOf: () => f.origin, httpGet, headers: {} });
  const job = createStartupArtistRename({
    identityRepo: f.repo,
    library: f.services,
    resolveNames: ({ source, workId }) => lookup.resolveNames({ source, workId }),
    exists: (target) => probe.probe({ ...target, egress: { kind: 'direct' } }),
    markUnavailable: async () => {},
    publish: () => {},
  });

  assert.equal(fs.readdirSync(f.libraryRoot).length, GROUP_SIZE);
  const result = await job.run();

  assert.equal(result.renamed, GROUP_SIZE);
  assert.deepEqual(result.skipped, []);
  assert.deepEqual(fs.readdirSync(f.libraryRoot).sort(),
    Array.from({ length: GROUP_SIZE }, (_, index) => `y_artist_${index + 1}`).sort());
  assert.deepEqual(fs.readdirSync(path.join(f.libraryRoot, 'y_artist_11')).sort(), ['1011 p0 y_artist_11.jpg']);
  assert.deepEqual(fs.readdirSync(path.join(f.libraryRoot, 'y_artist_1')).sort(),
    ['1001 p0 y_artist_1.jpg', 'D_3001 d_artist_1.jpg', 'yande.re 2001 y_artist_1.jpg']);
});

test('1098 C28-03 a stored Y name that resolves to another UID is not used for rename', async (t) => {
  const f = await fixture(t, (raw) => {
    const url = new URL(raw, 'http://localhost');
    if (url.pathname === '/ajax/illust/1001') {
      return [200, { error: false, body: { id: 1001, userId: 601, userName: 'Pixiv_1' } }];
    }
    if (url.pathname === '/ajax/user/601') {
      return [200, { error: false, body: { userId: 601, name: 'Pixiv_1' } }];
    }
    if (url.pathname === '/artist.json') {
      const name = url.searchParams.get('name');
      if (name === 'former_y_name') return [200, [{ id: 799, name }]];
      if (name === 'control_y') return [200, [{ id: 711, name }]];
      return [200, [{ id: 710, name: 'current_y_name' }]];
    }
    return [404, {}];
  });
  const { Pixiv_1: artistId } = await f.seed({ Pixiv_1: { '1001 p0 Pixiv_1.jpg': A } });
  writeBinding(f.repo, { artistId, platform: 'P', accountUid: '601', displayName: 'Pixiv_1' });
  writeBinding(f.repo, { artistId, platform: 'Y', accountUid: '710', displayName: 'former_y_name' });
  const controlId = f.repo.createArtist();
  writeBinding(f.repo, { artistId: controlId, platform: 'Y', accountUid: '711', displayName: 'control_y' });

  const result = await createStartupArtistRenameWiring({
    db: f.db,
    identityRepo: f.repo,
    library: f.services,
    clientFor: f.clientFor,
    attributionRepo: { listAttributionsByMainArtist: () => [] },
    pool: {
      acquire: () => ({ wait: Promise.resolve({ port: 7911, release() {} }) }),
      existencePorts: () => [7911],
    },
    httpGet: (url, options) => httpGet(url, { ...options, egress: { kind: 'direct' } }),
    logger: () => {},
  }).run();

  assert.equal(result.renamed, 0);
  assert.deepEqual(result.skipped.map(({ from, reason }) => [from, reason]), [['Pixiv_1', 'artist_uncertain']]);
  assert.deepEqual(fs.readdirSync(f.libraryRoot), ['Pixiv_1']);
  assert.equal(f.repo.currentName(artistId), 'Pixiv_1');
  assert.equal(f.repo.currentSourceNames(artistId).y, 'former_y_name');
  assert.ok(f.requests.includes('/artist.json?name=former_y_name'));
});
