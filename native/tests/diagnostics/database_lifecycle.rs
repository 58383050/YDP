use crate::*;
use r275_lab::storage::Writer;

#[test]
fn clean_exit_is_single_use_and_offline_check_violations_fail_closed() -> Result<()> {
    let temp = sample()?;
    let path = temp.path().join("sample.db");
    let marker = temp.path().join("sample.db.clean");
    let writer = Writer::open_desktop(&path)?;
    writer.submit(false, |db| {
        db.execute_batch("CREATE TABLE positive(n INTEGER CHECK(n>0))")?;
        Ok(())
    })?.recv()??;
    writer.drain(Duration::from_secs(5))?;
    writer.shutdown()?;
    assert!(marker.is_file());
    let second = Writer::open_desktop(&path)?;
    assert!(!marker.exists());
    second.shutdown()?;
    assert!(!marker.exists(), "unconfirmed shutdown was certified");
    let third = Writer::open_desktop(&path)?;
    third.drain(Duration::from_secs(5))?;
    third.shutdown()?;
    assert!(marker.is_file());
    Connection::open(&path)?.execute_batch(
        "PRAGMA ignore_check_constraints=ON; INSERT INTO positive VALUES(-1)")?;
    let err = Writer::open_desktop(&path).err().ok_or("invalid file accepted")?;
    assert!(err.to_string().contains("quick_check"), "{err}");
    assert!(!marker.exists());
    Ok(())
}

#[test]
fn idle_checkpoint_reclaims_oversize_log_after_reader_releases() -> Result<()> {
    let temp = sample()?;
    let path = temp.path().join("sample.db");
    let wal = temp.path().join("sample.db-wal");
    let writer = Writer::open_desktop(&path)?;
    let reader = Connection::open(&path)?;
    reader.execute_batch("BEGIN; SELECT count(*) FROM artist;")?;
    writer.submit(false, |db| {
        db.execute_batch("CREATE TABLE payload(data BLOB);
            INSERT INTO payload VALUES(zeroblob(68157440))")?;
        Ok(())
    })?.recv()??;
    thread::sleep(Duration::from_millis(1200));
    assert!(wal.metadata()?.len() > 64 << 20);
    reader.execute_batch("COMMIT")?;
    let start = std::time::Instant::now();
    while wal.metadata()?.len() > 0 {
        assert!(start.elapsed() < Duration::from_secs(10), "idle WAL never truncated");
        thread::sleep(Duration::from_millis(100));
    }
    assert_eq!(reader.query_row("SELECT length(data) FROM payload", [], |r| r.get::<_,i64>(0))?, 68157440);
    writer.shutdown()
}

#[test]
fn original_is_decoded_and_published_without_an_open_file_handle() -> Result<()> {
    use std::{io::Cursor, os::windows::fs::OpenOptionsExt};
    let temp = tempfile::tempdir()?;
    let command = || {
        let mut process = Command::new(env!("CARGO_BIN_EXE_r275-lab"));
        process.current_dir(temp.path());
        process
    };
    let seed = command().arg("seed")
        .arg(Path::new(env!("CARGO_MANIFEST_DIR")).join("../src/server/db/migrations"))
        .output()?;
    assert!(seed.status.success(), "{}", String::from_utf8_lossy(&seed.stderr));
    let listener = loopback::listen()?;
    let url = format!("http://{}/original.png", listener.local_addr()?);
    let mut bytes = Cursor::new(Vec::new());
    image::RgbImage::from_pixel(8, 6, image::Rgb([12, 34, 56]))
        .write_to(&mut bytes, image::ImageFormat::Png)?;
    let body = bytes.into_inner();
    let server = thread::spawn(move || -> Result<Vec<u8>> {
        let (mut socket, _) = listener.accept()?;
        socket.set_read_timeout(Some(Duration::from_secs(5)))?;
        let mut request = BufReader::new(&socket).lines();
        assert!(request.next().unwrap()?.starts_with("GET /original.png "));
        for header in request {
            if header?.is_empty() { break; }
        }
        write!(socket, "HTTP/1.1 200 OK\r\nContent-Length: {}\r\nConnection: close\r\n\r\n", body.len())?;
        for chunk in body.chunks(7) {
            socket.write_all(chunk)?;
        }
        Ok(body)
    });
    let mut app = command().args(["download","serve"]).stdin(std::process::Stdio::piped())
        .stdout(std::process::Stdio::piped()).spawn()?;
    let mut input = app.stdin.take().unwrap();
    let mut output = BufReader::new(app.stdout.take().unwrap()).lines();
    let mut send = |args: Value| -> Result<Value> {
        writeln!(input, "{args}")?;
        Ok(serde_json::from_str(&output.next().ok_or("missing response")??)?)
    };
    let receipt = send(serde_json::json!(["add","1",url]))?;
    assert_eq!(receipt["status"], "pending");
    let start = std::time::Instant::now();
    let row = loop {
        let board = send(serde_json::json!(["panel"]))?;
        if let Some(row) = board["history"].as_array().and_then(|v| v.first()) {
            break row.clone();
        }
        assert!(start.elapsed() < Duration::from_secs(10), "{board}");
        thread::sleep(Duration::from_millis(20));
    };
    assert_eq!(row["id"], receipt["id"]);
    assert_eq!(row["status"], "completed", "{row}");
    let path = temp.path().join("originals").join(row["fileRelPath"].as_str().unwrap());
    let mut file = fs::OpenOptions::new().read(true).share_mode(0).open(path)?;
    let mut published = Vec::new();
    std::io::Read::read_to_end(&mut file, &mut published)?;
    drop(file);
    assert_eq!(published, server.join().unwrap()?);
    drop(input);
    assert!(app.wait()?.success());
    Ok(())
}
