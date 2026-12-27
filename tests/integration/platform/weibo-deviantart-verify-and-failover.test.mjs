// 通用行为/契约测试：WEIBO / DEVIANTART 账号登录态真实探活 + 代理节点传输故障自动切换。
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createSitePorts } from '../../../src/server/platform/site-ports.js';
import { createNodeCooldown } from '../../../src/server/platform/node-cooldown.js';
import { createNodeFailover } from '../../../src/server/platform/node-failover.js';
import { createNodeExitStore } from '../../../src/server/platform/node-exit-store.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createSiteNetwork } from '../../../src/server/wiring/site-network.js';
import { createPortObserver } from '../../../src/server/crawl/port-observer.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { nodeAlias } from '../../../src/server/platform/clash-node.js';
import { fixture } from './_gallery-accounts.mjs';

function runWorkerVerify(pythonBody) {
  const result = spawnSync(process.env.R275_PYTHON || 'python', ['-B', '-c', pythonBody], {
    encoding: 'utf8',
    windowsHide: true,
  });
  assert.equal(result.status, 0, result.stderr || result.stdout);
}

test('WEIBO 登录态探活：识别真实 AJAX 登录响应，区分有效、失效与临时/代理故障', () => {
  runWorkerVerify(`
import runpy, requests, json
from unittest.mock import patch

worker = runpy.run_path('src/server/platform/gallery-worker.py')
cookie = dict(domain='weibo.com', cookies=dict(SUB='sub-token', SUBP='subp-token'))

def probe(body, status=200, headers=None, url='https://weibo.com/ajax/config/get_config'):
    response = requests.Response()
    response.status_code = status
    response.url = url
    if headers:
        response.headers.update(headers)
    response._content = (body if isinstance(body, str) else json.dumps(body)).encode('utf-8')
    seen_urls = []
    def fake_send(self, request, **kwargs):
        seen_urls.append(request.url)
        return response
    with patch.dict(worker['verify'].__globals__, coordinate=lambda **m: None), \\
         patch('time.sleep'), \\
         patch.object(requests.adapters.HTTPAdapter, 'send', fake_send):
        state = worker['verify'](dict(platform='WEIBO', auth=cookie, verify=True))
    return state, seen_urls

# 1) 真实有效登录态（SPA 无 <a href="/logout">，而是 JSON ok=1, data.login=true）
state, urls = probe({'ok': 1, 'data': {'login': True, 'uid': '123456'}})
assert state == 'valid', f'expected valid, got {state}'
assert any('/ajax/config/get_config' in u for u in urls), f'expected ajax config probe, got {urls}'

# 2) 登录态失效：Weibo 返回 ok=-100 或 302 跳转登录/访客页 -> 必须判 lapsed（而非卡死 unknown）
state, _ = probe({'ok': -100, 'url': 'https://weibo.com/login.php'})
assert state == 'lapsed', f'expected lapsed for ok=-100, got {state}'

state, _ = probe({'ok': 1, 'data': {'login': False}})
assert state == 'lapsed', f'expected lapsed for login=false, got {state}'

state, _ = probe('', status=302, headers={'Location': 'https://passport.weibo.com/visitor/visitor?a=enter'})
assert state == 'lapsed', f'expected lapsed for passport redirect, got {state}'

# 3) 429 / 403 / 502 等临时或代理故障 -> 保持 unknown，绝不误判账号失效
for code in (403, 429, 502, 503):
    state, _ = probe('blocked', status=code)
    assert state == 'unknown', f'expected unknown for HTTP {code}, got {state}'
`);
});

test('DEVIANTART 登录态探活：识别已登录会话页，区分有效、登录重定向失效与 CloudFront 403', () => {
  runWorkerVerify(`
import runpy, requests
from unittest.mock import patch

worker = runpy.run_path('src/server/platform/gallery-worker.py')
cookie = dict(domain='deviantart.com', cookies=dict(auth='a', auth_secure='b', userinfo='c'))

def probe(body, status=200, headers=None, url='https://www.deviantart.com/settings'):
    response = requests.Response()
    response.status_code = status
    response.url = url
    if headers:
        response.headers.update(headers)
    response._content = body.encode('utf-8')
    seen_urls = []
    def fake_send(self, request, **kwargs):
        seen_urls.append(request.url)
        return response
    with patch.dict(worker['verify'].__globals__, coordinate=lambda **m: None), \\
         patch('time.sleep'), \\
         patch.object(requests.adapters.HTTPAdapter, 'send', fake_send):
        state = worker['verify'](dict(platform='DEVIANTART', auth=cookie, verify=True))
    return state, seen_urls

# 1) 真实已登录 Eclipse SPA 页（无静态 <a href="/logout">，但含已登录态标记）
state, urls = probe('<html><script>window.__CSRF_TOKEN__ = "tok";window.__INITIAL_STATE__ = {"isLoggedIn":true};</script></html>')
assert state == 'valid', f'expected valid for logged-in DA SPA, got {state}'
assert any('/settings' in u for u in urls), f'expected /settings probe, got {urls}'

# 2) 未登录/过期 Cookie：302 跳转 /users/login 或 401 -> 必须判 lapsed
state, _ = probe('', status=302, headers={'Location': 'https://www.deviantart.com/users/login?ref=/settings'})
assert state == 'lapsed', f'expected lapsed for login redirect, got {state}'

state, _ = probe('Unauthorized', status=401)
assert state == 'lapsed', f'expected lapsed for 401, got {state}'

# 3) CloudFront 403 风控拦截 / 429 / 502 -> 保持 unknown 且不得阻塞休眠
state, _ = probe('<html><body>Request blocked.</body></html>', status=403)
assert state == 'unknown', f'expected unknown for CloudFront 403, got {state}'

state, _ = probe('bad gateway', status=502)
assert state == 'unknown', f'expected unknown for HTTP 502, got {state}'
`);
});

