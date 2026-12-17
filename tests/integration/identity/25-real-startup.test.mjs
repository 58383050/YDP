import test from 'node:test';
import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { writeBinding } from '../../../src/server/identity/binding.js';
import { contentKeyOfBytes } from '../../../src/server/library/content-key.js';
import { createLibraryServices } from '../../../src/server/library/routes.js';
import { A, B, makeFolder } from '../library/_fixture.js';
import { fakeProxyLine } from '../platform/_fixture.js';
import { listenFree } from '../_listen.js';
import { fixtureInterval } from '../_fixture-interval.mjs';

// Keep the real Y dispatcher and HTTP proxy. Only the socket destination
// changes in the child, so a developer's own proxy is never contacted.
function preload(port, scenario) {
  const code = `
    ${fixtureInterval('Y')}
    import net from 'node:net';
    import fs from 'node:fs';
    const connect = net.Socket.prototype.connect;
    net.Socket.prototype.connect = function (...args) {
      const options = Array.isArray(args[0]) ? args[0][0] : args[0];
      if (Number(options.port) !== 8377) throw new Error('unexpected connection ' + options.port);
      options.port = ${port};
      options.host = '127.0.0.1';
      return connect.apply(this, args);
    };
    const read = fs.promises.readFile;
    let busy = ${scenario === 'locked' ? 'Infinity' : Number(scenario === 'busy')};
    fs.promises.readFile = async function (file, ...args) {
      if (${scenario === 'stalled'} && String(file).endsWith('999999 a0.jpg')) {
        console.log('unrelated original blocked');
        await new Promise(resolve => process.once('message', resolve));
        console.log('unrelated original released');
      }
      if (busy && String(file).endsWith('1136180 2sham.jpg')) {
        busy--;
        console.log('busy original');
        throw Object.assign(new Error('sharing violation'), { code: 'EBUSY' });
      }
      return read(file, ...args);
    };
  `;
  return '--import=data:text/javascript;base64,' + Buffer.from(code).toString('base64');
}

