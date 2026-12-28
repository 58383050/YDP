use super::*;

const NAMES: &str = r#"INSERT INTO artist_name(id,artist_id,name,source) VALUES
    (2,1,'Dan','D'),(3,1,'Pix','P'),(4,1,'Wiki','ywiki');
    UPDATE artist SET source_names='{"ywiki":4,"y":1,"d":2,"p":3}' WHERE id=1;"#;
const POSTS: &str = "INSERT INTO work_source(work_id,source,source_pid,posted_at)
    VALUES(1,'P','101',1),(1,'D','102',1);";

#[test]
fn wiki_name_wins_then_falsified_names_fall_through_in_name_order() {
    let dir = seeded(NAMES);
    let root = dir.path();
    for (reject, name) in [(0, "Wiki"), (4, "Studio 01"), (1, "Dan"), (2, "Pix")] {
        inject(
            root,
            &format!("UPDATE artist_name SET is_falsified=1 WHERE id={reject};"),
        );
        frame(
            root,
            &["open", &format!("visible={name}")],
            &[&format!("artist={name} "), "image=Y tags=Y"],
        );
    }
}

#[test]
fn another_artists_name_id_cannot_supply_a_display_name() {
    let dir = seeded(
        r#"INSERT INTO artist(id,status) VALUES(2,'confirmed');
        INSERT INTO artist_name(id,artist_id,name,source) VALUES(2,2,'Unrelated','Y');
        UPDATE artist SET source_names='{"ywiki":2,"y":1}' WHERE id=1;"#,
    );
    frame(
        dir.path(),
        &["open", "absent=Unrelated", "visible=Studio 01"],
        &["artist=Studio 01 "],
    );
}

#[test]
fn name_and_tag_fallback_to_danbooru_does_not_change_the_pixiv_image_choice() {
    let dir = seeded(NAMES);
    let root = dir.path();
    inject(root, POSTS);
    inject(
        root,
        r#"UPDATE artist_name SET is_falsified=1 WHERE id IN (1,4);
        UPDATE work_source SET status='unavailable_confirmed' WHERE source='Y' AND work_id=1;
        INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at)
        VALUES(1,'["pastel"]','D',1);"#,
    );
    frame(
        root,
        &[
            "open",
            "visible=Dan",
            "visible=P 101",
            "visible=pastel",
            "absent=D 102",
        ],
        &["artist=Dan ", "image=P tags=D"],
    );
}

#[test]
fn inactive_and_unverified_sites_cannot_occupy_an_active_image_slot() {
    let dir = seeded(POSTS);
    let root = dir.path();
    inject(
        root,
        "INSERT INTO source_adapter(source,state,target_domain)
        VALUES('S','pending_verification','https://www.sakugabooru.com');
        INSERT INTO source_priority(dimension,source,position) VALUES('image','S',-1);
        INSERT INTO work_source(work_id,source,source_pid,posted_at) VALUES(1,'S','20',1);",
    );
    frame(root, &["open", "visible=Y 1"], &["image=Y tags=Y"]);
    inject(
        root,
        "UPDATE source_adapter SET state='active' WHERE source='S';",
    );
    frame(root, &["open", "visible=S 20"], &["image=S tags=S"]);
    inject(
        root,
        "UPDATE source_adapter SET state='disabled' WHERE source='S';",
    );
    frame(root, &["open", "absent=S 20"], &["image=Y tags=Y"]);
}

#[test]
fn a_first_party_image_slot_does_not_displace_an_available_classified_tag_source() {
    let dir = seeded(
        "INSERT INTO source_adapter(source,state) VALUES('ARTSTATION','active');
        INSERT INTO source_priority(dimension,source,position) VALUES('image','ARTSTATION',-1);
        INSERT INTO work_source(work_id,source,source_pid,posted_at) VALUES(1,'ARTSTATION','a1',1);",
    );
    let root = dir.path();
    frame(root, &["open"], &["image=ARTSTATION tags=Y"]);
    inject(
        root,
        "UPDATE work_source SET status='unavailable_confirmed' WHERE source='Y' AND work_id=1;",
    );
    frame(root, &["open"], &["image=ARTSTATION tags=ARTSTATION"]);
}

