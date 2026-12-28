use r275_lab::{
    Result, migrate,
    storage::{Writer, backup, restore},
};
use rusqlite::Connection;
use std::{
    fs,
    path::{Path, PathBuf},
    sync::{Arc, Mutex, mpsc},
    time::Duration,
};

const WAIT: Duration = Duration::from_secs(10);

fn fixture(version: i32) -> Result<(tempfile::TempDir, PathBuf)> {
    let temp = tempfile::tempdir()?;
    let path = temp.path().join("sample.db");
    let db = Connection::open(&path)?;
    let migrations = Path::new(env!("CARGO_MANIFEST_DIR")).join("../src/server/db/migrations");
    let mut files = fs::read_dir(migrations)?.collect::<std::io::Result<Vec<_>>>()?;
    files.sort_by_key(|f| f.file_name());
    db.execute_batch("BEGIN")?;
    for file in files {
        if file.path().extension().is_some_and(|ext| ext == "sql")
            && file.file_name().to_string_lossy()[..3].parse::<i32>()? <= version
        {
            db.execute_batch(&fs::read_to_string(file.path())?)?;
        }
    }
    db.pragma_update(None, "user_version", version)?;
    db.execute_batch(
        "CREATE TABLE events(id INTEGER PRIMARY KEY, value INTEGER CHECK(value >= 0));
         CREATE TABLE delayed(ref INTEGER REFERENCES events(id) DEFERRABLE INITIALLY DEFERRED);
         COMMIT;",
    )?;
    Ok((temp, path))
}

fn append(value: i64) -> impl FnOnce(&Connection) -> Result<()> {
    move |db| {
        db.execute("INSERT INTO events(value) VALUES(?)", [value])?;
        Ok(())
    }
}

fn values(path: &Path) -> Result<Vec<i64>> {
    let db = Connection::open(path)?;
    Ok(db
        .prepare("SELECT value FROM events ORDER BY id")?
        .query_map([], |r| r.get(0))?
        .collect::<rusqlite::Result<_>>()?)
}

fn hold(writer: &Writer) -> Result<mpsc::Sender<()>> {
    let (entered, ready) = mpsc::channel();
    let (release, wait) = mpsc::channel();
    let _receipt = writer.submit(true, move |_| {
        entered.send(())?;
        wait.recv_timeout(WAIT)?;
        Ok(())
    })?;
    ready.recv_timeout(WAIT)?;
    Ok(release)
}

#[test]
fn wal_single_owner_priority_import_barrier_and_savepoints() -> Result<()> {
    let (_dir, path) = fixture(65)?;
    let writer = Writer::open(&path)?;
    assert!(Writer::open(&path).is_err());
    let release = hold(&writer)?;
    let bg = writer.submit(false, append(2))?;
    let bad = writer.submit(false, |db| {
        append(90)(db)?;
        append(-1)(db)
    })?;
    let fg = writer.submit(true, append(1))?;
    let import = writer.import(|db| {
        let mode: String = db.query_row("PRAGMA journal_mode", [], |r| r.get(0))?;
        assert_eq!(mode, "wal");
        db.execute(
            "INSERT INTO events(value) SELECT sum(value) FROM events",
            [],
        )?;
        Ok(())
    })?;
    let rejected = writer.import(|db| {
        db.execute("DELETE FROM events", [])?;
        Err("import canceled".into())
    })?;
    let later = writer.submit(true, append(4))?;
    assert!(values(&path)?.is_empty());
    release.send(())?;
    writer.shutdown()?;
    for receipt in [fg, bg, import, later] {
        receipt.recv_timeout(WAIT)??;
    }
    assert!(bad.recv_timeout(WAIT)?.is_err());
    assert!(rejected.recv_timeout(WAIT)?.is_err());
    assert_eq!(values(&path)?, [1, 2, 3, 4]);
    Writer::open(&path)?.shutdown()
}

#[test]
fn deferred_commit_failure_rejects_all_writes_in_the_same_batch() -> Result<()> {
    let (_dir, path) = fixture(65)?;
    let writer = Writer::open(&path)?;
    let release = hold(&writer)?;
    let mut receipts = Vec::new();
    // Every batch must fail at the outer commit, even if it contains one item.
    for id in 0..64 {
        receipts.push(writer.submit(false, move |db| {
            append(id)(db)?;
            db.execute("INSERT INTO delayed VALUES(-1)", [])?;
            Ok(())
        })?);
    }
    release.send(())?;
    for receipt in receipts {
        assert!(receipt.recv_timeout(WAIT)?.is_err());
    }
    writer.submit(true, append(77))?.recv_timeout(WAIT)??;
    assert_eq!(values(&path)?, [77]);
    writer.shutdown()
}

