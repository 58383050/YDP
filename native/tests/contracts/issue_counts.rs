use super::artists::{SEARCH, artists};
use super::filtered_counts::selected;
use super::*;

const ISSUES: &str = "label=异常筛选";
const ONE: &str = "visible=待人工确认 1 位画师";
const TWO: &str = "visible=待人工确认 2 位画师";
const NONE: &str = "visible=待人工确认 0 位画师";
const ALL: &str = "label=全选";
const CLEAR: &str = "label=取消当前筛选内勾选";
const SINGLE: &str = "UPDATE account SET status='pending_archive' WHERE account_uid='7301';";
const BOTH: &str =
    "UPDATE account SET status='pending_archive' WHERE account_uid IN ('7301','73012');";

fn panel(d: &TempDir, actions: &[&str], ids: &[i64]) {
    let mut steps = vec!["artists"];
    steps.extend_from_slice(actions);
    gui(d.path(), &steps);
    selected(d, ids);
}

fn issues(sql: &str) -> TempDir {
    let d = artists();
    inject(d.path(), sql);
    d
}

#[test]
fn ordinary_accounts_produce_an_explicit_empty_result() {
    panel(
        &artists(),
        &[ISSUES, NONE, "visible=暂无匹配的画师", ALL],
        &[1],
    );
}

#[test]
fn an_archived_account_is_not_pending_confirmation() {
    let d = issues("UPDATE account SET status='archived' WHERE account_uid='7301';");
    panel(&d, &[ISSUES, NONE, "absent=Artist 10"], &[1]);
}

#[test]
fn two_pending_sites_count_one_owner_but_keep_both_review_items() {
    let d = issues(SINGLE);
    inject(
        d.path(),
        "INSERT INTO account(artist_id,platform,account_uid,status)
        VALUES(2,'D','921','pending_archive');",
    );
    panel(
        &d,
        &[ISSUES, ONE, "visible=Artist 10", "absent=Artist 2"],
        &[1],
    );
    let feed = json(d.path(), &["review", "feed"]);
    let card = feed["cards"]
        .as_array()
        .unwrap()
        .iter()
        .find(|c| c["code"] == "A03")
        .unwrap();
    assert_eq!(card["items"].as_array().unwrap().len(), 2);
}

#[test]
fn two_pending_owners_count_separately_in_natural_order() {
    panel(
        &issues(BOTH),
        &[ISSUES, TWO, "visible=Artist 2|Artist 10", "absent=Artist 5"],
        &[1],
    );
}

#[test]
fn pending_count_is_hidden_before_entry_and_after_exit() {
    let hidden = "absent=待人工确认 1 位画师";
    panel(
        &issues(SINGLE),
        &[hidden, ISSUES, ONE, ISSUES, hidden],
        &[1],
    );
}

#[test]
fn resolving_one_owner_reduces_the_next_session_without_dismissing_the_other() {
    let d = issues(BOTH);
    panel(&d, &[ISSUES, TWO], &[1]);
    reject_archive(&d, "7301");
    let after = json(d.path(), &["review", "feed"]);
    assert_eq!(after["cards"][0]["count"], 1);
    assert_eq!(after["cards"][0]["items"][0]["uid"], "73012");
    panel(
        &d,
        &[ISSUES, ONE, "visible=Artist 2", "absent=Artist 10"],
        &[1],
    );
}

#[test]
fn pending_count_is_independent_of_the_checked_intersection() {
    panel(
        &issues(BOTH),
        &[
            ISSUES,
            TWO,
            "visible=已选总数 1 · 当前筛选内已选 0",
            "click=20,@Artist 2",
            TWO,
            "visible=已选总数 2 · 当前筛选内已选 1",
            ALL,
            TWO,
            "visible=已选总数 3 · 当前筛选内已选 2",
            CLEAR,
            TWO,
            "visible=已选总数 1 · 当前筛选内已选 0",
        ],
        &[1],
    );
}

