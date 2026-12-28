use super::*;
use crate::contracts::placement::order;

fn measure(d: &TempDir, id: u32, size: &str) {
    inject(
        d.path(),
        &format!(
            "UPDATE work_version SET resolution='{size}'
             WHERE work_id={id} AND source='Y' AND created_at=1;"
        ),
    );
}

#[test]
fn missing_height_defers_even_a_known_short_width_until_completion() {
    let d = filtered(bounds());
    measure(&d, 5, "769x");
    order(&d, &[3, 4, 5]);
    measure(&d, 5, "769x2000");
    order(&d, &[3, 4]);
}

#[test]
fn missing_width_defers_a_short_height_and_accepts_a_corrected_portrait() {
    let d = filtered(bounds());
    measure(&d, 7, "x769");
    order(&d, &[3, 4, 7]);
    measure(&d, 7, "1700x769");
    order(&d, &[3, 4]);
    measure(&d, 7, "770x1700");
    order(&d, &[3, 4, 7]);
}

#[test]
fn independent_measurements_do_not_resolve_other_incomplete_cards() {
    let d = filtered(bounds());
    measure(&d, 5, "769x");
    measure(&d, 6, "x1699");
    measure(&d, 7, "1700x");
    order(&d, &[3, 4, 5, 6, 7]);
    measure(&d, 6, "1699x1699");
    order(&d, &[3, 4, 5, 7]);
    measure(&d, 7, "1700x770");
    measure(&d, 5, "769x1700");
    order(&d, &[3, 4, 7]);
}

#[test]
fn losing_one_measurement_reopens_a_previously_rejected_version() {
    let d = filtered(cmp("width", "eq", 770));
    order(&d, &[4]);
    measure(&d, 3, "x770");
    order(&d, &[3, 4]);
    measure(&d, 3, "771x770");
    order(&d, &[4]);
}

#[test]
fn a_second_version_takes_over_when_the_provisional_one_fails() {
    let d = filtered(bounds());
    measure(&d, 3, "1700x");
    inject(
        d.path(),
        "INSERT INTO work_version(work_id,source,source_pid,resolution,created_at)
         VALUES(3,'Y','3','1900x880',2);",
    );
    order(&d, &[3, 4]);
    frame(
        d.path(),
        &["open", "visible=Y 3", "visible=1700x", "absent=1900x880"],
        &["detail=3 "],
    );
    measure(&d, 3, "1700x769");
    frame(
        d.path(),
        &["open", "visible=1900x880", "absent=1700x769", "label=›", "visible=Y 4"],
        &["count=2 first=3 ", "detail=4 "],
    );
}

fn alternatives() -> TempDir {
    let d = filtered(bounds());
    inject(
        d.path(),
        "INSERT INTO work_source(work_id,source,source_pid,posted_at)
         VALUES(5,'P','505',2),(5,'D','305',1);
         INSERT INTO work_version(work_id,source,source_pid,resolution,created_at)
         VALUES(5,'D','305','1900x900',2),(5,'P','505','x1700',3);",
    );
    d
}

fn alternate(d: &TempDir, source: &str, size: &str) {
    frame(
        d.path(),
        &["open", source, size, "label=›", "visible=Y 3", "label=›", "visible=Y 4"],
        &["page=1/1 count=3 first=5 ", "detail=4 "],
    );
}

#[test]
fn provisional_pixiv_precedes_a_measured_danbooru_until_it_fails() {
    let d = alternatives();
    alternate(&d, "visible=P 505", "absent=1900x900");
    inject(d.path(), "UPDATE work_version SET resolution='769x1700' WHERE source='P';");
    alternate(&d, "visible=D 305", "visible=1900x900");
}

#[test]
fn a_qualifying_pixiv_measurement_keeps_one_card_and_updates_detail() {
    let d = alternatives();
    alternate(&d, "visible=P 505", "absent=1900x900");
    inject(d.path(), "UPDATE work_version SET resolution='770x1700' WHERE source='P';");
    alternate(&d, "visible=P 505", "visible=770x1700");
}

#[test]
fn restoring_y_moves_the_card_back_to_its_own_date_despite_two_alternatives() {
    let d = alternatives();
    alternate(&d, "visible=P 505", "absent=769x2000");
    measure(&d, 5, "770x2000");
    order(&d, &[3, 4, 5]);
    frame(
        d.path(),
        &["open", "label=›", "label=›", "visible=770x2000", "absent=1900x900"],
        &["detail=5 "],
    );
}

#[test]
fn losing_the_last_eligible_source_removes_only_its_card() {
    let d = alternatives();
    inject(d.path(), "UPDATE work_version SET resolution='1700x769' WHERE source='D';");
    alternate(&d, "visible=P 505", "absent=1700x769");
    inject(d.path(), "UPDATE work_version SET resolution='769x1700' WHERE source='P';");
    order(&d, &[3, 4]);
}
