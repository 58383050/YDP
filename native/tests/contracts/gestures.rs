use super::*;

#[test]
fn clicking_the_image_hides_controls_and_a_second_click_restores_the_same_detail() {
    let dir = sample();
    frame(
        dir.path(),
        &[
            "open",
            "visible=下载原图",
            "click=600,400",
            "absent=下载原图",
            "absent=关闭",
            "click=600,400",
            "visible=下载原图",
            "visible=Y 1",
        ],
        &["detail=1 ", "visited=1 "],
    );
}

#[test]
fn hidden_controls_do_not_disable_navigation_or_trigger_a_download() {
    let dir = sample();
    frame(
        dir.path(),
        &[
            "open",
            "click=600,400",
            "right",
            "absent=下载原图",
            "click=600,400",
            "visible=Y 2",
            "visible=2 / 40",
        ],
        &["detail=2 ", "visited=2 "],
    );
    assert_eq!(
        json(dir.path(), &["download", "panel"])["running"],
        serde_json::json!([])
    );
}

#[test]
fn clicking_the_margin_returns_to_the_same_noninitial_page() {
    let dir = sample();
    let last = gui(
        dir.path(),
        &[
            "next",
            "open",
            "visible=Y 41",
            "click=74,156",
            "absent=下载原图",
        ],
    );
    assert!(
        last.contains("page=2/4 count=40 first=41 ") && !last.contains("detail="),
        "{last}"
    );
}

#[test]
fn changing_fit_mode_blocks_wheel_navigation_until_page_fit_is_selected() {
    let dir = sample();
    frame(
        dir.path(),
        &[
            "open",
            "label=适应高度",
            "scroll=-120",
            "visible=1 / 40",
            "label=适应页面",
            "idle",
            "scroll=-120",
            "visible=2 / 40",
            "visible=缩小",
        ],
        &["detail=2 ", "visited=2 "],
    );
}

#[test]
fn a_viewport_change_does_not_change_the_open_post_or_page_range() {
    let dir = sample();
    frame(
        dir.path(),
        &[
            "next",
            "open",
            "label=›",
            "viewport=800x720",
            "visible=Y 42",
            "viewport=1440x900",
            "visible=2 / 40",
            "label=关闭",
        ],
        &["page=2/4 count=40 first=41 ", "panel=None", "visited=2 "],
    );
}

#[test]
fn switching_layout_preserves_the_page_order_and_selection_on_restart() {
    let dir = sample();
    frame(
        dir.path(),
        &[
            "next",
            "layout",
            "open",
            "visible=Y 41",
            "label=›",
            "visible=Y 42",
        ],
        &[
            "page=2/4 count=40 first=41 ",
            "layout=justified",
            "artist=Studio 01 ",
        ],
    );
    frame(
        dir.path(),
        &["next", "open", "visible=Y 41"],
        &["layout=justified", "artist=Studio 01 "],
    );
}

#[test]
fn repeated_refresh_on_a_later_page_keeps_the_reader_and_notifications_stable() {
    let dir = sample();
    let root = dir.path();
    let before = json(root, &["review", "feed"]);
    frame(
        root,
        &["next", "refresh", "refresh", "open", "visible=Y 41"],
        &["page=2/4 count=40 first=41 ", "detail=41 "],
    );
    assert_eq!(json(root, &["review", "feed"])["cards"], before["cards"]);
}

#[test]
fn clearing_the_selection_removes_the_page_editor_and_blocks_open_until_reselected() {
    let dir = sample();
    frame(
        dir.path(),
        &[
            "toggle",
            "open",
            "absent=40 Posts - Page [",
            "visible=暂无作品 · 打开画师列表调整选择",
            "absent=下载原图",
        ],
        &["page=0/0 count=0 ", "visited=0 "],
    );
    frame(
        dir.path(),
        &["toggle", "open", "visible=Y 1"],
        &["page=1/4 count=40 ", "detail=1 "],
    );
}

#[test]
fn an_empty_result_search_does_not_change_the_existing_preview_sequence() {
    let dir = sample();
    frame(
        dir.path(),
        &[
            "next",
            "artists",
            "label=画师名 / 别名 / UID",
            "paste=Ghost artist",
            "visible=暂无匹配的画师",
            "label=重置筛选",
            "visible=Studio 01",
            "back",
            "click=110,155",
            "visible=Y 41",
            "label=›",
            "visible=Y 42",
        ],
        &["page=2/4 count=40 first=41 ", "artist=Studio 01 "],
    );
}

#[test]
fn a_preview_opened_on_a_single_remaining_work_does_not_wrap_or_cross_the_filter() {
    let dir = seeded("UPDATE crawl_work SET release_state='candidate' WHERE work_id<>77;");
    frame(
        dir.path(),
        &[
            "open",
            "label=‹",
            "visible=Y 77",
            "label=›",
            "visible=1 / 1",
            "scroll=-120",
            "visible=Y 77",
        ],
        &["count=1 first=77 ", "detail=77 ", "visited=1 "],
    );
}
