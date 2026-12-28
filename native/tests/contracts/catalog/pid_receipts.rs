use super::super::transport;
use super::*;
use serde_json::json;

#[derive(Clone, Copy)]
enum Fault {
    WrongOwner,
    Missing,
    BadTags,
    Offline,
}
use Fault::*;

fn exercise(ea: &str, pages: Option<u32>, fault: Fault, transfer: bool) {
    let dir = library();
    let root = dir.path();
    inject(root, "UPDATE account SET first_full_done=0 WHERE id=5;");
    let mut good = json!({"error":false,"body":{"works":{
        "901":{"id":"901","userId":"77","tags":["red"]},
        "902":{"id":"902","userId":"77","tags":[],"pageCount":1}
    }}});
    if let Some(n) = pages {
        good["body"]["works"]["901"]["pageCount"] = json!(n);
    }
    let mut bad = good.clone();
    let work = &mut bad["body"]["works"]["901"];
    match fault {
        WrongOwner => work["userId"] = json!("78"),
        Missing => *work = Value::Null,
        BadTags => work["tags"] = json!([false]),
        Offline => {}
    }
    let calls = transport::observe(
        move |i, _| match i {
            0 => (
                200,
                br#"{"error":false,"body":{"illusts":{"901":{},"902":{}},"manga":{"901":{}}}}"#
                    .to_vec(),
            ),
            1 if matches!(fault, Offline) => (503, vec![]),
            1 => (200, bad.to_string().into_bytes()),
            _ => (200, good.to_string().into_bytes()),
        },
        |port| {
            let route = format!("local:{port}");
            let step = |batch| json(root, &["crawl", "run", batch, &route, "1", "5", "5"]);
            let start = step("history");
            let first = &start["tasks"][0];
            assert_eq!(first["last"]["count"], 0, "{ea}");
            assert_eq!(first["status"], "queued", "{ea}");
            assert_eq!(first["requests"], 1, "{ea}");
            let stalled = step("history");
            let row = &stalled["tasks"][0];
            assert_eq!(row["task"], first["task"], "{ea}");
            assert_eq!(row["requests"], 2, "{ea}");
            assert_eq!(row["status"], "failed_retryable", "{ea}");
            assert_eq!(row["round"], "running", "{ea}");
            assert_eq!(
                row["last"]["result"],
                if matches!(fault, Offline) {
                    "http_503"
                } else {
                    "invalid_catalog"
                },
                "{ea}"
            );
            assert!(row["last"].get("count").is_none(), "{ea}");
            let screen = gui(
                root,
                &[
                    "crawl",
                    "visible=P   failed_retryable   1 项   失败 1 次",
                    "absent=完整新增PID 1",
                    "absent=已全部收录",
                    "absent=总数 0",
                    "back",
                ],
            );
            assert!(screen.contains("panel=None"), "{ea}");
            assert_eq!(monitor(root), stalled, "{ea}");
            let target = if transfer { "resume" } else { "history" };
            let completed = step(target);
            let done = &completed["tasks"][0];
            assert_eq!(done["task"] != row["task"], transfer, "{ea}");
            assert_eq!(done["artist"], 1, "{ea}");
            assert_eq!(done["site"], "P", "{ea}");
            assert_eq!(done["last"]["count"], 2, "{ea}");
            assert_eq!(done["requests"], if transfer { 1 } else { 3 }, "{ea}");
            assert_eq!(done["status"], "done", "{ea}");
            assert_eq!(done["round"], "settling", "{ea}");
            assert_eq!(done["failures"], 0, "{ea}");
            if transfer {
                let prior = monitor(root);
                let old = &prior["tasks"][0];
                assert_eq!(old["task"], row["task"], "{ea}");
                assert_eq!(old["last"], row["last"], "{ea}");
                assert_eq!(old["requests"], 2, "{ea}");
                assert_eq!(old["round"], "settling", "{ea}");
                assert_eq!(old["status"], "done", "{ea}");
                assert_eq!(step("history"), prior, "{ea} replay of transferred task");
                assert_eq!(monitor(root), prior, "{ea}");
            }
            assert_eq!(step(target), completed, "{ea}");
            assert_eq!(
                json(root, &["download", "history"])["history"],
                json!([]),
                "{ea}"
            );
            let events = json(root, &["review", "diagnostics"]);
            let log = events["requests"].as_array().unwrap();
            assert_eq!(log.len(), 3, "{ea}");
            for (entry, task) in log.iter().zip([done, row, first]) {
                assert_eq!(entry["taskId"], task["task"], "{ea}");
                assert_eq!(entry["ts"], task["last"]["end"], "{ea}");
            }
        },
    );
    assert_eq!(calls.len(), 3, "{ea} {calls:?}");
    assert_eq!(calls[0], "/ajax/user/77/profile/all", "{ea}");
    assert!(
        calls[1].starts_with("/ajax/user/77/profile/illusts?"),
        "{ea}"
    );
    assert_eq!(calls[1].matches("ids%5B%5D=").count(), 2, "{ea}");
    assert!(calls[1].contains("ids%5B%5D=902&ids%5B%5D=901"), "{ea}");
    assert_eq!(calls[2], calls[1], "{ea}");
}

macro_rules! receipts {
    ($($name:ident, $ea:literal, $pages:expr, $fault:ident, $transfer:literal;)+) => {$(
        #[test]
        fn $name() {
            eprintln!("{}", $ea);
            exercise($ea, $pages, $fault, $transfer);
        }
    )+};
}

receipts! {
    candidate_not_accepted, "EA-200", Some(4), WrongOwner, false;
    partial_not_complete, "EA-202", Some(5), Missing, false;
    incomplete_details, "EA-203", Some(6), BadTags, false;
    unconfirmed_pages, "EA-204", Some(3), Missing, true;
    pending_at_failure, "EA-205", Some(5), Offline, false;
    count_unit, "EA-206", Some(7), WrongOwner, false;
    prior_snapshot, "EA-207", Some(5), Offline, true;
    unknown_total, "EA-209", None, Missing, false;
    pid_not_pages, "EA-211", Some(12), BadTags, false;
    resumable, "EA-259-01", Some(5), Offline, false;
    no_terminal_evidence, "EA-259-02", Some(5), WrongOwner, true;
    transferred_contribution, "EA-259-03", Some(5), Missing, true;
    absent_not_zero, "EA-259-04", None, Offline, true;
    source_stage, "EA-262-01", Some(9), Missing, false;
    source_position, "EA-262-02", Some(10), WrongOwner, false;
    uid_error, "EA-262-04", Some(8), WrongOwner, true;
    no_synthetic_hit, "EA-263-03", None, BadTags, true;
    fresh_binding, "EA-594", Some(2), WrongOwner, false;
}
