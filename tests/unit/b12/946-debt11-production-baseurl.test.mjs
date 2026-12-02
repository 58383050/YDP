// seq 946 / B12-DEBT-11 ⑤（R-07 收尾）：生产组合根必须把 config.platformBaseUrl 注入账号健康域，
// 真实进程的复查探活才能打到注入的平台地址（相对路径 /profile/<平台>/<uid> 必败缺口由此闭合）；
// 真实 Pixiv /users/<uid> 主页形态由 profile.js 正确解析。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { registerArtist, writeBinding } from '../../../src/server/identity/binding.js';
import { createAccountHealthServices } from '../../../src/server/account-health/routes.js';
import { commitAction } from '../../../src/server/account-health/human-actions.js';
import { classifyObservation } from '../../../src/server/account-health/probe-verdict.js';
import { homepageUrl, parseHomepageUrl } from '../../../src/server/platform/profile.js';
import { loadConfig } from '../../../src/server/config.js';
import { listenFree } from '../../integration/_listen.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const MAIN = path.join(ROOT, 'src', 'server', 'main.js');
const UID = '18026';

async function freePort() {
  const probe = http.createServer();
  const port = await listenFree(probe);
  await new Promise((resolve) => probe.close(resolve));
  return port;
}

// 假平台：只回答注入 baseUrl 下的 /profile/p/<uid>，并带探活成功所需的身份证据。
async function stubPlatform(t) {
  const requests = [];
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://127.0.0.1');
    requests.push(u.pathname);
    if (u.pathname === `/profile/p/${UID}`) {
      res.writeHead(200, { 'content-type': 'text/html', 'x-account-uid': UID, 'x-page-kind': 'profile' });
      res.end('<html>profile</html>');
      return;
    }
    res.writeHead(404, { 'x-homepage': '1', 'x-page-kind': 'profile' });
    res.end('not found');
  });
  const port = await listenFree(server);
  t.after(() => {
    server.closeAllConnections();
    return new Promise((resolve) => server.close(resolve));
  });
  return { baseUrl: `http://127.0.0.1:${port}`, requests };
}

// 预置真实库：画师 + P 账号（manual 绑定），再经健康域唯一处置入口置为人工停用。
function seedDisabledAccount(dir, platform = 'p') {
  const db = openDatabase(path.join(dir, 'r275.db'));
  migrate(db);
  const repo = createIdentityRepository(db);
  const artistId = registerArtist(repo);
  const accountId = writeBinding(repo, {
    artistId,
    platform,
    accountUid: UID,
    origin: 'manual',
  }).account.id;
  const health = createAccountHealthServices({
    db,
    clock: () => Date.now(),
    publish: () => {},
    accountOf: (id) => repo.getAccount(id),
    identityAccounts: () => repo.listAllAccounts(),
  });
  const applied = commitAction(health.repo.getRecord(accountId), 'disable', {
    nowMs: Date.now(),
    hasOpenFault: false,
    save: (next) => health.repo.putRecord(next),
  });
  assert.equal(applied.applied, true);
  db.close();
}

// 同库进程内预置：返回打开的 db/repo 供账号健康域装配使用。
function seedDisabledInProcess(dir, platform) {
  const db = openDatabase(path.join(dir, 'r275.db'));
  migrate(db);
  const repo = createIdentityRepository(db);
  const artistId = registerArtist(repo);
  const accountId = writeBinding(repo, {
    artistId,
    platform,
    accountUid: UID,
    origin: 'manual',
  }).account.id;
  const health = createAccountHealthServices({
    db,
    clock: () => Date.now(),
    publish: () => {},
    accountOf: (id) => repo.getAccount(id),
    identityAccounts: () => repo.listAllAccounts(),
  });
  const applied = commitAction(health.repo.getRecord(accountId), 'disable', {
    nowMs: Date.now(),
    hasOpenFault: false,
    save: (next) => health.repo.putRecord(next),
  });
  assert.equal(applied.applied, true);
  return { db, repo, accountId };
}

