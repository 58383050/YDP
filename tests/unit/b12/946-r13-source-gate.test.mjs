import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { createStartupArtistRename } from '../../../src/server/wiring/artist-rename.js';
import { startArtistRenameAtStartup } from '../../../src/server/wiring/artist-rename-startup.js';
import { createArtistExistenceWiring } from '../../../src/server/wiring/artist-existence-control.js';

const PIXIV_MISSING = 'User has left pixiv or the user ID does not exist.';

function makeContext({ files, sourceNames = {}, name = 'Old' }) {
  const state = { name, folder: name, sourceNames: { ...sourceNames } };
  const repo = {
    transaction: (fn) => fn(),
    nameSourceOrder: () => ['Y', 'D', 'P'],
    currentSourceNames: () => state.sourceNames,
    currentName: () => state.name,
    setSourceName: (_artistId, source, value) => {
      state.sourceNames[source] = value;
    },
    setCurrentName: (_artistId, value) => {
      state.name = value;
    },
    listArtists: () => [{ id: 1 }],
    listAccounts: () => [],
  };
  const library = {
    repo: {
      listFolders: () => [{ artist_id: 1, rel_path: state.folder }],
      listFiles: () => files.map((rel_path) => ({ rel_path, present: 1 })),
    },
    renamer: {
      renameArtistFolderWithIdentity: (request) => {
        request.applyIdentity?.();
        state.folder = request.standardName;
        return { ok: true, renamed: true };
      },
    },
  };
  return { state, repo, library };
}

function granted(port) {
  return { hasEligible: true, wait: Promise.resolve({ port, release() {} }), cancel: () => false };
}

test('946 r13 F-02 混合来源 P+Y 各自判定后按 Y 名改名', async () => {
  const ctx = makeContext({ files: ['101 p0 Old.jpg', 'yande.re 201 Old.jpg'] });
  const resolved = [];
  const judged = [];
  const job = createStartupArtistRename({
    markUnavailable: () => {},
    identityRepo: ctx.repo,
    library: ctx.library,
    resolveNames: async ({ source, workId }) => {
      resolved.push(`${source}:${workId}`);
      if (source === 'P') {
        return {
          ok: true,
          names: [{ source: 'P', name: 'NewP' }],
          uid: '88',
          observation: { verdict: 'present', reason: 'user_id_match', name: 'NewP' },
          port: 7911,
        };
      }
      return { ok: true, names: [{ source: 'Y', name: 'NewY' }], port: 7912 };
    },
    exists: async (target) => {
      judged.push(target.platform);
      return { verdict: 'present', name: target.name };
    },
  });

  const result = await job.run();

  assert.deepEqual(resolved.sort(), ['P:101', 'Y:201']);
  assert.deepEqual(judged, ['Y']);
  assert.equal(result.renamed, 1);
  assert.equal(ctx.state.folder, 'NewY');
});

test('946 r13 F-02 同站两个不同 P UID 仍 uncertain，且样本先各自解析', async () => {
  const ctx = makeContext({
    files: ['101 p0 Old.jpg', '102 p0 Old.jpg', 'yande.re 201 Old.jpg'],
  });
  const resolved = [];
  let judged = 0;
  const job = createStartupArtistRename({
    markUnavailable: () => {},
    identityRepo: ctx.repo,
    library: ctx.library,
    resolveNames: async ({ source, workId }) => {
      resolved.push(`${source}:${workId}`);
      if (source === 'P') {
        return {
          ok: true,
          names: [{ source: 'P', name: `New${workId}` }],
          uid: workId === '101' ? '88' : '89',
          observation: { verdict: 'present', reason: 'user_id_match' },
          port: 7911,
        };
      }
      return { ok: true, names: [{ source: 'Y', name: 'NewY' }], port: 7912 };
    },
    exists: async () => {
      judged += 1;
      return { verdict: 'present' };
    },
  });

  const result = await job.run();

  // P 站第二个 UID 已构成不确定，但跨来源 Y 仍须独立判定。
  assert.deepEqual(resolved.sort(), ['P:101', 'P:102', 'Y:201']);
  assert.equal(judged, 1);
  assert.equal(result.renamed, 0);
  assert.deepEqual(result.skipped.map((item) => item.reason), ['artist_uncertain']);
  assert.equal(ctx.state.folder, 'Old');
});

test('946 r13 F-03 YWiki 胜出但 Y 站 absent 时不得绕过闸', async () => {
  const ctx = makeContext({
    files: ['yande.re 201 Old.jpg'],
    sourceNames: { ywiki: 'Wiki' },
  });
  const judged = [];
  const job = createStartupArtistRename({
    markUnavailable: () => {},
    identityRepo: ctx.repo,
    library: ctx.library,
    resolveNames: async () => ({
      ok: true,
      names: [{ source: 'Y', name: 'Current' }],
      port: 7911,
    }),
    exists: async (target) => {
      judged.push(target.platform);
      return { verdict: 'absent' };
    },
  });

  const result = await job.run();

  assert.deepEqual(judged, ['Y']);
  assert.equal(result.renamed, 0);
  assert.deepEqual(result.skipped.map((item) => item.reason), ['artist_absent']);
  assert.equal(ctx.state.folder, 'Old');
});

