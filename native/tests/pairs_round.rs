//! Black-box round, publication and replay contracts. No in-process service calls.
use image::{Rgb, RgbImage};
use rusqlite::{Connection, params};
use serde_json::{Value, json};
use std::{
    fs,
    path::Path,
    process::{Command, Output},
};
use tempfile::TempDir;

#[path = "pairs_round/recovery.rs"]
mod recovery;
#[path = "pairs_round/history.rs"]
mod history;

struct Lab {
    db: Connection,
    dir: TempDir,
}

impl Lab {
    fn new() -> Self {
        let dir = tempfile::tempdir().unwrap();
        fs::create_dir(dir.path().join("covers")).unwrap();
        let db = Connection::open(dir.path().join("sample.db")).unwrap();
        let path = Path::new(env!("CARGO_MANIFEST_DIR")).join("../src/server/db/migrations");
        let mut files: Vec<_> = fs::read_dir(path)
            .unwrap()
            .map(|f| f.unwrap().path())
            .filter(|p| p.extension().is_some_and(|s| s == "sql"))
            .collect();
        files.sort();
        db.execute_batch("PRAGMA journal_mode=WAL;BEGIN").unwrap();
        for path in files {
            db.execute_batch(&fs::read_to_string(path).unwrap())
                .unwrap();
        }
        db.execute_batch("PRAGMA user_version=65;
            INSERT INTO artist(id,status) VALUES(1,'confirmed'),(2,'confirmed');
            INSERT INTO artist_selection VALUES(1);
            INSERT INTO source_priority(dimension,source,position) VALUES('image','Y',0),('image','P',1),('image','D',2);
            INSERT INTO crawl_round(id,batch_id,kind,status,started_at) VALUES(1,'one','full-rescan','settling',1);
            INSERT INTO crawl_task(id,artist_id,round_id,status,created_at,updated_at) VALUES(1,1,1,'done',1,2);
            COMMIT;").unwrap();
        Self { db, dir }
    }

    fn run(&self, args: &str) -> Output {
        Command::new(env!("CARGO_BIN_EXE_r275-lab"))
            .current_dir(self.dir.path())
            .arg("matrix")
            .args(args.split_whitespace())
            .output()
            .unwrap()
    }

    fn command(&self, args: &str) -> String {
        let out = self.run(args);
        assert!(
            out.status.success(),
            "{args}: {}",
            String::from_utf8_lossy(&out.stderr)
        );
        String::from_utf8(out.stdout).unwrap().trim().into()
    }
    fn call(&self, args: &str) -> Value {
        serde_json::from_str(&self.command(args)).unwrap()
    }
    fn sql(&self, sql: &str) {
        self.db.execute_batch(sql).unwrap()
    }
    fn number(&self, sql: &str) -> i64 {
        self.db.query_row(sql, [], |r| r.get(0)).unwrap()
    }
    fn cover(&self, key: &str, invert: bool) {
        let pixels = RgbImage::from_fn(128, 128, |x, y| {
            let v = (x + y / 2 + 30) as u8;
            Rgb([if invert { 255 - v } else { v }; 3])
        });
        pixels
            .save(self.dir.path().join(format!("covers/{key}.webp")))
            .unwrap();
    }
    fn add(&self, crawl: i64, work: i64, source: &str) {
        self.db
            .execute("INSERT INTO work(id,created_at) VALUES(?1,?1)", [work])
            .unwrap();
        self.db
            .execute(
                "INSERT INTO work_source(work_id,source,source_pid,posted_at) VALUES(?1,?2,?1,?1)",
                params![work, source],
            )
            .unwrap();
        self.db.execute("INSERT INTO crawl_work(round_id,work_id,source,artist_id,created_at) VALUES(?,?,?,1,1)",params![crawl,work,source]).unwrap();
    }
    fn next(&self, id: i64) {
        self.db.execute("INSERT INTO crawl_round(id,batch_id,kind,status,started_at) VALUES(?1,?1,'incremental','settling',?1)",[id]).unwrap();
        self.db.execute("INSERT INTO crawl_task(artist_id,round_id,status,created_at,updated_at) VALUES(1,?,'done',1,2)",[id]).unwrap();
    }
}

#[test]
fn rescan_gate_partial_and_resume_keep_failed_pairs_until_a_real_retry() {
    let lab = Lab::new();
    for id in 1..=3 {
        lab.add(1, id, "Y");
    }
    lab.cover("1", false);
    lab.cover("2", false);
    lab.sql("UPDATE crawl_task SET status='failed_retryable'");
    assert_eq!(lab.call("settle 1 1")["state"], "scanning");
    assert_eq!(
        lab.number("SELECT count(*) FROM crawl_work WHERE release_state='candidate'"),
        3
    );
    lab.sql("UPDATE crawl_task SET status='done';
        INSERT INTO rescan_queue(id,artist_id,status,created_at,updated_at) VALUES(1,1,'running',1,2);
        INSERT INTO rescan_execution_round VALUES(1,1)");
    assert_eq!(lab.call("settle 1 1")["state"], "scanning");
    lab.sql("UPDATE rescan_queue SET status='done'");
    let partial = lab.call("settle 1 1 2 -");
    assert_eq!(partial["state"], "running");
    assert_eq!(partial["released"], json!([1, 2]));
    assert_eq!(partial["failed"], 2);
    assert_eq!(partial["groups"][0]["kind"], "similarity-group");
    assert!(partial["event"].is_null());
    assert_eq!(lab.number("SELECT count(DISTINCT released_at) FROM crawl_work WHERE release_state='partial_released'"),1);
    assert_eq!(lab.number("SELECT count(*) FROM crawl_task_event WHERE kind='pair' AND json_extract(detail_json,'$.similarityOk')"),2);
    assert_eq!(lab.command("get 1 3 - 1 -"), "failed - new");
    assert_eq!(lab.call("resume")[0]["groups"], json!([]));
    lab.cover("3", true);
    lab.sql("DELETE FROM artist_selection");
    let replay = lab.call("resume");
    let done = &replay[0];
    assert_eq!(done["state"], "completed");
    assert_eq!(done["compared"], 2);
    assert_eq!(done["reused"], 1);
    assert_eq!(done["released"], json!([3]));
    assert_eq!(done["clusterIds"], partial["clusterIds"]);
    assert_eq!(done["event"]["reordered"], false);
    assert_eq!(lab.command("get 1 1 - 3 -"), "completed no_match new");
    assert_eq!(lab.call("resume"), json!([]));
    assert!(lab.call("settle 1 1")["event"].is_null());
    assert_eq!(
        lab.number("SELECT max(completed_seq) FROM similarity_round"),
        1
    );
}

#[test]
fn named_pages_pair_with_each_other_reuse_sparse_and_dense_and_keep_cluster_identity() {
    let lab = Lab::new();
    lab.add(1, 1, "P");
    lab.add(1, 2, "Y");
    lab.add(1, 3, "Y");
    lab.cover("2", true);
    lab.cover("3", false);
    let waiting = lab.call("settle 1 1");
    assert_eq!(waiting["pending"], 1);
    assert_eq!(waiting["pages"], 2);
    lab.sql(
        "INSERT INTO work_version(work_id,source,source_pid,page_key,created_at) VALUES
        (1,'P','1','p0',1),(1,'P','1','p1',1),(1,'P','1','p0',1)",
    );
    lab.cover("1_p0", false);
    lab.cover("1_p1", true);
    let done = lab.call("settle 1 1 1 p1");
    assert_eq!(done["candidates"], 6);
    assert_eq!(done["compared"], 5);
    assert_eq!(done["reused"], 1);
    assert_eq!(done["verified"], 2);
    assert_eq!(lab.command("get 1 1 p1 1 p0"), "completed no_match new");
    assert_eq!(lab.command("get 1 1 p0 3 -"), "completed match new");
    assert_eq!(lab.command("related 1 2"), "[1]");
    assert_eq!(done["clusterIds"].as_array().unwrap().len(), 2);
    lab.next(2);
    lab.add(2, 4, "Y");
    lab.add(2, 5, "Y");
    lab.cover("4", true);
    lab.cover("5", false);
    lab.command("put 1 4 - 1 p0 admission - 5");
    lab.sql("INSERT INTO similarity_pair(artist_id,work_id,page_key,peer_work_id,pair_result,pair_state,pair_origin,reason,created_at)
        VALUES(1,1,'p1',5,'no_match','completed','admission','explicit',4)");
    let added = lab.call("settle 1 2");
    assert_eq!(added["candidates"], 9);
    assert_eq!(added["compared"], 7);
    assert_eq!(added["reused"], 2);
    assert_ne!(added["clusterIds"], done["clusterIds"]);
    assert_eq!(
        lab.command("get 1 5 - 1 p1"),
        "completed no_match admission"
    );
    lab.next(3);
    fs::rename(
        lab.dir.path().join("covers"),
        lab.dir.path().join("offline"),
    )
    .unwrap();
    let unchanged = lab.call("settle 1 3");
    assert_eq!(unchanged["decoded"], 0);
    assert_eq!(unchanged["candidates"], 0);
    assert_eq!(unchanged["clusterIds"], added["clusterIds"]);
}

#[test]
fn prior_failures_do_not_hold_new_round_and_completion_compares_the_full_selected_stream() {
    let lab = Lab::new();
    lab.add(1, 1, "Y");
    lab.add(1, 4, "Y");
    lab.cover("1", false);
    assert_eq!(lab.call("settle 1 1")["pending"], 1);
    lab.next(2);
    lab.add(2, 2, "Y");
    lab.add(2, 3, "Y");
    lab.sql(
        "UPDATE crawl_work SET artist_id=2,release_state='released' WHERE work_id=2;
        INSERT INTO artist_selection VALUES(2)",
    );
    lab.cover("3", false);
    let second = lab.call("settle 1 2");
    assert_eq!(second["released"], json!([3]));
    assert_eq!(second["event"]["reordered"], true);
    assert_eq!(lab.command("get 1 1 - 2 -"), "missing");
    assert_eq!(
        lab.number("SELECT count(*) FROM similarity_round WHERE status='running'"),
        1
    );
    lab.cover("4", true);
    let resumed = lab.call("resume");
    assert_eq!(resumed[0]["compared"], 2);
    assert_eq!(resumed[0]["clusterIds"], second["clusterIds"]);
}

#[test]
fn new_site_requires_all_accounts_all_pages_and_no_unresolved_candidate() {
    let lab = Lab::new();
    for id in 1..=3 {
        lab.add(1, id, if id == 1 { "Y" } else { "D" });
    }
    lab.sql("UPDATE crawl_work SET initial_site=work_id>1,release_state=CASE WHEN work_id=1 THEN 'released' ELSE 'candidate' END;
        INSERT INTO account(artist_id,platform,account_uid,first_full_done) VALUES(1,'D','11',1),(1,'D','12',0)");
    lab.cover("1", false);
    lab.cover("2", false);
    assert_eq!(lab.call("settle 1 1")["released"], json!([]));
    lab.cover("3", true);
    assert_eq!(lab.call("resume")[0]["released"], json!([]));
    lab.sql("UPDATE account SET first_full_done=1");
    lab.next(2);
    lab.add(2, 4, "D");
    lab.cover("4", false);
    lab.sql("UPDATE crawl_work SET initial_site=1 WHERE work_id=4");
    assert_eq!(lab.call("resume")[0]["released"], json!([]));
    let result = lab.call("settle 1 2");
    assert_eq!(result["released"], json!([2, 3, 4]));
    assert_eq!(
        lab.number("SELECT count(DISTINCT released_at) FROM crawl_work WHERE initial_site"),
        1
    );
    assert_eq!(
        lab.number("SELECT count(*) FROM work_dedup_pair WHERE decision='strong_dup'"),
        2
    );
}

#[test]
fn cross_site_only_and_manual_separation_survive_atomic_failure_and_restart() {
    let lab = Lab::new();
    for id in 1..=3 {
        lab.add(1, id, if id == 3 { "D" } else { "Y" });
        lab.cover(&id.to_string(), false);
    }
    lab.sql("INSERT INTO work_dedup_pair(artist_id,work_id,peer_work_id,decision,basis,updated_at) VALUES(1,1,3,'manual_separated','manual',1);
        CREATE TRIGGER stop BEFORE UPDATE OF status ON similarity_round WHEN new.status='completed'
        BEGIN SELECT RAISE(ABORT,'fault'); END");
    assert!(!lab.run("settle 1 1").status.success());
    assert_eq!(lab.number("SELECT count(*) FROM similarity_cluster"), 0);
    assert_eq!(
        lab.number("SELECT count(*) FROM crawl_work WHERE released_at IS NOT NULL"),
        0
    );
    lab.sql("DROP TRIGGER stop");
    let recovered = lab.call("resume");
    assert_eq!(recovered[0]["reused"], 3);
    assert_eq!(recovered[0]["compared"], 0);
    assert_eq!(
        lab.number("SELECT count(*) FROM work_dedup_pair WHERE decision='manual_separated'"),
        1
    );
    assert_eq!(lab.number("SELECT count(*) FROM work_dedup_pair WHERE decision='strong_dup' AND json_extract(metrics_json,'$.score')=1"),1);
    assert_eq!(
        lab.number("SELECT count(*) FROM work_dedup_pair WHERE peer_work_id=2"),
        0
    );
    assert_eq!(
        lab.number("SELECT count(*) FROM similarity_cluster_member"),
        3
    );
}

#[test]
fn incremental_discovery_joins_a_running_rescan_and_waits_for_its_origin_queue() {
    let lab = Lab::new();
    lab.add(1, 1, "Y");
    lab.next(2);
    lab.add(2, 2, "Y");
    lab.cover("1", false);
    lab.cover("2", true);
    lab.sql(
        "UPDATE crawl_task SET status='running' WHERE round_id=1;
        UPDATE crawl_round SET status='running' WHERE id=1",
    );
    assert_eq!(lab.call("settle 1 2")["mergedInto"], 1);
    assert_eq!(
        lab.number(
            "SELECT count(*) FROM crawl_work WHERE round_id=1 AND release_state='candidate'"
        ),
        2
    );
    lab.sql("UPDATE crawl_task SET status='done';
        INSERT INTO rescan_queue(artist_id,status,origin_round_id,created_at,updated_at) VALUES(1,'queued',1,2,2)");
    assert_eq!(lab.call("settle 1 1")["state"], "scanning");
    lab.sql("UPDATE rescan_queue SET status='done'");
    let result = lab.call("settle 1 1");
    assert_eq!(result["released"], json!([1, 2]));
    assert_eq!(
        lab.number(
            "SELECT count(DISTINCT released_at) FROM crawl_work WHERE release_state='released'"
        ),
        1
    );
    assert_eq!(
        lab.number("SELECT count(*) FROM crawl_work WHERE round_id=2 AND release_state='checked'"),
        1
    );
}

#[test]
fn duplicate_projection_collapses_one_cross_site_copy_but_never_a_same_site_chain() {
    for same_site in [false, true] {
        let lab = Lab::new();
        lab.add(1, 1, "Y");
        lab.add(1, 2, "Y");
        lab.add(1, 3, "D");
        lab.cover("1", false);
        lab.cover("2", true);
        lab.cover("3", false);
        if same_site {
            lab.add(1, 4, "Y");
            lab.cover("4", false);
        }
        let result = lab.call("settle 1 1");
        assert_eq!(result["event"]["reordered"], same_site, "{result}");
        let pairs = lab.db.prepare(
            "SELECT work_id,peer_work_id FROM work_dedup_pair
             WHERE decision='strong_dup' ORDER BY work_id,peer_work_id",
        ).unwrap().query_map([], |r| Ok((r.get::<_, i64>(0)?, r.get::<_, i64>(1)?)))
            .unwrap().collect::<rusqlite::Result<Vec<_>>>().unwrap();
        assert_eq!(pairs, if same_site { vec![(1, 3), (3, 4)] } else { vec![(1, 3)] });

        let rows = lab.db.prepare(
            "SELECT w.work_id,s.posted_at,m.cluster_id,m.qualified_new,c.anchor_work_id=w.work_id
             FROM crawl_work w JOIN work_source s ON s.work_id=w.work_id
             LEFT JOIN similarity_cluster_member m ON m.work_id=w.work_id
             LEFT JOIN similarity_cluster c ON c.id=m.cluster_id
             WHERE w.release_state='released' ORDER BY s.posted_at",
        ).unwrap().query_map([], |r| {
            let member = match r.get::<_, Option<i64>>(2)? {
                Some(id) => Some((id, r.get(3)?, r.get(4)?)),
                None => None,
            };
            Ok((r.get::<_, i64>(0)?, r.get(1)?, member))
        }).unwrap().collect::<rusqlite::Result<Vec<_>>>().unwrap();
        let mut visible = Vec::new();
        r275_lab::matrix::visit_publications(
            &lab.db,
            rows.len(),
            |i| (rows[i].0, None, rows[i].1, rows[i].2),
            |block| visible.extend(block.iter().map(|&i| rows[i].0)),
        ).unwrap();
        visible.sort_unstable();
        assert_eq!(visible, if same_site { vec![1, 2, 4] } else { vec![1, 2] });
    }
}

#[test]
fn ten_million_candidates_skip_every_saved_cell_but_visit_an_interior_hole() {
    use sha2::{Digest, Sha256};
    let lab = Lab::new();
    lab.sql("BEGIN;
        WITH RECURSIVE ns(n) AS (VALUES(1) UNION ALL SELECT n+1 FROM ns WHERE n<4473)
        INSERT INTO work(id,created_at) SELECT n,n FROM ns;
        INSERT INTO work_source(work_id,source,source_pid) SELECT id,'Y',id FROM work;
        INSERT INTO crawl_work(round_id,artist_id,source,work_id,created_at,release_state)
          SELECT 1,1,'Y',id,id,'released' FROM work;
        INSERT INTO similarity_page(artist_id,ordinal,work_id) SELECT 1,id-1,id FROM work;
        INSERT INTO similarity_pair(artist_id,work_id,peer_work_id,pair_result,pair_state,pair_origin,created_at)
          VALUES(1,1,2,'match','completed','new',1)");
    let total = 10_001_628usize;
    // Cell zero is a sparse hit. Ordinals 2999 and 124 have no saved answer.
    let hole = 2999 * 2998 / 2 + 124;
    for block in 0..total.div_ceil(4096) {
        let mut bits = [0u8; 1024];
        let mut history = Vec::new();
        for index in 0..4096.min(total - block * 4096) {
            if [0, hole].contains(&(block * 4096 + index)) {
                continue;
            }
            bits[index / 4] |= 1 << ((index % 4) * 2);
            let offset = index * 2;
            if offset < 128 {
                history.push(offset as u8)
            } else {
                history.extend([(offset as u8) | 128, (offset >> 7) as u8]);
            }
            history.extend([0, 0]);
        }
        let digest = Sha256::digest(bits)
            .iter()
            .map(|b| format!("{b:02x}"))
            .collect::<String>();
        lab.db
            .execute(
                "INSERT INTO similarity_tile VALUES(1,?1,?2,?3,?4,0,0)",
                params![block as i64, digest, bits.as_slice(), history],
            )
            .unwrap();
    }
    lab.sql("COMMIT");
    lab.cover("3000", false);
    lab.cover("125", true);
    let report = lab.call("settle 1 1");
    assert_eq!(report["state"], "completed");
    assert_eq!(report["candidates"], total);
    assert_eq!(report["reused"], total - 1);
    assert_eq!(report["decoded"], 2);
    assert_eq!(report["compared"], 1);
    assert_eq!(lab.command("get 1 125 - 3000 -"), "completed no_match new");
    assert!(
        lab.command("verify 1")
            .contains("pairs=10001627 mapped=true")
    );
    assert_eq!(lab.command("related 1 1"), "[2]");
}
