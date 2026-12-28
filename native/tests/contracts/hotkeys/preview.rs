use super::*;

fn second(d: &TempDir, key: &str, expected: usize) {
    frame(
        d.path(),
        &[
            "open",
            "label=›",
            "visible=Y 2",
            "idle",
            key,
            &format!("visible={expected} / 40"),
        ],
        &[&format!("detail={expected} "), "page=1/4 ", "panel=None"],
    );
}

#[test]
fn remapping_previous_releases_left_but_keeps_the_letter_alias() {
    let d = rebind("label=ArrowLeft", "up");
    second(&d, "left", 2);
    second(&d, "up", 1);
    second(&d, "artists", 1);
}

#[test]
fn previous_and_next_can_swap_after_resolving_an_intermediate_conflict() {
    let d = sample();
    settings(
        &d,
        &[
            "label=ArrowLeft",
            "right",
            CONFLICT,
            "absent=保存快捷键",
            "label=ArrowRight",
            "left",
            VALID,
            SAVE,
        ],
        &[],
    );
    second(&d, "right", 1);
    second(&d, "left", 3);
}

#[test]
fn escape_is_captured_without_dismissing_the_editor_or_replacing_active_keys() {
    let d = rebind("label=ArrowRight", "down");
    settings(
        &d,
        &["label=ArrowDown", "back", CONFLICT, "absent=保存快捷键"],
        &[],
    );
    second(&d, "down", 3);
    let result = gui(d.path(), &["open", "back"]);
    assert!(!result.contains("detail="), "{result}");
}

#[test]
fn a_freed_next_key_can_close_preview_after_reopening_settings() {
    let d = rebind("label=ArrowRight", "down");
    settings(&d, &["label=Escape", "right", VALID, SAVE], &[]);
    second(&d, "down", 3);
    second(&d, "back", 2);
    let result = gui(d.path(), &["open", "visible=Y 1", "right"]);
    assert!(!result.contains("detail="), "{result}");
}

#[test]
fn page_up_moves_between_cards_without_changing_the_underlying_page() {
    let d = rebind("label=ArrowLeft", "previous");
    frame(
        d.path(),
        &[
            "next",
            "open",
            "label=›",
            "visible=Y 42",
            "idle",
            "previous",
        ],
        &["page=2/4 count=40 first=41 ", "detail=41 "],
    );
}

#[test]
fn preview_and_page_field_may_assign_opposite_actions_to_page_down() {
    let d = rebind("label=ArrowLeft", "next");
    settings(&d, &["label=ArrowDown", "next", VALID, SAVE], &[]);
    second(&d, "next", 1);
    page(&d, &["next"], 3);
}

#[test]
fn recording_ctrl_a_in_preview_does_not_take_selection_from_page_input() {
    let d = rebind("label=ArrowRight", "select-all");
    second(&d, "select-all", 3);
    page(&d, &["select-all", "paste=1", "open"], 1);
}

#[test]
fn changing_the_recording_target_leaves_the_first_action_intact() {
    let d = sample();
    settings(
        &d,
        &[
            "label=ArrowLeft",
            "visible=按下新组合键",
            "label=ArrowRight",
            "down",
            VALID,
            SAVE,
        ],
        &[],
    );
    second(&d, "left", 1);
    second(&d, "down", 3);
}

#[test]
fn a_recorded_panel_shortcut_is_local_to_preview() {
    let d = rebind("label=ArrowLeft", "settings");
    second(&d, "settings", 1);
    frame(
        d.path(),
        &["viewport=1200x1600", "settings", "visible=快捷键", "back"],
        &["panel=None"],
    );
}

#[test]
fn resetting_multiple_preview_changes_restores_both_directions() {
    let d = sample();
    settings(
        &d,
        &[
            "label=ArrowLeft",
            "up",
            "label=ArrowRight",
            "down",
            VALID,
            SAVE,
        ],
        &[],
    );
    second(&d, "up", 1);
    second(&d, "down", 3);
    settings(&d, &["label=恢复默认", SAVE], &[]);
    second(&d, "left", 1);
    second(&d, "right", 3);
    second(&d, "up", 2);
    second(&d, "down", 2);
}

// B41-07 / 84U:130. Exercise close itself against both occupied directions.
#[test]
fn conflicting_close_binding_cannot_replace_the_saved_preview_controls() {
    for (key, target) in [("left",1),("right",3)] {
        let d = sample();
        settings(&d, &["label=Escape",key,CONFLICT,"absent=保存快捷键"], &[]);
        second(&d, key, target);
        let log = gui(d.path(), &["open","visible=Y 1","back"]);
        assert!(!log.contains("detail="), "{log}");
    }
}
