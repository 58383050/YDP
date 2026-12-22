import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fork, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { createRequire } from 'node:module';

import sharp from 'sharp';
import { migrate, openDatabase } from '../../../src/server/db.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createPortRun } from '../../../src/server/crawl/port-run.js';
import { createCrawlStartup } from '../../../src/server/crawl/startup.js';
import { createCoverGenerator } from '../../../src/server/cover/generator.js';
import { createCoverCache } from '../../../src/server/cover/cache.js';
import { seedReading } from './640-scale-fixture.mjs';

function temporaryDir(context) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-reading-'));
  context.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('640 restarting reads only requested cover metadata and purges untouched variants', context => {
  const dataDir = temporaryDir(context);
  const original = createCoverCache({ dataDir });
  for (const artistId of [1, 2]) {
    original.write({ workId: artistId, artistId, variant: 'thumb', bytes: Buffer.of(1) });
  }
  const reads = context.mock.method(fs, 'readdirSync');
  const cache = createCoverCache({ dataDir });
  assert.equal(reads.mock.callCount(), 0);
  cache.purgeArtist(1);
  assert.equal(cache.has(1, null, 'thumb'), false);
  assert.equal(cache.has(2, null, 'thumb'), true);
  assert.equal(cache.has(2), false);
});

test('640 desktop never starts after a failed build or missing manifest', { skip: process.platform !== 'win32' }, context => {
  const dir = temporaryDir(context);
  fs.mkdirSync(path.join(dir, 'tools'));
  for (const name of ['启动R275.bat', 'tools/desktop-build.cjs']) {
    fs.copyFileSync(new URL('../../../' + name, import.meta.url), path.join(dir, name));
  }
  for (const code of [1, 0]) {
    fs.writeFileSync(path.join(dir, 'npm.cmd'), '@echo fixture-build\r\n@exit /b ' + code + '\r\n');
    const result = spawnSync(process.env.ComSpec, ['/d', '/c', 'call', '启动R275.bat'], {
      cwd: dir, windowsHide: true, timeout: 15000, input: '\n', encoding: 'utf8',
      env: { ...process.env, R275_DATA_DIR: dir, npm_config_script_shell: process.env.ComSpec },
    });
    assert.ifError(result.error);
    assert.equal(result.status, 1);
    assert.match(result.stdout, /fixture-build/);
    assert.match(result.stderr, /Web build failed/);
    assert.doesNotMatch(result.stdout, /Starting server/);
  }
});

test('640 desktop reuses current assets and rebuilds missing or stale output', context => {
  const dir = temporaryDir(context);
  const { currentBuild, stampPlugin } = createRequire(import.meta.url)('../../../tools/desktop-build.cjs');
  for (const folder of ['tools', 'src/web', 'src/shared', 'src/server', 'dist/web/assets']) {
    fs.mkdirSync(path.join(dir, folder), { recursive: true });
  }
  const file = name => path.join(dir, name);
  const input = file('src/web/main.js');
  const asset = file('dist/web/assets/entry.js');
  const dep = file('src/server/used.js');
  for (const name of ['tools/desktop-build.cjs','src/web/main.js','package.json','package-lock.json','vite.config.js','src/server/used.js']) {
    fs.writeFileSync(file(name), 'a');
  }
  assert.equal(currentBuild(dir), false);
  fs.writeFileSync(file('dist/web/index.html'), '<script src="/assets/entry.js"></script>');
  fs.writeFileSync(asset, 'ok');
  const plugin = stampPlugin(dir);
  plugin.buildStart();
  plugin.writeBundle.call({ getModuleIds: () => [dep] });
  assert.equal(currentBuild(dir), true);
  fs.utimesSync(input, 1, Date.now()/1000 + 100);
  fs.utimesSync(file('src/web'), 1, Date.now()/1000 + 100);
  assert.equal(currentBuild(dir), true);
  fs.writeFileSync(input, 'b');
  fs.utimesSync(input, 1, 1);
  assert.equal(currentBuild(dir), false);
  fs.writeFileSync(input, 'a');
  fs.writeFileSync(dep,'b');
  assert.equal(currentBuild(dir), false);
  fs.writeFileSync(dep,'a');
  fs.writeFileSync(file('src/shared/new.js'),'');
  assert.equal(currentBuild(dir),false);
  fs.unlinkSync(file('src/shared/new.js'));
  assert.equal(currentBuild(dir),true);
  fs.writeFileSync(asset,'no');
  assert.equal(currentBuild(dir), false);
  fs.unlinkSync(asset);
  assert.equal(currentBuild(dir), false);
});

test('640 background membership yields and a new view cancels unchecked pages', async () => {
  const visited = [];
  const generator = createCoverGenerator({ cache: { has(id) { visited.push(id); return true; } } });
  generator.schedule({ rest: Array.from({ length: 500 }, (_, index) => ({ workId: index + 1 })) });
  assert.ok(visited.length > 0 && visited.length < 500);
  const before = visited.length;
  generator.schedule({ rest: [{ workId: 501 }] });
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(visited.slice(before), [501]);
});

