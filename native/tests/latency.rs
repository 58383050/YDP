//! External replay latency. Measure time between consecutive completed view
//! records, including pipe and scheduling costs. No monitor FPS inference.
mod loopback;
use r275_lab::{Result, storage::backup};
use rusqlite::Connection;
use std::{
    io::{BufRead, BufReader, Write},
    path::Path,
    process::{Command, Stdio},
    sync::{
        atomic::{AtomicBool, AtomicUsize, Ordering},
        mpsc,
    },
    thread,
    time::{Duration, Instant},
};
const STEPS: [&str; 6] = ["toggle", "toggle", "next", "previous", "open", "back"];
const REPEATS: usize = 25;
const ROUNDS: usize = 8;
const EXE: &str = env!("CARGO_BIN_EXE_r275-lab");

fn replay(
    root: &Path,
    work: &[String],
    samples: &mut [Vec<u64>; 6],
    load: Option<(mpsc::Receiver<()>, mpsc::Sender<()>, &AtomicUsize)>,
) -> Result<()> {
    let mut child = Command::new(EXE)
        .current_dir(root)
        .args(["headless", "checkpoint"])
        .stdin(Stdio::piped())
        .args(STEPS.into_iter().cycle().take(REPEATS * STEPS.len()))
        .args(work)
        .stdout(Stdio::piped())
        .spawn()?;
    let mut n = 0;
    let mut last = None;
    let mut initial_copies = None;
    let mut input = child.stdin.take().unwrap();
    for line in BufReader::new(child.stdout.take().unwrap()).lines() {
        let now = Instant::now();
        let text = line?;
        // Hold the real rescan response across the measured views. Exclude
        // the handshake from both timing series, including the idle control.
        if text == "checkpoint" {
            assert!(last.is_some() && n == 0);
            if let Some((ready, _, copies)) = &load {
                ready.recv_timeout(Duration::from_secs(10))?;
                initial_copies = Some(copies.load(Ordering::Acquire));
            }
            last = Some(Instant::now());
            writeln!(input, "continue")?;
            continue;
        }
        if text.starts_with('{') {
            continue;
        }
        if let Some(previous) = last {
            let slot = n % 6;
            let us = now.duration_since(previous).as_micros() as u64;
            let expected = match slot {
                0 => "page=0/0 count=0",
                2 => "page=2/4 count=40 first=41",
                4 => "detail=1 similar=2",
                _ => "page=1/4 count=40 first=1",
            };
            assert!(text.contains(expected), "{text}");
            samples[slot].push(us);
            n += 1;
            if n == REPEATS * STEPS.len()
                && let Some((_, release, copies)) = &load
            {
                assert!(copies.load(Ordering::Acquire) > initial_copies.unwrap());
                release.send(())?;
            }
        } else {
            assert!(text.contains("page=1/4 count=40 first=1"))
        }
        last = Some(now);
    }
    assert!(child.wait()?.success());
    assert_eq!(n, REPEATS * STEPS.len());
    Ok(())
}

