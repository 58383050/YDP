import http from 'node:http';
import { discoverPendingArtists } from '../../../src/server/wiring/startup-identity.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createRounds } from '../../../src/server/crawl/rounds.js';
import { createScheduler } from '../../../src/server/crawl/scheduler.js';
import { createRescanQueue } from '../../../src/server/crawl/queue.js';
import { createCrawlStartup } from '../../../src/server/crawl/startup.js';
import { createEngine } from '../../../src/server/crawl/engine.js';
import { createGates } from '../../../src/server/crawl/gates.js';
import { createAuthorization } from '../../../src/server/platform/authorization.js';
import { createPlatformClientFactory } from '../../../src/server/wiring/platform-clients.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createCandidateReads } from '../../../src/server/identity/candidate-reads.js';
import { createTaskServices } from '../../../src/server/crawl/task-routes.js';
import { createStreamHandlers } from '../../../src/web/shell/stream-wiring.js';
import { libraryFixture, makeFolder } from '../library/_fixture.js';
import { listenFree } from '../_listen.js';

export async function fixture(t, respond, {
  noPixiv = false, crossSource = false, artistLinks = false, ...options
} = {}) {
  const { db, services, libraryRoot, routes } = libraryFixture(t);
  const requests = [];
  const source = http.createServer(async (req, res) => {
    requests.push(req.url);
    const [status, body, headers] = await respond(req.url);
    res.writeHead(status, { 'content-type': 'application/json', ...headers });
    res.end(Buffer.isBuffer(body) || typeof body === 'string' ? body : JSON.stringify(body));
  });
  const origin = `http://127.0.0.1:${await listenFree(source)}`;
  t.after(() => source.close());
  db.prepare("UPDATE source_adapter SET target_domain = ? WHERE source IN ('D', 'P', 'Y')").run(origin);
  const history = [];
  const authorization = createAuthorization({
    db,
    records: { async fetchAccountRecords(platform, uid) { history.push([platform, uid]); return []; } },
    backfill: { async runBackfill() { return { total: 0 }; } },
    journal: { append() {} },
  });
  const repo = createIdentityRepository(db, {
    onAccountAdded: authorization.onArtistAccountBound,
    onFetchScopeAdded: (artistId) => startup.enroll(artistId),
  });
  const crawl = createCrawlRepository(db);
  const clock = Date.now;
  const rounds = createRounds({ repository: crawl, clock, listVersions: () => [] });
  const scheduler = createScheduler({ repository: crawl, isSelected: repo.isSelected, clock });
  const wakeups = [];
  const fetched = [];
  const taskRoute = createTaskServices({ db, repository: crawl, clock, artistName: repo.currentName })
    .find(({ path }) => path === '/api/dashboard/tasks');
  const taskReads = [];
  const { 'crawl-changed': publishCrawl } = createStreamHandlers({
    bumpNotificationsRevision() {},
    bumpCrawlRevision() {
      taskReads.push(taskRoute.handler({ query: new URLSearchParams() }).allTasks.map(({ status }) => status));
    },
  });
  const engine = createEngine({
    repository: crawl, rounds, scheduler, gates: createGates({ repository: crawl, clock }),
    accountsOf: repo.listAccounts, clock, authorization: () => ({ accountUid: 'fixture' }),
    async fetchRecords(platform, uid) { fetched.push([platform, uid]); return []; },
    publishCrawl,
  });
  const startup = createCrawlStartup({
    rounds, identityRepo: repo, scheduler,
    queue: createRescanQueue({ repository: crawl, clock }),
    publish: publishCrawl, wake: () => wakeups.push(engine.runTasks()),
  });
  const pool = createPortPool();
  if (!noPixiv) pool.setQualification(7911, {
    listener: true, cookieAccountUid: 'fixture', resourceAccess: true, exitHealth: true,
    isolation: true, nodeIsolation: true, cooldownClear: true,
  });
  const platformClient = createPlatformClientFactory(db);
  const egress = [];
  const poolCalls = [];
  for (const [platform, methods] of Object.entries({
    P: ['fetchIllust', 'fetchUser'],
    D: ['fetchPosts', 'fetchPost', 'fetchArtist', 'fetchArtistLinks'],
    Y: ['fetchPostTags', 'fetchPosts', 'fetchArtist', 'fetchArtistLinks'],
  })) {
    const client = platformClient(platform);
    for (const method of methods) {
      const request = client[method].bind(client);
      t.mock.method(client, method, (input, opts = {}) => {
        if (method === 'fetchArtistLinks' && !artistLinks) {
          return { ok: true, outcome: 'ok', urls: [], wikiUrls: [] };
        }
        if (method === 'fetchPosts' && !crossSource) return { ok: true, works: [] };
        const queryOptions = method === 'fetchPostTags' || method === 'fetchPosts';
        const route = queryOptions ? input.egress : opts.egress;
        egress.push([platform, route?.port]);
        const direct = { egress: { kind: 'direct' } };
        if (method === 'fetchArtistLinks') return request({ ...input, ...direct });
        return queryOptions
          ? request({ ...input, ...direct }) : request(input, { ...opts, ...direct });
      });
    }
  }
  const events = [];
  const run = artistId => discoverPendingArtists({
    artistId,
    identityRepo: repo, libraryRepo: services.repo, clientFor: platformClient,
    pool: { run: (task, fn) => { poolCalls.push(task); return pool.run(task, fn); } },
    pixivAuthorization: () => noPixiv ? null : { accountUid: 'fixture' },
    publish: (event) => events.push(event), searchYandeImages: async () => [],
    ...(options.records && { fetchGet: async () => ({ status: 404 }) }), ...options,
  });
  const seed = async (folders) => {
    for (const [name, files] of Object.entries(folders)) makeFolder(libraryRoot, name, files);
    await services.verifyAtStartup();
    return Object.fromEntries(Object.keys(folders).map((name) => [name, services.repo.findFolderByRelPath(name).artist_id]));
  };
  const candidates = () => createCandidateReads(db).listPending().map(({ id }) => repo.getCandidate(id));
  return { db, repo, crawl, rounds, startup, history, wakeups, fetched, run, seed, candidates, events, requests, routes,
    libraryRoot, origin, services, clientFor: platformClient,
    egress, poolCalls, taskReads, engine };
}

