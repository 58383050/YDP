use super::*;

pub(super) const TASK: &str =
    "INSERT INTO crawl_task(id,round_id,artist_id,status,created_at,updated_at,fail_count)
    VALUES(73,1,1,'failed_retryable',1,7,3);";
pub(super) const FAILED: &str =
    "INSERT INTO download_task(artist_id,work_id,page_index,url,ext,target_rel_path,
    status,attempts,run_epoch,created_at,updated_at,last_error,source)
    VALUES(1,3,0,'','png','cold.png','failed',81,1,1,4102444800000,'download_connection','Y');";
pub(super) const SAVED: &str =
    "INSERT INTO download_task(artist_id,work_id,page_index,url,ext,target_rel_path,
    status,attempts,run_epoch,created_at,updated_at,completed_at,source)
    VALUES(1,4,0,'','png','old.png','completed',1,1,1,2,2,'Y');";

screens! {
    failed_target, "EA-877", TASK,
    [BELL,"label=查看任务 #73","visible=任务 #73 · 画师 #1|状态 failed_retryable · 失败 3 次"], "panel=Some(Crawl)";
    preserve_page, "EA-919", TASK,
    ["next",BELL,"visible=发生 3 次","label=查看任务 #73","back","visible=查看任务 #73"], "page=2/4 count=40 first=41 ";
    no_browser, "EA-906", FAILED,
    ["downloads","visible=连接失败，稍后自动重试","url=","absent=浏览器下载"], "panel=Some(Downloads)";
    automatic_retry, "EA-969", FAILED,
    ["downloads","visible=连接失败，稍后自动重试","visible=停止","absent=暂停","absent=立即重试"], "panel=Some(Downloads)";
    prior_session, "EA-923", SAVED,
    ["downloads","label=本次完成记录","visible=暂无下载任务","absent=old.png","absent=已完成"], "panel=Some(Downloads)";
    no_cleanup, "EA-884", "",
    ["artists","visible=已选 1","absent=清理封面缓存","absent=清空所有封面"], "panel=Some(Artists)";
}

#[test]
fn grouped_retry() {
    let dir = seeded(
        "INSERT INTO crawl_task(id,artist_id,round_id,status,created_at,updated_at)
        VALUES(10,1,1,'queued',1,2),(20,1,1,'queued',1,3);",
    );
    let root = dir.path();
    inject(
        root,
        r#"INSERT INTO crawl_task_event(task_id,ts,kind,detail_json) VALUES
        (10,3,'failure','{"reason":"reset"}'),(20,7,'failure','{"reason":"reset"}');"#,
    );
    let feed = json(root, &["review", "feed"]);
    let group = &feed["cards"][0];
    assert_eq!(group["count"], 1, "EA-925");
    assert_eq!(group["items"][0]["occurrences"], 2, "EA-925");
    assert_eq!(group["items"][0]["taskId"], 20, "EA-925");
    let last = gui(
        root,
        &[
            BELL,
            "visible=发生 2 次",
            "absent=查看任务 #10",
            "label=查看任务 #20",
            "visible=任务 #20 · 画师 #1",
        ],
    );
    assert!(last.contains("panel=Some(Crawl)"), "EA-925");
    let reason = gui(
        root,
        &[
            BELL,
            "visible=reset",
            "absent=查看任务 #10",
            "label=查看任务 #20",
            "visible=任务 #20 · 画师 #1",
        ],
    );
    assert!(reason.contains("panel=Some(Crawl)"), "EA-874");
}

#[test]
fn urgency() {
    let dir = seeded(D);
    let root = dir.path();
    inject(
        root,
        "INSERT INTO account(artist_id,platform,account_uid,status)
        VALUES(1,'P','19','pending_archive');",
    );
    let last = gui(
        root,
        &[
            BELL,
            "visible=重要通知|前往账号管理|普通通知",
            "absent=清除全部已解决",
            "label=前往账号管理",
            "label=停用",
            "back",
            "label=清除全部已解决",
            "visible=保留账号",
        ],
    );
    assert!(last.contains("panel=Some(Notices)"), "EA-921");
    let feed = json(root, &["review", "feed"]);
    assert_eq!(feed["cards"].as_array().unwrap().len(), 1, "EA-921");
    assert_eq!(feed["cards"][0]["code"], "A03", "EA-921");
}

#[test]
fn diagnostic_redaction() {
    let dir = seeded(TASK);
    let root = dir.path();
    inject(
        root,
        r#"INSERT INTO log_entry(ts,category,level,message,detail_json) VALUES
       (9,'ui','ERROR','synthetic-secret','{"cookie":"synthetic-secret"}');
       INSERT INTO crawl_task_event(task_id,ts,kind,detail_json) VALUES
       (73,3,'native_http','{"result":"http_429","url":"synthetic-secret"}'),
       (73,4,'failure','{"result":"http_403?token=synthetic-secret"}');"#,
    );
    let report = json(root, &["review", "diagnostics"]);
    assert_eq!(
        report["errors"],
        json!([{"ts":9,"category":"ui","level":"error"}]),
        "EA-986"
    );
    assert_eq!(
        report["requests"],
        json!([
        {"ts":4,"kind":"failure","taskId":73,"http":null},
        {"ts":3,"kind":"native_http","taskId":73,"http":429}]),
        "EA-927"
    );
    assert!(!report.to_string().contains("synthetic-secret"), "EA-927");
}

