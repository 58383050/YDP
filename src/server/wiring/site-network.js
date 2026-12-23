import { createAccountLogin } from '../platform/accounts/login.js';
import { createPortPool } from '../platform/port-pool.js';
import { createSitePorts } from '../platform/site-ports.js';
import { createSiteLauncher } from '../platform/site-node.js';
import { createClashListenerSync } from '../platform/clash-listener-sync.js';
import { createClashNodeReader } from '../platform/clash-node.js';
import { createNodeCooldown } from '../platform/node-cooldown.js';
import { createNodeExitStore } from '../platform/node-exit-store.js';
import { createNodeFailover } from '../platform/node-failover.js';
import { createPixivPreference } from '../platform/pixiv-node-probe.js';
import { createPlatformAccess } from './platform-clients.js';
import { platformFactsFile, loginBoundFact, createLapseOf } from './login-facts.js';

export function createSiteNetwork({ db, config, echoUrl, publish, journal, qualify, resume, wake, recorder }) {
  const access = createPlatformAccess(db, config, (port, source) =>
    sitePorts.accountSource(port) === source ? platformLogin.portCredentials(port) : null,
    port => sitePorts.accountSource(port), runSite);
  async function runSite(site, request, category = 'catalog', onlyPort, { tierOf, onQueued, ...observation } = {}) {
    try {
      const options = {
        onlyPort, category, onQueued,
        get tier() { return tierOf ? tierOf() : category === 'original' ? 'download' : 'background'; },
      };
      return await sitePorts.run(site, route => {
        const kind = category === 'catalog' || category === 'detail' ? 'ajax' : 'image';
        return request({ ...route, source: site, get tier() { return options.tier; },
          recorder: recorder?.({ kind, category, source: site, ...observation }) });
      }, options);
    } catch (error) {
      if (error.outcome !== 'no_eligible_port' || category === 'original') throw error;
      return { ok: false, outcome: error.outcome, errorKind: error.outcome, status: 0, headers: {} };
    }
  }
  const samples = new Map();
  const nodeCooldown = createNodeCooldown();
  const nodeExitStore = createNodeExitStore({ db });
  const readNode = createClashNodeReader();
  let pixivFailover;
  const platformPool = createPortPool({
    recorder,
    candidates: () => sitePorts.pixiv(),
    owner: ip => sitePorts.owner(ip),
    onRateLimited: (event) => {
      pixivFailover?.handleRateLimit(event).catch(console.error);
    },
  });
  const preferNodes = createPixivPreference(config.platformBaseUrl, { samples, cooldown: nodeCooldown, nodeExitStore });
  const clashSync = createClashListenerSync({ db });
  const sitePorts = createSitePorts({
    db, pool: platformPool, wake, qualify, credentials: port => platformLogin.portCredentials(port),
    syncListeners: signal => clashSync.sync({ signal }),
    onRateLimited: ({ source, exitKey, retryAfter, retryAfterMs, cooldownUntil }) => {
      if (exitKey) nodeCooldown.markCooling({ scope: source, ip: exitKey, retryAfter, retryAfterMs, cooldownUntil });
    },
    onDispose: () => {
      pixivFailover?.dispose();
      nodeCooldown.dispose();
    },
    unbind(port) {
      access.platformRepo.deletePortAccount(port);
      platformLogin.cancelPortLogin(port);
    },
    launch: createSiteLauncher({
      samples, echoUrl, cooldown: nodeCooldown, readNode, nodeExitStore,
      ensureListener: (port, signal) => clashSync.ensurePort(port, signal),
      origin: source => source === 'P' ? config.platformBaseUrl : access.platformClient(source).origin,
    }),
  });
  pixivFailover = createNodeFailover({
    scope: 'P',
    targetUrl: new URL('/favicon.ico', config.platformBaseUrl).href,
    echoUrl,
    cooldown: nodeCooldown,
    nodeExitStore,
    samples,
    pool: platformPool,
    fixedPorts: () => sitePorts.original().slice(0, 1),
    onNodeRecovered: () => wake?.(),
  });
  preferNodes.attachFailover = (hooks) => pixivFailover.attach(hooks);
  const platformLogin = createAccountLogin({
    db, repo: access.platformRepo, credentialKey: access.credentialKey, publish,
    lapseOf: createLapseOf(platformFactsFile(config.dataDir)),
    onPortChanged: port => sitePorts.changed(port).catch(console.error),
    onBound(detail) {
      journal.append(loginBoundFact(detail.platform, detail.accountUid));
      if (detail.platform !== 'P') return sitePorts.changed(detail.port);
      return qualify(undefined, detail.port).catch(error => journal.append({
        type: 'port_qualification_failed', platform: detail.platform, accountUid: detail.accountUid,
        reason: String(error?.message ?? error),
      })).then(resume);
    },
  });
  return { ...access, platformPool, platformLogin, sitePorts, preferNodes, nodeExitStore, readNode };
}
