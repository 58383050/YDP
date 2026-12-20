// seq 835（R-02 / R-10）：可信作品短链 /i/<PID> 302 到 /en/artworks/<PID> 后，
// 生产入口须从可信终点提取作品 PID 并转入既有作品作者查询，不得落入 uncertain。
import test from 'node:test';
import assert from 'node:assert/strict';
import { identityFixture } from '../identity/_fixture.js';
import { mockEgress, postJson, startIdentifyApp } from './_identify-harness.js';
import { registerArtist } from '../../../src/server/identity/binding.js';

const PIXIV = 'https://www.pixiv.net';

function interceptArtwork(agent, pid, { apiStatus = 200, apiBody } = {}) {
  const pool = agent.get(PIXIV);
  pool.intercept({ path: `/i/${pid}` }).reply(302, '', {
    headers: { location: `${PIXIV}/en/artworks/${pid}` },
  });
  pool.intercept({ path: `/en/artworks/${pid}` }).reply(200, '<html>artwork</html>', {
    headers: { 'content-type': 'text/html' },
  });
  pool.intercept({ path: `/ajax/illust/${pid}` }).reply(
    apiStatus,
    apiBody ?? JSON.stringify({ error: true, message: '', body: [] }),
    { headers: { 'content-type': 'application/json' } },
  );
  return pool;
}

test('835 /i/<PID> 302 到 /en/artworks/<PID> 后提取 PID 并直接关联作者', async (t) => {
  const { repo, db } = identityFixture(t);
  const agent = mockEgress(t);
  interceptArtwork(agent, '1107960', {
    apiBody: JSON.stringify({
      error: false,
      body: { id: 1107960, userId: 9001, userName: '画师甲', tags: { tags: [] } },
    }),
  });
  const port = await startIdentifyApp(t, { repo, db }, PIXIV);
  const artistId = registerArtist(repo);

  const result = await postJson(port, { url: `${PIXIV}/i/1107960`, artistId });
  assert.equal(result.status, 200);
  assert.equal(result.body.outcome, 'ok');
  assert.equal(result.body.candidates.length, 1);
  const [candidate] = result.body.candidates;
  assert.equal(candidate.platform, 'P');
  assert.equal(candidate.accountUid, '9001');
  assert.equal(candidate.strength, 'strong');
  assert.equal(candidate.evidence[0].kind, 'cross_link');
  assert.equal(candidate.evidence[0].url, `${PIXIV}/artworks/1107960`);

  const rows = repo.listAllAccounts();
  assert.equal(rows.length, 1);
  assert.equal(`${rows[0].platform}:${rows[0].account_uid}`, 'P:9001');
  assert.equal(rows[0].binding_origin, 'manual');
});

test('835 短链作品与 input.platform 不符时保持未知且不查询作品', async (t) => {
  const { repo, db } = identityFixture(t);
  const agent = mockEgress(t);
  interceptArtwork(agent, '1107960', {
    apiBody: JSON.stringify({ error: false, body: { id: 1107960, userId: 9001 } }),
  });
  const port = await startIdentifyApp(t, { repo, db }, PIXIV);
  const artistId = registerArtist(repo);

  const result = await postJson(port, { url: `${PIXIV}/i/1107960`, platform: 'Y', artistId });
  assert.equal(result.body.outcome, 'uncertain');
  assert.deepEqual(result.body.candidates, []);
  assert.deepEqual(repo.listAllAccounts(), []);
  assert.ok(
    agent.pendingInterceptors().some((interceptor) => interceptor.path === '/ajax/illust/1107960'),
    '平台过滤后不得再发作品作者查询',
  );
});

test('835 短链作品查无时保持未知且不写绑定', async (t) => {
  const { repo, db } = identityFixture(t);
  const agent = mockEgress(t);
  interceptArtwork(agent, '999');
  const port = await startIdentifyApp(t, { repo, db }, PIXIV);
  const artistId = registerArtist(repo);

  const result = await postJson(port, { url: `${PIXIV}/i/999`, artistId });
  assert.equal(result.body.outcome, 'uncertain');
  assert.deepEqual(result.body.candidates, []);
  assert.deepEqual(repo.listAllAccounts(), []);
});
