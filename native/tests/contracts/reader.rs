use super::*;
use serde_json::json;

const FIELD: &str = "click=162,25";
const SHORT: &str = "UPDATE crawl_work SET release_state='candidate' WHERE work_id>85;";

#[test]
fn short_last_page_has_no_more_cards_or_next_page() {
    let dir = seeded(SHORT);
    let root = dir.path();
    frame(
        root,
        &[
            "next",
            "next",
            "next",
            "absent=加载更多",
            "open",
            "visible=1 / 5",
        ],
        &["page=3/3 count=5 first=81 ", "detail=81 "],
    );
    frame(
        root,
        &["next", "next", "previous", "open", "visible=1 / 40"],
        &["page=2/3 count=40 first=41 ", "detail=41 "],
    );
}

#[test]
fn page_submission_accepts_leading_zeroes_and_saturates_without_opening_detail() {
    let dir = seeded(SHORT);
    let root = dir.path();
    for (draft, expected) in [
        ("paste=000000000000000000002", "page=2/3 count=40 first=41 "),
        (
            "paste=1844674407370955161600000000000000001",
            "page=3/3 count=5 first=81 ",
        ),
    ] {
        let last = gui(root, &[FIELD, "select-all", draft, "open"]);
        assert!(
            last.contains(expected) && !last.contains("detail="),
            "{last}"
        );
        assert!(
            last.contains("panel=None") && last.contains("visited=0 "),
            "{last}"
        );
    }
}

#[test]
fn mixed_paste_cannot_replace_the_valid_page_draft_or_execute_its_numeric_prefix() {
    let dir = sample();
    frame(
        dir.path(),
        &[
            FIELD,
            "select-all",
            "paste=2",
            "select-all",
            "paste=3x",
            "open",
            "left",
            "right",
        ],
        &["page=2/4 count=40 first=41 ", "panel=None", "visited=0 "],
    );
}

#[test]
fn escape_in_page_editor_discards_draft_without_leaving_fullscreen() {
    let dir = sample();
    frame(
        dir.path(),
        &[
            "fullscreen",
            "next",
            FIELD,
            "select-all",
            "paste=4",
            "back",
            "visible=2",
        ],
        &["page=2/4 count=40 first=41 ", "panel=None fullscreen=true"],
    );
}

#[test]
fn arrows_submit_only_in_the_page_editor_and_stop_at_the_ends() {
    let dir = seeded(SHORT);
    let root = dir.path();
    frame(root, &["down"], &["page=1/3 count=40 first=1 "]);
    frame(
        root,
        &[FIELD, "up", "down", "down", "down", "right", "left"],
        &["page=3/3 count=5 first=81 ", "panel=None", "visited=0 "],
    );
    frame(
        root,
        &["next", FIELD, "up", "up", "left", "right"],
        &["page=1/3 count=40 first=1 ", "panel=None"],
    );
}

#[test]
fn settings_and_preview_own_input_until_closed_and_restore_the_reader_page() {
    let dir = sample();
    let root = dir.path();
    frame(
        root,
        &[
            "next",
            "settings",
            "next",
            "artists",
            "visible=浏览",
            "back",
        ],
        &["panel=None", "page=2/4 count=40 first=41 "],
    );
    let last = gui(
        root,
        &[
            "next",
            "open",
            "next",
            "visible=1 / 40",
            "label=›",
            "visible=2 / 40",
            "label=关闭",
        ],
    );
    assert!(
        last.contains("page=2/4 count=40 first=41 ") && last.contains("visited=2 "),
        "{last}"
    );
    assert!(!last.contains("detail="), "{last}");
}

#[test]
fn changing_selection_restarts_paging_and_an_empty_view_has_no_page_controls() {
    let dir = sample();
    let root = dir.path();
    frame(
        root,
        &[
            "next",
            "next",
            "artists",
            "label=重置勾选",
            "back",
            "visible=暂无作品 · 打开画师列表调整选择",
            "absent=40 Posts - Page [",
            "next",
            "open",
        ],
        &["page=0/0 count=0 first=0 ", "visited=0 "],
    );
    frame(
        root,
        &[
            "artists",
            "label=Studio 01",
            "back",
            "visible=40 Posts - Page [",
        ],
        &["page=1/4 count=40 first=1 ", "artist=Studio 01 "],
    );
}

#[test]
fn a_missing_cover_keeps_its_slot_and_does_not_prevent_paging_or_create_a_download() {
    let dir = sample();
    let root = dir.path();
    std::fs::remove_file(root.join("covers/1.webp")).unwrap();
    frame(
        root,
        &[
            "visible=暂无封面",
            "open",
            "visible=1 / 40",
            "label=›",
            "visible=2 / 40",
            "back",
            "next",
        ],
        &["page=2/4 count=40 first=41 ", "visited=2 "],
    );
    assert_eq!(json(root, &["download", "panel"])["running"], json!([]));
    assert_eq!(json(root, &["review", "feed"])["similarity"], "green");
}

