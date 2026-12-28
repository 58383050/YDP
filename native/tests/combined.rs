mod desktop_fixture;
mod loopback;
use desktop_fixture::{command, run, sample};
use rusqlite::Connection;
use std::{
    io::{BufRead, BufReader, Write},
    thread,
};

#[test]
fn cross_database_merge_remaps_names_societies_and_manual_accounts_atomically() {
    let a = sample();
    let b = sample();
    let file = b.path().join("sample.db");
    let src = Connection::open(&file).unwrap();
    let dst = Connection::open(a.path().join("sample.db")).unwrap();
    dst.execute_batch(
        "INSERT INTO account(artist_id,platform,account_uid) VALUES(1,'Y','seed');
        INSERT INTO society(id,name) VALUES(1,'Initial')",
    )
    .unwrap();
    src.execute_batch("INSERT INTO account(artist_id,platform,account_uid,binding_origin) VALUES(1,'Y','other','auto');
        INSERT INTO artist(id,status) VALUES(2,'confirmed');
        INSERT INTO account(artist_id,platform,account_uid,binding_origin) VALUES(2,'Y','seed','auto');
        INSERT INTO society(id,name) VALUES(1,'New');
        INSERT INTO society_relation(society_id,artist_id,kind) VALUES(1,1,'verified_member');
        INSERT INTO artist_fetch_scope VALUES(1)").unwrap();
    let args = ["storage", "import-identities", file.to_str().unwrap()];
    let manual = || {
        let mut query = dst.prepare(
            "SELECT artist_id,platform,binding_origin FROM account WHERE account_uid='seed'"
        ).unwrap();
        query.query_map([], |r| Ok((r.get::<_, i64>(0)?, r.get::<_, String>(1)?,
            r.get::<_, String>(2)?))).unwrap().collect::<rusqlite::Result<Vec<_>>>().unwrap()
    };
    let original = manual();
    assert_eq!(original, [(1, "Y".to_owned(), "manual".to_owned())]);
    for _ in 0..2 {
        run(a.path(), &args);
        assert_eq!(manual(), original);
    }
    let count = |sql: &str| dst.query_row(sql, [], |r| r.get::<_, i64>(0)).unwrap();
    assert_eq!(count("SELECT count(*) FROM artist"), 2);
    assert_eq!(count("SELECT count(*) FROM artist a JOIN artist_name n ON n.id=json_extract(a.source_names,'$.y') AND n.artist_id=a.id
        JOIN society_relation sr ON sr.artist_id=a.id JOIN society s ON s.id=sr.society_id JOIN artist_fetch_scope f ON f.artist_id=a.id
        WHERE s.name='New' AND n.name='Studio 01' AND a.id<>1 AND n.id<>1"),1);
    src.execute_batch(
        "INSERT INTO artist_name(artist_id,name) VALUES(1,'must roll back');
        INSERT INTO account(artist_id,platform,account_uid) VALUES(2,'Y','other')",
    )
    .unwrap();
    assert!(!command(a.path(), &args).status.success());
    assert_eq!(manual(), original);
    assert_eq!(
        count("SELECT count(*) FROM artist_name WHERE name='must roll back'"),
        0
    );
}

#[test]
fn same_session_navigates_commits_selection_resumes_conversion_and_drains_crawl() {
    let dir = sample();
    let root = dir.path();
    let db = Connection::open(root.join("sample.db")).unwrap();
    db.execute_batch("INSERT INTO artist_fetch_scope VALUES(1);
        INSERT INTO account(id,artist_id,platform,account_uid) VALUES(1,1,'Y','seed');
        INSERT INTO similarity_pair(rowid,artist_id,work_id,peer_work_id,pair_result,pair_state,pair_origin,created_at)
        VALUES(1,1,1,3,'no_match','completed','new',1),(2,1,1,161,'match','completed','new',2);
        INSERT INTO similarity_conversion VALUES(0,2)").unwrap();
    let listener = loopback::listen().unwrap();
    let port = listener.local_addr().unwrap().port();
    let server = thread::spawn(move || {
        let (mut socket, _) = listener.accept().unwrap();
        let mut input = BufReader::new(&socket);
        let mut request = String::new();
        input.read_line(&mut request).unwrap();
        assert!(request.contains("tags=seed"));
        for line in input.lines() {
            if line.unwrap().is_empty() {
                break;
            }
        }
        socket
            .write_all(b"HTTP/1.1 200 OK\r\nContent-Length: 2\r\nConnection: close\r\n\r\n[]")
            .unwrap();
    });
    let lines = run(
        root,
        &[
            "headless",
            "open",
            "back",
            "toggle",
            "toggle",
            "next",
            "previous",
            "--crawl",
            "run",
            "combined",
            &format!("local:{port}"),
            "1",
            "1",
        ],
    );
    server.join().unwrap();
    assert!(lines.contains("detail=1 similar=2 image=Y"));
    assert!(lines.contains("page=2/4 count=40 first=41"));
    assert!(run(root, &["crawl", "monitor", "combined"]).contains("\"status\":\"done\""));
    assert!(
        run(
            root,
            &["matrix", "project", "1", "1", "-", "2", "-", "3", "-"]
        )
        .contains("dense_negatives=[2] mapped=true")
    );
    assert!(run(root, &["headless"]).contains("page=1/4 count=40"));
}

#[test]
fn incomplete_catalog_form_does_not_create_a_batch() {
    let dir = sample();
    let root = dir.path();
    run(
        root,
        &[
            "headless",
            "viewport=960x720",
            "crawl",
            "label=抓取任务", "label=输入批次名",
            "paste=incomplete",
            "label=多个编号用空格分开",
            "paste=1",
            "label=抓取 / 继续",
            "visible=暂无抓取任务",
        ],
    );
    let result = run(root, &["crawl", "monitor", "incomplete"]);
    let batch: serde_json::Value = serde_json::from_str(&result).unwrap();
    assert_eq!(batch["tasks"], serde_json::json!([]));
}

#[test]
fn crawl_form_commits_only_a_real_loopback_catalog_reply() {
    let dir = sample();
    let root = dir.path();
    let db = Connection::open(root.join("sample.db")).unwrap();
    db.execute_batch(
        "INSERT INTO artist_fetch_scope VALUES(1);
        INSERT INTO account(id,artist_id,platform,account_uid) VALUES(1,1,'Y','seed')",
    )
    .unwrap();
    let listener = loopback::listen().unwrap();
    listener.set_nonblocking(true).unwrap();
    let port = listener.local_addr().unwrap().port();
    let server = thread::spawn(move || {
        let start = std::time::Instant::now();
        let (mut socket, _) = loop {
            match listener.accept() {
                Ok(pair) => break pair,
                Err(e)
                    if e.kind() == std::io::ErrorKind::WouldBlock
                        && start.elapsed().as_secs() < 6 =>
                {
                    thread::sleep(std::time::Duration::from_millis(5))
                }
                Err(e) if e.kind() == std::io::ErrorKind::WouldBlock => {
                    panic!("no catalog request within 6 seconds")
                }
                Err(e) => panic!("catalog listener failed: {e}"),
            }
        };
        socket.set_nonblocking(false).unwrap();
        socket
            .set_read_timeout(Some(std::time::Duration::from_secs(3)))
            .unwrap();
        let mut lines = BufReader::new(&socket).lines();
        assert!(lines.next().unwrap().unwrap().contains("tags=seed"));
        for line in lines {
            if line.unwrap().is_empty() {
                break;
            }
        }
        socket
            .write_all(b"HTTP/1.1 200 OK\r\nContent-Length: 2\r\nConnection: close\r\n\r\n[]")
            .unwrap();
    });
    let out = command(
        root,
        &[
            "headless",
            "crawl",
            "label=抓取任务", "label=输入批次名",
            "paste=panel",
            "visible=panel",
            "label=多个编号用空格分开",
            "paste=1",
            "label=public:代理端口 或 local:测试端口",
            &format!("paste=local:{port}"),
            &format!("visible=panel|1|local:{port}|抓取 / 继续"),
            "label=抓取 / 继续",
        ],
    );
    let reply = server.join();
    let frames = String::from_utf8(out.stdout).unwrap();
    assert!(
        out.status.success(),
        "{frames}\n{}",
        String::from_utf8_lossy(&out.stderr)
    );
    reply.unwrap();
    assert!(
        frames.lines().last().unwrap().contains("panel=Some(Crawl)"),
        "{frames}"
    );
    let monitor = run(root, &["crawl", "monitor", "panel"]);
    let batch: serde_json::Value = serde_json::from_str(&monitor).unwrap();
    assert_eq!(batch["batch"], "native/panel");
    let tasks = batch["tasks"].as_array().unwrap();
    assert_eq!(tasks.len(), 1, "{monitor}");
    assert_eq!(tasks[0]["artist"], 1);
    assert_eq!(tasks[0]["status"], "done");
    assert_eq!(tasks[0]["requests"], 1);
}
