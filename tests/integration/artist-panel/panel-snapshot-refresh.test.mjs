import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const getServer = createSharedServer(before, after);

test('594/626/1098 面板连续读取反映账号原地更新和目录变化，不暴露本机路径', async (t) => {
  const srv = getServer();
  // 启动扫描会移除盘上缺席的目录，等空图库扫描结束再构造缺失目录。
  await t.waitFor(() => assert.match(srv.stdout, /library startup scan completed/), { timeout: 10000 });
  const db = srv.openDb();
  const artist = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  const account = Number(db.prepare(
    "INSERT INTO account (artist_id, platform, account_uid, binding_origin, binding_evidence) VALUES (?, 'Y', '37635', 'auto', '[]')",
  ).run(artist).lastInsertRowid);
  db.prepare("INSERT INTO account_check (account_id, kind) VALUES (?, 'homepage_probe')").run(account);
  db.prepare('INSERT INTO artist_folder (artist_id, rel_path) VALUES (?, ?)').run(artist, 'panel-a');
  async function row() {
    const { status, body } = await srv.request('GET', '/api/artist-panel');
    assert.equal(status, 200);
    assert.equal(Object.hasOwn(body, 'folders'), false);
    const item = body.artists.find(row => row.artistId === artist);
    assert.ok(item, `面板缺少画师 ${artist}`);
    return item;
  }
  const first = await row();
  assert.equal(first.accounts[0].health.state, 'active');
  assert.equal(first.folderModifiedAt, null);
  db.prepare("UPDATE account_check SET state = 'disabled', version = version + 1 WHERE account_id = ?").run(account);
  for (const item of await Promise.all([row(), row()])) {
    assert.equal(item.accounts[0].health.state, 'disabled');
  }
  const folder = path.join(srv.libraryRoot, 'panel-b');
  await mkdir(folder);
  db.prepare('UPDATE artist_folder SET rel_path = ? WHERE artist_id = ?').run('panel-b', artist);
  const moved = await row();
  assert.equal(moved.name, 'panel-b');
  assert.equal(moved.folderModifiedAt, (await stat(folder)).mtimeMs);
});
