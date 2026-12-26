// 155/152（G-CAND-155/159，F-12 r19）：真实停用链上的可信 404/410。正文带维护/不可用告示时
// 保持不确定并排 7 天复检、不记可信故障；无告示的可信 404/410 判仍未恢复并推进档位。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  startProbeEnv, seedAccount, actAccount, getRecord, patchPlan, countOpenFaults,
  waitUntil, assertNear, DAY_MS, RECHECK_MS, stageIntervalMs,
} from './_probe-fixture.mjs';

test('155/F-12 带维护告示的可信 404 保持不确定，无告示仍判仍未恢复', async (t) => {
  const cases = [
    ['maintenance404', 404, '<p>Temporarily unavailable for maintenance. Please try again later.</p>', 'uncertain', false],
    ['implicitBody404', 404, '<h1>Maintenance in progress</h1><p>Please try again later.</p>', 'uncertain', true],
    ['unavailable404', 404, '<p>Unavailable. Please try again later.</p>', 'uncertain', false],
    ['plain404', 404, '<p>Page not found</p>', 'still_not_recovered', false],
    ['plain410', 410, '<p>Page not found</p>', 'still_not_recovered', false],
  ];

  const { srv, upstream } = await startProbeEnv(t);
  const seeded = [];
  const past = Date.now() - 1000;
  for (let i = 0; i < cases.length; i += 1) {
    const [kind, status, content, expected, implicit] = cases[i];
    const uid = `db-${3000 + i}`;
    const savedPath = `/users/${3000 + i}`;
    const acc = await seedAccount(srv, {
      platform: 'd',
      accountUid: uid,
      bindingEvidence: [{ kind: 'homepage_link', url: `${upstream.baseUrl}${savedPath}` }],
    });
    await actAccount(srv, acc.accountId, 'disable');
    patchPlan(srv.openDb(), acc.accountId, {
      disabledAt: past - 30 * DAY_MS,
      anchorAt: past - 30 * DAY_MS,
      nextDueAt: past,
    });
    upstream.set(savedPath, {
      status,
      body: implicit
        ? `<!doctype html><title>Danbooru</title>${content}`
        : `<html><head><title>${uid} - Danbooru</title></head><body>${content}</body></html>`,
    });
    seeded.push({ kind, expected, savedPath, accountId: acc.accountId });
  }
  assert.equal(new Set(seeded.map((s) => s.accountId)).size, seeded.length, '每个样本必须拥有独立账号');

  await srv.restart();
  const db = srv.openDb();
  await waitUntil(
    () => seeded.every((item) => getRecord(db, item.accountId).plan.lastVerdict !== ''),
    { timeoutMs: 8000, message: '等待可信 404/410 维护告示探活结算' },
  );

  const requestedPaths = new Set(upstream.requests.map((r) => r.path));
  for (const item of seeded) {
    assert.ok(requestedPaths.has(item.savedPath), `${item.kind}：探活请求落在已保存主页`);
    const after = getRecord(db, item.accountId);
    assert.equal(after.plan.lastVerdict, item.expected, item.kind);
    assert.equal(after.state, 'disabled', `${item.kind}：不得解除停用`);
    const uncertain = item.expected === 'uncertain';
    assertNear(
      after.plan.nextDueAt,
      Date.now() + (uncertain ? RECHECK_MS : stageIntervalMs(1)),
      10_000,
      `${item.kind}：复检档位`,
    );
    assert.equal(countOpenFaults(db, item.accountId, 'homepage_404'), uncertain ? 0 : 1, `${item.kind}：可信故障记账`);
  }
});
