// B04 M5 成果页真库夹具：真库 + 真路由（createHandler + listenFree），只负责播种真实行。
// 参与记录经 repository.recordParticipation（唯一写者）；新增/检查等统计一律由 crawl_work
// 行 + counters 口径派生，夹具不直写统计数字。
import http from 'node:http';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createHandler } from '../../../src/server/http.js';
import { listenFree } from '../_listen.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';
import { createResultsServices } from '../../../src/server/crawl/results-routes.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';

export const NOW = 1700000000000;

export function createResultsFixture(t) {
  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => {
    try { db.close(); } catch { /* 用例内已关闭 */ }
  });
  const repository = createCrawlRepository(db);
  const identity = createIdentityRepository(db);
  const listVersions = createVersions(db).listByWork;
  const routes = createResultsServices({ db, repository, listVersions, identity });

  return {
    db,
    repository,
    identity,
    addArtist(id, name) {
      db.prepare("INSERT INTO artist (id, status) VALUES (?, 'confirmed')").run(id);
      db.prepare("INSERT INTO artist_name (artist_id, name, kind) VALUES (?, ?, 'current')").run(id, name);
    },
    addAccount(artistId, { platform = 'Y', accountUid, displayName = '' }) {
      identity.addAccount({ artistId, platform, accountUid, displayName });
    },
    addAlias(artistId, name) {
      identity.addName({ artistId, name, kind: 'alias' });
    },
    addRound({ batchId, kind = 'incremental', startedAt = NOW - 1000 }) {
      return repository.createRound({ batchId, kind, startedAt });
    },
    participate({ batchId, artistId, source }) {
      repository.recordParticipation({ batchId, artistId, source, at: NOW - 500 });
    },
    addWork({ roundId, artistId, source, workId }) {
      return repository.recordWork({
        roundId, source, workId, artistId, releaseState: 'released', now: NOW - 900,
      });
    },
    settle(roundId) {
      repository.settleRoundWorks(roundId);
    },
    addStat({ roundId, takenAt = NOW - 100 }) {
      repository.appendRoundStat({ roundId, snapshot: { newPages: 0 }, now: takenAt });
    },
    startServer() {
      const server = http.createServer(createHandler({ routes, staticRoot: null }));
      return listenFree(server).then((port) => {
        t.after(() => server.close());
        return `http://127.0.0.1:${port}`;
      });
    },
  };
}
