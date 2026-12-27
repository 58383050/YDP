//! tests/unit/waterfall/new-site-release.test.mjs — scope, counts and boundaries.
use super::{paging::page, *};

const ENTER: &str = "label=只看新站";
const BADGE: &str = "label=新站 +3";
const MIX: &str = "UPDATE crawl_work SET initial_site=1,
    source=CASE work_id WHEN 45 THEN 'Y' WHEN 46 THEN 'P' ELSE 'D' END,
    released_at=CASE work_id WHEN 46 THEN 120 ELSE 100 END,
    release_state=CASE work_id WHEN 47 THEN 'partial_released' ELSE 'released' END
    WHERE work_id BETWEEN 45 AND 47;";

#[test]
fn badge_and_banner_open_the_same_mixed_source_set_without_acknowledging() {
    let d = seeded(MIX);
    for actions in [
        &["artists","label=有新站图","visible=已选总数 1 · 当前筛选内已选 1",BADGE][..],
        &["next","visible=新站（D/P/Y）刚入流 3 张作品",ENTER],
    ] {
        let mut steps = actions.to_vec();
        steps.push("visible=仅看新站（D/P/Y）");
        page(&d, &steps, 1, 1, &[45,46,47]);
    }
}

#[test]
fn both_acknowledgement_routes_use_the_latest_release_across_sites() {
    for path in [
        &["next","label=显示全部"][..],
        &["next",ENTER,"label=返回全部"],
    ] {
        let d = seeded(MIX);
        frame(d.path(), path, &["page=2/4 count=40 first=41 "]);
        inject(d.path(), "UPDATE crawl_work SET initial_site=1,
            released_at=work_id+71 WHERE work_id BETWEEN 48 AND 50;");
        page(&d, &["next","visible=新站（Y）刚入流 1 张作品",ENTER], 1, 1, &[50]);
        page(&d, &["artists","absent=新站 +3","label=Y +1"], 1, 1, &[50]);
    }
}

#[test]
fn an_unreleased_site_cannot_leak_into_the_source_list_or_advance_the_receipt() {
    for state in ["candidate","gate_pending"] {
        let d = seeded(MIX);
        inject(d.path(), &format!("UPDATE crawl_work SET release_state='{state}' WHERE work_id=46"));
        page(&d, &["next","visible=新站（D/Y）刚入流 2 张作品",ENTER], 1, 1, &[45,47]);
        gui(d.path(), &["next","label=显示全部","absent=只看新站"]);
        inject(d.path(), "UPDATE crawl_work SET release_state='released' WHERE work_id=46");
        page(&d, &["next","visible=新站（P）刚入流 1 张作品",ENTER], 1, 1, &[46]);
    }
}
