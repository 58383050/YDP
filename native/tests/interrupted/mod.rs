use super::*;

mod recovery;

fn prior(d: &TempDir, id: i64, status: &str, url: &str, attempts: i64) {
    db(d)
        .execute(
            "INSERT INTO download_task(id,artist_id,work_id,url,ext,target_rel_path,status,
        attempts,run_epoch,created_at,updated_at,source)
        VALUES(?1,1,?1,?2,'png',?3,?4,?5,1,1,1,'Y')",
            rusqlite::params![
                id,
                format!("{url}/{id}.png"),
                format!("Studio 01/{id}.png"),
                status,
                attempts
            ],
        )
        .unwrap();
}

#[test]
fn mixed_pending_and_running_restore_original_ids_and_attempt_counters() {
    let d = seed();
    let png = image_bytes(image::ImageFormat::Png);
    let (url, worker) = serve(vec![png.clone(), png.clone()]);
    prior(&d, 1, "running", &url, 2);
    prior(&d, 2, "pending", &url, 0);
    let mut app = Session::open(&d);
    let board = app.until(|b| b["badge"]["completed"] == 2);
    assert_eq!(board["running"], json!([]));
    for (index, attempts) in [3, 1].into_iter().enumerate() {
        let id = index + 1;
        assert_eq!(board["history"][index]["id"], id);
        assert_eq!(board["history"][index]["attempts"], attempts);
        assert_eq!(
            fs::read(d.path().join(format!("originals/Studio 01/{id}.png"))).unwrap(),
            png
        );
    }
    app.close();
    worker.join().unwrap();
    let mut again = Session::open(&d);
    assert_eq!(again.send(json!(["panel"]))["history"], json!([]));
    assert_eq!(
        again.send(json!(["history"]))["history"]
            .as_array()
            .unwrap()
            .len(),
        2
    );
    again.close();
}

#[test]
fn abandoned_partial_is_discarded_before_restarting_at_byte_zero() {
    let d = seed();
    let png = image_bytes(image::ImageFormat::Png);
    let (url, worker) = serve(vec![png.clone()]);
    prior(&d, 1, "running", &url, 1);
    let stage = d.path().join("originals/.partial");
    fs::create_dir_all(&stage).unwrap();
    fs::write(stage.join("1.part"), b"stale prefix").unwrap();
    let mut app = Session::open(&d);
    let board = app.until(|b| b["badge"]["completed"] == 1);
    assert_eq!(board["history"][0]["fileSize"], png.len());
    app.close();
    worker.join().unwrap();
    assert_empty_stage(&d);
    assert_eq!(
        fs::read(d.path().join("originals/Studio 01/1.png")).unwrap(),
        png
    );
}

#[test]
fn aborted_task_is_never_reactivated_by_recovery_of_a_running_peer() {
    let d = seed();
    let (url, worker) = serve(vec![image_bytes(image::ImageFormat::Png)]);
    prior(&d, 1, "aborted", &url, 1);
    prior(&d, 2, "running", &url, 1);
    let mut app = Session::open(&d);
    let board = app.until(|b| b["badge"]["completed"] == 1);
    assert_eq!(board["history"][0]["workId"], 2);
    assert_eq!(board["running"], json!([]));
    app.close();
    worker.join().unwrap();
    assert!(!d.path().join("originals/Studio 01/1.png").exists());
}

#[test]
fn restart_preserves_backoff_and_error_of_an_unrelated_failed_task() {
    let d = seed();
    let listener = loopback::listen().unwrap();
    let url = format!("http://{}", listener.local_addr().unwrap());
    let worker = thread::spawn(move || {
        let mut first = listener.accept().unwrap().0;
        let mut buf = [0; 2048];
        assert!(first.read(&mut buf).unwrap() > 0);
        first.write_all(b"HTTP/1.1 429 Too Many Requests\r\nRetry-After: 90\r\nContent-Length: 0\r\nConnection: close\r\n\r\n").unwrap();
        drop(first);
        for _ in 0..2 {
            respond(listener.accept().unwrap().0, &image_bytes(image::ImageFormat::Png));
        }
    });
    let now = || std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH).unwrap().as_millis() as i64;
    prior(&d, 1, "pending", &url, 2);
    let start = now();
    let mut app = Session::open(&d);
    app.until(|b| b["running"][0]["error"] == "http_429:90");
    app.close();
    let deadline = || db(&d).query_row(
        "SELECT updated_at FROM download_task WHERE id=1", [], |row| row.get::<_, i64>(0)
    ).unwrap();
    let due = deadline();
    assert!((start + 90_000..=now() + 90_000).contains(&due));

    prior(&d, 2, "running", &url, 1);
    let mut app = Session::open(&d);
    let board = app.until(|b| b["badge"]["completed"] == 1);
    assert_eq!(board["badge"]["failed"], 1);
    assert_eq!(board["running"][0]["attempts"], 3);
    assert_eq!(board["running"][0]["error"], "http_429:90");
    assert_eq!(board["history"][0]["id"], 2);
    assert_eq!(board["running"][0]["id"], 1);
    app.close();
    assert_eq!(deadline(), due);
    db(&d).execute("UPDATE download_task SET updated_at=? WHERE id=1", [now() - 1]).unwrap();
    let mut app = Session::open(&d);
    let board = app.until(|b| b["running"] == json!([]) && b["history"][0]["id"] == 1);
    assert_eq!(board["history"][0]["attempts"], 4);
    assert_eq!(board["history"][0]["status"], "completed");
    app.close();
    worker.join().unwrap();
}

#[test]
fn recovering_into_an_occupied_path_never_replaces_unowned_bytes() {
    let d = seed();
    let (url, worker) = serve(vec![image_bytes(image::ImageFormat::Png)]);
    prior(&d, 1, "running", &url, 1);
    let folder = d.path().join("originals/Studio 01");
    fs::create_dir_all(&folder).unwrap();
    fs::write(folder.join("1.png"), b"external").unwrap();
    let mut app = Session::open(&d);
    let board = app.until(|b| b["badge"]["failed"] == 1);
    assert_eq!(board["running"][0]["error"], "archive conflict");
    assert_eq!(board["history"], json!([]));
    app.close();
    worker.join().unwrap();
    assert_eq!(fs::read(folder.join("1.png")).unwrap(), b"external");
}
