use super::*;
#[path = "../contracts/transport.rs"]
mod transport;

fn pixiv() -> TempDir {
    let dir = seed();
    db(&dir)
        .execute(
            "UPDATE work_source SET source='P',image_count=3 WHERE work_id=1",
            [],
        )
        .unwrap();
    dir
}

#[test]
fn only_clicked_page_is_written_and_rotation_never_changes_its_bytes() {
    let dir = pixiv();
    let bytes = image_bytes(image::ImageFormat::Png);
    let (host, server) = serve(vec![bytes.clone()]);
    let mut app = Session::open(&dir);
    let task = app.send(json!([
        "add",
        "1",
        format!("{host}/p2.png"),
        "page=2",
        "angle=270",
        "tier=4"
    ]));
    let panel = app.until(|v| v["badge"]["completed"] == 1);
    server.join().unwrap();
    assert_eq!(panel["running"], json!([]));
    let row = &panel["history"][0];
    assert_eq!(row["id"], task["id"]);
    assert_eq!(row["pageIndex"], 2);
    assert_eq!(row["source"], "P");
    assert_eq!(row["lossy"], false);
    assert_eq!(row["fileRelPath"], "Studio 01/4/1 p2 Studio 01.png");
    let path = dir.path().join("originals/Studio 01/4/1 p2 Studio 01.png");
    assert_eq!(fs::read(&path).unwrap(), bytes);
    assert_eq!(
        fs::read_to_string(path.with_added_extension("rot")).unwrap(),
        "270"
    );
    assert_eq!(fs::read_dir(path.parent().unwrap()).unwrap().count(), 2);
    app.close();
    let mut restarted = Session::open(&dir);
    assert_eq!(restarted.send(json!(["panel"]))["history"], json!([]));
    let saved = restarted.send(json!(["history"]));
    assert_eq!(saved["history"].as_array().unwrap().len(), 1);
    assert_eq!(saved["history"][0]["pageIndex"], 2);
    assert_eq!(saved["history"][0]["present"], true);
    restarted.close();
}

#[test]
fn page_zero_address_cannot_be_used_as_a_sibling_original() {
    let dir = pixiv();
    let socket = loopback::listen().unwrap();
    let origin = format!("http://{}/p0.png", socket.local_addr().unwrap());
    db(&dir)
        .execute(
            "UPDATE work_source SET origin_url=? WHERE work_id=1",
            [&origin],
        )
        .unwrap();
    let mut app = Session::open(&dir);
    for args in [
        json!(["add", "1", "page=1"]),
        json!(["add", "1", origin, "page=2"]),
    ] {
        assert_eq!(app.send(args)["error"], "explicit page URL required");
    }
    assert_eq!(app.send(json!(["panel"]))["running"], json!([]));
    app.close();
    socket.set_nonblocking(true).unwrap();
    assert_eq!(
        socket.accept().unwrap_err().kind(),
        std::io::ErrorKind::WouldBlock
    );
}

#[test]
fn invalid_pages_and_batch_requests_never_create_tasks() {
    let dir = pixiv();
    let mut app = Session::open(&dir);
    for args in [
        json!(["add", "1", "page=3"]),
        json!(["add", "1", "page=-1"]),
        json!(["add", "2", "page=1"]),
        json!(["add", "1,2"]),
        json!(["add", "161"]),
    ] {
        assert!(app.send(args.clone())["error"].is_string(), "{args}");
    }
    assert_eq!(app.send(json!(["panel"]))["running"], json!([]));
    assert_eq!(app.send(json!(["history"]))["history"], json!([]));
    app.close();
}

