mod loopback;
mod diagnostics {
    mod database_lifecycle;
    mod panel_snapshot_refresh;
    mod failed_account_progress;
    mod rescan_recovery_priority;
    mod startup_maintenance_fairness;
    mod gallery_health_recovery;
    mod pixiv_exit_recovery;
}

use r275_lab::Result;
use rusqlite::Connection;
use serde_json::Value;
use std::{
    fs, io::{BufRead, BufReader, Write}, path::Path,
    process::Command, thread, time::Duration,
};

fn sample() -> Result<tempfile::TempDir> {
    let dir = tempfile::tempdir()?;
    let db = Connection::open(dir.path().join("sample.db"))?;
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../src/server/db/migrations");
    let mut files = fs::read_dir(root)?.collect::<std::io::Result<Vec<_>>>()?;
    files.sort_by_key(|f| f.file_name());
    db.execute_batch("BEGIN")?;
    for file in files {
        if file.path().extension().is_some_and(|s| s == "sql") {
            db.execute_batch(&fs::read_to_string(file.path())?)?;
        }
    }
    db.execute_batch("PRAGMA user_version=65;
        INSERT INTO artist(id,status) VALUES(1,'confirmed');
        INSERT INTO artist_fetch_scope VALUES(1);
        INSERT INTO account(id,artist_id,platform,account_uid) VALUES
        (1,1,'Y','alice'),(2,1,'Y','bob'),(3,1,'P','71'),(4,1,'SKEB','sky'),
        (5,1,'WEIBO','31'),(6,1,'DEVIANTART','rain');
        COMMIT;")?;
    Ok(dir)
}

fn crawl(dir: &Path, args: &[&str]) -> Result<Value> {
    let out = Command::new(env!("CARGO_BIN_EXE_r275-lab"))
        .current_dir(dir).arg("crawl").args(args).output()?;
    assert!(out.status.success(), "{}", String::from_utf8_lossy(&out.stderr));
    Ok(serde_json::from_slice(&out.stdout)?)
}

// One listener per case. No public hosts, ambient proxies or credentials.
fn serve(mut responses: Vec<(&'static str, &'static str, &'static str)>)
    -> Result<(String, thread::JoinHandle<Result<Vec<String>>>)>
{
    let listener = loopback::listen()?;
    let route = format!("local:{}", listener.local_addr()?.port());
    let worker = thread::spawn(move || {
        let mut calls = Vec::new();
        while !responses.is_empty() {
            listener.set_nonblocking(true)?;
            let start = std::time::Instant::now();
            let (mut socket, _) = loop {
                match listener.accept() {
                    Ok(pair) => break pair,
                    Err(e) if e.kind() == std::io::ErrorKind::WouldBlock
                        && start.elapsed() < Duration::from_secs(15) =>
                        thread::sleep(Duration::from_millis(10)),
                    Err(e) => return Err(e.into()),
                }
            };
            socket.set_nonblocking(false)?;
            socket.set_read_timeout(Some(Duration::from_secs(5)))?;
            let mut lines = BufReader::new(&socket).lines();
            calls.push(lines.next().ok_or("missing request")??);
            let target = calls.last().unwrap();
            let index = responses.iter().position(|(prefix,_,_)| target.contains(prefix))
                .ok_or_else(|| format!("unexpected request {target}"))?;
            let (_, status, body) = responses.remove(index);
            for line in lines {
                let header = line?.to_ascii_lowercase();
                if header.is_empty() { break; }
                assert!(!header.starts_with("authorization:") && !header.starts_with("cookie:"));
            }
            write!(socket, "HTTP/1.1 {status}\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",body.len())?;
        }
        Ok(calls)
    });
    Ok((route, worker))
}
