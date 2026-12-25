// 通知域黑盒夹具（零 src/server/*.js 导入）：通过真实服务进程 HTTP/SSE 与 Node 24 node:sqlite 断言。
import { startServer } from '../../helpers/server-contract.mjs';

export function startNotificationServer(t, opts = {}) {
  return startServer(t, { prefix: 'r275-b08-bb-', ...opts });
}

export function insertArtist(db, { status = 'pending_identity', id = null } = {}) {
  if (id != null) {
    db.prepare('INSERT INTO artist (id, status) VALUES (?, ?)').run(id, status);
    return id;
  }
  return Number(db.prepare('INSERT INTO artist (status) VALUES (?)').run(status).lastInsertRowid);
}

export function setCurrentName(db, artistId, name, source = 'manual') {
  db.prepare(
    "INSERT INTO artist_name (artist_id, name, kind, source, is_falsified) VALUES (?, ?, 'current', ?, 0)",
  ).run(artistId, name, source);
}

export function setSourceName(db, artistId, source, name) {
  const existing = db.prepare('SELECT id FROM artist_name WHERE artist_id = ? AND name = ?').get(artistId, name);
  const nameId = existing
    ? existing.id
    : Number(
        db.prepare(
          "INSERT INTO artist_name (artist_id, name, kind, source, is_falsified) VALUES (?, ?, 'alias', ?, 0)",
        ).run(artistId, name, source).lastInsertRowid,
      );
  const raw = db.prepare('SELECT source_names FROM artist WHERE id = ?').get(artistId)?.source_names || '{}';
  const map = JSON.parse(raw);
  map[source] = nameId;
  db.prepare('UPDATE artist SET source_names = ? WHERE id = ?').run(JSON.stringify(map), artistId);
  return nameId;
}

export function insertAccount(db, {
  artistId, platform, accountUid, displayName = '', status = 'active', origin = 'manual', evidence = [],
}) {
  const id = Number(
    db.prepare(
      'INSERT INTO account (artist_id, platform, account_uid, display_name, status, binding_origin, binding_evidence) VALUES (?, ?, ?, ?, ?, ?, ?)',
    ).run(artistId, platform, accountUid, displayName, status, origin, JSON.stringify(evidence)).lastInsertRowid,
  );
  db.prepare("UPDATE artist SET status = 'confirmed' WHERE id = ?").run(artistId);
  return id;
}

export function insertCandidate(db, {
  artistId, platform, accountUid, displayName = '', evidence = [], status = 'pending',
}) {
  return Number(
    db.prepare(
      'INSERT INTO binding_candidate (artist_id, platform, account_uid, display_name, evidence, status) VALUES (?, ?, ?, ?, ?, ?)',
    ).run(artistId, platform, accountUid, displayName, JSON.stringify(evidence), status).lastInsertRowid,
  );
}

export function finishCandidateReview(db, artistId, platform = null) {
  const params = platform ? [artistId, platform] : [artistId];
  const where = platform ? "artist_id = ? AND status = 'pending' AND platform = ?" : "artist_id = ? AND status = 'pending'";
  const pending = db.prepare(`SELECT id, evidence FROM binding_candidate WHERE ${where}`).all(...params)
    .filter((row) => {
      const ev = JSON.parse(row.evidence || '[]');
      const isOnlyParticipation = ev.some((item) => item.kind === 'participating_artist')
        && ev.every((item) => ['catalog_tag', 'participating_artist'].includes(item.kind));
      return !isOnlyParticipation;
    });
  if (platform && pending.length < 2) return false;
  let changed = false;
  for (const row of pending) {
    const subject = `binding_candidate:${row.id}`;
    const exists = db.prepare(
      "SELECT 1 FROM identity_event WHERE kind = 'binding_review_ready' AND subject = ? AND detail = ?",
    ).get(subject, String(artistId));
    if (exists) continue;
    db.prepare(
      "INSERT INTO identity_event (kind, subject, detail) VALUES ('binding_review_ready', ?, ?)",
    ).run(subject, String(artistId));
    changed = true;
  }
  return changed;
}