#[test]
fn s12_timeout_reopens_admission_and_success_seals_it() -> Result<()> {
    let (_dir, path) = fixture(65)?;
    let writer = Writer::open(&path)?;
    let release = hold(&writer)?;
    assert!(
        writer
            .drain(Duration::ZERO)
            .unwrap_err()
            .to_string()
            .starts_with("503")
    );
    let receipt = writer.submit(false, append(42))?;
    release.send(())?;
    writer.drain(WAIT)?;
    receipt.try_recv()??;
    assert!(writer.submit(true, append(0)).is_err());
    assert!(
        writer
            .drain(WAIT)
            .unwrap_err()
            .to_string()
            .starts_with("409")
    );
    writer.shutdown()?;
    assert_eq!(values(&path)?, [42]);
    Ok(())
}

#[test]
fn snapshot_contains_uncheckpointed_commits_excludes_in_flight_and_restores_separately()
-> Result<()> {
    let (dir, path) = fixture(65)?;
    let writer = Writer::open(&path)?;
    let reader = Connection::open(&path)?;
    reader.execute_batch("BEGIN; SELECT * FROM events")?;
    writer.submit(false, append(7))?.recv_timeout(WAIT)??;
    assert!(fs::metadata(dir.path().join("sample.db-wal"))?.len() > 32);
    let (tx, rx) = mpsc::channel();
    let (finish, wait) = mpsc::channel();
    let pending = writer.submit(true, move |db| {
        append(8)(db)?;
        tx.send(())?;
        wait.recv_timeout(WAIT)?;
        Ok(())
    })?;
    rx.recv_timeout(WAIT)?;
    let snapshot = dir.path().join("snapshot.db");
    backup(&path, &snapshot)?;
    finish.send(())?;
    pending.recv_timeout(WAIT)??;
    drop(reader);
    assert_eq!(values(&path)?, [7, 8]);
    assert!(backup(&path, &snapshot).is_err());
    assert!(restore(&snapshot, &path).is_err());
    let recovered = dir.path().join("recovered.db");
    restore(&snapshot, &recovered)?;
    assert_eq!(values(&recovered)?, [7]);
    Writer::open(&recovered)?.shutdown()?;
    writer.shutdown()
}

#[test]
fn invalid_checks_corruption_and_wrong_version_never_publish() -> Result<()> {
    let (dir, path) = fixture(65)?;
    let output = dir.path().join("restore.db");
    let db = Connection::open(&path)?;
    db.execute_batch("PRAGMA ignore_check_constraints=ON; INSERT INTO events(value) VALUES(-1)")?;
    drop(db);
    assert!(restore(&path, &output).is_err());
    assert!(!output.exists());
    fs::write(&path, b"damaged SQLite file")?;
    assert!(restore(&path, &output).is_err());
    assert!(Writer::open(&path).is_err());
    assert!(Writer::open(&output).is_err());
    assert!(!output.exists());
    assert_eq!(fs::read(&path)?, b"damaged SQLite file");
    Ok(())
}

#[test]
fn migration_safety_includes_committed_wal_and_preserves_sparse_rowids() -> Result<()> {
    let (dir, path) = fixture(64)?;
    let live = Connection::open(&path)?;
    live.execute_batch(
        "PRAGMA journal_mode=WAL; PRAGMA wal_autocheckpoint=0;
         INSERT INTO events(id,value) VALUES(500,123);",
    )?;
    assert!(dir.path().join("sample.db-wal").metadata()?.len() > 32);
    let safety = dir.path().join("before.db");
    migrate(&path, &safety)?;
    live.execute("UPDATE events SET value=456 WHERE id=500", [])?;
    let old = Connection::open(&safety)?;
    let mode: String = old.query_row("PRAGMA journal_mode", [], |r| r.get(0))?;
    let version: i32 = old.query_row("PRAGMA user_version", [], |r| r.get(0))?;
    let value: i32 = old.query_row("SELECT value FROM events WHERE rowid=500", [], |r| r.get(0))?;
    assert_eq!((version, mode.as_str(), value), (64, "delete", 123));
    assert_eq!(values(&path)?, [456]);
    Ok(())
}

