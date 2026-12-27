//! Only trusted migrations may supply SQL for a restored management package.
use crate::Result;
use rusqlite::Connection;

macro_rules! migrations {
    ($($name:literal),+ $(,)?) => {
        [$(include_str!(concat!("../../../src/server/db/migrations/", $name, ".sql"))),+]
    };
}

pub(super) fn initialize(db: &Connection) -> Result<()> {
    db.execute_batch("PRAGMA foreign_keys=OFF; BEGIN")?;
    for sql in migrations![
        "001_identity",
        "002_attribution",
        "003_account_health",
        "004_library",
        "005_library_columns",
        "006_account_health_columns",
        "007_society_columns",
        "008_attribution_columns",
        "009_platform",
        "010_crawl",
        "011_logs",
        "012_crawl_settlement",
        "013_port_observation",
        "014_ui_pref",
        "015_crawl_participation",
        "016_waterfall_meta",
        "017_similarity",
        "018_dpy",
        "019_rescan_origin",
        "020_misc_search",
        "021_download_task",
        "022_local_file_content_key",
        "023_download_task_content_key",
        "024_download_task_version",
        "025_version_attribution",
        "026_download_task_expected_size",
        "027_download_task_original_source",
        "028_download_task_angle",
        "029_download_deferred",
        "030_download_task_request_identity",
        "031_restore_pending",
        "032_library_backup_columns",
        "033_source_reminder_snooze",
        "034_deferred_force",
        "035_port_account",
        "036_saved_port_account",
        "037_crawl_work_checked",
        "038_review_note_version",
        "039_work_source_lookup",
        "040_gallery_account_health",
        "041_site_port",
        "042_gallery_port",
        "043_pair_lookup",
        "044_crawl_claim_indexes",
        "045_crawl_read_indexes",
        "046_failure_chain_index",
        "047_download_source",
        "048_version_content",
        "049_gallery_port_note",
        "050_local_file_stamp",
        "051_post_family",
        "052_new_site_release",
        "053_rescan_claim_indexes",
        "054_node_exit_ip",
        "055_artist_profile_external_link",
        "056_artist_rename_check",
        "057_new_site_gate_indexes",
        "058_work_dedup",
        "059_work_dedup_backfill",
        "060_failure_event_id_index",
        "061_similarity_pair_match_index",
        "062_identity_and_cluster_indexes",
        "063_drop_port_observation",
        "064_foreground_reads",
        "065_similarity_matrix",
    ] {
        db.execute_batch(sql)?;
    }
    db.execute_batch("PRAGMA user_version=65; COMMIT; PRAGMA foreign_keys=ON")?;
    Ok(())
}

// v1 dependency order, followed by the 065 storage extension. library_config
// is only transplanted on restore. An import keeps the target's settings.
pub(super) const TABLES: &[(&str, &str)] = &[
    ("artist", ""),
    ("artist_name", "artist_id name"),
    ("account", "artist_id platform account_uid"),
    ("artist_selection", "artist_id"),
    ("artist_fetch_scope", "artist_id"),
    ("society", "name source_url"),
    ("society_account", "society_id platform account_uid"),
    ("society_relation", "society_id artist_id kind started_at"),
    ("binding_candidate", "artist_id platform account_uid status"),
    ("identity_event", "kind subject detail at"),
    ("work", ""),
    ("work_source", "source source_pid"),
    (
        "work_version",
        "work_id source source_pid page_key resolution content_key",
    ),
    ("work_meta", "work_id"),
    ("work_attribution", "pid"),
    ("work_participant", "pid artist_id"),
    ("review_item", "kind subject_key"),
    ("review_decision", "item_id verdict payload at"),
    ("ai_proposal", "item_id task_text at"),
    ("crawl_round", "batch_id kind status started_at ended_at"),
    ("crawl_work", "round_id source work_id"),
    ("crawl_participation", "batch_id artist_id source"),
    ("crawl_round_stat", "round_id taken_at"),
    ("similarity_round", "artist_id related_round_id"),
    ("similarity_round_page", "round_id work_id page_key"),
    (
        "similarity_pair",
        "work_id page_key peer_work_id peer_page_key",
    ),
    (
        "similarity_cluster",
        "round_id anchor_work_id anchor_page_key",
    ),
    ("similarity_cluster_member", "cluster_id work_id page_key"),
    ("dpy_marker", "artist_id platform"),
    ("dpy_computation", "decision_seq created_at"),
    ("dpy_target", "computation_id artist_id platform"),
    (
        "dpy_account_result",
        "computation_id artist_id platform account_uid",
    ),
    ("artist_folder", "artist_id"),
    ("local_file", "artist_id rel_path"),
    ("library_repair", "id"),
    ("source_reminder_snooze", "artist_id platform"),
    ("artist_new_site_ack", "artist_id"),
    (
        "work_dedup_pair",
        "work_id page_key peer_work_id peer_page_key",
    ),
    ("artist_profile_external_link", "site uid normalized_url"),
    ("library_config", "id"),
    ("similarity_page", ""),
    ("similarity_tile", ""),
    ("similarity_conversion", ""),
];

