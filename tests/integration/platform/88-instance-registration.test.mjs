// seq 88（G-CAND-94）：用户主动登记已支持协议的 Booru 实例，必须经实例级合法访问、
// 协议兼容、身份隔离、认证权限、原图获取与全流程验证；通过后才 active 并排到三序队尾。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { createSharedServer, startMockHttp } from '../../helpers/server-contract.mjs';

const PNG = await sharp({
  create: { width: 1700, height: 770, channels: 3, background: { r: 255, g: 255, b: 255 } },
}).png().toBuffer();

const getApp = createSharedServer(before, after, { prefix: 'r275-88-inst-reg-' });

async function startBooru(t, over = {}) {
  const state = {
    posts: [{ id: 1, md5: 'a', file_url: '/data/1.jpg' }],
    postShape: 'array',
    invalidLoginStatus: 403,
    tagStatus: 200,
    ...over,
  };
  const mock = await startMockHttp(t, (req, res) => {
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
  return { origin: mock.baseUrl, state };
}

test('88 非 Booru 输入与基础源码拒绝登记', async (t) => {
  const app = getApp();
  const { origin } = await startBooru(t);
  for (const [source, badOrigin, err] of [
    ['XN1', `${origin}/posts`, /not_booru_protocol/],
    ['XN2', 'ftp://example.com', /not_booru_protocol/],
    ['P', origin, /invalid_source_code/],
    ['bad code', origin, /invalid_source_code/],
  ]) {
    const res = await app.request('POST', '/api/sources/instances', { source, origin: badOrigin });
    assert.equal(res.status, 400, `${source} ${badOrigin}`);
    assert.match(String(res.body?.error ?? ''), err);
  }
});

test('88 协议不兼容 / 认证未拒绝 / 缺原图 / 标签端点缺失均不得 active', async (t) => {
  const app = getApp();
  const cases = [
    { source: 'XF1', over: { postShape: 'object' }, stage: 'protocol_compat' },
    { source: 'XF2', over: { invalidLoginStatus: 200 }, stage: 'auth' },
    { source: 'XF3', over: { posts: [{ id: 1, md5: 'a' }] }, stage: 'original_image' },
    { source: 'XF4', over: { tagStatus: 404 }, stage: 'full_pipeline' },
  ];
  for (const { source, over, stage } of cases) {
    const { origin } = await startBooru(t, over);
    const res = await app.request('POST', '/api/sources/instances', { source, origin });
    assert.equal(res.status, 200, JSON.stringify(over));
    assert.equal(res.body.passed, false, JSON.stringify(over));
    assert.equal(res.body.failedStage, stage, JSON.stringify(over));
    assert.equal(res.body.adapter, null);
    const listed = await app.request('GET', '/api/sources');
    assert.equal(listed.body.sources.find((s) => s.source === source), undefined);
  }
});

test('88 认证阶段 429 只是限流，不得当作认证已拒绝', async (t) => {
  const app = getApp();
  const { origin } = await startBooru(t, { invalidLoginStatus: 429 });
  const res = await app.request('POST', '/api/sources/instances', { source: 'X429', origin });
  assert.equal(res.status, 200);
  assert.equal(res.body.passed, false);
  assert.equal(res.body.failedStage, 'auth');
  assert.equal(res.body.failed.find((row) => row.stage === 'auth').outcome, 'expected_rejection_got_http_429');
  assert.equal(res.body.adapter, null);
});

test('88 空作品列表不得跳过原图获取阶段', async (t) => {
  const app = getApp();
  const { origin } = await startBooru(t, { posts: [] });
  const res = await app.request('POST', '/api/sources/instances', { source: 'XEMP', origin });
  assert.equal(res.status, 200);
  assert.equal(res.body.passed, false);
  assert.equal(res.body.failedStage, 'original_image');
  assert.equal(res.body.failed.at(-1).outcome, 'no_verifiable_post');
  assert.equal(res.body.adapter, null);
});

test('88 G 不得作为自定义实例改写固定目标域（seq 9）', async (t) => {
  const app = getApp();
  const { origin } = await startBooru(t);
  const dbBefore = app.openDb({ readOnly: true });
  const beforeRow = dbBefore.prepare("SELECT * FROM source_adapter WHERE source = 'G'").get();
  dbBefore.close();
  const res = await app.request('POST', '/api/sources/instances', { source: 'G', origin });
  assert.equal(res.status, 400);
  assert.match(String(res.body?.error ?? ''), /fixed_source_origin/);
  const dbAfter = app.openDb({ readOnly: true });
  assert.deepEqual(dbAfter.prepare("SELECT * FROM source_adapter WHERE source = 'G'").get(), beforeRow);
  dbAfter.close();
});

test('88 六阶段全部通过才 active，并默认排到图片/名称/标签三序队尾', async (t) => {
  const app = getApp();
  const { origin } = await startBooru(t);
  const prefsBefore = (await app.request('GET', '/api/settings/source-priorities')).body;
  const res = await app.request('POST', '/api/sources/instances', { source: 'XOK', origin });
  assert.equal(res.status, 200);
  assert.equal(res.body.passed, true);
  assert.equal(res.body.failedStage, null);
  assert.deepEqual(res.body.failed.map((row) => row.stage), [
    'protocol_compat', 'identity_isolation', 'auth', 'original_image', 'full_pipeline',
  ]);
  assert.deepEqual(res.body.adapter, { source: 'XOK', state: 'active', targetDomain: origin });
  const prefs = await app.request('GET', '/api/settings/source-priorities');
  assert.equal(prefs.status, 200);
  assert.deepEqual(prefs.body.image, [...prefsBefore.image, 'XOK']);
  assert.deepEqual(prefs.body.name, [...prefsBefore.name, 'XOK']);
  assert.deepEqual(prefs.body.tag, [...prefsBefore.tag, 'XOK']);
  assert.deepEqual(prefs.body.movable, [...prefsBefore.movable, 'XOK']);
  const db = app.openDb({ readOnly: true });
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM source_adapter WHERE source = 'XOK'").get().n, 1);
  db.close();
});
