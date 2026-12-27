//! tests/unit/similarity/r6-history.test.mjs 683
//! tests/integration/similarity/step18-20.test.mjs 83–85, 302/320
use super::*;

// tests/integration/similarity/work-dedup-backfill-strong.test.mjs
#[test]
fn historical_matches_wait_for_both_covers_and_verify_only_cross_site_once() {
    for (site, expected) in [("Y", 0), ("D", 1)] {
        let lab = Lab::new();
        lab.add(1, 1, "Y");
        lab.add(1, 2, site);
        lab.sql("UPDATE crawl_work SET release_state='released';
            INSERT INTO similarity_pair(artist_id,work_id,peer_work_id,pair_result,
                pair_state,pair_origin,created_at) VALUES(1,1,2,'match','completed','new',1)");
        lab.cover("1", false);
        let first = lab.call("settle 1 1");
        assert_eq!(first["verified"], 0);
        assert_eq!(first["reused"], 1);
        assert_eq!(first["compared"], 0);
        lab.cover("2", false);
        for (round, count) in [(2, expected), (3, 0)] {
            lab.next(round);
            let batch = lab.call(&format!("settle 1 {round}"));
            assert_eq!(batch["state"], "completed");
            assert_eq!(batch["verified"], count, "{site}: {batch}");
            assert_eq!(batch["compared"], 0);
            assert_eq!(lab.command("related 1 1"), "[2]");
        }
    }
}

#[test]
fn reversed_history_leaves_only_word_boundary_holes_and_retries_the_missing_page() {
    let lab = Lab::new();
    // 67 pages of 34 works. Keep sibling pages distinct.
    lab.sql("BEGIN");
    for id in 1..=34 {
        lab.add(1, id, "P");
    }
    lab.sql("WITH RECURSIVE pages(n) AS (VALUES(0) UNION ALL SELECT n+1 FROM pages WHERE n<66)
        INSERT INTO work_version(work_id,source,source_pid,page_key,created_at)
        SELECT 1+n/2,'P',1+n/2,'p'||(n%2),1 FROM pages;
        WITH pages AS (SELECT work_id AS w,page_key AS k,2*(work_id-1)+(page_key='p1') AS n
            FROM work_version)
        INSERT INTO similarity_pair(artist_id,work_id,page_key,peer_work_id,peer_page_key,
            pair_result,pair_state,pair_origin,created_at)
        SELECT 1,b.w,b.k,a.w,a.k,'no_match','completed','new',1
        FROM pages a JOIN pages b ON a.n<b.n
        WHERE NOT (a.n=0 AND b.n IN (1,2,30,31,32,33,62,63,64,65,66));
        INSERT INTO similarity_conversion SELECT 0,max(rowid) FROM similarity_pair;
        COMMIT");
    lab.command("migrate");
    assert!(lab.command("verify 1").contains("pairs=2200 mapped=true"));
    for n in [0, 1, 2, 30, 31, 32, 33, 62, 63, 64, 65] {
        lab.cover(&format!("{}_p{}", 1 + n / 2, n % 2), n != 0);
    }
    let first = lab.call("settle 1 1");
    assert_eq!(first["pages"], 67);
    assert_eq!(first["candidates"], 2211);
    assert_eq!(first["reused"], 2200);
    assert_eq!(first["compared"], 10);
    assert_eq!(first["failed"], 1);
    assert_eq!(first["released"], json!((1..=33).collect::<Vec<_>>()));
    assert_eq!(lab.command("get 1 34 p0 1 p0"), "failed - new");
    lab.cover("34_p0", true);
    let last = &lab.call("resume")[0];
    assert_eq!(last["reused"], 2210);
    assert_eq!(last["compared"], 1);
    assert_eq!(last["decoded"], 2);
    assert_eq!(last["released"], json!([34]));
    for n in [1, 2, 30, 31, 32, 33, 62, 63, 64, 65, 66] {
        let get = format!("get 1 {} p{} 1 p0", 1 + n / 2, n % 2);
        assert_eq!(lab.command(&get), "completed no_match new", "{get}");
    }
    assert_eq!(lab.call("resume"), json!([]));
}
