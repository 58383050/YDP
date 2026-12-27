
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
    assert_ne!(alternate["last"]["lane"], last["lane"]);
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
