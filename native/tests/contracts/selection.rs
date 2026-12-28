use super::artists::{SEARCH, artists};
use super::*;

fn pending() -> TempDir {
    let dir = artists();
    inject(
        dir.path(),
        "UPDATE account SET status='pending_archive' WHERE account_uid='7301';
        INSERT INTO account(artist_id,platform,account_uid,status) VALUES
        (2,'Y','100','pending_archive'),(4,'D','200','pending_archive');",
    );
    dir
}

const ISSUES: &str = "label=异常筛选";
const TWO: &str = "visible=待人工确认 2 位画师";
const UNCHANGED: &[&str] = &["artist=Studio 01 ", "page=2/4 count=40 first=44 "];

#[test]
fn two_tasks_for_one_person_contribute_one_row_and_one_person() {
    let dir = pending();
    frame(
        dir.path(),
        &[
            "next",
            "artists",
            "absent=待人工确认 2 位画师",
            ISSUES,
            TWO,
            "visible=已选总数 1 · 当前筛选内已选 0|Artist 5|Artist 10",
            "unique=Artist 5",
            "unique=Artist 10",
            "absent=Artist 2",
        ],
        UNCHANGED,
    );
}

#[test]
fn pending_people_and_checked_people_are_independent_counts() {
    let dir = pending();
    inject(dir.path(), "INSERT INTO artist_selection VALUES(4);");
    frame(
        dir.path(),
        &[
            "artists",
            ISSUES,
            TWO,
            "visible=已选总数 2 · 当前筛选内已选 1",
        ],
        &["artist=Studio 01,Artist 5 "],
    );
}

#[test]
fn no_pending_tasks_means_an_empty_filter_even_with_checked_people() {
    let dir = artists();
    frame(
        dir.path(),
        &[
            "next",
            "artists",
            ISSUES,
            "visible=待人工确认 0 位画师",
            "visible=暂无匹配的画师",
            "visible=已选总数 1 · 当前筛选内已选 0",
            "label=全选",
            "label=取消当前筛选内勾选",
        ],
        UNCHANGED,
    );
}

#[test]
fn entering_issues_suspends_the_alias_and_leaving_reapplies_it() {
    let dir = pending();
    frame(
        dir.path(),
        &[
            "next",
            "artists",
            SEARCH,
            "paste=myalias",
            "visible=Artist 2",
            ISSUES,
            TWO,
            "absent=Artist 2",
            "visible=Artist 5|Artist 10",
            ISSUES,
            "absent=待人工确认 2 位画师",
            "visible=Artist 2",
            "absent=Artist 5",
            "absent=Artist 10",
        ],
        UNCHANGED,
    );
}

#[test]
fn typing_a_new_name_exits_issues_instead_of_intersecting_them() {
    let dir = pending();
    frame(
        dir.path(),
        &[
            "next",
            "artists",
            ISSUES,
            TWO,
            SEARCH,
            "paste=MyAlias",
            "absent=待人工确认 2 位画师",
            "visible=Artist 2",
            "absent=Artist 10",
        ],
        UNCHANGED,
    );
}

#[test]
fn manual_exit_restores_the_full_list_and_removes_the_issue_count() {
    let dir = pending();
    frame(
        dir.path(),
        &[
            "next",
            "artists",
            ISSUES,
            TWO,
            ISSUES,
            "visible=已选 1",
            "visible=Artist 2|Artist 5|Artist 10|Studio 01",
            "absent=待人工确认 2 位画师",
        ],
        UNCHANGED,
    );
}

#[test]
fn selecting_all_pending_artists_keeps_the_hidden_check_across_restart() {
    let dir = pending();
    frame(
        dir.path(),
        &[
            "next",
            "artists",
            ISSUES,
            "label=全选",
            TWO,
            "visible=已选总数 3 · 当前筛选内已选 2",
        ],
        &["page=1/4 count=40 first=1 "],
    );
    frame(
        dir.path(),
        &[
            "artists",
            "label=已选",
            "visible=Artist 5|Artist 10|Studio 01",
            "absent=Artist 2",
        ],
        &["artist=Studio 01,Artist 10,Artist 5 "],
    );
}

#[test]
fn cancel_in_issues_preserves_other_selected_artists_on_disk() {
    let dir = pending();
    inject(
        dir.path(),
        "INSERT INTO artist_selection VALUES(2),(3),(4);",
    );
    frame(
        dir.path(),
        &[
            "artists",
            ISSUES,
            "visible=已选总数 4 · 当前筛选内已选 2",
            "label=取消当前筛选内勾选",
            TWO,
            "visible=已选总数 2 · 当前筛选内已选 0",
        ],
        &["artist=Studio 01,Artist 2 "],
    );
    frame(
        dir.path(),
        &["artists", "visible=已选 2"],
        &["artist=Studio 01,Artist 2 "],
    );
}

#[test]
fn switching_to_checked_rows_does_not_apply_the_previous_issue_filter() {
    let dir = pending();
    frame(
        dir.path(),
        &[
            "next",
            "artists",
            ISSUES,
            TWO,
            "label=已选",
            "visible=已选总数 1 · 当前筛选内已选 1|Studio 01",
            "absent=待人工确认 2 位画师",
            "absent=Artist 5",
            "absent=Artist 10",
        ],
        UNCHANGED,
    );
}

#[test]
fn unread_and_pending_lists_do_not_share_a_membership_test() {
    let dir = pending();
    inject(
        dir.path(),
        "UPDATE crawl_work SET initial_site=1,released_at=80 WHERE work_id=41;",
    );
    frame(
        dir.path(),
        &[
            "next",
            "artists",
            ISSUES,
            TWO,
            "absent=Artist 2",
            "label=有新站图",
            "visible=Artist 2",
            "visible=Y +1",
            "absent=Artist 5",
            "absent=待人工确认 2 位画师",
            ISSUES,
            TWO,
            "absent=Y +1",
        ],
        UNCHANGED,
    );
}

#[test]
fn selecting_an_already_checked_subset_does_not_restart_the_reader() {
    let dir = artists();
    frame(
        dir.path(),
        &[
            "next",
            "artists",
            "label=已选",
            "label=全选",
            "visible=已选总数 1 · 当前筛选内已选 1",
        ],
        UNCHANGED,
    );
}

#[test]
fn selecting_a_single_filtered_name_replaces_the_hidden_selection() {
    let dir = artists();
    frame(
        dir.path(),
        &[
            "next",
            "artists",
            SEARCH,
            "paste=MyAlias",
            "label=Artist 2",
            "visible=已选总数 1 · 当前筛选内已选 1",
        ],
        &["artist=Artist 2 ", "page=1/1 count=1 first=41 "],
    );
    frame(
        dir.path(),
        &[],
        &["artist=Artist 2 ", "page=1/1 count=1 first=41 "],
    );
}

#[test]
fn toggling_unread_off_restores_all_rows_without_consuming_the_badge() {
    let dir = artists();
    inject(
        dir.path(),
        "UPDATE crawl_work SET initial_site=1,released_at=80 WHERE work_id=42;",
    );
    frame(
        dir.path(),
        &[
            "next",
            "artists",
            "label=有新站图",
            "visible=Y +1",
            "label=有新站图",
            "visible=已选 1",
            "visible=Artist 2|Artist 5|Artist 10|Studio 01",
            "visible=Y +1",
        ],
        UNCHANGED,
    );
    frame(
        dir.path(),
        &["artists", "visible=Y +1"],
        &["artist=Studio 01 "],
    );
}
