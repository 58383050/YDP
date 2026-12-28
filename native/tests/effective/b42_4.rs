use super::fixtures::{cli as reply, command, db, frame, json, sample, Value};
use std::{
    fs,
    io::{BufRead, BufReader, Read, Write},
    sync::mpsc,
    thread,
    time::Duration,
};

// Record extra requests too. Stop on driver exit even if the product sends none.
fn exchange(body: &[u8], drive: impl FnOnce(u16)) -> Vec<(String, Vec<u8>)> {
    let listener = crate::loopback::listen().unwrap();
    let port = listener.local_addr().unwrap().port();
    listener.set_nonblocking(true).unwrap();
    thread::scope(|scope| {
        let (end, stop) = mpsc::channel::<()>();
        let worker = scope.spawn(move || {
            let mut calls = Vec::new();
            loop {
                let mut socket = match listener.accept() {
                    Ok((s, _)) => s,
                    Err(e) if e.kind() == std::io::ErrorKind::WouldBlock => {
                        if !matches!(stop.recv_timeout(Duration::from_millis(3)),
                            Err(mpsc::RecvTimeoutError::Timeout)) {
                            return calls;
                        }
                        continue;
                    }
                    Err(e) => panic!("{e}"),
                };
                socket.set_nonblocking(false).unwrap();
                socket.set_read_timeout(Some(Duration::from_secs(5))).unwrap();
                let mut input = BufReader::new(&socket);
                let mut headers = input.by_ref().lines().map(Result::unwrap);
                let request = headers.next().unwrap();
                let mut size = 0;
                for line in headers {
                    if line.is_empty() { break; }
                    if let Some(n) = line.to_lowercase().strip_prefix("content-length:") {
                        size = n.trim().parse().unwrap();
                    }
                }
                let mut bytes = vec![0; size];
                input.read_exact(&mut bytes).unwrap();
                calls.push((request.split_whitespace().nth(1).unwrap().to_owned(), bytes));
                write!(socket, "HTTP/1.1 200 OK\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
                    body.len()).unwrap();
                socket.write_all(body).unwrap();
            }
        });
        drive(port);
        drop(end);
        worker.join().unwrap()
    })
}

pub(super) fn priority() {
    let d = sample();
    let root = d.path();
    let sql = db(root);
    sql.execute_batch("INSERT INTO artist(id,status) VALUES(2,'confirmed'),(3,'confirmed');
        INSERT INTO artist_fetch_scope(artist_id) VALUES(1),(2),(3);
        INSERT INTO account(id,artist_id,platform,account_uid,first_full_done)
        VALUES(1,1,'Y','first',1),(2,2,'Y','second',1),(3,3,'Y','third',1);").unwrap();
    let calls = exchange(b"[]", |port| {
        let route = format!("local:{port}");
        let args = ["crawl","rescan","order",&route,"1","1","2","3"];
        for (index, artist) in [1,3,2].into_iter().enumerate() {
            sql.execute("UPDATE artist_selection SET artist_id=?", [artist]).unwrap();
            let result = reply(root, &args);
            let tasks = result["tasks"].as_array().unwrap();
            assert_eq!(tasks.len(), 3);
            assert_eq!(tasks.iter().filter(|t| t["status"]=="done").count(), index+1);
            assert!(tasks.iter().any(|t| t["artist"]==artist && t["requests"]==1));
        }
        assert_eq!(reply(root, &args), reply(root, &["crawl","monitor","order"]));
    });
    assert_eq!(calls.len(), 3);
    for ((path, _), tag) in calls.iter().zip(["first","third","second"]) {
        assert!(path.contains(&format!("tags={tag}")), "{path}");
    }
    assert_eq!(sql.query_row("SELECT count(*) FROM similarity_round WHERE status='completed'",
        [], |r| r.get::<_,i64>(0)).unwrap(), 1);
}

pub(super) fn reverse(move_files: bool) {
    let d = sample();
    let root = d.path();
    let folder = root.join("mixed");
    fs::create_dir(&folder).unwrap();
    for (name, size) in [("a.png",64u32),("b.png",128)] {
        image::RgbImage::from_fn(size,size,|x,y| {
            let (x,y) = (x*8/size,y*8/size);
            image::Rgb([(x*30) as u8,(y*30) as u8,((x+y)%2*200) as u8])
        }).save(folder.join(name)).unwrap();
    }
    let large = fs::read(folder.join("b.png")).unwrap();
    let small = fs::read(folder.join("a.png")).unwrap();
    fs::write(folder.join("c.png"), &large).unwrap();
    let scan = ["review","scan",folder.to_str().unwrap()];
    for _ in 0..2 {
        let batch = reply(root, &scan);
        assert_eq!(batch["id"], 1);
        assert_eq!(batch["items"].as_array().unwrap().len(), 3);
        assert_eq!(batch["items"][0]["evidence"]["representative"], "b.png");
    }
    if !move_files {
        assert!(!command(root, &["review","advance","1","https://example.invalid"]).status.success());
        assert_eq!(fs::read(folder.join("b.png")).unwrap(), large);
        return;
    }
    let calls = exchange(br#"{"status":"ok","candidates":[]}"#, |port| {
        let batch = reply(root, &["review","advance","1",&format!("local:{port}")]);
        assert_eq!(batch["items"][0]["reason"], "representative_only");
    });
    assert_eq!(calls.iter().map(|c| c.0.as_str()).collect::<Vec<_>>(),
        ["/yande","/iqdb","/saucenao"]);
    assert!(calls.iter().all(|c| c.1 == large));
    assert_eq!(fs::read(folder.join("a.png")).unwrap(), small);
    for name in ["b.png","c.png"] {
        assert!(!folder.join(name).exists());
        assert_eq!(fs::read(folder.join("not found").join(name)).unwrap(), large);
    }
}

