mod archive;
mod reconciliation;
mod interrupted;
mod loopback;
mod originals;
mod receipts;
use rusqlite::Connection;
use serde_json::{Value, json};
use std::{
    fs,
    io::{BufRead, BufReader, Cursor, Read, Write},
    net::TcpStream,
    path::Path,
    process::{Child, ChildStdout, Command, Stdio},
    thread,
    time::{Duration, Instant},
};
use tempfile::TempDir;

fn seed() -> TempDir {
    let dir = tempfile::tempdir().unwrap();
    let result = Command::new(env!("CARGO_BIN_EXE_r275-lab"))
        .current_dir(dir.path())
        .arg("seed")
        .arg(Path::new(env!("CARGO_MANIFEST_DIR")).join("../src/server/db/migrations"))
        .output()
        .unwrap();
    assert!(
        result.status.success(),
        "{}",
        String::from_utf8_lossy(&result.stderr)
    );
    dir
}

fn db(dir: &TempDir) -> Connection {
    Connection::open(dir.path().join("sample.db")).unwrap()
}

// @state-holder One real CLI process per simulated application session.
struct Session {
    child: Child,
    output: BufReader<ChildStdout>,
}
impl Session {
    fn open(dir: &TempDir) -> Self {
        let mut child = Command::new(env!("CARGO_BIN_EXE_r275-lab"))
            .current_dir(dir.path())
            .args(["download", "serve"])
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .spawn()
            .unwrap();
        let output = BufReader::new(child.stdout.take().unwrap());
        Self { child, output }
    }
    fn send(&mut self, args: Value) -> Value {
        writeln!(self.child.stdin.as_mut().unwrap(), "{args}").unwrap();
        let mut line = String::new();
        self.output.read_line(&mut line).unwrap();
        serde_json::from_str(&line).unwrap_or_else(|_| panic!("no response to {args}: {line}"))
    }
    fn until(&mut self, condition: impl Fn(&Value) -> bool) -> Value {
        let start = Instant::now();
        loop {
            let board = self.send(json!(["panel"]));
            if condition(&board) {
                return board;
            }
            assert!(start.elapsed() < Duration::from_secs(10), "{board}");
            thread::sleep(Duration::from_millis(20));
        }
    }
    fn close(mut self) {
        drop(self.child.stdin.take());
        assert!(self.child.wait().unwrap().success())
    }
}

fn image_bytes(format: image::ImageFormat) -> Vec<u8> {
    let mut out = Cursor::new(Vec::new());
    image::RgbImage::from_pixel(6, 3, image::Rgb([1, 2, 3]))
        .write_to(&mut out, format)
        .unwrap();
    out.into_inner()
}

fn respond(mut socket: TcpStream, body: &[u8]) {
    let mut buf = [0; 2048];
    assert!(socket.read(&mut buf).unwrap() > 0);
    write!(
        socket,
        "HTTP/1.1 200 OK\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
        body.len()
    )
    .unwrap();
    socket.write_all(body).unwrap();
}

fn serve(data: Vec<Vec<u8>>) -> (String, thread::JoinHandle<()>) {
    let listener = loopback::listen().unwrap();
    let url = format!("http://{}", listener.local_addr().unwrap());
    let server = thread::spawn(move || {
        for body in data {
            respond(listener.accept().unwrap().0, &body)
        }
    });
    (url, server)
}

#[test]
fn tiny_original_exact_bytes_history_and_deleted_state() {
    let dir = seed();
    let png = image_bytes(image::ImageFormat::Png);
    let (url, server) = serve(vec![png.clone()]);
    db(&dir)
        .execute(
            "UPDATE work_source SET origin_url=? WHERE work_id=1",
            [format!("{url}/1.PNG")],
        )
        .unwrap();
    let mut app = Session::open(&dir);
    assert_eq!(
        app.send(json!(["add", "1", "angle=90"]))["status"],
        "pending"
    );
    let panel = app.until(|b| b["badge"]["completed"] == 1);
    let path = "Studio 01/yande.re 1 Studio_01.png";
    assert_eq!(panel["history"][0]["fileRelPath"], path);
    let file = dir.path().join("originals").join(path);
    assert_eq!(fs::read(&file).unwrap(), png);
    assert_eq!(
        fs::read_to_string(file.with_added_extension("rot")).unwrap(),
        "90"
    );
    assert_eq!(app.send(json!(["add", "1"]))["status"], "completed");
    app.close();
    server.join().unwrap();
    let mut app = Session::open(&dir);
    assert_eq!(app.send(json!(["panel"]))["history"], json!([]));
    assert_eq!(app.send(json!(["history"]))["history"][0]["present"], true);
    fs::remove_file(&file).unwrap();
    assert_eq!(app.send(json!(["sync"]))["missing"], 1);
    assert_eq!(app.send(json!(["history"]))["history"][0]["present"], false);
    app.close();
    assert_eq!(
        db(&dir)
            .query_row("SELECT present FROM local_file", [], |r| r
                .get::<_, bool>(0))
            .unwrap(),
        false
    )
}