pub(super) fn extension(t: &str) -> bool {
    matches!(t, "work_dedup_pair" | "artist_profile_external_link")
}

const CLOSED:&str="SELECT id,batch_id FROM crawl_round WHERE status='closed' AND id IN
 (SELECT round_id FROM crawl_work WHERE settlement='settled' AND release_state IN ('released','partial_released')
 UNION SELECT related_round_id FROM similarity_round)";

pub(super) fn select(table: &str, copy: bool) -> String {
    match table {
        "crawl_round"=>format!("SELECT * FROM crawl_round WHERE id IN (SELECT id FROM ({CLOSED})) ORDER BY id"),
        "crawl_work"=>"SELECT * FROM crawl_work WHERE settlement='settled' AND release_state IN ('released','partial_released') ORDER BY id".into(),
        "crawl_participation"=>format!("SELECT * FROM crawl_participation WHERE batch_id IN (SELECT batch_id FROM ({CLOSED})) ORDER BY batch_id,artist_id,source"),
        "crawl_round_stat"=>format!("SELECT * FROM crawl_round_stat WHERE round_id IN (SELECT id FROM ({CLOSED})) ORDER BY id"),
        "similarity_round"=>"SELECT s.id,s.artist_id,s.status,CASE WHEN c.status<>'closed' THEN NULL ELSE s.related_round_id END AS related_round_id,
            s.created_at,s.completed_at,s.completed_seq,s.reordered FROM similarity_round s
            LEFT JOIN crawl_round c ON c.id=s.related_round_id ORDER BY s.id".into(),
        "library_config"=>"SELECT id,library_root,backup_dir,'' AS pending_root,'idle' AS migration_state,backup_history,backup_dir_source,package_root FROM library_config ORDER BY id".into(),
        "similarity_pair" if copy=>"SELECT rowid,* FROM similarity_pair ORDER BY rowid".into(),
        _=>format!("SELECT * FROM {table} ORDER BY rowid")
    }
}

pub(super) fn columns(db: &Connection, table: &str) -> Result<Vec<String>> {
    Ok(db
        .prepare("SELECT name FROM pragma_table_xinfo(?) ORDER BY cid")?
        .query_map([table], |r| r.get(0))?
        .collect::<rusqlite::Result<_>>()?)
}

pub(super) fn compatible(db: &Connection, reference: &Connection) -> Result<()> {
    let mut q = reference.prepare(
        "SELECT name FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%'",
    )?;
    for table in q.query_map([], |r| r.get::<_, String>(0))? {
        let table = table?;
        if !db
            .prepare_cached("SELECT 1 FROM pragma_table_list WHERE type='table' AND name=?")?
            .exists([&table])?
            || columns(db, &table)? != columns(reference, &table)?
        {
            return Err(format!("incompatible schema: {table}").into());
        }
    }
    Ok(())
}
