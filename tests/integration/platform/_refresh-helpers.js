// refresh 集成用例共用夹具（自 refresh.test.js 拆出）：同一事实一处表示，主文件与
// refresh-verify.test.js（D4/D5）共用，不各抄一份。端口池替身 run 契约与真池一致：
// 429 冷却登记、不重发他口。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fakePixiv } from './_fixture.js';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createAccountRepository } from '../../../src/server/platform/accounts/repository.js';
import { createAccountLogin } from '../../../src/server/platform/accounts/login.js';
import { createCacheGovernor } from '../../../src/server/platform/cache-governor.js';
import { createStartupRefresh } from '../../../src/server/platform/refresh.js';
import { createFactJournal } from '../../../src/server/platform/fact-journal.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createBackfill } from '../../../src/server/platform/works/backfill.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';
import { createPixivClient } from '../../../src/server/platform/adapters/pixiv.js';

// 端口池替身：run 契约与真池一致（即时容量检查略——替身恒可授予；429→冷却登记并返回，
// 不重发他口；failMode 模拟出口侧线路故障换口耗尽/无可用口的返回形态）。
export function stubPool({ failMode = null, cookie = 'PHPSESSID=777_sid-ok-1' } = {}) {
  const calls = [];
  const cooled = [];
  const cookiesNow = typeof cookie === 'function' ? cookie : () => cookie;
  return {
    calls,
    cooled,
    async run(task, fn) {
      calls.push({ ...task, at: Date.now() });
      if (failMode) return { ok: false, outcome: failMode, result: null, port: 0, tried: [0] };
      const result = await fn(null, 0, cookiesNow());
      if (result?.outcome === 'http_429') {
        const retryAfter = Number(result.retryAfter);
        if (Number.isFinite(retryAfter) && retryAfter > 0) cooled.push({ port: 0, ms: retryAfter * 1000 });
        return {
          ok: false, outcome: 'http_429', result, port: 0, tried: [0],
          ...(Number.isFinite(retryAfter) && retryAfter > 0 ? { retryAfterMs: retryAfter * 1000 } : {}),
        };
      }
      return { ok: result?.outcome === 'ok', outcome: result?.outcome ?? 'ok', result, port: 0, tried: [0] };
    },
    markRateLimited(port, ms) {
      cooled.push({ port, ms });
    },
    switchPort() {
      return { allowed: true, next: null };
    },
  };
}

export async function loginAndWait(login) {
  return login.importCookie('P', 'PHPSESSID=777_sid-ok-1');
}

export async function setup(t, {
  illustIds = [], illustPages = {}, onBound, managedUids = ['777'], wait, poolCookie,
} = {}) {
  const fakeP = await fakePixiv(t);
  fakeP.state.illustIds = illustIds;
  fakeP.state.illustPages = illustPages;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b02-refresh-'));
  const db = openDatabase(path.join(dir, 't.db'));
  migrate(db);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  db.prepare('UPDATE source_adapter SET target_domain = ? WHERE source = ?').run(fakeP.origin, 'P');
  const repo = createAccountRepository(db);
  const facts = [];
  const login = createAccountLogin({
    db,
    repo,
    credentialKey: 'test-key',
    publish: (detail) => facts.push({ at: Date.now(), detail }),
    now: () => Date.now(),
    dataDir: dir,
    pollMs: 10,
    onBound,
  });
  const governor = createCacheGovernor({ db, dataDir: dir });
  const pool = stubPool(poolCookie === undefined ? {} : { cookie: poolCookie });
  const backfill = createBackfill(db);
  const clients = (source) => (source === 'P' ? createPixivClient({ origin: fakeP.origin }) : null);
  const records = createRecordFetcher({ login, clients, pool });
  // D4：管理记录（account 表画师账号）种子——目标枚举即事实；授权身份分辨与 main.js 同型。
  const identity = createIdentityRepository(db);
  for (const uid of managedUids) {
    const artistId = identity.createArtist({ status: 'confirmed' });
    identity.addAccount({ artistId, platform: 'P', accountUid: uid, displayName: `画师${uid}` });
  }
  const authorization = () => {
    const row = db
      .prepare("SELECT account_uid FROM platform_account WHERE platform = 'P' AND status = 'active' ORDER BY id LIMIT 1")
      .get();
    return row ? { accountUid: row.account_uid, cookies: login.cookiesFor('P', row.account_uid) } : null;
  };
  const journal = createFactJournal({ file: path.join(dir, 'platform-facts.jsonl') });
  const refresh = createStartupRefresh({
    db,
    login,
    authorization,
    clients,
    pool,
    governor,
    backfill,
    records,
    publish: (detail) => facts.push({ at: Date.now(), detail }),
    journal,
    ...(wait ? { wait } : {}),
  });
  return {
    fakeP, db, repo, identity, login, facts, governor, pool, backfill, records, clients,
    refresh, journal, authorization, dir,
  };
}

export const profileAllRequests = (fakeP) => fakeP.requests.filter((r) => r.path.endsWith('/profile/all'));
