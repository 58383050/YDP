//! Independent negative controls for the B1–B31 audit.
mod desktop_fixture;
mod loopback;
use desktop_fixture::{command, run, sample};
use rusqlite::Connection;
use serde_json::Value;
use std::path::Path;
use tempfile::TempDir;

#[path = "b45/archive.rs"]
mod archive;
use archive::saved;
#[path = "b45/monitor.rs"]
mod monitor;
#[path = "b45/network.rs"]
mod network;
#[path = "b45/panel.rs"]
mod panel;
#[path = "b45/reader.rs"]
mod reader;
#[path = "b45/storage.rs"]
mod storage;

fn inject(root: &Path, sql: &str) {
    Connection::open(root.join("sample.db")).unwrap().execute_batch(sql).unwrap();
}

fn json(root: &Path, args: &[&str]) -> Value {
    serde_json::from_str(&run(root, args)).unwrap()
}

fn gui(root: &Path, steps: &[&str]) -> String {
    let mut args = vec!["headless"];
    args.extend_from_slice(steps);
    let log = run(root, &args);
    log.lines().rev().find(|s| s.starts_with("peak="))
        .unwrap_or_else(|| panic!("missing frame in {log}")).to_owned()
}

// N12. Both stores must accept exactly their own value after reopening.
#[test]
fn identical_bindings_reject_the_other_librarys_grant() {
    use r275_lab::{Grant, Identity, Sessions, Target, Vault};
    use std::time::Instant;

    let target = Target { site: "P", uid: 7, port: None };
    let dirs = [tempfile::tempdir().unwrap(), tempfile::tempdir().unwrap()];
    let keys = [b"alpha".as_slice(), b"beta".as_slice()];
    let stores = dirs.each_ref().map(|d| d.path().join("r275-authorization.sqlite3"));
    for (path, bytes) in stores.iter().zip(keys) {
        let mut sessions = Sessions::default();
        let now = Instant::now();
        let ticket = sessions.begin(target, now).unwrap();
        sessions.accept(
            Grant { ticket, kind: "Cookie", bytes }, now, &Vault(path.clone()),
            |t, _| Ok(Identity { uid: t.uid, read_allowed: true }),
        ).unwrap();
    }
    for (i, path) in stores.into_iter().enumerate() {
        let vault = Vault(path);
        assert!(vault.matches(&target.binding(), keys[i]).unwrap());
        assert!(!vault.matches(&target.binding(), keys[1 - i]).unwrap());
    }
}
