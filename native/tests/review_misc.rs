//! A synthetic folder, a real schema, and an isolated high loopback port.
//! The recorder captures actual request order and bytes, including extra POSTs.
mod reverse_search;

use rusqlite::Connection;
use serde_json::{Value, json};
use std::{
    fs,
    io::{BufRead, BufReader, Read, Write},
    net::TcpListener,
    path::Path,
    process::Command,
    sync::{
        Arc,
        atomic::{AtomicBool, Ordering},
    },
    thread,
    time::Duration,
};

fn cli(dir: &Path, args: &[&str]) -> std::process::Output {
    Command::new(env!("CARGO_BIN_EXE_r275-lab"))
        .current_dir(dir)
        .arg("review")
        .args(args)
        .output()
        .unwrap()
}
fn run(dir: &Path, args: &[&str]) -> Value {
    let out = cli(dir, args);
    assert!(
        out.status.success(),
        "{args:?} {}",
        String::from_utf8_lossy(&out.stderr)
    );
    serde_json::from_slice(&out.stdout).unwrap()
}
fn picture(path: &Path, size: u32) {
    image::RgbImage::from_fn(size, size, |x, y| {
        let (x, y) = (x * 8 / size, y * 8 / size);
        image::Rgb([(x * 30) as u8, (y * 30) as u8, ((x + y) % 2 * 200) as u8])
    })
    .save(path)
    .unwrap()
}
fn sample() -> (tempfile::TempDir, std::path::PathBuf) {
    let root = tempfile::tempdir().unwrap();
    let input = root.path().join("混合");
    fs::create_dir(&input).unwrap();
    picture(&input.join("a.png"), 64);
    let out = Command::new(env!("CARGO_BIN_EXE_r275-lab"))
        .current_dir(root.path())
        .args([
            "seed",
            concat!(env!("CARGO_MANIFEST_DIR"), "/../src/server/db/migrations"),
        ])
        .output()
        .unwrap();
    assert!(
        out.status.success(),
        "{}",
        String::from_utf8_lossy(&out.stderr)
    );
    (root, input)
}

type Requests = Vec<(String, Vec<u8>)>;

fn exchange(dir: &Path, replies: Vec<(u16, Value)>) -> (std::process::Output, Requests) {
    let listener = (49152..=65535)
        .find_map(|p| TcpListener::bind(("127.0.0.1", p)).ok())
        .unwrap();
    let endpoint = format!("local:{}", listener.local_addr().unwrap().port());
    listener.set_nonblocking(true).unwrap();
    let done = Arc::new(AtomicBool::new(false));
    let closed = done.clone();
    let server = thread::spawn(move || {
        let mut log = vec![];
        let mut replies = replies.into_iter();
        while !closed.load(Ordering::Acquire) {
            let Ok((mut s, _)) = listener.accept() else {
                thread::sleep(Duration::from_millis(3));
                continue;
            };
            s.set_nonblocking(false).unwrap();
            s.set_read_timeout(Some(Duration::from_secs(6))).unwrap();
            let mut reader = BufReader::new(&s);
            let mut lines = reader.by_ref().lines().map(Result::unwrap);
            let request = lines.next().unwrap();
            let mut size = 0;
            for line in lines {
                if line.is_empty() {
                    break;
                }
                if let Some(n) = line.to_ascii_lowercase().strip_prefix("content-length:") {
                    size = n.trim().parse().unwrap()
                }
            }
            let mut body = vec![0; size];
            reader.read_exact(&mut body).unwrap();
            log.push((request.split_whitespace().nth(1).unwrap().to_string(), body));
            let (status, reply) = replies.next().unwrap_or((500, json!({})));
            let data = reply.to_string();
            write!(s,"HTTP/1.1 {status} Reply\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{data}",data.len()).unwrap();
        }
        log
    });
    let out = cli(dir, &["advance", "1", &endpoint]);
    done.store(true, Ordering::Release);
    let log = server.join().unwrap();
    (out, log)
}
fn advance(dir: &Path, replies: Vec<(u16, Value)>) -> (Value, Requests) {
    let (out, log) = exchange(dir, replies);
    assert!(
        out.status.success(),
        "{}",
        String::from_utf8_lossy(&out.stderr)
    );
    (serde_json::from_slice(&out.stdout).unwrap(), log)
}

