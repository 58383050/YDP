//! Real participation and non-results surfaces only. No simulated toast queue.
use crate::loopback;
use crate::desktop_fixture::{command, run, sample};
use rusqlite::Connection;
use serde_json::{Value, json};
use std::{
    io::{BufRead, BufReader, Write},
    net::TcpListener,
    path::Path,
    thread,
    time::{Duration, Instant},
};

fn library() -> tempfile::TempDir {
    let dir = sample();
    Connection::open(dir.path().join("sample.db")).unwrap().execute_batch(
        "INSERT INTO artist(id,status) VALUES(2,'confirmed'),(3,'confirmed');
         INSERT INTO artist_name(artist_id,name,kind) VALUES
            (2,'画师D','current'),(3,'画师E','current');
         INSERT INTO artist_fetch_scope(artist_id) VALUES(1),(2);
         INSERT INTO account(id,artist_id,platform,account_uid,first_full_done) VALUES
            (1,1,'Y','picked',1),(2,2,'Y','second',1),(3,2,'D','third',1),
            (4,2,'P','78',1),(5,3,'Y','outside',1);"
    ).unwrap();
    dir
}

fn read(root: &Path, args: &[&str]) -> Value {
    serde_json::from_str(&run(root, args)).unwrap()
}

fn monitor(root: &Path) -> Value {
    read(root, &["crawl", "monitor", "joins"])
}

fn members(root: &Path) -> Vec<(i64, String, i64)> {
    let db = Connection::open(root.join("sample.db")).unwrap();
    let mut q = db.prepare(
        "SELECT artist_id,source,first_at FROM crawl_participation
         WHERE batch_id='native/joins' ORDER BY artist_id,source"
    ).unwrap();
    q.query_map([], |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)))
        .unwrap().collect::<rusqlite::Result<_>>().unwrap()
}

fn works(root: &Path) -> Vec<(i64, String, String)> {
    let db = Connection::open(root.join("sample.db")).unwrap();
    let mut q = db.prepare(
        "SELECT w.artist_id,w.source,s.source_pid FROM crawl_work w
         JOIN crawl_round r ON r.id=w.round_id
         JOIN work_source s ON s.work_id=w.work_id AND s.source=w.source
         WHERE r.batch_id='native/joins' ORDER BY w.artist_id,w.source,s.source_pid"
    ).unwrap();
    q.query_map([], |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)))
        .unwrap().collect::<rusqlite::Result<_>>().unwrap()
}

fn route(listener: &TcpListener) -> String {
    format!("local:{}", listener.local_addr().unwrap().port())
}

// A single exchange per step lets us inspect the committed batch between
// arrivals, even when the next request has the same artist and source.
fn exchange<T>(listener: &TcpListener, target: &str, body: &str, drive: impl FnOnce() -> T) -> T {
    listener.set_nonblocking(true).unwrap();
    thread::scope(|scope| {
        let server = scope.spawn(|| {
            let until = Instant::now() + Duration::from_secs(10);
            let mut socket = loop {
                match listener.accept() {
                    Ok((stream, _)) => break stream,
                    Err(e) if e.kind() == std::io::ErrorKind::WouldBlock && Instant::now() < until =>
                        thread::sleep(Duration::from_millis(2)),
                    Err(e) => panic!("expected GET {target}: {e}"),
                }
            };
            socket.set_nonblocking(false).unwrap();
            socket.set_read_timeout(Some(Duration::from_secs(4))).unwrap();
            let mut lines = BufReader::new(&socket).lines().map(Result::unwrap);
            let request = lines.next().unwrap();
            assert!(request.starts_with("GET ") && request.contains(target), "{request}");
            assert!(lines.any(|line| line.is_empty()));
            write!(socket, "HTTP/1.1 200 OK\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",
                body.len()).unwrap();
        });
        let result = drive();
        server.join().unwrap();
        result
    })
}

fn step(root: &Path, listener: &TcpListener, ids: &[&str], target: &str, body: &str) -> Value {
    let endpoint = route(listener);
    let mut args = vec!["crawl", "rescan", "joins", &endpoint, "1"];
    args.extend_from_slice(ids);
    let result = exchange(listener, target, body, || read(root, &args));
    assert_eq!(result["batch"], "native/joins");
    assert_eq!(monitor(root), result);
    result
}

