use super::*;
use std::net::TcpListener;

fn source(d: &TempDir, status: &str, attempts: i64) -> TcpListener {
    let server = loopback::listen().unwrap();
    let url = format!("http://{}", server.local_addr().unwrap());
    prior(d, 1, status, &url, attempts);
    server
}

fn transfer(server: &TcpListener, work: i64, bytes: &[u8], length: usize) {
    server.set_nonblocking(true).unwrap();
    let start = Instant::now();
    let mut socket = loop {
        match server.accept() {
            Ok((socket, _)) => break socket,
            Err(e) if e.kind() == std::io::ErrorKind::WouldBlock => {
                assert!(
                    start.elapsed() < Duration::from_secs(10),
                    "no automatic GET"
                );
                thread::sleep(Duration::from_millis(10));
            }
            Err(e) => panic!("{e}"),
        }
    };
    // Windows can inherit the listener's nonblocking mode before GET arrives.
    socket.set_nonblocking(false).unwrap();
    socket
        .set_read_timeout(Some(Duration::from_secs(5)))
        .unwrap();
    let mut lines = BufReader::new(&socket).lines();
    let request = lines.next().unwrap().unwrap();
    assert_eq!(
        request.split_whitespace().take(2).collect::<Vec<_>>(),
        ["GET", &format!("/{work}.png")]
    );
    for line in lines {
        let field = line.unwrap();
        if field.is_empty() {
            break;
        }
        let name = field.split_once(':').unwrap().0.to_ascii_lowercase();
        assert!(!matches!(name.as_str(), "range" | "if-range"), "{field}");
    }
    write!(
        socket,
        "HTTP/1.1 200 OK\r\nContent-Length: {length}\r\nConnection: close\r\n\r\n"
    )
    .unwrap();
    socket.write_all(bytes).unwrap();
}

fn complete(d: &TempDir, mut app: Session, server: &TcpListener, attempts: i64) {
    let png = image_bytes(image::ImageFormat::Png);
    transfer(server, 1, &png, png.len());
    let board = app.until(|b| b["badge"]["completed"] == 1);
    assert_eq!(board["running"], json!([]));
    let entry = &board["history"][0];
    assert_eq!(entry["id"], 1);
    assert_eq!(entry["attempts"], attempts);
    assert_eq!(entry["fileSize"], png.len());
    app.close();
    assert_empty_stage(d);
    assert_eq!(
        fs::read(d.path().join("originals/Studio 01/1.png")).unwrap(),
        png
    );
    let mut again = Session::open(d);
    assert_eq!(again.send(json!(["panel"]))["running"], json!([]));
    assert_eq!(again.send(json!(["history"]))["history"], board["history"]);
    again.close();
    assert_eq!(
        server.accept().unwrap_err().kind(),
        std::io::ErrorKind::WouldBlock
    );
}

#[test]
fn short_response_is_retried_without_a_range_or_a_second_user_action() {
    let d = seed();
    let server = source(&d, "pending", 0);
    let mut app = Session::open(&d);
    app.send(json!(["panel"]));
    let png = image_bytes(image::ImageFormat::Png);
    transfer(&server, 1, &png[..24], png.len());
    let failed = app.until(|b| b["badge"]["failed"] == 1);
    assert_eq!(failed["running"][0]["attempts"], 1);
    assert_eq!(failed["history"], json!([]));
    assert!(!d.path().join("originals/Studio 01/1.png").exists());
    complete(&d, app, &server, 2);
}

#[test]
fn expired_network_backoff_fetches_the_full_file_on_startup() {
    let d = seed();
    let server = source(&d, "failed", 5);
    db(&d)
        .execute_batch("UPDATE download_task SET last_error='network_down' WHERE id=1")
        .unwrap();
    let mut app = Session::open(&d);
    app.send(json!(["panel"]));
    complete(&d, app, &server, 6);
}

#[test]
fn interrupted_full_length_staging_file_is_not_a_completion_or_a_resume_offset() {
    let d = seed();
    let server = source(&d, "running", 1);
    let stage = d.path().join("originals/.partial");
    fs::create_dir_all(&stage).unwrap();
    let size = image_bytes(image::ImageFormat::Png).len();
    fs::write(stage.join("1.part"), vec![0; size]).unwrap();
    let mut app = Session::open(&d);
    app.send(json!(["panel"]));
    complete(&d, app, &server, 2);
}

#[test]
fn network_backoff_survives_panel_polling_and_reopening_without_another_get() {
    let d = seed();
    let server = source(&d, "failed", 3);
    server.set_nonblocking(true).unwrap();
    db(&d).execute_batch(
        "UPDATE download_task SET last_error='network_down',updated_at=4102444800000 WHERE id=1"
    ).unwrap();
    for _ in 0..2 {
        let mut app = Session::open(&d);
        for _ in 0..5 {
            let panel = app.send(json!(["panel"]));
            assert_eq!(panel["badge"]["failed"], 1);
            assert_eq!(panel["running"][0]["attempts"], 3);
            assert_eq!(panel["running"][0]["error"], "network_down");
        }
        app.close();
        assert_eq!(
            server.accept().unwrap_err().kind(),
            std::io::ErrorKind::WouldBlock
        );
    }
}

#[test]
fn restart_only_fetches_the_unfinished_peer_and_preserves_the_first_receipt() {
    let d = seed();
    let server = source(&d, "pending", 0);
    let png = image_bytes(image::ImageFormat::Png);
    let mut first = Session::open(&d);
    transfer(&server, 1, &png, png.len());
    let done = first.until(|b| b["badge"]["completed"] == 1);
    first.close();

    prior(
        &d,
        2,
        "running",
        &format!("http://{}", server.local_addr().unwrap()),
        2,
    );
    let mut second = Session::open(&d);
    transfer(&server, 2, &png, png.len());
    let current = second.until(|b| b["badge"]["completed"] == 1);
    assert_eq!(current["history"][0]["id"], 2);
    assert_eq!(current["history"][0]["attempts"], 3);
    let all = second.send(json!(["history"]));
    assert_eq!(all["history"].as_array().unwrap().len(), 2);
    assert_eq!(all["history"][0], done["history"][0]);
    second.close();
    assert_eq!(
        server.accept().unwrap_err().kind(),
        std::io::ErrorKind::WouldBlock
    );
    assert_eq!(
        fs::read(d.path().join("originals/Studio 01/1.png")).unwrap(),
        png
    );
}
