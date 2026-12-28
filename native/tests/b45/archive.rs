use super::*;
use std::{
    fs,
    io::{BufRead, BufReader, Cursor, Write},
    process::{Command, Stdio},
    thread,
    time::{Duration, Instant},
};

fn png(color: [u8; 3]) -> Vec<u8> {
    let mut out = Cursor::new(Vec::new());
    image::RgbImage::from_pixel(1, 1, image::Rgb(color))
        .write_to(&mut out, image::ImageFormat::Png).unwrap();
    out.into_inner()
}

pub(super) fn saved(dir: &TempDir, expected: &str) {
    download(dir, expected, false);
}

fn download(dir: &TempDir, expected: &str, interrupted: bool) {
    let root = dir.path();
    let listener = loopback::listen().unwrap();
    let url = format!("http://{}/1.png", listener.local_addr().unwrap());
    let bytes = png([1, 2, 3]);
    let stage = root.join("originals/.partial/1.part");
    if interrupted {
        let wrong = png([3, 2, 1]);
        assert_eq!(wrong.len(), bytes.len());
        fs::create_dir_all(stage.parent().unwrap()).unwrap();
        fs::write(&stage, wrong).unwrap();
        let decoded = image::load_from_memory(&fs::read(&stage).unwrap()).unwrap();
        assert_eq!(decoded.to_rgb8().as_raw(), &[3, 2, 1]);
        inject(root, &format!(
            "INSERT INTO download_task(id,artist_id,work_id,url,ext,target_rel_path,status,
             attempts,run_epoch,created_at,updated_at,source)
             VALUES(1,1,1,'{url}','png','{expected}','running',1,1,1,1,'Y')"
        ));
    }
    let mut child = Command::new(env!("CARGO_BIN_EXE_r275-lab"))
        .current_dir(root).args(["download", "serve"])
        .stdin(Stdio::piped()).stdout(Stdio::piped()).spawn().unwrap();
    let mut input = child.stdin.take().unwrap();
    let mut output = BufReader::new(child.stdout.take().unwrap()).lines();
    let mut send = |request: Value| -> Value {
        writeln!(input, "{request}").unwrap();
        serde_json::from_str(&output.next().unwrap().unwrap()).unwrap()
    };
    if !interrupted {
        let receipt = send(serde_json::json!(["add", "1", url, "angle=90"]));
        assert_eq!(receipt["fileRelPath"], expected, "{receipt}");
    }
    listener.set_nonblocking(true).unwrap();
    let start = Instant::now();
    let mut socket = loop {
        match listener.accept() {
            Ok((socket, _)) => break socket,
            Err(e) if e.kind() == std::io::ErrorKind::WouldBlock => {
                assert!(start.elapsed() < Duration::from_secs(10), "no GET");
                thread::sleep(Duration::from_millis(10));
            }
            Err(e) => panic!("{e}"),
        }
    };
    socket.set_nonblocking(false).unwrap();
    socket.set_read_timeout(Some(Duration::from_secs(5))).unwrap();
    let mut lines = BufReader::new(&socket).lines();
    let request = lines.next().unwrap().unwrap();
    assert_eq!(request.split_whitespace().take(2).collect::<Vec<_>>(), ["GET", "/1.png"]);
    for line in lines {
        let line = line.unwrap();
        if line.is_empty() {
            break;
        }
        let name = line.split_once(':').unwrap().0.to_ascii_lowercase();
        assert!(!matches!(name.as_str(), "range" | "if-range"), "{line}");
    }
    write!(socket, "HTTP/1.1 200 OK\r\nContent-Length: {}\r\nConnection: close\r\n\r\n", bytes.len()).unwrap();
    socket.write_all(&bytes).unwrap();
    drop(socket);
    loop {
        let board = send(serde_json::json!(["panel"]));
        if board["badge"]["completed"] == 1 {
            assert_eq!(board["running"], serde_json::json!([]));
            let row = &board["history"][0];
            assert_eq!(row["id"], 1);
            assert_eq!(row["attempts"], if interrupted { 2 } else { 1 });
            assert_eq!(row["fileRelPath"], expected);
            break;
        }
        assert!(start.elapsed() < Duration::from_secs(15), "{board}");
        thread::sleep(Duration::from_millis(20));
    }
    drop(input);
    assert!(child.wait().unwrap().success());
    assert!(!stage.exists());
    assert_eq!(fs::read(root.join("originals").join(expected)).unwrap(), bytes);
}

// N18. Truncation keeps a sorted prefix, even when a later tag would fit.
#[test]
fn overflowing_middle_tag_ends_the_prefix() {
    let limit = 240 - "yande.re 1 Studio_01 a .png".len();
    for (len, suffix) in [(1, "a b z"), (limit + 1, "a")] {
        let dir = sample();
        let tags = serde_json::json!(["z", "b".repeat(len), "a"]);
        inject(dir.path(), &format!(
            "INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at)
             VALUES(1,'{tags}','Y',1)"
        ));
        saved(&dir, &format!("Studio 01/yande.re 1 Studio_01 {suffix}.png"));
    }
}

// N20
#[test]
fn valid_equal_length_partial_with_wrong_pixels_requires_a_full_get() {
    download(&sample(), "Studio 01/1.png", true);
}
