//! Phase 4 decisions 9–10 and phase4-resolution-filter-view.
//! Each candidate has distinct dimensions and a conflicting publication date.
use super::*;

fn candidates() -> TempDir {
    seeded(
        r#"UPDATE crawl_work SET release_state='candidate' WHERE work_id<>5;
    INSERT INTO work_source(work_id,source,source_pid,posted_at)
        VALUES(5,'D','305',1),(5,'P','205',2);
    INSERT INTO work_version(work_id,source,source_pid,resolution,created_at)
        VALUES(5,'D','305','1903x900',1),(5,'P','205','1902x900',2),
              (5,'Y','5','1901x900',3);
    INSERT INTO ui_pref(key,value) VALUES('waterfall_resolution_filter',
        '{"enabled":true,"root":{"kind":"cmp","axis":"width","op":"gte","value":1900}}');"#,
    )
}

fn single(d: &TempDir, post: &str, size: &str) {
    frame(
        d.path(),
        &[
            "open",
            &format!("visible={post}"),
            &format!("visible={size}"),
        ],
        &["page=1/1 count=1 first=5 ", "detail=5 "],
    );
}

#[test]
fn all_eight_source_subsets_filter_before_priority_and_deduplication() {
    let d = candidates();
    for (mask, post, size) in [
        (7, "Y 5", "1901x900"),
        (6, "P 205", "1902x900"),
        (5, "Y 5", "1901x900"),
        (4, "D 305", "1903x900"),
        (3, "Y 5", "1901x900"),
        (2, "P 205", "1902x900"),
        (1, "Y 5", "1901x900"),
        (0, "", ""),
    ] {
        for (bit, source, passing) in [(1, "Y", 1901), (2, "P", 1902), (4, "D", 1903)] {
            let width = if mask & bit == 0 { 1899 } else { passing };
            inject(
                d.path(),
                &format!(
                    "UPDATE work_version SET resolution='{width}x900'
                WHERE work_id=5 AND source='{source}';"
                ),
            );
        }
        if mask == 0 {
            frame(d.path(), &[], &["page=0/0 count=0 first=0 "]);
        } else {
            single(&d, post, size);
        }
    }
}

#[test]
fn unknown_preferred_versions_resolve_independently_and_can_reclaim_the_card() {
    let d = candidates();
    inject(
        d.path(),
        "UPDATE work_version SET resolution=NULL WHERE source IN ('Y','P') AND work_id=5;",
    );
    for (source, width, post) in [
        ("Y", 1899, "P 205"),
        ("P", 1899, "D 305"),
        ("P", 1900, "P 205"),
        ("Y", 1900, "Y 5"),
    ] {
        inject(
            d.path(),
            &format!(
                "UPDATE work_version SET resolution='{width}x900'
            WHERE source='{source}' AND work_id=5;"
            ),
        );
        frame(
            d.path(),
            &["open", &format!("visible={post}")],
            &["count=1 first=5 ", "detail=5 "],
        );
    }
}