fn assert_empty_stage(dir: &TempDir) {
    assert_eq!(
        fs::read_dir(dir.path().join("originals/.partial"))
            .unwrap()
            .count(),
        0
    )
}

#[test]
fn cancel_one_inflight_preserves_original_and_other_transfer() {
    let dir = seed();
    let listener = loopback::listen().unwrap();
    let base = format!("http://{}", listener.local_addr().unwrap());
    let png = image_bytes(image::ImageFormat::Png);
    let body = png.clone();
    let server = thread::spawn(move || {
        respond(listener.accept().unwrap().0, &body);
        let mut slow = listener.accept().unwrap().0;
        let mut req = [0; 1024];
        assert!(slow.read(&mut req).unwrap() > 0);
        slow.set_read_timeout(Some(Duration::from_secs(8))).unwrap();
        write!(
            slow,
            "HTTP/1.1 200 OK\r\nContent-Length: 500000\r\n\r\npartial"
        )
        .unwrap();
        let mut other = listener.accept().unwrap().0;
        let _ = other.read(&mut req).unwrap();
        assert!(!matches!(slow.read(&mut req),Ok(n) if n>0));
        write!(
            other,
            "HTTP/1.1 200 OK\r\nContent-Length: {}\r\n\r\n",
            body.len()
        )
        .unwrap();
        other.write_all(&body).unwrap();
    });
    let mut app = Session::open(&dir);
    let first = app.send(json!(["add", "1", format!("{base}/old.png"), "angle=180"]));
    app.until(|b| b["history"].as_array().unwrap().len() == 1);
    let original = dir
        .path()
        .join("originals")
        .join(first["fileRelPath"].as_str().unwrap());
    let id = app.send(json!(["retry", "1"]))["id"].to_string();
    app.until(|b| b["running"][0]["receivedBytes"] == 7);
    assert_eq!(app.send(json!(["add", "1"]))["id"].to_string(), id);
    app.send(json!(["add", "2", format!("{base}/other.png")]));
    app.until(|b| b["running"][1]["status"] == "running");
    let third = app.send(json!(["add", "3", format!("{base}/third.png")]));
    assert_eq!(
        app.send(json!(["cancel", third["id"].to_string()]))["status"],
        "aborted"
    );
    let start = Instant::now();
    assert_eq!(app.send(json!(["cancel", id]))["status"], "aborted");
    assert!(start.elapsed() < Duration::from_secs(2), "EA-LAT-ADJ-04");
    assert!(!dir.path().join(format!("originals/.partial/{id}.part")).exists(), "EA-LAT-M03-02");
    let board = app.until(|b| b["badge"]["completed"] == 2);
    assert_eq!(board["history"][1]["workId"], 2, "EA-LAT-ADJ-04");
    assert_eq!(board["running"], json!([]));
    assert_eq!(fs::read(&original).unwrap(), png);
    assert_eq!(
        fs::read_to_string(original.with_added_extension("rot")).unwrap(),
        "180"
    );
    assert_empty_stage(&dir);
    app.close();
    server.join().unwrap();
    let mut app = Session::open(&dir);
    assert_eq!(app.send(json!(["panel"]))["running"], json!([]));
    app.close();
}

