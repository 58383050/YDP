// 配置装载与环境变量覆盖的黑盒进程契约测试（零 src/server/config.js 导入）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { findFreePort, startMockHttp, startServer } from '../../helpers/server-contract.mjs';

test('m0-config-env-overrides-and-loopback-only', async (t) => {
  let upstreamHits = 0;
  const upstream = await startMockHttp(t, (_req, res) => {
    upstreamHits += 1;
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end('<html><head><title>CfgArtist - pixiv</title></head><body></body></html>');
  });
  const port = await findFreePort();

  const srv = await startServer(t, {
    port,
    env: {
      R275_HOST: '0.0.0.0', // 822：不得允许覆盖回环地址
      R275_PLATFORM_BASE_URL: upstream.baseUrl,
    },
  });

  // 绑定地址恒为 127.0.0.1 且使用指定端口。
  assert.equal(srv.announcedUrl, `http://127.0.0.1:${port}/`);
  assert.equal(srv.port, port);

  // R275_DATA_DIR / dbFile 生效：数据目录下生成 r275.db。
  assert.equal(fs.existsSync(path.join(srv.dataDir, 'r275.db')), true);

  // R275_LIBRARY_ROOT 生效：经 /api/library/status 观察到指定图库根。
  const status = await srv.request('GET', '/api/library/status');
  assert.equal(status.status, 200);
  assert.equal(path.resolve(status.body.status.root), path.resolve(srv.libraryRoot));

  // R275_PLATFORM_BASE_URL 生效：/api/identify 请求打向指定上游。
  const idRes = await srv.request('POST', '/api/identify', { url: `${upstream.baseUrl}/profile/P/12345` });
  assert.equal(idRes.status, 200);
  assert.ok(upstreamHits >= 1, 'R275_PLATFORM_BASE_URL 必须被后端消费');
});
