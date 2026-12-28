use super::*;
mod receipts;
use crate::loopback;
mod observation;
mod endpoints;
mod pid_receipts;
mod participants;
mod snapshots;
mod admissions;
mod batch_evidence;
mod ownership;
mod checkpoints;
mod paged_history;
mod proxy_routes;
use std::{
    io::{BufRead, BufReader, Write},
    net::{TcpListener, TcpStream},
    thread,
    time::{Duration, Instant},
};

fn library() -> TempDir {
    seeded(
        "INSERT INTO artist(id,status) VALUES(2,'confirmed'),(3,'confirmed');
        INSERT INTO artist_name(artist_id,name,kind) VALUES(2,'Second','current'),(3,'Outside','current');
        INSERT INTO artist_fetch_scope(artist_id) VALUES(1),(2);
        INSERT INTO account(id,artist_id,platform,account_uid,first_full_done) VALUES
        (1,1,'Y','picked',1),(2,2,'Y','second',1),(3,2,'D','third',1),
        (4,3,'Y','outside',1),(5,1,'P','77',1);",
    )
}

fn route(listener: &TcpListener) -> String {
    format!("local:{}", listener.local_addr().unwrap().port())
}

pub(super) fn accept(listener: &TcpListener) -> (String, TcpStream) {
    listener.set_nonblocking(true).unwrap();
    let deadline = Instant::now() + Duration::from_secs(8);
    let socket = loop {
        match listener.accept() {
            Ok((s, _)) => break s,
            Err(e) if e.kind() == std::io::ErrorKind::WouldBlock && Instant::now() < deadline => {
                thread::sleep(Duration::from_millis(3))
            }
            Err(e) => panic!("expected catalog connection: {e}"),
        }
    };
    socket.set_nonblocking(false).unwrap();
    socket
        .set_read_timeout(Some(Duration::from_secs(5)))
        .unwrap();
    let mut headers = BufReader::new(&socket).lines().map(Result::unwrap);
    let line = headers.next().unwrap();
    assert!(headers.any(|s| s.is_empty()));
    (line, socket)
}

pub(super) fn reply(mut socket: TcpStream, status: &str, body: &str) {
    write!(socket,"HTTP/1.1 {status}\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",body.len()).unwrap();
}

fn once(root: &Path, listener: &TcpListener, accounts: &[&str], body: &str) -> (String, Value) {
    let endpoint = route(listener);
    thread::scope(|s| {
        let server = s.spawn(|| {
            let (line, socket) = accept(listener);
            reply(socket, "200 OK", body);
            line
        });
        let mut args = vec!["crawl", "rescan", "history", &endpoint, "1"];
        args.extend_from_slice(accounts);
        let batch = json(root, &args);
        (server.join().unwrap(), batch)
    })
}

fn monitor(root: &Path) -> Value {
    json(root, &["crawl", "monitor", "history"])
}

#[test]
fn dashboard_full_rescan_commits_history_without_replacing_the_current_page() {
    let dir = library();
    let root = dir.path();
    let listener = loopback::listen().unwrap();
    let endpoint = route(&listener);
    thread::scope(|s| {
        let server = s.spawn(|| {
            let (line, socket) = accept(&listener);
            reply(socket, "200 OK", "[]");
            line
        });
        frame(
            root,
            &[
                "next",
                "crawl",
                "label=抓取任务", "label=输入批次名",
                "paste=history",
                "label=多个编号用空格分开",
                "paste=1",
                "label=public:代理端口 或 local:测试端口",
                &format!("paste={endpoint}"),
                "label=完整重扫",
                "back",
            ],
            &["page=2/4 count=40 first=41 ", "panel=None"],
        );
        assert!(server.join().unwrap().contains("tags=picked"));
    });
    let done = monitor(root);
    assert_eq!(done["tasks"][0]["status"], "done");
    assert_eq!(done["tasks"][0]["requests"], 1);
    assert_eq!(
        json(root, &["crawl", "rescan", "history", &endpoint, "1", "1"]),
        done
    );
    assert!(
        !command(root, &["crawl", "run", "history", &endpoint, "1", "1"])
            .status
            .success()
    );
}

