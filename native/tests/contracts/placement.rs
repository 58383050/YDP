use super::*;

fn collection(last: u32, changes: &str) -> TempDir {
    seeded(&format!(
        "UPDATE crawl_work SET release_state='candidate' WHERE work_id>{last};
         UPDATE work_source SET posted_at=work_id*10;
         {changes}"
    ))
}

// Walk the actual detail sequence. Checking just the first card misses split blocks.
pub(super) fn order(dir: &TempDir, ids: &[u32]) {
    let mut actions = vec!["open".to_owned()];
    for (i, id) in ids.iter().enumerate() {
        if i > 0 {
            actions.push("label=›".into());
        }
        actions.push(format!("visible=Y {id}"));
    }
    let steps = actions.iter().map(String::as_str).collect::<Vec<_>>();
    frame(
        dir.path(),
        &steps,
        &[
            &format!("page=1/1 count={} first={} ", ids.len(), ids[0]),
            &format!("visited={} ", ids.len()),
        ],
    );
}

#[test]
fn a_filtered_anchor_cannot_lend_its_earlier_date_to_a_lone_survivor() {
    let dir = collection(
        4,
        r#"UPDATE work_source SET posted_at=35 WHERE work_id=2;
        INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at) VALUES(1,'["fog"]','Y',1);
        INSERT INTO ui_pref(key,value) VALUES('waterfall_blacklist','["FOG"]');"#,
    );
    order(&dir, &[3, 2, 4]);
    inject(
        dir.path(),
        "UPDATE ui_pref SET value='[]' WHERE key='waterfall_blacklist';",
    );
    order(&dir, &[1, 2, 3, 4]);
}

#[test]
fn excluding_a_saved_anchor_does_not_delay_the_only_remaining_member() {
    let dir = collection(
        4,
        "UPDATE work_source SET posted_at=99 WHERE work_id=1;
        INSERT INTO work_version(id,work_id,source,source_pid,created_at) VALUES(1,1,'Y','1',1);
        INSERT INTO local_file(artist_id,rel_path,present,owned,version_id)
        VALUES(1,'solo/1.jpg',1,1,1);",
    );
    order(&dir, &[2, 3, 4]);
}

#[test]
fn a_size_rejected_anchor_keeps_two_survivors_adjacent_at_their_visible_rank() {
    let dir = collection(
        5,
        r#"INSERT INTO similarity_cluster_member(cluster_id,work_id) VALUES(1,5);
        INSERT INTO work_version(work_id,source,source_pid,resolution,created_at)
        SELECT work_id,source,source_pid,CASE work_id WHEN 1 THEN '500x899'
        WHEN 2 THEN NULL ELSE '500x900' END,1 FROM work_source WHERE work_id<=5;
        INSERT INTO ui_pref(key,value) VALUES('waterfall_resolution_filter',
        '{"enabled":true,"root":{"kind":"cmp","axis":"height","op":"gte","value":900}}');"#,
    );
    order(&dir, &[2, 5, 3, 4]);
}

#[test]
fn the_remaining_member_uses_its_matching_source_time_when_the_anchor_is_filtered() {
    let dir = collection(
        4,
        r#"INSERT INTO work_source(work_id,source,source_pid,posted_at)
        VALUES(2,'P','202',35);
        INSERT INTO work_version(work_id,source,source_pid,resolution,created_at) VALUES
        (1,'Y','1','1200x899',1),(2,'Y','2','1200x899',1),(2,'P','202','800x900',1),
        (3,'Y','3','900x900',1),(4,'Y','4',NULL,1);
        INSERT INTO ui_pref(key,value) VALUES('waterfall_resolution_filter',
        '{"enabled":true,"root":{"kind":"cmp","axis":"height","op":"gte","value":900}}');"#,
    );
    frame(
        dir.path(),
        &[
            "open",
            "visible=Y 3",
            "label=›",
            "visible=P 202",
            "visible=800x900",
            "absent=相似 #1",
            "label=›",
            "visible=Y 4",
        ],
        &["count=3 first=3 ", "detail=4 ", "visited=3 "],
    );
}

#[test]
fn gated_members_cannot_position_a_block_or_appear_as_preview_targets() {
    let dir = collection(
        4,
        "UPDATE crawl_work SET release_state='gate_pending' WHERE work_id=1;
        UPDATE work_source SET posted_at=35 WHERE work_id=2;
        UPDATE similarity_cluster_member SET qualified_new=1 WHERE work_id=1;",
    );
    order(&dir, &[3, 2, 4]);
    frame(
        dir.path(),
        &["open", "label=›", "absent=相似 #1"],
        &["detail=2 "],
    );
}

