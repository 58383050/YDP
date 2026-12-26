// seq 835：链接导入成功后立即创建/复用画师文件夹；同名占用先暂停并弹确认。
// 进程/HTTP/SQLite 黑盒行为契约测试（零 src/server/ 内部导入）。
// 注：真实进程中 Y/D 经 sitePorts 需代理出口 IP 核验，故黑盒采用同走 link-import.js 的 P 作品链接。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { startMockHttp, startServer } from '../../helpers/server-contract.mjs';

const WORK_URL = 'https://www.pixiv.net/artworks/777';

async function startIdentifyServer(t, { artistName = 'solo_artist', uid = '501', preCreateFolder = null } = {}) {
  const platform = await startMockHttp(t, (req, res) => {
    const u = new URL(req.url, 'http://127.0.0.1');
    const json = (status, body) => {
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(body));
    };
    if (u.pathname === '/ajax/illust/777') {
      return json(200, {
        error: false,
        body: { id: '777', userId: String(uid), userName: artistName, tags: { tags: [] } },
      });
    }
    if (u.pathname === `/ajax/user/${uid}`) {
      return json(200, { error: false, body: { userId: Number(uid), name: artistName } });
    }
    return json(404, { error: true, body: [] });
  });

  const srv = await startServer(t, {
    prefix: 'r275-835-folder-',
    env: { R275_PLATFORM_BASE_URL: platform.baseUrl },
    prepare: ({ libraryRoot }) => {
      if (preCreateFolder) fs.mkdirSync(path.join(libraryRoot, preCreateFolder), { recursive: true });
    },
  });
  const db = srv.openDb();
  const stmt = db.prepare('UPDATE source_adapter SET target_domain = ? WHERE source = ?');
  for (const source of ['P', 'Y', 'D']) stmt.run(platform.baseUrl, source);
  return { srv, db };
}

test('835 链接导入成功后立即创建同名画师文件夹', async (t) => {
  const { srv, db } = await startIdentifyServer(t);
  const res = await srv.request('POST', '/api/identify', { url: WORK_URL, createArtist: true });
  assert.equal(res.status, 200);
  assert.equal(res.body.outcome, 'ok');
  const accounts = db.prepare('SELECT * FROM account').all();
  assert.equal(accounts.length, 1, '链接导入须落库账号');
  const folder = db.prepare('SELECT * FROM artist_folder WHERE artist_id = ?').get(accounts[0].artist_id);
  assert.ok(folder, '导入成功后必须立即创建对应画师文件夹');
  assert.equal(folder.rel_path, 'solo_artist');
  assert.equal(fs.existsSync(path.join(srv.libraryRoot, 'solo_artist')), true);
});

test('835 同名文件夹已存在时复用该画师，不重复建档', async (t) => {
  const { srv, db } = await startIdentifyServer(t, { preCreateFolder: 'solo_artist' });
  assert.equal((await srv.request('POST', '/api/library/rescan')).status, 200);
  const owner = db.prepare('SELECT artist_id FROM artist_folder WHERE rel_path = ?').get('solo_artist').artist_id;

  const paused = await srv.request('POST', '/api/identify', { url: WORK_URL, createArtist: true });
  assert.equal(paused.status, 409, '同名目录先暂停确认');
  assert.equal(paused.body?.ownerArtistId, owner);

  const res = await srv.request('POST', '/api/identify', { url: WORK_URL, createArtist: false, artistId: owner });
  assert.equal(res.status, 200);
  assert.equal(res.body.outcome, 'ok');
  const accounts = db.prepare('SELECT * FROM account').all();
  assert.equal(accounts.length, 1);
  assert.equal(accounts[0].artist_id, owner, '同名文件夹已存在时须关联复用原画师');
  assert.equal(db.prepare('SELECT rel_path FROM artist_folder WHERE artist_id = ?').get(owner).rel_path, 'solo_artist');
  assert.equal(db.prepare('SELECT COUNT(*) AS cnt FROM artist').get().cnt, 1, '不得为同名文件夹另建第二个画师');
});

test('835 同名文件夹归属他人时暂停导入并返回确认信息', async (t) => {
  const { srv, db } = await startIdentifyServer(t, { preCreateFolder: 'solo_artist' });
  assert.equal((await srv.request('POST', '/api/library/rescan')).status, 200);
  const owner = db.prepare('SELECT artist_id FROM artist_folder WHERE rel_path = ?').get('solo_artist').artist_id;

  const res = await srv.request('POST', '/api/identify', { url: WORK_URL, createArtist: true });
  assert.equal(res.status, 409, '占用须以 409 暂停并请求确认');
  const msg = res.body?.error ?? res.body?.message ?? '';
  assert.match(msg, /[\u4e00-\u9fa5]/, `确认提示必须为中文，当前：${msg}`);
  assert.notEqual(msg, 'artist_folder_conflict', '不得把英文内部码原样抛给用户');
  assert.equal(res.body?.folder, 'solo_artist', '确认响应须携带冲突文件夹');
  assert.equal(res.body?.ownerArtistId, owner, '确认响应须携带当前占用画师');
});
