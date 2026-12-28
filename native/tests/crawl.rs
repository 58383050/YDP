mod loopback;
use rusqlite::Connection;
use serde_json::{Value, json};
use std::{
    fs,
    io::{BufRead, BufReader, Read, Write},
    net::TcpStream,
    path::Path,
    process::{Command, Output},
    thread,
    time::Duration,
};
use tempfile::TempDir;

fn completed(batch: &Value, expected: &[(&str, i64, u64)]) {
    let tasks = batch["tasks"].as_array().unwrap();
    assert_eq!(tasks.len(), expected.len(), "{batch}");
    for &(site, artist, requests) in expected {
        let matches: Vec<_> = tasks.iter()
            .filter(|t| t["site"] == site && t["artist"] == artist).collect();
        assert_eq!(matches.len(), 1, "{batch}");
        assert_eq!(matches[0]["status"], "done");
        assert_eq!(matches[0]["requests"], requests);
    }
}

fn sample() -> TempDir {
    let dir = tempfile::tempdir().unwrap();
    let db = Connection::open(dir.path().join("sample.db")).unwrap();
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../src/server/db/migrations");
    let mut paths = fs::read_dir(root)
        .unwrap()
        .map(|p| p.unwrap().path())
        .filter(|p| p.extension().is_some_and(|e| e == "sql"))
        .collect::<Vec<_>>();
    paths.sort();
    for path in paths {
        db.execute_batch(&fs::read_to_string(path).unwrap())
            .unwrap()
    }
    db.execute_batch(
        "PRAGMA user_version=65;
        INSERT INTO artist(id,status) VALUES(1,'confirmed'),(2,'confirmed'),(3,'confirmed');
        INSERT INTO artist_selection VALUES(2);
        INSERT INTO artist_fetch_scope VALUES(1),(2);
        INSERT INTO account(id,artist_id,platform,account_uid) VALUES
        (1,1,'Y','alice'),(2,2,'Y','bob'),(3,1,'P','77'),(4,1,'D','alice'),(5,3,'Y','eve'),
        (6,1,'K','forbidden'),(7,1,'S','alice'),(8,1,'G','alice'),(9,1,'R34','alice');",
    )
    .unwrap();
    dir
}

fn invoke(path: &Path, args: &[&str]) -> Output {
    Command::new(env!("CARGO_BIN_EXE_r275-lab"))
        .current_dir(path)
        .arg("crawl")
        .args(args)
        .output()
        .unwrap()
}

fn run(path: &Path, args: &[&str]) -> Value {
    let out = invoke(path, args);
    assert!(
        out.status.success(),
        "{}",
        String::from_utf8_lossy(&out.stderr)
    );
    serde_json::from_slice(&out.stdout).unwrap()
}

fn serve(
    handler: fn(&str) -> (&'static str, &'static str),
) -> (String, thread::JoinHandle<Vec<String>>) {
    let listener = loopback::listen().unwrap();
    let route = format!("local:{}", listener.local_addr().unwrap().port());
    let worker = thread::spawn(move || {
        let mut requests = vec![];
        for socket in listener.incoming() {
            let mut socket = socket.unwrap();
            socket
                .set_read_timeout(Some(Duration::from_secs(5)))
                .unwrap();
            let mut reader = BufReader::new(&socket);
            let mut line = String::new();
            if reader.read_line(&mut line).unwrap() == 0 {
                break;
            }
            let mut size = 0;
            for header in reader.by_ref().lines() {
                let header = header.unwrap().to_lowercase();
                if let Some(v) = header.strip_prefix("content-length: ") {
                    size = v.parse().unwrap()
                }
                if header.is_empty() {
                    break;
                }
                assert!(!header.starts_with("cookie:") && !header.starts_with("authorization:"));
            }
            if size > 0 {
                let mut body = vec![0; size];
                reader.read_exact(&mut body).unwrap();
                let value: Value = serde_json::from_slice(&body).unwrap();
                if line.contains("users/show") {
                    assert_eq!(value["username"], "iris")
                } else {
                    assert_eq!(value["userId"], "ab")
                }
            }
            let (status, body) = handler(&line);
            requests.push(line);
            write!(socket,"HTTP/1.1 {status}\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",body.len()).unwrap();
        }
        requests
    });
    (route, worker)
}

