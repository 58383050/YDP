use super::*;
use serde_json::json;

// The retry deadlines are future inputs. No test relies on beating a network request.
const FAILED: &str =
    "INSERT INTO download_task(artist_id,work_id,page_index,url,ext,target_rel_path,
    status,attempts,run_epoch,created_at,updated_at,last_error,source)
    VALUES(1,3,0,'','png','cold.png','failed',81,1,1,4102444800000,'download_connection','Y');";
const SAVED: &str =
    "INSERT INTO download_task(artist_id,work_id,page_index,url,ext,target_rel_path,
    status,attempts,run_epoch,created_at,updated_at,completed_at,source)
    VALUES(1,4,0,'','png','old.png','completed',1,1,1,2,2,'Y');";

fn panel(dir: &TempDir) -> Value {
    json(dir.path(), &["download", "panel"])
}

#[test]
fn the_empty_drawer_offers_no_queue_wide_or_destructive_action() {
    let dir = sample();
    frame(
        dir.path(),
        &[
            "downloads",
            "visible=下载任务与进度",
            "visible=暂无下载任务",
            "absent=暂停全部",
            "absent=取消全部",
            "absent=清空历史",
            "absent=停止",
        ],
        &["panel=Some(Downloads)"],
    );
}

#[test]
fn expanding_current_successes_keeps_active_failures_visible_across_toggles() {
    let dir = seeded(FAILED);
    inject(dir.path(), SAVED);
    let root = dir.path();
    let image = std::fs::read(root.join("covers/8.webp")).unwrap();
    let calls = transport::observe(
        move |_, _| (200, image.clone()),
        |port| {
            Connection::open(root.join("sample.db")).unwrap().execute(
                "UPDATE work_source SET origin_url=? WHERE work_id=1",
                [format!("http://127.0.0.1:{port}/current.webp")],
            ).unwrap();
            frame(root, &[
                "open", "visible=Y 1", "label=下载原图",
                "visible=cold.png", "absent=已完成", "absent=old.png",
                "label=本次完成记录", "wait-visible=已完成", "visible=#1 · Y",
                "visible=失败", "visible=cold.png", "absent=old.png",
                "label=本次完成记录", "visible=停止", "visible=cold.png",
                "absent=已完成", "absent=#1 · Y", "absent=old.png",
                "label=本次完成记录", "visible=#1 · Y", "visible=已完成", "visible=cold.png",
            ], &["panel=Some(Downloads)"]);
        },
    );
    assert_eq!(calls, ["/current.webp"]);
    let history = json(root, &["download", "history"]);
    let rows = history["history"].as_array().unwrap();
    assert_eq!(rows.len(), 2);
    assert!(rows.iter().any(|r| r["workId"] == 1 && r["present"] == true));
    assert!(rows.iter().any(|r| r["workId"] == 4 && r["fileRelPath"] == "old.png"));
}

#[test]
fn prior_success_is_not_redisplayed_as_a_current_completion_or_repair_prompt() {
    let dir = seeded(SAVED);
    frame(
        dir.path(),
        &[
            "downloads",
            "label=本次完成记录",
            "visible=暂无下载任务",
            "absent=补回",
            "absent=已完成",
            "absent=old.png",
        ],
        &["panel=Some(Downloads)"],
    );
    let history = json(dir.path(), &["download", "history"]);
    assert_eq!(history["history"][0]["workId"], 4);
    assert_eq!(history["history"][0]["present"], false);
}

#[test]
fn a_high_attempt_count_still_exposes_automatic_retry_and_single_stop_only() {
    let dir = seeded(FAILED);
    frame(
        dir.path(),
        &[
            "downloads",
            "visible=连接失败，稍后自动重试",
            "visible=停止",
            "absent=立即重试",
            "absent=暂停",
            "absent=忽略",
        ],
        &["panel=Some(Downloads)"],
    );
    let board = panel(&dir);
    assert_eq!(
        board["badge"],
        json!({"failed":1,"running":0,"completed":0})
    );
    assert_eq!(board["running"][0]["attempts"], 81);
}

