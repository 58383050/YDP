use super::*;
use r275_lab::storage::Writer;
use serde_json::json;

pub(super) fn feed(root: &Path) -> Value {
    json(root, &["review", "feed"])
}

pub(super) fn live(writer: &Writer, args: &[&str]) -> Value {
    let request: Vec<_> = args.iter().map(|s| s.to_string()).collect();
    r275_lab::review::run(writer, &request).unwrap()
}

const TASKS: &str = "INSERT INTO artist(id,status) VALUES(2,'confirmed');
    INSERT INTO crawl_task(id,round_id,artist_id,status,created_at,updated_at)
    VALUES(11,1,1,'queued',1,7),(12,1,1,'queued',1,8),(13,1,2,'queued',1,9);";

#[test]
fn repeated_failures_choose_the_newest_target_per_artist_and_cause() {
    let dir = seeded(TASKS);
    let root = dir.path();
    inject(
        root,
        r#"INSERT INTO crawl_task_event(task_id,ts,kind,detail_json) VALUES
        (11,100,'failure','{"reason":"reset"}'),(12,300,'failure','{"reason":"reset"}'),
        (11,200,'failure','{"reason":"busy"}'),(13,400,'failure','{"reason":"reset"}');"#,
    );
    let data = feed(root);
    assert_eq!(data["unread"], 1);
    let group = &data["cards"][0];
    assert_eq!(group["code"], "B04");
    assert_eq!(group["zone"], "normal");
    assert_eq!(group["count"], 3);
    for (artist, reason, id, count, last) in [
        (1, "reset", 12, 2, 300),
        (1, "busy", 11, 1, 200),
        (2, "reset", 13, 1, 400),
    ] {
        let row = group["items"]
            .as_array()
            .unwrap()
            .iter()
            .find(|v| v["artistId"] == artist && v["reason"] == reason)
            .unwrap();
        assert_eq!(row["taskId"], id);
        assert_eq!(row["occurrences"], count);
        assert_eq!(row["lastAt"], last);
    }
}

#[test]
fn recovery_cuts_off_earlier_failures_and_finished_tasks_do_not_reopen() {
    let dir = seeded(TASKS);
    let root = dir.path();
    inject(
        root,
        r#"INSERT INTO crawl_task_event(task_id,ts,kind,detail_json) VALUES
        (11,10,'failure','{"type":"fetch"}'),(11,20,'recovery','{}'),
        (11,30,'failure','{"type":"save","reason":"disk"}'),
        (12,15,'failure','{"type":"fetch"}'),(12,16,'recovery','{}');"#,
    );
    let result = feed(root);
    assert_eq!(result["cards"][0]["count"], 1);
    let row = &result["cards"][0]["items"][0];
    assert_eq!(row["reason"], "save");
    assert_eq!(row["occurrences"], 1);
    assert_eq!(row["lastAt"], 30);
    inject(root, "UPDATE crawl_task SET status='done' WHERE id=11;");
    assert_eq!(feed(root)["cards"], json!([]));
}

#[test]
fn only_connection_failures_raise_download_waiting_and_each_page_has_its_own_target() {
    let dir = seeded(
        "UPDATE work_source SET source='P',image_count=3 WHERE work_id=1;
        INSERT INTO download_task(artist_id,work_id,page_index,url,ext,target_rel_path,status,
        attempts,run_epoch,created_at,updated_at,last_error) VALUES
        (1,1,0,'','png','p0.png','failed',3,1,1,2,'download_connection'),
        (1,1,1,'','png','p1.png','failed',2,1,1,2,'download_timeout'),
        (1,1,2,'','png','p2.png','failed',7,1,1,2,'download_http_429'),
        (1,2,0,'','png','other.png','failed',9,1,1,2,'ENOSPC');",
    );
    let root = dir.path();
    let first = feed(root);
    let card = &first["cards"][0];
    assert_eq!(card["code"], "C04");
    assert_eq!(card["zone"], "normal");
    assert_eq!(card["count"], 2);
    for (key, attempts) in [("1:0", 3), ("1:1", 2)] {
        assert!(
            card["items"]
                .as_array()
                .unwrap()
                .iter()
                .any(|v| v["id"] == key && v["occurrences"] == attempts)
        );
    }
    inject(
        root,
        "UPDATE download_task SET last_error='download_http_503' WHERE work_id=1 AND page_index=0;",
    );
    let remaining = feed(root);
    assert_eq!(remaining["cards"][0]["count"], 1);
    assert_eq!(remaining["cards"][0]["items"][0]["id"], "1:1");
    inject(
        root,
        "UPDATE download_task SET status='completed' WHERE page_index=1;",
    );
    assert_eq!(feed(root)["cards"], json!([]));
}

