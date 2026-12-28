use super::*;
use crate::contracts::placement::order;

const PANEL: [&str; 3] = ["viewport=1200x2400", "settings", "label=标签与分辨率筛选"];
const APPLY: &str = "label=应用筛选并返回首页";

pub(super) fn edit(d: &TempDir, actions: &[&str], expected: &[u32]) {
    let mut steps = PANEL.to_vec();
    steps.extend_from_slice(actions);
    steps.push(APPLY);
    let (summary, cards) = crate::contracts::layout::geometry(d.path(), &steps);
    let page = format!("page=1/1 count={} first={} ", expected.len(), expected[0]);
    assert!(summary.contains("panel=None") && summary.contains(&page), "{summary}");
    assert_eq!(cards.iter().map(|card| card.id).collect::<Vec<_>>(), expected);
    order(d, expected);
}

#[test]
fn switching_axis_retains_the_exact_pixel_value_across_restarts() {
    let d = filtered(cmp("width", "eq", 1700));
    edit(&d, &["label=高"], &[4]);
    edit(&d, &["label=宽"], &[3, 7]);
}

#[test]
fn changing_the_lower_bound_to_an_upper_bound_retains_equality() {
    let d = filtered(cmp("height", "gte", 770));
    edit(&d, &["label=≤"], &[3, 7]);
}

#[test]
fn changing_a_ceiling_to_equality_drops_only_the_smaller_values() {
    let d = filtered(cmp("width", "lte", 770));
    edit(&d, &["label=="], &[4]);
}

#[test]
fn increasing_the_allowed_range_reinstates_larger_heights() {
    let d = filtered(cmp("height", "eq", 1700));
    edit(&d, &["label=≥"], &[4, 5]);
}

#[test]
fn negating_and_unwrapping_a_single_root_restores_the_original_comparison() {
    let d = filtered(cmp("width", "eq", 1700));
    edit(&d, &["label=反选", "visible=排除以下条件"], &[4, 5, 6]);
    edit(
        &d,
        &["visible=排除以下条件", "label=反选", "absent=排除以下条件"],
        &[3, 7],
    );
}

#[test]
fn disabled_root_is_retained_for_later_reactivation() {
    let d = filtered(cmp("height", "eq", 770));
    edit(&d, &["label=启用条件"], &[3, 4, 5, 6, 7]);
    edit(&d, &["label=启用条件"], &[3]);
}

#[test]
fn switching_any_to_all_preserves_the_two_comparisons() {
    let d = filtered(json!({"kind":"group","enabled":true,"op":"or","children":[
        cmp("width","gte",770),cmp("height","gte",1700)]}));
    edit(&d, &["label=全部满足"], &[4]);
}

#[test]
fn deleting_the_last_child_keeps_the_first_comparison() {
    let d = filtered(json!({"kind":"group","enabled":true,"op":"and","children":[
        cmp("width","gte",770),cmp("height","gte",1700)]}));
    edit(
        &d,
        &["label=移除此条件", "visible=移除此条件"],
        &[3, 4, 6, 7],
    );
}

#[test]
fn adding_a_comparison_and_switching_it_to_zero_ceiling_excludes_every_known_size() {
    let d = filtered(json!({"kind":"group","enabled":true,"op":"and","children":[]}));
    let mut steps = PANEL.to_vec();
    steps.extend(["label=加宽高条件", "visible=移除此条件", "label=≤", APPLY]);
    frame(d.path(), &steps, &["page=0/0 count=0 first=0 "]);
    edit(&d, &["label=移除此条件"], &[3, 4, 5, 6, 7]);
}

#[test]
fn an_added_empty_group_survives_save_and_can_be_removed() {
    let d = filtered(json!({"kind":"group","enabled":true,"op":"and","children":[]}));
    edit(
        &d,
        &["label=加条件组", "visible=移除此条件"],
        &[3, 4, 5, 6, 7],
    );
    edit(
        &d,
        &[
            "visible=移除此条件",
            "label=移除此条件",
            "absent=移除此条件",
        ],
        &[3, 4, 5, 6, 7],
    );
}

#[test]
fn closing_after_axis_and_operator_edits_discards_both_changes() {
    let d = filtered(cmp("width", "eq", 1700));
    let mut steps = PANEL.to_vec();
    steps.extend(["label=高", "label=≤", "back"]);
    frame(d.path(), &steps, &["panel=None", "count=2 first=3 "]);
    order(&d, &[3, 7]);
}

// F024:80,102. A second window reads the committed rule while the first edits.
fn competing_edit(save: bool) -> TempDir {
    let d = filtered(cmp("width", "eq", 1700));
    let mut before = PANEL.to_vec();
    before.push("label=高");
    let replacement = json!({"enabled":true,"root":cmp("width","eq",1699)});
    let sql = format!("UPDATE ui_pref SET value='{replacement}'
        WHERE key='waterfall_resolution_filter'");
    let close = if save { APPLY } else { "back" };
    let log = crate::contracts::seeking::checkpoint(
        &d, &before, &sql, Some(&["open","visible=1699x1699","back"]), &[close],
    );
    let (second, first) = log.split_once("checkpoint").unwrap();
    assert!(second.lines().filter(|s| s.starts_with("peak=")).next_back()
        .unwrap().contains("count=1 first=6 "), "{log}");
    assert!(first.contains("panel=None"), "{log}");
    d
}

#[test]
fn cancelling_a_dirty_filter_does_not_overwrite_the_external_replacement() {
    let d = competing_edit(false);
    order(&d, &[6]);
    edit(&d, &[], &[6]);
}

#[test]
fn applying_after_an_external_change_uses_the_entire_local_draft() {
    let d = competing_edit(true);
    order(&d, &[4]);
    edit(&d, &["label=宽"], &[3, 7]);
}

#[test]
fn a_hidden_dirty_exclusion_survives_reactivation_before_apply() {
    for (axis, expected) in [("label=高", &[3,5,6,7][..]), ("label=宽", &[4,5,6][..])] {
        let d = filtered(cmp("width", "eq", 1700));
        edit(&d, &[axis, "label=反选", "label=按来源版本筛选分辨率",
            "absent=排除以下条件", "label=按来源版本筛选分辨率", "visible=排除以下条件"], expected);
        edit(&d, &["visible=排除以下条件"], expected);
    }
}
