use super::*;

const LIVE: &str = "INSERT INTO similarity_round(id,artist_id,status,created_at)
    VALUES(2,1,'running',200);
    UPDATE crawl_work SET initial_site=1,released_at=200 WHERE work_id=6;
    INSERT INTO similarity_pair(artist_id,round_id,work_id,peer_work_id,pair_state,pair_result,pair_origin,created_at)
    VALUES(1,2,5,6,'completed','match','new',200),
          (1,NULL,5,4,'completed','match','admission',201);";

const FILES: &str = "INSERT INTO work_version(id,work_id,source,source_pid,content_key,created_at)
    SELECT id,id,'Y',id,CASE id WHEN 4 THEN 'ABC' WHEN 2 THEN 'abc' ELSE 'other' END,1
    FROM work WHERE id IN (2,4,8);
    INSERT INTO local_file(artist_id,rel_path,present,owned,version_id)
    VALUES(1,'two.webp',1,1,2),(1,'four.webp',1,1,4),(1,'eight.webp',1,1,8);";

fn chain(extra: &str) -> TempDir {
    let dir = seeded(LIVE);
    inject(dir.path(), FILES);
    inject(dir.path(), extra);
    dir
}

fn subset(dir: &TempDir, expected: &[u32]) {
    let (summary, cards) = layout::geometry(
        dir.path(),
        &["next", "label=只看新站", "visible=返回全部"],
    );
    let page = format!("page=1/1 count={} first={} ", expected.len(), expected[0]);
    assert!(summary.contains(&page), "{summary}");
    let mut ids: Vec<_> = cards.iter().map(|card| card.id).collect();
    ids.sort_unstable();
    assert_eq!(ids, expected, "{summary}");
}

#[test]
fn admission_and_running_matches_are_bidirectional_before_publication() {
    let dir = seeded(LIVE);
    frame(
        dir.path(),
        &[
            "next",
            "label=只看新站",
            "open",
            "visible=Y 4",
            "label=›",
            "visible=Y 5",
            "label=›",
            "visible=Y 6",
        ],
        &["count=3 first=4 ", "detail=6 "],
    );
}

#[test]
fn an_owned_duplicate_connects_live_and_published_groups() {
    let dir = chain("");
    frame(
        dir.path(),
        &[
            "next",
            "label=只看新站",
            "open",
            "visible=Y 1",
            "label=›",
            "visible=Y 2",
            "label=›",
            "visible=Y 4",
            "label=›",
            "visible=Y 5",
            "label=›",
            "visible=Y 6",
        ],
        &["count=5 first=1 "],
    );
}

