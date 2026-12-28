use super::*;
use std::io::{BufRead, BufReader, Write};
use std::process::{Command, Stdio};

// Change committed input only while the real window is stopped between frames.
pub(super) fn change(d: &TempDir, before: &[&str], sql: &str, after: &[&str]) -> String {
    checkpoint(d, before, sql, None, after)
}

pub(super) fn checkpoint(
    d: &TempDir,
    before: &[&str],
    sql: &str,
    other: Option<&[&str]>,
    after: &[&str],
) -> String {
    let mut child = Command::new(env!("CARGO_BIN_EXE_r275-lab"))
        .current_dir(d.path())
        .arg("headless")
        .args(before)
        .arg("checkpoint")
        .args(after)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .spawn()
        .unwrap();
    let mut lines = BufReader::new(child.stdout.take().unwrap()).lines();
    let mut log = String::new();
    loop {
        let line = lines.next().expect("no checkpoint").unwrap();
        if line == "checkpoint" {
            break;
        }
        log.push_str(&line);
        log.push('\n');
    }
    inject(d.path(), sql);
    if let Some(steps) = other {
        writeln!(
            child.stdin.as_mut().unwrap(),
            "{}",
            serde_json::to_string(steps).unwrap()
        )
        .unwrap();
    }
    writeln!(child.stdin.take().unwrap(), "continue").unwrap();
    for line in lines {
        log.push_str(&line.unwrap());
        log.push('\n');
    }
    assert!(child.wait().unwrap().success(), "{log}");
    log
}

const EDIT: &[&str] = &["next", "click=162,25", "select-all"];
const WAIT: &[&str] = &[
    "first-frame=refresh+open",
    "visible=正在准备目标页",
    "hover=280,30",
    "absent=正在准备目标页",
];

fn seek(sql: &str, draft: &str, page: usize, count: usize, first: usize) {
    let d = seeded("UPDATE crawl_work SET release_state='candidate' WHERE work_id>45;");
    let mut steps = vec![format!("paste={draft}")];
    steps.extend(WAIT.iter().map(|s| s.to_string()));
    steps.insert(3, format!("visible={draft}"));
    steps.push(format!("visible={page}"));
    let args = steps.iter().map(String::as_str).collect::<Vec<_>>();
    let log = change(&d, EDIT, sql, &args);
    assert!(log.contains("first page=2/2 count=5 first=41 "), "{log}");
    let final_line = log.lines().last().unwrap();
    let result = format!("page={page}/{page} count={count} first={first} painted=true");
    assert!(final_line.contains(&result), "{log}");
    assert!(final_line.contains("artist=Studio 01 "), "{log}");
}

#[test]
fn a_newly_released_page_wins_over_the_old_loaded_tail() {
    seek(
        "UPDATE crawl_work SET release_state='released' WHERE work_id<=81;",
        "3",
        3,
        1,
        81,
    );
}

#[test]
fn an_eight_digit_draft_survives_until_a_new_partial_tail_is_known() {
    seek(
        "UPDATE crawl_work SET release_state='released' WHERE work_id<=88;",
        "99999999",
        3,
        8,
        81,
    );
}

#[test]
fn a_sixteen_digit_target_resolves_to_a_shrinking_tail() {
    seek(
        "UPDATE crawl_work SET release_state='candidate' WHERE work_id>39;",
        "9999999999999999",
        1,
        39,
        1,
    );
}

#[test]
fn overflow_does_not_publish_candidates_or_invent_a_third_page() {
    seek("", "99999999999999999999999999999", 2, 5, 41);
}

#[test]
fn a_pending_gate_cannot_fill_the_next_slot() {
    seek(
        "UPDATE crawl_work SET release_state='gate_pending' WHERE work_id=46;",
        "3",
        2,
        5,
        41,
    );
}

#[test]
fn publication_holes_are_removed_before_the_new_tail_is_confirmed() {
    seek(
        "UPDATE crawl_work SET release_state='released' WHERE work_id BETWEEN 61 AND 96;",
        "999",
        3,
        1,
        96,
    );
}

#[test]
fn a_new_full_page_does_not_create_an_empty_successor() {
    seek(
        "UPDATE crawl_work SET release_state='released' WHERE work_id<=80;",
        "000003",
        2,
        40,
        41,
    );
}

#[test]
fn cancelling_before_the_next_paint_discards_the_oversized_intent() {
    let d = sample();
    let log = change(
        &d,
        EDIT,
        "",
        &[
            "paste=9999",
            "visible=9999",
            "first-frame=refresh+open",
            "visible=正在准备目标页",
            "visible=9999",
            "back",
            "absent=正在准备目标页",
            "absent=9999",
            "visible=2",
            "click=162,25",
            "right",
            "paste=731",
            "visible=2731",
        ],
    );
    assert!(
        log.lines()
            .last()
            .unwrap()
            .contains("page=2/4 count=40 first=41 "),
        "{log}"
    );
}

#[test]
fn a_failed_read_keeps_the_page_and_allows_a_local_retry() {
    let d = sample();
    let log = change(
        &d,
        EDIT,
        "PRAGMA user_version=64;",
        &[
            "paste=99",
            "refresh+open",
            "absent=正在准备目标页",
            "visible=2",
            "select-all",
            "paste=3",
            "open",
            "visible=3",
        ],
    );
    assert!(
        log.lines()
            .any(|s| s.contains("page=2/4 count=40 first=41 ") && s.contains("操作失败")),
        "{log}"
    );
    let last = log.lines().last().unwrap();
    assert!(
        last.contains("page=3/4 count=40 first=81 ") && !last.contains("操作失败"),
        "{log}"
    );
}

#[test]
fn changing_artists_while_preparing_drops_the_old_target() {
    let d = sample();
    let log = change(
        &d,
        EDIT,
        "",
        &[
            "paste=99",
            "first-frame=refresh+open",
            "toggle",
            "absent=正在准备目标页",
            "toggle",
        ],
    );
    assert!(log.contains("page=0/0 "), "{log}");
    assert!(
        log.lines()
            .last()
            .unwrap()
            .contains("page=1/4 count=40 first=1 "),
        "{log}"
    );
}

#[test]
fn oversized_seek_without_refresh_cannot_mix_in_later_publications() {
    let d = seeded("UPDATE crawl_work SET release_state='candidate' WHERE work_id>45;");
    let log = change(
        &d,
        EDIT,
        "UPDATE crawl_work SET release_state='released' WHERE work_id<=88;",
        &["paste=9999", "open", "visible=2", "absent=正在准备目标页"],
    );
    assert!(
        log.lines()
            .last()
            .unwrap()
            .contains("page=2/2 count=5 first=41 "),
        "{log}"
    );
}

#[test]
fn a_known_target_also_waits_when_refresh_can_change_its_members() {
    seek(
        "UPDATE crawl_work SET release_state='candidate' WHERE work_id<=3;",
        "2",
        2,
        2,
        44,
    );
}

#[test]
fn empty_refresh_has_no_synthetic_destination_or_stuck_wait_indicator() {
    let d = sample();
    let log = change(
        &d,
        EDIT,
        "UPDATE crawl_work SET release_state='candidate';",
        &["paste=999", "refresh+open", "absent=正在准备目标页"],
    );
    assert!(
        log.lines()
            .last()
            .unwrap()
            .contains("page=0/0 count=0 first=0 painted=false"),
        "{log}"
    );
}
