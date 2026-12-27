// R-10 / F-01：短链必须看到可信终点（2xx 的 finalUrl）才能取身份；404、403+challenge、
// 同源非 Pixiv 终点一律未知且候选为空。正常 302、跨域 Pixiv 终点与跳转环保持原口径。
import test from 'node:test';
import assert from 'node:assert/strict';
import { identityFixture } from '../identity/_fixture.js';
import { mockEgress, postJson, startIdentifyApp } from './_identify-harness.js';

const SHORT = 'https://pixiv.me';
const PIXIV = 'https://www.pixiv.net';
const OTHER = 'https://example.invalid';

async function run(t, { url, baseUrl, intercept }) {
  const { repo, db } = identityFixture(t);
  const agent = mockEgress(t);
  intercept(agent);
  const port = await startIdentifyApp(t, { repo, db }, baseUrl);
  const { body } = await postJson(port, { url });
  return { body, agent };
}

test('831 短链 302→404：不可信终点保留未知且候选为空', async (t) => {
  const result = await run(t, {
    url: `${SHORT}/missing`,
    baseUrl: PIXIV,
    intercept: (agent) => {
      agent.get(SHORT).intercept({ path: '/missing' }).reply(302, '', {
        headers: { location: `${PIXIV}/users/901` },
      });
      agent.get(PIXIV).intercept({ path: '/users/901' }).reply(404, '');
    },
  });
  result.agent.assertNoPendingInterceptors();
  assert.equal(result.body.outcome, 'uncertain');
  assert.deepEqual(result.body.candidates, []);
});

test('831 短链 302→403+challenge：不可信终点保留未知且候选为空', async (t) => {
  const result = await run(t, {
    url: `${SHORT}/challenge`,
    baseUrl: PIXIV,
    intercept: (agent) => {
      agent.get(SHORT).intercept({ path: '/challenge' }).reply(302, '', {
        headers: { location: `${PIXIV}/users/902` },
      });
      agent.get(PIXIV).intercept({ path: '/users/902' }).reply(403, '', {
        headers: { 'cf-mitigated': 'challenge' },
      });
    },
  });
  result.agent.assertNoPendingInterceptors();
  assert.equal(result.body.outcome, 'uncertain');
  assert.deepEqual(result.body.candidates, []);
});

test('831 短链 302→同源非 Pixiv host：不得产出 UID（同源例外只限通用 profile 形态）', async (t) => {
  const result = await run(t, {
    url: `${SHORT}/configured-base`,
    baseUrl: OTHER,
    intercept: (agent) => {
      agent.get(SHORT).intercept({ path: '/configured-base' }).reply(302, '', {
        headers: { location: `${OTHER}/users/907` },
      });
      agent.get(OTHER).intercept({ path: '/users/907' }).reply(200, '<html>other</html>', {
        headers: { 'content-type': 'text/html' },
      });
    },
  });
  result.agent.assertNoPendingInterceptors();
  assert.equal(result.body.outcome, 'uncertain');
  assert.deepEqual(result.body.candidates, []);
});

test('831 短链正常 302→Pixiv 本地化主页：按最终 URL 取 UID', async (t) => {
  const result = await run(t, {
    url: `${SHORT}/ykkb`,
    baseUrl: PIXIV,
    intercept: (agent) => {
      agent.get(SHORT).intercept({ path: '/ykkb' }).reply(302, '', {
        headers: { location: `${PIXIV}/en/users/18026` },
      });
      agent.get(PIXIV).intercept({ path: '/en/users/18026' }).reply(200, '<html>profile</html>', {
        headers: { 'content-type': 'text/html' },
      });
      agent.get(PIXIV).intercept({ path: '/ajax/user/18026?full=1' }).reply(
        200,
        JSON.stringify({ error: false, body: { userId: 18026, name: 'sample' } }),
        { headers: { 'content-type': 'application/json' } },
      );
    },
  });
  assert.equal(result.body.outcome, 'ok');
  assert.equal(result.body.candidates[0].platform, 'P');
  assert.equal(result.body.candidates[0].accountUid, '18026');
  assert.equal(result.body.candidates[0].strength, 'strong');
});

