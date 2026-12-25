// 155（G-CAND-155/162—165，F-12）：已保存主页是唯一身份锚点时，命中同一 URL 只解决
// 「是不是同一地址」；200 还必须是正常账号主页。黑盒真实进程 + 批量回环上游验证全部样本。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  startProbeEnv, seedAccount, actAccount, getRecord, patchPlan, waitUntil, DAY_MS,
} from './_probe-fixture.mjs';

const TITLE = '<title>db-3 - Danbooru</title>';
const NORMAL_PAGE = `<html><head>${TITLE}</head><body><h1>db-3</h1></body></html>`;

test('155/F-12 已保存主页维护页/标题伪造/隐藏标题/页眉回显/字符引用样本判定与正面控制', async (t) => {
  const { srv, upstream } = await startProbeEnv(t);
  let nextPathId = 2000;
  const register = async (body, expected, kind) => {
    const id = nextPathId;
    nextPathId += 1;
    const uid = `db-${id}`;
    const savedPath = `/users/${id}`;
    const acc = await seedAccount(srv, {
      platform: 'd',
      accountUid: uid,
      bindingEvidence: [{ kind: 'homepage_link', url: `${upstream.baseUrl}${savedPath}` }],
    });
    await actAccount(srv, acc.accountId, 'disable');
    const past = Date.now() - 1000;
    patchPlan(srv.openDb(), acc.accountId, {
      disabledAt: past - 30 * DAY_MS,
      anchorAt: past - 30 * DAY_MS,
      nextDueAt: past,
    });
    const html = body.replaceAll('db-3', uid).replace('<span>3</span>', `<span>${id}</span>`);
    upstream.set(savedPath, { status: 200, body: html });
    return { kind, expected, savedPath, accountId: acc.accountId };
  };

  const cases = [
    ['retryLinkMaintenance',
      '<html><head><title>Service unavailable</title></head>'
      + '<body>Temporarily unavailable <a href="/users/123">Try again</a></body></html>',
      'uncertain'],
    ['retryLinkPositiveControl', NORMAL_PAGE, 'success'],
    ['titledMaintenance',
      '<html><head><title>db-3 - Service temporarily unavailable</title></head>'
      + '<body><h1>Maintenance</h1></body></html>',
      'uncertain'],
    ['commentedHeading',
      '<html><head><title>Scheduled maintenance</title></head>'
      + '<body><!-- <h1>db-3</h1> --><h1>Maintenance</h1></body></html>',
      'uncertain'],
    ['otherAccountPrefix',
      '<html><head><title>db-3-archive - Danbooru</title></head>'
      + '<body><h1>db-3-archive</h1></body></html>',
      'uncertain'],
    ['hiddenHeading',
      `<html><head>${TITLE}</head><body><h1 hidden>db-3</h1><h1>Scheduled maintenance</h1></body></html>`,
      'uncertain'],
    ['nestedTemplate',
      `<html><head>${TITLE}</head><body><template><template></template><h1>db-3</h1></template><h1>Scheduled maintenance</h1></body></html>`,
      'uncertain'],
    ['templatedHeading',
      `<html><head>${TITLE}</head><body><template><h1>db-3</h1></template>`
      + 'The profile could not be loaded. The service is temporarily unavailable.</body></html>',
      'uncertain'],
    ['hiddenOldThenVisible',
      `<html><head>${TITLE}</head><body><h1 hidden>previous</h1><h1>db-3</h1></body></html>`,
      'success'],
    ['headerEchoError',
      `<html><head>${TITLE}</head><body><header><h1>db-3</h1></header>`
      + '<main>The profile could not be loaded. The service is temporarily unavailable.</main></body></html>',
      'uncertain'],
    ['hiddenDescendantName',
      `<html><head>${TITLE}</head><body><h1><span hidden>db-3 - </span>Scheduled maintenance</h1></body></html>`,
      'uncertain'],
    ['headerEchoNormalProfile',
      `<html><head>${TITLE}</head><body><header><h1>db-3</h1></header>`
      + '<main><h1>db-3</h1><p>Uploads 42</p></main></body></html>',
      'success'],
    ['standaloneMaintenance',
      `<html><head>${TITLE}</head><body><main><h1>db-3</h1>\n<p>Temporarily unavailable. Please try again later.</p></main></body></html>`,
      'uncertain'],
    ['renderedAccessDenied',
      `<html><head>${TITLE}</head><body><main><h1>db-3</h1><p>Access&nbsp;denied</p></main></body></html>`,
      'uncertain'],
    ['dashSpaceNotice',
      `<html><head>${TITLE}</head><body><main><h1>db-3</h1><p>Unavailable- please try again later.</p></main></body></html>`,
      'uncertain'],
    ['dashSpaceNoticeControl',
      `<html><head>${TITLE}</head><body><main><h1>db-3</h1><p>This page is unavailable- please try again later.</p></main></body></html>`,
      'uncertain'],
    ['tightRetryLink',
      `<html><head>${TITLE}</head><body><main><h1>db-3</h1><p>Unavailable-<a href="#retry">Retry</a></p></main></body></html>`,
      'uncertain'],
    ['tightRetryCopy',
      `<html><head>${TITLE}</head><body><main><h1>db-3</h1><p>This page is unavailable-please try again later.</p></main></body></html>`,
      'uncertain'],
    ['commissionPageStatus',
      `<html><head>${TITLE}</head><body><main><article><header><h1>db-3</h1></header>`
      + '<p>My commission page is temporarily unavailable while I update prices.</p></article></main></body></html>',
      'success'],
    ['hiddenBreakInIdentity',
      `<html><head>${TITLE}</head><body><main><h1><span>db-</span><br hidden><span>3</span></h1><p>Artist profile.</p></main></body></html>`,
      'success'],
    ['causeNotice',
      `<html><head>${TITLE}</head><body><main><h1>db-3</h1><p>Temporarily unavailable due to high traffic. Please try again later.</p></main></body></html>`,
      'uncertain'],
    ['causeNoticeControl',
      `<html><head>${TITLE}</head><body><main><h1>db-3</h1><p>This page is temporarily unavailable due to high traffic. Please try again later.</p></main></body></html>`,
      'uncertain'],
    ['profileSecondClause',
      `<html><head>${TITLE}</head><body><main><h1>db-3</h1><p>This page shows my work; requests are unavailable until January.</p></main></body></html>`,
      'success'],
    ['profileSecondClauseControl',
      `<html><head>${TITLE}</head><body><main><h1>db-3</h1><p>This page shows my work; requests are open until January.</p></main></body></html>`,
      'success'],
    ['accessSpaceAlias',
      `<html><head>${TITLE}</head><body><main><h1>db-3</h1><p>Access&NonBreakingSpace;denied</p></main></body></html>`,
      'uncertain'],
    ['accessSpaceControl',
      `<html><head>${TITLE}</head><body><main><h1>db-3</h1><p>Access&nbsp;denied</p></main></body></html>`,
      'uncertain'],
    ['networkRequestNotice',
      `<html><head>${TITLE}</head><body><main><h1>db-3</h1><p>Temporarily unavailable for requests from this network. Please try again later.</p></main></body></html>`,
      'uncertain'],
    ['networkRequestNoticeControl',
      `<html><head>${TITLE}</head><body><main><h1>db-3</h1><p>This page is temporarily unavailable for requests from this network. Please try again later.</p></main></body></html>`,
      'uncertain'],
    ['customCommissions',
      `<html><head>${TITLE}</head><body><main><h1>db-3</h1><p>Temporarily unavailable for custom commissions.</p></main></body></html>`,
      'uncertain'],
    ['customCommissionsControl',
      `<html><head>${TITLE}</head><body><main><h1>db-3</h1><p>Temporarily unavailable for commissions.</p></main></body></html>`,
      'uncertain'],
    ['legacySpace',
      `<html><head>${TITLE}</head><body><main><h1>db-3</h1><p>Access&nbsp denied</p></main></body></html>`,
      'uncertain'],
    ['legacySpaceControl',
      `<html><head>${TITLE}</head><body><main><h1>db-3</h1><p>Access&nbsp; denied</p></main></body></html>`,
      'uncertain'],
    ['compactError',
      `<html><head>${TITLE}</head><body><main><h1>db-3</h1><p>Access denied</p></main></body></html>`,
      'uncertain'],
    ['normalCommissionStatus',
      `<html><head>${TITLE}</head><body><main><h1>db-3</h1><p>Artist profile. I am currently unavailable for commissions.</p></main></body></html>`,
      'success'],
    ['normalArticleHeader',
      `<html><head>${TITLE}</head><body><main><article><header><h1>db-3</h1></header>`
      + '<p>Artist profile. I am available for commissions.</p></article></main></body></html>',
      'success'],
  ];

  const seeded = [];
  for (const [kind, body, expected] of cases) {
    seeded.push(await register(body, expected, kind));
  }
  assert.equal(new Set(seeded.map((s) => s.accountId)).size, seeded.length, '每个样本必须拥有独立账号');

  await srv.restart();
  const db = srv.openDb();
  await waitUntil(
    () => seeded.every((item) => getRecord(db, item.accountId).plan.lastVerdict !== ''),
    { timeoutMs: 12_000, message: '等待全部已保存主页维护样本探活结算' },
  );

  const requestedPaths = new Set(upstream.requests.map((r) => r.path));
  for (const item of seeded) {
    assert.ok(requestedPaths.has(item.savedPath), `${item.kind}：探活请求落在已保存主页`);
    const after = getRecord(db, item.accountId);
    assert.equal(after.plan.lastVerdict, item.expected, item.kind);
    assert.equal(after.state, item.expected === 'success' ? 'active' : 'disabled', `${item.kind}：状态符合预期`);
    assert.equal(after.plan.nextDueAt === 0, item.expected === 'success', `${item.kind}：复检排程与判定一致`);
  }
});
