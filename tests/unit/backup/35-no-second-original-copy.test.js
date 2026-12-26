// B07 M1 seq 35 (G-CAND-40): 不新增原图第二份本地副本备份；图库目录加文件不影响备份字节，备份目录无原图。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { startServer } from '../../helpers/server-contract.mjs';

test('35 原图文件不进入备份且图库增减未入库原图不改变备份内容，无 backup-originals 入口', async (t) => {
  const srv = await startServer(t, {
    prefix: 'r275-35-',
    prepare: ({ libraryRoot }) => fs.mkdirSync(path.join(libraryRoot, 'artistA')),
  });
  // 等目录登记完成，两个快照之间只增加未入库文件。
  const deadline = Date.now() + 15000;
  while (!(await srv.request('GET', '/api/artist-panel')).body.artists.length) {
    assert.ok(Date.now() < deadline, '画师目录未登记');
    await new Promise(resolve => setTimeout(resolve, 25));
  }
  const artistDir = path.join(srv.libraryRoot, 'artistA');

  const first = await srv.request('POST', '/api/backup/run', {});
  assert.equal(first.status, 200);
  for (let i = 0; i < 10; i += 1) {
    fs.writeFileSync(path.join(artistDir, `img_${i}.png`), Buffer.from([0x89, 0x50, 0x4e, 0x47, i]));
  }
  const second = await srv.request('POST', '/api/backup/run', {});
  assert.equal(second.status, 200);

  assert.equal(second.body.meta.dataHash, first.body.meta.dataHash, '未写管理库的新增磁盘原图不改变备份数据 hash');
  const listed = await srv.request('GET', '/api/backup/list');
  assert.equal(listed.status, 200);
  for (const name of fs.readdirSync(listed.body.dir)) {
    assert.equal(/\.(jpg|jpeg|png|webp|avif|gif)$/i.test(name), false, `备份目录不得含图片文件：${name}`);
  }

  for (const urlPath of ['/api/backup/originals', '/api/backup/image-copy', '/api/backup/second-copy']) {
    const res = await srv.request('POST', urlPath, {});
    assert.ok(res.status === 404 || res.status === 405, `不得存在原图第二副本备份路由：${urlPath}`);
  }
});
