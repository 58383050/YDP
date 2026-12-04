// M2 集成夹具：临时库（真实文件）+ 临时图库目录（真实文件 I/O）。
// 夹具一律经真实 API（scanner.scan / 域用例函数 / HTTP 路由）建立，不直接写库、不加测试专用开关。
// 唯一注入项是调度函数（§2.5 组合根本就注入 clock/schedule），默认真实 setTimeout。
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createIdentityRoutes } from '../../../src/server/identity/routes.js';
import { createLibraryRoutes } from '../../../src/server/library/routes.js';
import { createLibraryWithScanner } from './_library-with-scanner.js';
import { createAttributionRepository } from '../../../src/server/attribution/repository.js';
import { createReviewServices } from '../../../src/server/attribution/review.js';
import { createAttributionRoutes } from '../../../src/server/attribution/routes.js';
import { buildRepairPlan } from '../../../src/server/library/repair.js';
import { createHandler } from '../../../src/server/http.js';
import { listenFree } from '../_listen.js';

export function manualScheduler() {
  const queue = [];
  return {
    schedule: (fn) => queue.push(fn),
    flush: () => {
      let n = 0;
      while (queue.length && n < 32) {
        queue.shift()();
        n += 1;
      }
    },
    get size() {
      return queue.length;
    },
  };
}

export function libraryFixture(t, { schedule, download, fsOps } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-m2-'));
  const libraryRoot = path.join(dir, 'library');
  fs.mkdirSync(libraryRoot);
  const db = openDatabase(path.join(dir, 'test.db'));
  migrate(db);
  const identityRepo = createIdentityRepository(db);
  // M4（497 SR-B02）：repair apply 改为按批准 decision id 执行，夹具接入真实归属/审核服务，
  // 修复用例经真实受理/批准路径取得 decision id（种子一律经真实路径，不直写库）。
  const attributionRepo = createAttributionRepository(db);
  const review = createReviewServices({
    attributionRepo,
    identityRepo,
    publish: () => {},
    buildRepairPlan,
    getLibraryRoot: () => libraryRoot,
  });
  const services = createLibraryWithScanner({
    db,
    identityRepo,
    config: { libraryRoot },
    fsOps,
    schedule: schedule ?? ((fn) => setTimeout(fn, 0)),
    attributionRepo,
    repairApproval: review.repairApproval,
    // 588: redownload endpoint executor injected by the case that needs it.
    download,
  });
  const routes = [
    ...createIdentityRoutes({ repo: identityRepo }),
    ...createLibraryRoutes({ services }),
    ...createAttributionRoutes({ review, ai: null, societies: null }),
  ];
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  return { dir, libraryRoot, db, identityRepo, attributionRepo, review, services, routes };
}

export function startServer(t, routes) {
  const server = http.createServer(createHandler({ routes, staticRoot: null }));
  return listenFree(server).then((port) => {
    t.after(() => server.close());
    return `http://127.0.0.1:${port}`;
  });
}

export async function call(base, pathname, { method = 'GET', body } = {}) {
  const res = await fetch(base + pathname, {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}

export function makeFolder(root, folderName, files) {
  const dir = path.join(root, folderName);
  fs.mkdirSync(dir, { recursive: true });
  for (const [name, content] of Object.entries(files)) {
    fs.writeFileSync(path.join(dir, name), content);
  }
  return dir;
}

export function sha256(abs) {
  return crypto.createHash('sha256').update(fs.readFileSync(abs)).digest('hex');
}

export function listTree(root) {
  const out = [];
  const walk = (dir, rel) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) walk(path.join(dir, e.name), r);
      else out.push({ rel: r, hash: sha256(path.join(dir, e.name)) });
    }
  };
  walk(root, '');
  return out;
}

export const A = Buffer.from([1, 2, 3, 4, 5]);
export const B = Buffer.from([6, 7, 8, 9, 10]);
export const C = Buffer.from([11, 12, 13, 14, 15]);

export function hashSet(root) {
  return listTree(root).map((f) => f.hash).sort();
}
