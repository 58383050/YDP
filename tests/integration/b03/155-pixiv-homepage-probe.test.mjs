// 155（G-CAND-155/163，F-12 r19）：真实停用链上的 P 站主页探活。P 站主页的身份核验只读
// `meta-preload-data` 与同 UID 画师接口，维护页同样返回 200 并保留账号结构——可见告示必须
// 先于画师接口判定：有告示即不确定、保持停用并继续复检，画师接口一次都不发。
// 每例独立夹具（临时库、真实停用路由、30 天推进），出网由注入 fetchGet 在本地进程内给出。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createAccountHealthServices } from '../../../src/server/account-health/routes.js';
import { DAY_MS } from '../../../src/server/account-health/probe-plan.js';
import { m3Fixture, seedAccount, call } from '../account-health/_fixture.js';

const PIXIV = 'https://www.pixiv.net/users/18026';
const ARTIST_API = 'https://www.pixiv.net/ajax/user/18026?full=1';

// 省略显式 `<body>`（审核 r20 缺口 1）：head 之后的内容按隐式 body 渲染，告示同样可见。
function pixivPage(notice, implicit = false) {
  const head = '<title>18026 - pixiv</title>'
    + '<meta name="preload-data" content=\'{"user":{"18026":{"userId":"18026"}}}\'>';
  return implicit
    ? `<!doctype html>${head}${notice}`
    : `<html><head>${head}</head><body><h1>18026</h1>${notice}</body></html>`;
}

test('155/F-12 P 站主页的可见维护告示保持停用并复检，隐藏告示与正常主页恢复', async (t) => {
  const cases = [
    ['visibleMaintenance', '<p>Temporarily unavailable for maintenance. Please try again later.</p>', 'uncertain'],
    ['implicitBodyMaintenance', '<p>Maintenance in progress. Please try again later.</p>', 'uncertain', true],
    ['hiddenMaintenance', '<p hidden>Temporarily unavailable for maintenance.</p>', 'success'],
    ['cleanHomepage', '', 'success'],
  ];
  for (const [kind, notice, expected, implicit = false] of cases) {
    const fx = await m3Fixture(t);
    const acc = await seedAccount(fx, { platform: 'P', accountUid: '18026' });
    const now = { v: fx.START_MS };
    const requests = [];
    const fetchGet = async (url) => {
      requests.push(url);
      if (url === PIXIV) {
        return {
          ok: true,
          status: 200,
          finalUrl: url,
          redirectedOffDomain: false,
          errorKind: null,
          headers: { contentType: 'text/html', requiresLogin: false, retryAfter: '' },
          body: pixivPage(notice, implicit),
        };
      }
      assert.equal(url, ARTIST_API, `${kind}：只允许画师接口二次核验`);
      return {
        ok: true,
        status: 200,
        errorKind: null,
        headers: { contentType: 'application/json' },
        body: { error: false, body: { userId: 18026 } },
      };
    };
    const health = createAccountHealthServices({
      db: fx.db,
      baseUrl: 'https://www.pixiv.net',
      clock: () => now.v,
      publish: () => {},
      fetchGet,
      accountOf: (id) => fx.identityRepo.getAccount(id),
      identityAccounts: () => fx.identityRepo.listAllAccounts(),
      homepageOf: () => PIXIV,
    });
    const disabled = await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
      method: 'POST',
      body: { action: 'disable' },
    });
    assert.equal(disabled.status, 200, kind);

    now.v = fx.START_MS + 30 * DAY_MS;
    const traces = await health.runDueProbes();
    assert.equal(traces.length, 1, kind);
    assert.equal(requests[0], PIXIV, `${kind}：探活目标就是该账号主页`);
    assert.equal(traces[0].verdict, expected, kind);
    const after = health.repo.getRecord(acc.accountId);
    assert.equal(after.state, expected === 'success' ? 'active' : 'disabled', kind);
    assert.equal(after.plan.nextDueAt === 0, expected === 'success', `${kind}：复检排程与判定一致`);
    const artistCalls = requests.filter((url) => url === ARTIST_API).length;
    assert.equal(artistCalls, expected === 'success' ? 1 : 0, `${kind}：画师接口调用次数`);
  }
});
