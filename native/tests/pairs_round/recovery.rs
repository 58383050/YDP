//! tests/integration/crawl/637-candidate-gate-recovery.test.mjs
//! tests/unit/perf/new-site-gate-stall.test.mjs (#83–85, functional boundaries).
use super::*;

fn catalog(sites: [&str; 3]) -> Lab {
    let lab = Lab::new();
    for (id, site) in (1..=3).zip(sites) {
        lab.add(1, id, site);
    }
    lab.cover("1", false);
    lab.cover("2", true);
    lab
}

fn complete(lab: &Lab, expected: Value) -> Value {
    let replay = lab.call("resume");
    assert_eq!(replay.as_array().unwrap().len(), 1);
    assert_eq!(replay[0]["released"], expected);
    assert_eq!(replay[0]["state"], "completed");
    assert_eq!(lab.call("resume"), json!([]));
    replay
}

#[test]
fn missing_pixiv_pages_hold_only_pixiv_until_the_page_list_arrives() {
    for initial in [0, 1] {
        let lab = catalog(["Y", "D", "P"]);
        lab.sql(&format!("UPDATE crawl_work SET initial_site={initial}"));
        let first = lab.call("settle 1 1");
        assert_eq!(first["released"], json!([1, 2]));
        assert_eq!(first["pages"], 2);
        assert_eq!(first["pending"], 1);
        assert_eq!(lab.call("resume")[0]["released"], json!([]));
        lab.sql("INSERT INTO work_version(work_id,source,source_pid,page_key,created_at)
            VALUES(3,'P','3','p0',1),(3,'P','3','p1',1),(3,'P','3','p1',2)");
        lab.cover("3_p0", true);
        lab.cover("3_p1", false);
        let finished = &complete(&lab, json!([3]))[0];
        assert_eq!(finished["failed"], 0);
        assert_eq!(finished["pages"], 4);
        assert_eq!(finished["candidates"], 6);
        assert_eq!(finished["compared"], 5);
        assert_eq!(finished["reused"], 1);
        for (key, verdict) in [("p0", "match"), ("p1", "no_match")] {
            assert_eq!(lab.command(&format!("get 1 2 - 3 {key}")), format!("completed {verdict} new"));
        }
        assert_eq!(lab.command("get 1 3 p0 3 p1"), "completed no_match new");
    }
}

#[test]
fn a_missing_cover_holds_siblings_only_for_the_first_site_batch() {
    for (initial, early, late) in [
        (0, json!([1, 2]), json!([3])),
        (1, json!([1]), json!([2, 3])),
    ] {
        let lab = catalog(["Y", "D", "D"]);
        lab.sql(&format!("UPDATE crawl_work SET initial_site={initial} WHERE source='D'"));
        let result = lab.call("settle 1 1");
        assert_eq!(result["released"], early);
        assert_eq!(result["failed"], 2);
        assert_eq!(lab.command("get 1 1 - 3 -"), "failed - new");
        assert_eq!(lab.command("get 1 2 - 3 -"), "failed - new");
        assert_eq!(lab.call("resume")[0]["released"], json!([]));
        lab.cover("3", true);
        let replay = complete(&lab, late);
        assert_eq!(replay[0]["reused"], 1);
        assert_eq!(replay[0]["compared"], 2);
        assert_eq!(lab.command("get 1 3 - 2 -"), "completed match new");
        assert_eq!(lab.command("get 1 1 - 3 -"), "completed no_match new");
    }
}

#[test]
fn another_sites_unfinished_account_does_not_hold_the_healthy_first_batch() {
    for (site, early, late) in [
        ("D", json!([1]), json!([2, 3])),
        ("Y", json!([2, 3]), json!([1])),
    ] {
        let lab = catalog(["Y", "D", "D"]);
        lab.cover("3", false);
        lab.sql(&format!("UPDATE crawl_work SET initial_site=1;
            INSERT INTO account(artist_id,platform,account_uid,first_full_done)
            VALUES(1,'{site}','101',1),(1,'{site}','102',0)"));
        assert_eq!(lab.call("settle 1 1")["released"], early);
        assert_eq!(lab.call("resume")[0]["released"], json!([]));
        lab.sql("UPDATE account SET first_full_done=1 WHERE account_uid='102'");
        complete(&lab, late);
    }
}