const DPY: &str = "INSERT INTO dpy_computation(id,decision_seq,created_at) VALUES(1,5,1);
    INSERT INTO dpy_target(computation_id,artist_id,platform,status,decision_seq)
    VALUES(1,1,'P','partial',5),(1,1,'Y','failed',5);";

#[test]
fn newer_marker_decision_supersedes_only_its_own_site() {
    let dir = seeded(DPY);
    let root = dir.path();
    let first = feed(root);
    assert_eq!(first["cards"][0]["code"], "A15");
    assert_eq!(first["cards"][0]["zone"], "important");
    assert_eq!(first["cards"][0]["count"], 2);
    assert_eq!(feed(root), first);
    inject(
        root,
        "INSERT INTO dpy_computation(id,decision_seq,created_at) VALUES(2,6,2);
        INSERT INTO dpy_target(computation_id,artist_id,platform,status,decision_seq)
        VALUES(2,1,'P','completed',6);",
    );
    let active = feed(root);
    assert_eq!(active["cards"][0]["count"], 1);
    assert_eq!(active["cards"][0]["items"][0]["platform"], "Y");
    inject(
        root,
        "UPDATE dpy_target SET status='completed' WHERE platform='Y';",
    );
    assert_eq!(feed(root)["cards"], json!([]));
}

#[test]
fn important_groups_precede_ordinary_reviews_in_the_same_drawer() {
    let dir = seeded(DPY);
    let root = dir.path();
    inject(
        root,
        "INSERT INTO platform_account(id,platform,account_uid,platform_username,created_at)
        VALUES(11,'D','77','D user',1);
        INSERT INTO gallery_account_health(account_id,login_state) VALUES(11,'lapsed');
        INSERT INTO similarity_round(artist_id,created_at) VALUES(1,202);
        INSERT INTO review_item(kind,subject_key) VALUES('artist_label','Label');",
    );
    let data = feed(root);
    let codes: Vec<_> = data["cards"]
        .as_array()
        .unwrap()
        .iter()
        .map(|c| &c["code"])
        .collect();
    assert_eq!(codes, ["A02", "A01", "A15", "S10-2"]);
    frame(
        root,
        &[
            "next",
            "click=1170,415",
            "visible=重要通知|前往账号管理|相似度检索中|普通通知|定位审核项",
            "absent=清除",
            "back",
        ],
        &["page=2/4 count=40 first=41 ", "panel=None"],
    );
}

#[test]
fn account_fault_ignores_voided_events_and_keeps_the_exact_identity() {
    let dir = seeded(
        "INSERT INTO account(id,artist_id,platform,account_uid) VALUES(21,1,'P','992');
        INSERT INTO account_fault(id,account_id) VALUES(3,21);
        INSERT INTO fault_event(account_fault_id,at,event_type,voided) VALUES
        (3,10,'404',0),(3,17,'404',0),(3,19,'404',1),(3,20,'voided_audit',0);",
    );
    let root = dir.path();
    let data = feed(root);
    let card = &data["cards"][0];
    assert_eq!(card["code"], "G174");
    assert_eq!(
        card["items"][0],
        json!({"id":3,"accountId":21,"artistId":1,
        "uid":"992","platform":"P","kind":"homepage_404","occurrences":2,"lastAt":17})
    );
    frame(
        root,
        &[
            "click=1170,415",
            "visible=992",
            "visible=发生 2 次",
            "label=定位画师",
            "visible=Studio 01",
        ],
        &["panel=Some(Artists)"],
    );
    inject(
        root,
        "UPDATE account_fault SET state='resolved' WHERE id=3;",
    );
    assert_eq!(feed(root)["cards"], json!([]));
}

