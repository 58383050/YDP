import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';

import { confirmArtistAbsence } from '../../../src/server/identity/artist-existence.js';
import { createStartupArtistRename } from '../../../src/server/wiring/artist-rename.js';
import { createArtistRenameLookup } from '../../../src/server/identity/artist-rename-service.js';
import { resolveWorkArtist } from '../../../src/server/identity/work-artist.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { LIMITS } from '../../../src/server/platform/limits.js';
import { createStartupArtistRenameWiring } from '../../../src/server/wiring/startup-artist-rename.js';
import { createPixivClient } from '../../../src/server/platform/adapters/pixiv.js';
import { createDanbooruClient } from '../../../src/server/platform/adapters/danbooru.js';
import { createMoebooruClient } from '../../../src/server/platform/adapters/yandere.js';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createLibraryWithScanner } from '../../integration/library/_library-with-scanner.js';
import { listenFree } from '../../integration/_listen.js';

const evidence = (uid = 'account-1') => ({
  listener: true,
  cookieAccountUid: uid,
  resourceAccess: true,
  exitHealth: true,
  isolation: true,
  cooldownClear: true,
  nodeIsolation: true,
});

function identityRepo(overrides = {}) {
  return {
    transaction: (fn) => fn(),
    nameSourceOrder: () => ['Y', 'D', 'P'],
    currentSourceNames: () => ({}),
    currentName: () => '旧名',
    setSourceName: () => {},
    setCurrentName: () => {},
    ...overrides,
  };
}

function library(files) {
  return {
    repo: {
      listFolders: () => [{ artist_id: 1, rel_path: '旧名' }],
      listFiles: () => files.map((rel_path) => ({ rel_path, present: 1 })),
    },
    renamer: {
      renameArtistFolderOnce: () => ({ ok: true, renamed: true }),
      renameArtistFolderWithIdentity: (request) => {
        request.applyIdentity?.();
        return { ok: true, renamed: true };
      },
    },
  };
}

function poolWithPorts(ports) {
  const pool = createPortPool();
  for (const port of ports) pool.setQualification(port, evidence());
  return pool;
}

test('946 r7 F-02 同站对照携带 P UID；无同站可靠对照时不发请求', async () => {
  const controlCalls = [];
  const probe = async ({ platform, uid }) => {
    controlCalls.push({ platform, uid });
    return { verdict: 'present', reason: 'user_id_match' };
  };
  const result = await confirmArtistAbsence({
    probe: async () => ({ verdict: 'absent' }),
    control: probe,
    target: { platform: 'P', uid: '18026', name: '新名' },
    controls: [{ platform: 'P', uid: '9001', name: '对照' }],
    ports: [7911],
  });
  assert.deepEqual(controlCalls, [{ platform: 'P', uid: '9001' }]);
  assert.equal(result.verdict, 'absent');

  const noControlCalls = [];
  const uncertain = await confirmArtistAbsence({
    probe: async () => ({ verdict: 'absent' }),
    control: async () => { noControlCalls.push(1); return { verdict: 'present' }; },
    target: { platform: 'Y', name: 'gone' },
    controls: [{ platform: 'D', name: 'control_d' }],
    ports: [7911],
  });
  assert.equal(uncertain.verdict, 'uncertain');
  assert.equal(uncertain.reason, 'control_unavailable');
  assert.deepEqual(noControlCalls, []);

  const missingUid = await confirmArtistAbsence({
    probe: async () => ({ verdict: 'absent' }),
    control: async () => ({ verdict: 'present' }),
    target: { platform: 'P', uid: '18026' },
    controls: [{ platform: 'P', name: '对照无UID' }],
    ports: [7911],
  });
  assert.equal(missingUid.verdict, 'uncertain');
  assert.equal(missingUid.reason, 'control_unavailable');
});

test('946 r7 F-03 存在性首口是反查获授原口，且真实池最多 5 口', () => {
  const pool = poolWithPorts([7911, 7912, 7913, 7914, 7915]);
  assert.deepEqual(pool.existencePorts(), [7911, 7912, 7913, 7914, 7915]);
  assert.equal(LIMITS.MAX_ALTERNATE_PORTS, 4);
});

