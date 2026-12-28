use super::*;

fn begin_partial(app: &mut Session, size: usize, prefix: &str) -> (Value, TcpStream) {
    let listener = loopback::listen().unwrap();
    let uri = format!("http://{}/partial.png", listener.local_addr().unwrap());
    let task = app.send(json!(["add", "5", uri]));
    assert_eq!(task["status"], "pending");
    listener.set_nonblocking(true).unwrap();
    let start = Instant::now();
    let mut socket = loop {
        match listener.accept() {
            Ok((socket, _)) => break socket,
            Err(e)
                if e.kind() == std::io::ErrorKind::WouldBlock
                    && start.elapsed() < Duration::from_secs(10) =>
            {
                thread::sleep(Duration::from_millis(5))
            }
            Err(e) => panic!("download request missing: {e}"),
        }
    };
    socket.set_nonblocking(false).unwrap();
    socket
        .set_read_timeout(Some(Duration::from_secs(5)))
        .unwrap();
    let mut request = BufReader::new(&socket).lines();
    assert!(
        request
            .next()
            .unwrap()
            .unwrap()
            .starts_with("GET /partial.png ")
    );
    for line in request {
        if line.unwrap().is_empty() {
            break;
        }
    }
    write!(
        socket,
        "HTTP/1.1 200 OK\r\nContent-Length: {size}\r\nConnection: close\r\n\r\n{prefix}"
    )
    .unwrap();
    (task, socket)
}

fn complete(dir: &TempDir, app: &mut Session, id: &str) -> (Value, std::path::PathBuf) {
    let bytes = image_bytes(image::ImageFormat::Png);
    let (host, server) = serve(vec![bytes.clone()]);
    let task = app.send(json!(["add", id, format!("{host}/source.png")]));
    let board = app.until(|b| {
        b["history"]
            .as_array()
            .unwrap()
            .iter()
            .any(|t| t["id"] == task["id"])
    });
    server.join().unwrap();
    let path = dir
        .path()
        .join("originals")
        .join(task["fileRelPath"].as_str().unwrap());
    assert_eq!(fs::read(&path).unwrap(), bytes);
    (board, path)
}

#[test]
fn completing_a_task_moves_it_once_and_leaves_unresolved_work_alone() {
    let dir = seed();
    let mut app = Session::open(&dir);
    app.send(json!(["add", "7"]));
    let (board, _) = complete(&dir, &mut app, "2");
    assert_eq!(
        board["badge"],
        json!({"running":1,"failed":0,"completed":1})
    );
    assert_eq!(board["running"][0]["workId"], 7);
    assert_eq!(board["history"][0]["workId"], 2);
    assert_eq!(board["history"][0]["present"], true);
    assert_eq!(app.send(json!(["panel"])), board);
    app.close();
}

#[test]
fn new_session_history_contains_only_new_completions_while_management_keeps_both() {
    let dir = seed();
    let mut app = Session::open(&dir);
    let (_, path) = complete(&dir, &mut app, "4");
    app.close();
    let mut app = Session::open(&dir);
    let (board, _) = complete(&dir, &mut app, "5");
    assert_eq!(board["badge"]["completed"], 1);
    assert_eq!(board["history"][0]["workId"], 5);
    let saved = app.send(json!(["history"]));
    assert_eq!(saved["badge"]["completed"], 2);
    assert_eq!(saved["history"][0]["workId"], 4);
    assert_eq!(saved["history"][1]["workId"], 5);
    assert!(path.is_file());
    app.close();
}

#[test]
fn synchronizing_an_external_deletion_marks_the_receipt_without_requeuing() {
    let dir = seed();
    let mut app = Session::open(&dir);
    let (before, path) = complete(&dir, &mut app, "3");
    fs::remove_file(&path).unwrap();
    assert_eq!(app.send(json!(["sync"]))["missing"], 1);
    let after = app.send(json!(["panel"]));
    assert_eq!(after["history"][0]["id"], before["history"][0]["id"]);
    assert_eq!(after["history"][0]["present"], false);
    assert_eq!(after["running"], json!([]));
    assert!(!path.exists());
    app.close();
}

#[test]
fn restoring_the_same_file_externally_clears_the_missing_state_without_a_new_task() {
    let dir = seed();
    let mut app = Session::open(&dir);
    let (before, path) = complete(&dir, &mut app, "3");
    let bytes = fs::read(&path).unwrap();
    fs::remove_file(&path).unwrap();
    assert_eq!(app.send(json!(["sync"]))["missing"], 1);
    fs::write(&path, bytes).unwrap();
    assert_eq!(app.send(json!(["sync"]))["missing"], 0);
    assert_eq!(app.send(json!(["panel"])), before);
    app.close();
}

#[test]
fn an_existing_nonempty_user_file_is_not_repaired_or_replaced_on_refresh() {
    let dir = seed();
    let mut app = Session::open(&dir);
    let (_, path) = complete(&dir, &mut app, "6");
    fs::write(&path, b"externally changed").unwrap();
    assert_eq!(app.send(json!(["sync"]))["missing"], 0);
    assert_eq!(app.send(json!(["add", "6"]))["status"], "completed");
    assert_eq!(fs::read(&path).unwrap(), b"externally changed");
    assert_eq!(app.send(json!(["panel"]))["badge"]["completed"], 1);
    app.close();
}

