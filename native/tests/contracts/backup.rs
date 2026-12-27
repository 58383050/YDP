use super::*;
use serde_json::json;
use std::fs;

fn snapshots(root: &Path) {
    run(root, &["storage", "export", "first.db"]);
    Connection::open(root.join("sample.db"))
        .unwrap()
        .execute_batch(
            "UPDATE artist_name SET name='Revised' WHERE id=1;
         INSERT INTO account(artist_id,platform,account_uid) VALUES(1,'Y','new-owner');",
        )
        .unwrap();
    run(root, &["storage", "export", "second.db"]);
}

#[test]
fn settings_checks_and_compares_selected_files_without_changing_either() {
    let dir = sample();
    let root = dir.path();
    snapshots(root);
    let files = || ["first.db", "second.db"].map(|f| fs::read(root.join(f)).unwrap());
    let before = files();
    frame(
        root,
        &[
            "viewport=1200x2200",
            "settings",
            "label=源路径",
            "paste=first.db",
            "label=只读检查与比较",
            "label=检查第一份",
            "visible=完整性与结构检查通过。恢复时仍需核对目标环境。",
            "label=第二份备份文件",
            "paste=second.db",
            "label=比较两份",
            "visible=account   新增 1   删除 0   变更 0",
            "visible=artist_name   新增 0   删除 0   变更 1",
            "absent=确认合并",
        ],
        &["panel=Some(Settings)", "artist=Revised "],
    );
    assert_eq!(files(), before);
}

#[test]
fn reverse_diff_turns_additions_into_removals_and_equal_inputs_have_no_delta() {
    let dir = sample();
    let root = dir.path();
    snapshots(root);
    let compare = |a, b| json(root, &["storage", "inspect", a, b])["differences"].take();
    assert_eq!(compare("first.db", "first.db"), json!({}));
    let reverse = compare("second.db", "first.db");
    assert_eq!(
        reverse["account"],
        json!({"added":0,"removed":1,"changed":0})
    );
    assert_eq!(
        reverse["artist_name"],
        json!({"added":0,"removed":0,"changed":1})
    );
    assert_eq!(
        json(root, &["storage", "inspect", "first.db"])["compatible"],
        true
    );
}

#[test]
fn live_reader_exports_committed_wal_state_and_next_export_observes_commit() {
    let dir = sample();
    let root = dir.path();
    let db = Connection::open(root.join("sample.db")).unwrap();
    db.execute_batch(
        "PRAGMA journal_mode=WAL;
        UPDATE artist_name SET name='Committed';
        BEGIN IMMEDIATE; UPDATE artist_name SET name='Later';",
    )
    .unwrap();
    run(root, &["storage", "export", "during.db"]);
    db.execute_batch("COMMIT").unwrap();
    run(root, &["storage", "export", "after.db"]);
    for (file, name) in [("during.db", "Committed"), ("after.db", "Later")] {
        let dst = tempfile::tempdir().unwrap();
        let source = root.join(file);
        run(
            dst.path(),
            &["storage", "restore", source.to_str().unwrap(), "sample.db"],
        );
        frame(
            dst.path(),
            &["artists", &format!("visible={name}")],
            &[&format!("artist={name} ")],
        );
    }
}

#[test]
fn restoring_into_an_occupied_destination_or_sidecar_never_overwrites_it() {
    let dir = sample();
    let root = dir.path();
    run(root, &["storage", "backup", "snapshot.db"]);
    let before = fs::read(root.join("snapshot.db")).unwrap();
    for (dest, occupied) in [
        ("used.db", "used.db"),
        ("fresh.db", "fresh.db-wal"),
        ("other.db", "other.db-shm"),
    ] {
        let existing = root.join(occupied);
        fs::write(&existing, b"keep").unwrap();
        assert!(
            !command(root, &["storage", "restore", "snapshot.db", dest])
                .status
                .success()
        );
        assert_eq!(fs::read(existing).unwrap(), b"keep");
        if occupied != dest {
            assert!(!root.join(dest).exists());
        }
    }
    assert_eq!(fs::read(root.join("snapshot.db")).unwrap(), before);
}

