use super::*;
use crate::contracts::paging::page;

fn boundary() -> TempDir {
    let rule = json!({"enabled":true,"root":bounds()});
    seeded(&format!(
        "INSERT INTO ui_pref(key,value) VALUES('waterfall_resolution_filter','{rule}');
         INSERT INTO work_version(work_id,source,source_pid,resolution,created_at)
         SELECT work_id,source,source_pid,
           CASE work_id WHEN 1 THEN '769x' WHEN 41 THEN 'x769' ELSE '1700x770' END,1
         FROM work_source WHERE work_id<=42;"
    ))
}

fn resolve_head(d: &TempDir) {
    inject(d.path(), "UPDATE work_version SET resolution='769x2000' WHERE work_id=1;");
}

fn resolve_tail(d: &TempDir) {
    inject(d.path(), "UPDATE work_version SET resolution='2000x769' WHERE work_id=41;");
}

#[test]
fn measuring_the_head_promotes_the_still_unknown_tail_into_the_first_page() {
    let d = boundary();
    page(&d, &["next"], 2, 2, &[41, 42]);
    resolve_head(&d);
    page(&d, &["next"], 2, 2, &[42]);
    page(&d, &["next", "previous"], 1, 2, &(2..=41).collect::<Vec<_>>());
}

#[test]
fn resolving_the_tail_first_keeps_the_provisional_head_until_the_last_page_collapses() {
    let d = boundary();
    resolve_tail(&d);
    page(&d, &[], 1, 2, &(1..=40).collect::<Vec<_>>());
    page(&d, &["next"], 2, 2, &[42]);
    resolve_head(&d);
    let mut ids = (2..=40).collect::<Vec<_>>();
    ids.push(42);
    page(&d, &["next"], 1, 1, &ids);
}

#[test]
fn a_second_version_rescues_the_boundary_card_without_duplicating_it() {
    let d = boundary();
    inject(
        d.path(),
        "INSERT INTO work_version(work_id,source,source_pid,resolution,created_at)
         VALUES(41,'Y','41','770x1700',2);",
    );
    page(&d, &["next"], 2, 2, &[41, 42]);
    inject(
        d.path(),
        "UPDATE work_version SET resolution='2000x769' WHERE work_id=41 AND created_at=1;",
    );
    page(&d, &["next"], 2, 2, &[41, 42]);
    frame(
        d.path(),
        &["next", "open", "visible=770x1700", "absent=2000x769"],
        &["detail=41 "],
    );
}

#[test]
fn an_earlier_alternate_moves_the_measured_tail_to_the_front_without_changing_total() {
    let d = boundary();
    inject(
        d.path(),
        "UPDATE work_source SET posted_at=work_id*10;
         INSERT INTO work_source(work_id,source,source_pid,posted_at) VALUES(41,'D','441',1);
         INSERT INTO work_version(work_id,source,source_pid,resolution,created_at)
         VALUES(41,'D','441','1900x900',2);",
    );
    page(&d, &["next"], 2, 2, &[41, 42]);
    inject(
        d.path(),
        "UPDATE work_version SET resolution='2000x769' WHERE work_id=41 AND source='Y';",
    );
    let mut ids = vec![41];
    ids.extend(1..=39);
    page(&d, &[], 1, 2, &ids);
    page(&d, &["next"], 2, 2, &[40, 42]);
    frame(d.path(), &["open", "visible=D 441", "visible=1900x900"], &["detail=41 "]);
}
