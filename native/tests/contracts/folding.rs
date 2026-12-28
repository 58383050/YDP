use super::layout::boxes;
use super::*;

const SOURCES: &str = "INSERT INTO work_source(work_id,source,source_pid,posted_at)
    VALUES(41,'P','410',41),(41,'D','411',41);";

fn tail(sql: &str, expected: &[u32]) -> TempDir {
    let d = seeded(&format!(
        "UPDATE crawl_work SET release_state='candidate' WHERE work_id>43;
        {SOURCES}{sql}"
    ));
    let cards = boxes(d.path(), &["next"]);
    assert_eq!(cards.iter().map(|c| c.id).collect::<Vec<_>>(), expected);
    d
}

#[test]
fn three_posts_of_one_work_consume_one_slot_after_the_page_cut() {
    let d = tail("", &[41, 42, 43]);
    frame(
        d.path(),
        &[
            "next",
            "open",
            "visible=Y 41",
            "absent=P 410",
            "absent=D 411",
        ],
        &["page=2/2 count=3 first=41 ", "image=Y "],
    );
}

#[test]
fn losing_the_preferred_source_preserves_card_identity_and_navigation() {
    let d = tail(
        "UPDATE work_source SET status='unavailable_confirmed'
        WHERE source='Y' AND work_id=41;",
        &[41, 42, 43],
    );
    frame(
        d.path(),
        &["next", "open", "visible=P 410", "label=›", "visible=Y 42"],
        &["detail=42 ", "visited=2 "],
    );
}

#[test]
fn the_last_available_source_is_used_without_a_duplicate_placeholder() {
    let d = tail(
        "UPDATE work_source SET status='unavailable_confirmed'
        WHERE source IN ('Y','P') AND work_id=41;",
        &[41, 42, 43],
    );
    frame(d.path(), &["next", "open", "visible=D 411"], &["image=D "]);
}

#[test]
fn an_older_secondary_post_cannot_move_the_primary_across_the_seam() {
    tail(
        "UPDATE work_source SET posted_at=1 WHERE work_id=41 AND source<>'Y';",
        &[41, 42, 43],
    );
}

#[test]
fn identical_post_numbers_on_different_sites_do_not_merge_distinct_works() {
    tail(
        "UPDATE work_source SET source='P',source_pid='41' WHERE work_id=42;",
        &[41, 42, 43],
    );
}

#[test]
fn two_released_sites_still_feed_one_card_per_work() {
    tail(
        "INSERT INTO crawl_work(round_id,source,work_id,artist_id,created_at,release_state)
        VALUES(1,'P',41,1,9,'released');",
        &[41, 42, 43],
    );
}

#[test]
fn a_candidate_on_another_site_does_not_mask_the_published_identity() {
    tail(
        "INSERT INTO crawl_work(round_id,source,work_id,artist_id,created_at,release_state)
        VALUES(1,'P',41,1,9,'candidate');",
        &[41, 42, 43],
    );
}

#[test]
fn a_blocked_work_cannot_reenter_through_an_alternate_post() {
    tail(
        r#"INSERT INTO ui_pref(key,value) VALUES('waterfall_blacklist','["night"]');
        INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at)
        VALUES(41,'["night"]','D',1);"#,
        &[42, 43],
    );
}

#[test]
fn multiple_source_versions_of_the_same_album_page_fold_without_losing_siblings() {
    let d = seeded(&format!(
        "{SOURCES}
        UPDATE crawl_work SET release_state='candidate' WHERE work_id<>41;
        INSERT INTO work_version(id,work_id,source,source_pid,page_key,resolution,created_at)
        VALUES(1,41,'P','410','p0','800x600',1),(2,41,'D','411','p0','800x600',2),
              (3,41,'P','410','p1','900x600',3);"
    ));
    for page in 0..2 {
        std::fs::copy(
            d.path().join("covers/41.webp"),
            d.path().join(format!("covers/41_p{page}.webp")),
        )
        .unwrap();
    }
    let log = run(d.path(), &["headless", "geometry"]);
    let cards: Vec<_> = log
        .lines()
        .filter(|s| s.starts_with("card="))
        .map(|s| s.split_whitespace().next().unwrap())
        .collect();
    assert_eq!(cards, ["card=41:p0", "card=41:p1"]);
}