fn stressed(root: &Path, round: usize, samples: &mut [Vec<u64>; 6]) -> Result<usize> {
    let listener = loopback::listen()?;
    let port = listener.local_addr()?.port();
    listener.set_nonblocking(true)?;
    let stop = AtomicBool::new(false);
    let completed = AtomicUsize::new(0);
    thread::scope(|scope| -> Result<usize> {
        let (started, ready) = mpsc::channel();
        let (release, finished) = mpsc::channel();
        let stop_ref = &stop;
        let server = scope.spawn(move || -> Result<usize> {
            let mut hits = 0;
            while !stop_ref.load(Ordering::Acquire) {
                let mut socket = match listener.accept() {
                    Ok((stream, _)) => stream,
                    Err(e) if e.kind() == std::io::ErrorKind::WouldBlock => {
                        thread::sleep(Duration::from_millis(1));
                        continue;
                    }
                    Err(e) => return Err(e.into()),
                };
                // Only accept polls for shutdown. On Windows the accepted stream
                // inherits nonblocking mode even before request bytes arrive.
                socket.set_nonblocking(false)?;
                socket.set_read_timeout(Some(Duration::from_secs(5)))?;
                let mut lines = BufReader::new(&socket).lines();
                assert!(lines.next().unwrap()?.contains("tags=sample"));
                for line in lines {
                    if line?.is_empty() {
                        break;
                    }
                }
                assert_eq!(hits, 0);
                started.send(())?;
                finished.recv_timeout(Duration::from_secs(20))?;
                socket.write_all(
                    b"HTTP/1.1 200 OK\r\nContent-Length: 2\r\nConnection: close\r\n\r\n[]",
                )?;
                hits += 1;
            }
            Ok(hits)
        });
        let copies = scope.spawn(|| -> Result<()> {
            while !stop.load(Ordering::Acquire) {
                let temp = tempfile::tempdir_in(root)?;
                backup(&root.join("sample.db"), &temp.path().join("backup.db"))?;
                completed.fetch_add(1, Ordering::Release);
                thread::sleep(Duration::from_millis(10));
            }
            Ok(())
        });
        let outcome = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
            replay(
                root,
                &[
                    "--crawl".into(),
                    "rescan".into(),
                    format!("load-{round}"),
                    format!("local:{port}"),
                    "1".into(),
                    "1".into(),
                ],
                samples,
                Some((ready, release, &completed)),
            )
        }));
        stop.store(true, Ordering::Release);
        outcome.unwrap()?;
        assert_eq!(server.join().unwrap()?, 1);
        copies.join().unwrap()?;
        Ok(completed.load(Ordering::Acquire))
    })
}

#[test]
fn foreground_progress_during_online_backups_and_rescan() -> Result<()> {
    let fixture = tempfile::tempdir()?;
    let root = fixture.path();
    let sql = Path::new(env!("CARGO_MANIFEST_DIR")).join("../src/server/db/migrations");
    assert!(
        Command::new(EXE)
            .current_dir(root)
            .arg("seed")
            .arg(sql)
            .output()?
            .status
            .success()
    );
    let db = Connection::open(root.join("sample.db"))?;
    db.execute_batch(
        "INSERT INTO artist_fetch_scope VALUES(1);
        INSERT INTO account(id,artist_id,platform,account_uid) VALUES(1,1,'Y','sample')",
    )?;
    let mut idle: [Vec<u64>; 6] = Default::default();
    let mut busy: [Vec<u64>; 6] = Default::default();
    let mut count = 0;
    for i in 0..ROUNDS {
        for pressure in [i % 2 == 0, i % 2 != 0] {
            if pressure {
                count += stressed(root, i, &mut busy)?
            } else {
                replay(root, &[], &mut idle, None)?
            }
        }
    }
    assert!(count > 0);
    let completed: i64 = db.query_row(
        "SELECT count(*) FROM crawl_task WHERE status='done'",
        [],
        |r| r.get(0),
    )?;
    assert_eq!(completed, ROUNDS as i64);
    println!("snapshots={count} completed_rescans={completed}");
    let mut regressions = Vec::new();
    for (i, step) in [
        "uncheck",
        "check",
        "next",
        "previous",
        "detail_and_related",
        "back",
    ]
    .iter()
    .enumerate()
    {
        let p95 = |samples: &mut Vec<u64>| {
            assert_eq!(samples.len(), REPEATS * ROUNDS);
            samples.sort_unstable();
            samples[(samples.len() * 95).div_ceil(100) - 1]
        };
        let a = p95(&mut idle[i]);
        let b = p95(&mut busy[i]);
        assert!(a > 0, "{step}: idle timing below measurement resolution");
        if b * 5 > a * 6 {
            regressions.push((*step, a, b));
        }
        println!(
            "action={step} idle_us={a} busy_us={b} change_pct={:.2} n={} max_busy_us={}",
            (b as f64 / a as f64 - 1.) * 100.,
            busy[i].len(),
            busy[i].last().unwrap()
        );
    }
    assert!(regressions.is_empty(), "P95 regression >20% (idle/busy us): {regressions:?}");
    Ok(())
}
