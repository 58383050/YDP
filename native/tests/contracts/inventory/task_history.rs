use super::*;
use super::operations::TASK;

const TARGET: &str = "label=查看任务 #73";
const TITLE: &str = "visible=任务 #73 · 画师 #1";
const STATE: &str = "visible=状态 failed_retryable · 失败 3 次";
const RUN: &str = "visible=抓取 / 继续";
const FULL: &str = "visible=完整重扫";
const PAIR: &str = r#"INSERT INTO crawl_task(id,artist_id,round_id,status,created_at,updated_at,
    progress_json,fail_count) VALUES
    (10,1,1,'queued',1,2,'{"site":"Y"}',0),
    (20,1,1,'failed_retryable',1,3,'{"site":"P"}',2);"#;
const Y: &str = "visible=Y   queued   1 项   失败 0 次";
const P_FAILED: &str = "visible=P   failed_retryable   1 项   失败 2 次";

screens! {
    default_attention, "EA-131", PAIR,
    ["crawl","label=抓取任务", RUN,Y,P_FAILED,"absent=暂无抓取任务"], "panel=Some(Crawl)";
    target_summary, "EA-132", TASK,
    [BELL,TARGET,TITLE,STATE,"visible=收起详情"], "panel=Some(Crawl)";
    dashboard_route, "EA-130-03", TASK,
    [BELL,"visible=发生 3 次",TARGET,TITLE,STATE,"label=收起详情","absent=任务 #73 · 画师 #1",FULL], "panel=Some(Crawl)";
    no_diagnostic_copy, "EA-238", TASK,
    [BELL,TARGET,STATE,"absent=复制诊断摘要","absent=端口故障诊断"], "panel=Some(Crawl)";
    retired_heading, "EA-252", PAIR,
    ["crawl",P_FAILED,"absent=抓取仪表盘","absent=沿用原瀑布流Material明暗主题","absent=独立预览·全部数据为示例"], "panel=Some(Crawl)";
    no_manual_retry, "EA-258-02", TASK,
    [BELL,TARGET,STATE,"absent=手动重试","absent=重试","absent=立即重试","absent=重试全部"], "panel=Some(Crawl)";
    operations_survive, "EA-258-03", TASK,
    [BELL,TARGET,STATE,RUN,FULL,"label=收起详情",RUN,FULL], "panel=Some(Crawl)";
    no_extra_authority, "EA-258-04", PAIR,
    ["crawl",Y,P_FAILED,"absent=暂停全部","absent=取消全部","absent=强制恢复"], "panel=Some(Crawl)";
    queued_alongside_failure, "EA-260-01", PAIR,
    ["next","crawl",Y,P_FAILED,"back"], "page=2/4 count=40 first=41 ";
    no_cover_misdiagnosis, "EA-261-05", operations::FAILED,
    ["downloads","visible=连接失败，稍后自动重试","absent=封面下载失败","back","crawl","label=抓取任务", RUN,"absent=封面下载失败"], "panel=Some(Crawl)";
    target_not_site_total, "EA-278-02", PAIR,
    [BELL,"label=查看任务 #20","visible=任务 #20 · 画师 #1","visible=状态 failed_retryable · 失败 2 次","absent=任务 #10 · 画师 #1"], "panel=Some(Crawl)";
}

fn failures() -> TempDir {
    let dir = seeded(PAIR);
    inject(dir.path(), r#"INSERT INTO crawl_task_event(task_id,ts,kind,detail_json) VALUES
        (10,11,'failure','{"reason":"reset","result":"http_404"}'),
        (20,12,'failure','{"reason":"reset","result":"http_429"}');"#);
    dir
}

#[test]
fn longer_retry_after_defers_only_the_limited_route() {
    let dir = tempfile::tempdir().unwrap();
    let events = json!([
        {"site":"D","port":7913,"at":10,"result":"http_429","after":"5"},
        {"site":"D","port":7913,"at":100,"result":"http_429","after":"9"},
        {"site":"D","port":7914,"at":101},
        {"site":"D","port":7913,"at":5010},
        {"site":"D","port":7913,"at":9099},
        {"site":"D","port":7913,"at":9100}
    ]);
    let rows = json(dir.path(), &["crawl","timeline",&events.to_string()]);
    let grants: Vec<_> = rows.as_array().unwrap().iter()
        .map(|event| event["granted"].as_bool().unwrap()).collect();
    assert_eq!(grants, [false,false,true,false,false,true], "EA-258-01");
}

fn items(root: &Path) -> Value {
    json(root, &["review", "feed"])["cards"][0]["items"].take()
}

#[test]
fn distinct_unclassified_reasons() {
    let dir = failures();
    let root = dir.path();
    inject(root, r#"INSERT INTO crawl_task_event(task_id,ts,kind,detail_json)
        VALUES(10,13,'failure','{"reason":"write denied"}');"#);
    let rows = items(root);
    let rows = rows.as_array().unwrap();
    assert_eq!(rows.len(), 2, "EA-LAT-ADJ-13");
    for (reason, count, id) in [("reset",2,20),("write denied",1,10)] {
        let row = rows.iter().find(|v| v["reason"] == reason).unwrap();
        assert_eq!(row["occurrences"], count, "EA-LAT-ADJ-13 {reason}");
        assert_eq!(row["taskId"], id, "EA-LAT-M05-03 {reason}");
        assert_eq!(row["artistId"], 1, "EA-LAT-M05-03 {reason}");
    }
}

#[test]
fn latest_action_targets_one_task() {
    let dir = failures();
    let root = dir.path();
    let current = items(root);
    assert_eq!(current.as_array().unwrap().len(), 1, "EA-LAT-ADJ-14");
    assert_eq!(current[0]["occurrences"], 2, "EA-LAT-ADJ-14");
    assert_eq!(current[0]["lastAt"], 12, "EA-133");
    assert_eq!(current[0]["reason"], "reset", "EA-133");
    let last = gui(root, &[BELL,"visible=发生 2 次","absent=查看任务 #10",
        "label=查看任务 #20","visible=任务 #20 · 画师 #1",
        "visible=状态 failed_retryable · 失败 2 次"]);
    assert!(last.contains("panel=Some(Crawl)"), "EA-260-04 {last}");
    assert_eq!(items(root), current, "EA-LAT-ADJ-14");
}

#[test]
fn recovery_retains_raw_events_and_unrelated_failure() {
    let dir = failures();
    let root = dir.path();
    let report = || json(root, &["review","diagnostics"])["requests"].take();
    let before = report();
    assert_eq!(before[0]["http"], 429, "EA-261-03");
    assert_eq!(before[1]["http"], 404, "EA-134");
    assert_eq!(items(root)[0]["taskId"], 20, "EA-306-02");
    inject(root, r#"INSERT INTO crawl_task_event(task_id,ts,kind,detail_json)
        VALUES(20,13,'recovery','{"result":"http_200"}');"#);
    let active = items(root);
    assert_eq!(active.as_array().unwrap().len(), 1, "EA-306-02");
    assert_eq!(active[0]["taskId"], 10, "EA-307-02");
    assert_eq!(active[0]["occurrences"], 1, "EA-299-03");
    assert_eq!(active[0]["lastAt"], 11, "EA-299-02");
    let after = report();
    assert_eq!(after[0], json!({"taskId":20,"ts":13,"kind":"recovery","http":200}), "EA-261-01");
    assert_eq!(&after.as_array().unwrap()[1..], before.as_array().unwrap(), "EA-306-03");
    assert_eq!(after[1]["taskId"], 20, "EA-299-02");
    assert_eq!(after[2]["taskId"], 10, "EA-299-03");
}