#[test]
fn clicking_a_previous_success_skips_transfer_and_does_not_claim_new_credit() {
    let dir = seed();
    let mut app = Session::open(&dir);
    let (before, path) = complete(&dir, &mut app, "9");
    app.close();
    let mut app = Session::open(&dir);
    let listener = loopback::listen().unwrap();
    let url = format!("http://{}/duplicate.png", listener.local_addr().unwrap());
    let existing = app.send(json!(["add", "9", url]));
    assert_eq!(existing["status"], "completed");
    assert_eq!(existing["id"], before["history"][0]["id"]);
    assert_eq!(app.send(json!(["panel"]))["history"], json!([]));
    app.close();
    listener.set_nonblocking(true).unwrap();
    assert_eq!(
        listener.accept().unwrap_err().kind(),
        std::io::ErrorKind::WouldBlock
    );
    assert_eq!(
        fs::read(path).unwrap(),
        image_bytes(image::ImageFormat::Png)
    );
}

#[test]
fn exact_cross_site_content_reuses_one_owned_file_without_duplicating_history() {
    fn file_count(dir: &Path) -> usize {
        fs::read_dir(dir)
            .unwrap()
            .map(|entry| {
                let entry = entry.unwrap();
                if entry.file_type().unwrap().is_dir() {
                    file_count(&entry.path())
                } else {
                    1
                }
            })
            .sum()
    }

    let dir = seed();
    let mut app = Session::open(&dir);
    let (before, path) = complete(&dir, &mut app, "3");
    let receipt = before["history"][0]["id"].as_i64().unwrap();
    db(&dir)
        .execute_batch(
            "UPDATE work_source SET source='D' WHERE work_id=4;
        INSERT INTO work_version(work_id,source,source_pid,created_at,content_key)
        SELECT 4,'D','4',1,content_key FROM local_file WHERE owned=1;",
        )
        .unwrap();
    let other = app.send(json!(["add", "4"]));
    assert_eq!(other["status"], "completed");
    assert_eq!(
        dir.path()
            .join("originals")
            .join(other["fileRelPath"].as_str().unwrap()),
        path
    );
    assert_eq!(other["id"], receipt);
    let board = app.send(json!(["history"]));
    assert_eq!(board["badge"]["completed"], 1);
    assert_eq!(board["history"].as_array().unwrap().len(), 1);
    assert_eq!(board["history"][0]["id"], receipt);
    assert_eq!(board["history"][0]["present"], true);
    app.close();
    assert!(path.is_file());
    assert_eq!(file_count(&dir.path().join("originals")), 1);
}

#[test]
fn similar_but_unverified_members_do_not_share_completed_state() {
    let dir = seed();
    let mut app = Session::open(&dir);
    complete(&dir, &mut app, "1");
    assert_eq!(app.send(json!(["add", "2"]))["error"], "waiting_for_source");
    let board = app.send(json!(["panel"]));
    assert_eq!(board["history"][0]["workId"], 1);
    assert_eq!(board["running"][0]["workId"], 2);
    app.close();
}

#[test]
fn invalid_rotation_and_tier_do_not_mutate_a_queued_intent() {
    let dir = seed();
    let mut app = Session::open(&dir);
    app.send(json!(["add", "1", "angle=90", "tier=3"]));
    let before = app.send(json!(["panel"]));
    for invalid in ["angle=-90", "angle=45", "tier=1", "tier=6"] {
        assert!(app.send(json!(["add", "1", invalid]))["error"].is_string());
    }
    assert_eq!(app.send(json!(["panel"])), before);
    app.close();
}

#[test]
fn stale_stop_and_retry_commands_cannot_create_or_cancel_a_neighbor() {
    let dir = seed();
    let mut app = Session::open(&dir);
    app.send(json!(["add", "6"]));
    let before = app.send(json!(["panel"]));
    for args in [
        json!(["cancel", "-7"]),
        json!(["cancel", "7"]),
        json!(["retry", "7"]),
    ] {
        assert!(app.send(args)["error"].is_string());
    }
    assert_eq!(app.send(json!(["panel"])), before);
    app.close();
}

#[test]
fn a_truncated_stream_never_publishes_the_prefix_or_a_success_receipt() {
    let dir = seed();
    let mut app = Session::open(&dir);
    let (task, socket) = begin_partial(&mut app, 4096, "short");
    drop(socket);
    let board = app.until(|b| b["badge"]["failed"] == 1);
    assert_eq!(board["history"], json!([]));
    assert_eq!(board["running"][0]["error"], "download_incomplete");
    assert!(
        !dir.path()
            .join("originals")
            .join(task["fileRelPath"].as_str().unwrap())
            .exists()
    );
    app.close();
    assert_empty_stage(&dir);
}

#[test]
fn a_stalled_partial_transfer_reports_progress_while_another_original_finishes() {
    let dir = seed();
    let mut app = Session::open(&dir);
    let (first, _slow) = begin_partial(&mut app, 2048, "prefix");
    let active = app.until(|b| b["running"][0]["receivedBytes"] == 6);
    assert_eq!(active["running"][0]["totalBytes"], 2048);
    let (board, path) = complete(&dir, &mut app, "6");
    assert_eq!(board["running"][0]["id"], first["id"]);
    assert_eq!(board["running"][0]["status"], "running");
    assert_eq!(
        app.send(json!(["cancel", first["id"].to_string()]))["status"],
        "aborted"
    );
    assert_eq!(app.send(json!(["panel"]))["running"], json!([]));
    app.close();
    assert!(path.exists());
    assert_empty_stage(&dir);
}
