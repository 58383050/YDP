use super::*;

const FIELD: &str = "click=162,25";
const TOP: &str = "visible=40 Posts - Page [";
const SECOND: &str = "page=2/4 count=40 first=41 ";

#[test]
fn escape_after_submission_restores_the_new_page_and_releases_the_keyboard() {
    let dir = sample();
    frame(
        dir.path(),
        &[
            "fullscreen",
            FIELD,
            "select-all",
            "paste=2",
            "open",
            "visible=2",
            "select-all",
            "paste=4",
            "visible=4",
            "back",
            "visible=2",
            "artists",
            "visible=重置勾选",
        ],
        &[SECOND, "panel=Some(Artists) fullscreen=true", "visited=0 "],
    );
}

#[test]
fn second_escape_can_leave_fullscreen_after_editor_cancellation() {
    let dir = sample();
    frame(
        dir.path(),
        &[
            "fullscreen",
            "next",
            FIELD,
            "select-all",
            "paste=3",
            "back",
            "visible=2",
            "back",
        ],
        &[SECOND, "panel=None fullscreen=false", "visited=0 "],
    );
}

#[test]
fn zero_is_rejected_and_escape_clears_the_message_without_submitting() {
    let dir = sample();
    frame(
        dir.path(),
        &[
            "fullscreen",
            "next",
            FIELD,
            "select-all",
            "paste=000",
            "open",
            "visible=请输入正整数页码",
            "back",
            "absent=请输入正整数页码",
            "visible=2",
        ],
        &[SECOND, "fullscreen=true", "visited=0 "],
    );
}

#[test]
fn clicking_outside_discards_the_draft_and_does_not_swallow_the_next_escape() {
    let dir = sample();
    frame(
        dir.path(),
        &[
            "fullscreen",
            "next",
            FIELD,
            "select-all",
            "paste=4",
            "visible=4",
            "click=50,32",
            "visible=2",
            "back",
        ],
        &[SECOND, "fullscreen=false", "visited=0 "],
    );
}

#[test]
fn editing_suppresses_page_and_window_shortcuts_until_blur() {
    let dir = sample();
    let log = run(
        dir.path(),
        &[
            "headless",
            "next",
            FIELD,
            "select-all",
            "paste=3",
            "next",
            "previous",
            "settings",
            "fullscreen",
            "theme",
            "layout",
            "visible=3",
        ],
    );
    let frames: Vec<_> = log.lines().filter(|s| s.starts_with("peak=")).collect();
    // Frame zero precedes the first input.
    for (index, key) in [(5, "next"), (6, "previous")] {
        assert!(frames[index].contains(SECOND), "after {key}: {log}");
    }
    let last = frames.last().unwrap();
    assert!(last.contains(SECOND), "{log}");
    assert!(last.contains("theme=light layout=masonry panel=None fullscreen=false"), "{log}");
    assert!(last.contains("visited=0 "), "{log}");
}

#[test]
fn scrolling_while_editing_preserves_the_toolbar_and_the_unsubmitted_page() {
    let dir = sample();
    frame(
        dir.path(),
        &[
            "viewport=1200x440",
            FIELD,
            "select-all",
            "paste=3",
            "hover=600,300",
            "scroll=-160",
            TOP,
            "visible=3",
            "open",
            "visible=3",
        ],
        &["page=3/4 count=40 first=81 ", "visited=0 "],
    );
}

#[test]
fn scrolling_down_hides_the_bar_and_returning_to_the_top_reveals_it() {
    let dir = sample();
    frame(
        dir.path(),
        &[
            "viewport=1200x440",
            TOP,
            "hover=600,300",
            "scroll=-200",
            "absent=40 Posts - Page [",
            "scroll=300",
            TOP,
        ],
        &["page=1/4 count=40 first=1 "],
    );
}