test('gallery-accounts 契约：WEIBO/DEVIANTART 探活通过后进入真实抓取，lapsed 报 auth_invalid 不误报 connection', async (t) => {
  let weiboState = 'valid';
  let daState = 'lapsed';
  const { pool } = await fixture(t, async ({ platform }) => (platform === 'WEIBO' ? weiboState : daState));

  pool.save({ platform: 'WEIBO', accountUid: 'wb-user', credential: 'SUB=ok; SUBP=ok' });
  pool.save({ platform: 'DEVIANTART', accountUid: 'da-user', credential: 'auth=bad; auth_secure=bad' });

  let collected = false;
  const result = await pool.run('WEIBO', null, async (auth) => {
    collected = true;
    return { ok: true, sub: auth.cookies.SUB };
  });
  assert.equal(collected, true);
  assert.deepEqual(result, { ok: true, sub: 'ok' });

  await assert.rejects(
    pool.run('DEVIANTART', 'http://127.0.0.1:7897', async () => assert.fail('lapsed account must not collect')),
    { outcome: 'auth_invalid' },
  );
});

test('代理端口持续传输故障（listener 存活但节点 502/超时/断连）自动触发节点切换并更新路由出口', async (t) => {
  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => db.close());

  let nowMs = 1_798_000_000_000;
  const clock = () => nowMs;
  const cooldown = createNodeCooldown({ now: clock });
  const nodeExitStore = createNodeExitStore({ db });
  const samples = new Map();
  const echoUrl = 'https://echo.invalid/ip';
  const targetUrl = 'https://weibo.com/favicon.ico';

  const groups = new Map([
    [8800, { type: 'Selector', now: 'Dead Node', all: ['Dead Node', 'Healthy Node'] }],
  ]);
  const nodeIps = new Map([
    ['Dead Node', null],
    ['Healthy Node', '8.8.4.4'],
  ]);
  const selectWrites = [];
  const controller = {
    groups: async () => structuredClone(groups),
    select: async (port, name) => {
      selectWrites.push([port, name]);
      groups.get(port).now = name;
    },
  };
  samples.set(targetUrl, {
    names: new Set(['Dead Node', 'Healthy Node']),
    until: nowMs + 30 * 60_000,
    result: Promise.resolve([
      { name: 'Dead Node', ip: '8.8.8.10', delay: 20 },
      { name: 'Healthy Node', ip: '8.8.4.4', delay: 30 },
    ]),
  });

  const retired = [];
  const switched = [];
  const probe = async (url, { egress }) => {
    const current = groups.get(egress.port)?.now;
    const ip = nodeIps.get(current);
    if (!ip) return { ok: false, errorKind: 'timeout', status: 0, headers: {}, body: '' };
    return { ok: true, status: 200, headers: {}, body: url === echoUrl ? ip : 'ok' };
  };
  const readNode = async (port) => {
    const name = groups.get(port)?.now;
    return name ? nodeAlias(name) : null;
  };

  nodeExitStore.save(nodeAlias('Dead Node'), '8.8.8.10');

  let failover;
  const failoverPromises = [];
  let wakes = 0;
  const sitePorts = createSitePorts({
    db,
    pool: createPortPool(),
    wake: () => { wakes += 1; },
    launch: async ({ port, ready }) => {
      ready('8.8.8.10', nodeAlias('Dead Node'));
      return new Promise(() => {});
    },
    recoverListener: async () => false, // TCP 8800 仍在监听，只是后端节点坏了
    onTransportFault: (event) => {
      failoverPromises.push(failover.handleTransportFault(event));
    },
  });

  failover = createNodeFailover({
    scope: 'WEIBO',
    targetUrl,
    echoUrl,
    cooldown,
    nodeExitStore,
    samples,
    runtimeOf: async () => ({ controller }),
    runKernel: async () => [{ name: 'Healthy Node', ip: '8.8.4.4', delay: 30 }],
    probe,
    readNode,
    pool: { exitOwner: (ip, exceptPort) => sitePorts.owner(ip, 'WEIBO', exceptPort) },
    fixedPorts: () => [],
    retireAgent: (port) => retired.push(port),
    now: clock,
    onSwitched: (info) => {
      switched.push(info);
      sitePorts.updateExit(info.port, info.toIp, info.nodeRef);
    },
  });
  t.after(() => {
    failover.dispose();
    cooldown.dispose();
  });

  sitePorts.add({ source: 'WEIBO', port: 8800 });
  assert.equal(sitePorts.exit(8800)?.ip, '8.8.8.10');

  // 负例：直连 0 端口故障不得触发代理节点切换
  await sitePorts.run('WEIBO', async () => ({ ok: false, outcome: 'timeout' }), { onlyPort: 0 });
  await sitePorts.run('WEIBO', async () => ({ ok: false, outcome: 'connection' }), { onlyPort: 0 });
  assert.equal(failoverPromises.length, 0, 'direct port 0 must never trigger proxy failover');

  // 负例：源站业务 401/403/404 不得触发代理节点切换
  for (const status of [401, 403, 404]) {
    await sitePorts.run('WEIBO', async () => ({ ok: false, outcome: `http_${status}`, status }), { onlyPort: 8800 });
  }
  assert.equal(failoverPromises.length, 0, 'origin 4xx must never trigger proxy failover');

  // 负例：单次偶发超时后恢复成功 -> 重置计数，不震荡切节点
  await sitePorts.run('WEIBO', async () => ({ ok: false, outcome: 'timeout' }), { onlyPort: 8800 });
  await sitePorts.run('WEIBO', async () => ({ ok: true, status: 200 }), { onlyPort: 8800 });
  assert.equal(failoverPromises.length, 0, 'single transient fault followed by ok must not switch');

  // 正例：8800 连续两次传输故障（TLS 超时 / 连接中断）且 listener 活着 -> 自动切到 Healthy Node
  await sitePorts.run('WEIBO', async () => ({ ok: false, outcome: 'timeout' }), { onlyPort: 8800 });
  await sitePorts.run('WEIBO', async () => ({ ok: false, outcome: 'connection' }), { onlyPort: 8800 });
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(failoverPromises.length, 1, 'persistent transport fault must invoke failover');

  const outcome = await failoverPromises[0];
  assert.equal(outcome.switched, true);
  assert.equal(outcome.fromNode, 'Dead Node');
  assert.equal(outcome.toNode, 'Healthy Node');
  assert.equal(outcome.toIp, '8.8.4.4');
  assert.equal(groups.get(8800).now, 'Healthy Node');
  assert.equal(sitePorts.exit(8800)?.ip, '8.8.4.4', 'sitePorts exit must update to new healthy IP');
  assert.equal(sitePorts.node(8800), nodeAlias('Healthy Node'), 'sitePorts nodeRef must update');
  assert.equal(nodeExitStore.get(nodeAlias('Dead Node')), null, 'dead node stale exit cache must be invalidated');
  assert.ok(retired.includes(8800), 'old broken proxy agent must be retired');
  assert.equal(cooldown.isCooling({ scope: 'WEIBO', name: 'Dead Node', ip: '8.8.8.10' }), true);
  assert.ok(wakes > 0);
});

test('site-network 真实装配：非 Pixiv 站点通过 attachFailover 获得探测/退避/更新出口能力', async (t) => {
  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => db.close());

  const network = createSiteNetwork({
    db,
    config: { dataDir: '', platformBaseUrl: 'https://www.pixiv.net' },
    echoUrl: 'https://echo.invalid/ip',
    publish: () => {},
    journal: { append: () => {} },
    qualify: async () => {},
    resume: () => {},
    wake: () => {},
  });
  const observer = createPortObserver({
    repository: createCrawlRepository(db),
    pool: network.platformPool,
    sitePorts: network.sitePorts,
    echoUrl: 'https://echo.invalid/ip',
    readNode: async () => null,
    preferNodes: network.preferNodes,
    probe: async () => ({ ok: true, status: 200, headers: {}, body: '198.51.100.1' }),
  });

  // 确认 sitePorts 暴露 updateExit 且非 Pixiv 装配路径完整无异常
  assert.equal(typeof network.sitePorts.updateExit, 'function');
  assert.ok(observer.portsView().sources.includes('WEIBO'));
  assert.ok(observer.portsView().sources.includes('DEVIANTART'));
});
