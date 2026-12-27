use super::catalog_restart::{fetch, library};
use super::*;

// docs/dashboard-switch-cover-slowdown-diagnostics.md — exercise the return
// path with startup work present. Timing and WAL size need separate telemetry.
fn dashboard_return(ea: &str, operation: &str, actions: &[&str]) {
    let d = library();
    let root = d.path();
    let expected = layout::boxes(root, &["next"]);
    let calls = transport::observe(
        |_, _| (200, b"[]".to_vec()),
        |port| {
            let route = format!("local:{port}");
            let mut args = vec!["headless", "next"];
            args.extend_from_slice(actions);
            args.extend(["crawl", "visible=完整重扫", "back",
                "crawl", "visible=抓取 / 继续", "back", "absent=统计页",
                "absent=重扫完成", "absent=任务完成", "geometry",
                "--crawl", operation, "returning", &route, "4", "11", "12"]);
            let result = run(root, &args);
            let (last, cards) = layout::read_geometry(&result);
            assert!(last.contains("page=2/4 count=40 first=41 "), "{ea} {last}");
            assert!(last.contains("painted=true"), "{ea} {last}");
            assert!(last.contains("panel=None"), "{ea} {last}");
            let ids = |rows: &[layout::Card]| rows.iter().map(|c| c.id).collect::<Vec<_>>();
            assert_eq!(ids(&cards), ids(&expected), "{ea}");
        },
    );
    assert_eq!(calls.len(), 2, "{ea}");
    let batch = json(root, &["crawl", "monitor", "returning"]);
    let tasks = batch["tasks"].as_array().unwrap();
    assert_eq!(tasks.len(), 2, "{ea}");
    for site in ["Y","D"] {
        assert!(tasks.iter().any(|t| t["site"] == site && t["requests"] == 1
            && t["status"] == "done" && t["last"]["result"] == "ok"), "{ea} {batch}");
    }
    let history = json(root, &["review","diagnostics"]);
    let records = history["requests"].as_array().unwrap();
    assert_eq!(records.len(), 2, "{ea}");
    for task in tasks {
        assert!(records.iter().any(|e| e["taskId"] == task["task"]
            && e["kind"] == "native_http"), "{ea} {history}");
    }
}

#[test]
fn refresh_does_not_duplicate_startup_requests() {
    dashboard_return("EA-614", "run", &["refresh","refresh","open","visible=Y 41","back"]);
}

#[test]
fn completed_catalog_preserves_cached_page_and_request_log() {
    dashboard_return("EA-618", "run", &["open","visible=Y 41","label=›","visible=Y 42","back"]);
}

#[test]
fn completed_rescan_returns_without_a_statistics_dialog() {
    dashboard_return("EA-630", "rescan", &["idle"]);
}

#[test]
fn refresh_after_dashboard_exit_does_not_schedule_another_round() {
    dashboard_return("EA-820", "run", &[
        "crawl", "visible=目录任务", "back", "refresh", "refresh",
    ]);
}

#[test]
fn background_rescan_keeps_cached_navigation_available() {
    dashboard_return("EA-1032", "rescan", &[
        "open", "visible=Y 41", "right", "visible=Y 42", "back",
    ]);
}

#[test]
fn background_run_completes_across_multiple_frontend_round_trips() {
    dashboard_return("EA-686", "run", &[
        "open", "visible=Y 41", "back", "crawl", "visible=目录任务", "back",
        "click=110,155", "visible=Y 41", "back",
    ]);
}

fn desktop(d: &TempDir, actions: &[&str], facts: &[&str], accounts: &[&str]) -> Vec<String> {
    transport::observe(
        |_, _| (200, b"[]".to_vec()),
        |port| {
            let route = format!("local:{port}");
            let mut args = actions.to_vec();
            args.extend_from_slice(&["--crawl", "run", "background", &route, "4"]);
            args.extend_from_slice(accounts);
            frame(d.path(), &args, facts);
        },
    )
}

#[test]
fn cached_detail_next_and_back_leave_the_second_page_intact_during_startup() {
    let d = library();
    let paths = desktop(
        &d,
        &[
            "next",
            "open",
            "visible=Y 41",
            "label=›",
            "visible=Y 42",
            "back",
        ],
        &["page=2/4 count=40 first=41 "],
        &["11", "12"],
    );
    assert_eq!(paths.len(), 2);
    let v = json(d.path(), &["crawl", "monitor", "background"]);
    assert!(
        v["tasks"]
            .as_array()
            .unwrap()
            .iter()
            .all(|t| t["status"] == "done")
    );
}

