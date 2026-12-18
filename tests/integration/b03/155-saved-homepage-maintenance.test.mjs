// 155（G-CAND-155/162—165，F-12）：已保存主页是唯一身份锚点时，命中同一 URL 只解决
// 「是不是同一地址」；200 还必须是正常账号主页。维护页给出原页重试链接是正常可达的错误
// 页面形态，链接只标识请求目标，不得据此判账号已恢复。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createAccountHealthServices } from '../../../src/server/account-health/routes.js';
import { DAY_MS } from '../../../src/server/account-health/probe-plan.js';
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

test('155/F-12 已保存主页返回维护页（含原页重试链接）不判恢复', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx, { platform: 'd', accountUid: 'db-3' });
  // 已核实主页证据：来源无平台模板时的唯一身份锚点（本用例固定该地址，不拼平台模板）。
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
  assert.equal(disabled.status, 200);

  fx.platform.set('/users/123', {
    status: 200,
    body: '<html><head><title>Service unavailable</title></head>'
      + '<body>Temporarily unavailable <a href="/users/123">Try again</a></body></html>',
  });
  now.v = fx.START_MS + 30 * DAY_MS;
  const traces = await health.runDueProbes();
  assert.equal(traces.length, 1);
  assert.equal(traces[0].verdict, 'uncertain');
  assert.ok(fx.platform.requests.some((request) => request.path === '/users/123'),
    '探活请求落在已保存主页上');
  const after = health.repo.getRecord(acc.accountId);
  assert.equal(after.state, 'disabled', '维护页不得解除停用');
  assert.equal(after.plan.lastVerdict, 'uncertain');
  assert.notEqual(after.plan.nextDueAt, 0, '停用轮询继续，不进入已恢复');

  // 正面控制：同一保存主页返回自报账号标识的正常页面 → 正常恢复（修复未把整条链判死）。
  fx.platform.set('/users/123', {
    status: 200,
    body: '<html><head><title>db-3 - Danbooru</title></head><body><h1>db-3</h1></body></html>',
  });
  now.v += 30 * DAY_MS;
  await health.runDueProbes();
  assert.equal(health.repo.getRecord(acc.accountId).state, 'active');
});

// F-12（审核 r6）：真实停用链上，标题带账号标识的维护页、注释里的旧标题、另一账号的标识前缀
// 都不得解除停用——页面自报身份须由标题与一级标题两处独立结构位置共同确认。
test('155/F-12 标题带标识的维护页/注释旧标题/他人标识前缀都不判恢复', async (t) => {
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
  assert.equal(disabled.status, 200);

  const pages = {
    titledMaintenance: '<html><head><title>db-3 - Service temporarily unavailable</title></head>'
      + '<body><h1>Maintenance</h1></body></html>',
    commentedHeading: '<html><head><title>Scheduled maintenance</title></head>'
      + '<body><!-- <h1>db-3</h1> --><h1>Maintenance</h1></body></html>',
    otherAccountPrefix: '<html><head><title>db-3-archive - Danbooru</title></head>'
      + '<body><h1>db-3-archive</h1></body></html>',
  };
  for (const [kind, body] of Object.entries(pages)) {
    fx.platform.set('/users/123', { status: 200, body });
    now.v += 30 * DAY_MS;
    const traces = await health.runDueProbes();
    assert.equal(traces.length, 1, kind);
    assert.equal(traces[0].verdict, 'uncertain', kind);
    const after = health.repo.getRecord(acc.accountId);
    assert.equal(after.state, 'disabled', `${kind}：不得解除停用`);
    assert.equal(after.plan.lastVerdict, 'uncertain', kind);
    assert.notEqual(after.plan.nextDueAt, 0, `${kind}：停用轮询继续`);
  }

  // 正面控制：同一地址返回两处结构位置都自报身份的正常主页 → 恢复。
  fx.platform.set('/users/123', {
    status: 200,
    body: '<html><head><title>db-3 - Danbooru</title></head><body><h1>db-3</h1></body></html>',
  });
  now.v += 30 * DAY_MS;
  await health.runDueProbes();
  assert.equal(health.repo.getRecord(acc.accountId).state, 'active');
});

