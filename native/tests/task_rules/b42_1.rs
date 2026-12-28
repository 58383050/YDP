//! Only exercise controls the desktop exposes. Source summaries are not
//! expandable result cards, and a batch monitor is not a history paginator.
use crate::transport;
use crate::desktop_fixture::{run, sample};
use rusqlite::Connection;
use serde_json::{Value, json};
use std::path::Path;

fn sql(root: &Path, script: &str) {
    Connection::open(root.join("sample.db")).unwrap().execute_batch(script).unwrap();
}

fn read(root: &Path, args: &[&str]) -> Value {
    serde_json::from_str(&run(root, args)).unwrap()
}

fn monitor(root: &Path, name: &str) -> Value {
    read(root, &["crawl", "monitor", name])
}

fn diagnostics(root: &Path) -> Value {
    read(root, &["review", "diagnostics"])
}

fn panel(root: &Path, actions: &[&str]) {
    let mut args = vec!["headless", "next"];
    args.extend_from_slice(actions);
    let log = run(root, &args);
    let frame = log.lines().rev().find(|line| line.starts_with("peak=")).unwrap();
    assert!(frame.contains("panel=Some(Crawl)"), "{frame}");
    assert!(frame.contains("page=2/4 count=40 first=41 "), "{frame}");
}

const BELL: &str = "click=1170,415";
const DASH: &str = "click=988,32";
const CLOSE: &str = "label=收起详情";
const NARROW: &str = "viewport=850x900";
const WIDE: &str = "viewport=1500x960";
const RESET: &str = "viewport=1200x800";
const Y: &str = "visible=Y   failed_retryable   1 项   失败 3 次";
const P: &str = "visible=P   failed_retryable   1 项   失败 5 次";
const D: &str = "visible=D   done   1 项   失败 0 次";
const A: &str = "visible=任务 #73 · 画师 #1";
const B: &str = "visible=任务 #82 · 画师 #2";
const NO_A: &str = "absent=任务 #73 · 画师 #1";
const NO_B: &str = "absent=任务 #82 · 画师 #2";
const FIRST: &str = "label=查看任务 #73";
const SECOND: &str = "label=查看任务 #82";