test('946 r7 F-04 Y 普通标签名按标签分类 artist 反查', async () => {
  const paths = [];
  const clientFor = () => ({
    fetchPosts: async ({ tags, egress }) => {
      paths.push({ tags, egress });
      return { ok: true, works: [{ tags: ['artist_plain', 'landscape'] }] };
    },
    fetchPostTags: async ({ id, egress }) => {
      paths.push({ id, egress });
      return { ok: true, tags: { artist_plain: 'artist', landscape: 'general' } };
    },
  });
  const result = await resolveWorkArtist({
    source: 'Y', workId: '203', clientFor, egress: { kind: 'port', port: 7912 },
  });
  assert.equal(result.name, 'artist_plain');
  assert.deepEqual(paths, [{ id: '203', egress: { kind: 'port', port: 7912 } }]);
});

test('946 r7 F-05 存在性闸逐来源检查，选名按名称序', async () => {
  const checked = [];
  const job = createStartupArtistRename({
    markUnavailable: () => {},
    identityRepo: identityRepo(),
    library: library(['D_302 旧名.jpg', 'yande.re 202 旧名.jpg']),
    resolveNames: async ({ source, workId }) => ({
      ok: true,
      names: [{ source, name: source === 'D' ? 'different_d' : 'better_y' }],
    }),
    exists: async (target) => { checked.push(target); return { verdict: 'present' }; },
  });
  const result = await job.run();
  assert.deepEqual(checked.map((target) => `${target.platform}:${target.name}`), [
    'D:different_d',
    'Y:better_y',
  ]);
  assert.equal(result.renamed, 1);
});

test('946 r7 F-06 快照含 YWiki，且比较对象是磁盘目录名', async () => {
  const calls = [];
  const written = [];
  const job = createStartupArtistRename({
    markUnavailable: () => {},
    identityRepo: identityRepo({
      currentSourceNames: () => ({ ywiki: 'WikiGood', p: 'NewGood' }),
      currentName: () => 'Current104',
      setSourceName: (id, source, name) => written.push({ source, name }),
      setCurrentName: (id, name) => written.push({ current: name }),
    }),
    library: {
      ...library(['104 p0 Current104.jpg']),
      repo: {
        listFolders: () => [{ artist_id: 1, rel_path: 'OldFolder' }],
        listFiles: () => [{ rel_path: '104 p0 Current104.jpg', present: 1 }],
      },
    },
    resolveNames: async () => ({
      ok: true, names: [{ source: 'P', name: 'NewGood' }],
      uid: '104', observation: { verdict: 'present', reason: 'user_id_match' },
    }),
    exists: async () => ({ verdict: 'present' }),
  });
  const result = await job.run();
  assert.equal(result.renamed, 1);
  assert.deepEqual(written, [{ source: 'ywiki', name: 'WikiGood' }, { current: 'WikiGood' }]);
});

test('946 r7 F-07 同画师一样本网络失败不得改名，跳过原因进入启动日志', async () => {
  const events = [];
  const job = createStartupArtistRename({
    markUnavailable: () => {},
    identityRepo: identityRepo(),
    library: library(['103 p0 旧名.jpg', '113 p0 旧名.jpg']),
    resolveNames: async ({ workId }) => (workId === '103'
      ? { ok: false, reason: 'temporary' }
      : { ok: true, names: [{ source: 'P', name: 'NewMix' }] }),
    publish: (event) => events.push(event),
  });
  const result = await job.run();
  assert.equal(result.renamed, 0);
  assert.deepEqual(result.skipped.map((item) => item.reason), ['temporary']);
  assert.deepEqual(events, []);

  const logged = [];
  const blocked = createStartupArtistRename({
    markUnavailable: () => {},
    identityRepo: identityRepo(),
    library: {
      ...library(['105 p0 旧名.jpg']),
      renamer: { renameArtistFolderWithIdentity: () => ({ ok: false, error: 'target_folder_exists' }) },
    },
    resolveNames: async () => ({
      ok: true, names: [{ source: 'P', name: 'Busy' }],
      uid: '105', observation: { verdict: 'present', reason: 'user_id_match' },
    }),
    exists: async () => ({ verdict: 'present' }),
    logger: (line) => logged.push(line),
  });
  const blockedResult = await blocked.run();
  assert.deepEqual(blockedResult.skipped.map((item) => item.reason), ['target_folder_exists']);
  assert.equal(logged.length, 1);
  assert.match(logged[0], /artist rename skipped: 1 target_folder_exists/);
});