#[test]
fn reserved_safety_sidecar_blocks_schema_change_until_retry() -> Result<()> {
    let (dir, path) = fixture(64)?;
    let safety = dir.path().join("before.db");
    let reserved = dir.path().join("before.db.partial-wal");
    fs::write(&reserved, b"occupied")?;
    assert!(migrate(&path, &safety).is_err());
    assert_eq!(fs::read(&reserved)?, b"occupied");
    assert!(!safety.exists());
    assert!(!dir.path().join("before.db.partial").exists());
    let db = Connection::open(&path)?;
    assert_eq!(db.query_row("PRAGMA user_version", [], |r| r.get::<_, i32>(0))?, 64);
    assert!(!db.table_exists(None, "similarity_page")?);
    drop(db);
    fs::remove_file(reserved)?;
    migrate(&path, &safety)?;
    assert!(Connection::open(&path)?.table_exists(None, "similarity_page")?);
    Ok(())
}

#[test]
fn failed_snapshot_integrity_check_leaves_no_published_migration_copy() -> Result<()> {
    let (dir, path) = fixture(64)?;
    let safety = dir.path().join("before.db");
    Connection::open(&path)?.execute_batch(
        "PRAGMA ignore_check_constraints=ON; INSERT INTO events(value) VALUES(-1);",
    )?;
    assert!(migrate(&path, &safety).is_err());
    assert!(!safety.exists());
    assert!(!dir.path().join("before.db.partial").exists());
    assert_eq!(values(&path)?, [-1]);
    Connection::open(&path)?.execute("DELETE FROM events", [])?;
    migrate(&path, &safety)?;
    assert!(safety.is_file());
    Ok(())
}

#[test]
fn migration_captures_real_rowid_ceiling_and_preserves_safety_copy() -> Result<()> {
    let (dir, path) = fixture(64)?;
    assert!(Writer::open(&path).is_err());
    let safety = dir.path().join("safety.db");
    Connection::open(&path)?.execute_batch(
        "INSERT INTO similarity_pair(rowid,artist_id,work_id,peer_work_id,pair_result,
          pair_state,pair_origin,created_at) VALUES(91,1,1,2,'no_match','completed','new',1)",
    )?;
    migrate(&path, &safety)?;
    assert!(migrate(&path, &dir.path().join("repeat.db")).is_err());
    let old = Connection::open(&safety)?;
    assert_eq!(
        old.query_row("PRAGMA user_version", [], |r| r.get::<_, i32>(0))?,
        64
    );
    assert_eq!(
        old.query_row("SELECT rowid FROM similarity_pair", [], |r| r
            .get::<_, i32>(0))?,
        91
    );
    let db = Connection::open(&path)?;
    let view = r275_lab::matrix::Snapshot::open(&db, 1)?;
    assert_eq!(view.origin(1, None, 2, None), Some("new"));
    assert_eq!(
        db.query_row("SELECT count(*) FROM similarity_conversion", [], |r| r
            .get::<_, i64>(0))?,
        0
    );
    assert_eq!(
        db.query_row("SELECT count(*) FROM similarity_pair", [], |r| r
            .get::<_, i64>(0))?,
        0
    );
    let rollback = dir.path().join("rollback.db");
    restore(&safety, &rollback)?;
    let restored = Connection::open(rollback)?;
    assert_eq!(
        restored.query_row("PRAGMA user_version", [], |r| r.get::<_, i32>(0))?,
        64
    );
    assert_eq!(
        restored.query_row("SELECT rowid FROM similarity_pair", [], |r| r
            .get::<_, i32>(0))?,
        91
    );
    Writer::open(&path)?.shutdown()
}

#[test]
fn mid_migration_ddl_failure_rolls_back_and_preserves_original_backup() -> Result<()> {
    let (dir, path) = fixture(64)?;
    let safety = dir.path().join("safety.db");
    let db = Connection::open(&path)?;
    db.execute_batch("CREATE TABLE similarity_tile(conflict INTEGER)")?;
    assert!(migrate(&path, &safety).is_err());
    assert_eq!(
        db.query_row("PRAGMA user_version", [], |r| r.get::<_, i32>(0))?,
        64
    );
    assert!(db.prepare("SELECT * FROM similarity_page").is_err());
    let original = fs::read(&safety)?;
    db.execute_batch("DROP TABLE similarity_tile")?;
    assert!(migrate(&path, &safety).is_err());
    assert_eq!(fs::read(&safety)?, original);
    migrate(&path, &dir.path().join("retry.db"))?;
    assert_eq!(fs::read(&safety)?, original);
    let rollback = dir.path().join("rollback.db");
    restore(&safety, &rollback)?;
    let restored = Connection::open(rollback)?;
    assert_eq!(restored.query_row("PRAGMA integrity_check", [], |r| r.get::<_, String>(0))?, "ok");
    assert_eq!(restored.query_row("PRAGMA user_version", [], |r| r.get::<_, i32>(0))?, 64);
    restored.prepare("SELECT conflict FROM similarity_tile")?;
    assert!(!restored.table_exists(None, "similarity_page")?);
    Writer::open(&path)?.shutdown()
}

