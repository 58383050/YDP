use super::*;

fn trio() -> TempDir {
    seeded("UPDATE crawl_work SET release_state='candidate' WHERE work_id NOT BETWEEN 3 AND 5;")
}

// tests/integration/waterfall/view-ordering.test.js R02.
#[test]
fn fallback_date_and_click_target_switch_together_as_each_site_disappears() {
    let d = trio();
    inject(d.path(), "INSERT INTO work_source(work_id,source,source_pid,posted_at)
        VALUES(3,'D','903',2),(3,'P','703',6);");
    for (lost, first, post, url) in [
        ("Y", 4, "P 703", "https://www.pixiv.net/artworks/703"),
        ("P", 3, "D 903", "https://danbooru.donmai.us/posts/903"),
    ] {
        inject(d.path(), &format!("UPDATE work_source SET status='unavailable_confirmed'
            WHERE work_id=3 AND source='{lost}'"));
        let mut steps = vec!["open"];
        if first == 4 {
            steps.extend(["visible=Y 4", "label=›", "visible=Y 5", "label=›"]);
        }
        let link = format!("label={post}");
        let target = format!("url={url}");
        steps.extend(["absent=Y 3", &link, &target]);
        if lost == "P" {
            frame(d.path(), &["open","absent=P 703","visible=D 903",
                "label=›","visible=Y 4","label=›","visible=Y 5"], &["detail=5 "]);
        }
        frame(d.path(), &steps, &[&format!("count=3 first={first} "), "detail=3 "]);
    }
    inject(d.path(), "UPDATE work_source SET status='unavailable_confirmed' WHERE work_id=3");
    frame(d.path(), &["open","visible=Y 4","label=›","visible=Y 5",
        "label=›","absent=Y 3","absent=P 703","absent=D 903","url="],
        &["count=3 first=4 ", "detail=3 ", "image=- "]);
}

#[test]
fn missing_upload_dates_follow_every_known_date_even_when_discovered_first() {
    let dir = trio();
    inject(
        dir.path(),
        "UPDATE work_source SET posted_at=CASE work_id
        WHEN 5 THEN 9000000 WHEN 4 THEN 9900000 END;",
    );
    frame(
        dir.path(),
        &[
            "open",
            "visible=Y 5",
            "label=›",
            "visible=Y 4",
            "label=›",
            "visible=Y 3",
        ],
        &["page=1/1 count=3 first=5 ", "detail=3 "],
    );
}

#[test]
fn an_undated_preferred_source_does_not_borrow_an_older_alternate_date() {
    let dir = trio();
    inject(
        dir.path(),
        "UPDATE work_source SET posted_at=NULL WHERE work_id=3;
        INSERT INTO work_source(work_id,source,source_pid,posted_at) VALUES(3,'P','77',1);",
    );
    frame(
        dir.path(),
        &[
            "open",
            "visible=Y 4",
            "label=›",
            "visible=Y 5",
            "label=›",
            "visible=Y 3",
            "absent=P 77",
        ],
        &["detail=3 ", "image=Y "],
    );
}

#[test]
fn filling_in_a_missing_date_repositions_exactly_one_card_on_reopen() {
    let dir = trio();
    inject(
        dir.path(),
        "UPDATE work_source SET posted_at=NULL WHERE work_id=3;",
    );
    frame(dir.path(), &[], &["count=3 first=4 "]);
    inject(
        dir.path(),
        "UPDATE work_source SET posted_at=2 WHERE work_id=3;",
    );
    frame(
        dir.path(),
        &["open", "visible=Y 3", "label=›", "visible=Y 4"],
        &["count=3 first=3 "],
    );
}

#[test]
fn a_late_import_sorts_between_neighbors_even_with_a_newer_local_timestamp() {
    let dir = trio();
    inject(
        dir.path(),
        "UPDATE work SET created_at=999999 WHERE id=5;
        UPDATE work_source SET posted_at=CASE work_id WHEN 3 THEN 10 WHEN 5 THEN 11 ELSE 12 END;",
    );
    frame(
        dir.path(),
        &[
            "open",
            "visible=Y 3",
            "label=›",
            "visible=Y 5",
            "label=›",
            "visible=Y 4",
        ],
        &["detail=4 ", "visited=3 "],
    );
}

#[test]
fn a_dead_row_cannot_supply_either_the_date_or_the_post_link_of_its_replacement() {
    let dir = trio();
    inject(
        dir.path(),
        "UPDATE work_source SET status='unavailable_confirmed' WHERE work_id=3;
        INSERT INTO work_source(work_id,source,source_pid,posted_at) VALUES(3,'Y','903',90);",
    );
    frame(
        dir.path(),
        &[
            "open",
            "visible=Y 4",
            "label=›",
            "label=›",
            "absent=Y 3",
            "label=Y 903",
            "url=https://yande.re/post/show/903",
        ],
        &["count=3 first=4 ", "detail=3 "],
    );
}

#[test]
fn equal_time_and_site_keep_numeric_pid_order_independent_of_local_dates() {
    let dir = trio();
    inject(
        dir.path(),
        "UPDATE work SET created_at=1000-id;
        UPDATE work_source SET posted_at=1,source_pid=CASE work_id WHEN 3 THEN '2000'
        WHEN 4 THEN '0201' ELSE '800' END WHERE work_id BETWEEN 3 AND 5;",
    );
    frame(
        dir.path(),
        &[
            "open",
            "visible=Y 0201",
            "label=›",
            "visible=Y 800",
            "label=›",
            "visible=Y 2000",
        ],
        &["count=3 first=4 ", "detail=3 "],
    );
}

#[test]
fn unknown_cluster_anchor_moves_its_members_together_after_dated_singles() {
    let dir = seeded(
        "UPDATE crawl_work SET release_state='candidate' WHERE work_id>3;
        UPDATE work_source SET posted_at=NULL WHERE work_id=1;",
    );
    frame(
        dir.path(),
        &[
            "open",
            "visible=Y 3",
            "label=›",
            "visible=Y 1",
            "label=›",
            "visible=Y 2",
        ],
        &["count=3 first=3 ", "detail=2 similar=1 "],
    );
}

#[test]
fn late_backfill_at_the_page_boundary_displaces_the_previous_last_item() {
    let dir = seeded(
        "UPDATE crawl_work SET release_state='candidate' WHERE work_id>41;
        UPDATE work_source SET posted_at=posted_at*10;
        UPDATE work_source SET posted_at=395 WHERE work_id=41;",
    );
    let mut steps = vec!["open"];
    steps.extend(["label=›"; 38]);
    steps.extend([
        "visible=39 / 40",
        "visible=Y 39",
        "label=›",
        "visible=40 / 40",
        "visible=Y 41",
    ]);
    frame(dir.path(), &steps, &["page=1/2 count=40 ", "detail=41 "]);
    frame(
        dir.path(),
        &["next", "open", "visible=Y 40", "visible=1 / 1"],
        &["page=2/2 count=1 first=40 ", "detail=40 "],
    );
}

#[test]
fn a_catalog_timestamp_correction_is_visible_and_a_missing_recheck_preserves_it() {
    let dir = trio();
    let root = dir.path();
    inject(
        root,
        "INSERT INTO artist_fetch_scope VALUES(1);
        INSERT INTO account(id,artist_id,platform,account_uid) VALUES(9,1,'Y','echo');
        UPDATE work_source SET posted_at=posted_at*1000;",
    );
    let paths = transport::observe(
        |n, _| {
            (
                200,
                match n {
                    0 => br#"[{"id":3,"tags":"blue","created_at":6}]"#.to_vec(),
                    _ => br#"[{"id":3,"tags":"blue","created_at":null}]"#.to_vec(),
                },
            )
        },
        |port| {
            for batch in ["correct", "revisit"] {
                let report = json(
                    root,
                    &["crawl", "rescan", batch, &format!("local:{port}"), "1", "9"],
                );
                assert_eq!(report["tasks"][0]["last"]["count"], 1);
                frame(
                    root,
                    &[
                        "open",
                        "visible=Y 4",
                        "label=›",
                        "visible=Y 5",
                        "label=›",
                        "visible=Y 3",
                    ],
                    &["count=3 first=4 "],
                );
            }
        },
    );
    assert_eq!(paths.len(), 2);
}
