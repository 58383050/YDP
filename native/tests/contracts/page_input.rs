use super::*;

const FIELD: &str = "click=162,25";

fn edit(steps: &[&str], page: u32) {
    let d = sample();
    let mut actions = vec!["next", FIELD, "select-all"];
    actions.extend_from_slice(steps);
    let first = 1 + (page - 1) * 40;
    frame(
        d.path(),
        &actions,
        &[
            &format!("page={page}/4 count=40 first={first} painted=true"),
            "artist=Studio 01 ",
            "visited=0 ",
        ],
    );
}

#[test]
fn editing_a_valid_target_does_not_commit_it() {
    edit(&["paste=4", "visible=4"], 2);
}

#[test]
fn leading_zeroes_do_not_turn_a_small_value_into_a_last_page_request() {
    edit(
        &[
            "paste=00000000000000000000000000000000003",
            "open",
            "visible=3",
        ],
        3,
    );
}

#[test]
fn oversized_target_commits_the_actual_short_tail_and_its_number_together() {
    let d = seeded("UPDATE crawl_work SET release_state='candidate' WHERE work_id>83;");
    frame(
        d.path(),
        &[FIELD, "select-all", "paste=9999", "open", "visible=3"],
        &["page=3/3 count=3 first=81 painted=true", "visited=0 "],
    );
}

#[test]
fn a_valid_target_after_zero_clears_the_error_and_moves_once() {
    edit(
        &[
            "paste=0",
            "open",
            "visible=请输入正整数页码",
            "select-all",
            "paste=3",
            "open",
            "absent=请输入正整数页码",
            "visible=3",
        ],
        3,
    );
}

fn reject(tokens: &[&str]) {
    for value in tokens {
        edit(
            &[&format!("paste={value}"), "visible=2", "open", "visible=2"],
            2,
        );
    }
}

#[test]
fn signs_decimal_points_and_exponents_are_not_page_syntax() {
    reject(&["+3", "-3", "3.0", "3e1"]);
}

#[test]
fn unicode_digits_and_invisible_separators_cannot_replace_the_selection() {
    reject(&["３", "٣", "\u{200b}3"]);
}

#[test]
fn whitespace_and_group_separators_are_not_silently_removed() {
    reject(&[" 3", "3 ", "1 3", "1,000"]);
}

#[test]
fn invalid_suffix_past_the_numeric_limit_rejects_the_entire_paste() {
    reject(&["9999999999999999999999999999999999999e1"]);
}

#[test]
fn previous_uses_the_draft_instead_of_the_displayed_page() {
    edit(&["paste=4", "up", "visible=3"], 3);
}

#[test]
fn next_uses_the_draft_instead_of_the_displayed_page() {
    edit(&["paste=3", "down", "visible=4"], 4);
}

#[test]
fn previous_at_first_never_creates_page_zero() {
    edit(&["paste=1", "open", "up", "visible=1"], 1);
}

#[test]
fn next_on_a_confirmed_last_page_never_wraps() {
    edit(&["paste=4", "open", "down", "visible=4"], 4);
}

#[test]
fn horizontal_caret_keys_keep_the_draft_uncommitted() {
    edit(
        &["paste=3", "left", "right", "visible=3", "back", "visible=2"],
        2,
    );
}

#[test]
fn escaping_a_second_draft_restores_the_clamped_target() {
    edit(
        &[
            "paste=9999",
            "open",
            "select-all",
            "paste=1",
            "back",
            "visible=4",
        ],
        4,
    );
}

#[test]
fn arrow_keys_after_blur_cannot_reuse_a_discarded_draft() {
    edit(&["paste=4", "click=50,32", "down", "visible=2"], 2);
}