fn scan(dir: &Path, input: &Path) -> Value {
    run(dir, &["scan", input.to_str().unwrap()])
}
fn empty() -> (u16, Value) {
    (200, json!({"status":"ok","candidates":[]}))
}
fn candidate(pid: i32, uid: i32) -> Value {
    json!({"kind":"original","match":"exact","originalUrl":format!("https://www.pixiv.net/artworks/{pid}"),
        "artist":{"id":uid.to_string(),"name":"untrusted"}})
}
fn proof(pid: i32, uid: i32) -> (u16, Value) {
    (
        200,
        json!({"error":false,"body":{"illustId":pid.to_string(),"userId":uid.to_string(),"userName":"核实作者"}}),
    )
}

#[test]
fn verify_original_before_group_or_handoff_and_close_only_finished() {
    let (root, input) = sample();
    let dir = root.path();
    assert_eq!(run(dir, &["folder"])["root"], r"D:\1uid备份\新建文件夹");
    run(dir, &["folder", input.to_str().unwrap()]);
    assert_eq!(run(dir, &["folder"])["source"], "custom");
    assert_eq!(run(dir, &["folder", "-"])["source"], "default");
    fs::write(input.join("invalid.png"), b"not image").unwrap();
    assert_eq!(scan(dir, &input)["id"], 1);
    assert_eq!(scan(dir, &input)["items"].as_array().unwrap().len(), 2);
    let repost = json!({"status":"ok","candidates":[{"kind":"repost","url":"https://yande.re/post/show/123"}]});
    let original = json!({"status":"ok","candidates":[candidate(53,77)]});
    let (result, log) = advance(dir, vec![(200, repost), (200, original), proof(53, 77)]);
    assert_eq!(
        log.iter().map(|v| v.0.as_str()).collect::<Vec<_>>(),
        vec!["/yande", "/iqdb", "/ajax/illust/53"]
    );
    assert_eq!(log[0].1, fs::read(input.join("a.png")).unwrap());
    assert_eq!(result["groups"][0]["artistName"], "核实作者");
    assert_eq!(result["groups"][0]["count"], 1);
    assert_eq!(
        result["items"][0]["evidence"]["notQueried"][0]["sourceId"],
        "saucenao"
    );
    assert_eq!(run(dir, &["artist", "1", "1"])["action"], "verify");
    let db = Connection::open(dir.join("sample.db")).unwrap();
    assert_eq!(
        db.query_row("SELECT count(*) FROM account", [], |r| r.get::<_, i64>(0))
            .unwrap(),
        0
    );
    db.execute(
        "INSERT INTO account(artist_id,platform,account_uid) VALUES(1,'P','77')",
        [],
    )
    .unwrap();
    assert_eq!(run(dir, &["artist", "1", "1"])["artistId"], 1);
    assert_eq!(run(dir, &["close", "1"])["removed"], 1);
    assert_eq!(run(dir, &["batches"])["items"][0]["count"], 1);
    assert!(input.join("a.png").exists());
    assert_eq!(run(dir, &["resolve", "1", "2"])["resolved"], true);
    assert_eq!(run(dir, &["batches"])["items"], json!([]));
}

#[test]
fn maximum_pixels_only_moves_exact_duplicates_and_never_overwrites() {
    let (root, input) = sample();
    let dir = root.path();
    picture(&input.join("b.png"), 128);
    let expected = fs::read(input.join("b.png")).unwrap();
    fs::copy(input.join("b.png"), input.join("c.png")).unwrap();
    fs::copy(input.join("b.png"), input.join("d.png")).unwrap();
    fs::create_dir(input.join("not found")).unwrap();
    let target = input.join("not found/d.png");
    fs::write(&target, b"must survive").unwrap();
    let batch = scan(dir, &input);
    assert_eq!(batch["items"].as_array().unwrap().len(), 4);
    assert_eq!(batch["items"][0]["evidence"]["representative"], "b.png");
    let (_, log) = advance(dir, vec![empty(), empty(), empty()]);
    assert_eq!(
        log.iter().map(|v| v.0.as_str()).collect::<Vec<_>>(),
        vec!["/yande", "/iqdb", "/saucenao"]
    );
    assert!(log.iter().all(|v| v.1 == expected));
    for name in ["b.png", "c.png"] {
        assert!(!input.join(name).exists());
        assert_eq!(
            fs::read(input.join("not found").join(name)).unwrap(),
            expected
        );
    }
    assert_eq!(fs::read(&target).unwrap(), b"must survive");
    assert!(input.join("a.png").exists() && input.join("d.png").exists());
    let (result, log) = advance(dir, vec![]);
    assert!(log.is_empty());
    assert_eq!(result["items"][0]["reason"], "representative_only");
    assert_eq!(result["items"][3]["reason"], "move_blocked");
    assert_eq!(run(dir, &["feed"])["unread"], 2);
}