for (const scenario of ['normal', 'busy', 'locked', 'limited', 'stalled', 'cross']) {
  test('25 main rechecks 159 persisted artists including #7 over Y proxy: ' + scenario, async t => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-main-25-'));
    const libraryRoot = path.join(dir, 'library');
    const db = openDatabase(path.join(dir, 'r275.db'));
    let child, exited;
    t.after(async () => {
      child?.kill();
      await exited;
      db.close();
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
    });
    migrate(db);
    const repo = createIdentityRepository(db);
    const library = createLibraryServices({ db, identityRepo: repo, config: { libraryRoot } });
    for (let i = 0; i < 6; i++) makeFolder(libraryRoot, 'a' + i, {});
    if (scenario === 'stalled') makeFolder(libraryRoot, 'a0', { '999999 a0.jpg': A });
    await library.rescan();
    const cross = scenario === 'cross';
    makeFolder(libraryRoot, '2sham', cross
      ? { '61 p0 2sham.jpg': A, '62 p0 2sham.jpg': B, '63 p0 2sham.jpg': Buffer.concat([A, B]) }
      : { '1136180 2sham.jpg': A, '1073414 2sham.jpg': B });
    await library.rescan();
    assert.equal(repo.currentName(7), '2sham');
    repo.addCandidate({ artistId: 7, platform: 'Y', accountUid: '37633', displayName: '2sham',
      evidence: (cross ? ['61', '62'] : ['1136180', '1073414']).map(workId => ({ kind: 'local_work_candidate',
        source: cross ? 'P' : 'Y', workId, url: 'http://y.test/post/show/' + (cross ? Number(workId) + 100 : workId) })) });
    const artists = new Map();
    for (let i = 1; i <= 158; i++) {
      const name = 'other' + i;
      const id = 20000 + i;
      artists.set(id, name);
      makeFolder(libraryRoot, name, { [id + ' ' + name + '.jpg']: A });
    }
    await library.rescan();
    for (const [id, name] of artists) {
      repo.addCandidate({ artistId: library.repo.findFolderByRelPath(name).artist_id,
        platform: 'Y', accountUid: String(id), displayName: name, evidence: [] });
    }
    assert.equal(repo.pendingArtistIds().size, 159);
    const a0 = library.repo.findFolderByRelPath('a0').artist_id;
    const a1 = library.repo.findFolderByRelPath('a1').artist_id;
    if (scenario === 'stalled') {
      writeBinding(repo, { artistId: a1, platform: 'Y', accountUid: '60001', displayName: 'a1' });
      makeFolder(libraryRoot, 'a0', { '999999 a0.jpg': B });
      assert.equal(library.repo.getFile(a0, 'a0/999999 a0.jpg').contentKey, contentKeyOfBytes(A));
    }
    const works = new Set();
    const anchors = [];
    const origin = http.createServer((req, res) => {
      const url = new URL(req.url, 'http://y.test');
      const tag = url.searchParams.get('tags');
      let body = [];
      if (cross && tag?.startsWith('source:')) {
        const pid = Number(tag.match(/\d+/)[0]);
        anchors.push(pid);
        body = [{ id: pid + 100, source: 'https://www.pixiv.net/artworks/' + pid }];
      }
      if (url.pathname === '/post.json' && tag?.startsWith('id:')) {
        const id = Number(tag.slice(3));
        const name = artists.get(id) ?? '2sham';
        works.add(id);
        if (scenario === 'limited') return res.writeHead(429, { 'Retry-After': '60' }).end();
        body = { posts: [{ id, tags: name }], tags: { [name]: 'artist' } };
      }
      if (url.pathname === '/artist.json' && url.searchParams.has('name')) {
        const name = url.searchParams.get('name');
        if (name === '2sham' || name.startsWith('other')) {
          body = [{ id: name === '2sham' ? 37633 : 20000 + Number(name.slice(5)), name }];
        }
      }
      res.end(JSON.stringify(body));
    });
    const base = 'http://127.0.0.1:' + await listenFree(origin);
    t.after(() => origin.close());
    db.prepare("UPDATE source_adapter SET target_domain = ? WHERE source = 'Y'").run(base);
    const { port, state } = await fakeProxyLine(t, { loopbackOnly: true });
    child = fork(new URL('../../../src/server/main.js', import.meta.url), {
      silent: true, execArgv: [preload(port, scenario)],
      env: { ...process.env, R275_DATA_DIR: dir, R275_LIBRARY_ROOT: libraryRoot, R275_PORT: '0' },
    });
    exited = once(child, 'exit');

    let output = '';
    for (const pipe of [child.stdout, child.stderr]) pipe.on('data', chunk => { output += chunk; });
    const deadline = Date.now() + 30000;
    while (child.exitCode === null && Date.now() < deadline && repo.pendingArtistIds().size
      && !output.includes('library startup scan failed')
      && !output.includes('source=Y outcome=http_429')) await delay(25);
    t.diagnostic(JSON.stringify({ scenario, forwarded: state.forward.length, works: works.size, pending: repo.pendingArtistIds().size }));
    assert.match(output, /library startup scan started/);
    if (scenario === 'locked') {
      assert.match(output, /library startup scan failed/);
      assert.equal(output.match(/busy original/g)?.length, 4);
      assert.deepEqual(state.forward.map(request => request.path), [base + '/artist.json?limit=25&page=1']);
      assert.equal(works.size, 0);
      assert.equal(repo.pendingArtistIds().size, 159);
      return;
    }
    assert.equal(output.includes('busy original'), scenario === 'busy', output);
    assert.match(output, /startup identity discovery started pending=159/);
    if (scenario === 'limited') {
      assert.match(output, /source=Y outcome=http_429/);
      assert.equal(works.size, 1);
      assert.equal(repo.pendingArtistIds().size, 159);
      assert.deepEqual(repo.listAccounts(7), []);
      return;
    }
    assert.equal(repo.listArtistCandidates(7)[0].status, 'confirmed', output);
    assert.equal(repo.pendingArtistIds().size, 0, output);
    assert.ok(state.forward.length > 0);
    if (cross) assert.deepEqual(anchors.sort(), [61, 62, 63]);
    const targets = cross ? [161, 162, 163] : [1136180, 1073414];
    assert.deepEqual(works, new Set([...targets, ...artists.keys()]));
    if (scenario === 'stalled') {
      assert.match(output, /unrelated original blocked/);
      assert.doesNotMatch(output, /unrelated original released/);
      const tasks = db.prepare('SELECT status FROM crawl_task WHERE artist_id = ?').all(a1);
      t.diagnostic(JSON.stringify({ beforeScanRelease: tasks }));
      assert.deepEqual(tasks.map(t => t.status), ['done']);
      assert.ok(db.prepare("SELECT 1 FROM port_observation WHERE port=8377 AND kind='request' AND outcome='ok'").get());
      child.send('resume');
      while (!output.includes('library startup scan completed') && Date.now() < deadline) await delay(25);
      assert.match(output, /unrelated original released[\s\S]*library startup scan completed/);
      assert.equal(library.repo.getFile(a0, 'a0/999999 a0.jpg').contentKey, contentKeyOfBytes(B));
    }
    assert.deepEqual(repo.listAccounts(7).map(a => [a.account_uid, a.binding_origin]), [['37633', 'auto']]);
  });
}
