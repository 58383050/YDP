
//! 239 / F303. Exercise HTTPS proxy admission. The listener never forwards.
use super::*;

fn proxy(root: &Path, site: &str, enabled: bool) -> (TcpListener, String) {
    let listener = loopback::listen().unwrap();
    listener.set_nonblocking(true).unwrap();
    let port = listener.local_addr().unwrap().port();
    inject(root, &format!("INSERT INTO site_port(source,port,enabled)
        VALUES('{site}',{port},{})", u8::from(enabled)));
    (listener, format!("public:{port}"))
}

fn quiet(listener: &TcpListener) {
    assert_eq!(listener.accept().unwrap_err().kind(), std::io::ErrorKind::WouldBlock);
}

fn failed_connect(root: &Path, listener: &TcpListener, route: &str, batch: &str, id: &str) -> Value {
    thread::scope(|s| {
        let task = s.spawn(|| json(root, &["crawl","rescan",batch,route,"1",id]));
        let (line, socket) = accept(listener);
        assert!(line.starts_with("CONNECT weibo.com:443 "), "{line}");
        reply(socket, "502 Bad Gateway", "");
        let result = task.join().unwrap();
        let row = &result["tasks"][0];
        assert_eq!(row["last"]["result"], "connection");
        assert_eq!(row["status"], "failed_retryable");
        quiet(listener);
        row.clone()
    })
}

#[test]
fn repeated_proxy_tunnel_failures_cool_only_the_faulting_listener() {
    let d = library();
    let root = d.path();
    inject(root, "INSERT INTO account(id,artist_id,platform,account_uid)
        VALUES(6,1,'WEIBO','100001'),(7,2,'WEIBO','100002')");
    let (bad, primary) = proxy(root,"WEIBO",true);
    let (other, secondary) = proxy(root,"WEIBO",true);
    let first = failed_connect(root,&bad,&primary,"history","6");
    assert_eq!(first["last"]["clock"]["cool"], 0);
    quiet(&other);
    let second = failed_connect(root,&bad,&primary,"history","6");
    assert_eq!(second["requests"], 2);
    let last = &second["last"];
    assert_eq!(last["clock"]["cool"].as_i64().unwrap()-last["end"].as_i64().unwrap(),15000);
    let blocked = json(root, &["crawl","rescan","peer",&primary,"1","7"]);
    assert_eq!(blocked["tasks"][0]["requests"], 0);
    quiet(&bad);
    let alternate = failed_connect(root,&other,&secondary,"alternate","7");
    assert_eq!(alternate["requests"], 1);
    assert_eq!(alternate["last"]["clock"]["cool"], 0);
    let lane = format!("WEIBO/{}/api", bad.local_addr().unwrap().port());
    assert_eq!(first["last"]["lane"], lane);
    assert_eq!(last["lane"], lane);
    assert_eq!(alternate["last"]["lane"], format!("WEIBO/{}/api",other.local_addr().unwrap().port()));
    receipts::expire(root, &lane);
    let retry = failed_connect(root, &bad, &primary, "peer", "7");
    assert_eq!(retry["last"]["lane"], lane);
    assert_eq!(retry["requests"], 1);
    quiet(&other);
    quiet(&bad);
}

#[test]
fn a_live_listener_cannot_replace_a_disabled_unbound_or_reserved_route() {
    for (site, enabled, account) in [
        ("WEIBO",false,"6"),("G",true,"6"),("P",true,"5"),("Y",true,"1"),("D",true,"3"),
    ] {
        let d = library();
        let root = d.path();
        inject(root, "INSERT INTO account(id,artist_id,platform,account_uid)
            VALUES(6,1,'WEIBO','100001')");
        let (socket, route) = proxy(root,site,enabled);
        let output = command(root, &["crawl","rescan","history",&route,"1",account]);
        assert!(!output.status.success());
        assert!(String::from_utf8_lossy(&output.stderr).contains("public port not enabled"));
        assert_eq!(monitor(root)["tasks"], serde_json::json!([]));
        quiet(&socket);
    }
}

// B41-02 / F303:273. Two sites share one actual, non-forwarding proxy.
#[test]
fn weibo_quarantine_does_not_disable_deviantart_on_the_same_listener() {
    let d = library();
    let root = d.path();
    let (listener, route) = proxy(root, "WEIBO", true);
    inject(root, &format!("INSERT INTO site_port(source,port,enabled)
        VALUES('DEVIANTART',{},1);
        INSERT INTO account(id,artist_id,platform,account_uid)
        VALUES(6,1,'WEIBO','100001'),(7,2,'DEVIANTART','orchid')",
        listener.local_addr().unwrap().port()));
    failed_connect(root, &listener, &route, "history", "6");
    let blocked = failed_connect(root, &listener, &route, "history", "6");
    let port = listener.local_addr().unwrap().port();
    let end = blocked["last"]["end"].as_i64().unwrap();
    let until = blocked["last"]["clock"]["cool"].as_i64().unwrap();
    assert_eq!(until - end, 15_000);
    assert_eq!(blocked["requests"], 2);
    assert_eq!(blocked["last"]["lane"], format!("WEIBO/{port}/api"));
    thread::scope(|s| {
        let task = s.spawn(|| json(root, &["crawl","rescan","gallery",&route,"1","7"]));
        let (line, socket) = accept(&listener);
        assert!(line.starts_with("CONNECT www.deviantart.com:443 "), "{line}");
        reply(socket, "502 Bad Gateway", "");
        let batch = task.join().unwrap();
        let row = &batch["tasks"][0];
        assert_eq!(row["requests"], 1);
        assert_eq!(row["last"]["result"], "connection");
        assert_eq!(row["last"]["clock"]["cool"], 0);
        assert_eq!(row["last"]["lane"], format!("DEVIANTART/{port}/api"));
        assert!((end..until).contains(&row["last"]["start"].as_i64().unwrap()));
    });
    inject(root, "INSERT INTO account(id,artist_id,platform,account_uid)
        VALUES(8,2,'WEIBO','100002')");
    let other = json(root, &["crawl","rescan","peer",&route,"1","8"]);
    assert_eq!(other["tasks"][0]["requests"], 0);
    assert_eq!(other["tasks"][0]["site"], "WEIBO");
    quiet(&listener);
}

// B41-03 / F256:273. Revoke the selected route between two attempts.
#[test]
fn disabling_a_failed_proxy_prevents_retry_even_with_a_live_alternate() {
    let d = library();
    let root = d.path();
    inject(root, "INSERT INTO account(id,artist_id,platform,account_uid)
        VALUES(6,1,'WEIBO','100001')");
    let (first, route) = proxy(root, "WEIBO", true);
    let (other, _) = proxy(root, "WEIBO", true);
    failed_connect(root, &first, &route, "history", "6");
    let before = monitor(root);
    inject(root, &format!("UPDATE site_port SET enabled=0 WHERE port={}",
        first.local_addr().unwrap().port()));
    let retry = command(root, &["crawl","rescan","history",&route,"1","6"]);
    assert!(!retry.status.success());
    assert!(String::from_utf8_lossy(&retry.stderr).contains("public port not enabled"));
    assert_eq!(monitor(root), before);
    quiet(&first);
    quiet(&other);
}

// B41-12 / F260:189,223. Reject the whole mixed admission before dialling.
#[test]
fn one_revoked_listener_prevents_partial_dispatch_in_either_argument_order() {
    for reverse in [false,true] {
        let d = library();
        let root = d.path();
        inject(root, "INSERT INTO account(id,artist_id,platform,account_uid)
            VALUES(6,1,'WEIBO','100001'),(7,2,'WEIBO','100002')");
        let (good, route) = proxy(root, "WEIBO", true);
        let (bad, _) = proxy(root, "WEIBO", false);
        let disabled = format!("7@{}",bad.local_addr().unwrap().port());
        let mut accounts = ["6",disabled.as_str()];
        if reverse {
            accounts.reverse();
        }
        let mut args = vec!["crawl","rescan","history",&route,"2"];
        args.extend(accounts);
        let result = command(root, &args);
        assert!(!result.status.success());
        assert!(String::from_utf8_lossy(&result.stderr).contains("public port not enabled"));
        assert_eq!(monitor(root)["tasks"], serde_json::json!([]));
        quiet(&good);
        quiet(&bad);
    }
}

// B41-17 / F480:36,206. New batch after the throttled response has committed.
#[test]
fn a_persisted_rate_limit_spares_the_other_site_on_the_same_endpoint() {
    for (first, next, tag) in [("2","3","third"),("3","2","second")] {
        let d = library();
        let root = d.path();
        let listener = loopback::listen().unwrap();
        let endpoint = route(&listener);
        let limited = thread::scope(|s| {
            let task = s.spawn(|| json(root, &["crawl","rescan","history",&endpoint,"1",first]));
            let (line, socket) = accept(&listener);
            let path = if first == "2" { "/post.json?page=1&limit=100&tags=second" }
                else { "/posts.json?page=1&limit=100&tags=third" };
            assert_eq!(line.split_whitespace().nth(1), Some(path));
            reply(socket, "429 Too Many Requests\r\nRetry-After: 120", "{}");
            task.join().unwrap()
        });
        assert_eq!(limited["tasks"][0]["last"]["result"], "http_429");
        let (site, peer) = if first == "2" { ("Y","D") } else { ("D","Y") };
        let initial = &limited["tasks"][0];
        let db = Connection::open(root.join("sample.db")).unwrap();
        let account_for = |row: &Value| {
            db.query_row("SELECT json_extract(progress_json,'$.account')
                FROM crawl_task WHERE id=?", [row["task"].as_i64().unwrap()],
                |r| r.get::<_,i64>(0)).unwrap().to_string()
        };
        assert_eq!(account_for(initial), first);
        assert_eq!(limited["tasks"].as_array().unwrap().len(), 1);
        assert_eq!(initial["artist"], 2);
        assert_eq!(initial["site"], site);
        assert_eq!(initial["requests"], 1);
        let last = &initial["last"];
        assert_eq!(last["clock"]["cool"].as_i64().unwrap()-last["end"].as_i64().unwrap(),120_000);
        let next_batch = thread::scope(|s| {
            let task = s.spawn(|| json(root, &["crawl","rescan","after",&endpoint,"2",first,next]));
            let (line, socket) = accept(&listener);
            let path = if peer=="D" { "/posts.json" } else { "/post.json" };
            assert_eq!(line.split_whitespace().nth(1).unwrap(), format!("{path}?page=1&limit=100&tags={tag}"));
            reply(socket, "200 OK", "[]");
            task.join().unwrap()
        });
        let rows = next_batch["tasks"].as_array().unwrap();
        assert_eq!(rows.len(), 2);
        for (source, account, status, requests) in [(site, first, "queued", 0), (peer, next, "done", 1)] {
            let row = rows.iter().find(|r| r["site"] == source).unwrap();
            assert_eq!(row["artist"], 2);
            assert_eq!(row["requests"], requests);
            assert_eq!(row["status"], status);
            assert_eq!(account_for(row), account);
        }
        quiet(&listener);
    }
}

pub(super) fn check_route_reuse(d: &TempDir, listener: &TcpListener, rows: &Value) {
    let endpoint = route(listener);
    let end = rows[0]["last"]["end"].as_i64().unwrap();
    assert!(end > 0 && rows[1]["last"]["start"].as_i64().unwrap() >= end);
    for i in 0..2 {
        assert_eq!(rows[i]["last"]["lane"], "Y/1/api");
    }
    let later = thread::scope(|s| {
        let task = s.spawn(|| json(d.path(), &["crawl","rescan","later",&endpoint,"1","2"]));
        let (line, socket) = accept(listener);
        assert!(line.contains("tags=second "));
        reply(socket, "200 OK", "[]");
        task.join().unwrap()
    });
    let next = &later["tasks"][0];
    assert_eq!(next["status"], "done");
    assert_eq!(next["requests"], 1);
    assert_eq!(next["last"]["lane"], "Y/1/api");
    assert!(next["last"]["start"].as_i64().unwrap() >= rows[1]["last"]["end"].as_i64().unwrap());
    quiet(listener);
}
