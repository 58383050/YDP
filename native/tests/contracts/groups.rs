use super::*;

const FRESH: &str = "UPDATE crawl_work SET initial_site=1,released_at=90 WHERE work_id=2;";
const BLOCK: &str = r#"INSERT INTO ui_pref(key,value) VALUES('waterfall_blacklist','["rain"]');"#;
const DIMENSIONS: &str = r#"INSERT INTO work_version(id,work_id,source,source_pid,resolution,created_at)
    SELECT work_id,work_id,source,source_pid,CASE work_id WHEN 1 THEN '400x300' ELSE '900x600' END,1
    FROM work_source;
    INSERT INTO ui_pref(key,value) VALUES('waterfall_resolution_filter',
        '{"enabled":true,"root":{"kind":"cmp","axis":"width","op":"gte","value":900}}');"#;

fn subset(dir: &TempDir, facts: &[&str]) {
    frame(
        dir.path(),
        &[
            "next",
            "visible=新站（Y）刚入流 1 张作品",
            "label=只看新站",
            "visible=返回全部",
        ],
        facts,
    );
}

fn assert_anchor_and_peer(dir: &TempDir) {
    frame(
        dir.path(),
        &[
            "next",
            "visible=新站（Y）刚入流 1 张作品",
            "label=只看新站",
            "visible=返回全部",
            "open",
            "visible=Y 1",
            "label=›",
            "visible=Y 2",
        ],
        &["page=1/1 count=2 first=1 ", "detail=2 "],
    );
}

#[test]
fn a_single_unread_member_brings_its_old_anchor_but_not_the_next_post() {
    assert_anchor_and_peer(&seeded(FRESH));
}

#[test]
fn an_unread_anchor_also_includes_its_older_peer() {
    let dir = seeded("UPDATE crawl_work SET initial_site=1,released_at=90 WHERE work_id=1;");
    assert_anchor_and_peer(&dir);
}

#[test]
fn two_unread_seeds_do_not_duplicate_a_common_group() {
    let dir = seeded(
        "UPDATE crawl_work SET initial_site=1,released_at=90 WHERE work_id IN (1,2);
        INSERT INTO similarity_cluster_member(cluster_id,work_id) VALUES(1,4);",
    );
    frame(
        dir.path(),
        &[
            "next",
            "visible=新站（Y）刚入流 2 张作品",
            "label=只看新站",
            "open",
            "visible=Y 1",
            "label=›",
            "visible=Y 2",
            "label=›",
            "visible=Y 4",
        ],
        &["page=1/1 count=3 first=1 "],
    );
}

#[test]
fn an_unrelated_group_does_not_follow_an_unclustered_new_work() {
    let dir = seeded("UPDATE crawl_work SET initial_site=1,released_at=90 WHERE work_id=3;");
    subset(&dir, &["page=1/1 count=1 first=3 "]);
}

#[test]
fn a_blocked_peer_is_not_reintroduced_by_similarity() {
    let dir = seeded(FRESH);
    inject(dir.path(), BLOCK);
    inject(
        dir.path(),
        r#"INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at)
        VALUES(1,'["rain"]','Y',1);"#,
    );
    subset(&dir, &["page=1/1 count=1 first=2 "]);
}

#[test]
fn a_blocked_seed_cannot_pull_in_an_otherwise_visible_anchor() {
    let dir = seeded(FRESH);
    inject(dir.path(), BLOCK);
    inject(
        dir.path(),
        r#"INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at)
        VALUES(2,'["rain"]','Y',1);
        UPDATE crawl_work SET initial_site=1,released_at=90 WHERE work_id=5;"#,
    );
    frame(
        dir.path(),
        &["next", "label=只看新站"],
        &["page=1/1 count=1 first=5 "],
    );
}

#[test]
fn unreleased_group_members_remain_private() {
    let dir = seeded(FRESH);
    inject(
        dir.path(),
        "UPDATE crawl_work SET release_state='gate_pending' WHERE work_id=1;",
    );
    subset(&dir, &["page=1/1 count=1 first=2 "]);
}

#[test]
fn a_small_remote_peer_does_not_bypass_the_size_limit() {
    let dir = seeded(FRESH);
    inject(dir.path(), DIMENSIONS);
    subset(&dir, &["page=1/1 count=1 first=2 "]);
}

#[test]
fn a_present_original_can_accompany_a_seed_below_the_size_limit() {
    let dir = seeded(FRESH);
    inject(dir.path(), DIMENSIONS);
    inject(
        dir.path(),
        "INSERT INTO local_file(artist_id,rel_path,present,owned,version_id)
        VALUES(1,'synthetic/1.jpg',1,1,1),(1,'synthetic/3.jpg',1,1,3);",
    );
    frame(
        dir.path(),
        &[
            "next",
            "label=只看新站",
            "open",
            "visible=Y 1",
            "visible=400x300",
            "label=›",
            "visible=Y 2",
            "visible=900x600",
        ],
        &["page=1/1 count=2 first=1 "],
    );
    frame(dir.path(), &[], &["page=1/4 count=40 first=2 "]);
}

#[test]
fn a_missing_original_cannot_exempt_an_undersized_peer() {
    let dir = seeded(FRESH);
    inject(dir.path(), DIMENSIONS);
    inject(
        dir.path(),
        "INSERT INTO local_file(artist_id,rel_path,present,owned,version_id)
        VALUES(1,'synthetic/1.jpg',0,1,1);",
    );
    subset(&dir, &["page=1/1 count=1 first=2 "]);
}

#[test]
fn a_downloaded_work_cannot_seed_a_group_on_its_own() {
    let dir = seeded(FRESH);
    inject(dir.path(), "INSERT INTO work_version(id,work_id,source,source_pid,created_at) VALUES(2,2,'Y','2',1);
        INSERT INTO local_file(artist_id,rel_path,present,owned,version_id) VALUES(1,'synthetic/2.jpg',1,1,2);
        UPDATE crawl_work SET initial_site=1,released_at=90 WHERE work_id=6;");
    frame(
        dir.path(),
        &["next", "label=只看新站"],
        &["page=1/1 count=1 first=6 "],
    );
}

#[test]
fn returning_from_a_group_marks_only_the_seen_release_watermark() {
    let dir = seeded(FRESH);
    frame(
        dir.path(),
        &[
            "next",
            "label=只看新站",
            "label=返回全部",
            "absent=只看新站",
        ],
        &["page=2/4 count=40 first=41 "],
    );
    inject(
        dir.path(),
        "UPDATE crawl_work SET initial_site=1,released_at=91 WHERE work_id=9;",
    );
    subset(&dir, &["page=1/1 count=1 first=9 "]);
}