#[test]
fn reentering_last_page_detail_does_not_restart_a_duplicate_account() {
    let d = library();
    let paths = desktop(
        &d,
        &[
            "next",
            "next",
            "next",
            "open",
            "back",
            "open",
            "visible=Y 121",
        ],
        &["page=4/4 count=40 first=121 ", "detail=121 "],
        &["11", "11"],
    );
    assert_eq!(paths, ["/post.json?page=1&limit=100&tags=alice"]);
}

#[test]
fn a_stopped_site_does_not_stop_cached_detail_or_other_site_at_startup() {
    let d = library();
    fetch(d.path(), "limited", &["11"], "1", |_| (429, ""));
    let paths = desktop(
        &d,
        &["open", "visible=Y 1", "right", "visible=Y 2"],
        &["detail=2 "],
        &["11", "12"],
    );
    assert_eq!(paths, ["/posts.json?page=1&limit=100&tags=alice"]);
    let v = json(d.path(), &["crawl", "monitor", "background"]);
    assert_eq!(v["tasks"][0]["requests"], 0);
    assert_eq!(v["tasks"][1]["requests"], 1);
}

#[test]
fn dismissed_marker_prompt_keeps_navigation_and_allows_background_resume() {
    let d = library();
    let paths = desktop(
        &d,
        &[
            "right-click=110,155",
            "label=设置历史标记点",
            "visible=确认更新",
            "next",
            "back",
            "next",
            "open",
            "visible=Y 41",
        ],
        &["detail=41 "],
        &["11"],
    );
    assert_eq!(paths.len(), 1);
    assert_eq!(
        json(d.path(), &["review", "mark", "6", "Y", "6", "confirm"])["decisionSeq"],
        1
    );
}

#[test]
fn foreground_navigation_survives_a_malformed_response_without_publishing_candidates() {
    let d = library();
    let paths = transport::observe(
        |_, _| (200, b"not-json".to_vec()),
        |p| {
            frame(
                d.path(),
                &[
                    "next",
                    "next",
                    "previous",
                    "open",
                    "visible=Y 41",
                    "--crawl",
                    "run",
                    "broken",
                    &format!("local:{p}"),
                    "1",
                    "11",
                ],
                &["detail=41 "],
            );
        },
    );
    assert_eq!(paths.len(), 1);
    let v = json(d.path(), &["crawl", "monitor", "broken"]);
    assert_eq!(v["tasks"][0]["last"]["result"], "invalid_catalog");
    frame(d.path(), &["next"], &["page=2/4 count=40 first=41 "]);
}

#[test]
fn confirmed_startup_switch_routes_background_requests_to_selected_library() {
    let d = library();
    run(d.path(), &["storage", "backup", "chosen.db"]);
    inject(
        d.path(),
        "UPDATE account SET account_uid='later' WHERE id=11;",
    );
    let paths = desktop(
        &d,
        &[
            "--restore",
            "chosen.db",
            "safety",
            "next",
            "open",
            "visible=Y 41",
        ],
        &["detail=41 "],
        &["11"],
    );
    assert_eq!(paths, ["/post.json?page=1&limit=100&tags=alice"]);
    let (v, c) = fetch(&d.path().join("safety"), "old", &["11"], "1", |_| {
        (200, "[]")
    });
    assert_eq!(v["tasks"][0]["status"], "done");
    assert_eq!(c, ["/post.json?page=1&limit=100&tags=later"]);
}

#[test]
fn startup_catalog_does_not_require_a_full_scan_before_navigation() {
    dashboard_return("EA-661", "run", &[
        "open", "visible=Y 41", "right", "visible=Y 42", "idle", "left", "visible=Y 41", "back",
    ]);
}