async function launch(context, corrupt, knownOwner = false) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-reader-'));
  await seedReading(dataDir);
  const owner = openDatabase(path.join(dataDir, 'r275.db'));
  if (knownOwner) owner.prepare(`
    UPDATE work_meta SET tags_json = ?, meta_source = 'Y', updated_at = 1
  `).run(JSON.stringify({ tags: ['Reader'], types: { Reader: 'artist' } }));
  owner.close();
  const original = await sharp({ create: { width: 1700, height: 800, channels: 3, background: 'red' } }).png().toBuffer();
  fs.writeFileSync(path.join(dataDir, 'original.png'), original);
  if (corrupt) {
    const db = openDatabase(path.join(dataDir, 'r275.db'));
    db.exec(`CREATE TABLE broken(value INTEGER CHECK(value > 0));
      PRAGMA ignore_check_constraints = ON; INSERT INTO broken VALUES(-1)`);
    db.close();
  }
  const child = fork('src/server/main.js', ['--desktop'], {
    execArgv: ['--import=' + new URL('./640-desktop-hooks.mjs', import.meta.url).href],
    env: { ...process.env, R275_DATA_DIR: dataDir, R275_LIBRARY_ROOT: path.join(dataDir, 'library'), R275_PORT: '0' },
    silent: true,
  });
  const exit = once(child, 'exit');
  const waiting = Promise.withResolvers();
  const address = Promise.withResolvers();
  const finished = Promise.withResolvers();
  child.on('message', message => {
    if (message.saved) child.emit('saved', message);
    else if (message === 'waiting') waiting.resolve();
    else address.resolve(message);
  });
  const log = corrupt ? child.stderr : child.stdout;
  log.setEncoding('utf8').on('data', line => {
    if (line.includes(corrupt ? 'database check failed' : 'library startup scan started')) finished.resolve();
  });
  context.after(async () => {
    child.kill();
    await exit;
    fs.rmSync(dataDir, { recursive: true, force: true });
  });
  const failure = exit.then(() => assert.fail('early exit'));
  const [url] = await Promise.race([Promise.all([address.promise, waiting.promise]), failure]);
  const get = async route => (await fetch(new URL(route, url))).json();
  return {
    url, get, original, dataDir,
    nextFile: () => once(child, 'saved'),
    finish() { child.send('continue'); return Promise.race([finished.promise, failure]); },
  };
}

test('640 desktop serves writes, events and paged covers while quick_check is pending', { timeout: 30000 }, async context => {
  context.diagnostic('启动桌面服务并等待 quick_check 暂停');
  const { url, get, finish, original, nextFile } = await launch(context, false);
  context.diagnostic('读取健康状态、写入并回读偏好与面板');
  const health = await get('api/health');
  const write = (route, body, method = 'POST') => fetch(new URL(route, url), {
    method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const pref = 'api/ui-prefs/task_split_ratio';
  const saved = await write(pref, { value: 0.37 }, 'PUT');
  assert.equal(saved.status, 200);
  assert.equal(health.status, 'ok');
  assert.deepEqual(await get('api/platform/connection'), { connected: true });
  assert.equal(Number((await get(pref)).value), 0.37);
  assert.ok(Array.isArray((await get('api/notifications')).cards));
  assert.ok(Array.isArray((await get('api/download/panel')).running));
  context.diagnostic('连接画师事件流');
  const events = await fetch(new URL('api/artist-panel/stream', url));
  const reader = events.body.pipeThrough(new TextDecoderStream()).getReader();
  context.after(() => reader.cancel().catch(() => {}));
  assert.match((await reader.read()).value, /: connected/);
  const select = selected => write('api/artists/1/selection', { selected });
  context.diagnostic('取消勾选并等待 identity-changed');
  assert.equal((await select(false)).status, 200);
  assert.match((await reader.read()).value, /event: identity-changed/);
  assert.equal((await select(true)).status, 200);
  context.diagnostic('恢复勾选后读取瀑布流、封面与第二页');
  const view = await get('api/waterfall');
  assert.equal(view.items?.length, 40, view.error);
  const response = await fetch(new URL(`api/cover/${view.items[0].workId}?variant=thumb`, url));
  assert.equal(response.status, 200);
  assert.ok((await response.arrayBuffer()).byteLength > 0);
  const next = await get(`api/waterfall/page?viewId=${view.viewId}&version=${view.version}&page=2`);
  assert.equal(next.page, 2);
  context.diagnostic('清除并重新生成封面');
  assert.equal((await write('api/cover/purge-artist', { artistId: 1 })).status, 204);
  const thumb = new URL(`api/cover/${next.items[0].workId}?variant=thumb`, url);
  const regenerated = await fetch(thumb);
  assert.equal(regenerated.status, 200);
  const metadata = await sharp(Buffer.from(await regenerated.arrayBuffer())).metadata();
  assert.equal(metadata.width, 320);
  assert.equal((await fetch(thumb + '&localOnly=1')).status, 200);
  for (const [index, tier] of [2, 3, 4, 5, null].entries()) {
    context.diagnostic(`提交下载 tier=${tier}`);
    const stored = nextFile();
    const download = await write('api/download/request', {
      workId: view.items[index].workId, tier, angle: 0, force: tier === null,
    });
    const result = await download.json();
    if (index === 0) {
      assert.deepEqual(result, { accepted: true, created: false, reason: 'source_deferred' });
      context.diagnostic('检查放行前的等待队列');
      const panel = await get('api/download/panel');
      assert.ok(panel.running.some(row => row.workId === view.items[index].workId && row.status === 'waiting'));
      assert.ok(!panel.history.some(row => row.workId === view.items[index].workId));
      context.diagnostic('放行 quick_check 并等待启动扫描');
      await finish();
    } else {
      assert.equal(result.accepted, true, JSON.stringify(result));
      if (!result.created) assert.equal(result.reason, 'source_deferred');
    }
    context.diagnostic(`等待原图写盘事件 tier=${tier}`);
    const [{ saved: target, beforeCheckRelease }] = await stored;
    assert.equal(beforeCheckRelease, false, '检查闸门未释放时不得写入原图');
    assert.equal(path.basename(path.dirname(target)), tier === null ? 'Reader' : String(tier));
    assert.deepEqual(fs.readFileSync(target), original);
  }
  context.diagnostic('复查健康状态与第三页');
  assert.equal((await get('api/health')).status, 'ok');
  assert.equal((await get(`api/waterfall/page?viewId=${view.viewId}&version=${view.version}&page=3`)).page, 3);
});

test('640 归属已知时也必须等 quick_check 放行才写原图', { timeout: 30000 }, async context => {
  const { url, get, finish, nextFile, original } = await launch(context, false, true);
  const { workId } = (await get('api/waterfall')).items[0];
  const stored = nextFile();
  const response = await fetch(new URL('api/download/request', url), {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ workId, tier: 5 }),
  });
  const result = await response.json();
  assert.equal(result.accepted, true);
  const panel = await get('api/download/panel');
  assert.ok(panel.running.some(row => row.workId === workId && ['pending', 'waiting'].includes(row.status)));
  assert.ok(!panel.history.some(row => row.workId === workId));
  await finish();
  const [{ saved: target, beforeCheckRelease }] = await stored;
  assert.equal(beforeCheckRelease, false);
  assert.equal(path.basename(path.dirname(target)), '5');
  assert.deepEqual(fs.readFileSync(target), original);
});

