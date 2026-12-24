import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDatabase, migrate, getUserVersion } from '../../../src/server/db.js';

const MIGRATIONS_DIR = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
  '..',
  'src',
  'server',
  'db',
  'migrations',
);

// R18 / §3.4：迁移版本期望从目录内最大编号推导，产品侧不导出常量。
function expectedVersion() {
  return Math.max(
    ...fs
      .readdirSync(MIGRATIONS_DIR)
      .filter((f) => /^\d{3}_[a-z_]+\.sql$/.test(f))
      .map((f) => Number(f.slice(0, 3))),
  );
}

const EXPECTED_TABLES = [
  'account',
  'account_action',
  'account_check',
  'account_fault',
  'ai_proposal',
  'artist',
  'artist_fetch_scope',
  'artist_folder',
  'artist_name',
  // 新站点入流已阅高水位（052_new_site_release；唯一写者 waterfall/new-site-ack.js）
  'artist_new_site_ack',
  // 539（055_artist_profile_external_link）：artist_profile 建表外部站点链接持久表；唯一写者 identity/profile-external-links.js
  'artist_profile_external_link',
  'artist_rename_check',
  'artist_selection',
  'binding_candidate',
  // B04（015_crawl_participation）：批次参与身份（M5；唯一写者 crawl/repository.js）
  'crawl_participation',
  // B04（010_crawl 五表；crawl_round_stat 属 012_crawl_settlement，M2 独立编号迁移）
  'crawl_round',
  'crawl_round_stat',
  'crawl_task',
  'crawl_task_event',
  'crawl_work',
  // B06 M1/M2（021/029）：下载任务与暂不可达保留点击；唯一写者 download/repository.js
  'download_deferred',
  'download_task',
  // B05 M5（018_dpy）：DPY 标记与计算批次
  'dpy_account_result',
  'dpy_computation',
  'dpy_marker',
  'dpy_target',
  'fault_event',
  'gallery_account_health',
  'identity_event',
  'library_config',
  'library_repair',
  'local_file',
  // B04（011_logs）：日志域（M2；唯一写者 logs/journal.js）
  'log_entry',
  // B09 第二段（020_misc_search）：杂图搜图批次与逐图结果；唯一写者 misc-search/repository.js
  'misc_search_batch',
  'misc_search_image',
  // 239（054_node_exit_ip）：节点出口 IP 持久复用缓存；唯一写者 platform/node-exit-store.js
  'node_exit_ip',
  // B02（009_platform）：平台域 8 表（按字典序归位）
  'platform_account',
  'platform_credential',
  'port_account',
  // B04（013_port_observation）：端口观测表（M3；唯一写者 crawl/repository.js）
  'port_observation',
  // B05 M5 019_rescan_origin：重扫执行轮次（origin_round_id 归属，runner 恢复用）
  'rescan_execution_round',
  'rescan_queue',
  // B06 M4（031_restore_pending）：补回批次成员表与待确认图片持久表；唯一写者 restore/pending.js
  'restore_batch_member',
  'restore_pending',
  'review_decision',
  'review_item',
  // B05 M5（017_similarity）：相似轮次／页成员／页对／簇
  'similarity_cluster',
  'similarity_cluster_member',
  'similarity_pair',
  'similarity_round',
  'similarity_round_page',
  'site_port',
  'society',
  'society_account',
  'society_relation',
  'source_adapter',
  'source_priority',
  // B08（seq 1 / G-CAND-01）：普通补源提醒暂缓
  'source_reminder_snooze',
  // B04（014_ui_pref）：UI 偏好表（M4；唯一写者 crawl/ui-prefs.js）
  'ui_pref',
  'work',
  'work_attribution',
  // 跨站图片大集合页级去重事实（058_work_dedup；唯一写者 similarity/dedup-store.js）
  // 历史存量去重一次性回补进度（059_work_dedup_backfill；唯一写者 similarity/dedup-backfill.js）
  'work_dedup_backfill_state',
  'work_dedup_pair',
  'work_meta',
  'work_participant',
  'work_source',
  'work_version',
];

// 同一钩子内先 close 再删目录；Windows 上句柄释放有延迟，交给 fs.rmSync 内置重试
function tempDb(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-m0-db-'));
  const db = openDatabase(path.join(dir, 'test.db'));
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  return db;
}

test('m0-db-migrate-applies-all-and-sets-user_version', (t) => {
  const db = tempDb(t);
  const version = migrate(db);
  assert.equal(version, expectedVersion());
  assert.equal(getUserVersion(db), expectedVersion());
  const names = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
    .all()
    .map((r) => r.name)
    .filter((n) => !n.startsWith('sqlite_'));
  assert.deepEqual(names, EXPECTED_TABLES);
});

test('m0-db-migrate-is-repeatable', (t) => {
  const db = tempDb(t);
  migrate(db);
  const second = migrate(db);
  assert.equal(second, expectedVersion());
  const third = migrate(db);
  assert.equal(third, expectedVersion());
});

test('m0-db-unique-constraints-enforced', (t) => {
  const db = tempDb(t);
  migrate(db);
  db.prepare('INSERT INTO account (artist_id, platform, account_uid) VALUES (?, ?, ?)').run(
    1,
    'pixiv',
    'u1',
  );
  assert.throws(() =>
    db.prepare('INSERT INTO account (artist_id, platform, account_uid) VALUES (?, ?, ?)').run(
      1,
      'pixiv',
      'u1',
    ),
  );
  assert.throws(() => db.prepare('INSERT INTO library_config (id) VALUES (?)').run(2));
});