#[test]
fn failed_source_resumes_only_that_source_and_replacement_invalidates_proof() {
    let (root, input) = sample();
    let dir = root.path();
    scan(dir, &input);
    let (failure, log) = advance(dir, vec![empty(), (503, json!({})), empty()]);
    assert_eq!(log.len(), 3);
    assert_eq!(failure["items"][0]["status"], "failed");
    assert!(input.join("a.png").exists());
    assert_eq!(run(dir, &["close", "1"])["remaining"], 1);
    let candidate = json!({"status":"ok","candidates":[candidate(123,4)]});
    let (result, log) = advance(dir, vec![(200, candidate), proof(123, 4)]);
    assert_eq!(log.len(), 2);
    assert_eq!(log[0].0, "/iqdb");
    assert_eq!(result["items"][0]["status"], "verified");
    picture(&input.join("a.png"), 192);
    assert!(!cli(dir, &["artist", "1", "1"]).status.success());
    assert_eq!(run(dir, &["batch", "1"])["groups"], json!([]));
    assert_eq!(scan(dir, &input)["items"][0]["status"], "pending");
    assert!(
        !cli(dir, &["advance", "1", "https://example.invalid"])
            .status
            .success()
    );
}

#[test]
fn conflicting_evidence_and_quota_never_move_or_bind() {
    let (root, input) = sample();
    let dir = root.path();
    scan(dir, &input);
    let conflict = json!({"status":"ok","candidates":[candidate(22,1),candidate(33,2)]});
    let (result, log) = advance(
        dir,
        vec![
            (200, conflict),
            proof(22, 1),
            proof(33, 2),
            empty(),
            (429, json!({})),
        ],
    );
    assert_eq!(log.len(), 5);
    assert_eq!(result["items"][0]["status"], "conflict");
    assert_eq!(
        result["items"][0]["evidence"]["attempts"][2]["reason"],
        "quota"
    );
    assert!(!cli(dir, &["artist", "1", "1"]).status.success());
    assert!(input.join("a.png").exists());
    assert_eq!(run(dir, &["close", "1"])["remaining"], 1);
}

#[test]
fn only_explicit_completed_empty_responses_are_movable() {
    let (root, input) = sample();
    let dir = root.path();
    scan(dir, &input);
    let (reply, _) = advance(dir, vec![empty(), (200, json!({"status":"ok"})), empty()]);
    assert_eq!(reply["items"][0]["status"], "failed");
    let repost = json!({"status":"ok","candidates":[{"kind":"similar","artist":{"name":"guess"}}]});
    let (reply, _) = advance(dir, vec![(200, repost)]);
    assert_eq!(reply["items"][0]["reason"], "unverified_candidates");
    assert!(input.join("a.png").exists());
    assert_eq!(
        run(dir, &["feed"])["cards"][0]["code"],
        "misc_search_no_evidence"
    );
}

#[test]
fn quota_survives_restart_and_does_not_turn_into_empty() {
    let (root, input) = sample();
    let dir = root.path();
    scan(dir, &input);
    let (initial, log) = advance(dir, vec![(429, json!({})), empty(), empty()]);
    assert_eq!(log.len(), 3);
    assert_eq!(initial["items"][0]["status"], "failed");
    let (retry, log) = advance(dir, vec![]);
    assert!(log.is_empty());
    assert_eq!(
        retry["items"][0]["evidence"]["attempts"][0]["reason"],
        "quota"
    );
    assert!(input.join("a.png").exists());
}

#[test]
fn interrupted_file_settlement_recovers_without_resending() {
    let (root, input) = sample();
    let dir = root.path();
    let original = fs::read(input.join("a.png")).unwrap();
    scan(dir, &input);
    let db = Connection::open(dir.join("sample.db")).unwrap();
    db.execute_batch(
        "CREATE TRIGGER suspend AFTER UPDATE ON misc_search_image
        WHEN NEW.rel_path LIKE 'not found/%' BEGIN SELECT RAISE(ABORT,'disk interrupted'); END;",
    )
    .unwrap();
    let (rejected, requests) = exchange(dir, vec![empty(), empty(), empty()]);
    assert_eq!(requests.len(), 3);
    assert!(!rejected.status.success());
    assert!(String::from_utf8_lossy(&rejected.stderr).contains("disk interrupted"));
    assert!(!input.join("a.png").exists());
    db.execute_batch("DROP TRIGGER suspend").unwrap();
    let (after, log) = advance(dir, vec![]);
    assert!(log.is_empty());
    assert_eq!(after["items"][0]["rel"], "not found/a.png");
    assert_eq!(fs::read(input.join("not found/a.png")).unwrap(), original);
    assert_eq!(after["items"][0]["status"], "no_match");
}
