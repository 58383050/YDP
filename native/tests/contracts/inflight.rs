use super::*;
use crate::loopback;
use std::{
    io::{BufRead, BufReader, Write},
    net::{TcpListener, TcpStream},
    thread,
    time::{Duration, Instant},
};

fn receive(listener: &TcpListener) -> (TcpStream, String) {
    let until = Instant::now() + Duration::from_secs(12);
    let stream = loop {
        match listener.accept() {
            Ok((s, _)) => break s,
            Err(e) if e.kind() == std::io::ErrorKind::WouldBlock && Instant::now() < until => {
                thread::sleep(Duration::from_millis(5));
            }
            Err(e) => panic!("missing concurrent GET: {e}"),
        }
    };
    stream.set_nonblocking(false).unwrap();
    stream
        .set_read_timeout(Some(Duration::from_secs(5)))
        .unwrap();
    let mut lines = BufReader::new(&stream).lines();
    let request = lines.next().unwrap().unwrap();
    assert!(request.starts_with("GET /post.json?page=1&limit=100&tags="));
    for line in lines {
        let line = line.unwrap().to_ascii_lowercase();
        if line.is_empty() {
            break;
        }
        assert!(!line.starts_with("authorization:") && !line.starts_with("cookie:"));
    }
    (stream, request)
}

fn reply(mut socket: TcpStream, status: u16, body: &str) {
    write!(
        socket,
        "HTTP/1.1 {status} Fixture\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",
        body.len()
    )
    .unwrap();
}

fn monitor(root: &Path) -> Value {
    json(root, &["crawl", "monitor", "overlap"])
}

// The first connection remains open until the second result is durable.
// For deadline cases the caller holds the socket through client shutdown.
fn overlap(slow: impl FnOnce(TcpStream), fast: u16, expected: &str) -> (TempDir, Value) {
    let d = seeded(
        "INSERT INTO artist(id,status) VALUES(2,'confirmed');
        INSERT INTO artist_fetch_scope VALUES(1),(2);
        INSERT INTO account(id,artist_id,platform,account_uid)
        VALUES(1,1,'Y','iris'),(2,2,'Y','fern');",
    );
    let root = d.path();
    let listener = loopback::listen().unwrap();
    listener.set_nonblocking(true).unwrap();
    let route = format!("local:{}", listener.local_addr().unwrap().port());
    let result = thread::scope(|scope| {
        let worker =
            scope.spawn(|| json(root, &["crawl", "run", "overlap", &route, "2", "1", "2"]));
        let (first, a) = receive(&listener);
        let (second, b) = receive(&listener);
        assert!(
            a.contains("tags=iris ") && b.contains("tags=fern "),
            "{a} {b}"
        );
        reply(second, fast, "[]");
        let until = Instant::now() + Duration::from_secs(10);
        let saved = loop {
            let state = monitor(root);
            let jobs = &state["tasks"];
            assert_eq!(jobs[0]["requests"], 0);
            if jobs[1]["requests"] == 1 {
                break jobs[1].clone();
            }
            assert!(Instant::now() < until, "{state}");
            thread::sleep(Duration::from_millis(25));
        };
        assert_eq!(
            saved["last"]["result"],
            if fast == 200 { "ok" } else { "http_503" }
        );
        slow(first);
        let result = worker.join().unwrap();
        assert_eq!(monitor(root), result);
        let jobs = &result["tasks"];
        assert_eq!(jobs.as_array().unwrap().len(), 2);
        assert_eq!(jobs[0]["artist"], 1);
        assert_eq!(jobs[1]["artist"], 2);
        assert_eq!(jobs[1]["last"], saved["last"]);
        assert_eq!(jobs[1]["status"], saved["status"]);
        assert_eq!(jobs[0]["last"]["result"], expected);
        assert_eq!(jobs[0]["requests"], 1);
        assert_eq!(jobs[1]["requests"], 1);
        jobs.clone()
    });
    (d, result)
}