test('946 r7 F-08 身份写入与三处搬迁同一事务边界', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-r7-'));
  const libraryRoot = path.join(dir, 'library');
  const packageRoot = path.join(dir, 'package');
  fs.mkdirSync(libraryRoot);
  fs.mkdirSync(packageRoot);
  const db = openDatabase(path.join(dir, 'test.db'));
  migrate(db);
  const repo = createIdentityRepository(db);
  const library = createLibraryWithScanner({ db, identityRepo: repo, config: { libraryRoot }, schedule: () => {} });
  library.pathConfig.setPackageRoot(packageRoot);
  t.after(() => { db.close(); fs.rmSync(dir, { recursive: true, force: true }); });
  const file = path.join(libraryRoot, 'OldIdentity', '107 p0 OldIdentity.jpg');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, 'x');
  fs.mkdirSync(path.join(packageRoot, 'OldIdentity'), { recursive: true });
  fs.writeFileSync(path.join(packageRoot, 'OldIdentity', '107 p0 OldIdentity.mpkg'), 'x');
  await library.scanner.scan();
  const artistId = repo.listArtists()[0].id;
  db.exec(`CREATE TRIGGER r7_current_name BEFORE UPDATE OF kind ON artist_name
           WHEN NEW.kind = 'current' AND NEW.name = 'NewIdentity'
           BEGIN SELECT RAISE(ABORT,'audit name write failure'); END;`);
  const events = [];
  const job = createStartupArtistRename({
    markUnavailable: () => {},
    identityRepo: repo,
    library,
    resolveNames: async () => ({
      ok: true, names: [{ source: 'P', name: 'NewIdentity' }],
      uid: '107', observation: { verdict: 'present', reason: 'user_id_match' },
    }),
    exists: async () => ({ verdict: 'present' }),
    publish: (event) => events.push(event),
  });
  await job.run();
  assert.equal(fs.existsSync(path.join(libraryRoot, 'OldIdentity')), true);
  assert.equal(fs.existsSync(path.join(libraryRoot, 'NewIdentity')), false);
  assert.equal(fs.existsSync(path.join(packageRoot, 'OldIdentity')), true);
  assert.equal(fs.existsSync(path.join(packageRoot, 'NewIdentity')), false);
  assert.equal(repo.currentName(artistId), 'OldIdentity');
  assert.deepEqual(events, []);
});

test('946 r7 F-09 P 同一 UID 双请求合并且 fetchUser 正确解包', async (t) => {
  const calls = [];
  const server = http.createServer((req, res) => {
    calls.push({ url: req.url, options: undefined });
    res.writeHead(200, { 'content-type': 'application/json' });
    if (req.url.startsWith('/ajax/illust/1104')) {
      return res.end(JSON.stringify({ body: { id: 1104, userId: 1104, userName: 'OldGood' } }));
    }
    return res.end(JSON.stringify({ error: false, body: { userId: 1104, name: 'NewGood' } }));
  });
  await listenFree(server);
  t.after(() => { server.closeAllConnections(); server.close(); });
  const origin = `http://127.0.0.1:${server.address().port}`;
  const client = createPixivClient({ origin });
  const clientFor = () => client;
  const lookup = createArtistRenameLookup({ clientFor, observations: new Map() });
  const result = await lookup.resolveNames({ source: 'P', workId: '1104', egress: { kind: 'direct' } });
  assert.equal(calls.length, 2);
  assert.equal(result.observation.name, 'NewGood');
  assert.deepEqual(calls.map((call) => call.url), ['/ajax/illust/1104', '/ajax/user/1104?full=1']);
});

