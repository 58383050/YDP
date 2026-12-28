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
            let empty = gui(d.path(), &["open", "absent=下载原图"]);
            assert!(empty.contains("page=0/0 count=0 first=0 ") && !empty.contains(" detail="));
        } else {
            single(&d, post, size);
            let link = match post {
                "Y 5" => "url=https://yande.re/post/show/5",
                "P 205" => "url=https://www.pixiv.net/artworks/205",
                "D 305" => "url=https://danbooru.donmai.us/posts/305",
                _ => unreachable!(),
            };
            frame(d.path(), &["open", &format!("label={post}"), link], &["detail=5 "]);
        }
    }
}

#[test]
fn unknown_preferred_versions_resolve_independently_and_can_reclaim_the_card() {
    let d = candidates();
    let y = ("Y 5", "https://yande.re/post/show/5");
    let pixiv = ("P 205", "https://www.pixiv.net/artworks/205");
    let dan = ("D 305", "https://danbooru.donmai.us/posts/305");
    for (yw, pw, (post, url), size) in [
        ("NULL", "NULL", y, None),
        ("NULL", "'1900x900'", y, None),
        ("'1899x900'", "NULL", pixiv, None),
        ("'1899x900'", "'1899x900'", dan, Some("1903x900")),
        ("'1899x900'", "'1900x900'", pixiv, Some("1900x900")),
        ("'1900x900'", "'1900x900'", y, Some("1900x900")),
    ] {
        inject(d.path(), &format!("UPDATE work_version SET resolution=
            CASE source WHEN 'Y' THEN {yw} ELSE {pw} END
            WHERE work_id=5 AND source IN ('Y','P')"));
        let mut actions = vec!["open".to_owned(), format!("label={post}"), format!("url={url}")];
        if let Some(size) = size {
            actions.push(format!("visible={size}"));
        } else {
            for known in ["1899x900", "1900x900", "1903x900"] {
                actions.push(format!("absent={known}"));
            }
        }
        frame(d.path(), &actions.iter().map(String::as_str).collect::<Vec<_>>(),
            &["page=1/1 count=1 first=5 ", "detail=5 "]);
    }
}