pub(super) fn local_only() {
    let d = sample();
    let root = d.path();
    let bytes = fs::read(root.join("covers/9.webp")).unwrap();
    let calls = exchange(&bytes, |port| {
        for url in ["http://invalid.test/a.webp", "https://files.yande.re.attacker.invalid/1.webp",
            "file:///invalid/a.webp"] {
            assert!(!command(root, &["download","add","3",url]).status.success(), "{url}");
        }
        assert_eq!(reply(root, &["download","history"])["history"], json!([]));
        db(root).execute_batch(&format!(
            "UPDATE crawl_work SET release_state='candidate' WHERE work_id<>3;
             UPDATE work_source SET origin_url='http://127.0.0.1:{port}/cached.webp' WHERE work_id=3;"
        )).unwrap();
        assert_eq!(reply(root, &["download","add","3"])["status"], "completed");
        frame(root, &["open","visible=Y 3"], &["original=true"]);
    });
    assert_eq!(calls, [("/cached.webp".to_string(), vec![])]);
}

pub(super) fn naming() {
    for extra in [0,1] {
        let d = sample();
        let root = d.path();
        let prefix = "yande.re 1 Alpha_Beta Studio_01";
        let room = 240 - prefix.len() - " .webp".len();
        let tag = "画".repeat(room/3) + &"x".repeat(room%3 + extra);
        let tags = json!({"tags":["omitted","Alpha Beta","Studio 01",tag],
            "types":{"omitted":"general","Alpha Beta":"character"}});
        db(root).execute("INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at)
            VALUES(1,?,'Y',1)", [tags.to_string()]).unwrap();
        let file = if extra == 0 { format!("{prefix} {tag}.webp") } else { format!("{prefix}.webp") };
        let rel = format!("Studio 01/{file}");
        let bytes = fs::read(root.join("covers/1.webp")).unwrap();
        let calls = exchange(&bytes, |port| {
            let url = format!("http://127.0.0.1:{port}/original.webp");
            let receipt = reply(root, &["download","add","1",&url]);
            assert_eq!(receipt["status"], "completed");
            assert_eq!(receipt["fileRelPath"], rel);
        });
        assert_eq!(calls, [("/original.webp".to_string(), vec![])]);
        assert_eq!(fs::read(root.join("originals").join(&rel)).unwrap(), bytes);
        let history = reply(root, &["download","history"]);
        assert_eq!(history["history"][0]["fileRelPath"], rel);
        let raw: String = db(root).query_row("SELECT tags_json FROM work_meta WHERE work_id=1",
            [], |r| r.get(0)).unwrap();
        assert_eq!(serde_json::from_str::<Value>(&raw).unwrap(), tags);
    }
}
