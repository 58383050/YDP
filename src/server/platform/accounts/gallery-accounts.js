import { withTransaction } from '../../db.js';
import { badRequest, notFound, conflict } from '../../errors.js';
import { createAccountRepository } from './repository.js';
import { encryptCredential, decryptCredential } from './credential-cipher.js';
import { galleryFormats, galleryCredential } from './gallery-credential.js';
import { extractGallery } from '../gallery-process.js';
import { rankOf } from '../port-arbitration.js';
import { proxyUrlOf } from '../proxy-egress.js';
import { defaultsToDirect } from '../../../shared/site-egress.js';

async function checkSession(query, route) {
  let detail = { loginState: 'unknown' };
  for await (const result of extractGallery({ ...query, verify: true }, route)) detail = result;
  return detail;
}

function probeFailure({ httpStatus: status, reason, retryAfter } = {}) {
  let outcome = 'read_failed';
  if (status === 429 || reason === 'http_429') outcome = 'http_429';
  else if (status === 202 || status === 403 || reason === 'cloudfront_blocked') outcome = 'http_403';
  else if (status >= 500) outcome = [502, 503, 504].includes(status) ? 'connection' : 'http_' + status;
  else if (/timeout/i.test(reason)) outcome = 'timeout';
  else if (!status && ['connection', 'ConnectionError', 'ProxyError', 'SSLError', 'HttpError'].includes(reason)) outcome = 'connection';
  else if (reason === 'gallery_unavailable' || reason === 'gallery_busy') outcome = 'gallery_unavailable';
  return Object.assign(Error(outcome), { outcome, status, retryAfter });
}

function probeRoute(job) {
  return {
    port: job.port, recorder: job.recorder, signal: job.controller.signal,
    get tier() {
      let best;
      for (const { route } of job.callers) {
        if (rankOf(route?.tier) < rankOf(best)) best = route.tier;
      }
      return best;
    },
    onProgress() {
      for (const { route } of job.callers) route?.onProgress?.();
    },
  };
}

function twitterUserId(auth) {
  const raw = auth?.cookies?.twid;
  if (typeof raw !== 'string') return null;
  let value = raw;
  try { value = decodeURIComponent(raw); } catch { return null; }
  return value.match(/^u=(\d+)$/)?.[1] ?? null;
}

