// M4 归属/审核域集成夹具：临时库（真实文件，migrate 含 007/008）+ 真实 /api 服务（createHandler）。
// 与既有域夹具同一纪律：种子一律经真实路径建立（identity 建档/绑定、#2/#4/#10/#11 受理与结论），
// 无一处直写 SQL。libraryRoot 指向临时目录（497 只在自建临时图库验）。
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createIdentityRoutes } from '../../../src/server/identity/routes.js';
import { createSocietyServices } from '../../../src/server/identity/societies.js';
import { createAttributionRepository } from '../../../src/server/attribution/repository.js';
import { createReviewServices } from '../../../src/server/attribution/review.js';
import { createAiGate } from '../../../src/server/attribution/ai-proposals.js';
import { createAttributionRoutes } from '../../../src/server/attribution/routes.js';
import { createPanelRoutes } from '../../../src/server/artist-panel/routes.js';
import { createEventStream } from '../../../src/server/artist-panel/stream.js';
import { createHandler } from '../../../src/server/http.js';
import { listenFree } from '../_listen.js';
import { buildRepairPlan } from '../../../src/server/library/repair.js';

export function tempDb(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-m4-db-'));
  const db = openDatabase(path.join(dir, 'test.db'));
  migrate(db);
  t.after(() => {
    // 持久读回协议（552）会先显式 close 再重开新句柄；此处兜底清理，已关不重报。
    try {
      db.close();
    } catch { /* already closed */ }
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  return { db, dir };
}

// 事件记录器：publish 注入（不与 SSE 耦合），用例可断言 review-changed 已发。
// getLibraryRoot 可覆盖（497 修复用例与 library 域共享同一临时图库根）。
export function attributionFixture(t, { getLibraryRoot } = {}) {
  const { db, dir } = tempDb(t);
  const identityRepo = createIdentityRepository(db);
  const attributionRepo = createAttributionRepository(db);
  const events = [];
  const publish = (detail) => events.push(detail);
  const review = createReviewServices({
    attributionRepo,
    identityRepo,
    publish,
    buildRepairPlan,
    getLibraryRoot: getLibraryRoot ?? (() => dir),
  });
  const ai = createAiGate({ attributionRepo, applyDecision: review.applyDecision, publish });
  const societies = createSocietyServices(identityRepo);
  return { db, dir, identityRepo, attributionRepo, review, ai, societies, events };
}

// 真实 HTTP 面（§4 端点 #1—#11 + 身份域既有端点）。
export async function startServer(t, routes) {
  const server = http.createServer(createHandler({ routes, staticRoot: null }));
  const port = await listenFree(server);
  t.after(() => {
    // keep-alive 连接会让 close() 等待；先断全部既有连接再关，保证进程自然退出。
    server.closeAllConnections();
    server.close();
  });
  return `http://127.0.0.1:${port}`;
}

export async function call(base, pathname, { method = 'GET', body } = {}) {
  const res = await fetch(base + pathname, {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}

export function attributionServerFixture(t, opts) {
  const fixture = attributionFixture(t, opts);
  const stream = createEventStream();
  const routes = [
    ...createIdentityRoutes({ repo: fixture.identityRepo }),
    // 474 混排读面经真实 panel 路由取证（societies 服务注入，与 main.js 同型）
    ...createPanelRoutes({ repo: fixture.identityRepo, health: null, stream, societies: fixture.societies }),
    ...createAttributionRoutes({ review: fixture.review, ai: fixture.ai, societies: fixture.societies }),
  ];
  return { ...fixture, routes };
}
