import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { test } from 'node:test';
import sharp from 'sharp';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createAdapterRegistry } from '../../../src/server/platform/adapters/registry.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';
import { listenFree } from '../_listen.js';
import { startPriorityServer } from './_priority-server.mjs';

const PNG = await sharp({
  create: { width: 1700, height: 770, channels: 3, background: { r: 255, g: 255, b: 255 } },
}).png().toBuffer();

// 本地模拟 Booru 实例：无效凭据拒绝，其余端点可取。
async function startBooru(t) {
  const server = createServer((req, res) => {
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
  const port = await listenFree(server);
  t.after(() => new Promise((resolve) => server.close(resolve)));
  return `http://127.0.0.1:${port}`;
}

test('516 a pending source joins all three orders when verification passes and can then be reordered', async (t) => {
  const origin = await startBooru(t);
  const db = openDatabase(':memory:');
  migrate(db);
  const api = await startPriorityServer(createPriorityResolver(db), db);
  t.after(async () => {
    await api.close();
    db.close();
  });
  const get = async () => (await fetch(api.url)).json();
  const put = (body) => fetch(api.url, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const withZ = {
    image: ['Z', 'P', 'Y', 'D'], name: ['Z', 'Y', 'D', 'P'], tag: ['Z', 'Y', 'D', 'P'],
  };

  const pending = await get();
  assert.deepEqual(pending.image, ['P', 'Y', 'D']);
  assert.deepEqual(pending.movable, []);
  assert.equal((await put(withZ)).status, 400);

  const registry = createAdapterRegistry(db);
  assert.equal((await registry.runVerification('Z', origin)).passed, true);
  assert.deepEqual(await get(), {
    image: ['P', 'Y', 'D', 'Z'], name: ['Y', 'D', 'P', 'Z'], tag: ['Y', 'D', 'P', 'Z'],
    available: ['D', 'P', 'Y', 'Z'], movable: ['Z'],
  });

  assert.equal((await put(withZ)).status, 200);
  // 重复验收不改变用户已保存的位置，也不重复登记。
  assert.equal((await registry.runVerification('Z', origin)).passed, true);
  const { image, name, tag } = await get();
  assert.deepEqual({ image, name, tag }, withZ);
});
