use r275_lab::{
    Result,
    matrix::{self, Snapshot},
    storage::Writer,
};
use rusqlite::Connection;
use std::{fs, process::Command};
use tempfile::TempDir;

fn fixture(legacy: &str) -> Result<(TempDir, Connection)> {
    let tmp = tempfile::tempdir()?;
    let db = Connection::open(tmp.path().join("sample.db"))?;
    db.execute_batch("PRAGMA journal_mode=WAL; PRAGMA wal_autocheckpoint=0;")?;
    db.execute_batch(include_str!(
        "../../src/server/db/migrations/017_similarity.sql"
    ))?;
    db.execute_batch(legacy)?;
    db.execute_batch(include_str!(
        "../../src/server/db/migrations/065_similarity_matrix.sql"
    ))?;
    db.execute_batch("PRAGMA user_version=65;")?;
    Ok((tmp, db))
}

fn cli(tmp: &TempDir, args: &str) -> Result<String> {
    let out = Command::new(env!("CARGO_BIN_EXE_r275-lab"))
        .current_dir(tmp.path())
        .arg("matrix")
        .args(args.split_whitespace())
        .output()?;
    if !out.status.success() {
        return Err(format!("matrix {args}: {}", String::from_utf8_lossy(&out.stderr)).into());
    }
    Ok(String::from_utf8(out.stdout)?.trim().to_owned())
}

const DIGEST: &str = "5905960194ebe84e69c238b33256d7bbe4b1d26cc59e65006ab704669e5effb0";
const HISTORY: &str = "00C80108021307040002";

fn golden(db: &Connection) -> Result<()> {
    db.execute_batch(
        "INSERT INTO similarity_page VALUES
        (8,0,101,NULL),(8,1,202,'p1'),(8,2,202,'p2');",
    )?;
    db.execute(
        "INSERT INTO similarity_tile VALUES
        (8,0,?,CAST(x'39'||zeroblob(1023) AS BLOB),x'00C80108021307040002',90,1)",
        [DIGEST],
    )?;
    Ok(())
}

#[test]
fn writes_js_bytes_and_preserves_completed_pair() -> Result<()> {
    let (tmp, db) = fixture("")?;
    cli(&tmp, "put 8 202 p1 101 - new 3 100")?;
    cli(&tmp, "put 8 101 - 202 p2 reused - 90")?;
    cli(&tmp, "put 8 202 p2 202 p1 admission 0 90")?;
    cli(&tmp, "put 8 202 p2 101 - new 9 1000")?;
    let (hash, history, t, r): (String, String, i64, i64) = db.query_row(
        "SELECT digest,hex(history),last_time,last_round FROM similarity_tile",
        [],
        |row| Ok((row.get(0)?, row.get(1)?, row.get(2)?, row.get(3)?)),
    )?;
    assert_eq!(
        (hash.as_str(), history.as_str(), t, r),
        (DIGEST, HISTORY, 90, 1)
    );
    assert_eq!(
        cli(&tmp, "get 8 202 p1 202 p2")?,
        "completed no_match admission"
    );
    assert!(cli(&tmp, "put 8 101 - 101 - new 1 1").is_err());
    assert!(cli(&tmp, "put 8 101 - 333 - invalid 1 1").is_err());
    assert!(cli(&tmp, "verify 8")?.contains("pairs=3 mapped=true"));
    Ok(())
}

