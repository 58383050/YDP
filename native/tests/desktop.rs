use std::{path::Path, process::Command};

fn run(dir: &Path, args: &[&str]) -> String {
    let out = Command::new(env!("CARGO_BIN_EXE_r275-lab"))
        .current_dir(dir)
        .args(args)
        .output()
        .unwrap();
    assert!(
        out.status.success(),
        "{}",
        String::from_utf8_lossy(&out.stderr)
    );
    String::from_utf8(out.stdout).unwrap()
}

#[test]
fn site_contracts_are_explicit_and_fail_closed() {
    let text = run(Path::new("."), &["sites"]);
    assert_eq!(text.lines().count(), 18);
    for (kind, names) in [
        (
            "Cookie",
            "Y P D TWITTER ARTSTATION DEVIANTART NEWGROUNDS BILIBILI WEIBO LOFTER",
        ),
        ("ApiKeyUid", "G R34"),
        ("OAuth1Pair", "TUMBLR"),
        ("Bearer", "SKEB"),
        ("ApiToken", "MISSKEY"),
        ("AccessToken", "PAWOO"),
        ("AppPassword", "BLUESKY"),
        ("Unavailable", "S"),
    ] {
        for site in names.split_whitespace() {
            assert!(
                text.lines()
                    .any(|row| row.starts_with(&format!("{site}\t{kind}\tblocked\t"))),
                "{site}"
            );
        }
    }
    assert!(text.contains("https://www.tumblr.com/oauth/authorize"));
    assert!(!text.contains("https://bsky.app/\n"));
}

fn sample() -> tempfile::TempDir {
    let dir = tempfile::tempdir().unwrap();
    let migrations = Path::new(env!("CARGO_MANIFEST_DIR")).join("../src/server/db/migrations");
    let text = run(dir.path(), &["seed", migrations.to_str().unwrap()]);
    assert!(text.contains("schema=65 published=160"));
    dir
}

#[test]
fn headless_navigation_paints_real_textures_and_keeps_clusters_together() {
    let dir = sample();
    let before = std::fs::read(dir.path().join("sample.db")).unwrap();
    let text = run(
        dir.path(),
        &[
            "headless", "open", "back", "next", "previous", "toggle", "toggle",
        ],
    );
    for expected in [
        "page=1/4 count=40 first=1",
        "detail=1 similar=2",
        "page=2/4 count=40 first=41",
        "page=0/0 count=0",
        "painted=true",
    ] {
        assert!(text.contains(expected), "{text}");
    }
    assert_eq!(before, std::fs::read(dir.path().join("sample.db")).unwrap());
    assert!(!text.contains("first=161"));
    assert!(text.lines().last().unwrap().contains("page=1/4"));
}

#[test]
fn missing_snapshot_is_never_created() {
    let dir = tempfile::tempdir().unwrap();
    let out = Command::new(env!("CARGO_BIN_EXE_r275-lab"))
        .current_dir(dir.path())
        .arg("headless")
        .output()
        .unwrap();
    assert!(!out.status.success());
    assert!(!dir.path().join("sample.db").exists());
}

#[test]
fn all_supported_shapes_survive_a_process_restart() {
    let dir = tempfile::tempdir().unwrap();
    let sites = "Y P D G R34 TWITTER ARTSTATION DEVIANTART NEWGROUNDS BILIBILI WEIBO LOFTER TUMBLR MISSKEY PAWOO SKEB BLUESKY";
    for (mode, status) in [
        ("rehearse", "verified committed restored"),
        ("restore", "restored"),
    ] {
        let log = run(dir.path(), &[mode]);
        let mut actual: Vec<_> = log.lines().collect();
        let mut expected: Vec<_> = sites.split_whitespace()
            .map(|site| format!("{site} simulated {status}")).collect();
        actual.sort_unstable();
        expected.sort_unstable();
        assert_eq!(actual, expected, "{mode}");
    }
}

#[test]
fn full_traversal_and_reverse_stay_bounded_during_background_io() {
    let dir = sample();
    let path = dir.path();
    let forward = [
        "next", "next", "next", "next", "previous", "previous", "previous",
    ];
    let args: Vec<_> = std::iter::once("headless")
        .chain(forward.into_iter().cycle().take(28))
        .collect();
    let begin = std::time::Instant::now();
    let idle = run(path, &args);
    let baseline = begin.elapsed();
    let stop = std::sync::atomic::AtomicBool::new(false);
    std::thread::scope(|scope| {
        let worker = scope.spawn(|| {
            let db = rusqlite::Connection::open(path.join("pressure.db")).unwrap();
            db.execute_batch(
                "PRAGMA journal_mode=WAL; CREATE TABLE blocks(k INTEGER PRIMARY KEY,b BLOB)",
            )
            .unwrap();
            let mut count = 0;
            while !stop.load(std::sync::atomic::Ordering::Acquire) {
                let bytes =
                    std::fs::read(path.join(format!("covers/{}.webp", count % 160 + 1))).unwrap();
                db.execute(
                    "INSERT OR REPLACE INTO blocks VALUES(?1,?2)",
                    rusqlite::params![count % 64, bytes],
                )
                .unwrap();
                count += 1;
            }
            count
        });
        let begin = std::time::Instant::now();
        let output = Command::new(env!("CARGO_BIN_EXE_r275-lab"))
            .current_dir(path)
            .args(args)
            .output();
        stop.store(true, std::sync::atomic::Ordering::Release);
        let stressed = begin.elapsed();
        let progress = worker.join().unwrap();
        println!("traversal idle={baseline:?} pressure={stressed:?} blocks={progress}");
        assert!(progress > 0);
        let output = output.unwrap();
        assert!(output.status.success());
        let text = String::from_utf8(output.stdout).unwrap();
        for log in [&idle, &text] {
            assert_eq!(log.lines().count(), 29);
            assert!(log.contains("page=4/4 count=40 first=121"));
            assert!(
                log.lines()
                    .last()
                    .unwrap()
                    .contains("page=1/4 count=40 first=1")
            );
            for line in log.lines() {
                assert!(line.contains("painted=true"));
                let peak = line
                    .split_whitespace()
                    .next()
                    .unwrap()
                    .strip_prefix("peak=")
                    .unwrap()
                    .parse::<usize>()
                    .unwrap();
                assert!(peak <= 10 * 1024 * 1024);
            }
        }
    });
}

#[test]
fn a_cluster_straddling_the_boundary_moves_as_one_unit() {
    let dir = sample();
    let db = rusqlite::Connection::open(dir.path().join("sample.db")).unwrap();
    db.execute_batch(
        "INSERT INTO similarity_cluster(id,round_id,artist_id,anchor_work_id) VALUES(2,1,1,40);
          INSERT INTO similarity_cluster_member(cluster_id,work_id) VALUES(2,40),(2,41);",
    )
    .unwrap();
    let lines = run(dir.path(), &["headless", "next", "open"]);
    assert!(lines.contains("page=1/5 count=39 first=1"));
    assert!(lines.contains("page=2/5 count=40 first=40"));
    assert!(lines.contains("detail=40 similar=41"));
}
