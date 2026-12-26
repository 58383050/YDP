// seq 946⑤：`<meta>` 属性按真实 HTML 属性词法解析。属性值引号内部与无引号属性值
// 前缀（preload-data-debug）都不得冒充 `name="preload-data"`；命中前不得发起画师核验。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { registerArtist, writeBinding } from '../../../src/server/identity/binding.js';
import { createAccountHealthServices } from '../../../src/server/account-health/routes.js';
import { commitAction } from '../../../src/server/account-health/human-actions.js';
import { classifyObservation } from '../../../src/server/account-health/probe-verdict.js';

const UID = '18026';

async function classify(body) {
  const requests = [];
  const result = await classifyObservation(
    {
      ok: true,
      status: 200,
      finalUrl: `https://www.pixiv.net/users/${UID}`,
      redirectedOffDomain: false,
      errorKind: null,
      headers: { accountUid: '', pageKind: '', isHomepage: true, contentType: 'text/html' },
      body,
    },
    {
      platform: 'P',
      accountUid: UID,
      baseUrl: 'https://www.pixiv.net',
      fetchGet: async (url) => {
        requests.push(url);
        return {
          ok: true,
          status: 200,
          finalUrl: url,
          wrongEndpoint: false,
          errorKind: null,
          headers: { contentType: 'application/json' },
          body: JSON.stringify({ error: false, body: { userId: 18026 } }),
        };
      },
    },
  );
  return { result, requests };
}

// 真实账号健康域：预置停用 P 账号，再以给定主页正文执行归档复查；返回结果、请求面与终态。
async function reviewArchivedBody(t, homepageBody) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-946-attr-'));
  const db = openDatabase(path.join(dir, 'r275.db'));
  migrate(db);
  const repo = createIdentityRepository(db);
  const artistId = registerArtist(repo);
  const accountId = writeBinding(repo, {
    artistId,
    platform: 'P',
    accountUid: UID,
    origin: 'manual',
  }).account.id;
  const seeded = createAccountHealthServices({
    db,
    clock: () => Date.now(),
    publish: () => {},
    accountOf: (id) => repo.getAccount(id),
    identityAccounts: () => repo.listAllAccounts(),
  });
  const applied = commitAction(seeded.repo.getRecord(accountId), 'disable', {
    nowMs: Date.now(),
    hasOpenFault: false,
    save: (next) => seeded.repo.putRecord(next),
  });
  assert.equal(applied.applied, true);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });

  const requested = [];
  const health = createAccountHealthServices({
    db,
    clock: () => Date.now(),
    publish: () => {},
    baseUrl: 'https://www.pixiv.net',
    fetchGet: async (url) => {
      requested.push(url);
      if (url.endsWith(`/ajax/user/${UID}?full=1`)) {
        return {
          ok: true,
          status: 200,
          finalUrl: url,
          wrongEndpoint: false,
          errorKind: null,
          headers: { contentType: 'application/json' },
          body: JSON.stringify({ error: false, body: { userId: Number(UID) } }),
        };
      }
      return {
        ok: true,
        status: 200,
        finalUrl: url,
        wrongEndpoint: false,
        errorKind: null,
        headers: { accountUid: '', pageKind: '', isHomepage: true, contentType: 'text/html' },
        body: homepageBody,
      };
    },
    accountOf: (id) => repo.getAccount(id),
    identityAccounts: () => repo.listAllAccounts(),
  });
  const result = await health.reviewArchivedAccounts();
  return { result, requested, state: health.repo.getRecord(accountId).state };
}

test('946⑤ data-template 引号内伪结构不得冒充 preload-data 属性', async () => {
  const body = '<html><head><meta name="description" '
    + "data-template=\" name='preload-data' content='{&quot;user&quot;:{&quot;18026&quot;:"
    + '{&quot;userId&quot;:&quot;18026&quot;}}}\' "></head><body></body></html>';
  const { result, requests } = await classify(body);
  assert.deepEqual(result, { verdict: 'uncertain', reason: 'not_normal_homepage' });
  assert.deepEqual(requests, [], '引号内伪结构不得发起 /ajax/user 核验');
});

test('946⑤ preload-data-debug 无引号属性值不得按前缀冒充 preload-data', async () => {
  const body = '<html><head><meta name=preload-data-debug '
    + "content='{\"user\":{\"18026\":{\"userId\":\"18026\"}}}'></head><body></body></html>";
  const { result, requests } = await classify(body);
  assert.deepEqual(result, { verdict: 'uncertain', reason: 'not_normal_homepage' });
  assert.deepEqual(requests, [], '无引号属性值全等校验前不得发起画师核验');
});

test('946⑤ 外层元素属性值内嵌 meta 不得冒充真实元素', async () => {
  const body = '<html><body>'
    + '<div data-x="<meta name=preload-data content=\'{&quot;user&quot;:{&quot;18026&quot;:'
    + '{&quot;userId&quot;:&quot;18026&quot;}}}\'>"></div>'
    + '</body></html>';
  const { result, requests } = await classify(body);
  assert.deepEqual(result, { verdict: 'uncertain', reason: 'not_normal_homepage' });
  assert.deepEqual(requests, [], '外层属性值内嵌 meta 不得发起画师核验');
});

test('946⑤ 外层属性伪主页结构不得经真实归档复查恢复停用账号', async (t) => {
  const body = '<html><body><div data-x="<meta name=preload-data content=\'{&quot;user&quot;:{&quot;18026&quot;:'
    + '{&quot;userId&quot;:&quot;18026&quot;}}}\'>"></div></body></html>';
  const { result, requested, state } = await reviewArchivedBody(t, body);
  assert.deepEqual(result, { checked: 1, restored: 0 });
  assert.deepEqual(requested, [`https://www.pixiv.net/users/${UID}`], '伪主页结构不得发起画师接口');
  assert.equal(state, 'disabled');
});

