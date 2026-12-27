use super::paging::{page, published};
use super::*;

fn group(anchor: u32, changes: &str) -> TempDir {
    let d = published(46);
    inject(
        d.path(),
        &format!(
            "INSERT INTO similarity_cluster(id,round_id,artist_id,anchor_work_id)
         VALUES(2,1,1,{anchor});
         INSERT INTO similarity_cluster_member(cluster_id,work_id)
         VALUES(2,{anchor}),(2,45),(2,46);
         {changes}"
        ),
    );
    d
}

fn cut(d: &TempDir, first: Vec<u32>, second: &[u32]) {
    page(d, &[], 1, 2, &first);
    page(d, &["next"], 2, 2, second);
}

#[test]
fn three_members_exactly_fill_the_last_three_slots() {
    cut(
        &group(38, ""),
        (1..=38).chain([45, 46]).collect(),
        &[39, 40, 41, 42, 43, 44],
    );
}

#[test]
fn two_spare_slots_cannot_split_a_three_member_group() {
    cut(
        &group(39, ""),
        (1..=38).collect(),
        &[39, 45, 46, 40, 41, 42, 43, 44],
    );
}

#[test]
fn a_group_anchored_on_the_first_tail_card_stays_expanded() {
    cut(
        &group(41, ""),
        (1..=40).collect(),
        &[41, 45, 46, 42, 43, 44],
    );
}

#[test]
fn removing_one_unpublished_peer_makes_the_remaining_pair_fit() {
    let d = group(
        39,
        "UPDATE crawl_work SET release_state='candidate' WHERE work_id=45;",
    );
    cut(&d, (1..=39).chain([46]).collect(), &[40, 41, 42, 43, 44]);
}

#[test]
fn a_blocked_anchor_leaves_the_surviving_pair_at_its_own_position() {
    let d = group(
        39,
        r#"INSERT INTO ui_pref(key,value) VALUES('waterfall_blacklist','["hide"]');
        INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at) VALUES(39,'["hide"]','Y',1);"#,
    );
    cut(
        &d,
        (1..=38).chain([40, 41]).collect(),
        &[42, 43, 44, 45, 46],
    );
}

#[test]
fn hiding_both_peers_releases_the_anchor_slot_to_ordinary_paging() {
    let d = group(
        39,
        "UPDATE crawl_work SET release_state='candidate' WHERE work_id>=45;",
    );
    cut(&d, (1..=40).collect(), &[41, 42, 43, 44]);
}

#[test]
fn qualified_tail_moves_the_entire_group_after_earlier_singles() {
    let d = group(
        39,
        "UPDATE similarity_cluster_member SET qualified_new=1 WHERE work_id=46;",
    );
    cut(
        &d,
        (1..=38).chain([40, 41]).collect(),
        &[42, 43, 44, 39, 45, 46],
    );
}

#[test]
fn latest_qualified_peer_wins_even_when_the_anchor_also_qualifies() {
    let d = group(
        39,
        "UPDATE similarity_cluster_member SET qualified_new=1 WHERE work_id IN (39,45);
        UPDATE work_source SET posted_at=42 WHERE work_id=45;",
    );
    cut(
        &d,
        (1..=38).chain([40, 41]).collect(),
        &[42, 39, 45, 46, 43, 44],
    );
}

#[test]
fn a_gated_qualified_peer_cannot_pull_the_pair_off_the_first_page() {
    let d = group(
        39,
        "UPDATE similarity_cluster_member SET qualified_new=1 WHERE work_id=46;
        UPDATE crawl_work SET release_state='candidate' WHERE work_id=46;",
    );
    cut(&d, (1..=39).chain([45]).collect(), &[40, 41, 42, 43, 44]);
}

#[test]
fn appending_after_a_short_nonterminal_page_does_not_skip_the_group() {
    let d = group(39, "");
    let cards = super::layout::boxes(
        d.path(),
        &["viewport=1200x2200", "label=加载更多", "absent=加载更多"],
    );
    let expected: Vec<_> = (1..=39).chain([45, 46]).chain(40..=44).collect();
    assert_eq!(
        cards.into_iter().map(|c| c.id).collect::<Vec<_>>(),
        expected
    );
}

#[test]
fn the_detail_sequence_includes_every_peer_before_the_next_single() {
    let d = group(39, "");
    frame(
        d.path(),
        &[
            "next",
            "open",
            "visible=Y 39",
            "visible=1 / 8",
            "label=›",
            "visible=Y 45",
            "label=›",
            "visible=Y 46",
            "label=›",
            "visible=Y 40",
        ],
        &["detail=40 ", "visited=4 "],
    );
}

#[test]
fn a_new_completed_round_reclaims_the_short_page_gap() {
    let d = group(39, "");
    let log = super::seeking::change(
        &d,
        &["next"],
        "INSERT INTO similarity_round(id,artist_id,status,created_at,completed_at,completed_seq)
         VALUES(2,1,'completed',200,210,2);",
        &["idle", "next", "geometry"],
    );
    assert!(log.contains("page=2/2 count=8 first=39 "), "{log}");
    assert!(log.contains("page=1/2 count=40 first=1 "), "{log}");
    let ids = super::layout::card_ids(&log);
    assert_eq!(ids, (41..=46).collect::<Vec<_>>());
}