#[test]
fn a_corrupt_or_future_backup_cannot_be_compared_or_restored() {
    let dir = sample();
    let root = dir.path();
    run(root, &["storage", "backup", "good.db"]);
    fs::copy(root.join("good.db"), root.join("future.db")).unwrap();
    Connection::open(root.join("future.db"))
        .unwrap()
        .execute_batch("PRAGMA user_version=999")
        .unwrap();
    fs::write(root.join("broken.db"), b"truncated").unwrap();
    for file in ["future.db", "broken.db"] {
        let bytes = fs::read(root.join(file)).unwrap();
        for args in [
            vec!["storage", "inspect", file],
            vec!["storage", "inspect", "good.db", file],
            vec!["storage", "restore", file, "fresh.db"],
        ] {
            assert!(!command(root, &args).status.success(), "{args:?}");
        }
        assert_eq!(fs::read(root.join(file)).unwrap(), bytes);
        assert!(!root.join("fresh.db").exists());
    }
    frame(root, &[], &["artist=Studio 01 ", "count=40 "]);
}

pub(super) fn daily(root: &Path) -> std::path::PathBuf {
    assert_eq!(run(root, &["storage", "daily"]).trim(), "saved");
    fs::read_dir(root.join("backups"))
        .unwrap()
        .next()
        .unwrap()
        .unwrap()
        .path()
}

#[test]
fn same_day_changes_do_not_replace_the_first_recoverable_snapshot() {
    let dir = sample();
    let root = dir.path();
    let path = daily(root);
    let bytes = fs::read(&path).unwrap();
    Connection::open(root.join("sample.db"))
        .unwrap()
        .execute("UPDATE artist_name SET name='Later'", [])
        .unwrap();
    assert_eq!(run(root, &["storage", "daily"]).trim(), "already_saved");
    assert_eq!(fs::read_dir(root.join("backups")).unwrap().count(), 1);
    assert_eq!(fs::read(&path).unwrap(), bytes);
    let dst = tempfile::tempdir().unwrap();
    run(
        dst.path(),
        &["storage", "restore", path.to_str().unwrap(), "sample.db"],
    );
    frame(
        dst.path(),
        &["artists", "visible=Studio 01", "absent=Later"],
        &["artist=Studio 01 "],
    );
}

#[test]
fn reducing_retention_only_prunes_owned_daily_packages_after_verification() {
    let dir = sample();
    let root = dir.path();
    let current = daily(root);
    let older = root.join("backups/daily-20000102.sqlite");
    let manual = root.join("backups/daily-20000101.sqlite");
    fs::copy(&current, &older).unwrap();
    run(root, &["storage", "export", manual.to_str().unwrap()]);
    let before = fs::read(&manual).unwrap();
    Connection::open(root.join("sample.db"))
        .unwrap()
        .execute(
            "INSERT OR REPLACE INTO ui_pref(key,value) VALUES('managed_backup_keep_daily','1')",
            [],
        )
        .unwrap();
    assert_eq!(run(root, &["storage", "daily"]).trim(), "already_saved");
    assert!(!older.exists());
    assert_eq!(fs::read(manual).unwrap(), before);
    assert_eq!(
        json(root, &["storage", "inspect", current.to_str().unwrap()])["compatible"],
        true
    );
}

#[test]
fn invalid_latest_snapshot_protects_the_previous_recovery_point_from_rotation() {
    let dir = sample();
    let root = dir.path();
    let current = daily(root);
    let older = root.join("backups/daily-20000101.sqlite");
    fs::copy(&current, &older).unwrap();
    let original = fs::read(&older).unwrap();
    Connection::open(&current)
        .unwrap()
        .execute("UPDATE artist_name SET name='Changed'", [])
        .unwrap();
    Connection::open(root.join("sample.db"))
        .unwrap()
        .execute(
            "INSERT OR REPLACE INTO ui_pref(key,value) VALUES('managed_backup_keep_daily','1')",
            [],
        )
        .unwrap();
    assert!(!command(root, &["storage", "daily"]).status.success());
    assert_eq!(fs::read(older).unwrap(), original);
    assert_eq!(
        json(
            root,
            &["storage", "inspect", "backups/daily-20000101.sqlite"]
        )["compatible"],
        true
    );
}