// 真实组合根进程：src/server/main.js + 真实临时数据目录 + 真实监听端口。
// platformBaseUrl 省略＝不注入覆盖，走 loadConfig 的默认生产配置。
async function startApp(t, dir, { platformBaseUrl, preload, observe } = {}) {
  const port = await freePort();
  const env = {
    ...process.env,
    R275_DATA_DIR: dir,
    R275_LIBRARY_ROOT: path.join(dir, 'library'),
    R275_PORT: String(port),
  };
  delete env.R275_PLATFORM_BASE_URL;
  if (platformBaseUrl !== undefined) env.R275_PLATFORM_BASE_URL = platformBaseUrl;
  if (preload !== undefined) env.NODE_OPTIONS = `--import ${pathToFileURL(preload).href}`;
  if (observe !== undefined) env.R275_TEST_OBSERVE_FILE = observe;
  const child = spawn(process.execPath, [MAIN], {
    cwd: ROOT,
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const exited = new Promise((resolve) => child.once('exit', resolve));
  t.after(async () => {
    if (child.exitCode == null) child.kill();
    await exited;
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  let log = '';
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`真实服务 30s 内未监听：${log}`)), 30000);
    const onData = (chunk) => {
      log += chunk;
      if (log.includes('访问地址')) {
        clearTimeout(timer);
        resolve();
      }
    };
    child.stdout.on('data', onData);
    child.stderr.on('data', onData);
    void exited.then((code) => {
      clearTimeout(timer);
      reject(new Error(`真实服务提前退出 code=${code}：${log}`));
    });
  });
  return `http://127.0.0.1:${port}`;
}

test('946⑤ 真实 /users/<uid> 主页形态可正确解析', () => {
  assert.deepEqual(parseHomepageUrl(`https://www.pixiv.net/users/${UID}`, 'https://www.pixiv.net'), {
    platform: 'P',
    stableUid: UID,
  });
  assert.deepEqual(parseHomepageUrl(`https://www.pixiv.net/en/users/${UID}/illustrations`, 'https://www.pixiv.net'), {
    platform: 'P',
    stableUid: UID,
  });
});

test('946⑤ 默认生产配置构造真实 Pixiv 主页地址并贯通身份判定', async () => {
  const config = loadConfig({}, { configFile: path.join(ROOT, 'no-such-config.json') });
  assert.equal(config.platformBaseUrl, 'https://www.pixiv.net');

  const url = homepageUrl('P', UID, config.platformBaseUrl);
  assert.equal(url, `https://www.pixiv.net/users/${UID}`, '默认生产配置不得再拼 /profile/P/<uid>');
  assert.deepEqual(parseHomepageUrl(url, config.platformBaseUrl), { platform: 'P', stableUid: UID });
  assert.deepEqual(
    await classifyObservation(
      {
        ok: true,
        status: 200,
        finalUrl: url,
        redirectedOffDomain: false,
        errorKind: null,
        headers: {
          accountUid: UID,
          pageKind: 'profile',
          isHomepage: true,
          requiresLogin: false,
        },
        body: '',
      },
      { platform: 'P', accountUid: UID, baseUrl: config.platformBaseUrl },
    ),
    { verdict: 'success', reason: 'same_account_homepage' },
  );
});

test('946⑤ 非 Pixiv 注入地址与 Y/D 仍用 /profile 形态（兼容既有夹具）', () => {
  assert.equal(homepageUrl('P', UID, 'http://127.0.0.1:9'), `http://127.0.0.1:9/profile/P/${UID}`);
  assert.equal(homepageUrl('Y', 'artist-1', 'http://127.0.0.1:9'), 'http://127.0.0.1:9/profile/Y/artist-1');
  assert.equal(homepageUrl('D', 'artist-2', 'http://127.0.0.1:9'), 'http://127.0.0.1:9/profile/D/artist-2');
});

const PROFILE_HTML = '<!DOCTYPE html><html><head>'
  + '<meta name="preload-data" content=\'{"user":{"18026":{"userId":"18026","name":"\\u753b\\u5e08\\u7532"}}}\'>'
  + '</head><body></body></html>';

async function classifyRealHomepage({
  headers = {},
  apiBody = { error: false, body: { userId: 18026 } },
  body = PROFILE_HTML,
} = {}) {
  const requests = [];
  const result = await classifyObservation(
    {
      ok: true,
      status: 200,
      finalUrl: `https://www.pixiv.net/users/${UID}`,
      redirectedOffDomain: false,
      errorKind: null,
      headers: {
        accountUid: '',
        pageKind: '',
        isHomepage: true,
        contentType: 'text/html',
        ...headers,
      },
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
          redirectedOffDomain: false,
          wrongEndpoint: false,
          errorKind: null,
          headers: { contentType: 'application/json' },
          body: JSON.stringify(apiBody),
        };
      },
    },
  );
  return { result, requests };
}