fn stop(route: &str, worker: thread::JoinHandle<Vec<String>>) -> Vec<String> {
    drop(TcpStream::connect(("127.0.0.1", route[6..].parse::<u16>().unwrap())).unwrap());
    worker.join().unwrap()
}

#[test]
fn selected_artist_precedes_fifo_and_resume_is_page_atomic() {
    let dir = sample();
    let (route, worker) = serve(|line| {
        if line.contains("tags=bob") && line.contains("page=1") {
            ("200 OK", r#"[{"id":42,"tags":"bob sky"}]"#)
        } else {
            ("200 OK", "[]")
        }
    });
    let first = run(dir.path(), &["rescan", "first", &route, "1", "1", "2", "2"]);
    assert_eq!(first["tasks"].as_array().unwrap().len(), 2);
    assert_eq!(first["tasks"][1]["last"]["count"], 1);
    let args = ["rescan", "first", &route, "10", "1", "2"];
    let done = run(dir.path(), &args);
    completed(&done, &[("Y", 1, 1), ("Y", 2, 2)]);
    assert_eq!(run(dir.path(), &args), done);
    assert_eq!(run(dir.path(), &["monitor", "first"]), done);
    let requests = stop(&route, worker);
    assert_eq!(requests.len(), 3);
    assert!(requests[0].starts_with("GET /post.json?page=1&limit=100&tags=bob "));
    assert!(requests[1].contains("page=2&limit=100&tags=bob"));
    assert!(requests[2].contains("tags=alice"));
    let db = Connection::open(dir.path().join("sample.db")).unwrap();
    let rows: i64 = db
        .query_row(
            "SELECT count(*) FROM crawl_work c JOIN work_source s USING(work_id)
        JOIN work_meta m USING(work_id) WHERE c.release_state='candidate' AND s.source_pid='42'
        AND json_extract(m.tags_json,'$[1]')='sky'",
            [],
            |r| r.get(0),
        )
        .unwrap();
    assert_eq!(rows, 1);
}

#[test]
fn pixiv_index_to_batch_and_danbooru_pagination() {
    let dir = sample();
    let (route, worker) = serve(|line| {
        let body = if line.contains("/profile/all") {
            r#"{"error":false,"body":{"illusts":{"3":null},"manga":{"4":null}}}"#
        } else if line.contains("/profile/illusts") {
            r#"{"error":false,"body":{"works":{"4":{"id":"4","userId":"77","tags":["x"],"pageCount":2},"3":{"id":"3","userId":"77","tags":["y"],"pageCount":1}}}}"#
        } else if line.contains("page=1") {
            r#"[{"id":3,"tag_string":"alice dog"}]"#
        } else {
            "[]"
        };
        ("200 OK", body)
    });
    let done = run(dir.path(), &["run", "dual", &route, "4", "3", "4"]);
    completed(&done, &[("P", 1, 2), ("D", 1, 2)]);
    let calls = stop(&route, worker);
    assert_eq!(calls.len(), 4);
    assert!(calls[0].contains("/ajax/user/77/profile/all"));
    assert!(calls[1].contains("/posts.json?page=1"));
    assert!(calls[3].contains("ids%5B%5D=4&ids%5B%5D=3"));
    let db = Connection::open(dir.path().join("sample.db")).unwrap();
    assert_eq!(
        db.query_row("SELECT count(*) FROM work_source", [], |r| r
            .get::<_, i64>(0))
            .unwrap(),
        3
    );
}

#[test]
fn cooling_survives_a_new_process_and_other_sites_progress() {
    let dir = sample();
    let (route, worker) = serve(|line| {
        if line.contains("/post.json") {
            ("429 Too Many Requests\r\nRetry-After: 90", "")
        } else {
            ("200 OK", "[]")
        }
    });
    let args = ["run", "cool", &route, "8", "1", "4"];
    let out = run(dir.path(), &args);
    let y = &out["tasks"][0];
    assert_eq!(y["status"], "failed_retryable");
    assert_eq!(
        y["last"]["clock"]["cool"].as_i64().unwrap() - y["last"]["end"].as_i64().unwrap(),
        90000
    );
    assert_eq!(out["tasks"][1]["status"], "done");
    assert_eq!(run(dir.path(), &args), out);
    assert_eq!(stop(&route, worker).len(), 2);
}

#[test]
fn rejects_unmanaged_unknown_and_unapproved_egress_without_tasks() {
    let dir = sample();
    let (route, worker) = serve(|_| ("200 OK", "[]"));
    for id in ["5", "6", "99"] {
        assert!(
            !invoke(dir.path(), &["rescan", "bad", &route, "3", "1", id])
                .status
                .success()
        );
    }
    assert!(
        !invoke(dir.path(), &["run", "bad", "public:12345", "1", "1"])
            .status
            .success()
    );
    assert_eq!(run(dir.path(), &["monitor", "bad"])["tasks"], json!([]));
    assert!(stop(&route, worker).is_empty());
}

#[test]
fn forbidden_is_temporary_and_retries_obey_the_start_clock() {
    let dir = sample();
    let (route, worker) = serve(|_| ("403 Forbidden", ""));
    let args = ["run", "retry", &route, "5", "4"];
    let out = run(dir.path(), &args);
    assert_eq!(out["tasks"][0]["failures"], 2);
    assert_eq!(out["tasks"][0]["status"], "failed_retryable");
    assert_eq!(run(dir.path(), &args), out);
    assert_eq!(stop(&route, worker).len(), 2);
    let db = Connection::open(dir.path().join("sample.db")).unwrap();
    let gap: i64 = db
        .query_row(
            "SELECT max(json_extract(detail_json,'$.start'))-
        min(json_extract(detail_json,'$.start')) FROM crawl_task_event",
            [],
            |r| r.get(0),
        )
        .unwrap();
    assert!(gap >= 800);
}

#[test]
fn clock_scope_transport_threshold_and_server_date() {
    let values = json!([
        {"site":"R34","port":1,"at":0},{"site":"R34","port":1,"at":999},
        {"site":"R34","port":1,"at":1000},{"site":"P","port":3,"at":0},
        {"site":"P","port":3,"at":1,"image":true},{"site":"P","port":3,"at":1599},
        {"site":"D","port":1,"at":100,"result":"timeout"},
        {"site":"D","port":1,"at":200,"result":"timeout"},
        {"site":"Y","port":1,"at":100,"result":"http_502"},
        {"site":"BILIBILI","port":0,"at":100,"result":"http_502"},
        {"site":"G","port":1,"at":100,"result":"http_429","after":"Thu, 01 Jan 1970 00:02:00 GMT"},
        {"site":"G","port":1,"at":101,"result":"http_429","after":"bad"}
    ]);
    let out = run(Path::new("."), &["timeline", &values.to_string()]);
    for (idx, granted) in [true, false, true, true, true, false]
        .into_iter()
        .enumerate()
    {
        assert_eq!(out[idx]["granted"], granted)
    }
    for (idx, until) in [0, 15200, 15100, 0, 120000, 120000].into_iter().enumerate() {
        assert_eq!(out[idx + 6]["clock"]["cool"], until)
    }
}

#[test]
fn secondary_directories_use_their_own_routes_and_clocks() {
    let dir = sample();
    let (route, worker) = serve(|_| ("200 OK", "[]"));
    let out = run(
        dir.path(),
        &["run", "secondary", &route, "3", "7", "8", "9"],
    );
    let requests = stop(&route, worker);
    assert_eq!(
        requests
            .iter()
            .filter(|s| s.contains("page=dapi&s=post&q=index&json=1&pid=0"))
            .count(),
        2
    );
    assert_eq!(
        requests
            .iter()
            .filter(|s| s.contains("/post.json?page=1"))
            .count(),
        1
    );
    for (i, spacing) in [800, 400, 1000].iter().enumerate() {
        let last = &out["tasks"][i]["last"];
        assert_eq!(
            last["clock"]["next"].as_i64().unwrap() - last["start"].as_i64().unwrap(),
            *spacing
        );
    }
}

#[test]
fn malformed_page_is_atomic_and_a_changed_binding_cannot_resume() {
    let dir = sample();
    let (route, worker) = serve(|_| ("200 OK", r#"[{"id":1,"tags":"alice"},{"tags":"broken"}]"#));
    let args = ["run", "badpage", &route, "1", "1"];
    let out = run(dir.path(), &args);
    assert_eq!(out["tasks"][0]["last"]["result"], "invalid_catalog");
    let db = Connection::open(dir.path().join("sample.db")).unwrap();
    assert_eq!(
        db.query_row("SELECT count(*) FROM work", [], |r| r.get::<_, i64>(0))
            .unwrap(),
        0
    );
    db.execute("UPDATE account SET account_uid='changed' WHERE id=1", [])
        .unwrap();
    assert!(!invoke(dir.path(), &args).status.success());
    assert_eq!(stop(&route, worker).len(), 1);
}

#[test]
fn all_registered_site_intervals_are_explicit() {
    let mut events = vec![];
    let mut intervals = vec![];
    for (ms, sites) in [
        (800, "Y D S"),
        (1600, "P"),
        (400, "G"),
        (1000, "R34"),
        (3000, "TWITTER DEVIANTART BILIBILI"),
        (2000, "TUMBLR WEIBO"),
        (
            1500,
            "BLUESKY SKEB MISSKEY PAWOO ARTSTATION NEWGROUNDS LOFTER",
        ),
    ] {
        for site in sites.split_whitespace() {
            events.push(json!({"site":site,"at":0,"port":1}));
            intervals.push(ms);
        }
    }
    let out = run(Path::new("."), &["timeline", &json!(events).to_string()]);
    for (i, ms) in intervals.into_iter().enumerate() {
        assert_eq!(out[i]["clock"]["next"], ms);
    }
}

#[test]
fn public_artist_feeds_resolve_accounts_keep_post_keys_and_exclude_wrong_owners() {
    let dir = sample();
    let db = Connection::open(dir.path().join("sample.db")).unwrap();
    db.execute_batch(
        "INSERT INTO account(id,artist_id,platform,account_uid) VALUES
        (10,1,'BLUESKY','example.test'),(11,1,'BILIBILI','123'),(12,1,'MISSKEY','iris'),
        (13,1,'PAWOO','sora'),(14,1,'ARTSTATION','mist'),(15,1,'ARTSTATION','wrong')",
    )
    .unwrap();
    let (route, worker) = serve(|line| {
        let body = if line.contains("getAuthorFeed") && line.contains("actor=example.test") {
            r#"{"feed":[{"post":{"uri":"at://did:plc:xx/app.bsky.feed.post/k1","author":{"did":"did:plc:xx","handle":"example.test"},"embed":{"images":[{}]}}}]}"#
        } else if line.contains("host_mid=123") {
            r#"{"code":0,"data":{"items":[{"id_str":"31","modules":{"module_author":{"mid":123},"module_dynamic":{"major":{"draw":{"items":[{},{}]}}}}}],"has_more":false}}"#
        } else if line.starts_with("POST /api/users/show") {
            r#"{"id":"ab","username":"iris","host":null}"#
        } else if line.starts_with("POST /api/users/notes") {
            r#"[{"id":"7x","userId":"ab","files":[{"type":"image/jpeg"}]}]"#
        } else if line.contains("/api/v1/accounts/lookup?acct=sora") {
            r#"{"id":"22","acct":"sora"}"#
        } else if line.contains("/accounts/22/statuses") {
            r#"[{"id":"99","account":{"id":"22"},"media_attachments":[{"type":"image"}]}]"#
        } else if line.contains("projects.json?page=1") {
            r#"{"data":[{"hash_id":"h1","user":{"username":"mist"}}]}"#
        } else if line.contains("projects.json?page=2") {
            r#"{"data":[]}"#
        } else {
            return ("404 Not Found", "{}");
        };
        ("200 OK", body)
    });
    run(
        dir.path(),
        &["run", "feeds", &route, "8", "10", "11", "12", "13", "14"],
    );
    let out = run(dir.path(), &["run", "mismatch", &route, "1", "15"]);
    assert_eq!(out["tasks"][0]["last"]["result"], "invalid_catalog");
    assert_eq!(stop(&route, worker).len(), 9);
    let mut query = db.prepare("SELECT s.source,s.source_pid,c.artist_id FROM work_source s
        LEFT JOIN crawl_work c USING(work_id,source) ORDER BY s.source,s.source_pid").unwrap();
    let rows = query.query_map([], |r| Ok((r.get::<_,String>(0)?, r.get::<_,String>(1)?, r.get::<_,i64>(2)?)))
        .unwrap().collect::<rusqlite::Result<Vec<_>>>().unwrap();
    assert_eq!(rows, [
        ("ARTSTATION", "h1"), ("BILIBILI", "31"), ("BLUESKY", "example.test~k1"),
        ("MISSKEY", "7x"), ("PAWOO", "99"),
    ].map(|(site, pid)| (site.to_owned(), pid.to_owned(), 1)));
}
