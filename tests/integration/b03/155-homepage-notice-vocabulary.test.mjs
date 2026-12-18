// 155（G-CAND-155/162—165，F-12）：已保存主页探活的页面告示判定。审核 r13 反例：接口请求
// 告示（`Temporarily unavailable for API requests.`）说的是站点接口不可用，不得当作资料正文
// 的接稿状态而误恢复；命名空白引用 `&Tab;`/`&NewLine;`/`&ThickSpace;` 与数值写法渲染相同。
// 用户 2026-12-09 裁决：停用账号的定期探活中，页面只要出现维护/不可用提示一律判不确定
//（不恢复），不再从这类提示里抠接稿例外——审核 r18 的两项反例（维护告示后续提到
// `queued requests`、并列告知 `API, mobile, and browser requests` 暂不可用）都判不确定。
// 账号本人作主语的句子（`I am currently unavailable for commissions`、
// `My commission page is temporarily unavailable`）仍是资料内容，正常恢复。
// 每例独立夹具：回环 HTTP、临时库、真实停用路由与 30 天推进；主页响应均为 HTTP 200。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createAccountHealthServices } from '../../../src/server/account-health/routes.js';
import { DAY_MS } from '../../../src/server/account-health/probe-plan.js';
import { verifiedHomepageUrl } from '../../../src/server/identity/account-homepage.js';
import { m3Fixture, seedAccount, call } from '../account-health/_fixture.js';

const TITLE = '<title>db-3 - Danbooru</title>';

function healthOver(fx, now) {
  return createAccountHealthServices({
    db: fx.db,
    clock: () => now.v,
    publish: (detail) => fx.published.push({ type: 'panel-changed', detail }),
    baseUrl: fx.platform.baseUrl,
    accountOf: (id) => fx.identityRepo.getAccount(id),
    identityAccounts: () => fx.identityRepo.listAllAccounts(),
    homepageOf: (account) => verifiedHomepageUrl(account, fx.platform.baseUrl),
  });
}

