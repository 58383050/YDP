import assert from 'node:assert/strict';
import { test } from 'node:test';
import sharp from 'sharp';
import { startMockHttp, startServer } from '../../helpers/server-contract.mjs';

const SAVED = '/api/settings/source-priorities';
const PNG = await sharp({
  create: { width: 1700, height: 770, channels: 3, background: { r: 255, g: 255, b: 255 } },
}).png().toBuffer();

// 本地模拟 Booru 实例：无效凭据拒绝，其余端点可取。
async function startBooru(t) {
  const mock = await startMockHttp(t, (req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.searchParams.get('login') === 'invalid') {
      res.writeHead(403).end();
      return;
    }
    if (url.pathname === '/data/1.jpg') {
      res.writeHead(200, { 'Content-Type': 'image/png' }).end(PNG);
      return;
    }
    if (url.pathname === '/artist.json') {
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify([{ id: 5, name: 'a' }]));
      return;
    }
    if (url.pathname === '/tag.json') {
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify([{ id: 1, name: 'tag' }]));
      return;
    }
    const posts = url.pathname === '/post.json'
      ? [{ id: 1, md5: 'a', file_url: `http://${req.headers.host}/data/1.jpg` }]
      : [];
    res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(posts));
  });
  return mock.baseUrl;
}

test('516 a pending source joins all three orders when verification passes and can then be reordered', async (t) => {
  const origin = await startBooru(t);
  const app = await startServer(t, { prefix: 'r275-516-' });
  const get = async () => (await app.request('GET', SAVED)).body;
  const put = (body) => app.request('PUT', SAVED, body);
  const verify = (source, targetOrigin) =>
    app.request('POST', '/api/sources/instances', { source, origin: targetOrigin });

  const withZ = {
    image: ['Z', 'Y', 'P', 'D', 'G', 'R34'],
    name: ['Z', 'Y', 'D', 'P', 'G', 'R34'],
    tag: ['Y', 'D', 'G', 'R34', 'Z', 'P'],
  };

  const pending = await get();
  assert.deepEqual(pending.image, ['Y', 'P', 'D', 'G', 'R34']);
  assert.deepEqual(pending.movable, ['G', 'R34']);
  assert.equal((await put(withZ)).status, 400);

  const verified = await verify('Z', origin);
  assert.equal(verified.status, 200);
  assert.equal(verified.body.passed, true);
  assert.deepEqual(verified.body.adapter, { source: 'Z', state: 'active', targetDomain: origin });
  assert.deepEqual(await get(), {
    image: ['Y', 'P', 'D', 'G', 'R34', 'Z'],
    name: ['Y', 'D', 'P', 'G', 'R34', 'Z'],
    tag: ['Y', 'D', 'G', 'R34', 'P', 'Z'],
    available: ['D', 'G', 'P', 'R34', 'Y', 'Z'],
    movable: ['G', 'R34', 'Z'],
  });

  assert.equal((await put(withZ)).status, 200);
  // 重复验收不改变用户已保存的位置，也不重复登记。
  const reVerified = await verify('Z', origin);
  assert.equal(reVerified.status, 200);
  assert.equal(reVerified.body.passed, true);
  const after = await get();
  assert.deepEqual({ image: after.image, name: after.name, tag: after.tag }, withZ);

  // 重启后新源与排序保持不变。
  await app.restart();
  const persisted = await get();
  assert.deepEqual({ image: persisted.image, name: persisted.name, tag: persisted.tag }, withZ);
  assert.ok(persisted.available.includes('Z'));
  assert.ok(persisted.movable.includes('Z'));
});