export function createGalleryAccounts(db, key, probe = checkSession) {
  const repo = createAccountRepository(db);
  // @state-holder gallery-account-probes — only in-flight checks for this repository.
  const pending = new Set();
  const select = `SELECT a.id, a.platform, a.account_uid AS accountUid, a.status,
    CASE WHEN g.login_state='valid' AND g.checked_at < unixepoch('now','-30 minutes')
         THEN 'unknown' ELSE g.login_state END AS loginState
    FROM gallery_account_health g JOIN platform_account a ON a.id=g.account_id`;

  function read(id) {
    const row = db.prepare(`${select} WHERE a.id=?`).get(id);
    if (!row || !Object.hasOwn(galleryFormats, row.platform)) throw notFound('gallery_account_not_found');
    return row;
  }

  function list() {
    return db.prepare(`${select} ORDER BY a.id`).all()
      .filter(row => Object.hasOwn(galleryFormats, row.platform))
      .map(({ status, ...row }) => ({ ...row, enabled: status === 'active' }));
  }

  function portAccounts(source, port) {
    const sql = `SELECT p.source, p.port, a.accountUid, p.gallery_note AS note,
      a.loginState AS savedLoginState, a.status='active' AS enabled
      FROM site_port p JOIN (${select}) a ON a.id=p.gallery_account_id AND a.platform=p.source
      WHERE p.enabled=1`;
    const rows = source === undefined ? db.prepare(sql).all()
      : db.prepare(sql + ' AND p.source=? AND p.port=?').all(source, port);
    return rows.map(({ source, port, enabled, ...account }) => ({
        source, port, account: { ...account, enabled: Boolean(enabled), bound: true },
      }));
  }

  function savePortNote(platform, port, accountUid, note) {
    return db.prepare(`UPDATE site_port SET gallery_note=? WHERE source=? AND port=? AND enabled=1
      AND gallery_account_id=(SELECT id FROM platform_account WHERE platform=? AND account_uid=?)`)
      .run(note, platform, port, platform, accountUid).changes > 0;
  }

  function findDuplicateTwitter(twid, accountUid) {
    const rows = db.prepare(`SELECT a.id, a.account_uid AS accountUid, c.cipher, c.iv
      FROM gallery_account_health g
      JOIN platform_account a ON a.id=g.account_id
      JOIN platform_credential c ON c.account_id=a.id
      WHERE a.platform='TWITTER' ORDER BY a.id`).all();
    for (const row of rows) {
      if (row.accountUid === accountUid) continue;
      let stored;
      try { stored = JSON.parse(decryptCredential(key, row)); } catch { continue; }
      if (twitterUserId(stored) === twid) return row;
    }
    return null;
  }

  function save({ platform, accountUid, credential } = {}) {
    const auth = galleryCredential(platform, accountUid, credential);
    accountUid = auth['user-id'] ?? accountUid;
    const twid = platform === 'TWITTER' ? twitterUserId(auth) : null;
    const sealed = encryptCredential(key, JSON.stringify(auth));
    return withTransaction(db, () => {
      const now = Date.now();
      const duplicate = twid ? findDuplicateTwitter(twid, accountUid) : null;
      const id = duplicate
        ? (db.prepare("UPDATE platform_account SET status='active' WHERE id=?").run(duplicate.id), duplicate.id)
        : repo.upsertAccount({ platform, accountUid, platformUsername: accountUid, now });
      repo.saveCredential(id, { ...sealed, now });
      db.prepare(`INSERT INTO gallery_account_health(account_id) VALUES (?)
        ON CONFLICT(account_id) DO UPDATE SET login_state='unknown', checked_at=NULL`).run(id);
      return duplicate ? { id, accountUid: duplicate.accountUid, deduplicated: true } : { id };
    });
  }

  function enable(id, enabled) {
    if (typeof enabled !== 'boolean') throw badRequest('invalid_enabled');
    read(id);
    db.prepare('UPDATE platform_account SET status=? WHERE id=?').run(enabled ? 'active' : 'disabled', id);
    return { enabled };
  }

  function remove(id) {
    return withTransaction(db, () => {
      read(id);
      db.prepare('DELETE FROM gallery_account_health WHERE account_id=?').run(id);
      db.prepare('DELETE FROM platform_credential WHERE account_id=?').run(id);
      db.prepare('DELETE FROM platform_account WHERE id=?').run(id);
      return { id };
    });
  }

  function record(id, iv, state) {
    return db.prepare(`UPDATE gallery_account_health SET login_state=?, checked_at=unixepoch() WHERE account_id=?
      AND EXISTS (SELECT 1 FROM platform_credential WHERE account_id=? AND iv=?)`).run(state, id, id, iv).changes;
  }

  async function verify(id, proxy, route) {
    const { platform } = read(id);
    if (proxy === undefined && !route) {
      const bound = db.prepare(`SELECT port FROM site_port WHERE gallery_account_id=? AND enabled=1
        ORDER BY port LIMIT 1`).get(id);
      if (bound) {
        route = bound;
        proxy = bound.port === 0 ? null : proxyUrlOf({ kind: 'port', port: bound.port });
      }
    }
    if (proxy === undefined) proxy = defaultsToDirect(platform) ? null
      : process.env.HTTPS_PROXY || process.env.HTTP_PROXY || 'http://127.0.0.1:7897';
    const sealed = repo.loadCredential(id);
    const { port, recorder, signal } = route ?? {};
    const cancelled = { loginState: 'unknown', reason: 'timeout' };
    if (signal?.aborted) return cancelled;
    let job = pending.values().find(item => item.id === id && item.iv === sealed.iv &&
      item.proxy === proxy && item.port === port);
    const caller = { route };
    if (!job) {
      job = { id, iv: sealed.iv, proxy, port, recorder, controller: new AbortController(), callers: new Set([caller]) };
      pending.add(job);
      job.promise = checkCredential(id, platform, sealed, proxy, probeRoute(job))
        .finally(() => pending.delete(job));
    } else {
      job.callers.add(caller);
    }
    if (!signal) return job.promise;
    const aborted = Promise.withResolvers();
    const cancel = () => {
      job.callers.delete(caller);
      if (!job.callers.size && pending.delete(job)) job.controller.abort();
      aborted.resolve(cancelled);
    };
    signal.addEventListener('abort', cancel, { once: true });
    try {
      return await Promise.race([job.promise, aborted.promise]);
    } finally {
      signal.removeEventListener('abort', cancel);
    }
  }

  async function checkCredential(id, platform, sealed, proxy, route) {
    let loginState;
    let detail = null;
    try {
      const auth = JSON.parse(decryptCredential(key, sealed));
      const probed = await probe({ platform, auth, proxy }, route);
      if (typeof probed === 'string') {
        loginState = probed;
      } else {
        loginState = probed?.loginState ?? 'unknown';
        detail = probed;
      }
    } catch (error) {
      loginState = 'unknown';
      detail = { httpStatus: error?.status ?? error?.httpStatus, retryAfter: error?.retryAfter,
        reason: error?.outcome ?? error?.code ?? 'probe_error' };
    }
    if (route.signal.aborted) return { loginState: 'unknown', reason: 'timeout' };
    if (detail?.httpStatus === 401) loginState = 'lapsed';
    if (loginState === 'unknown' && (detail?.reason || detail?.httpStatus)) {
      const statusPart = detail.httpStatus ? ` status=${detail.httpStatus}` : '';
      console.warn(`gallery account verify unknown platform=${platform} id=${id} reason=${detail.reason ?? 'unknown'}${statusPart}`);
    }
    // An inconclusive probe cannot revoke, revive or extend a previous verdict.
    if (loginState === 'unknown') {
      if (repo.loadCredential(id)?.iv !== sealed.iv) throw conflict('gallery_account_changed');
      return { ...detail, loginState };
    }
    if (!record(id, sealed.iv, loginState)) throw conflict('gallery_account_changed');
    return { loginState };
  }

  async function run(platform, proxy, collect, accountUid = null, route) {
    const candidates = db.prepare(`${select} WHERE a.platform=? AND a.status='active'
      AND (? IS NULL OR a.account_uid=?) ORDER BY g.last_used, a.id`).all(platform, accountUid, accountUid);
    if (!candidates.length && accountUid === null && platform !== 'R34') return collect();
    let failure = Object.assign(Error('auth_invalid'), { outcome: 'auth_invalid' });
    for (const { id } of candidates) {
      const current = db.prepare(`${select} WHERE a.id=? AND a.status='active'`).get(id);
      if (!current || current.loginState === 'lapsed') continue;
      db.prepare(`UPDATE gallery_account_health SET last_used=(SELECT max(last_used)+1 FROM gallery_account_health)
        WHERE account_id=?`).run(id);
      if (current.loginState === 'unknown') {
        const result = await verify(id, proxy, route);
        if (result.loginState === 'unknown') {
          failure = probeFailure(result);
          if (failure.outcome !== 'read_failed') throw failure;
        }
        if (result.loginState !== 'valid') continue;
      }
      const ready = db.prepare(`${select} WHERE a.id=? AND a.status='active'`).get(id);
      if (ready?.loginState !== 'valid') continue;
      const sealed = repo.loadCredential(id);
      const auth = JSON.parse(decryptCredential(key, sealed));
      try {
        return await collect(auth);
      } catch (error) {
        if (error.outcome !== 'auth_invalid') throw error;
        if (platform === 'BLUESKY') {
          // 修复 Bluesky 1 小时 JWT 失效或偶发 401 时直接被标成 lapsed 锁死端口的问题：
          // Bluesky 保存的是账号+App Password，遇到 auth_invalid 先自动用已存凭据重新登录验证并重试一次，
          // 只有重登失败或重试仍报 auth_invalid 才标 lapsed；临时网络/超时(unknown)保留原状态不误判失效。
          const relogin = await verify(id, proxy, route);
          if (relogin.loginState === 'valid') {
            try {
              return await collect(auth);
            } catch (retryError) {
              if (retryError.outcome !== 'auth_invalid') throw retryError;
              record(id, sealed.iv, 'lapsed');
            }
          } else if (relogin.loginState === 'unknown') {
            failure = probeFailure(relogin);
            if (failure.outcome !== 'read_failed') throw failure;
          }
          continue;
        }
        record(id, sealed.iv, 'lapsed');
      }
    }
    throw failure;
  }

  return { formats: galleryFormats, list, portAccounts, savePortNote, save, enable, remove, verify, run };
}
