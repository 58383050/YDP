use super::*;
use transport::observe;

const ONE: &[u8] = br#"[{"id":700,"tags":"sky"}]"#;
const TWO: &[u8] = br#"[{"id":600,"tags":"sea"}]"#;

fn accounts() -> TempDir {
    seeded(
        "INSERT INTO artist_fetch_scope VALUES(1);
        INSERT INTO account(id,artist_id,platform,account_uid)
        VALUES(1,1,'Y','iris'),(2,1,'Y','fern'),(3,1,'P','77');",
    )
}

fn step(root: &Path, port: u16, batch: &str, account: &str) -> Value {
    let result = json(
        root,
        &[
            "crawl",
            "run",
            batch,
            &format!("local:{port}"),
            "1",
            account,
        ],
    );
    assert_eq!(result["tasks"].as_array().unwrap().len(), 1);
    result["tasks"][0].clone()
}

fn first(n: usize, _: &str) -> (u16, Vec<u8>) {
    (200, if n == 0 { ONE.to_vec() } else { b"[]".to_vec() })
}

#[test]
fn new_batch_inherits_the_next_page_and_retains_original_request_history() {
    let dir = accounts();
    let root = dir.path();
    let paths = observe(first, |p| {
        let before = step(root, p, "old", "1");
        assert_eq!(before["status"], "queued");
        let after = step(root, p, "new", "1");
        assert_ne!(before["task"], after["task"]);
        assert_eq!(after["status"], "done");
        assert_eq!(after["requests"], 1);
        let old = json(root, &["crawl", "monitor", "old"]);
        assert_eq!(old["tasks"][0]["requests"], 1);
        assert_eq!(old["tasks"][0]["last"], before["last"]);
        assert_eq!(old["tasks"][0]["round"], "settling");
        frame(root, &[], &["page=1/4 count=40 first=1 "]);
    });
    assert_eq!(
        paths,
        [
            "/post.json?page=1&limit=100&tags=iris",
            "/post.json?page=2&limit=100&tags=iris"
        ]
    );
}

#[test]
fn transferring_twice_leaves_one_live_cursor_and_replaying_the_old_batch_is_silent() {
    let dir = accounts();
    let root = dir.path();
    let paths = observe(
        |n, _| {
            (
                200,
                match n {
                    0 => ONE,
                    1 => TWO,
                    _ => b"[]",
                }
                .to_vec(),
            )
        },
        |p| {
            step(root, p, "a", "1");
            step(root, p, "b", "1");
            let old = step(root, p, "a", "1");
            assert_eq!(old["status"], "yielding");
            assert_eq!(old["requests"], 1);
            assert_eq!(step(root, p, "c", "1")["status"], "done");
            for batch in ["a", "b", "c"] {
                let report = step(root, p, batch, "1");
                assert_eq!(report["status"], "done");
                assert_eq!(report["requests"], 1);
            }
        },
    );
    assert_eq!(paths.len(), 3);
    assert!(paths[2].contains("page=3&"));
}

#[test]
fn an_invalid_response_retries_the_same_page_in_a_different_process() {
    let dir = accounts();
    let paths = observe(
        |n, _| {
            (
                200,
                match n {
                    0 => ONE,
                    1 => b"broken",
                    _ => b"[]",
                }
                .to_vec(),
            )
        },
        |p| {
            let root = dir.path();
            step(root, p, "scan", "1");
            let bad = step(root, p, "scan", "1");
            assert_eq!(bad["last"]["result"], "invalid_catalog");
            assert_eq!(bad["failures"], 1);
            let recovered = step(root, p, "retry", "1");
            assert_eq!(recovered["status"], "done");
            assert_eq!(recovered["failures"], 0);
        },
    );
    assert_eq!(paths.len(), 3);
    assert_eq!(paths[1], paths[2]);
    assert!(paths[2].contains("page=2&"));
}

#[test]
fn a_repeated_head_across_batches_cannot_advance_the_catalog() {
    let dir = accounts();
    let paths = observe(
        |_, _| (200, ONE.to_vec()),
        |p| {
            step(dir.path(), p, "one", "1");
            let bad = step(dir.path(), p, "two", "1");
            assert_eq!(bad["status"], "failed_retryable");
            assert_eq!(bad["last"]["result"], "invalid_catalog");
        },
    );
    assert_eq!(paths.len(), 2);
    assert!(paths[1].contains("page=2&"));
}

#[test]
fn a_different_account_on_the_same_site_starts_its_own_history() {
    let dir = accounts();
    let paths = observe(first, |p| {
        step(dir.path(), p, "primary", "1");
        step(dir.path(), p, "secondary", "2");
        step(dir.path(), p, "resume", "1");
    });
    assert_eq!(paths.len(), 3);
    assert!(paths[1].contains("page=1&limit=100&tags=fern"));
    assert!(paths[2].contains("page=2&limit=100&tags=iris"));
}

