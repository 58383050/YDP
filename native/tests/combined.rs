mod loopback;
use rusqlite::Connection;
use std::{
    io::{BufRead, BufReader, Write},
    path::Path,
    process::Command,
    thread,
};

fn command(root: &Path, args: &[&str]) -> std::process::Output {
    Command::new(env!("CARGO_BIN_EXE_r275-lab"))
        .current_dir(root)
        .args(args)
        .output()
        .unwrap()
}
fn run(root: &Path, args: &[&str]) -> String {
    let r = command(root, args);
    assert!(r.status.success(), "{}", String::from_utf8_lossy(&r.stderr));
    String::from_utf8(r.stdout).unwrap()
}
fn sample() -> tempfile::TempDir {
    let root = tempfile::tempdir().unwrap();
    let dir = Path::new(env!("CARGO_MANIFEST_DIR")).join("../src/server/db/migrations");
    run(root.path(), &["seed", dir.to_str().unwrap()]);
    root
}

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
    run(a.path(), &args);
    run(a.path(), &args);
    let count = |sql: &str| dst.query_row(sql, [], |r| r.get::<_, i64>(0)).unwrap();
    assert_eq!(count("SELECT count(*) FROM artist"), 2);
    assert_eq!(
        count("SELECT count(*) FROM account WHERE binding_origin='manual' AND account_uid='seed'"),
        1
    );
    assert_eq!(count("SELECT count(*) FROM artist a JOIN artist_name n ON n.id=json_extract(a.source_names,'$.y') AND n.artist_id=a.id
        JOIN society_relation sr ON sr.artist_id=a.id JOIN society s ON s.id=sr.society_id JOIN artist_fetch_scope f ON f.artist_id=a.id
        WHERE s.name='New' AND n.name='Studio 01' AND a.id<>1 AND n.id<>1"),1);
    src.execute_batch(
        "INSERT INTO artist_name(artist_id,name) VALUES(1,'must roll back');
        INSERT INTO account(artist_id,platform,account_uid) VALUES(2,'Y','other')",
    )
    .unwrap();
    assert!(!command(a.path(), &args).status.success());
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
