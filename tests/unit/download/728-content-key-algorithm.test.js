// 728／716（一审 r13 §2.6.2／§2.8）：同一份字节的内容身份只有一个算法实现（MD5 十六进制）。
import crypto from 'node:crypto';
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const getServer = createSharedServer(before, after, { prefix: 'r275-728-' });

test('728 内容摘要算法唯一：扫描入库文件按 MD5 生成且同字节文件同键', async () => {
  const srv = getServer();
  const artistDir = path.join(srv.libraryRoot, 'artistA');
  fs.mkdirSync(artistDir, { recursive: true });
  const bytesA = Buffer.from('abc-content-key-proof');
  const bytesB = Buffer.from('abc-content-key-proof');
  const bytesC = Buffer.from('xyz-different-content');
  const expectedKey = crypto.createHash('md5').update(bytesA).digest('hex');
  const expectedOther = crypto.createHash('md5').update(bytesC).digest('hex');

  const db = srv.openDb();
  try {
    db.prepare("INSERT INTO artist (id, source_names, status) VALUES (1, '{\"Y\":\"artistA\"}', 'confirmed')").run();
    db.prepare("INSERT INTO artist_folder (artist_id, rel_path) VALUES (1, 'artistA')").run();
  } finally {
    db.close();
  }

  fs.writeFileSync(path.join(artistDir, 'yande.re 1001 artistA.jpg'), bytesA);
  fs.writeFileSync(path.join(artistDir, 'yande.re 1002 artistA.jpg'), bytesB);
  fs.writeFileSync(path.join(artistDir, 'yande.re 1003 artistA.jpg'), bytesC);

  const scan = await srv.request('POST', '/api/library/rescan', {});
  assert.equal(scan.status, 200);

  const checkDb = srv.openDb({ readOnly: true });
  try {
    const rows = checkDb.prepare('SELECT rel_path, content_key FROM local_file ORDER BY rel_path').all();
    const byPath = Object.fromEntries(rows.map((r) => [r.rel_path, r.content_key]));
    assert.equal(byPath['artistA/yande.re 1001 artistA.jpg'], expectedKey, '入库摘要必须是字节的 md5');
    assert.equal(byPath['artistA/yande.re 1002 artistA.jpg'], expectedKey, '同字节文件必须得出相同内容键');
    assert.equal(byPath['artistA/yande.re 1003 artistA.jpg'], expectedOther, '不同字节文件得出各自 md5');
  } finally {
    checkDb.close();
  }
});
