use super::catalog_restart::{fetch, library};
use super::*;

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
