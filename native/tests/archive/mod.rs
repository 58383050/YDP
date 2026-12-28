use super::*;
mod site_names;
mod tag_names;

// The path in the request receipt, the completion and the actual file must agree.
fn saved(dir: &TempDir, expected: &str) {
    let bytes = image_bytes(image::ImageFormat::Png);
    let (host, server) = serve(vec![bytes.clone()]);
    let mut app = Session::open(dir);
    let pending = app.send(json!(["add", "1", format!("{host}/file.png")]));
    assert_eq!(pending["fileRelPath"], expected, "{pending}");
    let board = app.until(|b| b["badge"]["completed"] == 1);
    server.join().unwrap();
    assert_eq!(board["running"], json!([]));
    assert_eq!(board["history"][0]["fileRelPath"], expected);
    assert_eq!(
        fs::read(dir.path().join("originals").join(expected)).unwrap(),
        bytes
    );
    app.close();
}

#[test]
fn booru_prefix_preserves_the_site_and_unclassified_tags_keep_legal_characters() {
    for (site, prefix) in [
        ("Y", "yande.re"),
        ("D", "danbooru"),
        ("S", "sakugabooru"),
        ("G", "gelbooru"),
        ("R34", "rule34"),
    ] {
        let dir = seed();
        let db = db(&dir);
        db.execute(
            "UPDATE work_source SET source=?,source_pid='731' WHERE work_id=1",
            [site],
        )
        .unwrap();
        db.execute("UPDATE artist_name SET name='artist_name' WHERE id=1", [])
            .unwrap();
        db.execute(
            r#"INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at)
            VALUES(1,'["z-2","series (ver.2)","artist_name","a+b","a+b"]',?,1)"#,
            [site],
        )
        .unwrap();
        saved(
            &dir,
            &format!("artist_name/{prefix} 731 a+b artist_name series_(ver.2) z-2.png"),
        );
    }
}

#[test]
fn utf8_limit_includes_extension_and_drops_a_whole_overflowing_tag() {
    for extra in [0, 1] {
        let dir = seed();
        let db = db(&dir);
        db.execute("UPDATE artist_name SET name='A'", []).unwrap();
        let stem = "yande.re 1 A";
        let tag = "画".repeat(70) + &"x".repeat(240 - stem.len() - 5 - 210 + extra);
        let full = format!("{stem} {tag}.png");
        assert_eq!(full.len(), 240 + extra);
        db.execute(
            "INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at)
            VALUES(1,?,'Y',1)",
            [json!([tag]).to_string()],
        )
        .unwrap();
        let expected = if extra == 0 {
            full
        } else {
            format!("{stem}.png")
        };
        saved(&dir, &format!("A/{expected}"));
    }
}

#[test]
fn overlong_artist_tag_is_omitted_without_truncating_the_folder_or_post_id() {
    let dir = seed();
    let artist = "画".repeat(80);
    db(&dir)
        .execute("UPDATE artist_name SET name=?", [&artist])
        .unwrap();
    saved(&dir, &format!("{artist}/yande.re 1.png"));
}