#[test]
fn fixed_subsequence_survives_reversed_legacy_positions_without_moving_an_extra_site() {
    let dir = seeded(POSTS);
    let root = dir.path();
    inject(
        root,
        "UPDATE source_priority SET position=CASE source WHEN 'D' THEN 0
        WHEN 'P' THEN 2 ELSE 3 END WHERE dimension='image';
        INSERT INTO source_adapter(source,state,target_domain)
        VALUES('S','active','https://www.sakugabooru.com');
        INSERT INTO source_priority(dimension,source,position) VALUES('image','S',1);
        INSERT INTO work_source(work_id,source,source_pid,posted_at) VALUES(1,'S','50',1);",
    );
    frame(root, &["open", "visible=Y 1"], &["image=Y tags=Y"]);
    inject(
        root,
        "UPDATE work_source SET status='unavailable_confirmed' WHERE work_id=1 AND source='Y';",
    );
    frame(root, &["open", "visible=S 50"], &["image=S tags=S"]);
    inject(
        root,
        "UPDATE source_adapter SET state='disabled' WHERE source='S';",
    );
    frame(root, &["open", "visible=P 101"], &["image=P tags=D"]);
}

#[test]
fn losing_both_classified_sources_keeps_the_last_tag_set_without_mixing_in_new_tags() {
    let dir = seeded(POSTS);
    let root = dir.path();
    inject(
        root,
        r#"INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at)
        VALUES(1,'["old-blue"]','Y',1);
        UPDATE work_source SET status='unavailable_confirmed'
        WHERE work_id=1 AND source IN ('Y','D');"#,
    );
    frame(
        root,
        &["open", "visible=old-blue", "visible=P 101"],
        &["image=P tags=P"],
    );
    inject(
        root,
        r#"UPDATE work_meta SET tags_json='["new-blue"]',meta_source='P',
        updated_at=2 WHERE work_id=1;"#,
    );
    frame(
        root,
        &["open", "absent=old-blue", "visible=new-blue"],
        &["image=P tags=P"],
    );
}

#[test]
fn repeated_publication_does_not_duplicate_a_card_or_change_the_page_boundary() {
    let dir = seeded(POSTS);
    inject(
        dir.path(),
        "INSERT INTO crawl_work(round_id,source,work_id,artist_id,release_state,created_at)
        VALUES(1,'P',1,1,'released',99),(1,'D',1,1,'released',100);",
    );
    frame(
        dir.path(),
        &[
            "open",
            "visible=Y 1",
            "label=›",
            "visible=Y 2",
            "back",
            "next",
        ],
        &["page=2/4 count=40 first=41 ", "visited=2 "],
    );
}

const SIZE_RULE: &str = r#"INSERT INTO ui_pref(key,value) VALUES('waterfall_resolution_filter',
    '{"enabled":true,"root":{"kind":"cmp","axis":"height","op":"gte","value":900}}');"#;

#[test]
fn unknown_dimensions_are_admitted_and_height_equality_is_inclusive() {
    let dir = seeded(SIZE_RULE);
    inject(
        dir.path(),
        "INSERT INTO work_version(work_id,source,source_pid,resolution,created_at)
        VALUES(1,'Y','1','1800x899',1),(2,'Y','2',NULL,1),(3,'Y','3','400x900',1);",
    );
    frame(
        dir.path(),
        &[
            "open",
            "visible=Y 2",
            "absent=1800x899",
            "label=›",
            "visible=400x900",
        ],
        &["page=1/1 count=2 first=2 ", "detail=3 "],
    );
    inject(
        dir.path(),
        "UPDATE work_version SET resolution='720x899' WHERE work_id=2;",
    );
    frame(
        dir.path(),
        &["open", "visible=Y 3"],
        &["page=1/1 count=1 first=3 "],
    );
}

#[test]
fn resolution_and_blacklist_intersect_before_computing_the_last_page() {
    let dir = seeded(SIZE_RULE);
    let root = dir.path();
    inject(
        root,
        r#"INSERT INTO work_version(work_id,source,source_pid,resolution,created_at)
        SELECT work_id,source,source_pid,'500x900',1 FROM work_source WHERE work_id<=42;
        INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at)
        VALUES(1,'["fog"]','Y',1),(2,'["Fog"]','Y',1);
        INSERT INTO ui_pref(key,value) VALUES('waterfall_blacklist','["fog"]');"#,
    );
    frame(
        root,
        &["next", "absent=加载更多"],
        &["page=1/1 count=40 first=3 "],
    );
    inject(
        root,
        "UPDATE ui_pref SET value='[]' WHERE key='waterfall_blacklist';",
    );
    frame(
        root,
        &["next", "open", "visible=1 / 2"],
        &["page=2/2 count=2 first=41 "],
    );
}