#[test]
fn rebuilds_short_and_same_length_corruption_and_keeps_old_generation() -> Result<()> {
    let (tmp, db) = fixture("")?;
    golden(&db)?;
    let path = tmp.path().join("sample.db.similarity-8.mmap");
    for n in [0, 5, 1024, 2048] {
        fs::write(&path, vec![0xff; n])?;
        let view = Snapshot::open(&db, 8)?;
        assert!(view.is_mapped());
        assert_eq!(view.origin(101, None, 202, Some("p1")), Some("new"));
        assert_eq!(view.origin(202, Some("p2"), 101, None), Some("reused"));
        assert_eq!(
            view.origin(202, Some("p2"), 202, Some("p1")),
            Some("admission")
        );
        assert_eq!(view.origin(202, None, 101, None), None);
        assert_eq!(view.origin(101, None, 101, None), None);
        let bytes = fs::read(&path)?;
        assert_eq!(bytes.len(), 1024);
        assert_eq!(bytes[0], 57);
        assert!(bytes[1..].iter().all(|&v| v == 0));
    }
    let old = Snapshot::open(&db, 8)?;
    cli(&tmp, "put 8 101 - 500 - reused - 301")?;
    let new = Snapshot::open(&db, 8)?;
    assert!(new.is_mapped());
    assert_eq!(old.origin(101, None, 500, None), None);
    assert_eq!(new.origin(101, None, 500, None), Some("reused"));
    assert_eq!(old.origin(101, None, 202, Some("p1")), Some("new"));
    Ok(())
}

#[test]
fn unavailable_cache_does_not_lose_committed_wal_facts() -> Result<()> {
    let (tmp, db) = fixture("")?;
    golden(&db)?;
    fs::create_dir(tmp.path().join("sample.db.similarity-8.mmap"))?;
    let reader = Connection::open(tmp.path().join("sample.db"))?;
    let view = Snapshot::open(&reader, 8)?;
    assert!(!view.is_mapped());
    assert_eq!(view.origin(202, Some("p2"), 101, None), Some("reused"));
    assert!(
        !fs::read_dir(tmp.path())?
            .flatten()
            .any(|p| p.path().extension().is_some_and(|x| x == "tmp"))
    );
    Ok(())
}

#[test]
fn valid_cache_never_masks_authoritative_damage() -> Result<()> {
    let (_tmp, db) = fixture("")?;
    golden(&db)?;
    assert!(Snapshot::open(&db, 8)?.is_mapped());
    for sql in [
        "UPDATE similarity_tile SET digest='bad'",
        "UPDATE similarity_tile SET bits=zeroblob(1024)",
        "UPDATE similarity_tile SET last_round=0",
        "UPDATE similarity_tile SET last_time=9",
        "UPDATE similarity_tile SET block=4",
        "UPDATE similarity_tile SET history=x'80'",
        "UPDATE similarity_tile SET history=x'00C80108001307040002'",
        "UPDATE similarity_tile SET history=x'00C80108021307',last_round=0",
        "UPDATE similarity_tile SET history=x'8000C80108021307040002'",
        "DELETE FROM similarity_page WHERE ordinal=1",
        "DELETE FROM similarity_page WHERE ordinal=2",
    ] {
        db.execute_batch("SAVEPOINT damage")?;
        db.execute_batch(sql)?;
        db.execute_batch("RELEASE damage")?;
        assert!(Snapshot::open(&db, 8).is_err(), "{sql}");
        db.execute_batch("DELETE FROM similarity_tile; DELETE FROM similarity_page;")?;
        golden(&db)?;
    }
    Ok(())
}