#[test]
fn image_priority_selects_the_sort_timestamp_and_permanent_loss_changes_it() {
    let dir = seeded(
        "UPDATE work_source SET posted_at=10 WHERE work_id=3;
        INSERT INTO work_source(work_id,source,source_pid,posted_at)
        VALUES(3,'P','93',2),(3,'D','94',1);",
    );
    let root = dir.path();
    frame(
        root,
        &["open", "label=›", "label=›", "visible=Y 4"],
        &["detail=4 "],
    );
    inject(
        root,
        "UPDATE work_source SET status='unavailable_confirmed'
        WHERE work_id=3 AND source='Y';",
    );
    frame(
        root,
        &["open", "label=›", "label=›", "visible=P 93", "absent=D 94"],
        &["detail=3 "],
    );
}

#[test]
fn a_cluster_moves_intact_to_the_next_page_and_preview_walks_its_members_first() {
    let dir = seeded(
        "INSERT INTO similarity_cluster(id,round_id,artist_id,anchor_work_id)
        VALUES(2,1,1,40);
        INSERT INTO similarity_cluster_member(cluster_id,work_id) VALUES(2,40),(2,80),(2,100);",
    );
    let root = dir.path();
    frame(
        root,
        &["open", "visible=1 / 39"],
        &["page=1/5 count=39 first=1 "],
    );
    frame(
        root,
        &[
            "next",
            "open",
            "visible=Y 40",
            "label=›",
            "visible=Y 80",
            "label=›",
            "visible=Y 100",
            "label=›",
            "visible=Y 41",
            "visible=4 / 40",
        ],
        &["page=2/5 count=40 first=40 ", "detail=41 ", "visited=4 "],
    );
}

const TAGS: &str = r#"INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at)
    VALUES(1,'{"tags":["R18","Rose"]}','Y',1),(2,'["rosebud"]','Y',1),
          (3,'["ROSE"]','Y',1);"#;

#[test]
fn blacklist_matches_whole_tags_case_insensitively_and_removes_hidden_preview_peers() {
    let dir = seeded(TAGS);
    let root = dir.path();
    frame(root, &["open", "visible=Y 1"], &["detail=1 similar=2 "]);
    inject(
        root,
        r#"INSERT INTO ui_pref(key,value) VALUES('waterfall_blacklist','["rose"]');"#,
    );
    frame(
        root,
        &[
            "open",
            "visible=Y 2",
            "absent=相似 #1",
            "label=›",
            "visible=Y 4",
        ],
        &["page=1/4 count=40 first=2 ", "detail=4 "],
    );
    inject(
        root,
        "UPDATE ui_pref SET value='[]' WHERE key='waterfall_blacklist';",
    );
    frame(root, &["open", "visible=Y 1"], &["detail=1 similar=2 "]);
}

#[test]
fn a_matching_alternate_resolution_selects_that_source_without_duplicating_the_work() {
    let dir = seeded(
        r#"INSERT INTO work_source(work_id,source,source_pid) VALUES(1,'P','801'),(1,'D','901');
        INSERT INTO work_version(work_id,source,source_pid,resolution,created_at)
        VALUES(1,'Y','1','600x900',1),(1,'P','801','1200x900',2),
              (1,'D','901','1600x900',3),(2,'Y','2','900x900',1);
        INSERT INTO ui_pref(key,value) VALUES('waterfall_resolution_filter',
        '{"enabled":true,"root":{"kind":"cmp","axis":"width","op":"gte","value":1200}}');"#,
    );
    frame(
        dir.path(),
        &[
            "open",
            "visible=1 / 1",
            "visible=P 801",
            "visible=1200x900",
            "absent=600x900",
            "absent=1600x900",
            "absent=相似 #2",
        ],
        &["page=1/1 count=1 first=1 ", "detail=1 "],
    );
}

#[test]
fn fixed_a_and_d_aliases_move_preview_without_opening_their_gallery_drawers() {
    let dir = sample();
    frame(
        dir.path(),
        &["open", "downloads", "visible=2 / 40"],
        &["detail=2 ", "panel=None", "visited=2 "],
    );
    frame(
        dir.path(),
        &["open", "label=›", "artists", "visible=1 / 40"],
        &["detail=1 ", "panel=None", "visited=2 "],
    );
}

#[test]
fn leaving_zoom_resets_rotation_before_explicit_download_and_preserves_current_work() {
    let dir = sample();
    let root = dir.path();
    frame(
        root,
        &[
            "next",
            "open",
            "label=适应宽度",
            "label=旋转",
            "label=缩小",
            "absent=缩小",
            "label=下载原图",
            "visible=停止",
            "back",
            "visible=1 / 40",
        ],
        &["panel=None", "detail=41 ", "visited=1 "],
    );
    let board = json(root, &["download", "panel"]);
    let rows = board["running"].as_array().unwrap();
    assert_eq!(rows.len(), 1);
    assert_eq!(rows[0]["workId"], 41);
    assert_eq!(rows[0]["angle"], 0);
}
