// B02 E2E 夹具：进程内真实服务（createHandler + 临时真库 migrate 009 + 假 P/D 站点真实 socket）
// + dist/web 静态托管 + 登录替身（打开假站点登录页、模拟用户完成登录）。
// 与 m3-env.js 同一纪律：种子一律经真实路径建立；页面只访问 127.0.0.1 同源（裁定三）。
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createAccountRepository } from '../../../src/server/platform/accounts/repository.js';
import { createAccountLogin } from '../../../src/server/platform/accounts/login.js';
import { createGalleryAccounts } from '../../../src/server/platform/accounts/gallery-accounts.js';
import { createSitePorts } from '../../../src/server/platform/site-ports.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';
import { createPlatformRoutes } from '../../../src/server/platform/routes.js';
import { createConnectionState } from '../../../src/server/platform/connection-state.js';
import { createHandler } from '../../../src/server/http.js';
import { listenFree } from '../../integration/_listen.js';
import { fakePixiv, fakeDanbooru } from '../../integration/platform/_fixture.js';

const STATIC_ROOT = path.resolve(
  process.env.R275_E2E_WEB_ROOT ?? fileURLToPath(new URL('../../../dist/web', import.meta.url)),
);

export async function startPlatformE2eEnv({ openBrowser, request, probe } = {}) {
  const cleanups = [];
  const t = { after: (fn) => cleanups.push(fn) };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b02-e2e-'));
  const [fakeP, fakeD] = await Promise.all([fakePixiv(t), fakeDanbooru(t)]);
  const db = openDatabase(path.join(dir, 'e2e.db'));
  migrate(db);
  for (const [source, origin] of [
    ['P', fakeP.origin],
    ['D', fakeD.origin],
  ]) {
    db.prepare('UPDATE source_adapter SET target_domain = ? WHERE source = ?').run(origin, source);
  }
  const repo = createAccountRepository(db);
  const login = createAccountLogin({
    db,
    repo,
    credentialKey: 'e2e-key',
    publish: () => {},
    now: () => Date.now(),
    openBrowser: openBrowser ?? (async () => {}),
    request,
  });
  createPriorityResolver(db).registerGalleryBoorus();
  const sitePorts = createSitePorts({ db, wake() {}, launch: async () => {}, unbind: repo.deletePortAccount });
  const routes = [
    { method: 'GET', path: '/api/health', handler: () => ({ status: 'ok' }) },
    ...createPlatformRoutes({ db, repo, login, sitePorts, connection: createConnectionState(),
      galleryAccounts: createGalleryAccounts(db, 'e2e-key', probe) }),
  ];
  const server = http.createServer(createHandler({ routes, staticRoot: STATIC_ROOT }));
  const port = await listenFree(server);
  return {
    db,
    fakeP,
    fakeD,
    baseUrl: `http://127.0.0.1:${port}`,
    async close() {
      await login.shutdown();
      await new Promise((r) => {
        server.close(r);
        server.closeAllConnections();
      });
      for (const fn of cleanups.reverse()) await fn();
      db.close();
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
    },
  };
}