#[test]
fn cyclic_membership_and_multiple_seeds_emit_each_page_once() {
    let dir=chain("UPDATE crawl_work SET initial_site=1,released_at=201 WHERE work_id=1;
        INSERT INTO similarity_pair(artist_id,round_id,work_id,peer_work_id,pair_state,pair_result,pair_origin,created_at)
        VALUES(1,2,1,6,'completed','match','reused',201);");
    subset(&dir, &[1, 2, 4, 5, 6]);
}

#[test]
fn a_failed_or_negative_pair_never_connects_two_components() {
    let dir = chain("UPDATE similarity_pair SET pair_result='no_match' WHERE peer_work_id=4;");
    subset(&dir, &[5, 6]);
    inject(
        dir.path(),
        "UPDATE similarity_pair SET pair_state='failed',pair_result=NULL WHERE peer_work_id=6;",
    );
    subset(&dir, &[6]);
}

#[test]
fn old_pair_rows_do_not_override_the_last_published_clusters() {
    let dir = chain("UPDATE similarity_pair SET round_id=1 WHERE peer_work_id=6;");
    subset(&dir, &[6]);
}

#[test]
fn another_artists_admission_cannot_bridge_the_current_selection() {
    let dir = chain("UPDATE similarity_pair SET artist_id=2 WHERE peer_work_id=4;");
    subset(&dir, &[5, 6]);
}

#[test]
fn an_unreleased_intermediate_page_cannot_reveal_released_neighbors() {
    let dir = chain("UPDATE crawl_work SET release_state='gate_pending' WHERE work_id=5;");
    subset(&dir, &[6]);
}

#[test]
fn a_blacklisted_bridge_disconnects_its_whole_branch() {
    let dir = chain(
        r#"INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at)
        VALUES(4,'["rain"]','Y',1);
        INSERT INTO ui_pref(key,value) VALUES('waterfall_blacklist','["rain"]');"#,
    );
    subset(&dir, &[5, 6]);
}

#[test]
fn deleted_or_unowned_files_do_not_join_identical_keys() {
    let dir = chain("UPDATE local_file SET present=0 WHERE version_id=2;");
    subset(&dir, &[4, 5, 6]);
    inject(
        dir.path(),
        "UPDATE local_file SET present=1,owned=0 WHERE version_id=2;",
    );
    subset(&dir, &[4, 5, 6]);
}

#[test]
fn another_library_owners_copy_is_not_a_bridge() {
    let dir = chain("UPDATE local_file SET artist_id=2 WHERE version_id=4;");
    subset(&dir, &[4, 5, 6]);
}

#[test]
fn empty_and_unknown_content_keys_never_connect_files() {
    let dir = chain("UPDATE work_version SET content_key='';");
    subset(&dir, &[4, 5, 6]);
    inject(dir.path(), "UPDATE work_version SET content_key=NULL;");
    subset(&dir, &[4, 5, 6]);
}

#[test]
fn resolution_hides_a_remote_connector_without_cutting_reachable_originals() {
    let dir = chain(
        r#"INSERT INTO work_version(work_id,source,source_pid,resolution,created_at)
        SELECT id,'Y',id,CASE WHEN id=5 THEN '40x40' ELSE '900x700' END,1
        FROM work WHERE id NOT IN (2,4,8);
        UPDATE work_version SET resolution='40x40' WHERE id IN (2,4,8);
        INSERT INTO ui_pref(key,value) VALUES('waterfall_resolution_filter',
        '{"enabled":true,"root":{"kind":"cmp","axis":"width","op":"gte","value":900}}');"#,
    );
    subset(&dir, &[1, 2, 4, 6]);
}

#[test]
fn page_specific_matches_do_not_pull_in_siblings() {
    let dir = seeded(LIVE);
    inject(
        dir.path(),
        "UPDATE work_source SET source='P',image_count=2 WHERE work_id=5;
        INSERT INTO work_version(work_id,source,source_pid,page_key,created_at)
        VALUES(5,'P','5','p0',1),(5,'P','5','p1',1);
        UPDATE similarity_pair SET page_key=CASE peer_work_id WHEN 6 THEN 'p1' ELSE 'p0' END;",
    );
    for page in 0..2 {
        std::fs::copy(
            dir.path().join("covers/5.webp"),
            dir.path().join(format!("covers/5_p{page}.webp")),
        )
        .unwrap();
    }
    frame(
        dir.path(),
        &["next", "label=只看新站", "open", "visible=第 2 / 2 张"],
        &["count=2 first=5 ", "detail=5:p1 "],
    );
}

#[test]
fn a_second_published_group_follows_a_live_bridge_only_while_it_is_reachable() {
    let d = chain(
        "INSERT INTO similarity_cluster(id,round_id,artist_id,anchor_work_id)
        VALUES(2,1,1,4);
        INSERT INTO similarity_cluster_member(cluster_id,work_id) VALUES(2,4),(2,7);",
    );
    subset(&d, &[1, 2, 4, 5, 6, 7]);
    inject(
        d.path(),
        "UPDATE similarity_pair SET pair_result='no_match' WHERE peer_work_id=4;",
    );
    subset(&d, &[5, 6]);
}

#[test]
fn strict_history_and_blacklist_allow_only_the_reachable_original_and_seed() {
    let d = chain(
        r#"INSERT INTO ui_pref(key,value) VALUES('waterfall_strict','strict'),
        ('waterfall_blacklist','["rain"]');
        INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at) VALUES(5,'["rain"]','Y',1);
        INSERT INTO dpy_marker(artist_id,platform,boundary_work_id,updated_at) VALUES(1,'Y',10,210);
        INSERT INTO similarity_pair(artist_id,round_id,work_id,peer_work_id,pair_state,pair_result,pair_origin,created_at)
        VALUES(1,2,6,8,'completed','match','new',203);"#,
    );
    frame(
        d.path(),
        &[
            "next",
            "label=只看新站",
            "open",
            "visible=Y 6",
            "label=›",
            "visible=Y 8",
        ],
        &["count=2 first=6 ", "detail=8 "],
    );
}
