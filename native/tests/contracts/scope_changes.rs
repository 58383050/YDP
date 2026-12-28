use super::artists::{SEARCH, artists, dated_artists};
use super::filtered_counts::selected;
use super::*;

const CHECK: &str = "click=20,@Artist 2";
const CANCEL: &str = "label=取消当前筛选内勾选";
const RESET: &str = "label=重置筛选";
const SECOND: &str = "page=2/4 count=40 first=44 ";
const FIRST: &str = "page=1/4 count=40 first=1 ";

fn from_second(d: &TempDir, steps: &[&str], page: &str, ids: &[i64]) {
    let mut actions = vec!["headless", "next", "geometry", "artists"];
    actions.extend_from_slice(steps);
    actions.push("back");
    let log = run(d.path(), &actions);
    let (before, after) = log.split_once("card=").expect(&log);
    let last = |text: &str| {
        text.lines().rev().find(|line| line.starts_with("peak=")).unwrap().to_owned()
    };
    assert!(last(before).contains("page=2/4 count=40 "), "{log}");
    assert!(last(after).contains(page), "{log}");
    selected(d, ids);
}

#[test]
fn adding_a_filtered_check_rebuilds_at_the_top() {
    from_second(
        &artists(),
        &[
            SEARCH,
            "paste=MyAlias",
            CHECK,
            "visible=已选总数 2 · 当前筛选内已选 1",
        ],
        FIRST,
        &[1, 3],
    );
}

#[test]
fn cancelling_an_unchecked_match_leaves_the_reader_on_page_two() {
    from_second(
        &artists(),
        &[
            SEARCH,
            "paste=MyAlias",
            CANCEL,
            "visible=已选总数 1 · 当前筛选内已选 0",
        ],
        SECOND,
        &[1],
    );
}

#[test]
fn empty_filter_select_all_does_not_rewind_the_reader() {
    from_second(
        &artists(),
        &[
            SEARCH,
            "paste=NothingHere",
            "visible=暂无匹配的画师",
            "label=全选",
            RESET,
            "visible=已选 1",
        ],
        SECOND,
        &[1],
    );
}

#[test]
fn selecting_an_already_checked_search_hit_does_not_rewind() {
    from_second(
        &artists(),
        &[
            SEARCH,
            "paste=Studio",
            "label=全选",
            "visible=已选总数 1 · 当前筛选内已选 1",
        ],
        SECOND,
        &[1],
    );
}

#[test]
fn shortcut_after_resort_adds_all_three_matches_and_rewinds() {
    from_second(
        &dated_artists(),
        &[
            SEARCH,
            "paste=Artist",
            "label=文件夹修改日期",
            "visible=Artist 10|Artist 2|Artist 5",
            "select-all",
            "visible=已选总数 4 · 当前筛选内已选 3",
        ],
        FIRST,
        &[1, 2, 3, 4],
    );
}

#[test]
fn actual_range_change_rewinds_even_when_the_first_owner_is_hidden() {
    from_second(
        &artists(),
        &[
            SEARCH,
            "paste=Artist",
            CHECK,
            "shift-click=20,@Artist 10",
            "visible=已选总数 4 · 当前筛选内已选 3",
        ],
        FIRST,
        &[1, 2, 3, 4],
    );
}

#[test]
fn removing_a_visible_check_rewinds_and_retains_hidden_owner() {
    let d = artists();
    inject(d.path(), "INSERT INTO artist_selection VALUES(3);");
    from_second(
        &d,
        &[
            SEARCH,
            "paste=MyAlias",
            CHECK,
            "visible=已选总数 1 · 当前筛选内已选 0",
        ],
        FIRST,
        &[1],
    );
}

#[test]
fn cancelling_a_subset_rewinds_without_clearing_its_siblings() {
    let d = artists();
    inject(d.path(), "INSERT INTO artist_selection VALUES(2),(3),(4);");
    from_second(
        &d,
        &[
            SEARCH,
            "paste=73012",
            CANCEL,
            "visible=已选总数 3 · 当前筛选内已选 0",
        ],
        FIRST,
        &[1, 2, 4],
    );
}

#[test]
fn full_reset_clears_hidden_checks_even_when_the_search_is_empty() {
    let d = artists();
    inject(d.path(), "INSERT INTO artist_selection VALUES(2),(3);");
    gui(
        d.path(),
        &[
            "artists",
            SEARCH,
            "paste=NotFound",
            "visible=暂无匹配的画师",
            "label=重置勾选",
            "visible=已选总数 0 · 当前筛选内已选 0",
            RESET,
            "visible=已选 0",
        ],
    );
    selected(&d, &[]);
    gui(
        d.path(),
        &[
            "artists",
            "visible=已选 0",
            "label=已选",
            "visible=暂无匹配的画师",
        ],
    );
}

#[test]
fn toggling_checked_view_restores_the_alias_and_its_intersection() {
    let d = artists();
    inject(d.path(), "INSERT INTO artist_selection VALUES(2),(3);");
    gui(
        d.path(),
        &[
            "artists",
            SEARCH,
            "paste=MyAlias",
            "visible=已选总数 3 · 当前筛选内已选 1",
            "label=已选",
            "visible=已选总数 3 · 当前筛选内已选 3",
            "visible=Artist 2|Artist 10|Studio 01",
            "label=已选",
            "visible=已选总数 3 · 当前筛选内已选 1",
            "absent=Artist 10",
        ],
    );
    selected(&d, &[1, 2, 3]);
}

#[test]
fn removing_a_row_in_checked_view_updates_the_resumed_query() {
    let d = artists();
    inject(d.path(), "INSERT INTO artist_selection VALUES(2),(3);");
    gui(
        d.path(),
        &[
            "artists",
            SEARCH,
            "paste=MyAlias",
            "label=已选",
            CHECK,
            "visible=已选总数 2 · 当前筛选内已选 2",
            "absent=Artist 2",
            "label=已选",
            "visible=Artist 2",
            "visible=已选总数 2 · 当前筛选内已选 0",
        ],
    );
    selected(&d, &[1, 2]);
}

#[test]
fn moving_between_disjoint_queries_never_transfers_checks() {
    let d = artists();
    gui(
        d.path(),
        &[
            "artists",
            SEARCH,
            "paste=MyAlias",
            "label=全选",
            RESET,
            SEARCH,
            "paste=7301",
            "visible=Artist 10",
            "visible=已选总数 2 · 当前筛选内已选 0",
            "label=全选",
            RESET,
            SEARCH,
            "paste=MyAlias",
            CANCEL,
            "visible=已选总数 2 · 当前筛选内已选 0",
        ],
    );
    selected(&d, &[1, 2]);
}
