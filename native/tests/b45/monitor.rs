use super::*;
use std::{
    io::{BufRead, BufReader, ErrorKind, Write},
    net::TcpListener,
    process::{Command, Stdio},
    thread,
    time::{Duration, Instant},
};

const BELL: &str = "click=1170,415";
const SEARCH: &str = "label=画师名 / 别名 / UID";

// N11. Hold SQLite's pending byte only between the two painted checkpoints.
// Existing WAL clients stay open, but a fresh reader cannot take a shared lock.
#[cfg(windows)]
#[test]
fn uid_reply_after_reset_cannot_add_a_row_to_the_new_alias_filter() {
    use std::os::windows::io::AsRawHandle;
    use windows_sys::Win32::Storage::FileSystem::LockFile;

    let dir = sample();
    let root = dir.path();
    inject(root, "INSERT INTO artist(id,status) VALUES(2,'confirmed'),(3,'confirmed');
        INSERT INTO artist_name(artist_id,name,kind) VALUES
        (2,'Artist 10','current'),(3,'Artist 2','current'),(3,'MyAlias','alias');
        INSERT INTO account(artist_id,platform,account_uid) VALUES(2,'P','7301');
        UPDATE crawl_work SET artist_id=2 WHERE work_id=42;
        UPDATE crawl_work SET artist_id=3 WHERE work_id=41;");

    // Run the same gated request with and without superseding the query.
    for reset in [false, true] {
        let mut steps = vec![
            "headless", "artists", SEARCH, "paste=UID7301", "visible=暂无匹配的画师",
            "checkpoint", "first-frame=label=搜索",
        ];
        if reset {
            steps.extend([
                "first-frame=label=重置筛选", "first-frame=idle",
                "visible=Artist 2|Artist 10|Studio 01",
                "first-frame=label=画师名 / 别名 / UID", "first-frame=paste=MyAlias",
                "first-frame=idle", "visible=Artist 2",
            ]);
        }
        steps.extend(["absent=Artist 10", "checkpoint", "idle", "absent=database is locked"]);
        if reset {
            steps.extend(["visible=Artist 2", "absent=Artist 10",
                "visible=已选总数 1 · 当前筛选内已选 0"]);
        } else {
            steps.extend(["visible=Artist 10", "absent=Artist 2"]);
        }
        let mut child = Command::new(env!("CARGO_BIN_EXE_r275-lab"))
            .current_dir(root).args(steps).stdin(Stdio::piped()).stdout(Stdio::piped())
            .spawn().unwrap();
        let mut frames = BufReader::new(child.stdout.take().unwrap()).lines();
        let mut checkpoint = || {
            assert!(frames.any(|line| line.unwrap() == "checkpoint"), "reset={reset}");
        };
        checkpoint();
        let db = std::fs::OpenOptions::new().read(true).write(true)
            .open(root.join("sample.db")).unwrap();
        // SAFETY: db owns the live handle throughout this synchronous call.
        let locked = unsafe { LockFile(db.as_raw_handle(), 0x4000_0000, 0, 1, 0) };
        assert_ne!(locked, 0, "{}", std::io::Error::last_os_error());
        writeln!(child.stdin.as_mut().unwrap(), "continue").unwrap();
        checkpoint();
        drop(db);
        writeln!(child.stdin.as_mut().unwrap(), "continue").unwrap();
        assert!(child.wait().unwrap().success(), "reset={reset}");
    }
}

fn listener() -> TcpListener {
    let socket = loopback::listen().unwrap();
    socket.set_nonblocking(true).unwrap();
    socket
}

fn quiet(socket: &TcpListener) {
    assert_eq!(socket.accept().unwrap_err().kind(), ErrorKind::WouldBlock);
}

// N25 / EA-33. Observe configured routes as well as proxy-aware HTTP clients.
#[test]
fn startup_settings_and_paging_leave_the_proxy_listener_untouched() {
    let dir = sample();
    let root = dir.path();
    let sink = listener();
    let port = sink.local_addr().unwrap().port();
    inject(root, &format!("INSERT INTO site_port(source,port,enabled)
        VALUES('Y',{port},1),('P',{port},1),('D',{port},1);"));
    let mut cmd = Command::new(env!("CARGO_BIN_EXE_r275-lab"));
    for key in ["HTTP_PROXY", "HTTPS_PROXY", "ALL_PROXY"] {
        cmd.env(key, format!("http://127.0.0.1:{port}"));
    }
    let out = cmd.current_dir(root).env_remove("NO_PROXY").args([
        "headless", "idle", "url=", "viewport=1200x1600", "settings", "idle",
        "visible=浏览", "absent=版本检查", "absent=新版本提醒", "absent=检查更新",
        "url=", "back", "next", "idle", "url=",
    ]).output().unwrap();
    quiet(&sink);
    assert!(out.status.success(), "{}", String::from_utf8_lossy(&out.stderr));
    let log = String::from_utf8(out.stdout).unwrap();
    assert!(log.lines().rev().find(|l| l.starts_with("peak=")).unwrap()
        .contains("page=2/4 count=40 first=41 "), "{log}");
}

// N27 / EA-133. Neither task ID, task update time nor insertion order wins.
#[test]
fn latest_failure_routes_to_the_smaller_task_inserted_first() {
    let dir = sample();
    let root = dir.path();
    inject(root, r#"INSERT INTO crawl_task(id,artist_id,round_id,status,created_at,updated_at,
        progress_json,fail_count) VALUES
        (10,1,1,'failed_retryable',1,31,'{"site":"Y"}',1),
        (20,1,1,'failed_retryable',1,40,'{"site":"P"}',2);
        INSERT INTO crawl_task_event(task_id,ts,kind,detail_json) VALUES
        (10,30,'failure','{"reason":"reset","result":"http_404"}'),
        (20,12,'failure','{"reason":"reset","result":"http_429"}');"#);
    let items = || json(root, &["review", "feed"])["cards"][0]["items"].take();
    let before = items();
    assert_eq!(before.as_array().unwrap().len(), 1);
    assert_eq!(before[0]["occurrences"], 2);
    assert_eq!(before[0]["reason"], "reset");
    assert_eq!(before[0]["lastAt"], 30);
    assert_eq!(before[0]["taskId"], 10);
    let frame = gui(root, &[BELL, "visible=发生 2 次", "absent=查看任务 #20",
        "label=查看任务 #10", "visible=任务 #10 · 画师 #1",
        "visible=状态 failed_retryable · 失败 1 次", "absent=任务 #20 · 画师 #1"]);
    assert!(frame.contains("panel=Some(Crawl)"), "{frame}");
    assert_eq!(items(), before);
}

fn page(root: &Path, server: &TcpListener, number: usize, body: &str) -> Value {
    let route = format!("local:{}", server.local_addr().unwrap().port());
    thread::scope(|scope| {
        let reply = scope.spawn(|| {
            let until = Instant::now() + Duration::from_secs(8);
            let mut client = loop {
                match server.accept() {
                    Ok((stream, _)) => break stream,
                    Err(e) if e.kind() == ErrorKind::WouldBlock && Instant::now() < until =>
                        thread::sleep(Duration::from_millis(3)),
                    Err(e) => panic!("catalog page {number}: {e}"),
                }
            };
            client.set_nonblocking(false).unwrap();
            client.set_read_timeout(Some(Duration::from_secs(5))).unwrap();
            let mut lines = BufReader::new(&client).lines().map(Result::unwrap);
            let request = lines.next().unwrap();
            assert!(request.contains(&format!("page={number}&")), "{request}");
            assert!(lines.any(|line| line.is_empty()));
            write!(client, "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\n\
                Content-Length: {}\r\nConnection: close\r\n\r\n{body}", body.len()).unwrap();
        });
        let result = json(root, &["crawl", "rescan", "history", &route, "1", "1"]);
        reply.join().unwrap();
        result
    })
}

// N28 / EA-208. No extension, format hint or alternative image URL.
#[test]
fn opaque_original_does_not_trigger_a_format_probe_or_download() {
    let dir = sample();
    let root = dir.path();
    inject(root, "INSERT INTO artist_fetch_scope(artist_id) VALUES(1);
        INSERT INTO account(id,artist_id,platform,account_uid,first_full_done)
        VALUES(1,1,'Y','picked',1);");
    let catalog = listener();
    let original = listener();
    let body = serde_json::json!([{
        "id": 903, "tags": "sky",
        "file_url": format!("http://{}/original/903", original.local_addr().unwrap())
    }]);
    let start = page(root, &catalog, 1, &body.to_string());
    quiet(&original);
    assert_eq!(start["tasks"][0]["last"]["count"], 1);
    assert_eq!(start["tasks"][0]["status"], "queued");
    let end = page(root, &catalog, 2, "[]");
    assert_eq!(end["tasks"][0]["status"], "done");
    assert_eq!(end["tasks"][0]["requests"], 2);
    assert_eq!(json(root, &["download", "panel"])["running"], serde_json::json!([]));
    assert_eq!(json(root, &["download", "history"])["history"], serde_json::json!([]));
    quiet(&original);
    quiet(&catalog);
}

// N29 / EA-274-06. Round labels belong to the expanded target, not the dashboard.
#[test]
fn scrolling_an_overflowing_task_history_keeps_the_target_expanded() {
    let dir = sample();
    let root = dir.path();
    inject(root, r#"WITH RECURSIVE ids(n) AS (VALUES(2) UNION ALL SELECT n+1 FROM ids WHERE n<52)
        INSERT INTO crawl_round(id,batch_id,kind,status,started_at,ended_at)
        SELECT n,'round-'||n,'incremental','closed',n*200,n*200+10 FROM ids;
        INSERT INTO crawl_task(id,round_id,artist_id,status,created_at,updated_at,fail_count,progress_json)
        SELECT id,id,1,'done',started_at,ended_at,0,'{"site":"Y"}' FROM crawl_round WHERE id<52;
        INSERT INTO crawl_task(id,round_id,artist_id,status,created_at,updated_at,fail_count,progress_json)
        VALUES(73,52,1,'failed_retryable',10400,10407,3,'{"site":"Y"}');"#);
    let feed = || json(root, &["review", "feed"])["cards"].take();
    let before = feed();
    let frame = gui(root, &[
        BELL, "label=查看任务 #73", "visible=任务 #73 · 画师 #1",
        "label=更早抓取历史", "visible=轮次 #51|轮次 #50", "absent=轮次 #1",
        // Start with the tab in view, then make small wheel steps so the
        // checkpoint doesn't depend on the first frame of a smoothed flick.
        "visible=端口监控", "hover=940,400",
        "scroll=-7", "scroll=-7", "scroll=-7", "scroll=-7", "scroll=-7",
        "absent=端口监控",
        "visible=状态 failed_retryable · 失败 3 次|轮次 #51",
        "scroll=-5000", "absent=轮次 #51",
        "visible=轮次 #2|轮次 #1|收起详情", "visible=目录任务", "absent=手动重试",
        "visible=Y   failed_retryable   1 项   失败 3 次",
        "scroll=5000", "visible=任务 #73 · 画师 #1|状态 failed_retryable · 失败 3 次|轮次 #51",
        "absent=轮次 #1", "absent=手动重试", "url=",
    ]);
    assert!(frame.contains("panel=Some(Crawl)"), "{frame}");
    assert_eq!(feed(), before);
}
