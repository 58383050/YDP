use rusqlite::Connection;
mod portability;
use serde_json::Value;
use std::{fs, path::Path, process::Command};

fn cli(root: &Path, args: &[&str], ok: bool) -> String {
    let output = Command::new(env!("CARGO_BIN_EXE_r275-lab"))
        .current_dir(root)
        .args(args)
        .output()
        .unwrap();
    assert_eq!(
        output.status.success(),
        ok,
        "{args:?} {}",
        String::from_utf8_lossy(&output.stderr)
    );
    String::from_utf8(if ok { output.stdout } else { output.stderr }).unwrap()
}

fn fixture() -> tempfile::TempDir {
    let dir = tempfile::tempdir().unwrap();
    let migrations = Path::new(env!("CARGO_MANIFEST_DIR")).join("../src/server/db/migrations");
    cli(dir.path(), &["seed", migrations.to_str().unwrap()], true);
    dir
}

fn sql(root: &Path, s: &str) {
    Connection::open(root.join("sample.db"))
        .unwrap()
        .execute_batch(s)
        .unwrap();
}

fn query(file: &Path, q: &str) -> i64 {
    Connection::open(file)
        .unwrap()
        .query_row(q, [], |r| r.get(0))
        .unwrap()
}

fn plan(root: &Path, source: &str) -> Value {
    serde_json::from_str(&cli(root, &["storage", "preview", source], true)).unwrap()
}

fn package(root: &Path) {
    sql(
        root,
        r#"
        INSERT INTO account(artist_id,platform,account_uid) VALUES(1,'Y','incoming');
        INSERT INTO society(id,name) VALUES(1,'group');
        INSERT INTO society_relation(artist_id,society_id) VALUES(1,1);
        INSERT INTO artist_folder(artist_id,rel_path) VALUES(1,'incoming');
        INSERT INTO library_config(id,library_root,package_root) VALUES(1,'old-images','old-packages');
        INSERT INTO platform_account(id,platform,account_uid,platform_username,created_at) VALUES(1,'Y','offline','lab',1);
        INSERT INTO platform_credential VALUES(1,'private-fixture-only','iv',1);
        INSERT INTO crawl_task(round_id,artist_id,created_at,updated_at) VALUES(1,1,1,1);
        UPDATE crawl_work SET settlement='settled' WHERE work_id=1;
        UPDATE work_source SET source_pid='imported' WHERE work_id=1;
        INSERT INTO work_version(id,work_id,source,source_pid,created_at,content_key) VALUES(1,1,'Y','imported',100,'v1');
        INSERT INTO local_file(artist_id,rel_path,version_id,owned,content_key) VALUES(1,'incoming\2\old.jpg',1,1,'v1');
        INSERT INTO review_item(id,kind,subject_key,evidence) VALUES(1,'note','test','[{"artistId":1,"participants":[1],"workId":1,"societyId":1}]');
        INSERT INTO review_decision(id,item_id,payload) VALUES(1,1,'{"mainArtistId":1,"workId":1}'),(2,1,'{"undoOf":1}');
        INSERT INTO work_attribution(pid,main_artist_id,archive_society_id) VALUES(515,1,1);
        INSERT INTO dpy_marker VALUES(1,'Y',1,100);
        INSERT INTO dpy_computation(id,decision_seq,created_at) VALUES(1,1,100);
        INSERT INTO dpy_target(computation_id,artist_id,platform,boundary_work_id,decision_seq) VALUES(1,1,'Y',1,1);
        INSERT INTO similarity_round_page(round_id,work_id) VALUES(1,1);
        INSERT INTO work_dedup_pair(artist_id,work_id,peer_work_id,decision,basis,updated_at)
          VALUES(1,1,3,'manual_merged','fixture',42);
        INSERT INTO artist_profile_external_link(site,uid,url,normalized_url,host,updated_at)
          VALUES('Y','incoming','https://example.invalid','https://example.invalid','example.invalid',1);
        INSERT INTO similarity_pair(artist_id,round_id,work_id,peer_work_id,pair_state,pair_result,pair_origin,created_at)
          VALUES(1,1,1,3,'completed','match','new',52);
    "#,
    );
    cli(
        root,
        &[
            "matrix",
            "put",
            "1",
            "1",
            "-",
            "2",
            "-",
            "admission",
            "1",
            "123",
        ],
        true,
    );
    cli(root, &["storage", "export", "bundle.sqlite"], true);
}

