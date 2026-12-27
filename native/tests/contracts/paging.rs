use super::layout::boxes;
use super::*;

pub(super) fn published(n: u32) -> TempDir {
    seeded(&format!(
        "UPDATE crawl_work SET release_state='candidate' WHERE work_id>{n};"
    ))
}

fn ids(d: &TempDir, steps: &[&str]) -> Vec<u32> {
    boxes(d.path(), steps)
        .into_iter()
        .map(|card| card.id)
        .collect()
}

pub(super) fn page(d: &TempDir, steps: &[&str], number: usize, total: usize, expected: &[u32]) {
    let summary = format!(
        "page={number}/{total} count={} first={} ",
        expected.len(),
        expected[0]
    );
    let (frame, cards) = super::layout::geometry(d.path(), steps);
    assert!(
        frame.contains(&(summary + "painted=true")),
        "{steps:?} {frame}"
    );
    assert_eq!(
        cards.iter().map(|c| c.id).collect::<Vec<_>>(),
        expected,
        "{steps:?}"
    );
}

#[test]
fn empty_publication_has_no_navigation_target() {
    let d = published(0);
    frame(
        d.path(),
        &["next", "previous"],
        &["page=0/0 count=0 first=0 painted=false", "visible=0 "],
    );
}

#[test]
fn one_published_work_is_both_boundaries() {
    let d = published(1);
    page(&d, &["previous", "next"], 1, 1, &[1]);
}

#[test]
fn exactly_forty_works_have_no_empty_successor() {
    let d = published(40);
    page(&d, &["next"], 1, 1, &(1..=40).collect::<Vec<_>>());
}

#[test]
fn forty_first_work_is_the_only_tail_even_after_repeated_next() {
    let d = published(41);
    page(&d, &["next", "next"], 2, 2, &[41]);
}

#[test]
fn three_disjoint_pages_reconstruct_the_published_sequence() {
    let d = published(81);
    let mut all = ids(&d, &[]);
    assert_eq!(all.len(), 40);
    all.extend(ids(&d, &["next"]));
    assert_eq!(all.len(), 80);
    all.extend(ids(&d, &["next", "next"]));
    assert_eq!(all, (1..=81).collect::<Vec<_>>());
}

#[test]
fn back_from_a_partial_tail_restores_the_entire_previous_page() {
    let d = published(85);
    page(
        &d,
        &["next", "next", "previous"],
        2,
        3,
        &(41..=80).collect::<Vec<_>>(),
    );
}

#[test]
fn unpublished_holes_do_not_consume_slots_or_create_empty_pages() {
    let d = published(100);
    inject(
        d.path(),
        "UPDATE crawl_work SET release_state='candidate' WHERE work_id%3=0;",
    );
    let allowed: Vec<_> = (1..=100).filter(|n| n % 3 != 0).collect();
    page(&d, &[], 1, 2, &allowed[..40]);
    page(&d, &["next"], 2, 2, &allowed[40..]);
}

#[test]
fn a_hidden_middle_page_is_replaced_by_the_next_eligible_run() {
    let d = published(120);
    inject(
        d.path(),
        r#"INSERT INTO ui_pref(key,value) VALUES('waterfall_blacklist','["hidden"]');
        INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at)
        SELECT id,'["hidden"]','Y',1 FROM work WHERE id BETWEEN 41 AND 80;"#,
    );
    page(&d, &["next", "next"], 2, 2, &(81..=120).collect::<Vec<_>>());
}

#[test]
fn late_timestamp_moves_a_single_across_the_cut_before_pagination() {
    let d = published(41);
    inject(
        d.path(),
        "UPDATE work_source SET posted_at=99 WHERE work_id=3;",
    );
    let first: Vec<_> = (1..=41).filter(|&id| id != 3).collect();
    page(&d, &[], 1, 2, &first);
    page(&d, &["next"], 2, 2, &[3]);
}

#[test]
fn equal_dates_keep_stable_ids_across_the_cut() {
    let d = published(43);
    inject(
        d.path(),
        "UPDATE work_source SET posted_at=39 WHERE work_id>=39;",
    );
    page(&d, &["next"], 2, 2, &[41, 42, 43]);
}

#[test]
fn layout_change_and_resize_preserve_the_partial_tail() {
    let d = published(45);
    page(
        &d,
        &["next", "layout", "viewport=900x600"],
        2,
        2,
        &[41, 42, 43, 44, 45],
    );
}

#[test]
fn load_more_appends_the_tail_and_removes_the_terminal_button() {
    let d = published(45);
    let cards = ids(
        &d,
        &["viewport=1200x2200", "label=加载更多", "absent=加载更多"],
    );
    assert_eq!(cards, (1..=45).collect::<Vec<_>>());
}

#[test]
fn consecutive_appends_preserve_the_first_page_and_do_not_duplicate_the_seam() {
    let d = published(81);
    let cards = ids(
        &d,
        &["viewport=1200x4000", "label=加载更多", "label=加载更多"],
    );
    assert_eq!(cards, (1..=81).collect::<Vec<_>>());
}

#[test]
fn keyboard_seek_after_append_replaces_the_loaded_interval() {
    let d = published(82);
    page(
        &d,
        &["viewport=1200x2200", "label=加载更多", "next"],
        3,
        3,
        &[81, 82],
    );
}

#[test]
fn previous_after_append_returns_to_an_isolated_first_page() {
    let d = published(45);
    page(
        &d,
        &["viewport=1200x2200", "label=加载更多", "previous"],
        1,
        2,
        &(1..=40).collect::<Vec<_>>(),
    );
}