#[test]
fn migrate_interrupted_at_cursor_resumes_without_sweeping_new_rows() -> Result<()> {
    let (tmp, db) = fixture(
        "WITH RECURSIVE ids(n) AS (VALUES(1001) UNION ALL
        SELECT n+1 FROM ids WHERE n<1130) INSERT INTO similarity_pair
        SELECT 8,3,1000,NULL,n,NULL,'no_match','completed','new',NULL,n FROM ids;
        INSERT INTO similarity_pair VALUES
        (8,2,2000,NULL,2100,NULL,'match','completed','new',NULL,6),
        (8,2,2000,NULL,2200,NULL,NULL,'failed','new','network',7),
        (8,2,2000,NULL,2300,NULL,'no_match','completed','new','exception',8);",
    )?;
    db.execute_batch(
        "INSERT INTO similarity_pair VALUES
        (8,3,3000,NULL,3100,NULL,'no_match','completed','new',NULL,4);
        CREATE TRIGGER interrupt BEFORE UPDATE ON similarity_conversion
        BEGIN SELECT raise(ABORT,'interrupted'); END;",
    )?;
    assert!(cli(&tmp, "migrate").is_err());
    let scalar = |sql: &str| db.query_row(sql, [], |r| r.get::<_, i64>(0));
    assert_eq!(scalar("SELECT count(*) FROM similarity_page")?, 0);
    assert_eq!(scalar("SELECT count(*) FROM similarity_tile")?, 0);
    assert_eq!(scalar("SELECT count(*) FROM similarity_pair")?, 134);
    assert_eq!(scalar("SELECT cursor FROM similarity_conversion")?, 0);
    db.execute_batch("DROP TRIGGER interrupt;")?;
    let writer = Writer::open(&tmp.path().join("sample.db"))?;
    writer
        .submit(false, |db| {
            assert!(matrix::migrate_slice(db)?);
            Ok(())
        })?
        .recv()??;
    writer.shutdown()?;
    assert_eq!(scalar("SELECT cursor FROM similarity_conversion")?, 128);
    for peer in [1001, 1130] {
        assert_eq!(
            cli(&tmp, &format!("get 8 {peer} - 1000 -"))?,
            "completed no_match new"
        );
    }
    cli(&tmp, "migrate")?;
    cli(&tmp, "migrate")?;
    assert_eq!(scalar("SELECT count(*) FROM similarity_conversion")?, 0);
    assert_eq!(scalar("SELECT count(*) FROM similarity_pair")?, 4);
    assert_eq!(scalar("SELECT max(rowid) FROM similarity_pair")?, 134);
    let view = Snapshot::open(&db, 8)?;
    for peer in 1001..=1130 {
        assert_eq!(view.origin(peer, None, 1000, None), Some("new"));
    }
    assert_eq!(view.origin(3000, None, 3100, None), None);
    assert_eq!(view.origin(2000, None, 2300, None), None);
    assert_eq!(cli(&tmp, "get 8 2200 - 2000 -")?, "failed - new");
    cli(&tmp, "put 8 2000 - 2200 - admission 9 999")?;
    assert_eq!(
        scalar("SELECT last_time FROM similarity_tile WHERE block=2")?,
        7
    );
    assert_eq!(
        scalar("SELECT last_round FROM similarity_tile WHERE block=2")?,
        3
    );
    Ok(())
}

#[test]
fn pinned_wal_generation_is_consistent_and_uncommitted_bytes_stay_private() -> Result<()> {
    let (tmp, db) = fixture("")?;
    golden(&db)?;
    let path = tmp.path().join("sample.db.similarity-8.mmap");
    db.execute_batch("BEGIN; SELECT count(*) FROM similarity_tile;")?;
    cli(&tmp, "put 8 101 - 800 - new 4 200")?;
    assert_eq!(Snapshot::open(&db, 8)?.origin(101, None, 800, None), None);
    db.execute_batch("ROLLBACK;")?;
    assert_eq!(
        Snapshot::open(&db, 8)?.origin(101, None, 800, None),
        Some("new")
    );
    let committed = fs::read(&path)?;
    db.execute_batch("BEGIN; DELETE FROM similarity_tile; DELETE FROM similarity_page;")?;
    golden(&db)?;
    let private = Snapshot::open(&db, 8)?;
    assert!(!private.is_mapped());
    assert_eq!(private.origin(101, None, 800, None), None);
    assert_eq!(fs::read(&path)?, committed);
    db.execute_batch("ROLLBACK;")?;
    assert_eq!(
        Snapshot::open(&db, 8)?.origin(101, None, 800, None),
        Some("new")
    );
    Ok(())
}