#[test]
fn unmanaged_account_rolls_back_the_whole_rescan_before_any_request() {
    let dir = library();
    let listener = loopback::listen().unwrap();
    let out = command(
        dir.path(),
        &[
            "crawl",
            "rescan",
            "history",
            &route(&listener),
            "1",
            "1",
            "4",
        ],
    );
    assert!(!out.status.success());
    assert!(String::from_utf8_lossy(&out.stderr).contains("unmanaged artist"));
    assert_eq!(monitor(dir.path())["tasks"], serde_json::json!([]));
    listener.set_nonblocking(true).unwrap();
    assert_eq!(
        listener.accept().unwrap_err().kind(),
        std::io::ErrorKind::WouldBlock
    );
}

#[test]
fn selected_artist_goes_first_and_duplicate_accounts_share_one_checkpoint() {
    let dir = library();
    let listener = loopback::listen().unwrap();
    let (request, batch) = once(dir.path(), &listener, &["2", "1", "1"], "[]");
    assert!(request.contains("tags=picked"), "{request}");
    let tasks = batch["tasks"].as_array().unwrap();
    assert_eq!(tasks.len(), 2);
    assert_eq!(tasks[0]["artist"], 2);
    assert_eq!(tasks[0]["requests"], 0);
    assert_eq!(tasks[1]["artist"], 1);
    assert_eq!(tasks[1]["status"], "done");
    let (next, done) = once(dir.path(), &listener, &["1", "2"], "[]");
    assert!(next.contains("tags=second"));
    assert!(
        done["tasks"]
            .as_array()
            .unwrap()
            .iter()
            .all(|t| t["requests"] == 1 && t["round"] == "settling")
    );
}

#[test]
fn resumed_history_uses_next_page_without_republishing_or_redownloading_old_work() {
    let dir = library();
    let root = dir.path();
    let listener = loopback::listen().unwrap();
    let (first, batch) = once(
        root,
        &listener,
        &["1"],
        r#"[{"id":1,"tags":"old"},{"id":202,"tags":"new"}]"#,
    );
    assert!(first.contains("page=1&"));
    assert_eq!(batch["tasks"][0]["status"], "queued");
    assert_eq!(monitor(root), batch);
    let (next, done) = once(root, &listener, &["1"], "[]");
    assert!(next.contains("page=2&"));
    assert_eq!(done["tasks"][0]["task"], batch["tasks"][0]["task"]);
    assert_eq!(done["tasks"][0]["requests"], 2);
    assert_eq!(done["tasks"][0]["status"], "done");
    assert_eq!(
        json(
            root,
            &["crawl", "rescan", "history", &route(&listener), "1", "1"]
        ),
        done
    );
    frame(root, &[], &["page=1/4 count=40 first=1 "]);
    assert_eq!(
        json(root, &["download", "panel"])["running"],
        serde_json::json!([])
    );
}

