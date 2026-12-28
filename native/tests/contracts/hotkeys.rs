use super::*;

mod persisted;
mod preview;

const FIELD: &str = "click=162,25";
const SAVE: &str = "label=保存快捷键";
const CONFLICT: &str = "visible=同一区域内的按键不能重复";
const VALID: &str = "absent=同一区域内的按键不能重复";

fn settings(d: &TempDir, edits: &[&str], after: &[&str]) -> String {
    let mut steps = vec!["viewport=1200x2200", "settings", "label=快捷键"];
    steps.extend_from_slice(edits);
    steps.push("back");
    steps.extend_from_slice(after);
    let summary = gui(d.path(), &steps);
    assert!(summary.contains("panel=None"), "{summary}");
    summary
}

fn rebind(button: &str, key: &str) -> TempDir {
    let d = sample();
    settings(&d, &[button, "visible=按下新组合键", key, VALID, SAVE], &[]);
    d
}

fn page(d: &TempDir, actions: &[&str], number: usize) {
    let mut steps = vec!["next", FIELD];
    steps.extend_from_slice(actions);
    let first = 40 * number - 39;
    frame(
        d.path(),
        &steps,
        &[
            &format!("page={number}/4 count=40 first={first} "),
            "panel=None ",
            "visited=0 ",
        ],
    );
}

#[test]
fn saved_page_down_advances_from_the_typed_number_and_releases_down() {
    let d = rebind("label=ArrowDown", "next");
    page(&d, &["select-all", "paste=3", "down", "visible=3"], 2);
    page(&d, &["select-all", "paste=1", "next"], 2);
    page(&d, &["next"], 3);
}

#[test]
fn saved_page_up_uses_the_draft_and_releases_up() {
    let d = rebind("label=ArrowUp", "previous");
    page(&d, &["up"], 2);
    page(&d, &["select-all", "paste=4", "previous"], 3);
}

#[test]
fn page_down_bound_to_submit_jumps_exactly_to_the_draft() {
    let d = rebind("label=Enter", "next");
    page(&d, &["select-all", "paste=1", "next"], 1);
    page(&d, &["select-all", "paste=3", "open"], 2);
}

#[test]
fn remapped_submit_still_rejects_zero_and_allows_correction() {
    let d = rebind("label=Enter", "previous");
    page(
        &d,
        &[
            "select-all",
            "paste=0",
            "previous",
            "visible=请输入正整数页码",
            "select-all",
            "paste=3",
            "previous",
            "absent=请输入正整数页码",
        ],
        3,
    );
}

#[test]
fn custom_page_key_is_silent_during_composition() {
    let d = rebind("label=ArrowDown", "next");
    page(&d, &["select-all", "paste=2", "ime-start", "next"], 2);
    page(&d, &["ime-start", "ime-end", "next"], 3);
}

#[test]
fn recording_a_duplicate_page_key_blocks_save_and_preserves_the_last_choice() {
    let d = rebind("label=ArrowDown", "next");
    settings(
        &d,
        &["label=PageDown", "up", CONFLICT, "absent=保存快捷键"],
        &[],
    );
    page(&d, &["down"], 2);
    page(&d, &["next"], 3);
    page(&d, &["up"], 1);
}

#[test]
fn cancelling_reset_retains_both_custom_page_directions() {
    let d = rebind("label=ArrowUp", "previous");
    settings(&d, &["label=ArrowDown", "next", SAVE], &[]);
    settings(
        &d,
        &["label=恢复默认", "visible=ArrowUp", "visible=ArrowDown"],
        &[],
    );
    page(&d, &["previous"], 1);
    page(&d, &["next"], 3);
}

#[test]
fn saved_reset_restores_arrow_actions_and_removes_custom_actions() {
    let d = rebind("label=ArrowUp", "previous");
    settings(&d, &["label=恢复默认", SAVE], &[]);
    page(&d, &["previous"], 2);
    page(&d, &["up"], 1);
}

#[test]
fn saved_page_change_takes_effect_before_relaunch() {
    let d = sample();
    let summary = settings(
        &d,
        &["label=ArrowDown", "next", SAVE],
        &[FIELD, "select-all", "paste=2", "next", "visible=3"],
    );
    assert!(summary.contains("page=3/4 count=40 first=81 "), "{summary}");
    page(&d, &["next"], 3);
}
