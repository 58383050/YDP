// 155/152（G-CAND-155/159，F-12 r19）：真实停用链上的可信 404/410。正文带维护/不可用告示时
// 仍是页面级告示——保持停用、按不确定排 7 天复检，不推进正式档位、不记可信故障；
// 无告示的可信 404 照旧结算为「仍未恢复」并推进档位。每例独立夹具（临时库、回环 HTTP、
// 真实停用路由与 30 天推进）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createAccountHealthServices } from '../../../src/server/account-health/routes.js';
import { DAY_MS, RECHECK_MS, stageIntervalMs } from '../../../src/server/account-health/probe-plan.js';
import { verifiedHomepageUrl } from '../../../src/server/identity/account-homepage.js';
import { m3Fixture, seedAccount, call } from '../account-health/_fixture.js';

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

test('155/F-12 带维护告示的可信 404 保持不确定，无告示仍判仍未恢复', async (t) => {
  const cases = [
    ['maintenance404', 404, '<p>Temporarily unavailable for maintenance. Please try again later.</p>', 'uncertain'],
    // 审核 r20 缺口 1：省略显式 `<body>` 时正文仍渲染，告示不得因缺标签而消失。
    ['implicitBody404', 404, '<h1>Maintenance in progress</h1><p>Please try again later.</p>', 'uncertain', true],
    ['unavailable404', 404, '<p>Unavailable. Please try again later.</p>', 'uncertain'],
    ['plain404', 404, '<p>Page not found</p>', 'still_not_recovered'],
    ['plain410', 410, '<p>Page not found</p>', 'still_not_recovered'],
  ];
  for (const [kind, status, content, expected, implicit = false] of cases) {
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
      status,
      body: implicit
        ? `<!doctype html><title>Danbooru</title>${content}`
        : `<html><head><title>db-3 - Danbooru</title></head><body>${content}</body></html>`,
    });
    now.v = fx.START_MS + 30 * DAY_MS;
    const traces = await health.runDueProbes();
    assert.equal(traces.length, 1, kind);
    assert.equal(fx.platform.requests.at(-1)?.path, '/users/123', `${kind}：探活请求落在已保存主页`);
    assert.equal(traces[0].verdict, expected, kind);

    const after = health.repo.getRecord(acc.accountId);
    assert.equal(after.state, 'disabled', `${kind}：不得解除停用`);
    const uncertain = expected === 'uncertain';
    assert.equal(after.plan.nextDueAt, now.v + (uncertain ? RECHECK_MS : stageIntervalMs(1)),
      `${kind}：复检档位`);
    assert.equal(health.repo.countOpenFaults(acc.accountId, 'homepage_404'), uncertain ? 0 : 1,
      `${kind}：可信故障记账`);
  }
});