test('640 failed desktop quick_check takes business routes offline on the same port', { timeout: 30000 }, async context => {
  const { url, get, finish, dataDir } = await launch(context, true);
  assert.equal((await get('api/health')).status, 'ok');
  const writer = openDatabase(path.join(dataDir, 'r275.db'));
  writer.exec('UPDATE broken SET value = 1');
  writer.close();
  await finish();
  assert.equal((await get('api/health')).status, 'db_corrupt');
  assert.equal((await fetch(new URL('api/waterfall', url))).status, 404);
  assert.equal((await fetch(new URL('api/cover/purge-artist', url), { method: 'POST' })).status, 404);
});

test('640 history restart does not interrupt or replace live requests', async context => {
  const dataDir = temporaryDir(context);
  const db = openDatabase(path.join(dataDir, 'history.db'));
  migrate(db);
  const repo = createCrawlRepository(db);
  const pending = { port: 7911, ts: 1, kind: 'request', outcome: 'pending', nodeRef: 'old', detail: { collectionId: 'old' } };
  repo.appendPortObservation(pending);
  const boundary = repo.observationBoundary();
  const prior = Promise.withResolvers();
  const run = createPortRun(repo, 2, prior.promise);
  const current = { ...pending, ts: 2, nodeRef: 'new', detail: { collectionId: 'new' } };
  const id = repo.appendPortObservation(current);
  run.append(id, current);
  assert.equal(repo.interruptPendingRequests(boundary), 1);
  assert.equal(repo.getPortObservation(id).outcome, 'pending');
  const latest = repo.latestObservationPerPort(boundary);
  assert.equal(latest.get(7911).id, boundary);
  prior.resolve({ latest, lastNodes: repo.latestNodeRefPerPort({ boundary }) });
  await prior.promise;
  assert.equal(run.latest.get(7911).id, id);
  assert.equal(run.lastNodes.get(7911), 'new');
  db.close();
});

test('640 startup registration yields between batches and publishes once after all artists', async () => {
  const artists = Array.from({ length: 48 }, (_, index) => index + 1);
  const tasks = [];
  const published = [];
  const startup = createCrawlStartup({
    identityRepo: { listFetchScope: () => artists, getFetchScope: () => true, listAccounts: () => [] },
    rounds: { ensureStartupRound: () => ({ id: 1 }), admitStartupTask: round => round },
    scheduler: { recover() {}, ensureTask({ artistId }) { tasks.push(artistId); return { created: true }; } },
    queue: { recover() {} }, publish: () => published.push(tasks.length),
  });
  const registered = startup.register(Promise.resolve(true));
  await Promise.resolve();
  assert.ok(tasks.length > 0 && tasks.length < artists.length);
  await registered;
  assert.deepEqual(tasks, artists);
  assert.deepEqual(published, [artists.length]);
});