#[test]
fn switching_the_download_filter_resets_paging_and_persists_in_both_directions() {
    let dir = sample();
    let root = dir.path();
    frame(
        root,
        &["next", "label=仅排除已下载", "visible=仅看未下载"],
        &["page=1/4 count=40 first=1 ", "artist=Studio 01 "],
    );
    frame(
        root,
        &[
            "visible=仅看未下载",
            "next",
            "label=仅看未下载",
            "visible=仅排除已下载",
        ],
        &["page=1/4 count=40 first=1 "],
    );
    frame(
        root,
        &["visible=仅排除已下载", "absent=仅看未下载", "next"],
        &[SECOND],
    );
}

#[test]
fn cancelling_exit_restores_the_reader_without_touching_fullscreen_or_selection() {
    let dir = sample();
    frame(
        dir.path(),
        &[
            "next",
            "fullscreen",
            "click=1164,32",
            "visible=等待写入结束并退出程序？",
            "next",
            "label=继续浏览",
            "absent=等待写入结束并退出程序？",
        ],
        &[SECOND, "artist=Studio 01 ", "panel=None fullscreen=true"],
    );
}

#[test]
fn toolbar_theme_and_fullscreen_controls_are_independent_of_detail() {
    let dir = sample();
    frame(
        dir.path(),
        &["next", "click=1032,32", "click=1076,32"],
        &[
            SECOND,
            "theme=dark ",
            "panel=None fullscreen=true",
            "visited=0 ",
        ],
    );
    frame(
        dir.path(),
        &["open", "back"],
        &["theme=dark ", "fullscreen=false", "visited=1 "],
    );
}

#[test]
fn dashboard_button_toggles_without_changing_page_or_scheduling_a_crawl() {
    let dir = sample();
    let root = dir.path();
    frame(
        root,
        &[
            "next",
            "click=988,32",
            "visible=仪表盘 · 抓取状态",
            "click=988,32",
            "absent=仪表盘 · 抓取状态",
        ],
        &[SECOND, "panel=None"],
    );
    assert_eq!(
        json(root, &["review", "diagnostics"])["tasks"],
        serde_json::json!([])
    );
}

#[test]
fn preview_closes_before_fullscreen_and_restores_the_page_after_navigation() {
    let dir = sample();
    frame(
        dir.path(),
        &[
            "next",
            "fullscreen",
            "open",
            "visible=Y 41",
            "right",
            "visible=Y 42",
            "back",
            "absent=关闭",
            TOP,
        ],
        &[SECOND, "panel=None fullscreen=true", "visited=2 "],
    );
}

#[test]
fn unrelated_gallery_keys_do_not_change_an_open_preview_or_its_theme() {
    let dir = sample();
    frame(
        dir.path(),
        &[
            "open",
            "theme",
            "settings",
            "layout",
            "fullscreen",
            "visible=1 / 40",
            "visible=下载原图",
        ],
        &[
            "detail=1 ",
            "theme=light layout=masonry panel=None fullscreen=false",
        ],
    );
}

#[test]
fn rotating_one_preview_does_not_transfer_its_angle_to_the_next_download() {
    let dir = sample();
    let root = dir.path();
    frame(
        root,
        &[
            "open",
            "label=旋转",
            "label=›",
            "visible=Y 2",
            "label=下载原图",
        ],
        &["detail=2 ", "visited=2 "],
    );
    let panel = json(root, &["download", "panel"]);
    let rows = panel["running"].as_array().unwrap();
    assert_eq!(rows.len(), 1);
    assert_eq!(rows[0]["workId"], 2);
    assert_eq!(rows[0]["angle"], 0);
}

#[test]
fn revisiting_a_rotated_work_retains_its_own_angle_and_does_not_advance_on_download() {
    let dir = sample();
    let root = dir.path();
    frame(
        root,
        &[
            "open",
            "label=旋转",
            "label=旋转",
            "label=›",
            "label=旋转",
            "label=‹",
            "label=下载原图",
        ],
        &["detail=1 ", "visited=2 "],
    );
    let panel = json(root, &["download", "panel"]);
    assert_eq!(panel["running"][0]["workId"], 1);
    assert_eq!(panel["running"][0]["angle"], 180);
}