fn inspect(root: &Path, status: &str) {
    let before = (monitor(root), members(root), works(root));
    let screen = run(root, &[
        "headless", "next", "crawl", "label=抓取任务", "visible=目录任务", status,
        "absent=画师D已加入", "absent=画师E已加入", "back",
        "idle", "absent=画师D已加入", "crawl", status,
        "absent=画师D已加入", "back", "open", "visible=Y 41", "url=",
    ]);
    let frame = screen.lines().rev().find(|s| s.starts_with("peak=")).unwrap();
    assert!(frame.contains("page=2/4 count=40 first=41 ") && frame.contains("detail=41 "), "{frame}");
    assert_eq!((monitor(root), members(root), works(root)), before);
}

fn first(task: &Value) -> i64 {
    task["last"]["start"].as_i64().unwrap()
}

pub(super) fn same_owner() {
    let dir = library();
    let root = dir.path();
    let socket = loopback::listen().unwrap();
    let ids = ["2", "2", "3"];
    let y = step(root, &socket, &ids, "tags=second", "[]");
    let rows = y["tasks"].as_array().unwrap();
    assert_eq!(rows.len(), 2);
    assert_eq!(rows[1]["requests"], 0);
    let at = first(&rows[0]);
    assert_eq!(members(root), [(2, "Y".into(), at)]);
    let d = step(root, &socket, &ids, "tags=third", "[]");
    let other = &d["tasks"][1];
    assert_ne!(rows[0]["task"], other["task"]);
    assert_eq!(other["artist"], 2);
    assert_eq!(members(root), [(2, "D".into(), first(other)), (2, "Y".into(), at)]);
    assert!(works(root).is_empty());
    assert_eq!(read(root, &["crawl", "rescan", "joins", &route(&socket), "1", "3", "2"]), d);
    inspect(root, "visible=D   done   1 项   失败 0 次");
}

