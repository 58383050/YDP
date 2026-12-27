// 158（G-CAND-165）不同来源按自身主页地址/官方 URL 结构核验：
// P 走官方 /users/<uid>；Y/D 不臆造模板——只请求绑定证据里已核实的主页，没有就不发请求。
// 用注入 fetchGet 记录请求地址，不真联网（baseUrl 用 https://www.pixiv.net）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createAccountHealthServices } from '../../../src/server/account-health/routes.js';
import { initialPlan, DAY_MS } from '../../../src/server/account-health/probe-plan.js';
import { homepageUrl } from '../../../src/server/platform/profile.js';
import { verifiedHomepageUrl } from '../../../src/server/identity/account-homepage.js';

const START = 1_700_000_000_000;
const PIXIV = 'https://www.pixiv.net';
const Y_SAVED = 'https://yande.re/user/show/yd-name';

function reply(url, uid) {
  return {
    ok: true,
    status: 200,
    finalUrl: url,
    redirectedOffDomain: false,
    errorKind: null,
    headers: {
      accountUid: uid,
      pageKind: 'profile',
      requiresLogin: false,
      cfMitigated: '',
      retryAfter: '',
      contentType: 'text/html',
    },
    // G-CAND-155/163：保存主页为身份锚点时，正常主页结构是恢复证据的一部分（F-12）。
    body: uid === '' ? '' : `<html><head><title>${uid}</title></head><body><h1>${uid}</h1></body></html>`,
  };
}

test('158 P 用官方 /users/<uid>；真实域下 Y/D 无模板，只认已核实主页', async (t) => {
  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => db.close());
  const urls = [];
  const accounts = [
    { id: 1, platform: 'P', accountUid: '12345', bindingEvidence: [] },
    {
      id: 2,
      platform: 'y',
      accountUid: 'yd-name',
      bindingEvidence: [{ kind: 'homepage_link', url: Y_SAVED }],
    },
    { id: 3, platform: 'y', accountUid: 'no-home', bindingEvidence: [] },
  ];
  const now = { v: START + 30 * DAY_MS };
  const health = createAccountHealthServices({
    db,
    clock: () => now.v,
    publish: () => {},
    baseUrl: PIXIV,
    fetchGet: async (url) => {
      urls.push(url);
      return reply(url, accounts.find((a) => url.includes(a.accountUid))?.accountUid ?? '');
    },
    accountOf: () => null,
    identityAccounts: () => accounts,
    homepageOf: (account) => verifiedHomepageUrl(account, PIXIV),
  });
  for (const account of accounts) {
    health.repo.putRecord({
      accountId: account.id,
      state: 'disabled',
      version: 1,
      plan: initialPlan(START),
    });
  }

  await health.runDueProbes();
  assert.deepEqual(urls, [
    `${PIXIV}/users/12345`,
    Y_SAVED,
  ], 'Y 只请求已核实主页；无主页的 Y 账号不发请求');
  assert.equal(health.repo.getRecord(1).plan.lastVerdict, 'success');
  assert.equal(health.repo.getRecord(2).plan.lastVerdict, 'success');
  // 无已核实主页＝目标不可确认：保持不确定链，不伪造目标、不判成功。
  const missing = health.repo.getRecord(3);
  assert.equal(missing.plan.lastVerdict, 'uncertain');
  assert.equal(missing.plan.lastObservation.reason, 'no_verified_homepage');
  assert.equal(missing.plan.stage, 0, '不确定不推进档位');

  // 纯函数面：真实 Pixiv 域下不产出 Y/D 模板；注入的测试平台仍用自身 /profile 形态。
  assert.equal(homepageUrl('Y', 'yd-name', PIXIV), null);
  assert.equal(homepageUrl('D', 'd-name', PIXIV), null);
  assert.equal(homepageUrl('Y', 'yd-name', 'http://127.0.0.1:9'), 'http://127.0.0.1:9/profile/Y/yd-name');
});
