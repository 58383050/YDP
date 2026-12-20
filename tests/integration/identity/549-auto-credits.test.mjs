import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fixture } from './_startup-source-discovery-fixture.mjs';
import { A, B, C, makeFolder } from '../library/_fixture.js';
import { createCreditImport } from '../../../src/server/identity/credit-import.js';

test('549 mixed local folder imports y1/y2/y3 from ordered work tags and reuses each account on rescan', async context => {
  const names = ['y1', 'y2', 'y3'];
  const images = [A, B, C];
  let importer;
  const env = await fixture(context, raw => {
    const url = new URL(raw, 'http://localhost');
    if (url.pathname === '/post.json') {
      const id = Number(url.searchParams.get('tags').slice(3));
      const first = names[id - 101];
      const second = names[(id - 100) % names.length];
      return [200, { posts:[{ id, tags:`studio ${first} ${second}` }],
        tags:{ [second]:'artist', studio:'circle', [first]:'artist' } }];
    }
    if (url.pathname === '/artist.json') {
      const name = url.searchParams.get('name');
      return [200, [{ id:201 + names.indexOf(name), name }]];
    }
    return [404, {}];
  }, { splitLocal: (...args) => importer.splitLocal(...args) });
  const files = names.map((name, index) => `yande.re ${101 + index} studio ${name}.jpg`);
  const { studio } = await env.seed({ studio:Object.fromEntries(files.map((file, index) => [file, images[index]])) });
  const packageRoot = makeFolder(path.dirname(env.libraryRoot), 'packages', {});
  env.services.pathConfig.setPackageRoot(packageRoot);
  makeFolder(packageRoot, 'studio', Object.fromEntries(files.map(file => [file.replace('.jpg', '.mpkg'), A])));
  const discovered = [];
  importer = createCreditImport({ db:env.db, repo:env.repo, library:env.services, clientFor:env.clientFor,
    assignOwner() {}, publish() {}, discoverArtist: id => discovered.push(id) });
  env.startup.register();
  await env.run(studio);
  await Promise.all(env.wakeups);
  assert.deepEqual(env.fetched.sort(), [['Y','201'],['Y','202'],['Y','203']]);
  assert.equal(discovered.length, 3);
  for (const [index, name] of names.entries()) {
    const owner = env.services.repo.findFolderByRelPath(name).artist_id;
    assert.ok(discovered.includes(owner));
    assert.deepEqual(env.repo.listAccounts(owner).map(row => row.account_uid), [String(201 + index)]);
    assert.deepEqual(fs.readFileSync(path.join(env.libraryRoot, name, files[index])), images[index]);
    assert.deepEqual(fs.readFileSync(path.join(packageRoot, name, files[index].replace('.jpg', '.mpkg'))), A);
    await env.run(owner);
  }
  assert.equal(discovered.length, 3);
  assert.deepEqual(env.services.repo.listFiles(studio), []);
});
