import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { A, B, C, makeFolder } from '../library/_fixture.js';
import { fixture } from './_startup-source-discovery-fixture.mjs';

const ids = { one: 104, three: 106 };

async function yFixture(t) {
  let f;
  f = await fixture(t, raw => {
    const url = new URL(raw, 'http://localhost');
    if (url.pathname === '/post.json') {
      const id = url.searchParams.get('tags').match(/\d+/)[0];
      const posts = { 61: ['one', 'two'], 62: ['three', 'four'] };
      const names = posts[id];
      return [200, {
        posts: [{ id: Number(id), tags: names }],
        tags: Object.fromEntries(names.map((name) => [name, 'artist'])),
      }];
    }
    if (url.pathname === '/artist.json') {
      const name = url.searchParams.get('name');
      return [200, ids[name] ? [{ id: ids[name], name }] : []];
    }
    return [404, {}];
  });
  return f;
}

test('25 普通混合目录两位首署作者、未知文件、old/mpkg 与重复扫描保持待确认且不丢件', async (t) => {
  const f = await yFixture(t);
  const { local } = await f.seed({
    local: {
      'yande.re 61 local.jpg': A,
      'yande.re 62 local.jpg': B,
      'unknown.png': C,
    },
  });
  makeFolder(f.libraryRoot, 'local/old', {
    'yande.re 61 old.jpg': B,
    'yande.re 61 old.jpg.rot': '90',
  });
  const packageRoot = path.join(path.dirname(f.libraryRoot), 'packages');
  fs.mkdirSync(packageRoot);
  f.services.pathConfig.setPackageRoot(packageRoot);
  makeFolder(packageRoot, 'local/old', { 'yande.re 61 old.mpkg': C });

  const scan = await f.services.rescan();
  assert.ok(scan.scan.unattributed.includes('local/unknown.png'), '未知文件只进人工核对清单');

  await f.run(local);
  const first = {
    candidates: f.candidates().map((row) => [row.platform, row.account_uid, row.status]),
    accounts: f.repo.listAllAccounts().map((row) => [row.platform, row.account_uid]),
    files: f.services.repo.listFiles(local).map((row) => row.rel_path),
  };
  assert.deepEqual(first.candidates, [['Y', '104', 'pending'], ['Y', '106', 'pending']],
    '两个不同首署作者在证据耗尽后各自待确认，不得静默合并');
  assert.deepEqual(first.accounts, [], '待确认阶段不得提前写个人账号');
  assert.deepEqual(first.files.sort(), [
    'local/old/yande.re 61 old.jpg',
    'local/yande.re 61 local.jpg',
    'local/yande.re 62 local.jpg',
  ]);

  await f.run(local);
  const second = {
    candidates: f.candidates().map((row) => [row.platform, row.account_uid, row.status]),
    accounts: f.repo.listAllAccounts().map((row) => [row.platform, row.account_uid]),
  };
  assert.deepEqual(second.candidates, [['Y', '104', 'pending'], ['Y', '106', 'pending']],
    '重复扫描不得新增候选或账号');
  assert.deepEqual(second.accounts, []);
  assert.equal(f.repo.listAllAccounts().length, 0);
  assert.equal(f.repo.getArtist(local).status, 'pending_identity');
  assert.equal(f.repo.getFetchScope(local), null);
  assert.deepEqual(f.crawl.listAllTasks().filter(task => task.artist_id === local), []);
  assert.deepEqual(fs.readFileSync(path.join(f.libraryRoot, 'local/unknown.png')), C);
  assert.equal(fs.readFileSync(path.join(f.libraryRoot, 'local/old/yande.re 61 old.jpg.rot'), 'utf8'), '90');
  assert.deepEqual(fs.readFileSync(path.join(packageRoot, 'local/old/yande.re 61 old.mpkg')), C,
    '未确认归属时不得移动或改写 mpkg');
});
