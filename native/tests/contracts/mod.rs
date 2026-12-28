use super::desktop_fixture::{command, run, sample};
use rusqlite::Connection;
use serde_json::Value;
use std::path::Path;
use tempfile::TempDir;

mod accounts;
mod account_signals;
mod roster;
mod inventory;
mod album_blocks;
mod append;
mod block_pages;
mod frozen_views;
mod composition;
mod folding;
mod live_view;
mod seeking;
mod albums;
mod arrivals;
mod arrival_pages;
mod album_sources;
mod failure_groups;
mod restored_reader;
mod sustained;
mod version_choice;
mod login_formats;
mod artists;
mod backup;
mod barrier;
mod blocklist;
mod catalog;
mod chronology;
mod clipboard;
mod closure;
mod columns;
mod continuations;
mod decisions;
mod diagnostics;
mod dimensions;
mod display;
mod dpy;
mod feed;
mod focus;
mod gestures;
mod groups;
mod hd;
mod preview_lifetime;
mod library_copy;
mod source_integrity;
mod task_history;
mod hotkeys;
mod identity;
mod inflight;
mod marker_events;
mod marker_actions;
mod route_limits;
mod recovery;
mod startup_switch;
mod switch_wal;
mod portable_snapshots;
mod live_search;
mod filtered_counts;
mod range_selection;
mod issue_counts;
mod issue_boundaries;
mod artist_boundaries;
mod import_selection;
mod mixed_arrivals;
mod priority_boundaries;
mod fault_history;
mod attribution;
mod binding_scope;
mod platform_boundaries;
mod fresh_filter;
mod scope_changes;
mod post_owners;
mod remote_boundary;
mod catalog_restart;
mod foreground_catalog;
mod scheduler_hold;
mod stale_grants;
mod grant_scope;
mod revoke;
mod panel_reset;
mod shell_state;
mod transfer;
mod layout;
mod links;
mod local_image;
mod lookup;
mod notices;
mod packages;
mod page_input;
mod paging;
mod placement;
mod preview;
mod progress;
mod reader;
mod receipts;
mod reminders;
mod reviews;
mod selection;
mod settings;
mod similarity;
mod sources;
mod transport;
mod viewer;
mod watermark;

fn seeded(sql: &str) -> TempDir {
    let dir = sample();
    inject(dir.path(), sql);
    dir
}

fn file_list(dir: &Path) -> std::collections::BTreeSet<std::path::PathBuf> {
    use std::{collections::BTreeSet, fs};
    let mut files = BTreeSet::new();
    for entry in fs::read_dir(dir).unwrap() {
        let entry = entry.unwrap();
        if entry.file_type().unwrap().is_dir() {
            files.extend(file_list(&entry.path()));
        } else {
            files.insert(entry.path());
        }
    }
    files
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