pub(super) fn separate_owners() {
    let dir = library();
    let root = dir.path();
    let socket = loopback::listen().unwrap();
    let ids = ["2", "1"];
    let a = step(root, &socket, &ids, "tags=picked", "[]");
    assert_eq!(a["tasks"][0]["status"], "queued");
    let at = first(&a["tasks"][1]);
    assert_eq!(members(root), [(1, "Y".into(), at)]);
    let b = step(root, &socket, &ids, "tags=second", r#"[{"id":8102,"tags":"blue"}]"#);
    assert_eq!(a["tasks"][1], b["tasks"][1]);
    assert_eq!(members(root), [(1, "Y".into(), at), (2, "Y".into(), first(&b["tasks"][0]))]);
    assert_eq!(works(root), [(2, "Y".into(), "8102".into())]);
    inspect(root, "visible=Y   queued   1 项   失败 0 次");
}

pub(super) fn pixiv_only() {
    let dir = library();
    let root = dir.path();
    let socket = loopback::listen().unwrap();
    let denied = command(root, &["crawl", "rescan", "joins", &route(&socket), "1", "4", "5"]);
    assert!(!denied.status.success());
    assert!(String::from_utf8_lossy(&denied.stderr).contains("unmanaged artist"));
    assert_eq!(monitor(root)["tasks"], json!([]));
    assert!(members(root).is_empty());
    let list = step(root, &socket, &["4"], "/ajax/user/78/profile/all",
        r#"{"error":false,"body":{"illusts":{"901":{}},"manga":{"901":{}}}}"#);
    let at = first(&list["tasks"][0]);
    assert!(works(root).is_empty());
    assert_eq!(members(root), [(2, "P".into(), at)]);
    let done = step(root, &socket, &["4"], "/ajax/user/78/profile/illusts",
        r#"{"error":false,"body":{"works":{"901":{"id":"901","userId":"78","tags":[]}}}}"#);
    assert_eq!(done["tasks"][0]["last"]["count"], 1);
    assert_eq!(members(root), [(2, "P".into(), at)]);
    assert_eq!(works(root), [(2, "P".into(), "901".into())]);
    inspect(root, "visible=P   done   1 项   失败 0 次");
}

pub(super) fn repeated_page() {
    let dir = library();
    let root = dir.path();
    let socket = loopback::listen().unwrap();
    let page = step(root, &socket, &["2"], "page=1&", r#"[{"id":8101,"tags":"red"}]"#);
    let at = first(&page["tasks"][0]);
    let next = step(root, &socket, &["2"], "page=2&",
        r#"[{"id":8102,"tags":"blue"},{"id":8101,"tags":"red"}]"#);
    assert_eq!(next["tasks"][0]["last"]["count"], 2);
    assert_eq!(works(root), [(2, "Y".into(), "8101".into()), (2, "Y".into(), "8102".into())]);
    let done = step(root, &socket, &["2"], "page=3&", "[]");
    assert_eq!(done["tasks"][0]["requests"], 3);
    assert_eq!(members(root), [(2, "Y".into(), at)]);
    assert_eq!(works(root).len(), 2);
    inspect(root, "visible=Y   done   1 项   失败 0 次");
}

pub(super) fn task_view_join() {
    let dir = library();
    let root = dir.path();
    let socket = loopback::listen().unwrap();
    // A previously completed similarity round is silent on a fresh launch.
    Connection::open(root.join("sample.db")).unwrap()
        .execute("INSERT INTO artist_selection(artist_id) VALUES(3)", []).unwrap();
    let feed = || read(root, &["review", "feed"])["cards"].take();
    let before = feed();
    assert!(before.as_array().unwrap().iter().any(|c| c["code"] == "A01"));
    assert!(members(root).is_empty());
    let screen = exchange(&socket, "tags=second", "[]", || run(root, &[
        "headless", "next", "crawl", "label=抓取任务", "visible=目录任务", "label=输入批次名", "paste=joins",
        "label=多个编号用空格分开", "paste=2", "label=public:代理端口 或 local:测试端口",
        &format!("paste={}", route(&socket)), "label=完整重扫",
        "visible=Y   done   1 项   失败 0 次", "absent=画师D已加入",
        "back", "absent=画师D已加入", "click=1170,415", "visible=重要通知",
        "absent=画师D已加入", "back", "crawl", "visible=Y   done   1 项   失败 0 次",
        "absent=画师D已加入", "back",
    ]));
    let frame = screen.lines().rev().find(|s| s.starts_with("peak=")).unwrap();
    assert!(frame.contains("page=2/4 count=40 first=41 ") && frame.contains("panel=None"), "{frame}");
    let receipt = monitor(root);
    assert_eq!(receipt["tasks"][0]["requests"], 1);
    assert_eq!(members(root), [(2, "Y".into(), first(&receipt["tasks"][0]))]);
    assert_eq!(feed(), before);
}

pub(super) fn failed_then_empty() {
    let dir = library();
    let root = dir.path();
    let socket = loopback::listen().unwrap();
    let bad = step(root, &socket, &["2"], "tags=second", r#"[{"id":8101,"tags":false}]"#);
    let task = &bad["tasks"][0];
    assert_eq!(task["last"]["result"], "invalid_catalog");
    assert!(task["last"].get("count").is_none());
    assert!(works(root).is_empty());
    let failures = || read(root, &["review", "feed"])["cards"].as_array().unwrap()
        .iter().filter(|card| card["code"] == "B04").cloned().collect::<Vec<_>>();
    let cards = failures();
    assert_eq!(cards.len(), 1);
    assert_eq!(cards[0]["items"][0]["taskId"], task["task"]);
    inspect(root, "visible=Y   failed_retryable   1 项   失败 1 次");
    let retry = step(root, &socket, &["2"], "tags=second", "[]");
    let ok = &retry["tasks"][0];
    assert_eq!(ok["task"], task["task"]);
    assert_eq!(ok["last"]["count"], 0);
    assert_eq!(ok["status"], "done");
    assert_eq!(members(root), [(2, "Y".into(), first(task))]);
    assert!(works(root).is_empty());
    assert!(failures().is_empty());
}
