use super::feed::live;
use super::*;
use r275_lab::storage::Writer;
use serde_json::json;

fn tasks() -> TempDir {
    seeded(
        "INSERT INTO crawl_task(id,artist_id,round_id,status,created_at,updated_at)
        VALUES(10,1,1,'queued',1,2),(20,1,1,'queued',1,3);",
    )
}

#[test]
fn retry_and_resolution_keep_historical_http_evidence_separate_from_active_alerts() {
    let d = tasks();
    let root = d.path();
    inject(
        root,
        r#"INSERT INTO crawl_task_event(task_id,ts,kind,detail_json) VALUES
        (10,2,'failure','{"reason":"timeout"}'),
        (20,3,'native_http','{"result":"http_429","url":"private-value"}'),
        (20,4,'failure','{"reason":"timeout"}');"#,
    );
    let diagnostic = || json(root, &["review", "diagnostics"]);
    let feed = || json(root, &["review", "feed"]);
    let first = feed();
    let item = &first["cards"][0]["items"][0];
    assert_eq!(item["taskId"], 20, "EA-268-05");
    assert_eq!(item["occurrences"], 2, "EA-266-04");
    let log = diagnostic();
    assert_eq!(
        log["requests"][1],
        json!({"taskId":20,"ts":3,"kind":"native_http","http":429}),
        "EA-1018"
    );
    assert!(!log.to_string().contains("private-value"), "EA-1018");
    inject(
        root,
        r#"INSERT INTO crawl_task_event(task_id,ts,kind,detail_json)
        VALUES(20,5,'recovery','{"result":"http_200"}');
        UPDATE crawl_task SET status='done' WHERE id=20;"#,
    );
    let next = feed();
    assert_eq!(next["cards"].as_array().unwrap().len(), 1, "EA-272-02");
    let remaining = &next["cards"][0];
    assert_eq!(remaining["code"], "B04", "EA-272-02");
    assert_eq!(remaining["count"], 1, "EA-268-05");
    assert_eq!(
        remaining["items"],
        json!([{
            "id":"1:timeout","taskId":10,"artistId":1,"state":"queued",
            "reason":"timeout","occurrences":1,"lastAt":2
        }]),
        "EA-272-02 EA-268-05"
    );
    let after = diagnostic();
    assert_eq!(
        after["requests"][0],
        json!({"taskId":20,"ts":5,"kind":"recovery","http":200}),
        "EA-274-03"
    );
    assert_eq!(
        &after["requests"].as_array().unwrap()[1..],
        log["requests"].as_array().unwrap(),
        "EA-260-03"
    );
    assert!(
        after["tasks"]
            .as_array()
            .unwrap()
            .contains(&json!({"status":"done","count":1,"failures":0})),
        "EA-266-04"
    );
}

#[test]
fn failure_link_tracks_the_exact_artist_and_reloads_only_unresolved_tasks() {
    let d = tasks();
    let root = d.path();
    inject(
        root,
        r#"INSERT INTO crawl_task_event(task_id,ts,kind,detail_json) VALUES
        (10,3,'failure','{"reason":"network reset"}'),
        (20,7,'failure','{"reason":"network reset"}');"#,
    );
    for (current, other) in [(20, 10), (10, 20)] {
        let last = gui(
            root,
            &[
                "click=1170,415",
                "visible=network reset",
                &format!("absent=查看任务 #{other}"),
                &format!("label=查看任务 #{current}"),
                &format!("visible=任务 #{current} · 画师 #1"),
                "visible=状态 queued · 失败 0 次",
            ],
        );
        assert!(last.contains("panel=Some(Crawl)"), "EA-262-06 {last}");
        let report = json(root, &["review", "feed"]);
        let item = &report["cards"][0]["items"][0];
        assert_eq!(item["artistId"], 1, "EA-302-05");
        assert_eq!(item["taskId"], current, "EA-302-05");
        inject(
            root,
            &format!("UPDATE crawl_task SET status='done' WHERE id={current}"),
        );
    }
}