test('831 短链跨域到 Pixiv 终点：host 是 Pixiv 即接受，不要求与 baseUrl 同源', async (t) => {
  const result = await run(t, {
    url: `${SHORT}/cross`,
    baseUrl: OTHER,
    intercept: (agent) => {
      agent.get(SHORT).intercept({ path: '/cross' }).reply(302, '', {
        headers: { location: `${PIXIV}/users/123` },
      });
      agent.get(PIXIV).intercept({ path: '/users/123' }).reply(200, '<html>profile</html>', {
        headers: { 'content-type': 'text/html' },
      });
      agent.get(PIXIV).intercept({ path: '/ajax/user/123?full=1' }).reply(
        200,
        JSON.stringify({ error: false, body: { userId: 123, name: 'sample' } }),
        { headers: { 'content-type': 'application/json' } },
      );
    },
  });
  assert.equal(result.body.outcome, 'ok');
  assert.equal(result.body.candidates[0].accountUid, '123');
  assert.equal(result.body.candidates[0].strength, 'strong');
});

test('831 短链跳转环：如实返回 unreachable 且候选为空', async (t) => {
  const result = await run(t, {
    url: `${SHORT}/loop`,
    baseUrl: PIXIV,
    intercept: (agent) => {
      agent.get(SHORT).intercept({ path: '/loop' }).reply(302, '', {
        headers: { location: `${SHORT}/loop` },
      }).persist();
    },
  });
  assert.equal(result.body.outcome, 'unreachable');
  assert.deepEqual(result.body.candidates, []);
});

for (const uid of ['123', '456']) {
  test('831 画师短链绑定须核对终点 UID 与接口身份 ' + uid, async t => {
    const { repo, db } = identityFixture(t);
    const artistId = repo.createArtist();
    const agent = mockEgress(t);
    agent.get(SHORT).intercept({ path: '/artist' }).reply(302, '', {
      headers: { location: PIXIV + '/users/123' },
    });
    agent.get(PIXIV).intercept({ path: '/users/123' }).reply(200, '<html>profile</html>');
    agent.get(PIXIV).intercept({ path: '/ajax/user/123?full=1' }).reply(200,
      JSON.stringify({ error: false, body: { userId: uid, name: 'sample' } }),
      { headers: { 'content-type': 'application/json' } });
    const port = await startIdentifyApp(t, { repo, db }, PIXIV);
    const { body } = await postJson(port, { artistId, url: SHORT + '/artist' });
    agent.assertNoPendingInterceptors();
    if (uid === '123') {
      assert.equal(body.outcome, 'ok');
      assert.deepEqual(repo.listAllAccounts().map(a => [a.artist_id, a.platform, a.account_uid, a.binding_origin]),
        [[artistId, 'P', uid, 'manual']]);
    } else {
      assert.equal(body.outcome, 'uncertain');
      assert.deepEqual(body.candidates, []);
      assert.deepEqual(repo.listAllAccounts(), []);
    }
  });
}

for (const path of ['/artworks/123', '/profile/P/123']) {
  test('831 画师短链不能借作品或通用夹具路径确认身份 ' + path, async t => {
    const { repo, db } = identityFixture(t);
    const agent = mockEgress(t);
    agent.get(SHORT).intercept({ path: '/alias' }).reply(302, '', { headers: { location: PIXIV + path } });
    agent.get(PIXIV).intercept({ path }).reply(200, 'page', { headers: { 'x-account-uid': '123' } });
    const port = await startIdentifyApp(t, { repo, db }, PIXIV);
    const { body } = await postJson(port, { artistId: repo.createArtist(), url: SHORT + '/alias' });
    agent.assertNoPendingInterceptors();
    assert.equal(body.outcome, 'uncertain');
    assert.deepEqual(body.candidates, []);
    assert.deepEqual(repo.listAllAccounts(), []);
  });
}
