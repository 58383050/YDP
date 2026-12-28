use super::paging::published;
use super::seeking::checkpoint;

const GROW: &str = "UPDATE crawl_work SET release_state='released' WHERE work_id<=86;";
const SHRINK: &str = "UPDATE crawl_work SET release_state='candidate' WHERE work_id>40;";
const MOVE: &str = "UPDATE work_source SET posted_at=0 WHERE work_id=45;";
const SECOND: &str = "page=2/2 count=5 first=41 ";
const THIRD: &str = "page=3/3 count=6 first=81 ";
const ONE: &str = "page=1/1 count=40 first=1 ";

fn readers(sql: &str, newer: &[&str], fresh: &str, resume: &[&str], old: &str, ids: Vec<u32>) -> String {
    let d = published(45);
    let mut steps = resume.to_vec();
    steps.push("geometry");
    let log = checkpoint(&d, &[], sql, Some(newer), &steps);
    let (other, original) = log.split_once("checkpoint").expect(&log);
    let mut frames = other.lines().filter(|s| s.starts_with("peak="));
    assert!(
        frames
            .next()
            .unwrap()
            .contains("page=1/2 count=40 first=1 "),
        "{log}"
    );
    assert!(frames.next_back().unwrap().contains(fresh), "{log}");
    let (prior, final_view) = original.split_at(original.rfind("peak=").unwrap());
    let (last, cards) = super::layout::read_geometry(final_view);
    assert!(last.contains(old) && last.contains("visited=0 "), "{log}");
    assert_eq!(
        cards.into_iter().map(|c| c.id).collect::<Vec<_>>(),
        ids,
        "{log}"
    );
    prior.to_owned()
}

#[test]
fn a_second_reader_can_visit_a_new_tail_without_extending_the_first() {
    readers(
        GROW,
        &["next", "next"],
        THIRD,
        &["next", "next"],
        SECOND,
        (41..=45).collect(),
    );
}

#[test]
fn the_first_reader_can_still_append_its_own_terminal_page() {
    readers(
        GROW,
        &["next", "next"],
        THIRD,
        &["viewport=1200x2200", "label=加载更多", "absent=加载更多"],
        SECOND,
        (1..=45).collect(),
    );
}

#[test]
fn refresh_adopts_the_new_tail_after_the_second_reader_closes() {
    readers(
        GROW,
        &["next", "next"],
        THIRD,
        &["refresh", "next", "next"],
        THIRD,
        (81..=86).collect(),
    );
}

#[test]
fn losing_a_page_in_a_new_snapshot_does_not_revoke_a_frozen_seek() {
    readers(
        SHRINK,
        &["next"],
        ONE,
        &["next"],
        SECOND,
        (41..=45).collect(),
    );
}

#[test]
fn automatic_append_uses_the_frozen_tail_even_when_the_other_window_has_none() {
    readers(
        SHRINK,
        &[],
        ONE,
        &["scroll=-600"],
        SECOND,
        (1..=45).collect(),
    );
}

#[test]
fn explicit_refresh_drops_the_expired_tail_and_its_button() {
    readers(
        SHRINK,
        &[],
        ONE,
        &["refresh", "next", "viewport=1200x2200", "absent=加载更多"],
        ONE,
        (1..=40).collect(),
    );
}

#[test]
fn a_date_correction_in_the_second_window_cannot_duplicate_a_seam_card() {
    readers(
        MOVE,
        &["next"],
        "page=2/2 count=5 first=40 ",
        &["scroll=-600"],
        SECOND,
        (1..=45).collect(),
    );
}

#[test]
fn refreshing_the_first_reader_replaces_both_sides_of_the_corrected_cut() {
    readers(
        MOVE,
        &[],
        "page=1/2 count=40 first=45 ",
        &["refresh", "scroll=-600"],
        "page=2/2 count=5 first=40 ",
        std::iter::once(45).chain(1..=44).collect(),
    );
}

#[test]
fn an_empty_new_snapshot_does_not_erase_the_older_readers_page() {
    let tail = readers(
        "UPDATE crawl_work SET release_state='candidate';",
        &[],
        "page=0/0 count=0 first=0 ",
        &["next", "geometry", "previous"],
        "page=1/2 count=40 first=1 ",
        (1..=40).collect(),
    );
    let (frame, cards) = super::layout::read_geometry(&tail);
    assert!(frame.contains(SECOND), "{frame}");
    assert_eq!(cards.iter().map(|c| c.id).collect::<Vec<_>>(), [41, 42, 43, 44, 45]);
}

#[test]
fn another_windows_detail_navigation_does_not_mark_cards_visited_in_the_first() {
    readers(
        "",
        &["next", "open", "right"],
        "detail=42 ",
        &["next"],
        SECOND,
        (41..=45).collect(),
    );
}
