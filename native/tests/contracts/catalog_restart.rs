use super::*;
pub(super) fn fetch(
    root: &Path,
    batch: &str,
    accounts: &[&str],
    budget: &str,
    handler: fn(&str) -> (u16, &'static str),
) -> (Value, Vec<String>) {
    let mut result = Value::Null;
    let calls = transport::observe(
        move |_, path| {
            let (code, body) = handler(path);
            (code, body.as_bytes().to_vec())
        },
        |port| {
            let route = format!("local:{port}");
            let mut args = vec!["crawl", "run", batch, &route, budget];
            args.extend_from_slice(accounts);
            result = json(root, &args);
        },
    );
    (result, calls)
}

pub(super) fn library() -> TempDir {
    seeded(
        "INSERT INTO artist_fetch_scope VALUES(1);
        INSERT INTO account(id,artist_id,platform,account_uid) VALUES
        (11,1,'Y','alice'),(12,1,'D','alice'),(13,1,'Y','bob'),(14,1,'P','77');",
    )
}

fn empty(_: &str) -> (u16, &'static str) {
    (200, "[]")
}

// tests/integration/crawl/independent-sites.test.mjs 615/619/628/632
// tests/integration/crawl/queue-blocking-remediation.test.mjs 1c.
#[test]
fn each_site_can_be_the_only_remaining_request_after_a_three_site_restart() {
    let paths = ["/post.json?", "/posts.json?", "/ajax/user/77/profile/all"];
    for blocked in paths {
        let d = library();
        let drain = |hold: bool| {
            let mut report = Value::Null;
            let calls = transport::observe(
                move |_, path| {
                    if hold && path.contains(blocked) {
                        (429, b"{}".to_vec())
                    } else if path.contains("/profile/all") {
                        (200, br#"{"error":false,"body":{"illusts":{},"manga":[]}}"#.to_vec())
                    } else {
                        (200, b"[]".to_vec())
                    }
                },
                |port| {
                    report = json(d.path(), &["crawl", "run", "three", &format!("local:{port}"),
                        "3", "11", "12", "14"]);
                },
            );
            (report, calls)
        };
        let (before, calls) = drain(true);
        assert_eq!(calls.len(), 3);
        for path in paths {
            assert_eq!(calls.iter().filter(|s| s.contains(path)).count(), 1);
        }
        let mut ids = std::collections::HashSet::new();
        assert_eq!(before["tasks"].as_array().unwrap().len(), 3);
        for (i, site) in ["Y","D","P"].iter().enumerate() {
            let row = &before["tasks"][i];
            let id = row["task"].as_i64().unwrap();
            assert!(id > 0 && ids.insert(id));
            assert_eq!(row["site"], *site);
            assert_eq!(row["requests"], 1);
            let event = &row["last"];
            if paths[i] == blocked {
                assert_eq!(row["status"], "failed_retryable");
                assert_eq!(event["result"], "http_429");
                assert_eq!(event["clock"]["cool"].as_i64().unwrap()
                    - event["end"].as_i64().unwrap(), 60_000);
            } else {
                assert_eq!(row["status"], "done");
                assert_eq!(event["result"], "ok");
            }
        }
        let (held, calls) = drain(false);
        assert!(calls.is_empty(), "{blocked}: {calls:?}");
        assert_eq!(held, before);
        inject(d.path(), "UPDATE crawl_task_event SET detail_json=
            json_set(detail_json,'$.clock.next',1) WHERE kind='native_http'");
        let (cooling, calls) = drain(false);
        assert!(calls.is_empty(), "{calls:?}");
        for i in 0..3 {
            let row = &cooling["tasks"][i];
            assert_eq!(row["task"], before["tasks"][i]["task"]);
            assert_eq!(row["requests"], 1);
            assert_eq!(row["last"]["clock"]["next"], 1);
            assert_eq!(row["last"]["clock"]["cool"], before["tasks"][i]["last"]["clock"]["cool"]);
        }
        inject(d.path(), "UPDATE crawl_task_event SET detail_json=
            json_set(detail_json,'$.clock.cool',1) WHERE kind='native_http'
            AND json_extract(detail_json,'$.result')='http_429' ");
        let (done, calls) = drain(false);
        assert_eq!(calls.len(), 1);
        assert!(calls[0].contains(blocked));
        assert_eq!(done["tasks"].as_array().unwrap().len(), 3);
        for (i, path) in paths.iter().enumerate() {
            let row = &done["tasks"][i];
            assert_eq!(row["task"], before["tasks"][i]["task"]);
            assert_eq!(row["status"], "done");
            assert_eq!(row["requests"], if *path == blocked { 2 } else { 1 });
        }
        assert!(drain(false).1.is_empty());
    }
}
fn first(_: &str) -> (u16, &'static str) {
    (200, r#"[{"id":501,"tags":"alice"}]"#)
}
fn monitor(d: &TempDir, batch: &str) -> Value {
    json(d.path(), &["crawl", "monitor", batch])["tasks"][0].clone()
}

fn interrupted() -> TempDir {
    let d = library();
    let (v, c) = fetch(d.path(), "before", &["11"], "1", first);
    assert!(c[0].contains("page=1&"));
    assert_eq!(v["tasks"][0]["status"], "queued");
    inject(d.path(), "UPDATE crawl_task SET status='running';");
    d
}

#[test]
fn new_round_inherits_running_page_and_closes_predecessor_without_replaying_receipts() {
    let d = interrupted();
    let (v, c) = fetch(d.path(), "after", &["11"], "1", empty);
    assert_eq!(c.len(), 1);
    assert!(c[0].contains("page=2&"));
    assert_eq!(v["tasks"][0]["status"], "done");
    let old = monitor(&d, "before");
    assert_eq!(old["round"], "settling");
    assert_eq!(old["requests"], 1);
    assert_eq!(old["last"]["count"], 1);
    assert_eq!(old["status"], "done");
}

#[test]
fn same_round_restart_keeps_task_identity_and_no_second_drain() {
    let d = interrupted();
    let before = monitor(&d, "before");
    let (v, c) = fetch(d.path(), "before", &["11"], "1", empty);
    assert!(c[0].contains("page=2&"));
    assert_eq!(v["tasks"][0]["task"], before["task"]);
    assert_eq!(v["tasks"][0]["requests"], 2);
    let (again, c) = fetch(d.path(), "before", &["11"], "1", empty);
    assert!(c.is_empty());
    assert_eq!(again, v);
}

#[test]
fn interrupted_checkpoint_never_follows_a_changed_account_uid() {
    let d = interrupted();
    inject(
        d.path(),
        "UPDATE account SET account_uid='carol' WHERE id=11;",
    );
    let (_, calls) = fetch(d.path(), "new-owner", &["11"], "1", empty);
    assert!(calls[0].contains("page=1&limit=100&tags=carol"));
    assert_eq!(monitor(&d, "before")["status"], "running");
}

#[test]
fn chain_of_transfers_settles_all_ancestors_exactly_once() {
    let d = interrupted();
    let (_, calls) = fetch(d.path(), "middle", &["11"], "1", |_| {
        (200, r#"[{"id":502,"tags":"alice"}]"#)
    });
    assert!(calls[0].contains("page=2&"));
    assert_eq!(monitor(&d, "before")["status"], "yielding");
    let (_, calls) = fetch(d.path(), "last", &["11"], "1", empty);
    assert!(calls[0].contains("page=3&"));
    for name in ["before", "middle", "last"] {
        let t = monitor(&d, name);
        assert_eq!(t["status"], "done");
        assert_eq!(t["requests"], 1);
    }
}

#[test]
fn repeated_head_after_an_interruption_is_not_a_successful_next_page() {
    let d = interrupted();
    let (v, _) = fetch(d.path(), "repeat", &["11"], "1", first);
    assert_eq!(v["tasks"][0]["last"]["result"], "invalid_catalog");
    assert_eq!(monitor(&d, "before")["status"], "yielding");
    let (_, calls) = fetch(d.path(), "retry", &["11"], "1", empty);
    assert!(calls[0].contains("page=2&"));
    assert_eq!(monitor(&d, "before")["status"], "done");
}

#[test]
fn limited_y_pauses_peer_accounts_but_d_and_pixiv_finish_on_same_route() {
    let d = library();
    fetch(d.path(), "limited", &["11"], "1", |_| (429, "{}"));
    let (v, c) = fetch(d.path(), "other", &["13", "12", "14"], "3", |line| {
        if line.contains("/profile/all") {
            (200, r#"{"error":false,"body":{"illusts":{},"manga":[]}}"#)
        } else {
            empty(line)
        }
    });
    assert_eq!(c.len(), 2);
    assert!(c.iter().any(|s| s.contains("/posts.json?")));
    assert!(c.iter().any(|s| s.contains("/ajax/user/77/profile/all")));
    assert_eq!(v["tasks"][0]["requests"], 0);
    for i in [1, 2] {
        assert_eq!(v["tasks"][i]["status"], "done");
    }
}

#[test]
fn persisted_stop_expires_then_only_unfinished_site_resumes() {
    let d = library();
    let (v, c) = fetch(d.path(), "pause", &["11", "12"], "2", |line| {
        if line.contains("/post.json?") {
            (429, "{}")
        } else {
            empty(line)
        }
    });
    assert_eq!(c.len(), 2);
    assert_eq!(v["tasks"][1]["status"], "done");
    let (held, c) = fetch(d.path(), "pause", &["11", "12"], "2", empty);
    assert!(c.is_empty());
    assert_eq!(held, v);
    inject(
        d.path(),
        "UPDATE crawl_task_event SET detail_json=json_set(detail_json,'$.clock.cool',1,'$.clock.next',1) WHERE kind='native_http';",
    );
    let (done, c) = fetch(d.path(), "pause", &["11", "12"], "2", empty);
    assert_eq!(c.len(), 1);
    assert!(c[0].contains("/post.json?page=1"));
    assert_eq!(done["tasks"][0]["failures"], 0);
    assert_eq!(done["tasks"][1]["requests"], 1);
}

#[test]
fn pixiv_index_checkpoint_keeps_deduplicated_ids_across_new_batch() {
    let d = library();
    fetch(d.path(), "index", &["14"], "1", |_| {
        (
            200,
            r#"{"error":false,"body":{"illusts":{"9":null,"7":null},"manga":{"7":null}}}"#,
        )
    });
    inject(d.path(), "UPDATE crawl_task SET status='running';");
    let (v, c) = fetch(d.path(), "detail", &["14"], "1", |_| {
        (
            200,
            r#"{"error":false,"body":{"works":{"9":{"id":"9","userId":"77","tags":[]},"7":{"id":"7","userId":"77","tags":[]}}}}"#,
        )
    });
    assert!(c[0].contains("ids%5B%5D=9&ids%5B%5D=7"));
    assert_eq!(v["tasks"][0]["last"]["count"], 2);
    assert_eq!(monitor(&d, "index")["status"], "done");
}

#[test]
fn duplicate_account_arguments_cannot_double_dispatch_across_sites() {
    let d = library();
    let (v, c) = fetch(d.path(), "unique", &["11", "12", "11", "12"], "4", empty);
    assert_eq!(c.len(), 2);
    assert_eq!(v["tasks"].as_array().unwrap().len(), 2);
    for endpoint in ["/post.json?", "/posts.json?"] {
        assert_eq!(
            c.iter().filter(|path| path.contains(endpoint) && path.contains("tags=alice")).count(),
            1,
            "{c:?}"
        );
    }
}

#[test]
fn second_failure_parks_task_without_consuming_peer_budget() {
    let d = library();
    let (v, c) = fetch(d.path(), "bad", &["11"], "5", |_| (200, "{}"));
    assert_eq!(c.len(), 2);
    assert_eq!(v["tasks"][0]["failures"], 2);
    let (next, c) = fetch(d.path(), "follow", &["11", "13"], "2", empty);
    assert_eq!(c.len(), 1);
    assert!(c[0].contains("tags=bob"));
    assert_eq!(next["tasks"][0]["failures"], 2);
    assert_eq!(next["tasks"][1]["status"], "done");
}