#[test]
fn selecting_pending_owners_does_not_acknowledge_their_reviews() {
    let d = issues(BOTH);
    panel(&d, &[ISSUES, ALL, TWO], &[1, 2, 3]);
    panel(
        &d,
        &[ISSUES, TWO, "visible=已选总数 3 · 当前筛选内已选 2"],
        &[1, 2, 3],
    );
}

#[test]
fn a_disproved_alias_is_still_excluded_after_restoring_a_shared_draft() {
    let d = issues(SINGLE);
    inject(
        d.path(),
        "INSERT INTO artist_name(artist_id,name,kind) VALUES(3,'Disproved','alias');",
    );
    panel(
        &d,
        &[
            SEARCH,
            "paste=Disproved",
            "visible=Artist 2",
            "absent=Artist 10",
            ISSUES,
            ONE,
            "visible=Artist 10",
            "absent=Artist 2",
            ISSUES,
            "visible=Artist 2",
            "absent=Artist 10",
            "absent=Artist 5",
            ALL,
        ],
        &[1, 3],
    );
}

fn reject_archive(d: &TempDir, uid: &str) {
    let feed = json(d.path(), &["review", "feed"]);
    let item = feed["cards"][0]["items"]
        .as_array()
        .unwrap()
        .iter()
        .find(|item| item["uid"] == uid)
        .unwrap();
    let id = item["id"].to_string();
    let result = json(d.path(), &["review", "archive", &id, "reject"]);
    assert_eq!(result["status"], "active");
}

#[test]
fn one_owner_stays_pending_until_the_last_site_is_resolved() {
    let d = issues(SINGLE);
    inject(
        d.path(),
        "INSERT INTO account(artist_id,platform,account_uid,status)
        VALUES(2,'D','921','pending_archive');",
    );
    reject_archive(&d, "7301");
    panel(&d, &[ISSUES, ONE, "visible=Artist 10"], &[1]);
    reject_archive(&d, "921");
    panel(&d, &[ISSUES, NONE, "absent=Artist 10"], &[1]);
    assert!(
        json(d.path(), &["review", "feed"])["cards"]
            .as_array()
            .unwrap()
            .is_empty()
    );
}

#[test]
fn unmatched_draft_does_not_hide_a_pending_owner() {
    panel(
        &issues(SINGLE),
        &[
            SEARCH,
            "paste=MissingXYZ",
            "visible=暂无匹配的画师",
            ISSUES,
            ONE,
            "visible=Artist 10",
            ISSUES,
            "visible=暂无匹配的画师",
        ],
        &[1],
    );
}

#[test]
fn switching_to_all_reapplies_the_draft_before_bulk_selection() {
    panel(
        &issues(SINGLE),
        &[
            SEARCH,
            "paste=MyAlias",
            ISSUES,
            ONE,
            "label=全部",
            "visible=Artist 2",
            "absent=Artist 10",
            ALL,
        ],
        &[1, 3],
    );
}

#[test]
fn typing_in_empty_issue_mode_immediately_returns_to_name_search() {
    panel(
        &artists(),
        &[
            ISSUES,
            NONE,
            SEARCH,
            "paste=Artist 5",
            "visible=Artist 5",
            "absent=待人工确认 0 位画师",
            "absent=Artist 2",
            ALL,
        ],
        &[1, 4],
    );
}

#[test]
fn repeated_issue_switches_keep_the_reader_and_draft_on_page_two() {
    let d = issues(SINGLE);
    frame(
        d.path(),
        &[
            "next",
            "artists",
            SEARCH,
            "paste=MyAlias",
            ISSUES,
            ONE,
            ISSUES,
            "visible=Artist 2",
            ISSUES,
            ONE,
            ISSUES,
            "absent=Artist 10",
            "back",
        ],
        &["page=2/4 count=40 first=44 "],
    );
    selected(&d, &[1]);
}
