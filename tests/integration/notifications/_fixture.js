// 通知域集成夹具：真库真迁移＋各域真实仓储／读面，经生产装配 createNotificationWiring 接线。
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createHandler } from '../../../src/server/http.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createAttributionRepository } from '../../../src/server/attribution/repository.js';
import { createReviewServices } from '../../../src/server/attribution/review.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createDpyRepository } from '../../../src/server/dpy/repository.js';
import { createAccountRepository } from '../../../src/server/platform/accounts/repository.js';
import { createNotificationWiring } from '../../../src/server/wiring/notification-domain.js';
import { listenFree } from '../_listen.js';

export function notificationEnv(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b08-m1-'));
  const dbFile = path.join(dir, 'n.db');
  const handles = [];
  const servers = [];
  t.after(() => {
    for (const server of servers) {
      server.closeAllConnections();
      server.close();
    }
    for (const db of handles) {
      if (db.isOpen) db.close();
    }
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 6, retryDelay: 50 });
  });

  // 每次调用＝一次进程启动：重新打开同一库文件并重新装配。
  // downloadOf(db)＝下载域提供面的装配（缺省＝未装配该提供方）。
  async function boot({ clock = () => 1_700_000_000_000, downloadOf } = {}) {
    const db = openDatabase(dbFile);
    migrate(db);
    handles.push(db);
    const repo = createIdentityRepository(db);
    const review = createReviewServices({
      attributionRepo: createAttributionRepository(db),
      identityRepo: repo,
      publish: () => {},
      buildRepairPlan: () => null,
      getLibraryRoot: () => dir,
    });
    const crawlRepo = createCrawlRepository(db);
    const dpyRepository = createDpyRepository(db, { clock });
    const platformRepo = createAccountRepository(db);
    const events = [];
    const stream = { publish: (type, detail) => events.push({ type, detail }) };
    const routes = createNotificationWiring({
      db, repo, review, crawlRepo, download: downloadOf?.(db), dpyRepository, platformRepo,
      dataDir: dir, stream, clock,
    });
    const server = http.createServer(createHandler({ routes, staticRoot: null }));
    servers.push(server);
    const base = `http://127.0.0.1:${await listenFree(server)}`;
    const get = async (url) => (await fetch(`${base}${url}`)).json();
    const post = async (url, body) => {
      const res = await fetch(`${base}${url}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      return { status: res.status, body: await res.json() };
    };
    return { db, repo, review, crawlRepo, dpyRepository, platformRepo, events, get, post };
  }

  return { dir, boot };
}
