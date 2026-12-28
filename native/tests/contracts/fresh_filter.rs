use super::artists::{SEARCH, artists};
use super::filtered_counts::selected;
use super::*;

const FRESH: &str = "label=有新站图";
const ZERO: &str = "visible=已选总数 1 · 当前筛选内已选 0";
const EMPTY: &str = "visible=暂无匹配的画师";
const ONLY: &str = "visible=Artist 10";
const BADGE: &str = "visible=Y +1";
const ALL: &str = "label=全选";
const ONE: &str = "UPDATE crawl_work SET initial_site=1,released_at=80 WHERE work_id=42;";
const SECOND: &str = "UPDATE crawl_work SET initial_site=1,released_at=81 WHERE work_id=41;";

fn fresh(sql: &str) -> TempDir {
    let d = artists();
    inject(d.path(), sql);
    d
}

fn check(d: &TempDir, actions: &[&str], ids: &[i64]) {
    let mut steps = vec!["artists", FRESH];
    steps.extend_from_slice(actions);
    gui(d.path(), &steps);
    selected(d, ids);
}

#[test]
fn ordinary_releases_cannot_be_selected_as_fresh() {
    let d = fresh("UPDATE crawl_work SET released_at=90,initial_site=0 WHERE work_id=42;");
    check(&d, &[ZERO, EMPTY, ALL], &[1]);
}

#[test]
fn unstamped_first_site_is_not_an_unread_owner() {
    let d = fresh("UPDATE crawl_work SET initial_site=1,released_at=NULL WHERE work_id=42;");
    check(&d, &[ZERO, EMPTY, "absent=Y +1", ALL], &[1]);
}

#[test]
fn unreleased_remainder_cannot_inflate_the_artist_badge() {
    let d = fresh(ONE);
    inject(
        d.path(),
        "UPDATE crawl_work SET initial_site=1,released_at=85 WHERE work_id=161;",
    );
    check(&d, &[ZERO, ONLY, BADGE, "absent=Y +2", ALL], &[1, 2]);
}

#[test]
fn a_partial_release_is_selectable_before_the_other_owner_clears_the_gate() {
    let d = fresh(ONE);
    inject(d.path(), SECOND);
    inject(
        d.path(),
        "UPDATE crawl_work SET release_state='partial_released' WHERE work_id=42;
        UPDATE crawl_work SET release_state='gate_pending' WHERE work_id=41;",
    );
    check(&d, &[ZERO, ONLY, BADGE, "absent=Artist 2", ALL], &[1, 2]);
}

#[test]
fn two_owners_share_a_source_without_merging_their_selection() {
    let d = fresh(ONE);
    inject(d.path(), SECOND);
    check(
        &d,
        &[
            "visible=Artist 2|Artist 10",
            "absent=Artist 5",
            ALL,
            "visible=已选总数 3 · 当前筛选内已选 2",
        ],
        &[1, 2, 3],
    );
}

#[test]
fn acknowledgement_is_inclusive_and_scoped_to_one_owner() {
    let d = fresh(ONE);
    inject(d.path(), SECOND);
    inject(
        d.path(),
        "INSERT INTO artist_new_site_ack(artist_id,ack_released_at) VALUES(3,81);",
    );
    check(&d, &[ZERO, ONLY, "absent=Artist 2", ALL], &[1, 2]);
}

#[test]
fn a_release_after_the_watermark_reopens_the_artist_row() {
    let d = fresh(ONE);
    inject(
        d.path(),
        "INSERT INTO artist_new_site_ack(artist_id,ack_released_at) VALUES(2,80);",
    );
    check(&d, &[ZERO, EMPTY], &[1]);
    inject(
        d.path(),
        "UPDATE crawl_work SET released_at=81 WHERE work_id=42;",
    );
    check(&d, &[ZERO, ONLY, BADGE, ALL], &[1, 2]);
}

#[test]
fn bulk_cancel_preserves_hidden_checks_and_unread_state_across_restart() {
    const HIDDEN: &str = "visible=已选总数 2 · 当前筛选内已选 0";
    let d = fresh(ONE);
    inject(d.path(), "INSERT INTO artist_selection VALUES(2),(4);");
    check(
        &d,
        &[
            "visible=已选总数 3 · 当前筛选内已选 1",
            "label=取消当前筛选内勾选",
            HIDDEN,
        ],
        &[1, 4],
    );
    check(&d, &[HIDDEN, ONLY, BADGE], &[1, 4]);
}

#[test]
fn switching_between_pending_and_fresh_replaces_the_owner_set() {
    let d = fresh(ONE);
    inject(
        d.path(),
        "UPDATE account SET status='pending_archive' WHERE account_uid='73012';",
    );
    check(
        &d,
        &[
            ONLY,
            "label=异常筛选",
            "visible=Artist 2",
            "absent=Artist 10",
            FRESH,
            ONLY,
            "absent=Artist 2",
            ALL,
        ],
        &[1, 2],
    );
}

#[test]
fn toggling_fresh_off_restores_the_alias_scope_without_reading_the_badge() {
    let d = fresh(ONE);
    frame(
        d.path(),
        &[
            "next",
            "artists",
            SEARCH,
            "paste=MyAlias",
            FRESH,
            ONLY,
            BADGE,
            FRESH,
            "visible=Artist 2",
            "absent=Artist 10",
            "back",
        ],
        &["page=2/4 count=40 first=44 "],
    );
    check(&d, &[BADGE], &[1]);
}

#[test]
fn badge_opens_only_the_chosen_owner_even_with_another_unread_row() {
    let d = fresh(ONE);
    inject(d.path(), SECOND);
    inject(
        d.path(),
        "UPDATE crawl_work SET initial_site=1,released_at=83 WHERE work_id=43;
        UPDATE crawl_work SET artist_id=4 WHERE work_id=42;",
    );
    let (summary, cards) = super::layout::geometry(
        d.path(),
        &["artists", FRESH, "visible=Y +2", "label=Y +2"],
    );
    assert!(summary.contains("artist=Artist 5 "), "{summary}");
    assert!(summary.contains("count=2 first=42 "), "{summary}");
    assert_eq!(cards.iter().map(|card| card.id).collect::<Vec<_>>(), [42, 43]);
    selected(&d, &[4]);
    check(&d, &["visible=Artist 2", BADGE, "label=Y +1", "open", "visible=Y 41"], &[3]);
}
