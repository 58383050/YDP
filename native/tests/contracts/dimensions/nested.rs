//! tests/e2e/settings/resolution-filter.spec.js 04-01.
use super::{editor::edit, *};

const SWITCH: &str = "label=按来源版本筛选分辨率";
const REMOVE: &str = "label=移除此条件";
const ALL: &[u32] = &[3, 4, 5, 6, 7];

fn nested(op: &str) -> TempDir {
    filtered(json!({"kind":"group","op":op,"children":[
        cmp("width","gte",770),
        {"kind":"not","child":{"kind":"group","op":"or","children":[
            cmp("height","eq",770),cmp("width","eq",1699)
        ]}}
    ]}))
}

#[test]
fn a_saved_nested_exclusion_survives_global_disable_and_reactivation() {
    for (op, ids) in [("and", &[4, 7][..]), ("or", ALL)] {
        let d = nested(op);
        inject(d.path(), "INSERT INTO work_version(work_id,source,source_pid,resolution,created_at)
            VALUES(8,'Y','8','769x770',1)");
        edit(&d, &["visible=排除以下条件"], ids);
        let mut steps = vec!["viewport=1200x2400", "settings", "label=标签与分辨率筛选",
            SWITCH, "absent=排除以下条件", "label=应用筛选并返回首页"];
        frame(d.path(), &steps, &["page=1/4 count=40 first=1 "]);
        steps.truncate(3);
        steps.extend(["absent=排除以下条件", SWITCH, "visible=排除以下条件", "back"]);
        frame(d.path(), &steps, &["page=1/4 count=40 first=1 "]);
        edit(&d, &[SWITCH, "visible=排除以下条件"], ids);
    }
}

#[test]
fn removing_the_nested_branch_preserves_its_sibling_then_clears_the_root() {
    for op in ["and", "or"] {
        let d = nested(op);
        edit(&d, &[REMOVE, "absent=排除以下条件"], &[3, 4, 6, 7]);
        edit(&d, &[REMOVE, "absent=移除此条件"], ALL);
        edit(&d, &["absent=移除此条件", "label=加宽高条件"], ALL);
        frame(d.path(), &["viewport=1200x2400", "settings", "label=标签与分辨率筛选",
            "label=≤", "label=应用筛选并返回首页"], &["page=0/0 count=0 first=0 "]);
        frame(d.path(), &[], &["page=0/0 count=0 first=0 "]);
        // Unknown dimensions pass. Only the one measured work should stay hidden.
        inject(d.path(), "UPDATE work_version SET resolution=NULL WHERE work_id IN (3,4,6,7)");
        edit(&d, &["visible=移除此条件"], &[3,4,6,7]);
        edit(&d, &["visible=移除此条件", REMOVE], ALL);
    }
}