#[test]
fn portable_export_filters_secrets_and_pending_work_and_restores_independently() {
    let dir = fixture();
    let root = dir.path();
    package(root);
    let file = root.join("bundle.sqlite");
    for table in [
        "platform_account",
        "platform_credential",
        "source_priority",
        "crawl_task",
    ] {
        assert_eq!(query(&file, &format!("SELECT count(*) FROM {table}")), 0);
    }
    assert_eq!(query(&file, "SELECT count(*) FROM crawl_work"), 1);
    let bytes = fs::read(&file).unwrap();
    assert!(
        !bytes
            .windows(b"private-fixture-only".len())
            .any(|w| w == b"private-fixture-only")
    );
    cli(
        root,
        &["storage", "restore", "bundle.sqlite", "new.db"],
        true,
    );
    let db = root.join("new.db");
    assert_eq!(query(&db, "SELECT count(*) FROM source_priority"), 6);
    assert_eq!(query(&db, "SELECT present FROM local_file"), 0);
    assert_eq!(
        query(
            &db,
            "SELECT count(*) FROM sqlite_schema WHERE name='_backup_meta'"
        ),
        0
    );
    assert_eq!(query(&db, "SELECT count(*) FROM similarity_tile"), 1);
    cli(root, &["storage", "export", "bundle.sqlite"], false);
    assert_eq!(fs::read(file).unwrap(), bytes);
}

#[test]
fn remaps_work_history_review_dpy_and_both_pair_representations_repeatedly() {
    let a = fixture();
    let b = fixture();
    let root = a.path();
    package(b.path());
    let file = b.path().join("bundle.sqlite");
    let source = file.to_str().unwrap();
    sql(
        root,
        r#"
        INSERT INTO account(artist_id,platform,account_uid) VALUES(1,'Y','local');
        INSERT INTO society(id,name) VALUES(1,'local');
        INSERT INTO library_config(id,library_root) VALUES(1,'keep');
        INSERT INTO work_version(id,work_id,source,source_pid,created_at) VALUES(1,1,'Y','1',1);
        INSERT INTO review_item(id,kind,subject_key) VALUES(1,'note','local');
        INSERT INTO review_decision(id,item_id) VALUES(1,1);
        INSERT INTO dpy_computation(id,decision_seq,created_at) VALUES(1,1,1);
        UPDATE crawl_round SET started_at=0;
    "#,
    );
    let db = root.join("sample.db");
    for (safety, added) in [("before.db", 1), ("again.db", 0)] {
        let preview = plan(root, source);
        assert_eq!(preview["counts"]["work"]["added"], added);
        assert_eq!(preview["counts"]["similarity_pair"]["added"], added * 2);
        assert_eq!(preview["skipped"]["library_config"], 1);
        cli(
            root,
            &[
                "storage",
                "import",
                source,
                preview["token"].as_str().unwrap(),
                safety,
            ],
            true,
        );
    }
    assert_eq!(
        query(&root.join("before.db"), "SELECT count(*) FROM work"),
        161
    );
    for q in [
        "SELECT count(*) FROM library_config WHERE library_root='keep'",
        "SELECT count(*) FROM local_file WHERE artist_id=2 AND version_id=2 AND rel_path='incoming/2/old.jpg' AND owned=1 AND present=0",
        "SELECT count(*) FROM work_attribution WHERE pid=515 AND main_artist_id=2 AND archive_society_id=2",
        "SELECT count(*) FROM review_item WHERE id=2 AND json_extract(evidence,'$[0].participants[0]')=2 AND json_extract(evidence,'$[0].workId')=162",
        "SELECT count(*) FROM review_decision WHERE item_id=2 AND json_extract(payload,'$.undoOf')=2",
        "SELECT count(*) FROM dpy_target WHERE computation_id=2 AND artist_id=2 AND boundary_work_id=162",
        "SELECT count(*) FROM similarity_tile WHERE artist_id=2 AND last_time=123 AND last_round=3",
        "SELECT count(*) FROM work_dedup_pair WHERE artist_id=2 AND work_id=162 AND peer_work_id=3 AND decision='manual_merged'",
        "SELECT count(*) FROM artist_profile_external_link WHERE site='Y' AND uid='incoming'",
        "SELECT count(*) FROM crawl_work WHERE artist_id=2 AND work_id=162 AND round_id=2",
        "SELECT count(*) FROM similarity_cluster_member m JOIN similarity_cluster c ON c.id=m.cluster_id WHERE c.artist_id=2 AND m.work_id=162",
    ] {
        assert_eq!(query(&db, q), 1, "{q}");
    }
    for (peer, expected) in [
        ("2", "completed no_match admission"),
        ("3", "completed match new"),
    ] {
        assert_eq!(
            cli(root, &["matrix", "get", "2", peer, "-", "162", "-"], true).trim(),
            expected
        );
    }
}

