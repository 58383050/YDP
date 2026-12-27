use super::*;
use serde_json::json;

const TASK: &str = "INSERT INTO crawl_task(id,artist_id,round_id,status,created_at,updated_at)
    VALUES(10,1,1,'queued',1,2),(20,1,1,'queued',1,3);";

fn report(dir: &TempDir) -> Value {
    json(dir.path(), &["review", "diagnostics"])
}

// tests/unit/perf/diagnostics.test.mjs — bounded public history and redaction.
#[test]
fn diagnostics_bound_both_histories_and_drop_inline_secrets_before_export() {
    let d = seeded(TASK);
    for n in [199, 200, 201] {
        inject(d.path(), &format!(r#"
            DELETE FROM log_entry;
            DELETE FROM crawl_task_event;
            WITH RECURSIVE ids(i) AS (VALUES(1) UNION ALL SELECT i+1 FROM ids WHERE i<{n})
            INSERT INTO log_entry(ts,category,level,message,detail_json)
            SELECT i,'port','ERROR','Authorization: Bearer synthetic-secret',
                '{{"url":"https://synthetic-secret@example.invalid/"}}' FROM ids;
            INSERT INTO crawl_task_event(task_id,ts,kind,detail_json)
            SELECT 10,ts,'native_http','{{"result":"http_429","nested":{{"cookie":"synthetic-secret"}}}}'
            FROM log_entry ORDER BY ts;
        "#));
        let data = report(&d);
        assert!(!data.to_string().contains("synthetic-secret"));
        let expected: Vec<_> = (1..=n).rev().take(200).collect();
        for key in ["requests", "errors"] {
            let rows = data[key].as_array().unwrap();
            let actual: Vec<_> = rows.iter().map(|r| r["ts"].as_i64().unwrap()).collect();
            assert_eq!(actual, expected, "{key} at {n}");
        }
        assert!(data["requests"].as_array().unwrap().iter().all(|r| r["http"] == 429));
        assert_eq!(report(&d), data);
    }
}

#[test]
fn errors_omit_paths_and_nested_credentials_and_exclude_routine_messages() {
    let dir = seeded(
        r#"INSERT INTO log_entry(ts,category,level,message,detail_json) VALUES
        (1,'crawl','WARN','C:\Users\synthetic\private','{"auth":{"token":"fixture"}}'),
        (2,'ui','INFO','not an error',NULL),
        (3,'port','Fatal','\\synthetic\share','{"cookie":"fixture"}');"#,
    );
    assert_eq!(
        report(&dir)["errors"],
        json!([
            {"ts":3,"category":"port","level":"fatal"},
            {"ts":1,"category":"crawl","level":"warn"}
        ])
    );
}

#[test]
fn task_totals_separate_states_without_disclosing_progress_or_artist() {
    let dir = seeded(
        r#"INSERT INTO crawl_task(round_id,artist_id,status,fail_count,
        created_at,updated_at,progress_json) VALUES
        (1,1,'queued',0,1,1,NULL),
        (1,1,'failed_retryable',2,1,2,'{"token":"fixture"}'),
        (1,1,'failed_retryable',5,1,3,'{"path":"/home/fixture"}');"#,
    );
    let data = report(&dir);
    let tasks = data["tasks"].as_array().unwrap();
    assert_eq!(tasks.len(), 2);
    assert!(tasks.contains(&json!({"status":"queued","count":1,"failures":0})));
    assert!(tasks.contains(&json!({"status":"failed_retryable","count":2,"failures":7})));
    assert!(!data.to_string().contains("fixture"));
}

#[test]
fn only_complete_http_codes_survive_and_non_request_events_stay_out() {
    let dir = seeded(TASK);
    inject(
        dir.path(),
        r#"INSERT INTO crawl_task_event(task_id,ts,kind,detail_json) VALUES
        (10,1,'native_http','{"result":"http_503","url":"https://fixture.invalid"}'),
        (10,2,'failure','{"result":"http_400?token=fixture"}'),
        (20,3,'recovery','{"result":"http_600"}'),
        (20,4,'native_http','not json'),
        (20,5,'pair','{"result":"http_200"}');"#,
    );
    assert_eq!(
        report(&dir)["requests"],
        json!([
            {"ts":4,"kind":"native_http","taskId":20,"http":null},
            {"ts":3,"kind":"recovery","taskId":20,"http":null},
            {"ts":2,"kind":"failure","taskId":10,"http":null},
            {"ts":1,"kind":"native_http","taskId":10,"http":503}
        ])
    );
}

#[test]
fn diagnostic_reads_keep_pending_reviews_private_and_leave_failure_evidence_intact() {
    let dir = seeded(TASK);
    let root = dir.path();
    inject(
        root,
        r#"INSERT INTO review_item(kind,subject_key,evidence)
        VALUES('source_conflict','42','[{"note":"private-review"}]');
        INSERT INTO crawl_task_event(task_id,ts,kind,detail_json)
        VALUES(10,1,'failure','{"type":"fetch","reason":"private-error"}');"#,
    );
    let before = json(root, &["review", "feed"]);
    assert_eq!(before["cards"][1]["items"][0]["reason"], "fetch");
    let first = report(&dir);
    assert_eq!(first["requests"][0]["kind"], "failure");
    assert!(!first.to_string().contains("private-"));
    assert_eq!(report(&dir), first);
    assert_eq!(json(root, &["review", "feed"]), before);
    assert_eq!(
        json(root, &["review", "pending"])["items"][0]["evidence"][0]["note"],
        "private-review"
    );
}

#[test]
fn typed_and_unclassified_events_with_the_same_message_have_distinct_targets() {
    let dir = seeded(TASK);
    let root = dir.path();
    inject(
        root,
        r#"INSERT INTO crawl_task_event(task_id,ts,kind,detail_json) VALUES
        (10,1,'failure','{"reason":"reset"}'),
        (20,2,'failure','{"type":"fetch","reason":"reset"}'),
        (10,3,'failure','{"type":"fetch","reason":"busy"}');"#,
    );
    let feed = json(root, &["review", "feed"]);
    let group = &feed["cards"][0];
    assert_eq!(group["code"], "B04");
    let items = group["items"].as_array().unwrap();
    assert_eq!(items.len(), 2);
    for (reason, n, last) in [("reset", 1, 1), ("fetch", 2, 3)] {
        let row = items.iter().find(|v| v["reason"] == reason).unwrap();
        assert_eq!(row["occurrences"], n);
        assert_eq!(row["lastAt"], last);
        assert_eq!(row["taskId"], 10);
    }
}

#[test]
fn recovery_only_retires_events_for_that_task_even_at_the_same_timestamp() {
    let dir = seeded(TASK);
    let root = dir.path();
    inject(
        root,
        r#"INSERT INTO crawl_task_event(task_id,ts,kind,detail_json) VALUES
        (10,5,'failure','{"reason":"lost"}'),(20,5,'failure','{"reason":"lost"}'),
        (10,5,'recovery','{}'),(10,5,'failure','{"type":"save"}');"#,
    );
    let result = json(root, &["review", "feed"]);
    let rows = result["cards"][0]["items"].as_array().unwrap();
    assert_eq!(rows.len(), 2);
    for (reason, task) in [("lost", 20), ("save", 10)] {
        assert!(
            rows.iter()
                .any(|v| v["reason"] == reason && v["taskId"] == task && v["occurrences"] == 1)
        );
    }
}

#[test]
fn failure_drawer_displays_the_group_reason_and_opens_the_newest_task() {
    let dir = seeded(TASK);
    inject(
        dir.path(),
        r#"INSERT INTO crawl_task_event(task_id,ts,kind,detail_json) VALUES
        (20,7,'failure','{"reason":"network reset"}'),
        (10,3,'failure','{"reason":"network reset"}');"#,
    );
    frame(
        dir.path(),
        &[
            "click=1170,415",
            "visible=network reset",
            "visible=发生 2 次",
            "absent=查看任务 #10",
            "label=查看任务 #20",
            "visible=任务 #20 · 画师 #1",
        ],
        &["panel=Some(Crawl)"],
    );
}

#[test]
fn finishing_one_target_reveals_the_older_unresolved_failure_without_double_counting() {
    let dir = seeded(TASK);
    let root = dir.path();
    inject(
        root,
        r#"INSERT INTO crawl_task_event(task_id,ts,kind,detail_json) VALUES
        (10,3,'failure','{"type":"save"}'),(20,7,'failure','{"type":"save"}');"#,
    );
    assert_eq!(
        json(root, &["review", "feed"])["cards"][0]["items"][0]["taskId"],
        20
    );
    inject(root, "UPDATE crawl_task SET status='done' WHERE id=20;");
    let feed = json(root, &["review", "feed"]);
    let row = &feed["cards"][0]["items"][0];
    assert_eq!(row["reason"], "save");
    assert_eq!(row["taskId"], 10);
    assert_eq!(row["lastAt"], 3);
    assert_eq!(row["occurrences"], 1);
}