#[test]
fn classified_tags_are_sorted_with_the_artist_after_normalization() {
    let dir = seed();
    db(&dir).execute_batch(r#"INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at)
        VALUES(1,'{"tags":["Zulu","Alpha Beta","hidden","Alpha_Beta","Studio 01","a:b"],
        "types":{"Zulu":"character","Alpha Beta":"copyright","hidden":"general","Studio 01":"artist"}}','Y',1);"#).unwrap();
    saved(
        &dir,
        "Studio 01/yande.re 1 Alpha_Beta Studio_01 Zulu a_b.png",
    );
}

#[test]
fn image_and_artist_priorities_are_independent_when_y_is_unavailable() {
    let dir = seed();
    db(&dir).execute_batch(r#"UPDATE work_source SET status='unavailable_confirmed' WHERE work_id=1;
        INSERT INTO work_source(work_id,source,source_pid) VALUES(1,'D','420'),(1,'P','370');
        INSERT INTO artist_name(id,artist_id,name,source) VALUES(2,1,'Pixiv Name','P'),(3,1,'Dan Name','D');
        UPDATE artist SET source_names='{"p":2,"d":3}' WHERE id=1;"#).unwrap();
    saved(&dir, "Dan Name/370 p0 Dan Name.png");
}

#[test]
fn a_reserved_rotation_sidecar_and_an_existing_copy_are_both_preserved() {
    let dir = seed();
    let folder = dir.path().join("originals/Studio 01");
    fs::create_dir_all(&folder).unwrap();
    let side = folder.join("yande.re 1 Studio_01.png.rot");
    let duplicate = folder.join("yande.re 1 Studio_01--dup-1.png");
    fs::write(&side, b"180").unwrap();
    fs::write(&duplicate, b"existing file").unwrap();
    saved(&dir, "Studio 01/yande.re 1 Studio_01--dup-2.png");
    assert_eq!(fs::read(side).unwrap(), b"180");
    assert_eq!(fs::read(duplicate).unwrap(), b"existing file");
}

#[test]
fn waiting_clicks_coalesce_in_order_and_cancelled_intent_does_not_restart() {
    let dir = seed();
    let mut app = Session::open(&dir);
    let add = json!(["add", "2", "angle=90", "tier=3"]);
    let first = app.send(add.clone());
    assert_eq!(first["error"], "waiting_for_source");
    let other = app.send(json!(["add", "1"]));
    assert_eq!(app.send(add), first);
    let board = app.send(json!(["panel"]));
    let jobs = board["running"].as_array().unwrap();
    assert_eq!(jobs.len(), 2);
    assert_eq!(jobs[0]["id"], first["id"]);
    assert_eq!(jobs[0]["angle"], 90);
    assert_eq!(jobs[1]["id"], other["id"]);
    assert_eq!(
        app.send(json!(["cancel", first["id"].to_string()]))["status"],
        "aborted"
    );
    app.close();
    let mut restart = Session::open(&dir);
    assert_eq!(restart.send(json!(["panel"]))["running"], json!([jobs[1]]));
    assert_eq!(restart.send(json!(["history"]))["history"], json!([]));
    restart.close();
}

#[test]
fn temporary_primary_loss_waits_without_fetching_an_available_lower_priority_original() {
    let dir = seed();
    let listener = loopback::listen().unwrap();
    let url = format!("http://{}/p.png", listener.local_addr().unwrap());
    db(&dir)
        .execute_batch("UPDATE work_source SET status='failed_temporary' WHERE work_id=1;")
        .unwrap();
    db(&dir)
        .execute(
            "INSERT INTO work_source(work_id,source,source_pid,origin_url)
        VALUES(1,'P','822',?)",
            [url],
        )
        .unwrap();
    let mut app = Session::open(&dir);
    let task = app.send(json!(["add", "1"]));
    assert_eq!(task["error"], "waiting_for_source");
    let board = app.send(json!(["panel"]));
    assert_eq!(board["running"][0]["attempts"], 0);
    assert_eq!(board["history"], json!([]));
    assert_eq!(
        app.send(json!(["cancel", task["id"].to_string()]))["status"],
        "aborted"
    );
    app.close();
    listener.set_nonblocking(true).unwrap();
    assert_eq!(
        listener.accept().unwrap_err().kind(),
        std::io::ErrorKind::WouldBlock
    );
}

#[test]
fn deferred_download_recovers_after_restart_with_its_original_tier_and_rotation() {
    let dir = seed();
    let mut first = Session::open(&dir);
    let task = first.send(json!(["add", "1", "angle=180", "tier=4"]));
    assert_eq!(task["error"], "waiting_for_source");
    first.close();
    let bytes = image_bytes(image::ImageFormat::Png);
    let (host, server) = serve(vec![bytes.clone()]);
    db(&dir)
        .execute(
            "UPDATE work_source SET origin_url=? WHERE work_id=1",
            [format!("{host}/original.png")],
        )
        .unwrap();
    let mut second = Session::open(&dir);
    let done = second.until(|b| b["badge"]["completed"] == 1);
    server.join().unwrap();
    let path = dir
        .path()
        .join("originals/Studio 01/4/yande.re 1 Studio_01.png");
    assert_eq!(fs::read(&path).unwrap(), bytes);
    assert_eq!(fs::read(path.with_added_extension("rot")).unwrap(), b"180");
    assert_eq!(done["running"], json!([]));
    assert_eq!(done["history"][0]["angle"], 180);
    second.close();
}

#[test]
fn unknown_original_size_cannot_authorize_a_smaller_version() {
    let dir = seed();
    let bytes = image_bytes(image::ImageFormat::Png);
    let (host, server) = serve(vec![bytes.clone()]);
    let versions = json!({"width":6,"height":3,"alternatives":[
        {"width":6,"height":3,"size":24,"type":"static","url":format!("{host}/small.jpg")}
    ]});
    let mut app = Session::open(&dir);
    let task = app.send(json!([
        "add",
        "1",
        format!("{host}/original.png"),
        format!("versions={versions}")
    ]));
    assert_eq!(task["fileRelPath"], "Studio 01/yande.re 1 Studio_01.png");
    let done = app.until(|b| b["badge"]["completed"] == 1);
    assert_eq!(done["history"][0]["lossy"], false);
    assert_eq!(done["history"][0]["attempts"], 1);
    assert_eq!(
        fs::read(
            dir.path()
                .join("originals/Studio 01/yande.re 1 Studio_01.png")
        )
        .unwrap(),
        bytes
    );
    server.join().unwrap();
    app.close();
}

#[test]
fn only_smaller_static_versions_with_exact_dimensions_compete() {
    let dir = seed();
    let bytes = image_bytes(image::ImageFormat::Jpeg);
    let listener = loopback::listen().unwrap();
    let host = format!("http://{}", listener.local_addr().unwrap());
    let body = bytes.clone();
    let server = thread::spawn(move || {
        let (mut socket, _) = listener.accept().unwrap();
        socket.set_read_timeout(Some(Duration::from_secs(5))).unwrap();
        let mut lines = BufReader::new(&socket).lines();
        let request = lines.next().unwrap().unwrap();
        while !lines.next().unwrap().unwrap().is_empty() {}
        write!(
            socket,
            "HTTP/1.1 200 OK\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
            body.len()
        )
        .unwrap();
        socket.write_all(&body).unwrap();
        request
    });
    let versions = json!({"width":6,"height":3,"size":40000000,"alternatives":[
        {"width":6,"height":3,"size":30000,"type":"static","url":format!("{host}/large.webp")},
        {"width":6,"height":4,"size":200,"type":"static","url":format!("{host}/wrong.png")},
        {"width":6,"height":3,"size":100,"type":"sample","url":format!("{host}/preview.png")},
        {"width":6,"height":3,"size":bytes.len(),"type":"static","url":format!("{host}/match.jpg")}
    ]});
    let mut app = Session::open(&dir);
    let task = app.send(json!([
        "add",
        "1",
        format!("{host}/original.png"),
        format!("versions={versions}")
    ]));
    assert_eq!(task["fileRelPath"], "Studio 01/yande.re 1 Studio_01.jpg");
    let done = app.until(|b| b["badge"]["completed"] == 1);
    assert_eq!(done["history"][0]["lossy"], true);
    assert_eq!(done["history"][0]["attempts"], 1);
    let request = server.join().unwrap();
    assert!(request.starts_with("GET /match.jpg HTTP/"), "{request}");
    assert_eq!(
        fs::read(
            dir.path()
                .join("originals/Studio 01/yande.re 1 Studio_01.jpg")
        )
        .unwrap(),
        bytes
    );
    app.close();
}