test('155/F-12 维护/不可用提示一律不判恢复，账号本人的状态句仍可恢复', async (t) => {
  const cases = [
    ['apiRequestsNotice',
      '<main><h1>db-3</h1><p>Temporarily unavailable for API requests. Please try again later.</p></main>',
      'uncertain'],
    ['apiRequestsNoticeControl',
      '<main><h1>db-3</h1><p>This site is temporarily unavailable for API requests. Please try again later.</p></main>',
      'uncertain'],
    ['illustrationCommissions',
      '<main><h1>db-3</h1><p>Temporarily unavailable for custom illustration commissions.</p></main>',
      'uncertain'],
    ['illustrationCommissionsControl',
      '<main><h1>db-3</h1><p>Temporarily unavailable for custom commissions.</p></main>',
      'uncertain'],
    ['namedTab', '<main><h1>db-3</h1><p>Access&Tab;denied</p></main>', 'uncertain'],
    ['requestsToApi', '<main><h1>db-3</h1><p>Temporarily unavailable for requests to the API.</p></main>', 'uncertain'],
    ['nsfwRequests', '<main><h1>db-3</h1><p>Temporarily unavailable for NSFW requests.</p></main>', 'uncertain'],
    ['numericTabControl', '<main><h1>db-3</h1><p>Access&#9;denied</p></main>', 'uncertain'],
    ['artistRequestsFromNewClients',
      '<main><h1>db-3</h1><p>Artist profile. Temporarily unavailable for requests from new clients. '
      + 'Existing clients can still contact me.</p></main>',
      'uncertain'],
    ['artistRequestsFromNewClientsControl',
      '<main><h1>db-3</h1><p>Artist profile. Temporarily unavailable for commissions from new clients. '
      + 'Existing clients can still contact me.</p></main>',
      'uncertain'],
    ['artistPortraitRequestsUppercase',
      '<main><h1>db-3</h1><p>Artist profile. Temporarily unavailable for PORTRAIT requests.</p></main>',
      'uncertain'],
    ['artistPortraitRequestsLowercase',
      '<main><h1>db-3</h1><p>Artist profile. Temporarily unavailable for portrait requests.</p></main>',
      'uncertain'],
    ['siteRequestsFromNetwork',
      '<main><h1>db-3</h1><p>Temporarily unavailable for requests from this network. Please try again later.</p></main>',
      'uncertain'],
    ['siteApiRequests',
      '<main><h1>db-3</h1><p>Temporarily unavailable for API requests. Please try again later.</p></main>',
      'uncertain'],
    ['siteApiRequestsForWork',
      '<main><h1>db-3</h1><p>Temporarily unavailable for API requests for this work. Please try again later.</p></main>',
      'uncertain'],
    ['siteApiRequestsForWorkExplicitSubject',
      '<main><h1>db-3</h1><p>This site is temporarily unavailable for API requests for this work. '
      + 'Please try again later.</p></main>',
      'uncertain'],
    ['artistDiscordServerIconCommissions',
      '<main><h1>db-3</h1><p>Artist profile. Temporarily unavailable for Discord server icon commissions. '
      + 'Existing clients can still contact me.</p></main>',
      'uncertain'],
    ['artistDiscordIconCommissionsControl',
      '<main><h1>db-3</h1><p>Artist profile. Temporarily unavailable for Discord icon commissions. '
      + 'Existing clients can still contact me.</p></main>',
      'uncertain'],
    ['siteMaintenanceWorkInProgress',
      '<main><h1>db-3</h1><p>Temporarily unavailable for maintenance, work will be completed shortly. '
      + 'Please try again later.</p></main>',
      'uncertain'],
    ['siteMaintenanceSentenceControl',
      '<main><h1>db-3</h1><p>Temporarily unavailable for maintenance. Work will be completed shortly. '
      + 'Please try again later.</p></main>',
      'uncertain'],
    ['artistCommaCoordinatedAdjectives',
      '<main><h1>db-3</h1><p>Artist profile. Temporarily unavailable for detailed, full color portrait commissions. '
      + 'Existing clients can still contact me.</p></main>',
      'uncertain'],
    ['artistAdjectivesWithoutCommaControl',
      '<main><h1>db-3</h1><p>Artist profile. Temporarily unavailable for detailed full color portrait commissions. '
      + 'Existing clients can still contact me.</p></main>',
      'uncertain'],
    ['siteCoordinatedApiRequests',
      '<main><h1>db-3</h1><p>Temporarily unavailable for API and browser requests. Please try again later.</p></main>',
      'uncertain'],
    ['siteApiRequestsControl',
      '<main><h1>db-3</h1><p>Temporarily unavailable for API requests. Please try again later.</p></main>',
      'uncertain'],
    ['artistDiscordServerIconDesignRequests',
      '<main><h1>db-3</h1><p>Artist profile. Temporarily unavailable for Discord server icon design requests. '
      + 'Existing clients can still contact me.</p></main>',
      'uncertain'],
    ['artistDiscordIconDesignRequestsControl',
      '<main><h1>db-3</h1><p>Artist profile. Temporarily unavailable for Discord icon design requests. '
      + 'Existing clients can still contact me.</p></main>',
      'uncertain'],
    ['artistCommaCoordinatedPluralModifiers',
      '<main><h1>db-3</h1><p>Temporarily unavailable for detailed, watercolor illustrations and commissions.</p></main>',
      'uncertain'],
    ['siteMaintenanceWorkResumes',
      '<main><h1>db-3</h1><p>Temporarily unavailable for maintenance, work resumes shortly. '
      + 'Please try again later.</p></main>',
      'uncertain'],
    ['siteMaintenanceWorkResumesControl',
      '<main><h1>db-3</h1><p>Temporarily unavailable for maintenance, work will resume shortly. '
      + 'Please try again later.</p></main>',
      'uncertain'],
    ['siteMaintenanceQueuedRequests',
      '<main><h1>db-3</h1><p>Temporarily unavailable for maintenance, work will resume after we process '
      + 'queued requests. Please try again later.</p></main>',
      'uncertain'],
    ['siteMaintenanceQueueControl',
      '<main><h1>db-3</h1><p>Temporarily unavailable for maintenance, work will resume after we clear '
      + 'the queue. Please try again later.</p></main>',
      'uncertain'],
    ['siteCoordinatedApiMobileBrowser',
      '<main><h1>db-3</h1><p>Temporarily unavailable for API, mobile, and browser requests. '
      + 'Please try again later.</p></main>',
      'uncertain'],
    ['siteCoordinatedApiBrowserControl',
      '<main><h1>db-3</h1><p>Temporarily unavailable for API and browser requests. Please try again later.</p></main>',
      'uncertain'],
    ['artistOwnStatus',
      '<main><h1>db-3</h1><p>Artist profile. I am currently unavailable for commissions.</p></main>',
      'success'],
    ['artistCommissionPageStatus',
      '<main><article><header><h1>db-3</h1></header>'
      + '<p>My commission page is temporarily unavailable while I update prices.</p></article></main>',
      'success'],
    ['artistProfileControl',
      '<main><h1>db-3</h1><p>Artist profile. Uploads 42 · Comments 7</p></main>',
      'success'],
  ];
  for (const [kind, content, expected] of cases) {
    const fx = await m3Fixture(t);
    const acc = await seedAccount(fx, { platform: 'd', accountUid: 'db-3' });
    fx.db.prepare('UPDATE account SET binding_evidence = ? WHERE id = ?').run(
      JSON.stringify([{ kind: 'homepage_link', url: `${fx.platform.baseUrl}/users/123` }]),
      acc.accountId,
    );
    const now = { v: fx.START_MS };
    const health = healthOver(fx, now);
    const disabled = await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
      method: 'POST',
      body: { action: 'disable' },
    });
    assert.equal(disabled.status, 200, kind);

    fx.platform.set('/users/123', {
      status: 200,
      body: `<html><head>${TITLE}</head><body>${content}</body></html>`,
    });
    now.v = fx.START_MS + 30 * DAY_MS;
    const traces = await health.runDueProbes();
    assert.equal(traces.length, 1, kind);
    assert.equal(fx.platform.requests.at(-1)?.path, '/users/123', `${kind}：探活请求落在已保存主页`);
    assert.equal(traces[0].verdict, expected, kind);
    const after = health.repo.getRecord(acc.accountId);
    assert.equal(after.state, expected === 'success' ? 'active' : 'disabled', kind);
    assert.equal(after.plan.nextDueAt === 0, expected === 'success', `${kind}：复检排程与判定一致`);
  }
});