#[test]
fn a_released_new_image_moves_the_expanded_cluster_past_older_singles() {
    let dir = collection(
        5,
        "UPDATE work_source SET posted_at=45 WHERE work_id=2;
        UPDATE similarity_cluster_member SET qualified_new=1 WHERE work_id=2;",
    );
    order(&dir, &[3, 4, 1, 2, 5]);
}

#[test]
fn a_later_old_member_cannot_pull_a_qualified_block_to_the_end() {
    let dir = collection(
        5,
        "UPDATE work_source SET posted_at=90 WHERE work_id=1;
        UPDATE similarity_cluster_member SET qualified_new=1 WHERE work_id=2;",
    );
    order(&dir, &[2, 1, 3, 4, 5]);
}

#[test]
fn latest_of_several_qualified_members_sets_one_location_for_the_whole_block() {
    let dir = collection(
        7,
        "INSERT INTO similarity_cluster_member(cluster_id,work_id,qualified_new)
        VALUES(1,6,1),(1,7,0);
        UPDATE similarity_cluster_member SET qualified_new=1 WHERE work_id=2;",
    );
    order(&dir, &[3, 4, 5, 1, 2, 6, 7]);
}

#[test]
fn a_missing_new_date_does_not_override_another_known_qualified_time() {
    let dir = collection(
        5,
        "INSERT INTO similarity_cluster_member(cluster_id,work_id,qualified_new)
        VALUES(1,4,1);
        UPDATE similarity_cluster_member SET qualified_new=1 WHERE work_id=2;
        UPDATE work_source SET posted_at=NULL WHERE work_id=2;",
    );
    order(&dir, &[3, 1, 4, 2, 5]);
}

#[test]
fn a_timed_block_follows_equal_time_singles_and_precedes_undated_singles() {
    let dir = collection(
        4,
        "UPDATE work_source SET posted_at=20 WHERE work_id=3;
        UPDATE work_source SET posted_at=NULL WHERE work_id=4;
        UPDATE similarity_cluster_member SET qualified_new=1 WHERE work_id=2;",
    );
    order(&dir, &[3, 1, 2, 4]);
}

const TWO: &str = "INSERT INTO similarity_cluster(id,round_id,artist_id,anchor_work_id)
    VALUES(2,1,1,3);
    INSERT INTO similarity_cluster_member(cluster_id,work_id) VALUES(2,3),(2,4);
    UPDATE similarity_cluster_member SET qualified_new=1 WHERE work_id IN (2,4);";

#[test]
fn two_clusters_in_one_gap_follow_qualified_dates_instead_of_insertion_order() {
    let dir = collection(5, TWO);
    inject(
        dir.path(),
        "UPDATE work_source SET posted_at=45 WHERE work_id=2;",
    );
    order(&dir, &[3, 4, 1, 2, 5]);
}

#[test]
fn equal_cluster_dates_reuse_the_first_visible_rank_across_restarts() {
    let dir = collection(5, TWO);
    inject(
        dir.path(),
        "UPDATE work_source SET posted_at=5 WHERE work_id=3;
        UPDATE work_source SET posted_at=40 WHERE work_id=2;",
    );
    order(&dir, &[3, 4, 1, 2, 5]);
    order(&dir, &[3, 4, 1, 2, 5]);
}

#[test]
fn an_all_cluster_view_flushes_every_member_even_without_an_insertion_gap() {
    let dir = collection(4, TWO);
    inject(
        dir.path(),
        "UPDATE work_source SET posted_at=50 WHERE work_id=2;",
    );
    order(&dir, &[3, 4, 1, 2]);
}

#[test]
fn a_qualified_block_cannot_split_at_the_fortieth_slot() {
    let dir = collection(
        43,
        "UPDATE work_source SET posted_at=415 WHERE work_id=2;
        UPDATE similarity_cluster_member SET qualified_new=1 WHERE work_id=2;",
    );
    frame(
        dir.path(),
        &["open", "visible=1 / 39"],
        &["page=1/2 count=39 first=3 "],
    );
    frame(
        dir.path(),
        &[
            "next",
            "open",
            "visible=Y 1",
            "label=›",
            "visible=Y 2",
            "label=›",
            "visible=Y 42",
        ],
        &["page=2/2 count=4 first=1 ", "detail=42 "],
    );
}

#[test]
fn a_new_completed_empty_round_removes_old_groups_and_restores_chronology() {
    let dir = collection(
        4,
        "UPDATE work_source SET posted_at=35 WHERE work_id=2;
        UPDATE similarity_cluster_member SET qualified_new=1 WHERE work_id=2;",
    );
    order(&dir, &[3, 1, 2, 4]);
    inject(
        dir.path(),
        "INSERT INTO similarity_round(artist_id,status,created_at,completed_at,completed_seq)
        VALUES(1,'completed',200,210,2);",
    );
    order(&dir, &[1, 3, 2, 4]);
}
