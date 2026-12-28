//! Temporary product libraries. Only fixtures write directly to SQLite.
pub(super) use crate::desktop_fixture::{command, run, sample};
pub(super) use serde_json::{Value, json};
use std::path::Path;

pub(super) fn db(root: &Path) -> rusqlite::Connection {
    rusqlite::Connection::open(root.join("sample.db")).unwrap()
}

pub(super) fn seed(sql: &str) -> tempfile::TempDir {
    let dir = sample();
    db(dir.path()).execute_batch(sql).unwrap();
    dir
}

pub(super) fn cli(root: &Path, args: &[&str]) -> Value {
    serde_json::from_str(&run(root, args)).unwrap()
}

pub(super) use crate::reader::frame;

pub(super) fn no_download(root: &Path) {
    assert_eq!(cli(root, &["download", "panel"])["running"], json!([]));
    assert_eq!(cli(root, &["download", "history"])["history"], json!([]));
}
