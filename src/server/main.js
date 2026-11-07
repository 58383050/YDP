import http from 'node:http';
import { loadConfig } from './config.js';
import { openDatabase, migrate } from './db.js';
import { createHandler } from './http.js';
import { createIdentityRepository } from './identity/repository.js';
import { createIdentityRoutes } from './identity/routes.js';
import { createLibraryServices, createLibraryRoutes } from './library/routes.js';
import { createEventStream, PANEL_CHANGED } from './artist-panel/stream.js';
import { createPanelRoutes } from './artist-panel/routes.js';
import { createAccountHealthServices, createAccountHealthRoutes } from './account-health/routes.js';

const config = loadConfig();
const db = openDatabase(config.dbFile);
migrate(db);

const repo = createIdentityRepository(db);
const library = createLibraryServices({ db, identityRepo: repo, config });

// M3 账号健康：组合根只做接线，域内不反向 import artist-panel / identity（§3.1 单向依赖）。
// clock = 系统时间（K02=B：不做额外校时）；publish 绑定 §5.2 的 panel-changed 事件名。
// GET /api/artist-panel 与 §5.1 的 SSE 端点 GET /api/artist-panel/stream 随 M3 落地：
// 首个消费面为本批前端来源按钮（真实本地记录输入，SR-M3-B06）及其变更消费（SR-M3-B13：
// panel-changed → 前端重取读取面）；完整画师侧栏面板壳仍归 M5。
const stream = createEventStream();
const clock = () => Date.now();
const publish = (detail) => stream.publish(PANEL_CHANGED, detail);
const health = createAccountHealthServices({ db, clock, publish });

const routes = [
  {
    method: 'GET',
    path: '/api/health',
    handler: () => ({ status: 'ok' }),
  },
  ...createIdentityRoutes({ repo }),
  ...createLibraryRoutes({ services: library }),
  // §5.1：画师侧栏只读取面（含账号健康状态归并）与 SSE 变更流。
  // 144（B12 已登记移交）：读取面不再拼装主页 URL，组合根不再向其传平台 origin。
  ...createPanelRoutes({ repo, health: health.repo, stream }),
  ...createAccountHealthRoutes({ services: health }),
];

const server = http.createServer(createHandler({ routes, staticRoot: config.staticRoot }));
server.listen(config.port, config.host, () => {
  console.log(`R275 访问地址: http://${config.host}:${config.port}/`);
  // 585：后端启动时统一核查一次本地正式原图存在性（586：后台执行，不阻塞监听）。
  library.presence.verifyPresence().catch((err) => console.error('presence check failed', err));
});