test('946⑤ 原始文本结束标签不得被连字符前缀提前终止', async (t) => {
  const meta = '<meta name="preload-data" content=\'{"user":{"18026":{"userId":"18026"}}}\'>';
  const bodies = {
    textarea: `<html><body><textarea></textarea-note>${meta}</textarea></body></html>`,
    script: `<html><body><script type="text/plain"></script-note>${meta}</script></body></html>`,
  };
  for (const [kind, body] of Object.entries(bodies)) {
    const { result, requests } = await classify(body);
    assert.deepEqual(result, { verdict: 'uncertain', reason: 'not_normal_homepage' }, kind);
    assert.deepEqual(requests, [], `${kind} 原始文本内 meta 不得发起画师核验`);
    const archived = await reviewArchivedBody(t, body);
    assert.deepEqual(archived.result, { checked: 1, restored: 0 }, kind);
    assert.deepEqual(archived.requested, [`https://www.pixiv.net/users/${UID}`], kind);
    assert.equal(archived.state, 'disabled', kind);
  }
});

test('946⑤ 原始文本结束标签名后的 NBSP 不是 HTML 空白', async (t) => {
  const meta = '<meta name="preload-data" content=\'{"user":{"18026":{"userId":"18026"}}}\'>';
  const bodies = {
    textarea: `<html><body><textarea></textarea\u00a0>${meta}</textarea></body></html>`,
    script: `<html><body><script type="text/plain"></script\u00a0>${meta}</script></body></html>`,
  };
  for (const [kind, body] of Object.entries(bodies)) {
    const { result, requests } = await classify(body);
    assert.deepEqual(result, { verdict: 'uncertain', reason: 'not_normal_homepage' }, kind);
    assert.deepEqual(requests, [], `${kind}：NBSP 不终止原始文本，画师核验不得发起`);
    const archived = await reviewArchivedBody(t, body);
    assert.deepEqual(archived.result, { checked: 1, restored: 0 }, kind);
    assert.deepEqual(archived.requested, [`https://www.pixiv.net/users/${UID}`], kind);
    assert.equal(archived.state, 'disabled', kind);
  }
});

test('946⑤ NBSP 不是 HTML 空白：标签名、属性名与无引号属性值边界', async () => {
  const content = 'content=\'{"user":{"18026":{"userId":"18026"}}}\'';
  const bodies = {
    tagName: `<html><body><meta\u00a0name="preload-data" ${content}></body></html>`,
    attrName: `<html><body><meta name\u00a0="preload-data" ${content}></body></html>`,
    unquoted: `<html><body><meta name=preload-data\u00a0x ${content}></body></html>`,
  };
  for (const [kind, body] of Object.entries(bodies)) {
    const { result, requests } = await classify(body);
    assert.deepEqual(result, { verdict: 'uncertain', reason: 'not_normal_homepage' }, kind);
    assert.deepEqual(requests, [], `${kind}：NBSP 不得被当作标签或属性分隔空白`);
  }
});

// 审核 r7 回归：自闭合 SVG 不产生内容，其后的真实 preload-data 必须照常读到（否则 P 站主页
// 证据整段失效）；显式结束标签同样越过；未闭合 SVG 内的 meta 属外来内容，不作主页证据。
test('946⑤ 自闭合 SVG 不得吞掉其后的真实 preload-data', async (t) => {
  const meta = '<meta name="preload-data" content=\'{"user":{"18026":{"userId":"18026"}}}\'>';
  const bodies = {
    selfClosing: `<html><body><svg viewBox="0 0 1 1"/>${meta}</body></html>`,
    explicitClose: `<html><body><svg viewBox="0 0 1 1"></svg>${meta}</body></html>`,
  };
  for (const [kind, body] of Object.entries(bodies)) {
    const { result, requests } = await classify(body);
    assert.deepEqual(result, { verdict: 'success', reason: 'same_account_homepage' }, kind);
    assert.deepEqual(requests, [`https://www.pixiv.net/ajax/user/${UID}?full=1`], kind);
    const archived = await reviewArchivedBody(t, body);
    assert.deepEqual(archived.result, { checked: 1, restored: 1 }, kind);
    assert.equal(archived.state, 'active', kind);
  }
  const unclosed = `<html><body><svg viewBox="0 0 1 1">${meta}</body></html>`;
  const { result, requests } = await classify(unclosed);
  assert.deepEqual(result, { verdict: 'uncertain', reason: 'not_normal_homepage' });
  assert.deepEqual(requests, [], '未闭合 SVG 内的 meta 属外来内容，不得发起画师核验');
});

test('946⑤ ASCII Tab 终止结束标签与常见主页正例仍恢复账号', async (t) => {
  const meta = '<meta name="preload-data" content=\'{"user":{"18026":{"userId":"18026"}}}\'>';
  const bodies = {
    tab: `<html><body><script type="text/plain"></script\t>${meta}</body></html>`,
    plain: `<html><head>${meta}</head><body></body></html>`,
  };
  for (const [kind, body] of Object.entries(bodies)) {
    const { result, requests } = await classify(body);
    assert.deepEqual(result, { verdict: 'success', reason: 'same_account_homepage' }, kind);
    assert.deepEqual(requests, [`https://www.pixiv.net/ajax/user/${UID}?full=1`], kind);
    const archived = await reviewArchivedBody(t, body);
    assert.deepEqual(archived.result, { checked: 1, restored: 1 }, kind);
    assert.equal(archived.state, 'active', kind);
  }
});