#[test]
fn backlog_coalesces_commits_and_reserves_foreground_admission() -> Result<()> {
    let (_dir, path) = fixture(65)?;
    let writer = Writer::open(&path)?;
    let release = hold(&writer)?;
    let observer = Connection::open(&path)?;
    let version: String = observer.query_row("SELECT sqlite_version()", [], |r| r.get(0))?;
    observer.execute_batch("SELECT count(*) FROM events")?;
    let observer = Arc::new(Mutex::new(observer));
    let (batches, observed) = mpsc::channel();
    let mut receipts = Vec::new();
    for n in 1..=2048 {
        let monitor = batches.clone();
        let reader = observer.clone();
        let result = writer.submit(false, move |db| {
            let within: i64 = db.query_row("SELECT count(*) FROM events", [], |r| r.get(0))?;
            // A separate reader sees only the previous commit, so the difference
            // is exactly the number of preceding items in this transaction.
            if n <= 96 {
                let reader = reader.lock().unwrap();
                let outside: i64 =
                    reader.query_row("SELECT count(*) FROM events", [], |r| r.get(0))?;
                monitor.send(within - outside)?;
            }
            append(n)(db)
        });
        match result {
            Ok(receipt) => receipts.push(receipt),
            Err(error) => {
                assert!(error.to_string().starts_with("503"));
                break;
            }
        }
    }
    drop(batches);
    assert!(!receipts.is_empty() && receipts.len() < 2048);
    let priority = writer.submit(true, append(0))?;
    release.send(())?;
    priority.recv_timeout(WAIT)??;
    let accepted = receipts.len();
    for receipt in receipts {
        receipt.recv_timeout(WAIT)??;
    }
    let distances: Vec<_> = observed.into_iter().collect();
    assert!(distances.iter().any(|&n| n > 0));
    assert!(distances.iter().all(|&n| (0..32).contains(&n)));
    assert_eq!(values(&path)?, (0..=accepted as i64).collect::<Vec<_>>());
    eprintln!(
        "SQLite {version}, accepted {accepted}, max in-flight predecessors {:?}",
        distances.iter().max()
    );
    writer.shutdown()
}

#[test]
fn sqlite_page_limit_aborts_partial_job_and_writer_can_continue() -> Result<()> {
    let (_dir, path) = fixture(65)?;
    let writer = Writer::open(&path)?;
    let (code, actual) = mpsc::channel();
    let receipt = writer.submit(true, move |db| {
        let pages: i64 = db.query_row("PRAGMA page_count", [], |r| r.get(0))?;
        db.pragma_update(None, "max_page_count", pages)?;
        append(1)(db)?;
        let result = db.execute("INSERT INTO events(value) VALUES(zeroblob(1048576))", []);
        code.send(result.as_ref().err().and_then(|e| e.sqlite_error_code()))?;
        result?;
        Ok(())
    })?;
    assert!(receipt.recv_timeout(WAIT)?.is_err());
    assert_eq!(
        actual.recv_timeout(WAIT)?,
        Some(rusqlite::ErrorCode::DiskFull)
    );
    writer.submit(true, append(2))?.recv_timeout(WAIT)??;
    assert_eq!(values(&path)?, [2]);
    writer.shutdown()
}

#[test]
fn storage_cli_uses_selected_fixture_and_fails_closed_on_check_violation() -> Result<()> {
    let (dir, path) = fixture(64)?;
    let invoke = |args: &[&str]| -> Result<bool> {
        let output = std::process::Command::new(env!("CARGO_BIN_EXE_r275-lab"))
            .current_dir(dir.path())
            .arg("storage")
            .args(args)
            .output()?;
        Ok(output.status.success())
    };
    assert!(!invoke(&[])?);
    assert!(invoke(&["migrate", "before.db"])?);
    assert!(invoke(&[])?);
    assert!(invoke(&["check"])?);
    assert!(invoke(&["backup", "safe.db"])?);
    Connection::open(&path)?.execute_batch(
        "PRAGMA ignore_check_constraints=ON; INSERT INTO events(value) VALUES(-1)",
    )?;
    assert!(!invoke(&["check"])?);
    assert!(!invoke(&["backup", "bad.db"])?);
    assert!(invoke(&["restore", "safe.db", "fresh.db"])?);
    assert_eq!(values(&path)?, [-1]);
    assert!(values(&dir.path().join("fresh.db"))?.is_empty());
    Ok(())
}
