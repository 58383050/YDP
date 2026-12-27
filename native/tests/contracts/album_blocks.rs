use super::albums::album;
use super::*;

const FIRST: &str = "visible=第 1 / 12 张";
const MIDDLE: &str = "visible=第 2 / 12 张";
const LAST: &str = "visible=第 11 / 12 张";
const FOUR: &str = "visible=Y 4";
const FIVE: &str = "visible=Y 5";

fn sequence(changes: &str, labels: &[&str]) {
    let dir = album();
    inject(
        dir.path(),
        "UPDATE crawl_work SET release_state='released' WHERE work_id IN (4,5);
        INSERT INTO similarity_cluster(id,round_id,artist_id,anchor_work_id) VALUES(2,1,1,5);
        INSERT INTO similarity_cluster_member(cluster_id,work_id,page_key)
        VALUES(2,3,'p1'),(2,5,NULL);",
    );
    inject(dir.path(), changes);
    let mut steps = vec!["open"];
    for (index, label) in labels.iter().enumerate() {
        if index > 0 {
            steps.push("label=›");
        }
        steps.push(label);
    }
    let n = labels.len();
    let end = format!("visible={n} / {n}");
    steps.push(&end);
    frame(
        dir.path(),
        &steps,
        &[&format!("count={n} "), &format!("visited={n} ")],
    );
}

#[test]
fn a_later_anchor_takes_only_its_matching_album_page() {
    sequence("", &[FIRST, LAST, FOUR, FIVE, MIDDLE]);
}

#[test]
fn a_qualified_album_page_places_its_block_after_equal_date_siblings() {
    sequence(
        "UPDATE similarity_cluster_member SET qualified_new=1 WHERE work_id=3;",
        &[FIRST, LAST, MIDDLE, FIVE, FOUR],
    );
}

#[test]
fn two_qualified_members_use_the_later_post_without_reversing_the_pair() {
    sequence(
        "UPDATE similarity_cluster_member SET qualified_new=1 WHERE cluster_id=2;",
        &[FIRST, LAST, FOUR, MIDDLE, FIVE],
    );
}

#[test]
fn a_saved_member_leaves_no_duplicate_of_its_siblings() {
    sequence(
        "INSERT INTO local_file(artist_id,rel_path,present,owned,version_id)
        VALUES(1,'album/3-1.webp',1,1,2);",
        &[FIRST, LAST, FOUR, FIVE],
    );
}

#[test]
fn a_saved_sibling_does_not_break_the_middle_pages_group() {
    sequence(
        "INSERT INTO local_file(artist_id,rel_path,present,owned,version_id)
        VALUES(1,'album/3-0.webp',1,1,1);",
        &[LAST, FOUR, FIVE, MIDDLE],
    );
}

#[test]
fn losing_the_other_post_rejoins_the_middle_page_in_numeric_order() {
    sequence(
        "UPDATE crawl_work SET release_state='candidate' WHERE work_id=5;",
        &[FIRST, MIDDLE, LAST, FOUR],
    );
}

#[test]
fn two_versions_of_the_grouped_page_fill_only_one_detail_slot() {
    sequence(
        "INSERT INTO work_version(work_id,source,source_pid,page_key,resolution,created_at)
        VALUES(3,'P','3','p1','2000x900',4);",
        &[FIRST, LAST, FOUR, FIVE, MIDDLE],
    );
}

#[test]
fn two_pages_of_one_post_can_follow_separate_anchors() {
    sequence(
        "INSERT INTO similarity_cluster(id,round_id,artist_id,anchor_work_id) VALUES(3,1,1,4);
        INSERT INTO similarity_cluster_member(cluster_id,work_id,page_key)
        VALUES(3,3,'p0'),(3,4,NULL);",
        &[LAST, FOUR, FIRST, FIVE, MIDDLE],
    );
}

#[test]
fn multiple_siblings_inside_one_group_follow_numeric_order_after_its_anchor() {
    sequence(
        "INSERT INTO similarity_cluster_member(cluster_id,work_id,page_key)
        VALUES(2,3,'p10');",
        &[FIRST, FOUR, FIVE, MIDDLE, LAST],
    );
}

#[test]
fn superseding_the_completed_cluster_restores_the_original_album_sequence() {
    sequence(
        "INSERT INTO similarity_round(id,artist_id,status,created_at,completed_at,completed_seq)
        VALUES(2,1,'completed',200,210,2);",
        &[FIRST, MIDDLE, LAST, FOUR, FIVE],
    );
}
