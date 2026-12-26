// M4 归属/审核域黑盒集成夹具（零 src/server/*.js 导入）：
// 启动真实服务进程（支持 R275_SERVER_BIN 切换 Rust 后端）+ Node 24 node:sqlite 读回断言。
import { startServer } from '../../helpers/server-contract.mjs';

export async function startApp(t, opts = {}) {
  return startServer(t, { prefix: 'r275-m4-', ...opts });
}

export async function call(srvOrBase, pathname, { method = 'GET', body } = {}) {
  if (typeof srvOrBase === 'object' && srvOrBase !== null && typeof srvOrBase.request === 'function') {
    const res = await srvOrBase.request(method, pathname, body);
    return { status: res.status, body: res.body };
  }
  const res = await fetch(srvOrBase + pathname, {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}

export function registerArtist(db, { status = 'pending_identity' } = {}) {
  return Number(db.prepare('INSERT INTO artist (status) VALUES (?)').run(status).lastInsertRowid);
}

export function writeBinding(db, { artistId, platform, accountUid, displayName = '', origin = 'manual', evidence = [] }) {
  const id = Number(
    db.prepare(
      "INSERT INTO account (artist_id, platform, account_uid, display_name, status, binding_origin, binding_evidence) VALUES (?, ?, ?, ?, 'active', ?, ?)",
    ).run(artistId, platform, accountUid, displayName, origin, JSON.stringify(evidence)).lastInsertRowid,
  );
  db.prepare("UPDATE artist SET status = 'confirmed' WHERE id = ?").run(artistId);
  return { account: getAccount(db, id) };
}

export function getAccount(db, id) {
  return db.prepare('SELECT * FROM account WHERE id = ?').get(id) ?? null;
}

export function listAccountsByPlatformUid(db, platform, accountUid) {
  return db.prepare('SELECT * FROM account WHERE platform = ? AND account_uid = ? ORDER BY id').all(platform, accountUid);
}

function mapItem(row) {
  if (!row) return null;
  return {
    id: row.id,
    kind: row.kind,
    subjectKey: row.subject_key,
    status: row.status,
    evidence: JSON.parse(row.evidence || '[]'),
    note: row.note,
    noteVersion: row.note_version,
  };
}

export function getItem(db, id) {
  return mapItem(db.prepare('SELECT * FROM review_item WHERE id = ?').get(id));
}

export function findItem(db, kind, subjectKey) {
  return mapItem(db.prepare('SELECT * FROM review_item WHERE kind = ? AND subject_key = ?').get(kind, subjectKey));
}

export function listItems(db, { status, kind } = {}) {
  const where = [];
  const args = [];
  if (status) { where.push('status = ?'); args.push(status); }
  if (kind) { where.push('kind = ?'); args.push(kind); }
  const sql = `SELECT * FROM review_item${where.length ? ` WHERE ${where.join(' AND ')}` : ''} ORDER BY id`;
  return db.prepare(sql).all(...args).map(mapItem);
}

export function getAttribution(db, pid) {
  const row = db.prepare('SELECT * FROM work_attribution WHERE pid = ?').get(pid);
  if (!row) return null;
  return {
    pid: row.pid,
    yid: row.yid,
    mainArtistId: row.main_artist_id,
    archiveSocietyId: row.archive_society_id,
    pLinkState: row.p_link_state,
  };
}

export function listParticipants(db, pid) {
  return db.prepare('SELECT * FROM work_participant WHERE pid = ? ORDER BY artist_id').all(pid);
}

export function listAttributionsByMainArtist(db, artistId) {
  return db.prepare('SELECT * FROM work_attribution WHERE main_artist_id = ? ORDER BY pid').all(artistId);
}

function mapDecision(row) {
  if (!row) return null;
  return {
    id: row.id,
    itemId: row.item_id,
    verdict: row.verdict,
    payload: JSON.parse(row.payload || '{}'),
    before: JSON.parse(row.before || '{}'),
    supersedes: row.supersedes,
    status: row.status,
    at: row.at,
  };
}

export function getDecision(db, id) {
  return mapDecision(db.prepare('SELECT * FROM review_decision WHERE id = ?').get(id));
}

export function listDecisions(db, itemId) {
  return db.prepare('SELECT * FROM review_decision WHERE item_id = ? ORDER BY id').all(itemId).map(mapDecision);
}

export function countAccountFaults(db) {
  return db.prepare('SELECT COUNT(*) AS n FROM account_fault').get().n;
}
