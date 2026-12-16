import { createAccountLogin } from '../platform/accounts/login.js';
import { createPortPool } from '../platform/port-pool.js';
import { createSitePorts } from '../platform/site-ports.js';
import { createSiteLauncher } from '../platform/site-node.js';
import { createPixivPreference } from '../platform/pixiv-node-probe.js';
import { createPlatformAccess } from './platform-clients.js';
import { platformFactsFile, loginBoundFact, createLapseOf } from './login-facts.js';

export function createSiteNetwork({ db, config, echoUrl, publish, journal, qualify, resume, wake }) {
  const access = createPlatformAccess(db, config, (port, source) =>
    sitePorts.accountSource(port) === source ? platformLogin.portCredentials(port) : null,
    port => sitePorts.accountSource(port), (site, request) => sitePorts.run(site, request));
  const platformPool = createPortPool({ candidates: () => sitePorts.pixiv(), owner: ip => sitePorts.owner(ip) });
  const samples = new Map();
  const preferNodes = createPixivPreference(config.platformBaseUrl, { samples });
  const sitePorts = createSitePorts({
    db, pool: platformPool, wake, qualify, credentials: port => platformLogin.portCredentials(port),
    unbind(port) {
      access.platformRepo.deletePortAccount(port);
      platformLogin.cancelPortLogin(port);
    },
    launch: createSiteLauncher({ samples, echoUrl, origin: source => source === 'P' ? config.platformBaseUrl : access.platformClient(source).origin }),
  });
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
  return { ...access, platformPool, platformLogin, sitePorts, preferNodes };
}