#[test]
fn stale_preview_tampering_and_occupied_safety_never_apply() {
    let a = fixture();
    let b = fixture();
    package(b.path());
    let root = a.path();
    let file = b.path().join("bundle.sqlite");
    let input = file.to_str().unwrap();
    let stale = plan(root, input);
    sql(root, "UPDATE artist_name SET name='changed'");
    cli(
        root,
        &[
            "storage",
            "import",
            input,
            stale["token"].as_str().unwrap(),
            "stale.db",
        ],
        false,
    );
    assert!(!root.join("stale.db").exists());
    let p = plan(root, input);
    fs::write(root.join("busy"), b"sentinel").unwrap();
    cli(
        root,
        &[
            "storage",
            "import",
            input,
            p["token"].as_str().unwrap(),
            "busy",
        ],
        false,
    );
    assert_eq!(fs::read(root.join("busy")).unwrap(), b"sentinel");
    Connection::open(&file)
        .unwrap()
        .execute_batch("UPDATE work SET created_at=99")
        .unwrap();
    cli(
        root,
        &[
            "storage",
            "import",
            input,
            p["token"].as_str().unwrap(),
            "bad.db",
        ],
        false,
    );
    cli(root, &["storage", "restore", input, "bad.db"], false);
    assert!(!root.join("bad.db").exists());
    assert_eq!(
        query(&root.join("sample.db"), "SELECT count(*) FROM work"),
        161
    );
}

#[test]
fn late_write_failure_retains_safety_and_rolls_back_identifiers() {
    let a = fixture();
    let b = fixture();
    package(b.path());
    let root = a.path();
    let file = b.path().join("bundle.sqlite");
    let input = file.to_str().unwrap();
    let p = plan(root, input);
    sql(
        root,
        "CREATE TRIGGER deny_file BEFORE INSERT ON local_file BEGIN SELECT RAISE(ABORT,'disk write rejected'); END",
    );
    let err = cli(
        root,
        &[
            "storage",
            "import",
            input,
            p["token"].as_str().unwrap(),
            "safe.db",
        ],
        false,
    );
    assert!(err.contains("local_file"), "{err}");
    for file in ["safe.db", "sample.db"] {
        assert!(root.join(file).is_file());
        assert_eq!(query(&root.join(file), "SELECT count(*) FROM artist"), 1);
        assert_eq!(query(&root.join(file), "SELECT count(*) FROM work"), 161);
        assert_eq!(
            query(&root.join(file), "SELECT count(*) FROM similarity_tile"),
            0
        );
    }
}