#[test]
fn save_failure_is_queryable_without_leaking_local_file_or_making_an_http_call() {
    let d = tasks();
    let root = d.path();
    inject(
        root,
        r#"INSERT INTO log_entry(ts,category,level,message,detail_json)
        VALUES(7,'task','ERROR','private-location','{"token":"private-token"}');
        INSERT INTO crawl_task_event(task_id,ts,kind,detail_json)
        VALUES(10,7,'failure','{"type":"save","reason":"private-location"}');"#,
    );
    let log = json(root, &["review", "diagnostics"]);
    assert_eq!(
        log["errors"],
        json!([{"ts":7,"category":"task","level":"error"}]),
        "EA-263-05"
    );
    assert_eq!(
        log["requests"],
        json!([{"ts":7,"kind":"failure","taskId":10,"http":null}]),
        "EA-263-05"
    );
    assert!(!log.to_string().contains("private-"), "EA-1018");
    let feed = json(root, &["review", "feed"]);
    assert_eq!(feed["cards"][0]["items"][0]["reason"], "save", "EA-268-05");
    assert_eq!(feed["cards"][0]["items"][0]["taskId"], 10, "EA-268-05");
}

#[test]
fn completed_cluster_is_published_once_and_notified_without_returning_to_the_artist() {
    let d = seeded(
        "INSERT INTO similarity_round(id,artist_id,created_at) VALUES(2,1,200);
        INSERT INTO similarity_cluster(id,round_id,artist_id,anchor_work_id) VALUES(2,2,1,1);
        INSERT INTO similarity_cluster_member(cluster_id,work_id) VALUES(2,1),(2,4);",
    );
    let root = d.path();
    let prior = gui(root, &["open", "label=›", "visible=Y 2"]);
    assert!(prior.contains("detail=2 "), "EA-910 {prior}");
    let writer = Writer::open(&root.join("sample.db")).unwrap();
    let before = live(&writer, &["feed", "A01"]);
    assert_eq!(
        before["cards"][0]["items"][0]["title"], "相似度检索中",
        "EA-810"
    );
    inject(
        root,
        "UPDATE similarity_round SET status='completed',completed_seq=2,completed_at=230,reordered=1 WHERE id=2;",
    );
    let done = live(&writer, &["feed"]);
    assert_eq!(
        done["cards"][0]["items"][0]["title"], "相似度检索完成，瀑布流顺序已重排",
        "EA-810"
    );
    assert_eq!(done["cards"][0]["key"], before["cards"][0]["key"], "EA-810");
    assert_eq!(done["cards"].as_array().unwrap().len(), 1, "EA-810");
    writer.shutdown().unwrap();
    let last = gui(
        root,
        &[
            "open",
            "visible=Y 1",
            "label=›",
            "visible=Y 4",
            "label=›",
            "visible=Y 2",
        ],
    );
    assert!(
        last.contains("detail=2 ") && last.contains("visited=3 "),
        "EA-910 {last}"
    );
}

#[test]
fn saved_pair_reused_after_reopening_without_importing_another_page() {
    let d = sample();
    let root = d.path();
    for (a, b) in [("p0", "p1"), ("p1", "p10"), ("p2", "p11")] {
        run(
            root,
            &["matrix", "put", "1", "3", a, "3", b, "admission", "-", "5"],
        );
        run(
            root,
            &["matrix", "put", "1", "3", b, "3", a, "new", "-", "6"],
        );
        for (artist, x, y, expected) in [
            ("1", a, b, "completed no_match admission"),
            ("1", b, a, "completed no_match admission"),
            ("2", a, b, "missing"),
            ("1", "-", b, "missing"),
        ] {
            let value = run(root, &["matrix", "get", artist, "3", x, "3", y]);
            assert_eq!(value.trim(), expected, "EA-687 {artist} {x} {y}");
        }
    }
    assert_eq!(
        json(root, &["matrix", "related", "1", "3"]),
        json!([]),
        "distinct pages must not collapse"
    );
}