#[test]
fn late_nonempty_page_keeps_its_cursor_after_peer_finishes() {
    let (d, jobs) = overlap(|s| reply(s, 200, r#"[{"id":700,"tags":"sky"}]"#), 200, "ok");
    assert_eq!(jobs[0]["status"], "queued");
    assert_eq!(jobs[0]["last"]["count"], 1);
    assert_eq!(jobs[1]["status"], "done");
    assert_eq!(jobs[1]["last"]["count"], 0);
    let paths = transport::observe(
        |_, _| (200, b"[]".to_vec()),
        |port| {
            let route = format!("local:{port}");
            let resumed = json(d.path(), &["crawl", "run", "overlap", &route, "2", "1", "2"]);
            assert_eq!(resumed["tasks"][0]["status"], "done");
            assert_eq!(resumed["tasks"][0]["requests"], 2);
            assert_eq!(resumed["tasks"][1]["requests"], 1);
            assert_eq!(resumed["tasks"][1]["status"], "done");
        },
    );
    assert_eq!(paths, ["/post.json?page=2&limit=100&tags=iris"]);
}

#[test]
fn late_rate_limit_does_not_reopen_a_finished_peer() {
    let (_, jobs) = overlap(|s| reply(s, 429, ""), 200, "http_429");
    assert_eq!(jobs[0]["failures"], 1);
    assert_eq!(jobs[1]["status"], "done");
    assert_eq!(jobs[1]["failures"], 0);
}

#[test]
fn late_success_cannot_clear_another_accounts_retry() {
    let (_, jobs) = overlap(|s| reply(s, 200, "[]"), 503, "ok");
    assert_eq!(jobs[0]["status"], "done");
    assert_eq!(jobs[1]["status"], "failed_retryable");
    assert_eq!(jobs[1]["failures"], 1);
}

#[test]
fn late_malformed_catalog_is_not_an_empty_success() {
    let (_, jobs) = overlap(|s| reply(s, 200, "[{}]"), 200, "invalid_catalog");
    assert_eq!(jobs[0]["status"], "failed_retryable");
    assert_eq!(jobs[1]["status"], "done");
}

#[test]
fn truncated_body_is_distinct_from_a_deadline() {
    let (_, jobs) = overlap(
        |mut s| {
            write!(s, "HTTP/1.1 200 OK\r\nContent-Length: 9\r\n\r\n[").unwrap();
        },
        200,
        "read_failed",
    );
    assert_eq!(jobs[0]["failures"], 1);
    assert_eq!(jobs[1]["status"], "done");
}

fn deadline(prefix: &[u8]) {
    let mut held = None;
    let (_, jobs) = overlap(
        |mut s| {
            s.write_all(prefix).unwrap();
            held = Some(s);
        },
        200,
        "timeout",
    );
    drop(held);
    assert_eq!(jobs[0]["status"], "failed_retryable");
    assert_eq!(jobs[0]["failures"], 1);
    assert_eq!(jobs[1]["status"], "done");
}

#[test]
fn missing_headers_expire_without_blocking_the_other_account() {
    deadline(b"");
}

#[test]
fn partial_body_expires_without_accepting_unfinished_json() {
    deadline(b"HTTP/1.1 200 OK\r\nContent-Length: 2\r\n\r\n[");
}

#[test]
fn retry_after_overlapping_requests_fetches_only_the_failed_artist() {
    let (d, before) = overlap(|s| reply(s, 200, "[]"), 503, "ok");
    let paths = transport::observe(
        |_, _| (200, b"[]".to_vec()),
        |port| {
            let after = json(
                d.path(),
                &[
                    "crawl",
                    "run",
                    "overlap",
                    &format!("local:{port}"),
                    "2",
                    "1",
                    "2",
                ],
            );
            let jobs = &after["tasks"];
            assert_eq!(jobs[0]["last"], before[0]["last"]);
            assert_eq!(jobs[0]["requests"], 1);
            assert_eq!(jobs[1]["requests"], 2);
            assert_eq!(jobs[1]["status"], "done");
            assert_eq!(jobs[1]["failures"], 0);
        },
    );
    assert_eq!(paths, ["/post.json?page=1&limit=100&tags=fern"]);
}
