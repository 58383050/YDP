//! tests/unit/similarity/r6-history.test.mjs 683
//! tests/integration/similarity/step18-20.test.mjs 83–85, 302/320
use super::*;

fn decision_time(lab: &Lab, decision: &str) -> i64 {
    assert_eq!(lab.number("SELECT count(*) FROM work_dedup_pair"), 1);
    lab.number(&format!("SELECT updated_at FROM work_dedup_pair WHERE artist_id=1
        AND work_id=1 AND peer_work_id=2 AND page_key IS NULL AND peer_page_key IS NULL
        AND decision='{decision}'"))
}

// tests/integration/similarity/work-dedup-backfill-strong.test.mjs
#[test]
fn historical_matches_wait_for_both_covers_and_verify_only_cross_site_once() {
    for (site, expected) in [("Y", 0), ("D", 1)] {
        let lab = historical_pair(site);
        lab.cover("1", false);
        let first = lab.call("settle 1 1");
        assert_eq!(first["verified"], 0);
        assert_eq!(first["reused"], 1);
        assert_eq!(first["compared"], 0);
        assert_eq!(lab.number("SELECT count(*) FROM work_dedup_pair"), 0);
        let mut stamp = None;
        lab.cover("2", false);
        for (round, count) in [(2, expected), (3, 0)] {
            lab.next(round);
            let batch = lab.call(&format!("settle 1 {round}"));
            assert_eq!(batch["state"], "completed");
            assert_eq!(batch["verified"], count, "{site}: {batch}");
            assert_eq!(batch["compared"], 0);
            assert_eq!(lab.command("related 1 1"), "[2]");
            if site == "D" {
                let at = decision_time(&lab, "strong_dup");
                assert_eq!(*stamp.get_or_insert(at), at);
            } else {
                assert_eq!(lab.number("SELECT count(*) FROM work_dedup_pair"), 0);
            }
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
        SELECT 1,b.w,b.k,a.w,a.k,
            CASE WHEN a.n=9 AND b.n IN (31,32,63,64) THEN 'match' ELSE 'no_match' END,
            'completed','new',1
        FROM pages a JOIN pages b ON a.n<b.n
        WHERE NOT (a.n=0 AND b.n IN (1,2,30,31,32,33,62,63,64,65,66));
        INSERT INTO similarity_conversion SELECT 0,max(rowid) FROM similarity_pair;
        COMMIT");
    lab.command("migrate");
    // Four sparse matches plus 2196 mapped negatives. The reversed keys
    // 16..33 precede 5 in the historical string ordering.
    assert!(lab.command("verify 1").contains("pairs=2196 mapped=true"));
    for n in [30, 31, 32, 33, 62, 63, 64, 65] {
        let key = format!("{} p{}", 1 + n / 2, n % 2);
        let verdict = if matches!(n, 31 | 32 | 63 | 64) { "match" } else { "no_match" };
        for query in [format!("get 1 5 p1 {key}"), format!("get 1 {key} 5 p1")] {
            assert_eq!(lab.command(&query), format!("completed {verdict} new"));
        }
    }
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

// F332:89,205. Reconcile existing positive evidence without changing its verdict.
fn historical_pair(site: &str) -> Lab {
    let lab = Lab::new();
    lab.add(1, 1, "Y");
    lab.add(1, 2, site);
    lab.sql("UPDATE crawl_work SET release_state='released';
        INSERT INTO similarity_pair(artist_id,work_id,peer_work_id,pair_result,
            pair_state,pair_origin,created_at) VALUES(1,1,2,'match','completed','new',1)");
    lab
}

#[test]
fn a_visual_rejection_is_final_even_when_the_historical_match_remains_related() {
    for (invert, decision) in [(true, "not_dup"), (false, "strong_dup")] {
        let lab = historical_pair("D");
        lab.cover("1", false);
        lab.cover("2", invert);
        let batch = lab.call("settle 1 1");
        assert_eq!(batch["verified"], 1);
        assert_eq!(batch["compared"], 0);
        let expected = format!("SELECT count(*) FROM work_dedup_pair WHERE artist_id=1
            AND work_id=1 AND peer_work_id=2 AND decision='{decision}'");
        assert_eq!(lab.number(&expected), 1);
        let stamp = decision_time(&lab, decision);
        lab.cover("2", !invert);
        lab.next(2);
        let replay = lab.call("settle 1 2");
        assert_eq!(replay["verified"], 0);
        assert_eq!(replay["compared"], 0);
        assert_eq!(decision_time(&lab, decision), stamp);
        assert_eq!(lab.number(&expected), 1);
        assert_eq!(lab.command("related 1 1"), "[2]");
    }
}

#[test]
fn a_corrupt_history_cover_can_be_replaced_without_losing_the_match() {
    for bad in ["1", "2"] {
        let lab = historical_pair("D");
        lab.cover("1", false);
        lab.cover("2", false);
        fs::write(lab.dir.path().join(format!("covers/{bad}.webp")), b"truncated").unwrap();
        assert_eq!(lab.call("settle 1 1")["verified"], 0);
        assert_eq!(lab.number("SELECT count(*) FROM work_dedup_pair"), 0);
        lab.cover(bad, false);
        lab.next(2);
        assert_eq!(lab.call("settle 1 2")["verified"], 1);
        assert_eq!(lab.number("SELECT count(*) FROM work_dedup_pair WHERE decision='strong_dup'"), 1);
        let stamp = decision_time(&lab, "strong_dup");
        assert_eq!(lab.command("related 1 1"), "[2]");
        lab.next(3);
        let replay = lab.call("settle 1 3");
        assert_eq!(replay["verified"], 0);
        assert_eq!(replay["compared"], 0);
        assert_eq!(decision_time(&lab, "strong_dup"), stamp);
        assert_eq!(lab.command("related 1 2"), "[1]");
    }
}

#[test]
fn overlapping_secondary_sources_disqualify_a_historical_cross_site_hit() {
    for (status, count) in [("available", 0), ("unavailable_confirmed", 1)] {
        let lab = historical_pair("D");
        lab.sql(&format!("INSERT INTO work_source(work_id,source,source_pid,status)
            VALUES(2,'Y','other','{status}')"));
        lab.cover("1", false);
        lab.cover("2", false);
        assert_eq!(lab.call("settle 1 1")["verified"], count);
        assert_eq!(lab.command("related 1 1"), "[2]");
        assert_eq!(lab.number("SELECT count(*) FROM work_dedup_pair"), count);
        assert_eq!(lab.number("SELECT count(*) FROM work_dedup_pair WHERE artist_id=1
            AND work_id=1 AND peer_work_id=2 AND page_key IS NULL AND peer_page_key IS NULL
            AND decision='strong_dup'"), count);
    }
}

// B41-15 / F331:172 and F332:89. No preassigned cross-site decision.
// The pixels select a page. This does not establish URL parsing.
#[test]
fn a_gallery_cover_matches_only_its_pixiv_sibling_and_is_not_reverified() {
    for (site, target) in [("G","p1"), ("G","p0"), ("R34","p0"), ("R34","p1")] {
        let lab = Lab::new();
        lab.add(1, 1, "P");
        lab.add(1, 2, site);
        lab.sql("INSERT INTO work_version(work_id,source,source_pid,page_key,created_at)
            VALUES(1,'P','1','p0',1),(1,'P','1','p1',2);
            UPDATE work_source SET image_count=2 WHERE work_id=1;
            UPDATE work_source SET origin_url='https://example.invalid/gallery/cover.png'
                WHERE work_id=2");
        lab.cover("1_p0", target != "p0");
        lab.cover("1_p1", target != "p1");
        lab.cover("2", false);
        let first = lab.call("settle 1 1");
        assert_eq!(first["state"], "completed");
        assert_eq!(first["verified"], 1);
        for page in ["p0","p1"] {
            let verdict = if page == target { "match" } else { "no_match" };
            assert_eq!(lab.command(&format!("get 1 1 {page} 2 -")), format!("completed {verdict} new"));
        }
        let check = || {
            assert_eq!(lab.number("SELECT count(*) FROM work_dedup_pair"), 1);
            assert_eq!(lab.number(&format!("SELECT count(*) FROM work_dedup_pair
                WHERE decision='strong_dup' AND artist_id=1 AND
                ((work_id=1 AND page_key='{target}' AND peer_work_id=2 AND peer_page_key IS NULL)
                OR (peer_work_id=1 AND peer_page_key='{target}' AND work_id=2 AND page_key IS NULL))")), 1);
        };
        check();
        lab.next(2);
        let repeat = lab.call("settle 1 2");
        assert_eq!(repeat["verified"], 0);
        assert_eq!(repeat["compared"], 0);
        check();
    }
}

// B41-16 / F332:205. Late cover availability must not undo manual separation.
#[test]
fn a_manual_decision_during_the_missing_cover_gap_stops_automatic_reconciliation() {
    for site in ["G","R34"] {
        let lab = historical_pair(site);
        lab.cover("1", false);
        assert_eq!(lab.call("settle 1 1")["verified"], 0);
        assert_eq!(lab.number("SELECT count(*) FROM work_dedup_pair"), 0);
        lab.sql("INSERT INTO work_dedup_pair(artist_id,work_id,peer_work_id,decision,basis,updated_at)
            VALUES(1,1,2,'manual_separated','manual',1)");
        lab.cover("2", false);
        for round in [2,3] {
            lab.next(round);
            let batch = lab.call(&format!("settle 1 {round}"));
            assert_eq!(batch["verified"], 0);
            assert_eq!(batch["compared"], 0);
            assert_eq!(lab.command("related 1 1"), "[2]");
            assert_eq!(decision_time(&lab, "manual_separated"), 1);
            assert_eq!(lab.number("SELECT count(*) FROM work_dedup_pair
                WHERE decision='manual_separated' AND basis='manual'"), 1);
        }
    }
}