#[test]
fn reject_spoofs_animation_incomplete_and_non_fixture_sources() {
    let dir = seed();
    let mut app = Session::open(&dir);
    for url in [
        "http://invalid.test/a.jpg",
        "https://cdn.donmai.us/image.jpg",
        "https://files.yande.re.attacker.invalid/1.jpg",
        "https://user@files.yande.re/1.jpg",
        "https://files.yande.re:9999/1.jpg",
        "http://127.0.0.1:3001/a.jpg",
        "http://127.0.0.1:50501/b.gif",
        "http://127.0.0.1:50501/c.zip",
    ] {
        assert!(app.send(json!(["add", "1", url]))["error"].is_string())
    }
    let mut short = image_bytes(image::ImageFormat::Png);
    let mut animated = short.clone();
    // APNG animation control with two frames, infinite play count and valid CRC.
    animated.splice(
        33..33,
        b"\x00\x00\x00\x08acTL\x00\x00\x00\x02\x00\x00\x00\x00\xf3\x8d\x93\x70"
            .iter()
            .copied(),
    );
    short.truncate(short.len() - 12);
    let (url, server) = serve(vec![
        animated,
        short,
        image_bytes(image::ImageFormat::WebP),
        b"GIF89a".to_vec(),
        b"<html>login</html>".to_vec(),
    ]);
    for i in 1..=5 {
        let add = app.send(json!(["add", i.to_string(), format!("{url}/1.png")]));
        let board = app.until(|b| b["badge"]["failed"] == 1);
        assert!(board["running"][0]["error"].is_string());
        if i == 1 {
            assert_eq!(board["running"][0]["error"], "animatable_excluded");
        }
        assert_eq!(board["history"], json!([]));
        assert_eq!(
            app.send(json!(["cancel", add["id"].to_string()]))["status"],
            "aborted"
        );
        assert_empty_stage(&dir);
    }
    app.close();
    server.join().unwrap();
}

#[test]
fn classified_names_filter_general_move_all_companions_and_sync_history() {
    let dir = seed();
    db(&dir)
        .execute_batch(
            r#"UPDATE work_source SET source='D' WHERE work_id=1;
        INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at)
        VALUES(1,'{"tags":["ZZ","AA","AA","xx","a:b"],"types":{"xx":"general"}}','D',1);"#,
        )
        .unwrap();
    let (url, server) = serve(vec![image_bytes(image::ImageFormat::WebP)]);
    let mut app = Session::open(&dir);
    let add = app.send(json!(["add", "1", format!("{url}/x.webp"), "angle=270"]));
    let original = "Studio 01/danbooru 1 AA Studio_01 ZZ a_b.webp";
    assert_eq!(add["fileRelPath"], original);
    app.until(|b| b["badge"]["completed"] == 1);
    let pkg = dir
        .path()
        .join("packages")
        .join(original)
        .with_extension("mpkg");
    fs::create_dir_all(pkg.parent().unwrap()).unwrap();
    fs::write(&pkg, b"package").unwrap();
    let moved = app.send(json!(["add", "1", "tier=3"]));
    assert_eq!(moved["fileRelPath"], original.replace('/', "/3/"));
    db(&dir)
        .execute("UPDATE artist_name SET name='CON' WHERE id=1", [])
        .unwrap();
    assert_eq!(app.send(json!(["sync"]))["renamed"], 1);
    let target = "_CON/3/danbooru 1 AA ZZ _CON a_b.webp";
    assert_eq!(
        app.send(json!(["history"]))["history"][0]["fileRelPath"],
        target
    );
    assert_eq!(app.send(json!(["sync"]))["renamed"], 0);
    assert!(!pkg.exists());
    assert_eq!(
        fs::read(
            dir.path()
                .join("packages")
                .join(target)
                .with_extension("mpkg")
        )
        .unwrap(),
        b"package"
    );
    let file = dir.path().join("originals").join(target);
    assert!(file.is_file());
    assert_eq!(
        fs::read_to_string(file.with_added_extension("rot")).unwrap(),
        "270"
    );
    app.close();
    server.join().unwrap();
}