#[test]
fn repeated_click_coalesces_but_canceling_p1_keeps_p0_waiting_across_restart() {
    let dir = pixiv();
    let listener = loopback::listen().unwrap();
    let url = format!("http://{}/p1.png", listener.local_addr().unwrap());
    let mut app = Session::open(&dir);
    let waiting = app.send(json!(["add", "1", "page=0", "angle=90"]));
    assert_eq!(waiting["error"], "waiting_for_source");
    let args = json!(["add", "1", url, "page=1"]);
    let first = app.send(args.clone());
    let id = first["id"].as_i64().unwrap();
    assert_eq!(app.send(args)["id"], id);
    let panel = app.send(json!(["panel"]));
    assert_eq!(panel["badge"]["running"], 2);
    assert_eq!(panel["running"][0]["pageIndex"], 1);
    assert_eq!(
        app.send(json!(["cancel", id.to_string()]))["status"],
        "aborted"
    );
    app.close();
    let mut restarted = Session::open(&dir);
    let panel = restarted.send(json!(["panel"]));
    assert_eq!(panel["running"].as_array().unwrap().len(), 1);
    let row = &panel["running"][0];
    assert_eq!(row["id"], waiting["id"]);
    assert_eq!(row["pageIndex"], 0);
    assert_eq!(row["angle"], 90);
    assert_eq!(row["error"], "waiting_for_source");
    restarted.close();
}

#[test]
fn corrupt_page_does_not_block_or_replace_a_good_sibling() {
    let dir = pixiv();
    let png = image_bytes(image::ImageFormat::Png);
    let (bad, failed) = serve(vec![b"not an image".to_vec()]);
    let (good, completed) = serve(vec![png.clone()]);
    let mut app = Session::open(&dir);
    let broken = app.send(json!(["add", "1", format!("{bad}/p1.png"), "page=1"]));
    let valid = json!(["add", "1", format!("{good}/p2.png"), "page=2"]);
    let accepted = app.send(valid.clone());
    assert_ne!(broken["id"], accepted["id"]);
    let panel = app.until(|v| v["badge"]["failed"] == 1 && v["badge"]["completed"] == 1);
    completed.join().unwrap();
    failed.join().unwrap();
    assert_eq!(panel["running"][0]["pageIndex"], 1);
    assert_eq!(panel["history"][0]["pageIndex"], 2);
    assert!(
        !dir.path()
            .join("originals/Studio 01/1 p1 Studio 01.png")
            .exists()
    );
    assert_eq!(app.send(valid)["id"], accepted["id"]);
    assert_eq!(
        fs::read(dir.path().join("originals/Studio 01/1 p2 Studio 01.png")).unwrap(),
        png
    );
    app.close();
}

#[test]
fn deleting_one_saved_page_only_marks_that_history_entry_missing() {
    let dir = pixiv();
    let mut app = Session::open(&dir);
    for (page, format, ext) in [
        (0, image::ImageFormat::Png, "png"),
        (1, image::ImageFormat::Jpeg, "jpg"),
    ] {
        let (host, server) = serve(vec![image_bytes(format)]);
        app.send(json!([
            "add",
            "1",
            format!("{host}/p{page}.{ext}"),
            format!("page={page}")
        ]));
        app.until(|v| v["badge"]["completed"] == page + 1);
        server.join().unwrap();
    }
    let root = dir.path().join("originals/Studio 01");
    fs::remove_file(root.join("1 p0 Studio 01.png")).unwrap();
    assert_eq!(app.send(json!(["sync"]))["missing"], 1);
    app.close();
    let mut app = Session::open(&dir);
    let records = app.send(json!(["history"]));
    let rows = records["history"].as_array().unwrap();
    assert_eq!(rows.len(), 2);
    for (page, row) in rows.iter().enumerate() {
        assert_eq!(row["pageIndex"], page);
        assert_eq!(row["present"], page == 1);
    }
    app.close();
}

