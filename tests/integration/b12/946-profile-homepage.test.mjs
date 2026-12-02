// seq 946：/api/identify 接受真实 /users/<uid> 主页形态并注入真实 baseUrl。
// F-01 后 Pixiv 形态只认可信 host，因此以 Pixiv 站点为终点（MockAgent 拦截外网）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { identityFixture } from '../identity/_fixture.js';
import { mockEgress, postJson, startIdentifyApp } from './_identify-harness.js';

const PIXIV = 'https://www.pixiv.net';

test('946 /api/identify 接受真实 /users/<uid> 主页形态并注入真实 baseUrl', async (t) => {
  const { repo, db } = identityFixture(t);
  const agent = mockEgress(t);
  agent.get(PIXIV).intercept({ path: '/users/18026' }).reply(200, '<html>profile</html>', {
    headers: {
      'content-type': 'text/html',
      'x-account-uid': '18026',
      'x-page-kind': 'profile',
    },
  });
  const port = await startIdentifyApp(t, { repo, db }, PIXIV);

  const result = await postJson(port, {
    url: `${PIXIV}/users/18026`,
    platform: 'P',
    accountUid: '18026',
  });

  assert.equal(result.status, 200);
  assert.equal(result.body.outcome, 'ok');
  assert.equal(result.body.candidates[0].platform, 'P');
  assert.equal(result.body.candidates[0].accountUid, '18026');
  assert.equal(result.body.candidates[0].strength, 'strong');
});
