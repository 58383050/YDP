use super::*;

const TARGET: &str = "label=查看任务 #73";
const TITLE: &str = "visible=任务 #73 · 画师 #1";
const STATE: &str = "visible=状态 failed_retryable · 失败 3 次";
const CLOSE: &str = "label=收起详情";
const CLOSED: &str = "absent=任务 #73 · 画师 #1";
const RETRY: &str = "absent=手动重试";
const PROBE: &str = "absent=主动探活";
const HISTORY: &str = "absent=全局抓取历史";
const CENTER: &str = "absent=错误中心";

fn inspect(ea: &str, site: &str, actions: &[&str]) {
    let d = seeded(operations::TASK);
    let root = d.path();
    start_observed_round(root);
    inject(root, &format!(r#"UPDATE crawl_task SET round_id=25,progress_json='{{"site":"{site}"}}' WHERE id=73;
        INSERT INTO crawl_task_event(task_id,ts,kind,detail_json) VALUES
        (73,3,'native_http','{{"result":"http_503"}}'),
        (73,5,'native_http','{{"result":"http_429"}}'),
        (73,7,'native_http','{{"result":"http_503"}}');"#));
    let read = || observed_round(root);
    let events = || json(root, &["review","diagnostics"])["requests"].take();
    let before = read();
    let log = events();
    assert_eq!(before["tasks"][0]["requests"], 3, "{ea}");
    assert_eq!(log.as_array().unwrap().len(), 3, "{ea}");
    assert_eq!(log[1]["http"], 429, "{ea}");
    let summary = format!("visible={site}   failed_retryable   1 项   失败 3 次");
    let mut steps = actions.to_vec();
    steps.extend(["label=抓取任务", &summary, "visible=抓取 / 继续", "visible=完整重扫",
        "absent=立即重试", "absent=重试全部", "absent=重试", "url="]);
    let last = gui(root, &steps);
    assert!(last.contains("panel=Some(Crawl)"), "{ea} {last}");
    assert_eq!(read(), before, "{ea} task identity, round, attempts and status");
    assert_eq!(events(), log, "{ea} ordered HTTP history");
    assert_eq!(json(root, &["download","panel"])["running"], json!([]), "{ea}");
}

macro_rules! views {
    ($($name:ident, $ea:literal, $site:literal, [$($step:expr),+];)+) => {$(
        #[test]
        fn $name() {
            eprintln!("{}", $ea);
            inspect($ea, $site, &[$($step),+]);
        }
    )+};
}

views! {
    no_standalone_diagnostics, "EA-139", "P",
        [BELL,TARGET,TITLE,PROBE,"absent=独立诊断","absent=手动查新"];
    no_confirmation, "EA-140", "P",
        [BELL,TARGET,STATE,"absent=人工确认","absent=主动重试","absent=探测"];
    history_by_artist, "EA-244", "Y",
        [BELL,TARGET,TITLE,HISTORY,"absent=全部画师历史"];
    no_history_page, "EA-249", "D",
        ["crawl",HISTORY,"absent=历史诊断","back",BELL,TARGET,TITLE,HISTORY];
    failed_pid, "EA-259-05", "P",
        [BELL,TARGET,STATE,RETRY,"absent=重试本页","absent=重试 PID"];
    collapse_without_retry, "EA-260-06", "Y",
        [BELL,TARGET,STATE,RETRY,CLOSE,CLOSED,RETRY,"absent=人工重试"];
    no_new_round, "EA-262-05", "D",
        ["crawl",RETRY,"absent=新一轮查新","absent=主动来源探测","absent=人工重试"];
    no_cache_management, "EA-263-06", "Y",
        ["crawl",PROBE,RETRY,"absent=重建缓存","absent=清理缓存","absent=缓存管理"];
    no_data_cleanup, "EA-264-04", "P",
        [BELL,TARGET,TITLE,PROBE,RETRY,"absent=数据清理","absent=独立诊断页"];
    auto_only, "EA-265-02", "D",
        [BELL,TARGET,STATE,RETRY,"absent=重新抓取","absent=重试当前任务"];
    keyboard_reopen, "EA-269-05", "Y",
        ["crawl",RETRY,"back","crawl",RETRY,"absent=重试失败任务"];
    shortcut_after_return, "EA-270-05", "P",
        ["next","click=988,32",RETRY,"back","crawl",RETRY];
    targeted_entry, "EA-272-05", "D",
        [BELL,"visible=发生 3 次",TARGET,TITLE,STATE,RETRY];
    no_switch, "EA-273-06", "P",
        ["crawl",RETRY,"absent=切换节点","absent=重试端口","absent=重试所有来源"];
    after_scroll, "EA-274-06", "Y",
        [BELL,TARGET,TITLE,RETRY,"scroll=-100","scroll=100",STATE,RETRY];
    no_task_control, "EA-278-06", "D",
        [BELL,TARGET,TITLE,"absent=暂停全部","absent=取消任务","absent=人工审核"];
    no_slow_diagnosis, "EA-283-06", "P",
        [BELL,TARGET,STATE,"absent=慢因诊断","absent=抓取频率诊断",RETRY];
    no_approval, "EA-299-04", "Y",
        [BELL,TARGET,TITLE,STATE,CENTER,"absent=人工审批",RETRY];
    no_error_center, "EA-300-04", "P",
        [BELL,TARGET,STATE,CENTER,RETRY,CLOSE,CLOSED,CENTER,RETRY];
    preserve_failures, "EA-301-04", "D",
        [BELL,TARGET,TITLE,STATE,CLOSE,CLOSED,"absent=已恢复"];
    no_synthetic_recovery, "EA-306-06", "Y",
        [BELL,TARGET,STATE,"absent=已恢复","absent=错误处理中心",RETRY];
    retain_progress, "EA-307-05", "P",
        ["next",BELL,TARGET,TITLE,STATE,"idle",STATE,CLOSE,CLOSED,RETRY];
}
