// seq 831 测试夹具：真实 POST /api/identify（本机 HTTP）＋真实 httpGet（MockAgent 拦截外网）。
// 只服务测试，不进入产品路径。
import http from 'node:http';
import { MockAgent, getGlobalDispatcher, setGlobalDispatcher } from 'undici';
import { listenFree } from '../_listen.js';
import { createIdentifyRoutes } from '../../../src/server/identity/identify.js';
import { createPlatformClientFactory } from '../../../src/server/wiring/platform-clients.js';
import { createHandler } from '../../../src/server/http.js';
import { httpGet } from '../../../src/server/platform/http-get.js';

export function mockEgress(t) {
  const agent = new MockAgent();
  agent.disableNetConnect();
  const previous = getGlobalDispatcher();
  // 环境代理会给请求指定独立 dispatcher，导致请求越过 MockAgent 到达真实站点。
  const previousBypass = process.env.no_proxy;
  process.env.no_proxy = '*';
  setGlobalDispatcher(agent);
  t.after(async () => {
    setGlobalDispatcher(previous);
    if (previousBypass === undefined) delete process.env.no_proxy;
    else process.env.no_proxy = previousBypass;
    await agent.close();
  });
  return agent;
}

export function postJson(port, body) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify(body);
    const req = http.request(
      {
        host: '127.0.0.1',
        port,
        path: '/api/identify',
        method: 'POST',
        headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(payload) },
      },
      (res) => {
        let text = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          text += chunk;
        });
        res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(text) }));
      },
    );
    req.on('error', reject);
    req.end(payload);
  });
}

// db 用于平台客户端工厂：P 的站点事实取自 source_adapter.target_domain（迁移默认 pixiv）。
export async function startIdentifyApp(t, { repo, db }, baseUrl) {
  const clientFor = createPlatformClientFactory(db, undefined, undefined, { request: httpGet });
  const server = http.createServer(
    createHandler({
      routes: createIdentifyRoutes({ repo, baseUrl, clientFor }),
      staticRoot: null,
    }),
  );
  const port = await listenFree(server);
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  return port;
}
