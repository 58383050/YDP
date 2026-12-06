import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';

const origin = process.env.CLOSING24_FIXTURE_ORIGIN;
if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(origin ?? '')) throw new Error('Missing loopback fixture');
const root = pathToFileURL(process.cwd() + '/').href;
const fixtureUid = '990000000';
const fixtureCookie = 'isolation=loopback';
const changes = new Map([
  ['platform/http-get.js', ['httpGet', `
    export async function httpGet(url, options) {
      const target = new URL(url);
      if (target.origin !== ${JSON.stringify(origin)}) {
        console.error('COHORT_BLOCKED_OUTBOUND', target.origin);
        return {ok:false,status:0,errorKind:'connection',headers:{},body:''};
      }
      return fixture_httpGet(url, {...options, egress:{kind:'direct'},
        ...(target.pathname.startsWith('/image/stall-') ? {timeoutMs:350} : {})});
    }
  `]],
  ['platform/authorization.js', ['createAuthorization', `
    export function createAuthorization(deps) {
      const login = {...deps.login, cookiesFor(platform, uid) {
        return platform === 'P' && uid === '${fixtureUid}' ? '${fixtureCookie}' : null;
      }};
      return fixture_createAuthorization({...deps, login});
    }
  `]],
  ['platform/port-pool.js', ['createPortPool', `
    export function createPortPool(options) {
      const pool = fixture_createPortPool(options);
      pool.setExitMapping(7911, 'loopback');
      pool.setQualification(7911, {listener:true,cookieAccountUid:'${fixtureUid}',cookies:'${fixtureCookie}',
        resourceAccess:true,exitHealth:true,isolation:true,nodeIsolation:true,cooldownClear:true});
      return {...pool, async run(task, fn) {
        const intent = {...task, batchCount:0};
        const deadline = Date.now() + 10000;
        for (;;) {
          const result = await pool.run(intent, fn);
          if (result.outcome !== 'no_eligible_port' || Date.now() >= deadline) return result;
          await new Promise(resolve => setTimeout(resolve, 5));
        }
      }};
    }
  `]],
  ['wiring/startup-identity.js', ['discoverPendingArtists', `
    export async function discoverPendingArtists(deps) {
      await fixture_discoverPendingArtists({...deps, wait:async (ms) => {
        if (ms > 1800) throw new Error('Unexpected isolated discovery retry: '+ms);
      }});
      console.log('COHORT_DISCOVERY_DONE');
    }
  `]],
  ['wiring/cover-domain.js', ['createCoverWiring', `
    export function createCoverWiring(options) {
      return fixture_createCoverWiring({...options, publishCover(event) {
        console.log('COHORT_COVER_READY '+event.workId);
        options.publishCover(event);
      }});
    }
  `]],
]);

if (process.env.CLOSING24_BROWSER_SNAPSHOT === '1') {
  changes.set('wiring/migration-domain.js', ['createMigrationWiring', `
    export function createMigrationWiring(options) {
      const wiring = fixture_createMigrationWiring(options);
      // Keep a completed run's snapshot stable while reacquiring browser evidence.
      return {...wiring, startupReady: new Promise(() => {})};
    }
  `]);
}

registerHooks({
  load(url, context, next) {
    const result = next(url, context);
    if (!url.startsWith(root + 'src/server/')) return result;
    const change = changes.get(url.slice((root + 'src/server/').length));
    if (!change) return result;
    const [name, wrapper] = change;
    const source = Buffer.from(result.source).toString();
    const signature = new RegExp('export (async )?function ' + name + '\\(');
    if (!signature.test(source)) throw new Error('Missing isolation seam ' + name);
    return { ...result, source: source.replace(signature, '$1function fixture_' + name + '(') + wrapper };
  },
});

const { activateSession } = await import(new URL('src/server/platform/sessions.js', root));
activateSession({ platform: 'P', accountUid: fixtureUid, username: 'loopback', cookies: fixtureCookie, activatedAt: Date.now() });