test('946 r7 F-10 D 单作品取数携带获授出口', async (t) => {
  const seen = [];
  const proxySeen = [];
  const server = http.createServer((req, res) => {
    seen.push(req.url);
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ id: 301, tag_string_artist: 'new_d' }));
  });
  await listenFree(server);
  t.after(() => { server.closeAllConnections(); server.close(); });
  const origin = `http://127.0.0.1:${server.address().port}`;
  const proxy = http.createServer((req, res) => {
    proxySeen.push(req.url);
    const target = http.request({ host: '127.0.0.1', port: server.address().port, path: req.url, method: 'GET' }, (upstream) => {
      res.writeHead(upstream.statusCode ?? 502, upstream.headers);
      upstream.pipe(res);
    });
    target.on('error', () => { res.writeHead(502); res.end(); });
    req.pipe(target);
  });
  await listenFree(proxy);
  t.after(() => { proxy.closeAllConnections(); proxy.close(); });
  const egress = { kind: 'proxy', url: `http://127.0.0.1:${proxy.address().port}` };
  const client = createDanbooruClient({ origin });
  const result = await resolveWorkArtist({ source: 'D', workId: '301', clientFor: () => client, egress });
  assert.equal(result.ok, true);
  assert.equal(proxySeen.length, 1);
  assert.equal(proxySeen[0].endsWith('/posts/301.json'), true);
  assert.equal(seen.length, 1);
  assert.equal(seen[0].endsWith('/posts/301.json'), true);
});

test('946 r7 F-09b P 名字反查已得 present 时不重复发存在性请求', async () => {
  let existsCalls = 0;
  const job = createStartupArtistRename({
    markUnavailable: () => {},
    identityRepo: identityRepo(),
    library: library(['144510338 p0 旧名.jpg']),
    resolveNames: async () => ({
      ok: true,
      names: [{ source: 'P', name: 'NewGood' }],
      uid: '1104',
      port: 7911,
      observation: { verdict: 'present', reason: 'user_id_match' },
    }),
    exists: async () => {
      existsCalls += 1;
      return { verdict: 'present' };
    },
  });
  const result = await job.run();
  assert.equal(result.renamed, 1);
  assert.equal(existsCalls, 0);
});

