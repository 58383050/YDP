//! S04 / G216. Compare the same crawl round before and after changing only
//! the original-file workflow. Each row names its own public observation.
use super::*;
use super::super::{albums::album, transport};
use std::fs;

#[derive(Clone, Copy)]
enum File { Failed, Prior, Page }
use File::*;

#[derive(Clone, Copy)]
enum Round { Waiting, Limited, Empty, Recorded }
use Round::*;

fn round(root: &Path, site: &str, state: Round) -> (String, Value) {
    let (status, failures, last) = match state {
        Waiting => ("queued", 0, Value::Null),
        Limited => ("failed_retryable", 1, json!({"result":"http_429"})),
        Empty => ("done", 0, json!({"result":"http_200","count":0})),
        Recorded => ("done", 0, json!({"result":"http_200","count":7})),
    };
    start_observed_round(root);
    inject(root, &format!(r#"INSERT INTO crawl_task
        (id,round_id,artist_id,status,fail_count,created_at,updated_at,progress_json)
        VALUES(73,25,1,'{status}',{failures},1,12,'{{"site":"{site}"}}');"#));
    if !last.is_null() {
        inject(root, &format!("INSERT INTO crawl_task_event(task_id,ts,kind,detail_json)
            VALUES(73,12,'native_http','{last}');"));
    }
    (format!("visible={site}   {status}   1 项   失败 {failures} 次"), last)
}

fn download(root: &Path, file: File, ea: &str) {
    match file {
        Failed => inject(root, operations::FAILED),
        Prior => inject(root, operations::SAVED),
        Page => {
            let bytes = fs::read(root.join("covers/8.webp")).unwrap();
            let body = bytes.clone();
            let paths = transport::observe(move |_, _| (200, body.clone()), |port| {
                inject(root, &format!(
                    "UPDATE work_source SET origin_url='http://127.0.0.1:{port}/3_p0.webp' WHERE work_id=3;"
                ));
                let receipt = json(root, &["download", "add", "3", "page=1"]);
                assert_eq!(receipt["status"], "completed", "{ea}");
            });
            assert_eq!(paths, ["/3_p1.webp"], "{ea}");
            assert_eq!(fs::read(root.join("originals/Studio 01/3 p1 Studio 01.webp")).unwrap(), bytes, "{ea}");
        }
    }
}

fn check(ea: &str, site: &str, state: Round, file: File, reopen: bool) {
    let dir = if matches!(file, Page) { album() } else { sample() };
    let root = dir.path();
    let (summary, last) = round(root, site, state);
    let monitor = || observed_round(root);
    let before = monitor();
    let task = &before["tasks"][0];
    assert_eq!(task["site"], site, "{ea}");
    assert_eq!(task["last"], last, "{ea}");
    assert_eq!(task["requests"], u8::from(!last.is_null()), "{ea}");
    download(root, file, ea);
    let panel = || json(root, &["download", "panel"]);
    let history = || json(root, &["download", "history"]);
    let active = panel();
    let saved = history();
    assert_eq!(active["history"], json!([]), "{ea}");
    let mut steps = vec!["downloads", "visible=本次完成记录"];
    match file {
        Failed => {
            let running = active["running"].as_array().unwrap();
            assert_eq!(running.len(), 1, "{ea}");
            let row = &running[0];
            assert_eq!(row["workId"], 3, "{ea}");
            assert_eq!(row["pageIndex"], 0, "{ea}");
            assert_eq!(row["status"], "failed", "{ea}");
            assert_eq!(row["error"], "download_connection", "{ea}");
            assert_eq!(row["attempts"], 81, "{ea}");
            assert_eq!(saved["history"], json!([]), "{ea}");
            steps.extend(["visible=连接失败，稍后自动重试", "visible=停止"]);
        }
        Prior | Page => {
            assert_eq!(active["running"], json!([]), "{ea}");
            assert_eq!(saved["history"].as_array().unwrap().len(), 1, "{ea}");
            let row = &saved["history"][0];
            assert_eq!(row["status"], "completed", "{ea}");
            if matches!(file, Page) {
                assert_eq!(row["pageIndex"], 1, "{ea}");
                assert_eq!(row["present"], true, "{ea}");
            } else {
                assert_eq!(row["fileRelPath"], "old.png", "{ea}");
            }
            steps.extend(["label=本次完成记录", "visible=暂无下载任务"]);
        }
    }
    steps.extend(["back", "crawl", &summary]);
    if reopen {
        steps.extend(["back", "click=988,32", &summary]);
    }
    steps.extend(["label=抓取任务", "visible=完整重扫", "absent=同步文件名", "absent=本次完成记录",
        "absent=连接失败，稍后自动重试", "absent=停止", "absent=下载进度",
        "absent=已完成", "absent=下载结果", "absent=下载成功 1 张",
        "absent=old.png", "absent=cold.png", "absent=补回", "url="]);
    let frame = gui(root, &steps);
    assert!(frame.contains("panel=Some(Crawl)"), "{ea} {frame}");
    assert_eq!(monitor(), before, "{ea} download must not change crawl receipts");
    assert_eq!(panel(), active, "{ea} viewing must not dispatch retries");
    assert_eq!(history(), saved, "{ea} viewing must preserve file history");
}

macro_rules! isolation {
    ($($case:ident, $ea:literal, $site:literal, $state:ident, $file:ident, $again:literal;)+) => {$(
        #[test]
        fn $case() {
            eprintln!("{}", $ea);
            check($ea, $site, $state, $file, $again);
        }
    )+};
}

isolation! {
    y_wait_error, "EA-262-03", "Y", Waiting, Failed, false;
    y_wait_history, "EA-432-05", "Y", Waiting, Prior, false;
    y_wait_page, "EA-263-07", "Y", Waiting, Page, false;
    y_limit_error, "EA-264-03", "Y", Limited, Failed, false;
    y_limit_history, "EA-265-04", "Y", Limited, Prior, false;
    y_limit_page, "EA-267-05", "Y", Limited, Page, false;
    y_empty_error, "EA-268-06", "Y", Empty, Failed, false;
    y_empty_history, "EA-271-06", "Y", Empty, Prior, false;
    y_empty_page, "EA-290-06", "Y", Empty, Page, false;
    y_count_error, "EA-291-04", "Y", Recorded, Failed, false;
    y_count_history, "EA-313-04", "Y", Recorded, Prior, false;
    y_count_page, "EA-314-04", "Y", Recorded, Page, false;

    p_wait_error, "EA-315-04", "P", Waiting, Failed, false;
    p_wait_history, "EA-316-05", "P", Waiting, Prior, false;
    p_wait_page, "EA-317-04", "P", Waiting, Page, false;
    p_limit_error, "EA-318-04", "P", Limited, Failed, false;
    p_limit_history, "EA-319-05", "P", Limited, Prior, false;
    p_limit_page, "EA-320-05", "P", Limited, Page, false;
    p_empty_error, "EA-321-05", "P", Empty, Failed, false;
    p_empty_history, "EA-322-05", "P", Empty, Prior, false;
    p_empty_page, "EA-323-01", "P", Empty, Page, false;
    p_count_error, "EA-323-03", "P", Recorded, Failed, false;
    p_count_history, "EA-323-05", "P", Recorded, Prior, false;
    p_count_page, "EA-324-04", "P", Recorded, Page, false;

    d_wait_error, "EA-325-05", "D", Waiting, Failed, false;
    d_wait_history, "EA-326-05", "D", Waiting, Prior, false;
    d_wait_page, "EA-327-02", "D", Waiting, Page, false;
    d_limit_error, "EA-328-05", "D", Limited, Failed, false;
    d_limit_history, "EA-329-05", "D", Limited, Prior, false;
    d_limit_page, "EA-330-05", "D", Limited, Page, false;
    d_empty_error, "EA-332-05", "D", Empty, Failed, false;
    d_empty_history, "EA-333-04", "D", Empty, Prior, false;
    d_empty_page, "EA-334-04", "D", Empty, Page, false;
    d_count_error, "EA-335-05", "D", Recorded, Failed, false;
    d_count_history, "EA-336-04", "D", Recorded, Prior, false;
    d_count_page, "EA-337-04", "D", Recorded, Page, false;

    reopen_y_wait_error, "EA-338-05", "Y", Waiting, Failed, true;
    reopen_y_wait_history, "EA-339-05", "Y", Waiting, Prior, true;
    reopen_y_wait_page, "EA-340-04", "Y", Waiting, Page, true;
    reopen_y_limit_error, "EA-341-04", "Y", Limited, Failed, true;
    reopen_y_limit_history, "EA-342-03", "Y", Limited, Prior, true;
    reopen_y_limit_page, "EA-342-04", "Y", Limited, Page, true;
    reopen_y_empty_error, "EA-343-03", "Y", Empty, Failed, true;
    reopen_y_empty_history, "EA-344-04", "Y", Empty, Prior, true;
    reopen_y_empty_page, "EA-345-04", "Y", Empty, Page, true;
    reopen_y_count_error, "EA-346-04", "Y", Recorded, Failed, true;
    reopen_y_count_history, "EA-347-05", "Y", Recorded, Prior, true;
    reopen_y_count_page, "EA-348-03", "Y", Recorded, Page, true;

    reopen_p_wait_error, "EA-349-03", "P", Waiting, Failed, true;
    reopen_p_wait_history, "EA-349-05", "P", Waiting, Prior, true;
    reopen_p_wait_page, "EA-350-03", "P", Waiting, Page, true;
    reopen_p_limit_error, "EA-350-05", "P", Limited, Failed, true;
    reopen_p_limit_history, "EA-351-03", "P", Limited, Prior, true;
    reopen_p_limit_page, "EA-353-03", "P", Limited, Page, true;
    reopen_p_empty_error, "EA-354-03", "P", Empty, Failed, true;
    reopen_p_empty_history, "EA-355-04", "P", Empty, Prior, true;
    reopen_p_empty_page, "EA-356-04", "P", Empty, Page, true;
    reopen_p_count_error, "EA-357-04", "P", Recorded, Failed, true;
    reopen_p_count_history, "EA-359-05", "P", Recorded, Prior, true;
    reopen_p_count_page, "EA-433-04", "P", Recorded, Page, true;

    reopen_d_wait_error, "EA-437-03", "D", Waiting, Failed, true;
    reopen_d_wait_history, "EA-361-05", "D", Waiting, Prior, true;
    reopen_d_wait_page, "EA-362-04", "D", Waiting, Page, true;
    reopen_d_limit_error, "EA-363-03", "D", Limited, Failed, true;
    reopen_d_limit_history, "EA-366-03", "D", Limited, Prior, true;
    reopen_d_limit_page, "EA-367-03", "D", Limited, Page, true;
    reopen_d_empty_error, "EA-368-03", "D", Empty, Failed, true;
    reopen_d_empty_history, "EA-369-04", "D", Empty, Prior, true;
    reopen_d_empty_page, "EA-383-04", "D", Empty, Page, true;
    reopen_d_count_error, "EA-384-04", "D", Recorded, Failed, true;
    reopen_d_count_history, "EA-430-03", "D", Recorded, Prior, true;
    reopen_d_count_page, "EA-431-04", "D", Recorded, Page, true;
}
