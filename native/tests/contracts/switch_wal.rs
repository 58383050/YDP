use super::*;
use std::{fs, os::windows::fs::OpenOptionsExt};

const SWITCH: &[&str] = &["headless", "--restore", "chosen.db", "safety"];

// Copy a quiescent WAL pair while its last connection is still open.
// The destination has no writer, no shared-memory index and no checkpoint.
fn pending_wal() -> TempDir {
    let source = sample();
    let dir = tempfile::tempdir().unwrap();
    let root = dir.path();
    let db = Connection::open(source.path().join("sample.db")).unwrap();
    db.execute_batch(
        "PRAGMA journal_mode=WAL; PRAGMA wal_checkpoint(TRUNCATE);
        PRAGMA wal_autocheckpoint=0;",
    )
    .unwrap();
    fs::copy(source.path().join("sample.db"), root.join("chosen.db")).unwrap();
    db.execute_batch("UPDATE artist_name SET name='WalCommit' WHERE id=1;")
        .unwrap();
    for file in ["sample.db", "sample.db-wal"] {
        fs::copy(source.path().join(file), root.join(file)).unwrap();
    }
    assert_eq!(
        fs::read(root.join("sample.db")).unwrap(),
        fs::read(root.join("chosen.db")).unwrap()
    );
    assert!(root.join("sample.db-wal").metadata().unwrap().len() > 32);
    dir
}

fn fail_at(root: &Path, file: &str) {
    let lock = fs::OpenOptions::new()
        .read(true)
        .share_mode(3)
        .open(root.join(file))
        .unwrap();
    assert!(!command(root, SWITCH).status.success());
    drop(lock);
    assert!(root.join("safety/selected.db").is_file());
    assert!(!root.join("safety/sample.db").exists());
}

#[test]
fn successful_switch_does_not_replay_old_wal_on_selected_database() {
    let d = pending_wal();
    assert!(run(d.path(), SWITCH).contains("artist=Studio 01 "));
    frame(d.path(), &[], &["artist=Studio 01 "]);
}

#[test]
fn safety_copy_can_reconstruct_committed_changes_without_shm() {
    let d = pending_wal();
    let old = fs::read(d.path().join("sample.db-wal")).unwrap();
    run(d.path(), SWITCH);
    let safety = d.path().join("safety");
    assert_eq!(fs::read(safety.join("sample.db-wal")).unwrap(), old);
    frame(&safety, &[], &["artist=WalCommit "]);
}

#[test]
fn failed_main_rename_preserves_real_wal_for_immediate_restart() {
    let d = pending_wal();
    let root = d.path();
    let before = fs::read(root.join("sample.db-wal")).unwrap();
    fail_at(root, "sample.db");
    assert_eq!(fs::read(root.join("sample.db-wal")).unwrap(), before);
    assert!(!root.join("safety/sample.db-wal").exists());
    frame(root, &[], &["artist=WalCommit "]);
}

#[test]
fn locked_wal_keeps_the_original_pair_usable() {
    let d = pending_wal();
    fail_at(d.path(), "sample.db-wal");
    frame(d.path(), &[], &["artist=WalCommit "]);
}

#[test]
fn failed_switch_can_retry_with_a_fresh_safety_location() {
    let d = pending_wal();
    let root = d.path();
    fail_at(root, "sample.db");
    let retry = ["headless", "--restore", "chosen.db", "retry"];
    assert!(run(root, &retry).contains("artist=Studio 01 "));
    frame(&root.join("retry"), &[], &["artist=WalCommit "]);
}

#[test]
fn corrupt_candidate_does_not_discard_the_live_wal() {
    let d = pending_wal();
    let root = d.path();
    fs::write(root.join("chosen.db"), b"truncated").unwrap();
    assert!(!command(root, SWITCH).status.success());
    assert!(!root.join("safety/sample.db-wal").exists());
    frame(root, &[], &["artist=WalCommit "]);
}

#[test]
fn selected_database_with_its_own_wal_is_restored_as_one_snapshot() {
    let d = pending_wal();
    let root = d.path();
    for suffix in ["", "-wal"] {
        fs::rename(
            root.join(format!("sample.db{suffix}")),
            root.join(format!("input.db{suffix}")),
        )
        .unwrap();
    }
    fs::rename(root.join("chosen.db"), root.join("sample.db")).unwrap();
    let wal = fs::read(root.join("input.db-wal")).unwrap();
    run(root, &["headless", "--restore", "input.db", "safety"]);
    assert_eq!(fs::read(root.join("input.db-wal")).unwrap(), wal);
    frame(root, &[], &["artist=WalCommit "]);
    frame(&root.join("safety"), &[], &["artist=Studio 01 "]);
}

#[test]
fn online_backup_of_wal_pair_is_independently_readable_in_delete_mode() {
    let d = pending_wal();
    let out = tempfile::tempdir().unwrap();
    let file = out.path().join("sample.db");
    run(d.path(), &["storage", "backup", file.to_str().unwrap()]);
    assert_eq!(fs::read_dir(out.path()).unwrap().count(), 1);
    let db = Connection::open(&file).unwrap();
    for (sql, expected) in [
        ("PRAGMA journal_mode", "delete"),
        ("PRAGMA quick_check", "ok"),
        ("SELECT name FROM artist_name WHERE rowid=1", "WalCommit"),
    ] {
        assert_eq!(
            db.query_row(sql, [], |r| r.get::<_, String>(0)).unwrap(),
            expected
        );
    }
}
