use super::desktop_fixture::{command, run, sample};
use rusqlite::Connection;
use serde_json::Value;
use std::path::Path;
use tempfile::TempDir;

mod accounts;
mod artists;
mod backup;
mod catalog;
mod decisions;
mod diagnostics;
mod feed;
mod focus;
mod links;
mod notices;
mod packages;
mod preview;
mod reader;
mod reminders;
mod reviews;
mod settings;
mod similarity;
mod sources;

fn seeded(sql: &str) -> TempDir {
    let dir = sample();
    inject(dir.path(), sql);
    dir
}

fn inject(root: &Path, sql: &str) {
    Connection::open(root.join("sample.db"))
        .unwrap()
        .execute_batch(sql)
        .unwrap();
}

fn json(root: &Path, args: &[&str]) -> Value {
    serde_json::from_str(&run(root, args)).unwrap()
}

fn gui(root: &Path, actions: &[&str]) -> String {
    let mut args = vec!["headless"];
    args.extend_from_slice(actions);
    let log = run(root, &args);
    log.lines()
        .rev()
        .find(|s| s.starts_with("peak="))
        .unwrap_or_else(|| panic!("missing frame: {log}"))
        .to_owned()
}

fn frame(root: &Path, actions: &[&str], facts: &[&str]) {
    let last = gui(root, actions);
    for fact in facts {
        assert!(
            last.contains(fact),
            "{actions:?} expected {fact:?} in {last}"
        );
    }
}
