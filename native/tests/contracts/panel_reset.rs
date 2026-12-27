use super::artists::{SEARCH, artists, dated_artists};
use super::*;

const RESET: &str = "label=重置筛选";
const DATE: &str = "label=文件夹修改日期";
const NATURAL: &str = "visible=Artist 2|Artist 5|Artist 10|Studio 01";
const RECENT: &str = "visible=Artist 10|Artist 2|Artist 5|Studio 01";
const STABLE: &[&str] = &["artist=Studio 01 ", "page=2/4 count=40 first=44 "];

fn browse(d: &TempDir, actions: &[&str]) {
    let mut steps = vec!["next", "artists"];
    steps.extend_from_slice(actions);
    frame(d.path(), &steps, STABLE);
}

#[test]
fn reset_clears_alias_and_restores_name_order_in_one_action() {
    browse(
        &dated_artists(),
        &[
            DATE,
            RECENT,
            SEARCH,
            "paste=MyAlias",
            "visible=Artist 2",
            "absent=Artist 10",
            RESET,
            NATURAL,
            "visible=已选 1",
        ],
    );
}

#[test]
fn empty_search_reset_restores_rows_without_selecting_any_match() {
    browse(
        &dated_artists(),
        &[
            DATE,
            SEARCH,
            "paste=nobody",
            "visible=暂无匹配的画师",
            RESET,
            NATURAL,
            "label=已选",
            "visible=Studio 01",
            "absent=Artist 2",
        ],
    );
}

#[test]
fn reset_on_the_first_search_frame_rejects_a_late_uid_match() {
    browse(
        &artists(),
        &[
            SEARCH,
            "paste=UID7301",
            "first-frame=label=搜索",
            RESET,
            NATURAL,
            SEARCH,
            "paste=MyAlias",
            "visible=Artist 2",
            "absent=Artist 10",
        ],
    );
}

#[test]
fn switching_to_checked_rows_during_search_preserves_the_hidden_check() {
    browse(
        &artists(),
        &[
            SEARCH,
            "paste=UID73012",
            "first-frame=label=搜索",
            "label=已选",
            "visible=已选总数 1 · 当前筛选内已选 1|Studio 01",
            "absent=Artist 2",
            RESET,
            NATURAL,
        ],
    );
}

#[test]
fn reset_after_exact_uid_removes_the_remote_search_result() {
    browse(
        &artists(),
        &[
            SEARCH,
            "paste=UID7301",
            "label=搜索",
            "visible=Artist 10",
            "absent=Artist 2",
            RESET,
            NATURAL,
            SEARCH,
            "paste=MyAlias",
            "visible=Artist 2",
            "absent=Artist 10",
        ],
    );
}

#[test]
fn checked_filter_suspends_search_and_reset_discards_both() {
    browse(
        &dated_artists(),
        &[
            SEARCH,
            "paste=Artist",
            DATE,
            "visible=Artist 10|Artist 2|Artist 5",
            "label=已选",
            "visible=已选总数 1 · 当前筛选内已选 1",
            "visible=Studio 01",
            RESET,
            NATURAL,
            "visible=已选 1",
        ],
    );
}

#[test]
fn resetting_issues_does_not_acknowledge_the_pending_account() {
    let d = dated_artists();
    inject(
        d.path(),
        "UPDATE account SET status='pending_archive' WHERE account_uid='7301';",
    );
    browse(
        &d,
        &[
            DATE,
            "label=异常筛选",
            "visible=待人工确认 1 位画师|Artist 10",
            RESET,
            NATURAL,
            "absent=待人工确认 1 位画师",
            "label=异常筛选",
            "visible=待人工确认 1 位画师|Artist 10",
        ],
    );
}

#[test]
fn empty_issue_filter_can_be_reset_twice_without_losing_date_controls() {
    browse(
        &dated_artists(),
        &[
            "label=异常筛选",
            "visible=暂无匹配的画师",
            RESET,
            RESET,
            NATURAL,
            DATE,
            RECENT,
        ],
    );
}

#[test]
fn clearing_checks_under_a_filter_includes_hidden_people_and_keeps_the_query() {
    let d = artists();
    inject(d.path(), "INSERT INTO artist_selection VALUES(2),(3);");
    frame(
        d.path(),
        &[
            "artists",
            SEARCH,
            "paste=MyAlias",
            "visible=已选总数 3 · 当前筛选内已选 1",
            "label=重置勾选",
            "visible=已选总数 0 · 当前筛选内已选 0",
            "absent=Studio 01",
            "label=全选",
            RESET,
            "visible=已选 1",
            NATURAL,
        ],
        &["artist=Artist 2 "],
    );
    frame(d.path(), &[], &["artist=Artist 2 ", "first=41 "]);
}

#[test]
fn cancel_after_resorting_only_removes_visible_checks() {
    let d = dated_artists();
    inject(d.path(), "INSERT INTO artist_selection VALUES(2),(4);");
    frame(
        d.path(),
        &[
            "artists",
            SEARCH,
            "paste=Artist",
            DATE,
            "visible=Artist 10|Artist 2|Artist 5",
            "visible=已选总数 3 · 当前筛选内已选 2",
            "label=取消当前筛选内勾选",
            "visible=已选总数 1 · 当前筛选内已选 0",
            RESET,
            NATURAL,
        ],
        &["artist=Studio 01 "],
    );
    frame(d.path(), &["next"], STABLE);
}

#[test]
fn filtering_and_resetting_new_sites_keeps_the_unread_badge() {
    let d = dated_artists();
    inject(
        d.path(),
        "UPDATE crawl_work SET initial_site=1,released_at=80 WHERE work_id=42;",
    );
    browse(
        &d,
        &[
            DATE,
            "label=有新站图",
            "visible=Y +1",
            "absent=Artist 2",
            RESET,
            NATURAL,
            "visible=Y +1",
            "visible=已选 1",
        ],
    );
}