test('946⑤ 主页挑战页不得发起画师接口核验', async () => {
  const { result, requests } = await classifyRealHomepage({ headers: { cfMitigated: 'challenge' } });
  assert.deepEqual(result, { verdict: 'uncertain', reason: 'not_normal_homepage' });
  assert.deepEqual(requests, [], '挑战页不得发起 /ajax/user 核验');
});

test('946⑤ 主页错误页不得发起画师接口核验', async () => {
  const { result, requests } = await classifyRealHomepage({ headers: { pageKind: 'error' } });
  assert.deepEqual(result, { verdict: 'uncertain', reason: 'not_profile_page' });
  assert.deepEqual(requests, [], '错误页不得发起 /ajax/user 核验');
});

test('946⑤ 错误页正文不得凭 URL 与画师接口放行，且不得发起画师核验', async () => {
  const { result, requests } = await classifyRealHomepage({
    body: '<html><head><title>Service unavailable</title></head><body><h1>Temporary error</h1></body></html>',
  });
  assert.deepEqual(result, { verdict: 'uncertain', reason: 'not_normal_homepage' });
  assert.deepEqual(requests, [], '错误页正文不得发起 /ajax/user 核验');
});

test('946⑤ 登录表单正文不得凭 URL 与画师接口放行，且不得发起画师核验', async () => {
  const { result, requests } = await classifyRealHomepage({
    body: '<html><body><form action="/login"><input name="login"></form></body></html>',
  });
  assert.deepEqual(result, { verdict: 'uncertain', reason: 'not_normal_homepage' });
  assert.deepEqual(requests, [], '登录表单不得发起 /ajax/user 核验');
});

test('946⑤ 空/占位 HTML 不得凭 URL 与画师接口放行', async () => {
  const { result, requests } = await classifyRealHomepage({ body: '<html><body></body></html>' });
  assert.deepEqual(result, { verdict: 'uncertain', reason: 'not_normal_homepage' });
  assert.deepEqual(requests, [], '无主页结构证据不得发起 /ajax/user 核验');
});

test('946⑤ 空 pageKind + 匹配 accountUid 不得绕过主页结构门槛', async () => {
  const { result, requests } = await classifyRealHomepage({ headers: { accountUid: UID } });
  assert.deepEqual(result, { verdict: 'uncertain', reason: 'not_profile_page' });
  assert.deepEqual(requests, [], '夹具头不完整时不得发起画师核验');
});

test('946⑤ 按 UID 索引的真实 preload-data 结构可产生正向主页证据', async () => {
  const { result, requests } = await classifyRealHomepage();
  assert.deepEqual(result, { verdict: 'success', reason: 'same_account_homepage' });
  assert.equal(requests.length, 1, '真实主页结构成立后才发起画师核验');
});

test('946⑤ 注释内 preload-data 不得作为主页结构证据', async () => {
  const { result, requests } = await classifyRealHomepage({
    body: '<html><head><!-- <meta name="preload-data" content=\'{"user":{"id":"18026"}}\'> --></head>'
      + '<body><h1>Temporary error</h1></body></html>',
  });
  assert.deepEqual(result, { verdict: 'uncertain', reason: 'not_normal_homepage' });
  assert.deepEqual(requests, [], '注释内 meta 不得发起画师核验');
});

test('946⑤ script/style 文本内的 preload-data 不得作为主页结构证据', async () => {
  const bodies = [
    '<html><head><script type="text/plain"><meta name="preload-data" content=\'{"user":{"18026":{"userId":"18026"}}}\'></script></head>'
      + '<body><h1>Temporary error</h1></body></html>',
    '<html><head><style><meta name="preload-data" content=\'{"user":{"18026":{"userId":"18026"}}}\'></style></head>'
      + '<body><h1>Temporary error</h1></body></html>',
  ];
  for (const body of bodies) {
    const { result, requests } = await classifyRealHomepage({ body });
    assert.deepEqual(result, { verdict: 'uncertain', reason: 'not_normal_homepage' }, body);
    assert.deepEqual(requests, [], 'script/style 文本不得发起画师核验');
  }
});

test('946⑤ data-name/data-content 不得冒充独立 name/content 属性', async () => {
  const { result, requests } = await classifyRealHomepage({
    body: '<html><head><meta name="description" data-name="preload-data" '
      + 'data-content=\'{"user":{"18026":{"userId":"18026"}}}\'></head><body></body></html>',
  });
  assert.deepEqual(result, { verdict: 'uncertain', reason: 'not_normal_homepage' });
  assert.deepEqual(requests, [], '带连字符前缀的属性不得触发画师核验');
});

