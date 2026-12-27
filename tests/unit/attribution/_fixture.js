// M4 归属/审核域单元测试夹具：临时真库（migrate）+ 真实 /api 服务（createHandler）。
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
import { listenFree } from '../../integration/_listen.js';
import { buildRepairPlan } from '../../../src/server/library/repair.js';

export function tempDb(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-m4-unit-db-'));
  const db = openDatabase(path.join(dir, 'test.db'));
  migrate(db);
  t.after(() => {
    try {
      db.close();
    } catch { /* already closed */ }
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  return { db, dir };
}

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

export async function startServer(t, routes) {
  const server = http.createServer(createHandler({ routes, staticRoot: null }));
  const port = await listenFree(server);
  t.after(() => {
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
    ...createPanelRoutes({ repo: fixture.identityRepo, health: null, stream, societies: fixture.societies }),
    ...createAttributionRoutes({ review: fixture.review, ai: fixture.ai, societies: fixture.societies }),
  ];
  return { ...fixture, routes };
}