#[test]
fn historical_064_package_restores_without_mutating_input_and_rejects_foreign_ddl() {
    let dir = fixture();
    let root = dir.path();
    sql(root,"INSERT INTO account(artist_id,platform,account_uid) VALUES(1,'Y','old');
        INSERT INTO similarity_pair(rowid,artist_id,work_id,peer_work_id,pair_state,pair_result,pair_origin,created_at)
          VALUES(91,1,1,3,'completed','no_match','new',42)");
    cli(root, &["storage", "export", "old.sqlite"], true);
    let path = root.join("old.sqlite");
    Connection::open(&path).unwrap().execute_batch("DROP TABLE similarity_page; DROP TABLE similarity_tile;
        DROP TABLE similarity_conversion; DELETE FROM _backup_meta WHERE key='native_relations_hash'; UPDATE _backup_meta SET value='64' WHERE key='schema_version'; PRAGMA user_version=64").unwrap();
    let bytes = fs::read(&path).unwrap();
    cli(
        root,
        &["storage", "restore", "old.sqlite", "new.sqlite"],
        true,
    );
    assert_eq!(
        query(
            &root.join("new.sqlite"),
            "SELECT ceiling FROM similarity_conversion"
        ),
        91
    );
    assert_eq!(query(&root.join("new.sqlite"), "PRAGMA user_version"), 65);
    assert_eq!(bytes, fs::read(&path).unwrap());
    Connection::open(&path)
        .unwrap()
        .execute_batch(
            "CREATE TRIGGER foreign_action AFTER INSERT ON work BEGIN DELETE FROM artist; END",
        )
        .unwrap();
    cli(
        root,
        &["storage", "restore", "old.sqlite", "rejected.db"],
        false,
    );
    assert!(!root.join("rejected.db").exists());
}

#[test]
fn conflict_invalid_relative_paths_and_disabled_sites_cannot_cross_the_import_boundary() {
    for (file, sql_text, reason) in [
        (
            "ambiguous",
            "INSERT INTO account(artist_id,platform,account_uid) VALUES(1,'Y','a'),(1,'P','b')",
            "import_conflict",
        ),
        (
            "path",
            "INSERT INTO local_file(artist_id,rel_path) VALUES(1,'../../evil')",
            "invalid library relative path",
        ),
        (
            "site",
            "UPDATE work_source SET source='K' WHERE work_id=1",
            "unknown identity platform",
        ),
        (
            "missing",
            "INSERT INTO dpy_marker VALUES(1,'Y',999,1)",
            "unresolved boundary_work_id",
        ),
    ] {
        let src = fixture();
        let dst = fixture();
        sql(
            dst.path(),
            "INSERT INTO artist(id) VALUES(2);
             INSERT INTO account(artist_id,platform,account_uid) VALUES(1,'Y','a'),(2,'P','b')",
        );
        sql(src.path(), sql_text);
        cli(src.path(), &["storage", "export", file], true);
        // Keep the same observer across preview so committed WAL changes are visible.
        let path = dst.path().join("sample.db");
        let observer = Connection::open(&path).unwrap();
        let version = || observer.query_row("PRAGMA data_version", [], |r| r.get::<_, i64>(0)).unwrap();
        let before = version();
        let bytes = fs::read(&path).unwrap();
        let error = cli(
            dst.path(),
            &[
                "storage",
                "preview",
                src.path().join(file).to_str().unwrap(),
            ],
            false,
        );
        assert!(error.contains(reason), "{file}: {error}");
        assert_eq!(version(), before, "{file}");
        assert!(fs::read(&path).unwrap() == bytes, "{file}");
        assert_eq!(query(&path, "SELECT count(*) FROM artist"), 2, "{file}");
    }
}

#[test]
fn older_dpy_cannot_roll_back_target_and_manual_binding_wins() {
    let src = fixture();
    let target = fixture();
    sql(src.path(),"INSERT INTO account(artist_id,platform,account_uid,binding_origin) VALUES(1,'Y','a','auto');
        UPDATE work_source SET posted_at=100 WHERE work_id=1;
        INSERT INTO dpy_marker VALUES(1,'Y',1,999);
        INSERT INTO artist_new_site_ack VALUES(1,10);
        INSERT INTO source_reminder_snooze VALUES(1,'P',3,20)");
    sql(
        target.path(),
        "INSERT INTO account(artist_id,platform,account_uid) VALUES(1,'Y','a');
        UPDATE work_source SET posted_at=work_id*100;
        INSERT INTO dpy_marker VALUES(1,'Y',2,20);
        INSERT INTO artist_new_site_ack VALUES(1,100);
        INSERT INTO source_reminder_snooze VALUES(1,'P',1,80)",
    );
    cli(src.path(), &["storage", "export", "daily"], true);
    let path = src.path().join("daily");
    let file = path.to_str().unwrap();
    let p = plan(target.path(), file);
    cli(
        target.path(),
        &[
            "storage",
            "import",
            file,
            p["token"].as_str().unwrap(),
            "safe",
        ],
        true,
    );
    let db = target.path().join("sample.db");
    assert_eq!(
        query(
            &db,
            "SELECT count(*) FROM account WHERE binding_origin='manual'"
        ),
        1
    );
    assert_eq!(query(&db, "SELECT boundary_work_id FROM dpy_marker"), 2);
    assert_eq!(
        query(&db, "SELECT ack_released_at FROM artist_new_site_ack"),
        100
    );
    assert_eq!(
        query(
            &db,
            "SELECT count(*) FROM source_reminder_snooze WHERE snooze_count=3 AND until_at=80"
        ),
        1
    );
}

#[test]
fn inspection_works_without_live_database_reports_deltas_and_rejects_corruption() {
    let dir = fixture();
    let root = dir.path();
    cli(root, &["storage", "export", "first.db"], true);
    sql(
        root,
        "UPDATE artist_name SET name='New' WHERE id=1; DELETE FROM artist_selection; INSERT INTO account(artist_id,platform,account_uid) VALUES(1,'Y','abc')",
    );
    cli(root, &["storage", "export", "second.db"], true);
    fs::rename(root.join("sample.db"), root.join("offline.db")).unwrap();
    let files = || ["first.db", "second.db"].map(|name| fs::read(root.join(name)).unwrap());
    let initial = files();
    for f in ["first.db", "second.db", "offline.db"] {
        assert!(cli(root, &["storage", "inspect", f], true).contains("\"compatible\":true"));
    }
    let delta: Value = serde_json::from_str(&cli(
        root,
        &["storage", "inspect", "first.db", "second.db"],
        true,
    ))
    .unwrap();
    assert_eq!(delta["differences"]["artist_name"]["changed"], 1);
    assert_eq!(delta["differences"]["account"]["added"], 1);
    assert_eq!(delta["differences"]["artist_selection"]["removed"], 1);
    assert!(!root.join("sample.db").exists());
    assert_eq!(files(), initial);
    Connection::open(root.join("second.db"))
        .unwrap()
        .execute("DELETE FROM account", [])
        .unwrap();
    cli(
        root,
        &["storage", "inspect", "first.db", "second.db"],
        false,
    );
}

#[test]
fn automatic_backup_is_change_driven_and_rotates_only_daily_packages() {
    let dir = fixture();
    let root = dir.path();
    let daily = || cli(root, &["storage", "daily"], true);
    assert_eq!(daily().trim(), "saved");
    let folder = root.join("backups");
    let current = fs::read_dir(&folder)
        .unwrap()
        .next()
        .unwrap()
        .unwrap()
        .path();
    let previous = folder.join("daily-20000101.sqlite");
    fs::rename(&current, &previous).unwrap();
    assert_eq!(daily().trim(), "unchanged");
    cli(
        root,
        &["storage", "export", "backups/daily-20000102.sqlite"],
        true,
    );
    sql(
        root,
        "INSERT INTO ui_pref(key,value) VALUES('managed_backup_keep_daily','1'); UPDATE artist_name SET name='Test'",
    );
    assert_eq!(daily().trim(), "saved");
    assert!(!previous.exists());
    assert!(folder.join("daily-20000102.sqlite").exists());
    let bytes = fs::read(&current).unwrap();
    sql(root, "UPDATE artist_name SET name='Later'");
    assert_eq!(daily().trim(), "already_saved");
    assert_eq!(fs::read(&current).unwrap(), bytes);
    cli(
        root,
        &["storage", "restore", current.to_str().unwrap(), "fresh.db"],
        true,
    );
    assert_eq!(
        query(
            &root.join("fresh.db"),
            "SELECT count(*) FROM artist_name WHERE name='Test'"
        ),
        1
    );
}
