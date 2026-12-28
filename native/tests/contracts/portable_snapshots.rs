use super::{backup::daily, *};
use std::{fs, path::PathBuf};

fn pair() -> (TempDir, PathBuf) {
    let d = seeded(
        "INSERT INTO account(artist_id,platform,account_uid) VALUES(1,'P','907123');
        INSERT INTO artist_name(artist_id,name,kind) VALUES(1,'ArchiveAlias','alias');",
    );
    let auto = daily(d.path());
    run(d.path(), &["storage", "export", "manual.db"]);
    (d, auto)
}

fn compare(root: &Path, first: &Path, second: &str) -> Value {
    let report = json(
        root,
        &["storage", "inspect", first.to_str().unwrap(), second],
    );
    assert!(report["differences"].is_object());
    report["differences"].clone()
}

#[test]
fn daily_and_manual_cover_the_same_records_and_relations() {
    let (d, auto) = pair();
    assert_eq!(compare(d.path(), &auto, "manual.db"), serde_json::json!({}));
    let digest = |path: &Path| {
        let db = Connection::open(path).unwrap();
        ["data_hash", "native_relations_hash"].map(|key| {
            let value = db
                .query_row("SELECT value FROM _backup_meta WHERE key=?", [key], |r| {
                    r.get::<_, String>(0)
                })
                .unwrap();
            assert!(!value.is_empty());
            value
        })
    };
    assert_eq!(digest(&auto), digest(&d.path().join("manual.db")));
}

fn standalone(use_daily: bool) -> TempDir {
    let (d, auto) = pair();
    let chosen = if use_daily {
        auto
    } else {
        d.path().join("manual.db")
    };
    let out = tempfile::tempdir().unwrap();
    fs::copy(chosen, out.path().join("only.db")).unwrap();
    drop(d);
    run(out.path(), &["storage", "restore", "only.db", "sample.db"]);
    run(out.path(), &["storage", "check"]);
    out
}

#[test]
fn daily_alone_restores_artist_selection_alias_and_uid() {
    let d = standalone(true);
    frame(
        d.path(),
        &[
            "artists",
            artists::SEARCH,
            "paste=ArchiveAlias",
            "visible=Studio 01",
            "label=重置筛选",
            artists::SEARCH,
            "paste=P/907123",
            "visible=Studio 01",
        ],
        &["artist=Studio 01 "],
    );
}

#[test]
fn manual_alone_restores_the_same_business_rows_as_daily() {
    let a = standalone(false);
    assert_restored(&a.path().join("sample.db"));
}

fn assert_restored(path: &Path) {
    let db = Connection::open(path).unwrap();
    let selected: i64 = db.query_row("SELECT count(*) FROM artist_selection", [], |r| r.get(0)).unwrap();
    assert_eq!(selected, 1);
    let count: i64 = db.query_row(
        "SELECT count(*) FROM account a JOIN artist_name n USING(artist_id)
         JOIN artist_selection s USING(artist_id)
         WHERE s.artist_id=1 AND a.platform='P' AND a.account_uid='907123'
         AND n.kind='alias' AND n.name='ArchiveAlias'",
        [], |r| r.get(0),
    ).unwrap();
    assert_eq!(count, 1);
    assert!(!db.table_exists(None, "_backup_meta").unwrap());
}

#[test]
fn later_export_exposes_only_committed_name_selection_and_account_changes() {
    let (d, auto) = pair();
    let root = d.path();
    let db = Connection::open(root.join("sample.db")).unwrap();
    db.execute_batch(
        "PRAGMA journal_mode=WAL; BEGIN IMMEDIATE;
        UPDATE artist_name SET name='Updated' WHERE id=1;
        DELETE FROM artist_selection;
        INSERT INTO account(artist_id,platform,account_uid) VALUES(1,'Y','907124');",
    )
    .unwrap();
    run(root, &["storage", "export", "pending.db"]);
    db.execute_batch("COMMIT").unwrap();
    run(root, &["storage", "export", "committed.db"]);
    assert_eq!(compare(root, &auto, "pending.db"), serde_json::json!({}));
    let delta = compare(root, &auto, "committed.db");
    assert_eq!(delta["artist_name"]["changed"], 1);
    assert_eq!(delta["account"]["added"], 1);
    assert_eq!(delta["artist_selection"]["removed"], 1);
}

#[test]
fn rolled_back_writes_do_not_change_the_next_manual_package() {
    let (d, auto) = pair();
    inject(
        d.path(),
        "BEGIN; DELETE FROM artist_selection; UPDATE artist_name SET name='Transient' WHERE id=1; ROLLBACK;",
    );
    run(d.path(), &["storage", "export", "after.db"]);
    assert_eq!(compare(d.path(), &auto, "after.db"), serde_json::json!({}));
}

#[test]
fn old_reader_does_not_force_manual_export_to_use_its_stale_view() {
    let d = sample();
    let root = d.path();
    let db = Connection::open(root.join("sample.db")).unwrap();
    db.execute_batch("PRAGMA journal_mode=WAL; BEGIN; SELECT name FROM artist_name;")
        .unwrap();
    inject(root, "UPDATE artist_name SET name='Fresh' WHERE id=1;");
    run(root, &["storage", "export", "fresh.db"]);
    let name = |c: &Connection| {
        c.query_row("SELECT name FROM artist_name WHERE id=1", [], |r| {
            r.get::<_, String>(0)
        })
        .unwrap()
    };
    assert_eq!(name(&db), "Studio 01");
    assert_eq!(
        name(&Connection::open(root.join("fresh.db")).unwrap()),
        "Fresh"
    );
}

#[test]
fn modified_daily_package_fails_closed_and_manual_copy_still_recovers() {
    let (d, auto) = pair();
    Connection::open(&auto)
        .unwrap()
        .execute("DELETE FROM artist_selection", [])
        .unwrap();
    let root = d.path();
    assert!(
        !command(
            root,
            &["storage", "restore", auto.to_str().unwrap(), "fresh.db"]
        )
        .status
        .success()
    );
    assert!(!root.join("fresh.db").exists());
    assert!(!root.join("fresh.db.partial").exists());
    run(root, &["storage", "restore", "manual.db", "fresh.db"]);
    assert_restored(&root.join("fresh.db"));
}

#[test]
fn manual_export_preserves_existing_daily_file_even_when_explicitly_targeted() {
    let (d, auto) = pair();
    let before = fs::read(&auto).unwrap();
    inject(d.path(), "DELETE FROM artist_selection;");
    assert!(
        !command(d.path(), &["storage", "export", auto.to_str().unwrap()])
            .status
            .success()
    );
    assert_eq!(fs::read(auto).unwrap(), before);
}