#[test]
fn malformed_cursor_cannot_silently_drop_migration_work() -> Result<()> {
    let (tmp, db) = fixture("")?;
    for state in ["(-1,2)", "(3,2)", "(0,2),(1,2)"] {
        db.execute_batch(&format!(
            "DELETE FROM similarity_conversion;
            INSERT INTO similarity_conversion VALUES {state}"
        ))?;
        let cursors = || -> rusqlite::Result<Vec<(i64, i64)>> {
            db.prepare("SELECT cursor, ceiling FROM similarity_conversion ORDER BY cursor, ceiling")?
                .query_map([], |row| Ok((row.get(0)?, row.get(1)?)))?
                .collect()
        };
        let before = cursors()?;
        for command in ["verify", "migrate"] {
            assert!(cli(&tmp, command).is_err());
            assert_eq!(cursors()?, before, "{command} changed {state}");
        }
    }
    Ok(())
}

#[test]
fn projection_handles_sparse_extents_bit_4095_and_word_boundaries() -> Result<()> {
    let (tmp, db) = fixture("")?;
    db.execute_batch(
        "WITH RECURSIVE ids(n) AS (VALUES(0) UNION ALL SELECT n+1 FROM ids WHERE n<181)
      INSERT INTO similarity_page SELECT 8,n,n+1000,NULL FROM ids;",
    )?;
    cli(&tmp, "put 8 1000 - 1091 - admission - 10")?;
    cli(&tmp, "put 8 1001 - 1091 - reused 4 11")?;
    cli(&tmp, "put 8 1094 - 1181 - new - 11")?;
    let view = Snapshot::open(&db, 8)?;
    let bytes = fs::read(tmp.path().join("sample.db.similarity-8.mmap"))?;
    assert_eq!(bytes.len(), 3072);
    assert_eq!((bytes[1023], bytes[1024], bytes[2048]), (192, 2, 1));
    let mut peers = vec![(1091, None); 34];
    peers[31] = (1000, None);
    peers[32] = (1001, None);
    peers[33] = (1094, None);
    let rows = view.project(&[(1091, None), (1181, None), (999, None)], &peers)?;
    assert_eq!(rows, vec![1 << 31, 1, 0, 2, 0, 0]);
    assert_eq!(view.origin(1181, None, 1094, None), Some("new"));
    assert_eq!(view.origin(1140, None, 1000, None), None);
    assert!(view.project(&[(1091, None)], &[])?.is_empty());
    Ok(())
}

#[test]
fn details_follow_real_ids_completed_clusters_and_page_exact_live_links() -> Result<()> {
    let (tmp, db) = fixture("")?;
    db.execute_batch(
        "INSERT INTO similarity_round(id,artist_id,status,created_at,completed_seq)
      VALUES(1,8,'completed',1,1),(2,8,'completed',1,2),(3,8,'running',3,NULL);
      INSERT INTO similarity_cluster VALUES(1,1,8,101,NULL),(2,2,8,101,NULL),(3,3,8,101,NULL);
      INSERT INTO similarity_cluster_member(cluster_id,work_id,page_key) VALUES
      (1,777,NULL),(2,101,NULL),(2,908,'1'),(3,888,NULL);
      INSERT INTO similarity_pair VALUES
      (8,3,309,NULL,908,'1','match','completed','admission',NULL,4),
      (8,3,310,NULL,908,'2','match','completed','new',NULL,4),
      (8,3,309,NULL,800,NULL,'match','completed','new',NULL,4),
      (9,3,309,NULL,900,NULL,'match','completed','new',NULL,4);",
    )?;
    assert_eq!(matrix::related(&db, 8, 101)?, vec![309, 800, 908]);
    assert_eq!(matrix::related(&db, 8, 800)?, vec![101, 309, 908]);
    assert_eq!(cli(&tmp, "related 9 309")?, "[900]");
    assert!(matrix::related(&db, 8, 1)?.is_empty());
    Ok(())
}
