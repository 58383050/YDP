use super::*;
use super::editor::edit as apply;
use crate::contracts::clipboard::{COPY, SAVE, SELECT, edit};
use crate::contracts::placement::order;

const TOGGLE: &str = "label=按来源版本筛选分辨率";

fn tagged() -> TempDir {
    let d = filtered(cmp("width", "gte", 1700));
    inject(
        d.path(),
        r#"UPDATE crawl_work SET release_state='candidate' WHERE work_id NOT BETWEEN 3 AND 7;
        INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at) VALUES
        (3,'["rain"]','Y',1),(4,'["rain"]','Y',1),
        (5,'["fog"]','Y',1),(7,'["fog"]','Y',1);
        INSERT INTO ui_pref(key,value) VALUES('waterfall_blacklist','["rain"]');"#,
    );
    d
}

#[test]
fn one_save_replaces_the_list_and_axis_without_reusing_either_old_value() {
    let d = tagged();
    order(&d, &[7]);
    apply(&d, &[SELECT, "paste=fog", "label=高"], &[4]);
    apply(&d, &[COPY, "copied=fog", "label=宽"], &[3]);
}

#[test]
fn cancelling_both_drafts_restores_the_saved_list_and_comparison() {
    let d = tagged();
    edit(
        &d,
        &[SELECT, "paste=fog", "label=高", COPY, "copied=fog", "back"],
        &["panel=None", "count=1 first=7 "],
    );
    apply(&d, &[COPY, "copied=rain"], &[7]);
}

#[test]
fn disabling_size_leaves_the_new_exclusion_live_and_restores_the_edited_axis() {
    let d = tagged();
    apply(&d, &["label=高", TOGGLE, SELECT, "paste=fog"], &[3, 4, 6]);
    apply(&d, &[COPY, "copied=fog", TOGGLE], &[4]);
}

#[test]
fn clearing_only_the_list_does_not_reenable_a_disabled_size_filter() {
    let d = tagged();
    apply(&d, &[TOGGLE], &[5, 6, 7]);
    apply(&d, &[SELECT, "paste=  "], &[3, 4, 5, 6, 7]);
    apply(&d, &[TOGGLE], &[3, 7]);
}

#[test]
fn negation_complements_only_the_size_result_inside_the_unblocked_set() {
    let d = tagged();
    apply(&d, &["label=反选"], &[5, 6]);
    apply(&d, &["visible=排除以下条件", SELECT, "paste=fog"], &[4, 6]);
    apply(&d, &["label=反选"], &[3]);
}

#[test]
fn an_empty_intersection_keeps_both_preferences_editable_after_restart() {
    let d = tagged();
    edit(
        &d,
        &[SELECT, "paste=rain\nfog", SAVE],
        &["panel=None", "page=0/0 count=0 first=0 "],
    );
    frame(d.path(), &[], &["page=0/0 count=0 first=0 "]);
    apply(&d, &[COPY, "copied=rain\nfog", "label=≤"], &[6]);
    apply(&d, &[SELECT, "paste=rain"], &[5, 6, 7]);
}

#[test]
fn disabled_comparison_survives_replacing_the_list_and_reopening_settings() {
    let d = tagged();
    apply(&d, &["label=启用条件"], &[5, 6, 7]);
    apply(&d, &[SELECT, "paste=fog"], &[3, 4, 6]);
    apply(&d, &["label=启用条件"], &[3]);
}

#[test]
fn discarding_a_toggle_does_not_reveal_hidden_versions_or_erase_a_saved_negation() {
    let d = tagged();
    apply(&d, &["label=反选"], &[5, 6]);
    edit(
        &d,
        &[TOGGLE, SELECT, "paste=  ", "back"],
        &["panel=None", "count=2 first=5 "],
    );
    apply(&d, &["visible=排除以下条件", COPY, "copied=rain"], &[5, 6]);
}
