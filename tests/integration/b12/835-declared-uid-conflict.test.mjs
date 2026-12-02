// seq 835（R-02 / R-10）：终点自报账号与 URL 所指 UID 冲突时不得取身份；
// 旧式 member.php 的 P 接口核对义务不能提前于该冲突检查。
import test from 'node:test';
import assert from 'node:assert/strict';
import { identityFixture } from '../identity/_fixture.js';
import { mockEgress, postJson, startIdentifyApp } from './_identify-harness.js';
import { registerArtist } from '../../../src/server/identity/binding.js';

const PIXIV = 'https://www.pixiv.net';
const UID = '18026';

function interceptApi(agent) {
  agent.get(PIXIV).intercept({ path: `/ajax/user/${UID}?full=1` }).reply(
    200,
    JSON.stringify({ error: false, body: { userId: Number(UID), name: 'sample' } }),
    { headers: { 'content-type': 'application/json' } },
  );
}

test('835 旧式 member.php 终点自报身份冲突时 uncertain 且不发起 P 接口核对', async (t) => {
  const { repo, db } = identityFixture(t);
  const agent = mockEgress(t);
  const pool = agent.get(PIXIV);
  pool.intercept({ path: `/member.php?id=${UID}` }).reply(302, '', {
    headers: { location: `${PIXIV}/en/users/${UID}` },
  });
  pool.intercept({ path: `/en/users/${UID}` }).reply(200, '<html>profile</html>', {
    headers: { 'content-type': 'text/html', 'x-account-uid': '999' },
  });
  interceptApi(agent);
  const port = await startIdentifyApp(t, { repo, db }, PIXIV);
  const artistId = registerArtist(repo);

  const result = await postJson(port, { url: `${PIXIV}/member.php?id=${UID}`, artistId });
  assert.equal(result.status, 200);
  assert.equal(result.body.outcome, 'uncertain');
  assert.deepEqual(result.body.candidates, []);
  assert.deepEqual(repo.listAllAccounts(), []);
  assert.ok(
    agent.pendingInterceptors().some((interceptor) => interceptor.path === `/ajax/user/${UID}?full=1`),
    '自报冲突必须先于 P 接口核对',
  );
});

test('835 现代主页终点自报身份冲突时同样 uncertain 且零绑定', async (t) => {
  const { repo, db } = identityFixture(t);
  const agent = mockEgress(t);
  agent.get(PIXIV).intercept({ path: `/en/users/${UID}` }).reply(200, '<html>profile</html>', {
    headers: { 'content-type': 'text/html', 'x-account-uid': '999' },
  });
  interceptApi(agent);
  const port = await startIdentifyApp(t, { repo, db }, PIXIV);
  const artistId = registerArtist(repo);

  const result = await postJson(port, { url: `${PIXIV}/en/users/${UID}`, artistId });
  assert.equal(result.body.outcome, 'uncertain');
  assert.deepEqual(result.body.candidates, []);
  assert.deepEqual(repo.listAllAccounts(), []);
});