#[test]
fn selected_pixiv_page_network_backoff_survives_restart() {
    let dir = seed();
    db(&dir)
        .execute_batch("UPDATE work_source SET source='P',image_count=3 WHERE work_id=1;")
        .unwrap();
    let listener = loopback::listen().unwrap();
    let url = format!("http://{}/x.jpg", listener.local_addr().unwrap());
    let worker = thread::spawn(move || {
        let mut first = listener.accept().unwrap().0;
        let mut buf = [0; 1024];
        assert!(first.read(&mut buf).unwrap() > 0);
        let start = Instant::now();
        write!(first,"HTTP/1.1 429 Too Many Requests\r\nRetry-After: 3\r\nContent-Length: 0\r\nConnection: close\r\n\r\n").unwrap();
        drop(first);
        let second = listener.accept().unwrap().0;
        assert!(start.elapsed() >= Duration::from_millis(2900));
        respond(second, &image_bytes(image::ImageFormat::Jpeg))
    });
    let mut app = Session::open(&dir);
    assert!(app.send(json!(["add", "161", url]))["error"].is_string());
    assert!(app.send(json!(["add", "1", url, "page=3"]))["error"].is_string());
    let task = app.send(json!(["add", "1", url, "page=2", "tier=5"]));
    assert_eq!(task["fileRelPath"], "Studio 01/5/1 p2 Studio 01.jpg");
    app.until(|b| b["running"][0]["error"] == "http_429:3");
    app.close();
    let mut app = Session::open(&dir);
    let board = app.until(|b| b["badge"]["completed"] == 1);
    assert_eq!(board["history"][0]["attempts"], 2);
    assert_eq!(board["history"][0]["pageIndex"], 2);
    app.close();
    worker.join().unwrap();
    assert_eq!(
        db(&dir)
            .query_row("SELECT count(*) FROM download_task", [], |r| r
                .get::<_, i64>(0))
            .unwrap(),
        1
    )
}

#[test]
fn smaller_static_selection_requires_dimensions_and_reverts_on_mismatch() {
    let dir = seed();
    let jpg = image_bytes(image::ImageFormat::Jpeg);
    let png = image_bytes(image::ImageFormat::Png);
    let (base, worker) = serve(vec![png.clone(), jpg.clone(), jpg.clone(), png.clone()]);
    let mut app = Session::open(&dir);
    for (id, size, h) in [(1, 33554432, 3), (2, 33554433, 3), (3, 33554433, 7)] {
        let versions = json!({"width":6,"height":h,"size":size,"alternatives":[
            {"width":6,"height":h,"size":1,"type":"sample","url":format!("{base}/preview.webp")},
            {"width":6,"height":h,"size":jpg.len(),"type":"static","url":format!("{base}/full.jpg")}
        ]});
        let task = app.send(json!([
            "add",
            id.to_string(),
            format!("{base}/full.png"),
            format!("versions={versions}")
        ]));
        assert_eq!(task["status"], "pending");
        let board = app.until(|b| b["badge"]["completed"] == id);
        let row = &board["history"][id - 1];
        assert_eq!(row["lossy"], id == 2);
        assert_eq!(row["attempts"], if id == 3 { 2 } else { 1 });
        let bytes = fs::read(
            dir.path()
                .join("originals")
                .join(row["fileRelPath"].as_str().unwrap()),
        )
        .unwrap();
        assert_eq!(&bytes, if id == 2 { &jpg } else { &png });
    }
    app.close();
    worker.join().unwrap();
}

#[test]
fn same_name_conflict_and_failed_move_preserve_complete_files() {
    let dir = seed();
    let folder = dir.path().join("originals/Studio 01");
    fs::create_dir_all(&folder).unwrap();
    let name = "yande.re 1 Studio_01.png";
    fs::write(folder.join(name), b"untouched").unwrap();
    let bytes = image_bytes(image::ImageFormat::Png);
    let (base, worker) = serve(vec![bytes.clone()]);
    let mut app = Session::open(&dir);
    let item = app.send(json!(["add", "1", format!("{base}/x.png"), "angle=90"]));
    assert_eq!(
        item["fileRelPath"],
        "Studio 01/yande.re 1 Studio_01--dup-1.png"
    );
    app.until(|b| b["badge"]["completed"] == 1);
    db(&dir)
        .execute_batch(
            "CREATE TRIGGER block BEFORE UPDATE OF rel_path ON local_file
        BEGIN SELECT RAISE(ABORT,'synthetic conflict'); END;",
        )
        .unwrap();
    assert!(app.send(json!(["add", "1", "tier=4"]))["error"].is_string());
    assert_eq!(fs::read(folder.join(name)).unwrap(), b"untouched");
    let saved = dir
        .path()
        .join("originals")
        .join(item["fileRelPath"].as_str().unwrap());
    assert_eq!(fs::read(&saved).unwrap(), bytes);
    assert_eq!(fs::read(saved.with_added_extension("rot")).unwrap(), b"90");
    assert!(!folder.join("4").join(name).exists());
    assert_eq!(
        app.send(json!(["history"]))["history"][0]["fileRelPath"],
        item["fileRelPath"]
    );
    app.close();
    worker.join().unwrap();
}

