use super::feed::{feed as status, live};
use super::*;
use r275_lab::storage::Writer;
use serde_json::json;

const RUNNING: &str = "INSERT INTO similarity_round(id,artist_id,created_at) VALUES(2,1,200);";

// tests/integration/similarity/105-grill-cold.test.mjs — D004.
#[test]
fn cold_badge_waits_for_every_older_active_round_in_either_completion_order() {
    for ids in [[2, 3], [3, 2]] {
        let d = seeded("INSERT INTO similarity_round(id,artist_id,created_at)
            VALUES(2,1,100),(3,1,200);
            INSERT INTO similarity_round(id,artist_id,created_at,status,completed_at,completed_seq)
            VALUES(4,1,300,'completed',310,2)");
        let root = d.path();
        for (seq, id) in [3, 4].into_iter().zip(ids) {
            let feed = status(root);
            assert_eq!(feed["similarity"], "red");
            assert_eq!(feed["cards"][0]["code"], "A01");
            assert_eq!(feed["cards"][0]["count"], 1);
            inject(root, &format!("UPDATE similarity_round SET status='completed',
                completed_at=400+{seq},completed_seq={seq} WHERE id={id}"));
        }
        let done = status(root);
        assert_eq!(done["similarity"], "green");
        assert!(done["cards"].as_array().unwrap().iter().all(|c| c["code"] != "A01"));
        inject(root, "INSERT INTO artist(id,status) VALUES(2,'confirmed');
            INSERT INTO artist_selection VALUES(2);
            INSERT INTO similarity_round(id,artist_id,created_at) VALUES(5,2,600)");
        let peer = status(root);
        assert_eq!(peer["similarity"], "red");
        let alert = peer["cards"].as_array().unwrap().iter().find(|c| c["code"]=="A01").unwrap();
        assert_eq!(alert["items"].as_array().unwrap().len(), 1);
        assert_eq!(alert["items"][0]["id"], 2);
        assert_eq!(alert["items"][0]["state"], "running");
    }
}
const FAILED: &str = "INSERT INTO similarity_pair(artist_id,work_id,peer_work_id,pair_state,
    pair_origin,reason,created_at) VALUES(1,3,4,'failed','new','cover_unavailable',12);";

#[test]
fn selected_artist_without_a_completed_baseline_keeps_the_badge_red() {
    let dir = seeded(
        "INSERT INTO artist(id,status) VALUES(2,'confirmed');
        INSERT INTO artist_selection VALUES(2);",
    );
    let root = dir.path();
    let feed = status(root);
    assert_eq!(feed["similarity"], "red");
    let group = &feed["cards"][0];
    assert_eq!(group["code"], "A01");
    assert_eq!(group["count"], 1);
    assert_eq!(group["items"][0]["id"], 2);
    assert_eq!(group["items"][0]["state"], "pending");
    inject(root, "DELETE FROM artist_selection WHERE artist_id=2;");
    assert_eq!(
        status(root),
        json!({"cards":[],"similarity":"green","unread":0})
    );
    frame(root, &["toggle"], &["page=0/0 "]);
    assert_eq!(status(root)["similarity"], "empty");
    frame(root, &["toggle"], &["page=1/4 count=40 first=1 "]);
    assert_eq!(
        status(root),
        json!({"cards":[],"similarity":"green","unread":0})
    );
}

#[test]
fn background_round_stays_visible_but_only_selected_artists_control_badge_color() {
    let dir = seeded(
        "INSERT INTO artist(id,status) VALUES(2,'confirmed');
        INSERT INTO similarity_round(artist_id,created_at) VALUES(2,200);",
    );
    let root = dir.path();
    let first = status(root);
    assert_eq!(first["similarity"], "green");
    assert_eq!(first["cards"][0]["items"][0]["selected"], 0);
    inject(root, "INSERT INTO artist_selection VALUES(2);");
    let both = status(root);
    assert_eq!(both["similarity"], "red");
    assert_eq!(both["cards"][0]["items"][0]["selected"], 1);
    inject(root, "DELETE FROM artist_selection;");
    let empty = status(root);
    assert_eq!(empty["similarity"], "empty");
    assert_eq!(empty["cards"], first["cards"]);
}

#[test]
fn partial_release_requires_completion_of_the_matching_crawl_round() {
    let dir = seeded(
        "UPDATE crawl_work SET release_state='partial_released' WHERE work_id=3;
        UPDATE similarity_round SET related_round_id=9 WHERE id=1;",
    );
    let root = dir.path();
    let feed = status(root);
    assert_eq!(feed["similarity"], "red");
    assert_eq!(feed["cards"][0]["items"][0]["state"], "pending");
    inject(
        root,
        "INSERT INTO similarity_round(artist_id,status,related_round_id,created_at,
        completed_at,completed_seq) VALUES(1,'completed',1,200,250,2);",
    );
    assert_eq!(status(root)["similarity"], "green");
}

#[test]
fn a_pending_gate_takes_precedence_over_prior_success_and_blocks_the_card() {
    let dir = seeded("UPDATE crawl_work SET release_state='gate_pending' WHERE work_id=1;");
    assert_eq!(status(dir.path())["similarity"], "red");
    frame(
        dir.path(),
        &["open", "visible=Y 2", "absent=相似 #1"],
        &["detail=2 "],
    );
    inject(
        dir.path(),
        "UPDATE crawl_work SET release_state='released' WHERE work_id=1;",
    );
    assert_eq!(status(dir.path())["similarity"], "green");
    frame(dir.path(), &["open", "visible=Y 1"], &["detail=1 "]);
}

#[test]
fn failed_pair_shows_retry_until_success_and_never_implies_a_match() {
    let dir = seeded(FAILED);
    let root = dir.path();
    let feed = status(root);
    assert_eq!(feed["similarity"], "red");
    assert_eq!(feed["cards"][0]["items"][0]["state"], "failed");
    frame(
        root,
        &["click=1170,415", "visible=相似度检索待重试", "absent=清除"],
        &["panel=Some(Notices)"],
    );
    assert_eq!(json(root, &["matrix", "related", "1", "3"]), json!([]));
    run(
        root,
        &["matrix", "put", "1", "4", "-", "3", "-", "new", "-", "17"],
    );
    assert_eq!(status(root)["similarity"], "green");
    assert_eq!(
        run(root, &["matrix", "get", "1", "3", "-", "4", "-"]).trim(),
        "completed no_match new"
    );
}

#[test]
fn incomplete_completion_receipt_cannot_turn_the_badge_green() {
    let dir = seeded("UPDATE similarity_round SET completed_at=NULL;");
    let root = dir.path();
    assert_eq!(status(root)["similarity"], "red");
    inject(
        root,
        "UPDATE similarity_round SET completed_at=200,completed_seq=NULL;",
    );
    assert_eq!(status(root)["similarity"], "red");
    inject(root, "UPDATE similarity_round SET completed_seq=2;");
    assert_eq!(status(root)["similarity"], "green");
}

#[test]
fn completion_updates_one_live_entry_and_clearing_it_survives_refresh() {
    for (reordered, title) in [
        (0, "相似度检索完成"),
        (1, "相似度检索完成，瀑布流顺序已重排"),
    ] {
        let dir = seeded(RUNNING);
        let root = dir.path();
        let writer = Writer::open(&root.join("sample.db")).unwrap();
        let start = live(&writer, &["feed", "A01"]);
        assert_eq!(start["unread"], 0);
        assert_eq!(start["cards"][0]["items"][0]["title"], "相似度检索中");
        inject(
            root,
            &format!(
                "UPDATE similarity_round SET status='completed',completed_seq=2,
            completed_at=210,reordered={reordered} WHERE id=2;"
            ),
        );
        let done = live(&writer, &["feed"]);
        assert_eq!(done["similarity"], "green");
        assert_eq!(done["unread"], 1);
        assert_eq!(done["cards"].as_array().unwrap().len(), 1);
        let card = &done["cards"][0];
        assert_eq!(card["key"], start["cards"][0]["key"]);
        assert_eq!(card["resolved"], true);
        assert_eq!(card["count"], 1);
        assert_eq!(card["items"][0]["roundId"], 2);
        assert_eq!(card["items"][0]["title"], title);
        assert_eq!(live(&writer, &["feed", "A01"])["unread"], 0);
        assert_eq!(live(&writer, &["clear", "A01"])["cards"], json!([]));
        assert_eq!(live(&writer, &["feed"])["cards"], json!([]));
        writer.shutdown().unwrap();
        assert_eq!(status(root)["cards"], json!([]));
    }
}

#[test]
fn overlapping_rounds_wait_for_last_completion_and_use_its_actual_reorder_verdict() {
    let dir = seeded(RUNNING);
    let root = dir.path();
    inject(
        root,
        "INSERT INTO similarity_round(id,artist_id,created_at) VALUES(3,1,205);",
    );
    let writer = Writer::open(&root.join("sample.db")).unwrap();
    assert_eq!(live(&writer, &["feed"])["cards"][0]["count"], 1);
    inject(
        root,
        "UPDATE similarity_round SET status='completed',completed_seq=2,
        completed_at=220,reordered=1 WHERE id=3;",
    );
    let pending = live(&writer, &["clear", "all"]);
    assert_eq!(pending["similarity"], "red");
    assert_eq!(pending["cards"][0]["resolved"], false);
    assert_eq!(pending["cards"][0]["items"][0]["title"], "相似度检索中");
    inject(
        root,
        "UPDATE similarity_round SET status='completed',completed_seq=3,
        completed_at=240,reordered=0 WHERE id=2;",
    );
    let done = live(&writer, &["feed"]);
    assert_eq!(done["similarity"], "green");
    assert_eq!(done["cards"][0]["items"][0]["roundId"], 2);
    assert_eq!(done["cards"][0]["items"][0]["title"], "相似度检索完成");
    writer.shutdown().unwrap();
}

#[test]
fn a_running_cluster_cannot_reorder_the_reader_until_completion() {
    let dir = seeded(RUNNING);
    let root = dir.path();
    inject(
        root,
        "INSERT INTO similarity_cluster(id,round_id,artist_id,anchor_work_id)
        VALUES(2,2,1,1);
        INSERT INTO similarity_cluster_member(cluster_id,work_id) VALUES(2,1),(2,4);",
    );
    frame(root, &["open", "label=›", "visible=Y 2"], &["detail=2 "]);
    inject(
        root,
        "UPDATE similarity_round SET status='completed',completed_seq=2,
        completed_at=230,reordered=1 WHERE id=2;",
    );
    frame(
        root,
        &["open", "label=›", "visible=Y 4", "label=›", "visible=Y 2"],
        &["detail=2 ", "visited=3 "],
    );
}

#[test]
fn same_work_pages_are_distinct_and_reverse_lookups_reuse_only_the_exact_pair() {
    let dir = sample();
    let root = dir.path();
    run(
        root,
        &[
            "matrix",
            "put",
            "1",
            "3",
            "p10",
            "3",
            "p2",
            "admission",
            "-",
            "5",
        ],
    );
    run(
        root,
        &["matrix", "put", "1", "3", "p2", "3", "p10", "new", "-", "6"],
    );
    for (artist, a, b, expected) in [
        ("1", "p2", "p10", "completed no_match admission"),
        ("1", "p10", "p2", "completed no_match admission"),
        ("1", "p1", "p2", "missing"),
        ("1", "-", "p10", "missing"),
        ("2", "p2", "p10", "missing"),
    ] {
        assert_eq!(
            run(root, &["matrix", "get", artist, "3", a, "3", b]).trim(),
            expected
        );
    }
    assert_eq!(json(root, &["matrix", "related", "1", "3"]), json!([]));
}

#[test]
fn rejecting_a_self_pair_does_not_create_a_fact_for_another_page() {
    let dir = sample();
    let root = dir.path();
    let bad = command(
        root,
        &["matrix", "put", "1", "4", "p0", "4", "p0", "new", "-", "7"],
    );
    assert!(!bad.status.success());
    assert_eq!(
        run(root, &["matrix", "get", "1", "4", "p0", "4", "p1"]).trim(),
        "missing"
    );
    assert_eq!(status(root)["similarity"], "green");
}

#[test]
fn completed_match_cannot_be_replaced_by_a_late_negative() {
    let dir = seeded(
        "INSERT INTO similarity_pair(artist_id,work_id,peer_work_id,pair_state,
        pair_result,pair_origin,created_at) VALUES(1,3,4,'completed','match','admission',1);",
    );
    let root = dir.path();
    run(
        root,
        &["matrix", "put", "1", "4", "-", "3", "-", "new", "-", "2"],
    );
    assert_eq!(
        run(root, &["matrix", "get", "1", "4", "-", "3", "-"]).trim(),
        "completed match admission"
    );
    assert_eq!(json(root, &["matrix", "related", "1", "3"]), json!([4]));
}

#[test]
fn transitive_cycles_exclude_self_and_cannot_cross_pages_or_artist_boundaries() {
    let dir = seeded(
        "INSERT INTO similarity_pair(artist_id,work_id,page_key,peer_work_id,
        peer_page_key,pair_state,pair_result,pair_origin,created_at) VALUES
        (1,3,NULL,4,'p0','completed','match','new',1),
        (1,4,'p0',5,NULL,'completed','match','new',2),
        (1,3,NULL,5,NULL,'completed','match','new',3),
        (1,4,'p1',6,NULL,'completed','match','new',4),
        (2,5,NULL,7,NULL,'completed','match','new',5);",
    );
    let root = dir.path();
    for (artist, work, expected) in [
        ("1", "3", json!([4, 5])),
        ("1", "6", json!([4])),
        ("1", "4", json!([3, 5, 6])),
        ("2", "5", json!([7])),
    ] {
        assert_eq!(json(root, &["matrix", "related", artist, work]), expected);
    }
    inject(root, "DELETE FROM similarity_pair WHERE artist_id=1 AND work_id=3 AND peer_work_id=5;");
    assert_eq!(run(root, &["matrix","get","1","3","-","5","-"]).trim(), "missing");
    for (start, expected) in [("3", json!([4,5])), ("5", json!([3,4])), ("6", json!([4]))] {
        assert_eq!(json(root, &["matrix","related","1",start]), expected);
    }
}