#[test]
fn timeout_and_connection_errors_remain_distinguishable_on_the_board() {
    let dir = seeded(FAILED);
    inject(
        dir.path(),
        "UPDATE download_task SET last_error='download_timeout';",
    );
    frame(
        dir.path(),
        &[
            "downloads",
            "visible=请求超时，稍后自动重试",
            "absent=连接失败，稍后自动重试",
            "visible=停止",
        ],
        &["panel=Some(Downloads)"],
    );
}

#[test]
fn cancelling_a_failed_task_preserves_the_older_management_receipt() {
    let dir = seeded(FAILED);
    inject(dir.path(), SAVED);
    let before = json(dir.path(), &["download", "history"]);
    frame(
        dir.path(),
        &[
            "downloads",
            "label=停止",
            "visible=暂无下载任务",
            "absent=停止",
        ],
        &["panel=Some(Downloads)"],
    );
    assert_eq!(panel(&dir)["running"], json!([]));
    assert_eq!(json(dir.path(), &["download", "history"]), before);
}

#[test]
fn pending_and_retrying_tasks_have_separate_totals_and_survive_an_empty_history() {
    let dir = seeded(FAILED);
    json(dir.path(), &["download", "add", "8"]);
    frame(
        dir.path(),
        &[
            "downloads",
            "label=本次完成记录",
            "visible=失败",
            "visible=正在等待可用的原图来源",
            "visible=排队中",
            "absent=暂无下载任务",
        ],
        &["panel=Some(Downloads)"],
    );
    let board = panel(&dir);
    assert_eq!(
        board["badge"],
        json!({"failed":1,"running":1,"completed":0})
    );
    assert_eq!(board["running"].as_array().unwrap().len(), 2);
}

#[test]
fn waiting_without_an_address_does_not_invent_a_length_or_attempt() {
    let dir = sample();
    json(dir.path(), &["download", "add", "5", "angle=270"]);
    let task = &panel(&dir)["running"][0];
    assert_eq!(task["receivedBytes"], 0);
    assert_eq!(task["totalBytes"], Value::Null);
    assert_eq!(task["attempts"], 0);
    assert_eq!(task["angle"], 270);
    frame(
        dir.path(),
        &[
            "downloads",
            "visible=正在等待可用的原图来源",
            "absent=100%",
            "absent=0%",
        ],
        &["panel=Some(Downloads)"],
    );
}

#[test]
fn opening_the_board_from_a_later_page_does_not_consume_the_selection_or_advance() {
    let dir = seeded(FAILED);
    frame(
        dir.path(),
        &[
            "next",
            "downloads",
            "visible=失败",
            "label=本次完成记录",
            "back",
        ],
        &[
            "page=2/4 count=40 first=41 ",
            "artist=Studio 01 ",
            "panel=None",
        ],
    );
    assert_eq!(panel(&dir)["running"][0]["workId"], 3);
}

#[test]
fn a_repeated_waiting_click_changes_rotation_in_place_without_overtaking() {
    let dir = sample();
    let first = json(dir.path(), &["download", "add", "9"]);
    json(dir.path(), &["download", "add", "4"]);
    let changed = json(dir.path(), &["download", "add", "9", "angle=180"]);
    assert_eq!(first["id"], changed["id"]);
    let board = panel(&dir);
    assert_eq!(board["badge"]["running"], 2);
    assert_eq!(board["running"][0]["workId"], 9);
    assert_eq!(board["running"][0]["angle"], 180);
    assert_eq!(board["running"][1]["workId"], 4);
}

#[test]
fn a_stopped_wait_can_be_explicitly_requested_again_without_stale_rotation() {
    let dir = sample();
    let task = json(dir.path(), &["download", "add", "3", "angle=270"]);
    json(dir.path(), &["download", "cancel", &task["id"].to_string()]);
    assert_eq!(panel(&dir)["running"], json!([]));
    json(dir.path(), &["download", "add", "3"]);
    let board = panel(&dir);
    assert_eq!(board["running"][0]["angle"], 0);
    assert_eq!(board["badge"]["running"], 1);
}