test('946⑤ 按 UID 索引的键或 userId 不匹配目标 UID 时不得产生结构证据', async () => {
  const bodies = [
    '<meta name="preload-data" content=\'{"user":{"999":{"userId":"999"}}}\'>',
    '<meta name="preload-data" content=\'{"user":{"18026":{"userId":"999"}}}\'>',
  ];
  for (const meta of bodies) {
    const { result, requests } = await classifyRealHomepage({ body: `<html><head>${meta}</head><body></body></html>` });
    assert.deepEqual(result, { verdict: 'uncertain', reason: 'not_normal_homepage' }, meta);
    assert.deepEqual(requests, [], `${meta}：不得发起画师核验`);
  }
});

test('946⑤ 画师接口缺失 error:false 时与 pixivUserVerdict 一致保持不确定', async () => {
  const { result, requests } = await classifyRealHomepage({ apiBody: { body: { userId: 18026 } } });
  assert.equal(result.verdict, 'uncertain');
  assert.equal(requests.length, 1, '正常主页仍应核实画师身份');
});

test('946⑤ 主页身份核验不重复解析上层已保证的 URL/平台/UID', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src/server/account-health/page-identity.js'), 'utf8');
  assert.doesNotMatch(src, /parseHomepageUrl|sameAccount/);
  assert.doesNotMatch(src, /expected\.(?:platform|accountUid|baseUrl)/);
});

test('946⑤ 默认生产配置经账号健康域装配发出真实主页请求并恢复', async (t) => {
  const config = loadConfig({}, { configFile: path.join(ROOT, 'no-such-config.json') });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-946-default-'));
  const { db, repo, accountId } = seedDisabledInProcess(dir, 'P');
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });

  const requested = [];
  const health = createAccountHealthServices({
    db,
    clock: () => 1_700_000_000_000,
    publish: () => {},
    baseUrl: config.platformBaseUrl,
    fetchGet: async (url) => {
      requested.push(url);
      return {
        ok: true,
        status: 200,
        finalUrl: url,
        redirectedOffDomain: false,
        wrongEndpoint: false,
        errorKind: null,
        headers: {
          accountUid: UID,
          pageKind: 'profile',
          isHomepage: true,
          requiresLogin: false,
          cfMitigated: '',
          retryAfter: '',
          contentType: 'text/html',
        },
        body: '<html></html>',
      };
    },
    accountOf: (id) => repo.getAccount(id),
    identityAccounts: () => repo.listAllAccounts(),
    archiveConfirmedOf: () => false,
  });

  assert.deepEqual(await health.reviewArchivedAccounts(), { checked: 1, restored: 1 });
  assert.deepEqual(requested, [`https://www.pixiv.net/users/${UID}`], '探活打到默认生产真实主页');
  assert.equal(health.repo.getRecord(accountId).state, 'active');
});

test('946⑤ 生产组合根注入 platformBaseUrl：真实进程探活打到注入地址并恢复', async (t) => {
  const platform = await stubPlatform(t);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-946-'));
  seedDisabledAccount(dir);
  const base = await startApp(t, dir, { platformBaseUrl: platform.baseUrl });

  const response = await fetch(`${base}/api/account-health/archived-review`, { method: 'POST' });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { checked: 1, restored: 1 });
  assert.deepEqual(platform.requests, [`/profile/p/${UID}`], '探活打到注入的 baseUrl，而非相对路径');
});

test('946⑤ 默认生产配置（无 baseUrl 覆盖）经 main.js 请求真实 Pixiv 主页并恢复', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-946-pixiv-'));
  seedDisabledAccount(dir, 'P');
  const observe = path.join(dir, 'observed.jsonl');
  fs.writeFileSync(observe, '');
  const base = await startApp(t, dir, {
    preload: path.join(ROOT, 'tests', 'unit', 'b12', '_946-pixiv-intercept.mjs'),
    observe,
  });

  const response = await fetch(`${base}/api/account-health/archived-review`, { method: 'POST' });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { checked: 1, restored: 1 });

  const observed = fs.readFileSync(observe, 'utf8').trim().split('\n').filter(Boolean).map((line) => JSON.parse(line));
  assert.deepEqual(observed, [{ host: 'www.pixiv.net', path: `/users/${UID}` }], '默认生产配置发出真实 /users/<uid> 请求');
});