test('946 r10 F-01 wrongUid/topError/challenge200/mixedUid 均保留原名', async (t) => {
  const cases = [
    { name: 'wrongUid', uids: ['88'], illustIds: ['101'], reply: (uid) => ({ userId: '777', name: 'WrongArtist' }) },
    { name: 'topError', uids: ['88'], illustIds: ['101'], reply: () => ({ error: true, body: { userId: '88', name: 'WrongArtist' } }) },
    { name: 'challenge200', uids: ['88'], illustIds: ['101'], reply: (uid) => ({ error: false, body: { userId: uid, name: 'WrongArtist' } }), challenge: true },
    { name: 'mixedUid', uids: ['88', '89'], illustIds: ['101', '102'], reply: (uid) => (uid === '88' ? { error: false, body: { userId: '88', name: 'Good88' } } : { timeout: true }) },
  ];
  for (const item of cases) {
    const calls = [];
    const server = http.createServer((req, res) => {
      calls.push(req.url);
      const illustMatch = req.url.match(/^\/ajax\/illust\/(\d+)$/);
      const userMatch = req.url.match(/^\/ajax\/user\/(\d+)\?full=1$/);
      res.writeHead(item.challenge && userMatch ? 200 : 200, {
        'content-type': 'application/json',
        ...(item.challenge && userMatch ? { 'cf-mitigated': 'challenge' } : {}),
      });
      if (illustMatch) {
        const index = item.illustIds.indexOf(illustMatch[1]);
        return res.end(JSON.stringify({ body: { id: illustMatch[1], userId: item.uids[index], userName: 'Old' } }));
      }
      const uid = userMatch?.[1];
      const value = item.reply(uid);
      if (value?.timeout) return res.end(JSON.stringify({ error: false, body: { userId: uid, name: 'Unverified89' } }));
      return res.end(JSON.stringify(value?.error !== undefined ? value : { error: false, body: value }));
    });
    await listenFree(server);
    t.after(() => { server.closeAllConnections(); server.close(); });
    const origin = `http://127.0.0.1:${server.address().port}`;
    const files = item.illustIds.map((id) => `${id} p0 旧名.jpg`);
    const state = { name: '旧名', folder: '旧名' };
    const repo = identityRepo({
      currentName: () => state.name,
      setCurrentName: (_artistId, name) => { state.name = name; },
      setSourceName: (_artistId, _source, name) => { state.name = name; },
    });
    const lib = {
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
    const publishes = [];
    const job = createStartupArtistRename({
      markUnavailable: () => {},
      identityRepo: repo,
      library: lib,
      resolveNames: async ({ source, workId }) => {
        const index = item.illustIds.indexOf(String(workId));
        const lookup = createArtistRenameLookup({
          clientFor: () => createPixivClient({ origin }),
          observations: new Map(),
        });
        return lookup.resolveNames({ source, workId, egress: { kind: 'direct' } }).then((result) => ({
          ...result,
          port: 7911,
        }));
      },
      publish: (event) => { publishes.push(event); },
    });
    const result = await job.run();
    assert.equal(result.renamed, 0, item.name);
    assert.equal(state.name, '旧名', item.name);
    assert.equal(state.folder, '旧名', item.name);
    assert.deepEqual(publishes, [], item.name);
    assert.equal(result.skipped.length, 1, item.name);
    assert.equal(result.skipped[0].reason, 'artist_uncertain', item.name);
  }
});

test('946 r10 F-02 happyP 同一 UID 只发一次 user 查询', async (t) => {
  const calls = [];
  const server = http.createServer((req, res) => {
    calls.push(req.url);
    res.writeHead(200, { 'content-type': 'application/json' });
    if (req.url.startsWith('/ajax/illust/')) {
      const id = req.url.split('/').pop();
      return res.end(JSON.stringify({ body: { id, userId: '88', userName: 'Old' } }));
    }
    return res.end(JSON.stringify({ error: false, body: { userId: '88', name: 'P_new' } }));
  });
  await listenFree(server);
  t.after(() => { server.closeAllConnections(); server.close(); });
  const lookup = createArtistRenameLookup({ clientFor: () => createPixivClient({ origin: `http://127.0.0.1:${server.address().port}` }), observations: new Map() });
  await lookup.resolveNames({ source: 'P', workId: '101', egress: { kind: 'direct' } });
  await lookup.resolveNames({ source: 'P', workId: '102', egress: { kind: 'direct' } });
  assert.deepEqual(calls, ['/ajax/illust/101', '/ajax/user/88?full=1', '/ajax/illust/102']);
});

test('946 r10 F-04 Y id 查询或分类查询失败时本画师跳过', async () => {
  for (const mode of ['works', 'tags']) {
    const job = createStartupArtistRename({
      markUnavailable: () => {},
      identityRepo: identityRepo(),
      library: library(['201 p0 旧名.jpg', '401 p0 旧名.jpg']),
      resolveNames: async ({ source, workId }) => {
        if (source === 'Y') {
          const clientFor = () => ({
            fetchPosts: async () => (mode === 'works' ? { ok: false, outcome: 'timeout', works: [] } : { ok: true, works: [] }),
            fetchPostTags: async () => (mode === 'tags' ? { ok: false, outcome: 'timeout', tags: {} } : { ok: true, tags: {} }),
          });
          const result = await resolveWorkArtist({ source, workId, clientFor });
          return { ok: result.ok, reason: result.reason, names: [] };
        }
        return { ok: true, names: [{ source: 'D', name: 'D_new' }] };
      },
      publish: () => { throw new Error(`${mode} must not rename`); },
    });
    const result = await job.run();
  assert.equal(result.renamed, 0, mode);
  }
});