fn library() -> tempfile::TempDir {
    let dir = sample();
    sql(dir.path(), r#"
        INSERT INTO artist(id,status) VALUES(2,'confirmed');
        INSERT INTO artist_name(artist_id,name,kind) VALUES(2,'Second','current');
        INSERT INTO crawl_round(id,batch_id,kind,status,started_at) VALUES
          (24,'native/older','incremental','settling',1),
          (25,'native/current','incremental','running',10);
        INSERT INTO crawl_task(id,round_id,artist_id,status,created_at,updated_at,
          fail_count,progress_json) VALUES
          (73,25,1,'failed_retryable',10,13,3,'{"site":"Y"}'),
          (82,25,2,'failed_retryable',10,14,5,'{"site":"P"}'),
          (93,24,1,'done',1,8,0,'{"site":"D"}');
        INSERT INTO crawl_task_event(task_id,ts,kind,detail_json) VALUES
          (73,13,'native_http','{"result":"timeout"}'),
          (82,14,'native_http','{"result":"http_503"}');"#);
    dir
}

// Highest task ID belongs to an older round of the first artist.
#[test]
fn reopening_keeps_exact_target_until_replaced_or_process_ends() {
    let dir = library();
    let root = dir.path();
    let before = monitor(root, "current");
    let events = diagnostics(root);
    assert_eq!(before["tasks"][0]["last"]["result"], "timeout");
    assert_eq!(before["tasks"][1]["last"]["result"], "http_503");
    panel(root, &[
        BELL, FIRST, A, NO_B, Y, P, D, "visible=状态 failed_retryable · 失败 3 次",
        DASH, NO_A, "absent=目录任务", DASH, A, "absent=任务 #93 · 画师 #1",
        "back", BELL, SECOND, B, NO_A, "visible=状态 failed_retryable · 失败 5 次",
        "absent=状态 failed_retryable · 失败 3 次", DASH, NO_B, DASH, B, NO_A,
        "absent=任务 #93 · 画师 #1", Y, P, D,
    ]);
    panel(root, &["crawl", Y, P, D, NO_A, NO_B, "absent=收起详情"]);
    assert_eq!(monitor(root, "current"), before);
    assert_eq!(diagnostics(root), events);
}

// Explicit close must survive a resize and re-entry.
#[test]
fn narrow_return_does_not_reselect_or_mutate_task_data() {
    let dir = library();
    let root = dir.path();
    let facts = || (monitor(root, "current"), monitor(root, "older"), diagnostics(root));
    let before = facts();
    panel(root, &[
        BELL, FIRST, A, WIDE, A, NARROW, A, Y, P, D,
        "absent=主导航", "absent=手动重试", "absent=http_503", "absent=timeout",
        CLOSE, NO_A, NO_B, "absent=收起详情", "visible=抓取 / 继续", "visible=完整重扫",
        WIDE, Y, P, D, RESET, DASH, "absent=目录任务", DASH, Y, NO_A, NO_B,
        "back", BELL, SECOND, B, NO_A, NARROW, CLOSE, NO_B, "idle", NO_A, NO_B, P, D,
    ]);
    assert_eq!(facts(), before);
}

// No request evidence is distinct from a successful empty response.
#[test]
fn missing_evidence_never_borrows_another_round_or_creates_an_alert() {
    let dir = library();
    let root = dir.path();
    sql(root, r#"INSERT INTO crawl_task(id,round_id,artist_id,status,created_at,
        updated_at,fail_count,progress_json)
        VALUES(94,25,1,'queued',10,15,0,'{"site":"D"}');"#);
    let current = monitor(root, "current");
    let old = monitor(root, "older");
    assert_eq!(old["tasks"].as_array().unwrap().len(), 1);
    assert_eq!(old["tasks"][0]["task"], 93);
    assert_eq!(old["tasks"][0]["status"], "done");
    assert_eq!(current["tasks"].as_array().unwrap().len(), 3);
    let pending = &current["tasks"][2];
    assert_eq!(pending, &json!({"task":94,"artist":1,"site":"D","status":"queued",
        "updated":15,"failures":0,"last":null,"round":"running","requests":0}));
    assert_eq!(monitor(root, "absent"), json!({"batch":"native/absent","tasks":[]}));
    panel(root, &[
        BELL, "visible=查看任务 #73", "visible=查看任务 #82", "absent=查看任务 #94",
        "absent=查看任务 #93", FIRST, A, D, "visible=D   queued   1 项   失败 0 次",
        "absent=任务 #94 · 画师 #1", "absent=任务 #93 · 画师 #1",
    ]);
    assert_eq!(monitor(root, "older"), old);
    assert_eq!(monitor(root, "current"), current);
}

// The same reason on two artists must not share a recovery boundary.
#[test]
fn recovery_is_local_and_a_later_failure_starts_a_fresh_chain() {
    let dir = library();
    let root = dir.path();
    let alerts = || {
        let feed = read(root, &["review", "feed"]);
        let card = feed["cards"].as_array().unwrap().iter()
            .find(|c| c["code"] == "B04").unwrap();
        card["items"].as_array().unwrap().clone()
    };
    sql(root, r#"INSERT INTO crawl_task_event(task_id,ts,kind,detail_json) VALUES
        (73,15,'failure','{"type":"timeout","result":"timeout"}'),
        (82,16,'failure','{"type":"timeout","result":"http_504"}'),
        (73,17,'failure','{"type":"timeout","result":"http_504"}');"#);
    let start = alerts();
    assert_eq!(start.len(), 2);
    let first = start.iter().find(|r| r["taskId"] == 73).unwrap();
    assert_eq!(first["occurrences"], 2);
    assert_eq!(first["lastAt"], 17);
    assert_eq!(first["reason"], "timeout");
    let other = start.iter().find(|r| r["taskId"] == 82).unwrap();
    assert_eq!(other["artistId"], 2);
    assert_eq!(other["occurrences"], 1);
    let raw = diagnostics(root);
    assert_eq!(raw["requests"][2], json!({"taskId":73,"ts":15,"kind":"failure","http":null}));
    assert_eq!(raw["requests"][0]["http"], 504);
    sql(root, r#"INSERT INTO crawl_task_event(task_id,ts,kind,detail_json)
        VALUES(73,18,'recovery','{"result":"http_200"}');"#);
    assert_eq!(alerts(), vec![other.clone()]);
    panel(root, &[BELL, "absent=查看任务 #73", SECOND, B, NO_A, P]);
    sql(root, r#"INSERT INTO crawl_task_event(task_id,ts,kind,detail_json)
        VALUES(73,19,'failure','{"type":"timeout","result":"http_429"}');"#);
    let next = alerts();
    assert_eq!(next.len(), 2);
    assert!(next.contains(other));
    let renewed = next.iter().find(|r| r["taskId"] == 73).unwrap();
    assert_eq!(renewed["occurrences"], 1);
    assert_eq!(renewed["lastAt"], 19);
    let after = diagnostics(root);
    assert_eq!(after["requests"][0], json!({"ts":19,"taskId":73,"kind":"failure","http":429}));
    assert_eq!(after["requests"][1], json!({"ts":18,"taskId":73,"kind":"recovery","http":200}));
    assert_eq!(&after["requests"].as_array().unwrap()[2..], raw["requests"].as_array().unwrap());
    assert_eq!(monitor(root, "current")["tasks"][0]["last"]["result"], "timeout");
}

#[test]
fn diagnostics_accept_only_complete_http_evidence() {
    let dir = library();
    let root = dir.path();
    sql(root, r#"INSERT INTO crawl_task_event(task_id,ts,kind,detail_json) VALUES
        (73,20,'native_http','{"result":"http_100"}'),
        (73,21,'native_http','{"result":"http_599"}'),
        (73,22,'native_http','{"result":"http_600"}'),
        (73,23,'native_http','{"result":"http_4290"}'),
        (73,24,'native_http','{"result":"http_99"}'),
        (73,25,'native_http','{"result":"http_429 old"}');"#);
    let report = diagnostics(root);
    for (i, code) in [None, None, None, None, Some(599), Some(100)].into_iter().enumerate() {
        assert_eq!(report["requests"][i],
            json!({"ts":25-i,"taskId":73,"kind":"native_http","http":code}));
    }
    assert_eq!(monitor(root, "current")["tasks"][0]["last"]["result"], "http_429 old");
}

// Measure actual requests across dashboard entry and exit, not simulated rows.
#[test]
fn one_limited_site_does_not_relabel_the_other_two_or_trigger_downloads() {
    let dir = sample();
    let root = dir.path();
    sql(root, "INSERT INTO artist_fetch_scope VALUES(1);
        INSERT INTO account(id,artist_id,platform,account_uid) VALUES
        (11,1,'Y','alice'),(12,1,'D','alice'),(14,1,'P','77');");
    let paths = transport::observe(
        |_, path| {
            if path.starts_with("/post.json?") {
                (429, b"{}".to_vec())
            } else if path.contains("/profile/all") {
                (200, br#"{"error":false,"body":{"illusts":{},"manga":[]}}"#.to_vec())
            } else {
                (200, b"[]".to_vec())
            }
        },
        |port| {
            let route = format!("local:{port}");
            let before = read(root, &["crawl","run","three",&route,"3","11","12","14"]);
            let tasks = before["tasks"].as_array().unwrap();
            assert_eq!(tasks.len(), 3);
            for (row, site) in tasks.iter().zip(["Y","D","P"]) {
                assert_eq!(row["site"], site);
                assert_eq!(row["requests"], 1);
                assert_eq!(row["round"], "running");
                if site == "Y" {
                    assert_eq!(row["status"], "failed_retryable");
                    assert_eq!(row["failures"], 1);
                    assert_eq!(row["last"]["result"], "http_429");
                    assert!(row["last"].get("count").is_none());
                } else {
                    assert_eq!(row["status"], "done");
                    assert_eq!(row["failures"], 0);
                    assert_eq!(row["last"]["count"], 0);
                }
            }
            let report = diagnostics(root);
            let requests = report["requests"].as_array().unwrap();
            assert_eq!(requests.len(), 3);
            let limited = requests.iter().find(|r| r["taskId"] == tasks[0]["task"]).unwrap();
            assert_eq!(limited["http"], 429);
            let target = format!("label=查看任务 #{}", tasks[0]["task"]);
            let title = format!("visible=任务 #{} · 画师 #1", tasks[0]["task"]);
            panel(root, &[
                BELL, &target, &title, "visible=状态 failed_retryable · 失败 1 次",
                "visible=Y   failed_retryable   1 项   失败 1 次", D,
                "visible=P   done   1 项   失败 0 次", "absent=封面下载失败",
                "absent=本批次成果", CLOSE, DASH, "absent=目录任务", DASH, "label=抓取任务", "visible=目录任务", D, "absent=收起详情",
            ]);
            panel(root, &["downloads", "visible=暂无下载任务", "back", DASH, D]);
            assert_eq!(monitor(root, "three"), before);
            assert_eq!(diagnostics(root), report);
            let db = Connection::open(root.join("sample.db")).unwrap();
            let totals: (i64,i64,i64) = db.query_row(
                "SELECT (SELECT count(*) FROM crawl_task_event WHERE kind='native_http'),
                    (SELECT count(*) FROM download_task),
                    (SELECT count(*) FROM crawl_task WHERE status='done')",
                [], |r| Ok((r.get(0)?,r.get(1)?,r.get(2)?))).unwrap();
            assert_eq!(totals, (3,0,2));
        },
    );
    assert_eq!(paths.len(), 3);
    for prefix in ["/post.json?", "/posts.json?", "/ajax/user/77/profile/all"] {
        assert_eq!(paths.iter().filter(|p| p.starts_with(prefix)).count(), 1, "{paths:?}");
    }
}
