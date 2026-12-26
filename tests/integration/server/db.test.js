// SQLite 数据库迁移与核心表结构契约测试（进程级黑盒，零 src/server/*.js 内部导入）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { REPO_ROOT, startServer } from '../../helpers/server-contract.mjs';

const MIGRATIONS_DIR = path.join(REPO_ROOT, 'src', 'server', 'db', 'migrations');

function expectedVersion() {
  if (!fs.existsSync(MIGRATIONS_DIR)) return null;
  const versions = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => /^\d{3}_[a-z_]+\.sql$/.test(f))
    .map((f) => Number(f.slice(0, 3)));
  return versions.length ? Math.max(...versions) : null;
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
  'artist_new_site_ack',
  'artist_profile',
  'artist_profile_error',
  'artist_profile_external_link',
  'artist_profile_key',
  'artist_profile_page',
  'artist_profile_sync',
  'artist_rename_check',
  'artist_selection',
  'binding_candidate',
  'crawl_participation',
  'crawl_round',
  'crawl_round_stat',
  'crawl_task',
  'crawl_task_event',
  'crawl_work',
  'download_deferred',
  'download_task',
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
  'log_entry',
  'misc_search_batch',
  'misc_search_image',
  'node_exit_ip',
  'platform_account',
  'platform_credential',
  'port_account',
  'rescan_execution_round',
  'rescan_queue',
  'restore_batch_member',
  'restore_pending',
  'review_decision',
  'review_item',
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
  'source_reminder_snooze',
  'ui_pref',
  'work',
  'work_attribution',
  'work_dedup_backfill_state',
  'work_dedup_pair',
  'work_meta',
  'work_participant',
  'work_source',
  'work_version',
];

test('m0-db-migrate-applies-all-is-repeatable-and-enforces-unique-constraints', async (t) => {
  const srv = await startServer(t);
  const want = expectedVersion();

  {
    const db = srv.openDb({ readOnly: true });
    const version = Number(db.prepare('PRAGMA user_version').get().user_version);
    assert.ok(version > 0, `expected positive schema user_version, got ${version}`);
    if (want !== null) assert.equal(version, want);

    const names = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
      .all()
      .map((r) => r.name)
      .filter((n) => !n.startsWith('sqlite_'));
    assert.deepEqual(names, EXPECTED_TABLES);
  }

  // 重启后端：迁移必须幂等，版本与表结构不变。
  await srv.restart();
  {
    const db = srv.openDb();
    const versionAfterRestart = Number(db.prepare('PRAGMA user_version').get().user_version);
    if (want !== null) assert.equal(versionAfterRestart, want);

    // 唯一约束与单行约束契约。
    const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
    db.prepare('INSERT INTO account (artist_id, platform, account_uid) VALUES (?, ?, ?)').run(artistId, 'pixiv', 'u1');
    assert.throws(() =>
      db.prepare('INSERT INTO account (artist_id, platform, account_uid) VALUES (?, ?, ?)').run(artistId, 'pixiv', 'u1'),
    );
    assert.throws(() => db.prepare('INSERT INTO library_config (id) VALUES (?)').run(2));
  }
});
