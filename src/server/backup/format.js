// 备份文件格式、版本、受管表清单、一致数据 hash 与文件命名（seq 29/35/70/762/767/779/781）。
import { matrixTables } from '../similarity/matrix.js';
import crypto from 'node:crypto';
import { finishSteps, ROWS_PER_STEP } from './steps.js';

export const BACKUP_FORMAT_VERSION = 1;
export const BACKUP_META_TABLE = '_backup_meta';
export const BACKUP_KINDS = Object.freeze(['daily', 'manual', 'import', 'restore', 'migration']);
const LOGICAL_BACKUP_KINDS = new Set(['daily', 'manual', 'import']);

export function isLogicalBackupKind(kind) {
  return LOGICAL_BACKUP_KINDS.has(kind);
}

// 37 张受管表（唯一权威清单）：身份/社团/归属审核/作品/相似/DPY/图库本地文件与本机路径（仅 restore 使用，import 跳过）/已发布抓取记录/补源提醒暂缓。
// 未列入本清单的表（凭据、登录账号、UI 偏好、本机种子、日志、端口观测、临时抓取/下载/补回/搜图任务）仅保留空表结构、不复制行。
export const MANAGED_TABLES = Object.freeze([
  'artist',
  'artist_name',
  'account',
  'binding_candidate',
  'artist_selection',
  'artist_fetch_scope',
  'society',
  'society_account',
  'society_relation',
  'identity_event',
  'work',
  'work_source',
  'work_version',
  'work_meta',
  'work_attribution',
  'work_participant',
  'review_item',
  'review_decision',
  'ai_proposal',
  'similarity_round',
  'similarity_round_page',
  'similarity_pair',
  'similarity_cluster',
  'similarity_cluster_member',
  'dpy_marker',
  'dpy_computation',
  'dpy_target',
  'dpy_account_result',
  'artist_folder',
  'local_file',
  'library_repair',
  'crawl_round',
  'crawl_work',
  'crawl_participation',
  'crawl_round_stat',
  'library_config',
  'source_reminder_snooze',
  'artist_new_site_ack',
]);

const RETAINED_CRAWL_ROUNDS = `SELECT id, batch_id FROM crawl_round WHERE status = 'closed' AND id IN (
  SELECT round_id FROM crawl_work WHERE release_state IN ('released', 'partial_released') AND settlement = 'settled'
  UNION
  SELECT related_round_id FROM similarity_round
)`;

export function formatBackupFilename({ kind, now }) {
  const d = new Date(now);
  const pad = (n, w = 2) => String(n).padStart(w, '0');
  const stamp = [
    d.getUTCFullYear(),
    pad(d.getUTCMonth() + 1),
    pad(d.getUTCDate()),
    '-',
    pad(d.getUTCHours()),
    pad(d.getUTCMinutes()),
    pad(d.getUTCSeconds()),
    '-',
    pad(d.getUTCMilliseconds(), 3),
  ].join('');
  return `${stamp}-${kind}.sqlite`;
}

export function dayKeyOf(ts) {
  const d = new Date(ts);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// 767 保留已发布 settled 作品，以及发布记录或相似轮引用的 closed 轮；library_config 归位稳定列。
// 773：恢复前的安全副本读的是尚未迁移的主库——后续版本才建的受管表在该库中不存在，按零行
// 处理（副本结构取自源库本身，日后恢复时由迁移建表）。
export function selectManagedRows(db, table) {
  return Array.from(iterateManagedRows(db, table));
}

export function iterateManagedRows(db, table, preserveRowids = false) {
  if (!db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(table)) return [];
  // A pending conversion uses source rowids as its resume cursor.
  if (preserveRowids && table === 'similarity_pair') {
    return db.prepare('SELECT rowid,* FROM similarity_pair ORDER BY rowid').iterate();
  }
  switch (table) {
    case 'crawl_work':
      return db
        .prepare(
          "SELECT * FROM crawl_work WHERE release_state IN ('released', 'partial_released') AND settlement = 'settled' ORDER BY id",
        )
        .iterate();
    case 'crawl_round':
      return db
        .prepare(`SELECT * FROM crawl_round WHERE id IN (SELECT id FROM (${RETAINED_CRAWL_ROUNDS})) ORDER BY id`)
        .iterate();
    case 'crawl_participation':
      return db
        .prepare(
          `SELECT * FROM crawl_participation WHERE batch_id IN (SELECT batch_id FROM (${RETAINED_CRAWL_ROUNDS})) ORDER BY batch_id, artist_id, source`,
        )
        .iterate();
    case 'crawl_round_stat':
      return db
        .prepare(
          `SELECT * FROM crawl_round_stat WHERE round_id IN (SELECT id FROM (${RETAINED_CRAWL_ROUNDS})) ORDER BY id`,
        )
        .iterate();
    case 'similarity_round':
      return db.prepare(`SELECT s.id, s.artist_id, s.status,
        CASE WHEN c.status <> 'closed' THEN NULL ELSE s.related_round_id END AS related_round_id,
        s.created_at, s.completed_at, s.completed_seq, s.reordered
        FROM similarity_round s LEFT JOIN crawl_round c ON c.id = s.related_round_id ORDER BY s.id`).iterate();
    case 'library_config':
      return db
        .prepare(
          "SELECT id, library_root, backup_dir, '' AS pending_root, 'idle' AS migration_state, backup_history, backup_dir_source, package_root FROM library_config ORDER BY id",
        )
        .iterate();
    default:
      return db.prepare(`SELECT * FROM ${table} ORDER BY rowid`).iterate();
  }
}

export const storageTables = Object.freeze([...MANAGED_TABLES, ...matrixTables]);

export function hashManagedData(rowsByTable) {
  return finishSteps(hashRows(table => rowsByTable[table] ?? []));
}

function* hashRows(rowsFor) {
  const hash = crypto.createHash('sha256');
  let processed = 0;
  for (const table of [...storageTables].sort()) {
    if (matrixTables.includes(table)) {
      // Empty extensions contribute nothing to an existing v1 digest.
      for (const row of rowsFor(table)) {
        const { bits, history, ...fields } = row;
        hash.update(`${table}\0${JSON.stringify(fields)}\n`);
        if (bits) hash.update(bits).update(history);
        if (++processed % ROWS_PER_STEP === 0) yield;
      }
      continue;
    }
    hash.update(`${table}\0[`);
    let first = true;
    for (const row of rowsFor(table)) {
      if (!first) hash.update(',');
      first = false;
      hash.update(JSON.stringify(row));
      if (++processed % ROWS_PER_STEP === 0) yield;
    }
    hash.update(']\n');
  }
  return hash.digest('hex');
}

export function computeDataHashFromDb(db) {
  return finishSteps(dataHashSteps(db));
}

export function* dataHashSteps(db) {
  const startedTx = !db.isTransaction;
  if (startedTx) db.exec('BEGIN');
  try {
    return yield* hashRows(table => iterateManagedRows(db, table));
  } finally {
    if (startedTx) db.exec('ROLLBACK');
  }
}