export function insertFolder(db, artistId, relPath) {
  db.prepare(
    'INSERT INTO artist_folder (artist_id, rel_path) VALUES (?, ?) ON CONFLICT(artist_id) DO UPDATE SET rel_path = excluded.rel_path',
  ).run(artistId, relPath);
}

export function insertFault(db, accountId, { kind = 'homepage_404', at = Date.now(), trusted = true } = {}) {
  if (!trusted) return null;
  const issue = `acct:${accountId}:${kind}`;
  let fault = db.prepare("SELECT id FROM account_fault WHERE account_id = ? AND kind = ? AND state = 'open'").get(accountId, kind);
  if (!fault) {
    const resolved = db.prepare("SELECT id FROM account_fault WHERE account_id = ? AND kind = ? AND state = 'resolved'").get(accountId, kind);
    if (resolved) {
      db.prepare("UPDATE account_fault SET state = 'open' WHERE id = ?").run(resolved.id);
      fault = resolved;
    } else {
      const id = Number(
        db.prepare("INSERT INTO account_fault (account_id, kind, state) VALUES (?, ?, 'open')").run(accountId, kind).lastInsertRowid,
      );
      fault = { id };
    }
  }
  db.prepare(
    "INSERT INTO fault_event (account_fault_id, event_type, at, voided, detail) VALUES (?, '404', ?, 0, '可信主页 404/410，本轮仍未恢复')",
  ).run(fault.id, at);
  return issue;
}

export function resolveFault(db, accountId, kind = 'homepage_404', at = Date.now()) {
  const fault = db.prepare("SELECT id FROM account_fault WHERE account_id = ? AND kind = ? AND state = 'open'").get(accountId, kind);
  if (!fault) return;
  db.prepare("UPDATE account_fault SET state = 'resolved' WHERE id = ?").run(fault.id);
  db.prepare(
    "INSERT INTO fault_event (account_fault_id, event_type, at, voided, detail) VALUES (?, 'resolved', ?, 0, '同一已解决故障，两处未处理提醒同步撤销')",
  ).run(fault.id, at);
}

export function insertDpyTarget(db, { artistId, platform = 'P', status, retryOf = null, now = 1000 }) {
  const prevSeq = retryOf != null
    ? db.prepare('SELECT decision_seq FROM dpy_computation WHERE id = ?').get(retryOf)?.decision_seq
    : null;
  const maxSeq = db.prepare('SELECT COALESCE(MAX(decision_seq), 0) AS s FROM dpy_computation').get().s;
  const decisionSeq = prevSeq ?? maxSeq + 1;
  const compStatus = status === 'completed' ? 'completed' : status === 'partial' ? 'partial' : 'failed';
  const compId = Number(
    db.prepare('INSERT INTO dpy_computation (decision_seq, status, created_at) VALUES (?, ?, ?)').run(decisionSeq, compStatus, now).lastInsertRowid,
  );
  db.prepare(
    'INSERT INTO dpy_target (computation_id, artist_id, platform, status, decision_seq) VALUES (?, ?, ?, ?, ?)',
  ).run(compId, artistId, platform, status, decisionSeq);
  return compId;
}

export function insertCrawlFailure(db, {
  roundId, artistId, at, reason, type = null, status = 'failed_retryable', chainId = null,
}) {
  const taskId = Number(
    db.prepare(
      "INSERT INTO crawl_task (round_id, artist_id, tier, scope, status, fail_count, created_at, updated_at) VALUES (?, ?, 1, 'incremental', ?, 1, ?, ?)",
    ).run(roundId, artistId, status, at, at).lastInsertRowid,
  );
  const detail = { reason, type, chainId: chainId ?? `task:${taskId}` };
  db.prepare(
    "INSERT INTO crawl_task_event (task_id, ts, kind, detail_json) VALUES (?, ?, 'failure', ?)",
  ).run(taskId, at, JSON.stringify(detail));
  return taskId;
}

export async function getNotifications(srv) {
  const res = await srv.request('GET', '/api/notifications');
  if (res.status !== 200) throw new Error(`GET /api/notifications failed: ${res.status} ${res.text}`);
  return res.body;
}