// F-12（审核 r7）：真实停用链上，隐藏标题、嵌套模板内的标题、模板内保留的账号标题都不得
// 解除停用；隐藏的旧标题之后首个可见一级标题仍可确认身份（修复未把整条恢复链判死）。
test('155/F-12 隐藏与模板内的账号标题都不判恢复，隐藏旧标题后的可见标题仍恢复', async (t) => {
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
  assert.equal(disabled.status, 200);

  const title = '<title>db-3 - Danbooru</title>';
  const pages = {
    hiddenHeading: `<html><head>${title}</head>`
      + '<body><h1 hidden>db-3</h1><h1>Scheduled maintenance</h1></body></html>',
    nestedTemplate: `<html><head>${title}</head><body>`
      + '<template><template></template><h1>db-3</h1></template><h1>Scheduled maintenance</h1>'
      + '</body></html>',
    templatedHeading: `<html><head>${title}</head><body>`
      + '<template><h1>db-3</h1></template>'
      + 'The profile could not be loaded. The service is temporarily unavailable.</body></html>',
  };
  for (const [kind, body] of Object.entries(pages)) {
    fx.platform.set('/users/123', { status: 200, body });
    now.v += 30 * DAY_MS;
    const traces = await health.runDueProbes();
    assert.equal(traces.length, 1, kind);
    assert.equal(traces[0].verdict, 'uncertain', kind);
    const after = health.repo.getRecord(acc.accountId);
    assert.equal(after.state, 'disabled', `${kind}：不得解除停用`);
    assert.notEqual(after.plan.nextDueAt, 0, `${kind}：停用轮询继续`);
  }

  // 正面控制：隐藏旧标题之后的首个可见一级标题与标题两处自报身份 → 恢复。
  fx.platform.set('/users/123', {
    status: 200,
    body: `<html><head>${title}</head><body><h1 hidden>previous</h1><h1>db-3</h1></body></html>`,
  });
  now.v += 30 * DAY_MS;
  await health.runDueProbes();
  assert.equal(health.repo.getRecord(acc.accountId).state, 'active');
});

// F-12（审核 r8）：真实停用链上，页眉回显账号名的错误页（正文报加载失败）与隐藏子元素
// 里的账号名都不得解除停用、不得清除后续复检；页眉回显不影响正常资料页恢复。
test('155/F-12 页眉回显账号名的错误页与隐藏子元素账号名都不判恢复', async (t) => {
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
  assert.equal(disabled.status, 200);

  const title = '<title>db-3 - Danbooru</title>';
  const pages = {
    headerEchoError: `<html><head>${title}</head><body><header><h1>db-3</h1></header>`
      + '<main>The profile could not be loaded. The service is temporarily unavailable.</main>'
      + '</body></html>',
    hiddenDescendantName: `<html><head>${title}</head><body>`
      + '<h1><span hidden>db-3 - </span>Scheduled maintenance</h1></body></html>',
  };
  for (const [kind, body] of Object.entries(pages)) {
    fx.platform.set('/users/123', { status: 200, body });
    now.v += 30 * DAY_MS;
    const traces = await health.runDueProbes();
    assert.equal(traces.length, 1, kind);
    assert.equal(traces[0].verdict, 'uncertain', kind);
    const after = health.repo.getRecord(acc.accountId);
    assert.equal(after.state, 'disabled', `${kind}：不得解除停用`);
    assert.notEqual(after.plan.nextDueAt, 0, `${kind}：停用轮询继续`);
  }

  // 正面控制：页眉仍回显账号名，但正文是自报账号的正常资料页 → 恢复。
  fx.platform.set('/users/123', {
    status: 200,
    body: `<html><head>${title}</head><body><header><h1>db-3</h1></header>`
      + '<main><h1>db-3</h1><p>Uploads 42</p></main></body></html>',
  });
  now.v += 30 * DAY_MS;
  await health.runDueProbes();
  assert.equal(health.repo.getRecord(acc.accountId).state, 'active');
});