test('946 r13 F-04 备用口 present 携带的名进入快照并改名', async () => {
  const ctx = makeContext({ files: ['101 p0 Old.jpg'] });
  const httpCalls = [];
  const httpGet = async (url, options) => {
    const port = options?.egress?.port ?? null;
    httpCalls.push({ url, port });
    if (url.includes('/ajax/user/88')) {
      const present = port === 7912;
      return {
        ok: true,
        status: present ? 200 : 404,
        errorKind: null,
        body: JSON.stringify(present
          ? { error: false, body: { userId: '88', name: 'Current' } }
          : { error: true, message: PIXIV_MISSING, body: [] }),
        headers: {},
      };
    }
    return { ok: true, status: 200, errorKind: null, body: '[]', headers: {} };
  };
  const existence = createArtistExistenceWiring({
    originOf: () => 'https://p.test',
    httpGet,
    findControls: () => [{ platform: 'P', uid: '900', name: 'Control' }],
    acquireExistencePort: (onlyPort) => granted(onlyPort ?? 7911),
    observations: new Map(),
  });
  const job = startArtistRenameAtStartup({
    markUnavailable: () => {},
    identityRepo: ctx.repo,
    library: ctx.library,
    clients: () => ({
      fetchIllust: async () => ({ ok: true, illust: { sourceWorkId: '88' } }),
      fetchUser: async () => ({ ok: false, outcome: 'user_missing', user: null }),
    }),
    pool: {
      existencePorts: () => [7911, 7912],
      acquire: () => granted(7911),
    },
    publish: () => {},
    ...existence,
    observations: new Map(),
  });

  const result = await job.run();

  assert.equal(result.renamed, 1);
  assert.equal(ctx.state.folder, 'Current');
  assert.deepEqual(httpCalls.map((call) => call.port), [7912]);
});

test('946 r13 F-01 Y 原口在池列表外时仍作为首口，总数不超过 5', async () => {
  const ctx = makeContext({ files: ['yande.re 201 Old.jpg'] });
  const probePorts = [];
  const job = startArtistRenameAtStartup({
    markUnavailable: () => {},
    identityRepo: ctx.repo,
    library: ctx.library,
    clients: () => ({ fetchPostTags: async () => ({ ok: true, tags: { Current: 'artist' } }) }),
    pool: {
      existencePorts: () => [7911, 7912, 7913, 7914, 7915],
      acquire: () => granted(7916),
    },
    publish: () => {},
    observations: new Map(),
    probe: async ({ onlyPort }) => {
      probePorts.push(onlyPort);
      return { verdict: 'absent' };
    },
    control: async () => ({ verdict: 'present' }),
    findControls: () => [{ platform: 'Y', name: 'ControlY' }],
  });

  const result = await job.run();

  assert.deepEqual(probePorts, [7916, 7911, 7912, 7913, 7914]);
  assert.equal(probePorts.length, 5);
  assert.deepEqual(result.skipped.map((item) => item.reason), ['artist_absent']);
});

test('946 r13 F-01 P 六口场景只查 5 口，首口为原口', async () => {
  const ctx = makeContext({ files: ['101 p0 Old.jpg'] });
  const probePorts = [];
  const job = startArtistRenameAtStartup({
    markUnavailable: () => {},
    identityRepo: ctx.repo,
    library: ctx.library,
    clients: () => ({
      fetchIllust: async () => ({ ok: true, illust: { sourceWorkId: '88' } }),
      fetchUser: async () => ({ ok: false, outcome: 'user_missing', user: null }),
    }),
    pool: {
      existencePorts: () => [7911, 7912, 7913, 7914, 7915],
      acquire: () => granted(7916),
    },
    publish: () => {},
    observations: new Map(),
    probe: async ({ onlyPort }) => {
      probePorts.push(onlyPort);
      return { verdict: 'absent' };
    },
    control: async () => ({ verdict: 'present' }),
    findControls: () => [{ platform: 'P', uid: '900', name: 'ControlP' }],
  });

  const result = await job.run();

  assert.deepEqual(probePorts, [7911, 7912, 7913, 7914]);
  assert.equal(new Set([7916, ...probePorts]).size, 5);
  assert.equal(probePorts.includes(7915), false);
  assert.deepEqual(result.skipped.map((item) => item.reason), ['artist_absent']);
});

test('946 r13 F-05 改名链无空钩子与重复端口字段残留', () => {
  const files = [
    'src/server/wiring/artist-rename.js',
    'src/server/wiring/artist-rename-startup.js',
    'src/server/wiring/artist-existence-control.js',
    'src/server/wiring/startup-artist-rename.js',
  ];
  const dead = ['pre' + 'check', 'pre' + 'flight', 'reverse' + 'Port', 'workArtist' + 'Source'];
  for (const file of files) {
    const text = fs.readFileSync(path.join(process.cwd(), file), 'utf8');
    for (const name of dead) assert.equal(text.includes(name), false, `${file}:${name}`);
  }
  const wiring = createArtistExistenceWiring({
    originOf: () => 'https://example.test',
    httpGet: async () => ({ ok: true, status: 200, errorKind: null, body: '[]', headers: {} }),
    acquireExistencePort: () => granted(7911),
    observations: new Map(),
  });
  assert.equal(dead[0] in wiring, false);
});