const REVIEWS: &str = "INSERT INTO review_item(id,kind,subject_key)
    VALUES(1,'artist_label','a'),(2,'artist_label','b');";

#[test]
fn a_visible_group_counts_once_and_a_new_object_reopens_its_unread_badge() {
    let dir = seeded(REVIEWS);
    let root = dir.path();
    let writer = Writer::open(&root.join("sample.db")).unwrap();
    let first = live(&writer, &["feed"]);
    assert_eq!(first["unread"], 1);
    assert_eq!(first["cards"][0]["count"], 2);
    assert_eq!(live(&writer, &["feed", "S10-2"])["unread"], 0);
    assert_eq!(live(&writer, &["clear", "S10-2"])["cards"][0]["count"], 2);
    inject(
        root,
        "INSERT INTO review_item(kind,subject_key) VALUES('artist_label','c');",
    );
    let changed = live(&writer, &["feed"]);
    assert_eq!(changed["unread"], 1);
    assert_eq!(changed["cards"][0]["count"], 3);
    assert_eq!(live(&writer, &["feed", "S10-2"])["unread"], 0);
    writer.shutdown().unwrap();
    assert_eq!(feed(root)["unread"], 1);
}

#[test]
fn clearing_one_resolved_card_preserves_the_other_and_restart_drops_both_histories() {
    let dir = seeded(REVIEWS);
    let root = dir.path();
    inject(
        root,
        "INSERT INTO review_item(id,kind,subject_key) VALUES(3,'source_conflict','88');",
    );
    let writer = Writer::open(&root.join("sample.db")).unwrap();
    assert_eq!(live(&writer, &["feed", "G499"])["unread"], 1);
    for id in ["1", "2", "3"] {
        live(&writer, &["decide", id, "reject"]);
    }
    let resolved = live(&writer, &["feed"]);
    assert_eq!(resolved["unread"], 2);
    let mut codes: Vec<_> = resolved["cards"].as_array().unwrap().iter()
        .map(|c| c["code"].as_str().unwrap()).collect();
    codes.sort_unstable();
    assert_eq!(codes, ["G499", "S10-2"]);
    assert!(
        resolved["cards"]
            .as_array()
            .unwrap()
            .iter()
            .all(|c| c["resolved"] == true)
    );
    let cleared = live(&writer, &["clear", "G499"]);
    assert_eq!(cleared["cards"].as_array().unwrap().len(), 1);
    assert_eq!(cleared["cards"][0]["code"], "S10-2");
    assert_eq!(cleared["cards"][0]["resolved"], true);
    writer.shutdown().unwrap();
    let restarted = feed(root);
    assert_eq!(restarted["cards"], json!([]));
    assert_eq!(restarted["unread"], 0);
    assert_eq!(json(root, &["review", "pending"])["items"], json!([]));
}

#[test]
fn new_ordinary_groups_prepend_but_recurrence_keeps_its_previous_position() {
    let dir = seeded(REVIEWS);
    let root = dir.path();
    let writer = Writer::open(&root.join("sample.db")).unwrap();
    live(&writer, &["feed", "S10-2"]);
    inject(
        root,
        "INSERT INTO binding_candidate(artist_id,platform,account_uid) VALUES(1,'P','761');",
    );
    let added = live(&writer, &["feed", "A04"]);
    assert_eq!(added["cards"][0]["code"], "A04");
    assert_eq!(added["unread"], 0);
    inject(root, "UPDATE review_item SET status='resolved';");
    assert_eq!(
        live(&writer, &["feed", "S10-2"])["cards"][1]["resolved"],
        true
    );
    inject(root, "UPDATE review_item SET status='open' WHERE id=1;");
    let again = live(&writer, &["feed"]);
    assert_eq!(again["cards"].as_array().unwrap().len(), 2);
    let card = &again["cards"][1];
    assert_eq!(card["code"], "S10-2");
    assert_eq!(card["count"], 1);
    assert_eq!(card["resolved"], false);
    assert_eq!(again["unread"], 1);
    writer.shutdown().unwrap();
}
