use super::*;
use serde_json::json;

mod combined;
mod editor;
mod nested;
mod measurements;
mod reflow;
mod pages;
mod predicates;

fn filtered(root: Value) -> TempDir {
    let rule = json!({"enabled":true,"root":root});
    seeded(&format!(
        "INSERT INTO ui_pref(key,value) VALUES('waterfall_resolution_filter','{rule}');
         INSERT INTO work_version(work_id,source,source_pid,resolution,created_at) VALUES
         (3,'Y','3','1700x770',1),(4,'Y','4','770x1700',1),(5,'Y','5','769x2000',1),
         (6,'Y','6','1699x1699',1),(7,'Y','7','1700x769',1);"
    ))
}

fn cmp(axis: &str, op: &str, value: u32) -> Value {
    json!({"kind":"cmp","axis":axis,"op":op,"value":value})
}

fn bounds() -> Value {
    json!({"kind":"group","enabled":true,"op":"and","children":[
        {"kind":"group","enabled":true,"op":"or","children":[
            cmp("width","gte",1700),cmp("height","gte",1700)]},
        {"kind":"group","enabled":true,"op":"and","children":[
            cmp("width","gte",770),cmp("height","gte",770)]}
    ]})
}

#[test]
fn long_and_short_edge_minima_accept_both_orientations_at_equality() {
    let dir = filtered(bounds());
    frame(
        dir.path(),
        &[
            "open",
            "visible=1700x770",
            "label=›",
            "visible=770x1700",
            "label=›",
            "visible=2 / 2",
        ],
        &["count=2 first=3 ", "detail=4 "],
    );
}

#[test]
fn disabling_a_nested_disjunction_keeps_the_short_edge_minimum() {
    let mut rule = bounds();
    rule["children"][0]["enabled"] = false.into();
    let dir = filtered(rule);
    frame(
        dir.path(),
        &["open", "label=›", "label=›", "visible=1699x1699"],
        &["count=3 first=3 ", "detail=6 "],
    );
}

#[test]
fn negation_applies_to_the_entire_subtree_instead_of_each_comparison() {
    let dir = filtered(json!({"kind":"not","child":bounds()}));
    frame(
        dir.path(),
        &[
            "open",
            "visible=Y 5",
            "label=›",
            "visible=Y 6",
            "label=›",
            "visible=Y 7",
        ],
        &["count=3 first=5 ", "detail=7 "],
    );
}

#[test]
fn disabled_or_branches_do_not_turn_the_whole_predicate_true() {
    let mut ignored = cmp("width", "gte", 0);
    ignored["enabled"] = false.into();
    let dir = filtered(json!({"kind":"group","enabled":true,"op":"or",
        "children":[ignored,cmp("height","eq",770)]}));
    frame(
        dir.path(),
        &["open", "visible=1700x770"],
        &["count=1 first=3 "],
    );
}

#[test]
fn an_empty_enabled_group_does_not_exclude_any_version() {
    let dir = filtered(json!({"kind":"group","enabled":true,"op":"or","children":[]}));
    frame(
        dir.path(),
        &["open", "visible=1 / 5"],
        &["count=5 first=3 "],
    );
}

#[test]
fn width_ceiling_includes_the_limit_and_rejects_larger_almost_square_images() {
    let dir = filtered(cmp("width", "lte", 770));
    frame(
        dir.path(),
        &["open", "visible=770x1700", "label=›", "visible=769x2000"],
        &["count=2 first=4 ", "detail=5 "],
    );
}

#[test]
fn width_equality_keeps_multiple_works_with_different_heights() {
    let dir = filtered(cmp("width", "eq", 1700));
    frame(
        dir.path(),
        &["open", "visible=1700x770", "label=›", "visible=1700x769"],
        &["count=2 first=3 ", "detail=7 "],
    );
}

#[test]
fn a_later_matching_version_of_the_same_post_supplies_the_detail_dimensions() {
    let dir = filtered(cmp("height", "eq", 900));
    inject(
        dir.path(),
        "INSERT INTO work_version(work_id,source,source_pid,resolution,created_at)
        VALUES(5,'Y','5','2000x900',2),(5,'Y','5','2200x900',3);",
    );
    frame(
        dir.path(),
        &[
            "open",
            "visible=Y 5",
            "visible=2000x900",
            "absent=769x2000",
            "absent=2200x900",
        ],
        &["count=1 first=5 ", "detail=5 "],
    );
}

#[test]
fn an_alternate_source_supplies_both_the_visible_size_and_the_sort_date() {
    let dir = filtered(bounds());
    inject(
        dir.path(),
        "INSERT INTO work_source(work_id,source,source_pid,posted_at)
        VALUES(7,'D','107',1);
        INSERT INTO work_version(work_id,source,source_pid,resolution,created_at)
        VALUES(7,'D','107','1900x780',1);",
    );
    frame(
        dir.path(),
        &[
            "open",
            "visible=D 107",
            "visible=1900x780",
            "absent=1700x769",
            "label=›",
            "visible=Y 3",
        ],
        &["count=3 first=7 ", "detail=3 "],
    );
}

#[test]
fn learning_the_preferred_size_reselects_the_image_and_moves_only_that_record() {
    let dir = filtered(bounds());
    inject(
        dir.path(),
        "UPDATE work_version SET resolution=NULL WHERE work_id=5;
        INSERT INTO work_source(work_id,source,source_pid,posted_at) VALUES(5,'P','505',2);
        INSERT INTO work_version(work_id,source,source_pid,resolution,created_at)
        VALUES(5,'P','505','1800x900',2);",
    );
    frame(
        dir.path(),
        &["open", "label=›", "label=›", "visible=Y 5"],
        &["count=3 first=3 "],
    );
    inject(
        dir.path(),
        "UPDATE work_version SET resolution='769x2000' WHERE work_id=5 AND source='Y';",
    );
    frame(
        dir.path(),
        &["open", "visible=P 505", "visible=1800x900"],
        &["count=3 first=5 "],
    );
}

#[test]
fn removing_the_only_rule_in_settings_reopens_excluded_versions_after_restart() {
    let dir = filtered(json!({"kind":"group","enabled":true,"op":"and",
        "children":[cmp("width","eq",1700)]}));
    frame(
        dir.path(),
        &[
            "viewport=1200x2200",
            "settings",
            "label=标签与分辨率筛选",
            "label=移除此条件",
            "absent=移除此条件",
            "label=应用筛选并返回首页",
        ],
        &["page=1/1 count=5 first=3 ", "panel=None"],
    );
    frame(
        dir.path(),
        &["open", "label=›", "visible=770x1700"],
        &["detail=4 "],
    );
}

#[test]
fn switching_a_group_from_all_to_any_is_persistent_and_preserves_both_axes() {
    let dir = filtered(json!({"kind":"group","enabled":true,"op":"and",
        "children":[cmp("width","eq",770),cmp("height","eq",770)]}));
    frame(
        dir.path(),
        &[
            "viewport=1200x2400",
            "settings",
            "label=标签与分辨率筛选",
            "label=任一满足",
            "label=应用筛选并返回首页",
        ],
        &["count=2 first=3 "],
    );
    frame(
        dir.path(),
        &["open", "label=›", "visible=770x1700"],
        &["detail=4 "],
    );
}