// F-12（审核 r10）：真实停用链上逐样本走一遍保存主页探活。无主语的维护告示与字符引用渲染的
// 拦截文案不得误恢复、不得清除复检；资料正文的接稿页状态与隐藏换行元素构成的可见账号名都是
// 正常资料页，不得被误判为不确定。每例独立夹具，数据全部来自回环夹具与临时库。
test('155/F-12 无主语维护告示与字符引用拦截页不误恢复，接稿页状态与隐藏换行不误判', async (t) => {
  const title = '<title>db-3 - Danbooru</title>';
  const cases = [
    ['standaloneMaintenance',
      '<main><h1>db-3</h1>\n<p>Temporarily unavailable. Please try again later.</p></main>',
      'uncertain'],
    ['renderedAccessDenied', '<main><h1>db-3</h1><p>Access&nbsp;denied</p></main>', 'uncertain'],
    // 审核 r22 回归：连字符后接空白是排版分隔，不是账号标识延续。
    ['dashSpaceNotice',
      '<main><h1>db-3</h1><p>Unavailable- please try again later.</p></main>',
      'uncertain'],
    ['dashSpaceNoticeControl',
      '<main><h1>db-3</h1><p>This page is unavailable- please try again later.</p></main>',
      'uncertain'],
    // 审核 r23：连字符紧接链接或紧接重试文案同样是页面告示，不得误恢复。
    ['tightRetryLink',
      '<main><h1>db-3</h1><p>Unavailable-<a href="#retry">Retry</a></p></main>',
      'uncertain'],
    ['tightRetryCopy',
      '<main><h1>db-3</h1><p>This page is unavailable-please try again later.</p></main>',
      'uncertain'],
    ['commissionPageStatus',
      '<main><article><header><h1>db-3</h1></header>'
      + '<p>My commission page is temporarily unavailable while I update prices.</p></article></main>',
      'success'],
    ['hiddenBreakInIdentity',
      '<main><h1><span>db-</span><br hidden><span>3</span></h1><p>Artist profile.</p></main>',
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
      body: `<html><head>${title}</head><body>${content}</body></html>`,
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

// F-12（审核 r11/r12）：真实停用链上逐样本走一遍保存主页探活。原因补语（`due to high traffic`）
// 说的是当前页面；分号后另一子句的不可用状态不得归到前一句的 `This page` 上而误停用；
// 大小写不同的命名空白引用与 `&nbsp;` 渲染相同。网络请求告示
//（`for requests from this network`）与无分号的历史空白引用（`&nbsp`）不得误恢复。
// F-12（审核 r18）：接稿措辞（`for custom commissions`、`for commissions`）不再作为维护告示的
// 例外，同判不确定（用户 2026-12-09 裁决）。
// 每例独立夹具，数据全部来自回环夹具与临时库。
test('155/F-12 原因补语、网络请求告示与命名空白引用不误恢复，接稿措辞同判', async (t) => {
  const title = '<title>db-3 - Danbooru</title>';
  const cases = [
    ['causeNotice',
      '<main><h1>db-3</h1><p>Temporarily unavailable due to high traffic. Please try again later.</p></main>',
      'uncertain'],
    ['causeNoticeControl',
      '<main><h1>db-3</h1><p>This page is temporarily unavailable due to high traffic. Please try again later.</p></main>',
      'uncertain'],
    ['profileSecondClause',
      '<main><h1>db-3</h1><p>This page shows my work; requests are unavailable until January.</p></main>',
      'success'],
    ['profileSecondClauseControl',
      '<main><h1>db-3</h1><p>This page shows my work; requests are open until January.</p></main>',
      'success'],
    ['accessSpaceAlias', '<main><h1>db-3</h1><p>Access&NonBreakingSpace;denied</p></main>', 'uncertain'],
    ['accessSpaceControl', '<main><h1>db-3</h1><p>Access&nbsp;denied</p></main>', 'uncertain'],
    ['networkRequestNotice',
      '<main><h1>db-3</h1><p>Temporarily unavailable for requests from this network. Please try again later.</p></main>',
      'uncertain'],
    ['networkRequestNoticeControl',
      '<main><h1>db-3</h1><p>This page is temporarily unavailable for requests from this network. Please try again later.</p></main>',
      'uncertain'],
    ['customCommissions', '<main><h1>db-3</h1><p>Temporarily unavailable for custom commissions.</p></main>', 'uncertain'],
    ['customCommissionsControl', '<main><h1>db-3</h1><p>Temporarily unavailable for commissions.</p></main>', 'uncertain'],
    ['legacySpace', '<main><h1>db-3</h1><p>Access&nbsp denied</p></main>', 'uncertain'],
    ['legacySpaceControl', '<main><h1>db-3</h1><p>Access&nbsp; denied</p></main>', 'uncertain'],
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
      body: `<html><head>${title}</head><body>${content}</body></html>`,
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

// F-12（审核 r9）：真实停用链上逐样本走一遍保存主页探活。紧凑拒绝访问页（无源码换行）不得
// 误恢复、不得清除复检；资料正文的个人接稿状态与资料区 article/header 标题都是正常资料页，
// 不得被误判为不确定。每例独立夹具，数据全部来自回环夹具与临时库。
test('155/F-12 紧凑拒绝访问页不误恢复，正常资料页不被误判', async (t) => {
  const title = '<title>db-3 - Danbooru</title>';
  const cases = [
    ['compactError', '<main><h1>db-3</h1><p>Access denied</p></main>', 'uncertain'],
    ['normalCommissionStatus',
      '<main><h1>db-3</h1><p>Artist profile. I am currently unavailable for commissions.</p></main>',
      'success'],
    ['normalArticleHeader',
      '<main><article><header><h1>db-3</h1></header>'
      + '<p>Artist profile. I am available for commissions.</p></article></main>',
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
      body: `<html><head>${title}</head><body>${content}</body></html>`,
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