#[test]
fn multiple_matching_versions_still_yield_one_card_and_one_eligible_resolution() {
    let dir = seeded(SIZE_RULE);
    inject(
        dir.path(),
        "INSERT INTO work_version(work_id,source,source_pid,resolution,created_at)
        VALUES(1,'Y','1','800x600',1),(1,'Y','1','800x900',2),(1,'Y','1','800x900',3);",
    );
    frame(
        dir.path(),
        &["open", "visible=800x900", "absent=800x600", "visible=1 / 1"],
        &["page=1/1 count=1 first=1 ", "image=Y tags=Y"],
    );
}

#[test]
fn hiding_a_tag_preserves_its_cover_and_an_existing_download_request() {
    let dir = sample();
    let root = dir.path();
    let cover = root.join("covers/1.webp");
    let bytes = std::fs::read(&cover).unwrap();
    let receipt = json(root, &["download", "add", "1"]);
    let id = receipt["id"].as_i64().unwrap();
    assert_ne!(id, 0);
    let before = json(root, &["download", "panel"]);
    assert_eq!(before["running"].as_array().unwrap().len(), 1);
    assert_eq!(before["running"][0]["id"], id);
    assert_eq!(before["running"][0]["workId"], 1);
    inject(
        root,
        r#"INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at)
        VALUES(1,'["cloud"]','Y',1);
        INSERT INTO ui_pref(key,value) VALUES('waterfall_blacklist','["cloud"]');"#,
    );
    frame(root, &["open", "visible=Y 2"], &["detail=2 "]);
    let after = json(root, &["download", "panel"]);
    assert_eq!(after, before);
    assert_eq!(std::fs::read(cover).unwrap(), bytes);
    inject(root, "DELETE FROM ui_pref WHERE key='waterfall_blacklist';");
    frame(root, &["open", "visible=Y 1"], &["detail=1 "]);
}

#[test]
fn same_site_time_ties_use_numeric_platform_ids_instead_of_insertion_order() {
    let dir = seeded(
        "UPDATE crawl_work SET release_state='candidate' WHERE work_id NOT IN (3,4,5);
        UPDATE work_source SET posted_at=100,source_pid=CASE work_id
            WHEN 3 THEN '1000' WHEN 4 THEN '900' ELSE '200' END WHERE work_id IN (3,4,5);",
    );
    frame(
        dir.path(),
        &[
            "open",
            "visible=Y 200",
            "label=›",
            "visible=Y 900",
            "label=›",
            "visible=Y 1000",
        ],
        &["page=1/1 count=3 first=5 ", "detail=3 "],
    );
}

#[test]
fn publication_time_precedes_site_rank_and_site_rank_precedes_platform_id() {
    let dir = seeded(
        "UPDATE crawl_work SET release_state='candidate' WHERE work_id NOT BETWEEN 3 AND 6;
        UPDATE work_source SET source='D',posted_at=100 WHERE work_id=3;
        UPDATE work_source SET source='P',posted_at=100 WHERE work_id=4;
        UPDATE work_source SET posted_at=100 WHERE work_id=5;
        UPDATE work_source SET source='D',posted_at=99 WHERE work_id=6;",
    );
    frame(
        dir.path(),
        &[
            "open",
            "visible=D 6",
            "label=›",
            "visible=Y 5",
            "label=›",
            "visible=P 4",
            "label=›",
            "visible=D 3",
        ],
        &["page=1/1 count=4 first=6 ", "detail=3 "],
    );
}

#[test]
fn deleted_and_present_originals_are_distinct_from_never_downloaded_cards() {
    let dir = seeded(
        "UPDATE crawl_work SET release_state='candidate' WHERE work_id NOT BETWEEN 3 AND 5;
        INSERT INTO work_version(id,work_id,source,source_pid,created_at)
        VALUES(3,3,'Y','3',1),(4,4,'Y','4',1);
        INSERT INTO local_file(artist_id,rel_path,present,owned,version_id)
        VALUES(1,'synthetic/3.jpg',0,1,3),(1,'synthetic/4.jpg',1,1,4);",
    );
    let root = dir.path();
    frame(
        root,
        &["visible=仅排除已下载", "open", "visible=Y 5"],
        &["page=1/1 count=1 first=5 "],
    );
    frame(
        root,
        &[
            "label=仅排除已下载",
            "open",
            "visible=Y 3",
            "label=›",
            "visible=Y 5",
        ],
        &["page=1/1 count=2 first=3 ", "detail=5 "],
    );
}