#[test]
fn rate_limited_startup_keeps_cached_detail_and_other_site_available() {
    let d = library();
    fetch(d.path(), "limited", &["11"], "1", |_| (429, ""));
    let paths = desktop(
        &d,
        &["next", "open", "visible=Y 41", "right", "visible=Y 42", "back",
          "crawl", "visible=目录任务", "back", "click=110,155", "visible=Y 41"],
        &["page=2/4 count=40 first=41 ", "detail=41 ", "painted=true"],
        &["11", "12"],
    );
    assert_eq!(paths, ["/posts.json?page=1&limit=100&tags=alice"], "EA-LAT-M06-01");
    let v = json(d.path(), &["crawl", "monitor", "background"]);
    assert_eq!(v["tasks"][0]["requests"], 0, "EA-LAT-M06-01");
    assert_eq!(v["tasks"][1]["requests"], 1, "EA-LAT-M06-01");
    assert_eq!(v["tasks"][1]["status"], "done", "EA-LAT-M06-01");
}

// F039:51,103 / F099:148 / F462:7. Do not release the GET until the
// foreground has reported a painted frame at the second checkpoint.
fn during_request(operation: &str, actions: &[&str], expected: &[&str]) {
    use std::io::{BufRead, BufReader, Write};
    use std::process::{Command, Stdio};
    let d = library();
    let listener = crate::loopback::listen().unwrap();
    let endpoint = format!("local:{}", listener.local_addr().unwrap().port());
    let mut child = Command::new(env!("CARGO_BIN_EXE_r275-lab"))
        .current_dir(d.path())
        .args(["headless","idle","checkpoint"])
        .args(actions)
        .args(["checkpoint","--crawl",operation,"held",&endpoint,"1","11"])
        .stdin(Stdio::piped()).stdout(Stdio::piped()).spawn().unwrap();
    let mut frames = BufReader::new(child.stdout.take().unwrap()).lines().map(Result::unwrap);
    assert!(frames.any(|line| line == "checkpoint"));
    let (request, socket) = super::catalog::accept(&listener);
    assert!(request.contains("tags=alice"));
    writeln!(child.stdin.as_mut().unwrap(), "continue").unwrap();
    let mut last = String::new();
    loop {
        let line = frames.next().expect("no foreground checkpoint");
        if line == "checkpoint" {
            break;
        }
        if line.starts_with("peak=") {
            last = line;
        }
    }
    for fact in expected.iter().copied().chain(["painted=true"]) {
        assert!(last.contains(fact), "{fact} missing in {last}");
    }
    let monitor = || json(d.path(), &["crawl","monitor","held"]);
    let pending = monitor();
    assert_eq!(pending["tasks"][0]["status"], "running");
    assert_eq!(pending["tasks"][0]["requests"], 0);
    super::catalog::reply(socket,"200 OK","[]");
    writeln!(child.stdin.take().unwrap(), "continue").unwrap();
    frames.for_each(drop);
    assert!(child.wait().unwrap().success());
    let done = monitor();
    assert_eq!(done["tasks"][0]["requests"], 1);
    assert_eq!(done["tasks"][0]["status"], "done");
}

#[test]
fn cached_detail_and_its_neighbor_paint_before_the_catalog_response() {
    during_request("run", &["next","open","visible=Y 41","right","visible=Y 42"],
        &["detail=42 "]);
}

#[test]
fn cached_page_survives_selection_and_detail_round_trips_while_rescan_is_held() {
    during_request("rescan", &["toggle","toggle","next","open","visible=Y 41",
        "right","visible=Y 42","back","previous","next"],
        &["page=2/4 count=40 first=41 ", "panel=None"]);
}

// P25-02/05/07: the pending request is released only after the final paint.
#[test]
fn similarity_jumps_stay_interactive_while_the_catalog_is_waiting() {
    for operation in ["run","rescan"] {
        during_request(operation, &["open","visible=Y 1","label=相似 #2","visible=Y 2",
            "label=相似 #1","visible=Y 1"], &["detail=1 ", "similar=2 "]);
    }
}

#[test]
fn leaving_an_old_detail_for_the_last_page_paints_only_the_current_neighbor() {
    for operation in ["run","rescan"] {
        during_request(operation, &["open","right","visible=Y 2","back","next","next","next",
            "open","visible=Y 121","right","visible=Y 122","idle","left","visible=Y 121"],
            &["page=4/4 count=40 first=121 ", "detail=121 "]);
    }
}

#[test]
fn cancelling_a_marker_prompt_during_rescan_restores_page_navigation() {
    during_request("rescan", &["right-click=110,155","label=设置历史标记点",
        "visible=确认更新","next","back","next","open","visible=Y 41"],
        &["page=2/4 count=40 first=41 ", "detail=41 "]);
}
