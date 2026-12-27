// 155（G-CAND-155/162—165，F-12）：已保存主页探活的页面告示判定（黑盒真实进程 + 批量回环上游 + 单次重启补检）。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  startProbeEnv, seedAccount, actAccount, getRecord, patchPlan, waitUntil, DAY_MS,
} from './_probe-fixture.mjs';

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

  const { srv, upstream } = await startProbeEnv(t);
  const seeded = [];
  const past = Date.now() - 1000;
  for (let i = 0; i < cases.length; i += 1) {
    const [kind, content, expected] = cases[i];
    const uid = `db-${1000 + i}`;
    const savedPath = `/users/${1000 + i}`;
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
      status: 200,
      body: `<html><head><title>${uid} - Danbooru</title></head><body>${content.replaceAll('db-3', uid)}</body></html>`,
    });
    seeded.push({ kind, expected, savedPath, accountId: acc.accountId });
  }
  assert.equal(new Set(seeded.map((s) => s.accountId)).size, seeded.length, '每个样本必须拥有独立账号');

  await srv.restart();
  const db = srv.openDb();
  await waitUntil(
    () => seeded.every((item) => getRecord(db, item.accountId).plan.lastVerdict !== ''),
    { timeoutMs: 12_000, message: '等待全部 36 例主页告示探活结算' },
  );

  const requestedPaths = new Set(upstream.requests.map((r) => r.path));
  for (const item of seeded) {
    assert.ok(requestedPaths.has(item.savedPath), `${item.kind}：探活请求落在已保存主页 ${item.savedPath}`);
    const after = getRecord(db, item.accountId);
    assert.equal(after.plan.lastVerdict, item.expected, item.kind);
    assert.equal(after.state, item.expected === 'success' ? 'active' : 'disabled', item.kind);
    assert.equal(after.plan.nextDueAt === 0, item.expected === 'success', `${item.kind}：复检排程与判定一致`);
  }
});
