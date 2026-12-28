use super::*;
use super::{
    catalog::{accept, reply},
    catalog_restart::library,
};
use r275_lab::{crawl, storage::Writer};
use std::{net::TcpListener, thread, time::Duration};
use tokio::sync::watch;

fn args(listener: &TcpListener, name: &str, accounts: &[&str]) -> Vec<String> {
    let route = format!("local:{}", listener.local_addr().unwrap().port());
    ["run", name, &route, "2"]
        .into_iter()
        .chain(accounts.iter().copied())
        .map(str::to_owned)
        .collect()
}

fn silent(listener: &TcpListener) {
    listener.set_nonblocking(true).unwrap();
    assert_eq!(
        listener.accept().unwrap_err().kind(),
        std::io::ErrorKind::WouldBlock
    );
}

#[test]
fn foreground_hold_before_first_send_releases_both_sites_once() {
    let d = library();
    let writer = Writer::open(&d.path().join("sample.db")).unwrap();
    let l = crate::loopback::listen().unwrap();
    let (busy, rx) = watch::channel(true);
    let request = args(&l, "start", &["11", "12"]);
    let (ready, started) = std::sync::mpsc::sync_channel(0);
    thread::scope(|scope| {
        let busy = busy;
        let task = scope.spawn(|| {
            ready.send(()).unwrap();
            crawl::run(&writer, &request, rx)
        });
        started.recv_timeout(Duration::from_secs(5)).unwrap();
        silent(&l);
        let deadline = std::time::Instant::now() + Duration::from_millis(80);
        while std::time::Instant::now() < deadline {
            assert!(!task.is_finished());
            silent(&l);
            thread::sleep(Duration::from_millis(2));
        }
        silent(&l);
        busy.send(false).unwrap();
        let (a, s) = accept(&l);
        reply(s, "200 OK", "[]");
        let (b, s) = accept(&l);
        reply(s, "200 OK", "[]");
        task.join().unwrap().unwrap();
        assert!([&a,&b].iter().any(|r| r.starts_with("GET /post.json?")));
        assert!([&a,&b].iter().any(|r| r.starts_with("GET /posts.json?")));
        silent(&l);
    });
    writer.shutdown().unwrap();
}

#[test]
fn hold_during_first_response_persists_receipt_but_withholds_next_page() {
    let d = library();
    let writer = Writer::open(&d.path().join("sample.db")).unwrap();
    let l = crate::loopback::listen().unwrap();
    let (busy, rx) = watch::channel(false);
    let request = args(&l, "pause", &["11"]);
    thread::scope(|scope| {
        let busy = busy;
        let task = scope.spawn(|| crawl::run(&writer, &request, rx));
        let (first, s) = accept(&l);
        busy.send(true).unwrap();
        reply(s, "200 OK", r#"[{"id":601,"tags":"alice"}]"#);
        thread::sleep(Duration::from_millis(950));
        let v = json(d.path(), &["crawl", "monitor", "pause"]);
        let before = l.accept().unwrap_err().kind();
        busy.send(false).unwrap();
        let (second, s) = accept(&l);
        reply(s, "200 OK", "[]");
        task.join().unwrap().unwrap();
        assert_eq!(before, std::io::ErrorKind::WouldBlock);
        assert_eq!(v["tasks"][0]["requests"], 1);
        assert_eq!(v["tasks"][0]["status"], "queued");
        assert!(first.contains("page=1&") && second.contains("page=2&"));
    });
    writer.shutdown().unwrap();
}

#[test]
fn a_second_drain_cannot_take_a_live_request_for_crash_history() {
    let d = library();
    let writer = Writer::open(&d.path().join("sample.db")).unwrap();
    let l = crate::loopback::listen().unwrap();
    let (busy, rx) = watch::channel(false);
    let request = args(&l, "live", &["11"]);
    thread::scope(|scope| {
        let task = scope.spawn(|| crawl::run(&writer, &request, rx));
        let (_, s) = accept(&l);
        let other = crate::loopback::listen().unwrap();
        let second = args(&other, "competitor", &["11"]);
        drop(other);
        let conflict = crawl::run(&writer, &second, busy.subscribe());
        reply(s, "200 OK", "[]");
        task.join().unwrap().unwrap();
        assert!(conflict.is_err());
        silent(&l);
    });
    writer.shutdown().unwrap();
    let live = json(d.path(), &["crawl", "monitor", "live"]);
    assert_eq!(live["tasks"][0]["status"], "done");
    assert_eq!(
        json(d.path(), &["crawl", "monitor", "competitor"])["tasks"],
        serde_json::json!([])
    );
}

#[test]
fn closed_scheduler_before_first_permit_does_not_create_a_phantom_round() {
    let d = library();
    let writer = Writer::open(&d.path().join("sample.db")).unwrap();
    let l = crate::loopback::listen().unwrap();
    let (busy, rx) = watch::channel(true);
    drop(busy);
    assert!(crawl::run(&writer, &args(&l, "closed", &["11"]), rx).is_err());
    silent(&l);
    writer.shutdown().unwrap();
    assert_eq!(
        json(d.path(), &["crawl", "monitor", "closed"])["tasks"],
        serde_json::json!([])
    );
}

#[test]
fn closing_a_held_scheduler_aborts_before_admission_or_network() {
    let d = library();
    let writer = Writer::open(&d.path().join("sample.db")).unwrap();
    let l = crate::loopback::listen().unwrap();
    let (busy, rx) = watch::channel(true);
    let request = args(&l, "held", &["11", "12"]);
    drop(busy);
    let error = crawl::run(&writer, &request, rx).unwrap_err();
    assert_eq!(error.to_string(), "scheduler closed");
    silent(&l);
    writer.shutdown().unwrap();
    assert_eq!(json(d.path(), &["crawl","monitor","held"])["tasks"], serde_json::json!([]));
}

#[test]
fn cached_second_page_navigation_completes_both_background_sites() {
    let d = library();
    let root = d.path();
    let calls = transport::observe(|_, _| (200, b"[]".to_vec()), |port| {
        frame(root, &[
            "next", "open", "visible=Y 41", "label=›", "visible=Y 42", "back",
            "--crawl", "run", "background", &format!("local:{port}"), "4", "11", "12",
        ], &["page=2/4 count=40 first=41 "]);
    });
    assert_eq!(calls.len(), 2);
    let batch = json(root, &["crawl","monitor","background"]);
    let tasks = batch["tasks"].as_array().unwrap();
    assert_eq!(tasks.len(), 2);
    for site in ["Y", "D"] {
        assert!(tasks.iter().any(|t| t["site"] == site && t["artist"] == 1
            && t["status"] == "done" && t["requests"] == 1), "{batch}");
    }
}
