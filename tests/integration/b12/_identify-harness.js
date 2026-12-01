// seq 831 测试夹具：真实 POST /api/identify（本机 HTTP）＋真实 httpGet（MockAgent 拦截外网）。
// 只服务测试，不进入产品路径。
import http from 'node:http';
import { MockAgent, getGlobalDispatcher, setGlobalDispatcher } from 'undici';
import { listenFree } from '../_listen.js';
import { createIdentifyRoutes } from '../../../src/server/identity/identify.js';
import { createHandler } from '../../../src/server/http.js';

export function mockEgress(t) {
  const agent = new MockAgent();
  agent.disableNetConnect();
  const previous = getGlobalDispatcher();
  setGlobalDispatcher(agent);
  t.after(async () => {
    setGlobalDispatcher(previous);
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

export async function startIdentifyApp(t, repo, baseUrl) {
  const server = http.createServer(
    createHandler({
      routes: createIdentifyRoutes({ repo, baseUrl }),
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
