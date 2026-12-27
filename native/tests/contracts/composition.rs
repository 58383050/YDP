use super::*;

fn input(events: &[&str], page: usize) {
    let d = sample();
    let mut steps = vec!["next", "click=162,25", "select-all"];
    steps.extend_from_slice(events);
    frame(
        d.path(),
        &steps,
        &[
            &format!("page={page}/4 count=40 first={} ", 40 * page - 39),
            "panel=None ",
            "visited=0 ",
        ],
    );
}

#[test]
fn composition_owns_up_before_a_prediction_arrives() {
    input(&["ime-start", "up", "ime-end"], 2);
}

#[test]
fn composition_owns_down_even_with_a_valid_numeric_draft() {
    input(&["paste=3", "ime-start", "down", "ime-end"], 2);
}

#[test]
fn accepting_a_prediction_does_not_open_a_card_or_submit_the_page() {
    input(&["paste=4", "ime-start", "open", "ime-end"], 2);
}

#[test]
fn numeric_preedit_is_only_a_draft() {
    input(&["ime-start", "preedit=3", "visible=3", "down"], 2);
}

#[test]
fn committing_digits_requires_a_separate_submit() {
    input(&["ime-start", "commit=3", "ime-end", "visible=3"], 2);
}

#[test]
fn confirmed_digits_can_be_submitted_once_composition_ends() {
    input(
        &["ime-start", "commit=3", "ime-end", "open", "visible=3"],
        3,
    );
}

#[test]
fn mixed_script_commit_cannot_replace_a_valid_selection() {
    input(
        &["ime-start", "commit=三3", "ime-end", "visible=2", "open"],
        2,
    );
}

#[test]
fn after_composition_the_next_arrow_uses_the_committed_value() {
    input(
        &["ime-start", "commit=3", "ime-end", "down", "visible=4"],
        4,
    );
}

#[test]
fn cancelling_the_editor_releases_ime_ownership() {
    input(
        &["ime-start", "back", "click=162,25", "down", "visible=3"],
        3,
    );
}

#[test]
fn an_ime_session_outside_the_field_cannot_disable_page_keys() {
    input(
        &[
            "click=50,32",
            "ime-start",
            "click=162,25",
            "up",
            "visible=1",
        ],
        1,
    );
}

#[test]
fn scrolling_with_a_focused_editor_preserves_the_uncommitted_number() {
    input(
        &[
            "paste=3",
            "hover=500,400",
            "scroll=-350",
            "visible=3",
            "open",
        ],
        3,
    );
}

#[test]
fn zero_draft_arrows_start_from_the_confirmed_page() {
    input(&["paste=000", "up", "visible=1"], 1);
    input(&["paste=000", "down", "visible=3"], 3);
}

#[test]
fn holding_down_moves_once_until_the_key_is_released() {
    input(&["hold-down", "visible=3", "down", "visible=3"], 3);
}
