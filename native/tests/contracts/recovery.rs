use super::*;
use std::fs;

fn rejected(root: &Path, args: &[&str], reason: &str) {
    let output = command(root, args);
    let error = String::from_utf8_lossy(&output.stderr);
    assert_eq!(output.status.code(), Some(1), "{args:?}: {error}");
    assert!(error.starts_with("Error: ") && error.contains(reason), "{args:?}: {error}");
}

fn damaged(sql: &str, reason: &str) {
    let d = seeded(sql);
    let root = d.path();
    let before = fs::read(root.join("sample.db")).unwrap();
    rejected(root, &["storage", "check"], reason);
    rejected(root, &["storage", "backup", "bad.db"], reason);
    assert!(!root.join("bad.db").exists());
    assert!(!root.join("bad.db.partial").exists());
    assert_eq!(before, fs::read(root.join("sample.db")).unwrap());
}

#[test]
fn missing_library_is_not_created_by_a_health_check() {
    let d = tempfile::tempdir().unwrap();
    rejected(d.path(), &["storage", "check"], "CannotOpen");
    assert!(!d.path().join("sample.db").exists());
}

#[test]
fn valid_sqlite_header_does_not_excuse_missing_matrix_tables() {
    damaged("DROP TABLE similarity_conversion;", "no such table: similarity_conversion");
}

#[test]
fn foreign_key_orphan_blocks_check_and_snapshot_publication() {
    damaged("PRAGMA foreign_keys=OFF;
        INSERT INTO dpy_target(computation_id,artist_id,platform,decision_seq) VALUES(900,1,'Y',1);", "foreign key violation");
}

#[test]
fn invalid_check_constraint_is_detected_without_repairing_the_source() {
    damaged(
        "PRAGMA ignore_check_constraints=ON;
        INSERT INTO dpy_computation(decision_seq,status,created_at) VALUES(1,'broken',1);",
        "integrity check failed: CHECK constraint failed in dpy_computation",
    );
}

#[test]
fn conversion_cursor_beyond_ceiling_is_not_recoverable_history() {
    damaged("INSERT INTO similarity_conversion(cursor,ceiling) VALUES(8,7);", "invalid conversion");
}

#[test]
fn competing_conversion_checkpoints_block_backup() {
    damaged("INSERT INTO similarity_conversion(cursor,ceiling) VALUES(1,9),(2,9);", "invalid conversion");
}

#[test]
fn selected_snapshot_recovers_into_a_fresh_library_and_preserves_the_damaged_one() {
    let d = sample();
    let root = d.path();
    run(root, &["storage", "backup", "chosen.db"]);
    inject(root, "UPDATE artist_name SET name='Newer' WHERE id=1;");
    run(root, &["storage", "backup", "later.db"]);
    fs::write(root.join("sample.db"), b"damaged library").unwrap();
    rejected(root, &["storage", "check"], "NotADatabase");
    let fresh = root.join("recovered");
    fs::create_dir(&fresh).unwrap();
    run(
        root,
        &["storage", "restore", "chosen.db", "recovered/sample.db"],
    );
    run(&fresh, &["storage", "check"]);
    frame(&fresh, &[], &["artist=Studio 01 ", "count=40 "]);
    assert_eq!(
        fs::read(root.join("sample.db")).unwrap(),
        b"damaged library"
    );
}

#[test]
fn rollback_journal_and_partial_sidecars_prevent_destination_reuse() {
    let d = sample();
    let root = d.path();
    run(root, &["storage", "backup", "chosen.db"]);
    for (i, suffix) in [
        "-journal",
        ".partial",
        ".partial-wal",
        ".partial-shm",
        ".partial-journal",
    ]
    .iter()
    .enumerate()
    {
        let dest = format!("out{i}.db");
        let reserved = root.join(format!("{dest}{suffix}"));
        fs::write(&reserved, b"occupied").unwrap();
        rejected(root, &["storage", "restore", "chosen.db", &dest], "snapshot path already occupied");
        assert!(!root.join(&dest).exists());
        assert_eq!(fs::read(reserved).unwrap(), b"occupied");
    }
}

#[test]
fn truncated_page_set_is_rejected_even_with_an_intact_header() {
    let d = sample();
    let root = d.path();
    run(root, &["storage", "backup", "broken.db"]);
    let path = root.join("broken.db");
    let mut bytes = fs::read(&path).unwrap();
    bytes.truncate(bytes.len() / 2);
    fs::write(&path, &bytes).unwrap();
    rejected(root, &["storage", "inspect", "broken.db"], "DatabaseCorrupt");
    rejected(root, &["storage", "restore", "broken.db", "out.db"], "DatabaseCorrupt");
    assert!(!root.join("out.db").exists());
    assert_eq!(fs::read(path).unwrap(), bytes);
    run(root, &["storage", "check"]);
}

#[test]
fn failed_restore_releases_the_name_for_a_later_valid_selection() {
    let d = sample();
    let root = d.path();
    run(root, &["storage", "backup", "good.db"]);
    inject(
        root,
        "INSERT INTO similarity_conversion(cursor,ceiling) VALUES(-1,0);",
    );
    rejected(root, &["storage", "restore", "sample.db", "fresh.db"], "invalid conversion");
    run(root, &["storage", "restore", "good.db", "fresh.db"]);
    let diff = json(root, &["storage", "inspect", "good.db", "fresh.db"]);
    assert!(diff["differences"].as_object().unwrap().is_empty());
}