#[test]
fn badge_by_state() {
    let dir = seeded(FAILED);
    let root = dir.path();
    let board = json(root, &["download", "panel"]);
    assert_eq!(
        board["badge"],
        json!({"failed":1,"running":0,"completed":0}),
        "EA-904"
    );
    assert_eq!(board["running"][0]["workId"], 3, "EA-904");
    assert_eq!(board["running"][0]["attempts"], 81, "EA-905");
    let last = gui(
        root,
        &[
            "downloads",
            "visible=连接失败，稍后自动重试",
            "absent=忽略",
            "back",
        ],
    );
    assert!(last.contains("panel=None"), "EA-905");
    assert_eq!(
        json(root, &["download", "panel"])["running"],
        board["running"],
        "EA-905"
    );
}

#[test]
fn drawer_history() {
    let dir = seeded(SAVED);
    let root = dir.path();
    inject(root, FAILED);
    let before = json(root, &["download", "history"]);
    assert_eq!(before["history"][0]["fileRelPath"], "old.png", "EA-970");
    assert_eq!(before["history"][0]["present"], false, "EA-970");
    let active = json(root, &["download", "panel"]);
    assert_eq!(active["running"][0]["workId"], 3, "EA-970");
    assert_eq!(active["badge"]["failed"], 1, "EA-970");
    let last = gui(
        root,
        &[
            "downloads",
            "visible=cold.png",
            "label=本次完成记录",
            "absent=old.png",
            "label=停止",
            "visible=暂无下载任务",
        ],
    );
    assert!(last.contains("panel=Some(Downloads)"), "EA-970");
    gui(root, &["downloads", "visible=暂无下载任务", "absent=cold.png"]);
    let reopened = json(root, &["download", "panel"]);
    assert_eq!(reopened["running"], json!([]), "EA-970");
    assert_eq!(
        reopened["badge"],
        json!({"running":0,"failed":0,"completed":0}),
        "EA-970"
    );
    assert_eq!(json(root, &["download", "history"]), before, "EA-970");
}

fn grants(ea: &str, events: Value, expected: &[bool]) {
    let dir = tempfile::tempdir().unwrap();
    let rows = json(dir.path(), &["crawl", "timeline", &events.to_string()]);
    let got: Vec<_> = rows
        .as_array()
        .unwrap()
        .iter()
        .map(|v| v["granted"].as_bool().unwrap())
        .collect();
    assert_eq!(got, expected, "{ea} {events} {rows}");
}

#[test]
fn independent_clocks() {
    for (site, ms) in [
        ("Y", 800),
        ("D", 800),
        ("P", 1600),
        ("WEIBO", 2000),
        ("DEVIANTART", 3000),
    ] {
        grants(
            "EA-865",
            json!([
                {"site":site,"port":8010,"at":0},
                {"site":site,"port":8011,"at":1},
                {"site":"S","port":8010,"at":2},
                {"site":site,"port":8010,"at":ms-1},
                {"site":site,"port":8010,"at":ms}
            ]),
            &[true, true, true, false, true],
        );
    }
}

#[test]
fn longest_cooldown() {
    for after in ["5", "invalid", "0"] {
        grants(
            "EA-872",
            json!([
                {"site":"Y","port":1,"at":10,"result":"http_429","after":"90"},
                {"site":"Y","port":1,"at":20,"result":"ok"},
                {"site":"Y","port":1,"at":30,"result":"http_429","after":after},
                {"site":"Y","port":1,"at":90009},
                {"site":"Y","port":1,"at":90010}
            ]),
            &[false, false, false, false, true],
        );
    }
}

#[test]
fn temporary_failure() {
    for site in ["S", "Y", "D"] {
        grants(
            "EA-871",
            json!([
                {"site":site,"port":4,"at":10,"result":"http_503"},
                {"site":site,"port":4,"at":20,"result":"ok"},
                {"site":site,"port":4,"at":30,"result":"http_504"},
                {"site":site,"port":4,"at":31},
                {"site":site,"port":4,"at":40,"result":"connection"},
                {"site":site,"port":4,"at":15039},
                {"site":site,"port":4,"at":15040}
            ]),
            &[false, false, false, true, false, false, true],
        );
    }
}

#[test]
fn alternate_proxy() {
    for site in ["WEIBO", "DEVIANTART"] {
        grants(
            "EA-936",
            json!([
                {"site":site,"port":1,"at":10,"result":"connection"},
                {"site":site,"port":1,"at":20,"result":"http_503"},
                {"site":site,"port":1,"at":21},
                {"site":site,"port":2,"at":21},
                {"site":site,"port":1,"at":15020}
            ]),
            &[false, false, false, true, true],
        );
    }
}

#[test]
fn image_lane() {
    grants(
        "EA-LAT-M06-02",
        json!([
            {"site":"P","port":3,"at":0,"image":true},
            {"site":"P","port":3,"at":0},
            {"site":"P","port":3,"at":10,"image":true,"result":"http_429","after":"9"},
            {"site":"P","port":3,"at":1600},
            {"site":"P","port":3,"at":9009,"image":true},
            {"site":"P","port":3,"at":9010,"image":true}
        ]),
        &[true, true, false, true, false, true],
    );
}
