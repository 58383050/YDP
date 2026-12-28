use super::*;
use std::fs;

fn versions() -> TempDir {
    let d = sample();
    run(d.path(), &["storage", "backup", "chosen.db"]);
    inject(d.path(), "UPDATE artist_name SET name='Later' WHERE id=1;");
    run(d.path(), &["storage", "backup", "latest.db"]);
    d
}

fn safety_matches_latest(root: &Path) {
    let diff = json(
        root,
        &["storage", "inspect", "latest.db", "safety/sample.db"],
    );
    assert!(diff["differences"].as_object().unwrap().is_empty());
}

const SWITCH: [&str; 4] = ["headless", "--restore", "chosen.db", "safety"];

#[test]
fn normal_start_does_not_elect_a_backup_even_after_corruption() {
    let d = versions();
    fs::write(d.path().join("sample.db"), b"broken").unwrap();
    assert!(!command(d.path(), &["headless"]).status.success());
    assert_eq!(fs::read(d.path().join("sample.db")).unwrap(), b"broken");
    assert!(!d.path().join("safety").exists());
}

#[test]
fn explicit_startup_uses_selected_snapshot_and_next_start_keeps_it() {
    let d = versions();
    let before = fs::read(d.path().join("chosen.db")).unwrap();
    assert!(run(d.path(), &SWITCH).contains("artist=Studio 01 "));
    frame(d.path(), &[], &["artist=Studio 01 ", "count=40 "]);
    safety_matches_latest(d.path());
    assert_eq!(before, fs::read(d.path().join("chosen.db")).unwrap());
}

#[test]
fn unreadable_main_and_its_journal_survive_in_safety_directory() {
    let d = versions();
    for suffix in ["", "-journal"] {
        fs::write(
            d.path().join(format!("sample.db{suffix}")),
            format!("damaged{suffix}"),
        )
        .unwrap();
    }
    assert!(run(d.path(), &SWITCH).contains("artist=Studio 01 "));
    frame(d.path(), &[], &["artist=Studio 01 ", "count=40 "]);
    for suffix in ["", "-journal"] {
        assert_eq!(
            fs::read_to_string(d.path().join(format!("safety/sample.db{suffix}"))).unwrap(),
            format!("damaged{suffix}")
        );
    }
    run(d.path(), &["storage", "check"]);
}

#[test]
fn previous_safety_directory_cannot_be_reused_for_second_switch() {
    let d = versions();
    run(d.path(), &SWITCH);
    assert!(
        !command(d.path(), &["headless", "--restore", "latest.db", "safety"])
            .status
            .success()
    );
    frame(d.path(), &[], &["artist=Studio 01 "]);
    safety_matches_latest(d.path());
}

#[test]
fn invalid_selection_fails_before_displacing_healthy_main() {
    let d = versions();
    fs::write(d.path().join("chosen.db"), b"truncated").unwrap();
    assert!(!command(d.path(), &SWITCH).status.success());
    frame(d.path(), &[], &["artist=Later "]);
    assert!(!d.path().join("safety/sample.db").exists());
}

#[test]
fn snapshot_with_executable_objects_is_rejected_before_switch() {
    let d = versions();
    Connection::open(d.path().join("chosen.db"))
        .unwrap()
        .execute_batch("CREATE VIEW extra AS SELECT id FROM artist;")
        .unwrap();
    assert!(!command(d.path(), &SWITCH).status.success());
    frame(d.path(), &[], &["artist=Later "]);
    assert!(!d.path().join("safety/sample.db").exists());
}

#[test]
fn live_writer_blocks_switch_and_retry_after_exit_succeeds() {
    let d = versions();
    let w = r275_lab::storage::Writer::open(&d.path().join("sample.db")).unwrap();
    assert!(!command(d.path(), &SWITCH).status.success());
    w.shutdown().unwrap();
    frame(d.path(), &[], &["artist=Later "]);
    run(d.path(), &SWITCH);
    frame(d.path(), &[], &["artist=Studio 01 "]);
}

#[test]
fn failed_sidecar_move_restores_already_moved_files() {
    use std::os::windows::fs::OpenOptionsExt;
    let d = versions();
    let journal = d.path().join("sample.db-journal");
    fs::write(&journal, b"journal").unwrap();
    let locked = fs::OpenOptions::new()
        .read(true)
        // Permit reads and canonicalization, deny the final rename.
        .share_mode(3)
        .open(d.path().join("sample.db"))
        .unwrap();
    assert!(!command(d.path(), &SWITCH).status.success());
    drop(locked);
    assert!(d.path().join("safety/selected.db").is_file());
    assert!(!d.path().join("safety/sample.db-journal").exists());
    assert_eq!(fs::read(&journal).unwrap(), b"journal");
    // This marker tests byte preservation only. It is not a SQLite journal.
    fs::remove_file(journal).unwrap();
    frame(d.path(), &[], &["artist=Later "]);
}
