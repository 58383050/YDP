use super::*;
use crate::contracts::paging::page;

fn alternating(last: u32) -> TempDir {
    seeded(&format!(
        r#"INSERT INTO work_version(work_id,source,source_pid,resolution,created_at)
        SELECT work_id,source,source_pid,
            CASE WHEN work_id%2=0 THEN '800x600' ELSE '799x600' END,1
        FROM work_source WHERE work_id<={last};
        INSERT INTO ui_pref(key,value) VALUES('waterfall_resolution_filter',
        '{{"enabled":true,"root":{{"kind":"cmp","axis":"width","op":"gte","value":800}}}}');"#
    ))
}

fn evens(start: u32, end: u32) -> Vec<u32> {
    (start..=end).step_by(2).collect()
}

#[test]
fn scattered_matches_fill_the_first_page_and_leave_five_on_the_second() {
    let d = alternating(90);
    page(&d, &[], 1, 2, &evens(2, 80));
    page(&d, &["next"], 2, 2, &evens(82, 90));
}

#[test]
fn rejecting_the_first_tail_card_removes_the_last_page() {
    let d = alternating(82);
    page(&d, &["next"], 2, 2, &[82]);
    inject(
        d.path(),
        "UPDATE work_version SET resolution='799x600' WHERE work_id=82;",
    );
    page(&d, &["next"], 1, 1, &evens(2, 80));
}

#[test]
fn a_new_measurement_before_the_first_match_pushes_the_boundary_forward() {
    let d = alternating(80);
    inject(
        d.path(),
        "UPDATE work_version SET resolution='800x600' WHERE work_id=1;",
    );
    page(&d, &["next"], 2, 2, &[80]);
    let mut head = vec![1];
    head.extend(evens(2, 78));
    page(&d, &["next", "previous"], 1, 2, &head);
}

#[test]
fn an_extra_passing_version_cannot_create_a_phantom_tail() {
    let d = alternating(80);
    inject(
        d.path(),
        "INSERT INTO work_version(work_id,source,source_pid,resolution,created_at)
        VALUES(80,'Y','80','1000x600',2);",
    );
    page(&d, &["next"], 1, 1, &evens(2, 80));
}

#[test]
fn an_alternate_source_reorders_the_tail_by_its_own_publication_date() {
    let d = alternating(81);
    inject(
        d.path(),
        "INSERT INTO work_source(work_id,source,source_pid,posted_at)
        VALUES(81,'D','8081',1);
        INSERT INTO work_version(work_id,source,source_pid,resolution,created_at)
        VALUES(81,'D','8081','900x700',1);",
    );
    frame(
        d.path(),
        &["open", "visible=D 8081", "visible=900x700"],
        &["page=1/2 count=40 first=81 "],
    );
    page(&d, &["next"], 2, 2, &[80]);
}

#[test]
fn tag_exclusion_and_size_rejection_share_the_same_page_boundary() {
    let d = alternating(84);
    inject(
        d.path(),
        r#"INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at)
        VALUES(2,'["fog"]','Y',1),(3,'["fog"]','Y',1),(80,'["fog"]','Y',1);
        INSERT INTO ui_pref(key,value) VALUES('waterfall_blacklist','["FOG"]');"#,
    );
    let mut remaining = evens(4, 78);
    remaining.extend([82, 84]);
    page(&d, &["next"], 1, 1, &remaining);
}

#[test]
fn applying_a_stricter_axis_rewinds_even_when_page_two_still_exists() {
    let d = alternating(160);
    inject(
        d.path(),
        "UPDATE work_version SET resolution='800x800'
         WHERE work_id BETWEEN 4 AND 90 AND work_id%2=0;",
    );
    page(
        &d,
        &[
            "next", "open", "visible=Y 82", "back",
            "viewport=1200x2400", "settings", "label=标签与分辨率筛选",
            "label=高", "label=应用筛选并返回首页",
        ],
        1, 2, &evens(4, 82),
    );
    page(&d, &["next"], 2, 2, &evens(84, 90));
}

#[test]
fn applying_a_stricter_axis_on_page_two_reopens_page_one_even_if_empty() {
    let d = alternating(160);
    frame(
        d.path(),
        &[
            "next",
            "viewport=1200x2400",
            "settings",
            "label=标签与分辨率筛选",
            "label=高",
            "label=应用筛选并返回首页",
        ],
        &["page=0/0 count=0 first=0 ", "panel=None"],
    );
    frame(d.path(), &["next"], &["page=0/0 count=0 first=0 "]);
}

#[test]
fn a_released_match_cannot_pull_an_unreleased_neighbor_onto_a_third_page() {
    let d = alternating(161);
    inject(
        d.path(),
        "UPDATE work_version SET resolution='900x600' WHERE work_id=161;",
    );
    page(&d, &["next", "next"], 2, 2, &evens(82, 160));
}