#[test]
fn source_order_content_identity_page_scoping_and_changed_version() {
    let dir = seed();
    let png = image_bytes(image::ImageFormat::Png);
    let (url, worker) = serve(vec![png.clone(), png.clone()]);
    db(&dir).execute_batch("INSERT INTO work_source(work_id,source,source_pid) VALUES(1,'P','23'),(1,'D','24');
        UPDATE work_source SET status='failed_temporary' WHERE source='Y' AND work_id=1;
        INSERT INTO work_version(work_id,source,source_pid,page_key,created_at) VALUES(1,'P','23','p0',1)").unwrap();
    let mut app = Session::open(&dir);
    let args = json!(["add", "1", format!("{url}/x.png")]);
    assert!(app.send(args.clone())["error"].is_string());
    let waiting = app.send(json!(["add", "1"]));
    assert_eq!(waiting["error"], "waiting_for_source");
    assert_eq!(app.send(json!(["panel"]))["running"][0]["attempts"], 0);
    assert_eq!(
        app.send(json!(["cancel", waiting["id"].to_string()]))["status"],
        "aborted"
    );
    db(&dir)
        .execute(
            "UPDATE work_source SET status='unavailable_confirmed' WHERE work_id=1 AND source='Y'",
            [],
        )
        .unwrap();
    assert_eq!(
        app.send(args.clone())["fileRelPath"],
        "Studio 01/23 p0 Studio 01.png"
    );
    app.until(|b| b["badge"]["completed"] == 1);
    db(&dir)
        .execute_batch(
            "INSERT INTO work_version(work_id,source,source_pid,created_at,content_key)
        SELECT 2,'Y','2',2,content_key FROM work_version WHERE work_id=1;
        INSERT INTO work_version(work_id,source,source_pid,page_key,created_at,content_key)
        VALUES(1,'P','23','p0',3,'00000000000000000000000000000000')",
        )
        .unwrap();
    assert_eq!(app.send(json!(["add", "2"]))["status"], "completed");
    let new = app.send(args);
    assert_eq!(new["status"], "pending");
    app.until(|b| b["running"][0]["error"] == "version content mismatch");
    assert_eq!(
        app.send(json!(["cancel", new["id"].to_string()]))["status"],
        "aborted"
    );
    assert_eq!(
        fs::read(dir.path().join("originals/Studio 01/23 p0 Studio 01.png")).unwrap(),
        png
    );
    assert_empty_stage(&dir);
    app.close();
    worker.join().unwrap();
}

#[test]
fn interrupted_original_restarts_from_zero() {
    let dir = seed();
    let listener = loopback::listen().unwrap();
    let url = format!("http://{}/1.png", listener.local_addr().unwrap());
    let worker = thread::spawn(move || {
        let mut slow = listener.accept().unwrap().0;
        let mut req = [0; 2048];
        assert!(slow.read(&mut req).unwrap() > 0);
        write!(
            slow,
            "HTTP/1.1 200 OK\r\nContent-Length: 300\r\n\r\nunfinished"
        )
        .unwrap();
        let mut retry = listener.accept().unwrap().0;
        let n = retry.read(&mut req).unwrap();
        let headers = String::from_utf8_lossy(&req[..n]).to_lowercase();
        assert!(!headers.contains("range:"));
        let bytes = image_bytes(image::ImageFormat::Png);
        write!(
            retry,
            "HTTP/1.1 200 OK\r\nContent-Length: {}\r\n\r\n",
            bytes.len()
        )
        .unwrap();
        retry.write_all(&bytes).unwrap();
    });
    let mut app = Session::open(&dir);
    assert_eq!(app.send(json!(["add", "1"]))["error"], "waiting_for_source");
    db(&dir)
        .execute("UPDATE work_source SET origin_url=? WHERE work_id=1", [url])
        .unwrap();
    app.until(|b| b["running"][0]["receivedBytes"] == 10);
    app.close();
    assert_empty_stage(&dir);
    let mut app = Session::open(&dir);
    let board = app.until(|b| b["badge"]["completed"] == 1);
    assert_eq!(board["history"][0]["attempts"], 2);
    app.close();
    worker.join().unwrap();
}