#[test]
fn replacing_an_account_uid_cannot_inherit_the_previous_owners_history() {
    let dir = accounts();
    let paths = observe(first, |p| {
        step(dir.path(), p, "primary", "1");
        inject(
            dir.path(),
            "UPDATE account SET account_uid='newname' WHERE id=1;",
        );
        step(dir.path(), p, "fresh", "1");
    });
    assert_eq!(paths.len(), 2);
    assert!(paths[1].contains("page=1&limit=100&tags=newname"));
}

#[test]
fn an_explicit_full_rescan_starts_at_the_head_instead_of_stealing_incremental_progress() {
    let dir = accounts();
    let paths = observe(first, |p| {
        let daily = step(dir.path(), p, "daily", "1");
        assert_eq!(daily["status"], "queued");
        let rescan = json(
            dir.path(),
            &["crawl", "rescan", "manual", &format!("local:{p}"), "1", "1"],
        );
        assert_eq!(rescan["tasks"][0]["status"], "done");
        let resumed = step(dir.path(), p, "daily", "1");
        assert_eq!(resumed["task"], daily["task"]);
        assert_eq!(resumed["status"], "done");
    });
    assert_eq!(
        paths,
        [
            "/post.json?page=1&limit=100&tags=iris",
            "/post.json?page=1&limit=100&tags=iris",
            "/post.json?page=2&limit=100&tags=iris",
        ]
    );
}

#[test]
fn the_next_daily_round_after_completion_starts_at_the_head() {
    let dir = accounts();
    let paths = observe(
        |_, _| (200, b"[]".to_vec()),
        |p| {
            for name in ["day1", "day2"] {
                assert_eq!(step(dir.path(), p, name, "1")["status"], "done");
            }
        },
    );
    assert_eq!(paths.len(), 2);
    assert_eq!(paths[0], paths[1]);
}

#[test]
fn failed_multi_account_preparation_does_not_consume_a_live_checkpoint() {
    let dir = accounts();
    let paths = observe(first, |p| {
        let root = dir.path();
        let before = step(root, p, "before", "1");
        let failed = command(
            root,
            &["crawl", "run", "bad", &format!("local:{p}"), "1", "1", "99"],
        );
        assert!(!failed.status.success());
        assert_eq!(
            json(root, &["crawl", "monitor", "bad"])["tasks"],
            serde_json::json!([])
        );
        assert_eq!(
            json(root, &["crawl", "monitor", "before"])["tasks"][0],
            before
        );
        assert_eq!(step(root, p, "before", "1")["status"], "done");
    });
    assert_eq!(paths.len(), 2);
    assert!(paths[1].contains("page=2&"));
}

#[test]
fn pixiv_continues_the_pending_pid_list_without_requesting_the_index_again() {
    let dir = accounts();
    let paths = observe(
        |n, _| {
            (
                200,
                if n == 0 {
                    br#"{"error":false,"body":{"illusts":{"52":null},"manga":{"52":null}}}"#
                        .to_vec()
                } else {
                    br#"{"error":false,"body":{"works":{"52":{"id":"52","userId":"77","tags":["sky"],"pageCount":2}}}}"#.to_vec()
                },
            )
        },
        |p| {
            assert_eq!(step(dir.path(), p, "list", "3")["status"], "queued");
            let done = step(dir.path(), p, "posts", "3");
            assert_eq!(done["status"], "done");
            assert_eq!(done["last"]["count"], 1);
        },
    );
    assert_eq!(paths.len(), 2);
    assert_eq!(paths[0], "/ajax/user/77/profile/all");
    assert!(paths[1].starts_with("/ajax/user/77/profile/illusts?ids%5B%5D=52&work_category="));
}

#[test]
fn only_completed_first_history_changes_the_account_in_the_exported_package() {
    let dir = accounts();
    let root = dir.path();
    run(root, &["storage", "export", "initial.db"]);
    let paths = observe(first, |p| {
        step(root, p, "start", "1");
        run(root, &["storage", "export", "partial.db"]);
        let partial = json(root, &["storage", "inspect", "initial.db", "partial.db"]);
        assert!(partial["differences"]["account"].is_null());
        assert_eq!(step(root, p, "finish", "1")["status"], "done");
        run(root, &["storage", "export", "done.db"]);
        let done = json(root, &["storage", "inspect", "initial.db", "done.db"]);
        assert_eq!(
            done["differences"]["account"],
            serde_json::json!({"added":0,"changed":1,"removed":0})
        );
        assert_eq!(step(root, p, "again", "1")["status"], "done");
        run(root, &["storage", "export", "again.db"]);
        let again = json(root, &["storage", "inspect", "done.db", "again.db"]);
        assert!(again["differences"]["account"].is_null());
    });
    assert_eq!(paths.len(), 3);
}

#[test]
fn a_new_batch_cannot_bypass_a_persisted_rate_limit() {
    let dir = accounts();
    let paths = observe(
        |_, _| (429, vec![]),
        |p| {
            let failed = step(dir.path(), p, "limited", "1");
            assert_eq!(failed["last"]["result"], "http_429");
            let retry = step(dir.path(), p, "later", "1");
            assert_eq!(retry["requests"], 0);
            assert_eq!(retry["failures"], 1);
            assert!(retry["last"].is_null());
        },
    );
    assert_eq!(paths.len(), 1);
}