// F127:52,171. Fixed 6x3 PNG with an independently computed content identifier.
fn digest_download(page: usize, alternate: bool) {
    let dir = pixiv();
    let png = vec![
        137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82,0,0,0,6,0,0,0,3,8,2,0,0,0,
        63,99,233,172,0,0,0,17,73,68,65,84,120,156,99,96,100,98,70,67,12,68,9,1,0,
        12,27,0,109,12,164,149,198,0,0,0,0,73,69,78,68,174,66,96,130,
    ];
    db(&dir).execute_batch("INSERT INTO work_version(work_id,source,source_pid,page_key,created_at)
        VALUES(1,'P','1','p0',1),(1,'P','1','p1',1),(1,'P','1','p2',1),
              (1,'P','1','p1',2)").unwrap();
    let sibling = format!("p{}", (page + 1) % 3);
    let old = "00112233445566778899aabbccddeeff";
    db(&dir).execute("UPDATE work_version SET content_key=? WHERE page_key=? AND created_at=1",
        (old, &sibling)).unwrap();
    let jpeg = image_bytes(image::ImageFormat::Jpeg);
    let bytes = if alternate { jpeg.clone() } else { png.clone() };
    let paths = transport::observe(
        move |_, path| match path {
            "/full.jpg" => (200, jpeg.clone()),
            "/full.png" => (200, png.clone()),
            _ => (404, vec![]),
        },
        |port| {
            let host = format!("http://127.0.0.1:{port}");
            let mut app = Session::open(&dir);
            let mut args = vec!["add".to_string(), "1".into(), format!("{host}/full.png"), format!("page={page}")];
            if alternate {
                let versions = json!({"width":6,"height":3,"size":33554433,"alternatives":[
                    {"width":6,"height":3,"size":bytes.len(),"type":"static","url":format!("{host}/full.jpg")}
                ]});
                args.push(format!("versions={versions}"));
            }
            assert_eq!(app.send(json!(args))["status"], "pending");
            let panel = app.until(|v| v["badge"]["completed"] == 1);
            let row = &panel["history"][0];
            assert_eq!(row["lossy"], alternate);
            assert_eq!(row["pageIndex"], page);
            let file = dir.path().join("originals").join(row["fileRelPath"].as_str().unwrap());
            assert_eq!(fs::read(file).unwrap(), bytes);
            app.close();
        },
    );
    let expected = if alternate { "/full.jpg" } else { "/full.png" };
    assert_eq!(paths, [expected]);
    let con = db(&dir);
    let mut rows = con.prepare("SELECT page_key,created_at,content_key FROM work_version
        WHERE work_id=1 AND source='P' AND content_key IS NOT NULL").unwrap();
    let mut keys = rows.query_map([], |r| Ok((r.get::<_,String>(0)?,r.get::<_,i64>(1)?,
        r.get::<_,String>(2)?))).unwrap().collect::<rusqlite::Result<Vec<_>>>().unwrap();
    let prior = keys.iter().position(|k| *k == (sibling.clone(), 1, old.to_owned())).unwrap();
    keys.remove(prior);
    if alternate {
        assert!(keys.is_empty(), "{keys:?}");
    } else {
        assert_eq!(keys, [(format!("p{page}"), if page == 1 { 2 } else { 1 },
            "719f717b398c03cce5c9fce90024b92e".to_owned())]);
    }
}

#[test]
fn original_digest_belongs_only_to_the_latest_clicked_page_version() {
    for page in 0..3 {
        digest_download(page, false);
    }
    let dir = pixiv();
    db(&dir).execute_batch("INSERT INTO work_version(work_id,source,source_pid,page_key,created_at)
        VALUES(1,'P','1','p1',1),(1,'P','1','p1',2)").unwrap();
    let (host, server) = serve(vec![b"not an image".to_vec()]);
    let mut app = Session::open(&dir);
    assert_eq!(app.send(json!(["add","1",format!("{host}/p1.png"),"page=1"]))["status"], "pending");
    app.until(|v| v["badge"]["failed"] == 1);
    server.join().unwrap();
    app.close();
    let missing: i64 = db(&dir).query_row("SELECT count(*) FROM work_version
        WHERE work_id=1 AND page_key='p1' AND content_key IS NULL", [], |r| r.get(0)).unwrap();
    assert_eq!(missing, 2);
}

#[test]
fn a_completed_lossy_download_cannot_supply_an_original_digest() {
    digest_download(1, true);
}