fn projection(edges: &str, changes: &str, ids: &[u32]) {
    let d = seeded(&format!(
        "UPDATE crawl_work SET release_state='candidate' WHERE work_id NOT BETWEEN 3 AND 6;
         UPDATE work_source SET source='D' WHERE work_id=4;
         UPDATE work_source SET source='P' WHERE work_id=6;
         INSERT INTO work_dedup_pair(artist_id,work_id,peer_work_id,decision,basis,updated_at,metrics_json)
         VALUES {edges};
         {changes}"
    ));
    assert_eq!(
        boxes(d.path(), &[])
            .iter()
            .map(|card| card.id)
            .collect::<Vec<_>>(),
        ids
    );
}

const VISUAL: &str = "(1,3,4,'strong_dup','strong_visual_v1',1,NULL)";

#[test]
fn confirmed_cross_platform_duplicates_collapse_before_pagination() {
    projection(VISUAL, "", &[3, 5, 6]);
    let d = seeded(
        "UPDATE crawl_work SET release_state='candidate' WHERE work_id>43;
         UPDATE work_source SET source='D' WHERE work_id=40;
         INSERT INTO work_dedup_pair(artist_id,work_id,peer_work_id,decision,basis,updated_at)
         VALUES(1,40,41,'strong_dup','strong_visual_v1',1);",
    );
    let first = (1..=39).chain([41]).collect::<Vec<_>>();
    super::paging::page(&d, &[], 1, 2, &first);
    super::paging::page(&d, &["next"], 2, 2, &[42, 43]);
}

#[test]
fn representative_priority_is_distinct_from_the_display_source_of_a_single_work() {
    projection("(1,3,6,'md5_equal','md5',1,NULL)", "", &[4, 5, 6]);
}

#[test]
fn a_strong_match_cannot_join_two_posts_from_one_site() {
    projection(
        "(1,3,5,'strong_dup','strong_visual_v1',1,NULL)",
        "",
        &[3, 4, 5, 6],
    );
}

#[test]
fn the_higher_score_wins_when_a_bridge_would_merge_two_y_posts() {
    projection(
        r#"(1,3,4,'strong_dup','strong_visual_v1',1,'{"score":0.91}'),
        (1,4,5,'strong_dup','strong_visual_v1',1,'{"score":0.99}')"#,
        "UPDATE work_source SET source='P' WHERE work_id=4;",
        &[3, 4, 6],
    );
}

#[test]
fn explicit_same_site_merge_can_fold_two_posts() {
    projection("(1,3,5,'manual_merged','manual',1,NULL)", "", &[3, 4, 6]);
}

#[test]
fn a_rejected_visual_match_never_hides_either_card() {
    projection(
        "(1,3,4,'not_dup','strong_visual_v1',1,NULL)",
        "",
        &[3, 4, 5, 6],
    );
}

#[test]
fn manual_separation_blocks_an_indirect_visual_merge() {
    projection(
        "(1,3,4,'strong_dup','strong_visual_v1',1,NULL),
        (1,4,6,'strong_dup','strong_visual_v1',1,NULL),
        (1,3,6,'manual_separated','manual',1,NULL)",
        "",
        &[3, 5, 6],
    );
}

#[test]
fn an_unreleased_preferred_work_cannot_hide_its_visible_peer() {
    projection(
        VISUAL,
        "UPDATE crawl_work SET release_state='candidate' WHERE work_id=3;",
        &[4, 5, 6],
    );
}

#[test]
fn the_hidden_duplicates_cluster_is_attached_to_the_visible_representative() {
    projection(
        VISUAL,
        "INSERT INTO similarity_cluster(id,round_id,artist_id,anchor_work_id)
        VALUES(2,1,1,4);
        INSERT INTO similarity_cluster_member(cluster_id,work_id) VALUES(2,4),(2,6);",
        &[3, 6, 5],
    );
}
