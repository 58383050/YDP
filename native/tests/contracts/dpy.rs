use super::*;

// tests/integration/waterfall/653-r18-filter-modes.test.mjs
#[test]
fn strict_and_lenient_distinguish_a_missing_original_on_each_marker_platform() {
    for site in ["Y", "P", "D"] {
        let d = marked("UPDATE crawl_work SET release_state='candidate'
            WHERE work_id NOT BETWEEN 5 AND 9;
            INSERT INTO work_version(id,work_id,source,source_pid,created_at)
            VALUES(7,7,'Y','7',1),(8,8,'Y','8',1);
            INSERT INTO local_file(artist_id,rel_path,present,owned,version_id)
            VALUES(1,'missing.webp',0,1,7),(1,'present.webp',1,1,8);");
        if site != "Y" {
            inject(d.path(), &format!("INSERT INTO work_source(work_id,source,source_pid,posted_at)
                SELECT work_id,'{site}',source_pid,posted_at FROM work_source
                WHERE source='Y' AND work_id BETWEEN 5 AND 9;
                UPDATE dpy_marker SET platform='{site}'"));
        }
        placement::order(&d, &[6, 7, 9]);
        inject(d.path(), "UPDATE ui_pref SET value='lenient' WHERE key='waterfall_strict'");
        placement::order(&d, &[5, 6, 9]);
        gui(d.path(), &["label=仅排除已下载"]);
        placement::order(&d, &[6, 7, 9]);
    }
}

const MARK: &str = "INSERT INTO ui_pref(key,value) VALUES('waterfall_strict','strict');
    INSERT INTO dpy_marker(artist_id,platform,boundary_work_id,updated_at) VALUES(1,'Y',6,100);";
const RETRY: &str = "INSERT INTO crawl_task(id,round_id,artist_id,status,created_at,updated_at)
    VALUES(1,1,1,'done',1,2);
    INSERT INTO crawl_round(id,batch_id,kind,status,started_at) VALUES(2,'retry','full-rescan','closed',200);
    UPDATE crawl_work SET release_state='candidate' WHERE work_id=3;
    INSERT INTO crawl_work(round_id,source,work_id,artist_id,release_state,created_at)
    VALUES(2,'Y',3,1,'partial_released',201);";

fn marked(sql: &str) -> TempDir {
    let d = seeded(MARK);
    inject(d.path(), sql);
    d
}

fn first(d: &TempDir, id: u32) {
    frame(
        d.path(),
        &["open", &format!("visible=Y {id}")],
        &[&format!("first={id} "), &format!("detail={id} ")],
    );
}

#[test]
fn strict_keeps_the_marker_and_excludes_earlier_and_equal_timestamp_peers() {
    let d = marked("UPDATE work_source SET posted_at=6 WHERE work_id IN (3,7);");
    frame(
        d.path(),
        &["open", "visible=Y 6", "label=›", "visible=Y 8"],
        &["first=6 ", "detail=8 "],
    );
}

#[test]
fn missing_boundary_time_cannot_hide_dated_candidates() {
    first(
        &marked("UPDATE work_source SET posted_at=NULL WHERE work_id=6;"),
        1,
    );
}

#[test]
fn an_undated_work_survives_on_the_final_page() {
    let d = marked("UPDATE work_source SET posted_at=NULL WHERE work_id=3;");
    let (summary, cards) = layout::geometry(d.path(), &["next", "next", "next"]);
    assert!(summary.contains("page=4/4 count=36 "), "{summary}");
    let ids: Vec<_> = cards.iter().map(|card| card.id).collect();
    assert_eq!(ids, (126..=160).chain([3]).collect::<Vec<u32>>());
}

#[test]
fn a_different_artist_marker_has_no_effect() {
    first(&marked("UPDATE dpy_marker SET artist_id=2;"), 1);
}

#[test]
fn a_marker_without_a_matching_platform_date_has_no_effect() {
    first(&marked("UPDATE dpy_marker SET platform='D';"), 1);
}

#[test]
fn a_secondary_platform_can_hide_a_work_even_when_y_supplies_the_cover() {
    let d = marked(
        "UPDATE dpy_marker SET platform='D';
        INSERT INTO work_source(work_id,source,source_pid,posted_at)
        VALUES(6,'D','106',20),(1,'D','101',1),(2,'D','102',2);",
    );
    first(&d, 3);
}

#[test]
fn lenient_mode_ignores_the_marker_and_switching_back_restores_it() {
    let d = marked("UPDATE ui_pref SET value='lenient' WHERE key='waterfall_strict';");
    first(&d, 1);
    frame(d.path(), &["label=仅排除已下载"], &["first=6 "]);
    first(&d, 6);
}

#[test]
fn only_new_site_first_releases_strictly_after_the_mark_are_protected() {
    let d = marked(
        "UPDATE crawl_work SET released_at=101 WHERE work_id=1;
        UPDATE crawl_work SET initial_site=1,released_at=work_id+97 WHERE work_id IN (2,3,4);",
    );
    first(&d, 4);
    inject(d.path(), "UPDATE dpy_marker SET updated_at=101;");
    first(&d, 6);
}

#[test]
fn reading_a_site_does_not_move_the_dpy_boundary() {
    let d = marked("UPDATE crawl_work SET initial_site=1,released_at=101 WHERE work_id=3;");
    frame(
        d.path(),
        &["next", "label=显示全部", "absent=只看新站"],
        &["page=2/4 "],
    );
    first(&d, 3);
}

#[test]
fn a_repeated_release_cannot_renew_the_old_posts_exemption() {
    let d = marked(
        "INSERT INTO crawl_work(round_id,source,work_id,artist_id,release_state,
        initial_site,released_at,created_at) VALUES(1,'D',3,1,'released',1,201,201);",
    );
    first(&d, 6);
}

#[test]
fn new_site_scope_preserves_old_peers_even_after_a_marker_reset() {
    let d = marked("UPDATE crawl_work SET initial_site=1,released_at=50 WHERE work_id=2;");
    first(&d, 6);
    frame(
        d.path(),
        &[
            "next",
            "label=只看新站",
            "open",
            "visible=Y 1",
            "label=›",
            "visible=Y 2",
        ],
        &["count=2 first=1 "],
    );
}

#[test]
fn partial_recovery_after_an_unsuccessful_attempt_survives_without_local_files() {
    let d = marked(RETRY);
    first(&d, 3);
    inject(d.path(), "UPDATE crawl_round SET kind='mixed' WHERE id=2;");
    first(&d, 3);
}

#[test]
fn ordinary_incremental_retries_cannot_cross_the_boundary() {
    let d = marked(RETRY);
    inject(
        d.path(),
        "UPDATE crawl_round SET kind='incremental' WHERE id=2;",
    );
    first(&d, 6);
}

#[test]
fn an_earlier_release_disqualifies_recovery() {
    let d = marked(RETRY);
    inject(
        d.path(),
        "UPDATE crawl_work SET release_state='released' WHERE round_id=1 AND work_id=3;",
    );
    first(&d, 6);
}

#[test]
fn only_the_latest_receipt_for_the_same_source_and_pid_controls_recovery() {
    let d = marked(RETRY);
    inject(
        d.path(),
        r#"INSERT INTO crawl_task_event(task_id,ts,kind,detail_json)
        VALUES(1,2,'pair','{"source":"Y","sourcePid":"3","similarityOk":true}'),
              (1,3,'pair','{"source":"Y","sourcePid":"4","similarityOk":false}');"#,
    );
    first(&d, 6);
    inject(
        d.path(),
        r#"INSERT INTO crawl_task_event(task_id,ts,kind,detail_json)
        VALUES(1,4,'pair','{"source":"Y","sourcePid":"3","similarityOk":false}');"#,
    );
    first(&d, 3);
}

#[test]
fn recovery_does_not_override_the_resolution_requirement() {
    let d = marked(RETRY);
    inject(
        d.path(),
        r#"INSERT INTO work_version(work_id,source,source_pid,resolution,created_at)
        VALUES(3,'Y','3','320x220',1),(6,'Y','6','920x620',1);
        INSERT INTO ui_pref(key,value) VALUES('waterfall_resolution_filter',
        '{"enabled":true,"root":{"kind":"cmp","axis":"width","op":"gte","value":900}}');"#,
    );
    frame(d.path(), &["open", "visible=Y 6"], &["count=1 first=6 "]);
}

#[test]
fn recovery_requires_an_earlier_attempt_by_the_selected_artist() {
    let d = marked(RETRY);
    inject(
        d.path(),
        "UPDATE crawl_task SET artist_id=2 WHERE round_id=1;",
    );
    first(&d, 6);
}

#[test]
fn recovery_does_not_transfer_across_sources_of_the_same_work() {
    let d = marked(RETRY);
    inject(
        d.path(),
        "UPDATE crawl_work SET source='D' WHERE work_id=3 AND round_id=1;",
    );
    first(&d, 6);
}

#[test]
fn scrolling_never_advances_the_marker() {
    let d = marked("");
    marker_events::unchanged(d.path(), || frame(
        d.path(),
        &["next", "next", "next", "open", "back"],
        &["page=4/4 count=35 "],
    ));
    frame(d.path(), &[], &["page=4/4 count=35 first=126 "]);
    frame(
        d.path(),
        &["previous", "previous", "previous", "open", "visible=Y 6", "back"],
        &["page=1/4 count=40 first=6 "],
    );
    first(&d, 6);
}

#[test]
fn strict_recovery_excludes_present_files_on_both_sides_of_the_marker() {
    let d = marked(RETRY);
    inject(
        d.path(),
        "UPDATE crawl_work SET release_state='candidate' WHERE work_id=7;
        INSERT INTO crawl_work(round_id,source,work_id,artist_id,release_state,created_at)
        VALUES(2,'Y',7,1,'released',201);
        INSERT INTO work_version(id,work_id,source,source_pid,created_at)
        VALUES(3,3,'Y','3',1),(7,7,'Y','7',1);
        INSERT INTO local_file(artist_id,rel_path,present,owned,version_id)
        VALUES(1,'three.webp',1,1,3),(1,'seven.webp',1,1,7);",
    );
    frame(
        d.path(),
        &["open", "visible=Y 6", "label=›", "visible=Y 8"],
        &["first=6 ", "detail=8 "],
    );
    inject(
        d.path(),
        "UPDATE local_file SET present=0 WHERE version_id=3;",
    );
    first(&d, 3);
}

#[test]
fn switching_to_strict_from_a_later_page_restarts_at_the_boundary() {
    let d = marked("UPDATE ui_pref SET value='lenient' WHERE key='waterfall_strict';");
    frame(
        d.path(),
        &["next", "next", "label=仅排除已下载"],
        &["page=1/4 count=40 first=6 "],
    );
}
