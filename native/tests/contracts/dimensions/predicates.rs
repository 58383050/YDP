use super::*;
use crate::contracts::placement::order;

#[test]
fn three_levels_keep_the_negation_local_to_the_wide_landscape_branch() {
    let root = json!({"kind":"group","op":"and","children":[
        cmp("width","gte",1000),
        {"kind":"group","op":"or","children":[cmp("height","gte",1000),
            {"kind":"not","child":cmp("width","gte",3000)}]}
    ]});
    let d = filtered(root);
    inject(
        d.path(),
        "UPDATE work_version SET resolution='3500x900' WHERE work_id=7;",
    );
    order(&d, &[3, 6]);
}

#[test]
fn a_disabled_group_inside_or_is_skipped_even_if_its_children_would_match() {
    let mut branch = bounds();
    branch["enabled"] = false.into();
    let d = filtered(json!({"kind":"group","op":"or","children":[
        branch,cmp("width","eq",1699)]}));
    order(&d, &[6]);
}

#[test]
fn disabling_every_member_of_or_removes_the_constraint() {
    let mut group = bounds();
    group["op"] = "or".into();
    for child in group["children"].as_array_mut().unwrap() {
        child["enabled"] = false.into();
    }
    order(&filtered(group), &[3, 4, 5, 6, 7]);
}

#[test]
fn double_negation_preserves_the_inclusive_height_limit() {
    let d = filtered(json!({"kind":"not","child":{
        "kind":"not","child":cmp("height","lte",770)}}));
    order(&d, &[3, 7]);
}

#[test]
fn height_interval_includes_both_endpoints_but_neither_outlier() {
    let d = filtered(json!({"kind":"group","op":"and","children":[
        cmp("height","gte",770),cmp("height","lte",1700)]}));
    order(&d, &[3, 4, 6]);
}

#[test]
fn negating_a_disjunction_excludes_either_orientation_at_the_threshold() {
    let d = filtered(json!({"kind":"not","child":{"kind":"group","op":"or",
        "children":[cmp("width","gte",1700),cmp("height","gte",1700)]}}));
    order(&d, &[6]);
}

#[test]
fn unknown_height_is_rechecked_after_both_a_small_and_a_qualifying_measurement() {
    let d = filtered(cmp("height", "gte", 1700));
    inject(
        d.path(),
        "UPDATE work_version SET resolution=NULL WHERE work_id=7;",
    );
    order(&d, &[4, 5, 7]);
    inject(
        d.path(),
        "UPDATE work_version SET resolution='810x1699' WHERE work_id=7;",
    );
    order(&d, &[4, 5]);
    inject(
        d.path(),
        "UPDATE work_version SET resolution='810x1700' WHERE work_id=7;",
    );
    order(&d, &[4, 5, 7]);
}

#[test]
fn two_versions_cannot_contribute_one_qualifying_axis_each() {
    let d = filtered(json!({"kind":"group","op":"and","children":[
        cmp("width","gte",1600),cmp("height","gte",1600)]}));
    inject(
        d.path(),
        "INSERT INTO work_version(work_id,source,source_pid,resolution,created_at)
        VALUES(3,'Y','3','770x1800',2);",
    );
    order(&d, &[6]);
}

#[test]
fn two_passing_sources_still_offer_one_card_and_prefer_y_over_d() {
    let d = filtered(bounds());
    inject(
        d.path(),
        "INSERT INTO work_source(work_id,source,source_pid,posted_at)
        VALUES(3,'D','303',1);
        INSERT INTO work_version(work_id,source,source_pid,resolution,created_at)
        VALUES(3,'D','303','1920x1080',2);",
    );
    frame(
        d.path(),
        &[
            "open",
            "visible=Y 3",
            "visible=1700x770",
            "label=›",
            "visible=Y 4",
        ],
        &["count=2 first=3 ", "detail=4 "],
    );
}