#[test]
fn changing_scope_kind_or_owner_cannot_hijack_a_pending_rescan() {
    let dir = library();
    let root = dir.path();
    let listener = loopback::listen().unwrap();
    let (_, before) = once(root, &listener, &["1"], r#"[{"id":12,"tags":"ok"}]"#);
    for (verb, account) in [("run", "1"), ("rescan", "2")] {
        assert!(
            !command(
                root,
                &["crawl", verb, "history", &route(&listener), "1", account]
            )
            .status
            .success()
        );
        assert_eq!(monitor(root), before);
    }
    Connection::open(root.join("sample.db"))
        .unwrap()
        .execute(
            "UPDATE account SET artist_id=2,account_uid='replacement' WHERE id=1",
            [],
        )
        .unwrap();
    let out = command(
        root,
        &["crawl", "rescan", "history", &route(&listener), "1", "1"],
    );
    assert!(!out.status.success());
    assert!(String::from_utf8_lossy(&out.stderr).contains("checkpoint binding changed"));
    assert_eq!(monitor(root), before);
}

#[test]
fn independent_sites_overlap_and_one_throttled_artist_does_not_block_the_other() {
    let dir = library();
    let root = dir.path();
    let listener = loopback::listen().unwrap();
    let endpoint = route(&listener);
    let batch = thread::scope(|s| {
        let drain = s.spawn(|| {
            json(
                root,
                &["crawl", "rescan", "history", &endpoint, "2", "1", "3"],
            )
        });
        // Both GETs and the public monitor must progress before either response is released.
        let a = accept(&listener);
        let b = accept(&listener);
        let live = monitor(root);
        assert_eq!(live["tasks"].as_array().unwrap().len(), 2);
        for t in live["tasks"].as_array().unwrap() {
            assert_eq!(t["status"], "running");
            assert_eq!(t["requests"], 0);
        }
        for (line, socket) in [a, b] {
            if line.contains("tags=picked") {
                reply(socket, "429 Too Many Requests\r\nRetry-After: 90", "");
            } else {
                assert!(line.contains("/posts.json") && line.contains("tags=third"));
                reply(socket, "200 OK", "[]");
            }
        }
        drain.join().unwrap()
    });
    assert_eq!(batch["tasks"][0]["status"], "failed_retryable");
    assert_eq!(batch["tasks"][0]["last"]["result"], "http_429");
    assert_eq!(batch["tasks"][1]["status"], "done");
    assert_eq!(
        json(
            root,
            &["crawl", "rescan", "history", &endpoint, "2", "1", "3"]
        ),
        batch
    );
}

#[test]
fn mismatched_pixiv_owner_retries_the_same_deduplicated_pid_instead_of_skipping_it() {
    let dir = library();
    let root = dir.path();
    let listener = loopback::listen().unwrap();
    let (url, _) = once(
        root,
        &listener,
        &["5"],
        r#"{"error":false,"body":{"illusts":{"700":{}},"manga":{"700":{}}}}"#,
    );
    assert!(url.contains("/ajax/user/77/profile/all"));
    let detail = r#"{"error":false,"body":{"works":{"700":{"id":"700","userId":"78","tags":[],"pageCount":3}}}}"#;
    let (url, failed) = once(root, &listener, &["5"], detail);
    assert_eq!(url.matches("=700").count(), 1);
    assert_eq!(failed["tasks"][0]["last"]["result"], "invalid_catalog");
    assert_eq!(failed["tasks"][0]["status"], "failed_retryable");
    let (retry, done) = once(root, &listener, &["5"], &detail.replace("78", "77"));
    assert_eq!(retry, url);
    assert_eq!(done["tasks"][0]["last"]["count"], 1);
    assert_eq!(done["tasks"][0]["failures"], 0);
    assert_eq!(done["tasks"][0]["status"], "done");
}

// F276:21,33. Observe an actual Pixiv 429, the persisted deadline and retry suppression.
#[test]
fn pixiv_profile_uses_the_response_deadline_without_replaying_a_limited_lookup() {
    for (status, wait) in [
        ("429 Too Many Requests", 60000),
        ("429 Too Many Requests\r\nRetry-After: 9", 9000),
    ] {
        let dir = library();
        let listener = loopback::listen().unwrap();
        let endpoint = route(&listener);
        let drain = || json(dir.path(), &["crawl","rescan","history",&endpoint,"3","5"]);
        let batch = thread::scope(|s| {
            let task = s.spawn(&drain);
            let (request, socket) = accept(&listener);
            assert!(request.contains("/ajax/user/77/profile/all"));
            reply(socket, status, "{}");
            task.join().unwrap()
        });
        let row = &batch["tasks"][0];
        assert_eq!(row["requests"], 1);
        assert_eq!(row["last"]["result"], "http_429");
        let last = &row["last"];
        assert_eq!(last["clock"]["cool"].as_i64().unwrap() - last["end"].as_i64().unwrap(), wait);
        assert_eq!(drain(), batch);
        assert_eq!(listener.accept().unwrap_err().kind(), std::io::ErrorKind::WouldBlock);
    }
}

// F462:90 / F099:148. Use a request budget as a deterministic yield point.
#[test]
fn a_forty_artist_rescan_rechecks_selection_before_claiming_the_next_slot() {
    let (dir, accounts) = forty_artists();
    let root = dir.path();
    let ids = accounts.iter().map(String::as_str).collect::<Vec<_>>();
    let listener = loopback::listen().unwrap();
    let mut previous = None;
    for (index, (owner, tag)) in [(1,"picked"),(40,"guest40"),(2,"second")].into_iter().enumerate() {
        inject(root, &format!("BEGIN; DELETE FROM artist_selection;
            INSERT INTO artist_selection VALUES({owner}); COMMIT"));
        let (line, batch) = once(root, &listener, &ids, "[]");
        assert_eq!(line.split_whitespace().nth(1).unwrap(),
            format!("/post.json?page=1&limit=100&tags={tag}"));
        let tasks = batch["tasks"].as_array().unwrap();
        let ids_by_artist = receipts::roster(tasks, &[1,40,2][..=index]);
        assert_eq!(previous.get_or_insert(ids_by_artist.clone()), &ids_by_artist);
    }
}

fn forty_artists() -> (TempDir, Vec<String>) {
    let dir = library();
    let root = dir.path();
    inject(root, "WITH RECURSIVE ids(n) AS (VALUES(4) UNION ALL SELECT n+1 FROM ids WHERE n<40)
        INSERT INTO artist(id,status) SELECT n,'confirmed' FROM ids;
        INSERT INTO artist_fetch_scope SELECT id FROM artist WHERE id BETWEEN 3 AND 40;
        INSERT INTO account(id,artist_id,platform,account_uid)
        SELECT 100+id,id,'Y','guest'||id FROM artist WHERE id BETWEEN 3 AND 40");
    let mut accounts = vec!["1".to_string(), "2".to_string()];
    accounts.extend((103..=140).map(|id| id.to_string()));
    (dir, accounts)
}

// F099:148. Hold all four Y requests so the change cannot race a free slot.
#[test]
fn live_selection_claims_the_first_released_slot_in_the_same_rescan() {
    let (d, accounts) = forty_artists();
    let root = d.path();
    let listener = loopback::listen().unwrap();
    let endpoint = route(&listener);
    let mut args = vec!["crawl","rescan","history",&endpoint,"5"];
    args.extend(accounts.iter().map(String::as_str));
    let batch = thread::scope(|s| {
        let task = s.spawn(|| json(root, &args));
        let mut held = Vec::new();
        for tag in ["picked","second","guest3","guest4"] {
            let (line, socket) = accept(&listener);
            assert!(line.contains(&format!("tags={tag} ")), "{line}");
            held.push(socket);
        }
        inject(root, "BEGIN; DELETE FROM artist_selection;
            INSERT INTO artist_selection VALUES(40); COMMIT");
        let live = monitor(root);
        assert_eq!(live["tasks"].as_array().unwrap().iter()
            .filter(|t| t["status"] == "running").count(), 4);
        reply(held.pop().unwrap(), "200 OK", "[]");
        let (line, next) = accept(&listener);
        assert!(line.contains("tags=guest40 "), "{line}");
        held.push(next);
        for socket in held {
            reply(socket, "200 OK", "[]");
        }
        task.join().unwrap()
    });
    let tasks = batch["tasks"].as_array().unwrap();
    receipts::roster(tasks, &[1,2,3,4,40]);
    assert_eq!(monitor(root), batch);
}

// 239: actual HTTP status handling and the persisted route deadline.
#[test]
fn origin_errors_leave_the_next_catalog_owner_eligible_on_the_same_route() {
    for code in [401,403,404,500] {
        let d = library();
        inject(d.path(), "DELETE FROM artist_selection");
        let listener = loopback::listen().unwrap();
        let endpoint = route(&listener);
        let batch = thread::scope(|s| {
            let task = s.spawn(|| json(d.path(), &["crawl","rescan","history",&endpoint,"2","1","2"]));
            let (line, first) = accept(&listener);
            assert!(line.contains("tags=picked"));
            reply(first, &format!("{code} Error"), "{}");
            let (line, next) = accept(&listener);
            assert!(line.contains("tags=second"));
            reply(next, "200 OK", "[]");
            task.join().unwrap()
        });
        let rows = &batch["tasks"];
        assert_eq!(rows[0]["last"]["result"], format!("http_{code}"));
        assert_eq!(rows[0]["last"]["clock"]["cool"], 0);
        assert_eq!(rows[1]["status"], "done");
        proxy_routes::check_route_reuse(&d, &listener, rows);
    }
}

#[test]
fn a_rate_limited_route_defers_even_a_newly_selected_peer_across_reopen() {
    let d = library();
    let listener = loopback::listen().unwrap();
    let endpoint = route(&listener);
    let drain = || json(d.path(), &["crawl","rescan","history",&endpoint,"2","1","2"]);
    let batch = thread::scope(|s| {
        let task = s.spawn(&drain);
        let (line, first) = accept(&listener);
        assert!(line.contains("tags=picked"));
        reply(first, "429 Too Many Requests\r\nRetry-After: 90", "{}");
        task.join().unwrap()
    });
    let first = &batch["tasks"][0]["last"];
    assert_eq!(first["result"], "http_429");
    assert_eq!(first["clock"]["cool"].as_i64().unwrap()-first["end"].as_i64().unwrap(), 90000);
    assert_eq!(batch["tasks"][1]["requests"], 0);
    inject(d.path(), "UPDATE artist_selection SET artist_id=2 WHERE artist_id=1");
    assert_eq!(drain(), batch);
    assert_eq!(listener.accept().unwrap_err().kind(), std::io::ErrorKind::WouldBlock);
    receipts::resume_selected(d.path(), &listener, &batch);
}

// B41-01 / F462:90. Count wire requests as well as final task receipts.
#[test]
fn live_reselection_drains_all_forty_owners_once_in_one_rescan() {
    let (d, accounts) = forty_artists();
    let root = d.path();
    let listener = loopback::listen().unwrap();
    let endpoint = route(&listener);
    let mut args = vec!["crawl","rescan","history",&endpoint,"40"];
    args.extend(accounts.iter().map(String::as_str));
    let mut unseen = std::collections::BTreeSet::from(["picked".to_owned(),"second".to_owned()]);
    unseen.extend((3..=40).map(|n| format!("guest{n}")));
    let batch = thread::scope(|s| {
        let task = s.spawn(|| json(root, &args));
        let mut held = Vec::new();
        for slot in 1..=40 {
            let (line, socket) = accept(&listener);
            let tag = line.split_once("tags=").unwrap().1.split_whitespace().next().unwrap();
            assert!(unseen.remove(tag), "{line}");
            if slot == 5 {
                assert_eq!(tag, "guest40");
            }
            held.push(socket);
            if slot == 4 {
                inject(root, "BEGIN; DELETE FROM artist_selection;
                    INSERT INTO artist_selection VALUES(40); COMMIT");
                reply(held.pop().unwrap(), "200 OK", "[]");
            } else if slot >= 5 {
                for socket in held.drain(..) {
                    reply(socket, "200 OK", "[]");
                }
            }
        }
        task.join().unwrap()
    });
    assert!(unseen.is_empty());
    let mut owners = Vec::new();
    for t in batch["tasks"].as_array().unwrap() {
        assert_eq!(t["status"], "done", "{t}");
        assert_eq!(t["requests"], 1);
        owners.push(t["artist"].as_i64().unwrap());
    }
    owners.sort_unstable();
    assert_eq!(owners, (1..=40).collect::<Vec<_>>());
    assert_eq!(monitor(root), batch);
}
