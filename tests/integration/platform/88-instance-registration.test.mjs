// seq 88（G-CAND-94）：用户主动登记已支持协议的 Booru 实例，必须经实例级合法访问、
// 协议兼容、身份隔离、认证权限、原图获取与全流程验证；通过后才 active 并排到三序队尾。
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import sharp from 'sharp';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createAdapterRegistry } from '../../../src/server/platform/adapters/registry.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';
import { createPlatformClientFactory } from '../../../src/server/wiring/platform-clients.js';
import { listenFree } from '../_listen.js';

const PNG = await sharp({
  create: { width: 1700, height: 770, channels: 3, background: { r: 255, g: 255, b: 255 } },
}).png().toBuffer();

async function startBooru(t, over = {}) {
  const state = {
    posts: [{ id: 1, md5: 'a', file_url: '/data/1.jpg' }],
    postShape: 'array',
    invalidLoginStatus: 403,
    tagStatus: 200,
    ...over,
  };
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname === '/data/1.jpg') {
      res.writeHead(200, { 'Content-Type': 'image/png' }).end(PNG);
      return;
    }
    if (url.pathname === '/post.json') {
      if (url.searchParams.get('login') === 'invalid') {
        res.writeHead(state.invalidLoginStatus, { 'Content-Type': 'application/json' }).end('[]');
        return;
      }
      // Moebooru 实例交付的 file_url 是可直接取件的地址；相对地址在正式链不被接受。
      const posts = state.posts.map((post) => (
        typeof post?.file_url === 'string' && post.file_url.startsWith('/')
          ? { ...post, file_url: `http://${req.headers.host}${post.file_url}` }
          : post
      ));
      const body = state.postShape === 'wrapped'
        ? { posts }
        : state.postShape === 'object' ? { hello: 'world' } : posts;
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(body));
      return;
    }
    if (url.pathname === '/tag.json') {
      res.writeHead(state.tagStatus, { 'Content-Type': 'application/json' }).end('[]');
      return;
    }
    if (url.pathname === '/artist.json') {
      res.writeHead(200, { 'Content-Type': 'application/json' }).end('[]');
      return;
    }
    res.writeHead(404).end();
  });
  const port = await listenFree(server);
  t.after(() => new Promise((resolve) => server.close(resolve)));
  return { origin: `http://127.0.0.1:${port}`, state };
}

function env(t) {
  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => db.close());
  return {
    db,
    registry: createAdapterRegistry(db),
    priority: createPriorityResolver(db),
    clientFor: createPlatformClientFactory(db),
  };
}

test('88 六阶段全部通过才 active，并默认排到图片/名称/标签三序队尾', async (t) => {
  const { origin } = await startBooru(t);
  const { db, registry, priority, clientFor } = env(t);
  const result = await registry.runVerification('X', origin);
  assert.equal(result.passed, true);
  assert.equal(result.failedStage, null);
  assert.deepEqual(result.failed.map((row) => row.stage), [
    'protocol_compat', 'identity_isolation', 'auth', 'original_image', 'full_pipeline',
  ]);
  assert.equal(registry.getState('X').state, 'active');
  assert.equal(registry.getState('X').target_domain, origin);
  assert.deepEqual(priority.orderFor('image'), ['P', 'Y', 'D', 'X']);
  assert.deepEqual(priority.orderFor('name'), ['Y', 'D', 'P', 'X']);
  assert.deepEqual(priority.orderFor('tag'), ['Y', 'D', 'P', 'X']);
  assert.deepEqual(priority.movableSources(), ['X']);
  assert.notEqual(clientFor('X'), null);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM source_adapter WHERE source = ?').get('X').n, 1);
});

test('88 非 Booru 输入与基础源码拒绝登记', async (t) => {
  const { origin } = await startBooru(t);
  const { registry } = env(t);
  await assert.rejects(() => registry.runVerification('X', `${origin}/posts`), /not_booru_protocol/);
  await assert.rejects(() => registry.runVerification('X', 'ftp://example.com'), /not_booru_protocol/);
  await assert.rejects(() => registry.runVerification('P', origin), /invalid_source_code/);
  await assert.rejects(() => registry.runVerification('bad code', origin), /invalid_source_code/);
});

test('88 协议不兼容 / 认证未拒绝 / 缺原图 / 标签端点缺失均不得 active', async (t) => {
  const cases = [
    { over: { postShape: 'object' }, stage: 'protocol_compat' },
    { over: { invalidLoginStatus: 200 }, stage: 'auth' },
    { over: { posts: [{ id: 1, md5: 'a' }] }, stage: 'original_image' },
    { over: { tagStatus: 404 }, stage: 'full_pipeline' },
  ];
  for (const { over, stage } of cases) {
    const { origin } = await startBooru(t, over);
    const { registry, priority, clientFor } = env(t);
    const result = await registry.runVerification('X', origin);
    assert.equal(result.passed, false, JSON.stringify(over));
    assert.equal(result.failedStage, stage, JSON.stringify(over));
    assert.equal(registry.getState('X'), undefined);
    assert.equal(priority.availableSources().includes('X'), false);
    assert.equal(clientFor('X'), null);
  }
});

test('88 认证阶段 429 只是限流，不得当作认证已拒绝', async (t) => {
  const { origin } = await startBooru(t, { invalidLoginStatus: 429 });
  const { registry } = env(t);
  const result = await registry.runVerification('X', origin);
  assert.equal(result.passed, false);
  assert.equal(result.failedStage, 'auth');
  assert.equal(result.failed.find((row) => row.stage === 'auth').outcome, 'expected_rejection_got_http_429');
  assert.equal(registry.getState('X'), undefined);
});

test('88 空作品列表不得跳过原图获取阶段', async (t) => {
  const { origin } = await startBooru(t, { posts: [] });
  const { registry } = env(t);
  const result = await registry.runVerification('X', origin);
  assert.equal(result.passed, false);
  assert.equal(result.failedStage, 'original_image');
  assert.equal(result.failed.at(-1).outcome, 'no_verifiable_post');
  assert.equal(registry.getState('X'), undefined);
});

test('88 K 不得作为自定义实例改写固定目标域（seq 9）', async (t) => {
  const { origin } = await startBooru(t);
  const { registry } = env(t);
  await assert.rejects(() => registry.runVerification('K', origin), /fixed_source_origin/);
  assert.equal(registry.getState('K').state, 'pending_verification');
  assert.equal(registry.getState('K').target_domain, 'https://konachan.com');
});
