use super::super::{
    albums::album,
    artists::{SEARCH, artists},
    transport,
};
use super::*;
use std::fs;

#[test]
fn album_sizes() {
    let dir = album();
    let last = gui(
        dir.path(),
        &[
            "open",
            "visible=640x480",
            "right",
            "visible=900x600",
            "absent=640x480",
            "idle",
            "right",
            "visible=1600x900",
            "absent=900x600",
        ],
    );
    assert!(last.contains("detail=3:p10 "), "EA-867 {last}");
    assert!(last.contains("page=1/1 count=3 first=3 "), "EA-947 {last}");
}

#[test]
fn duplicate_version() {
    let dir = album();
    inject(
        dir.path(),
        "INSERT INTO work_version(work_id,source,source_pid,page_key,resolution,created_at)
        VALUES(3,'P','3','p1','2000x900',4);",
    );
    let last = gui(
        dir.path(),
        &[
            "open",
            "visible=第 1 / 12 张",
            "label=›",
            "visible=第 2 / 12 张",
            "label=›",
            "visible=第 11 / 12 张",
        ],
    );
    assert!(
        last.contains("count=3 ") && last.contains("detail=3:p10 "),
        "EA-880 {last}"
    );
}

#[test]
fn post_and_profile() {
    let dir = artists();
    inject(
        dir.path(),
        "INSERT INTO work_source(work_id,source,source_pid) VALUES(43,'P','7301');",
    );
    for (route, name, other) in [
        ("users", "Artist 10", "Artist 5"),
        ("artworks", "Artist 5", "Artist 10"),
    ] {
        let last = gui(
            dir.path(),
            &[
                "artists",
                SEARCH,
                &format!("paste=https://pixiv.net/{route}/7301"),
                "label=搜索",
                &format!("visible={name}"),
                &format!("absent={other}"),
            ],
        );
        assert!(last.contains("artist=Studio 01 "), "EA-940 {route}");
    }
}

#[test]
fn admission() {
    let dir = artists();
    inject(
        dir.path(),
        "UPDATE crawl_work SET release_state='partial_released' WHERE work_id=43;
        UPDATE crawl_work SET release_state='gate_pending' WHERE work_id=42;",
    );
    for (term, name) in [("yid43", "Artist 5"), ("yid42", "暂无匹配的画师")] {
        let last = gui(
            dir.path(),
            &[
                "artists",
                SEARCH,
                &format!("paste={term}"),
                "label=搜索",
                &format!("visible={name}"),
            ],
        );
        assert!(last.contains("artist=Studio 01 "), "EA-869 {term}");
    }
}

const POSTS: &str = "INSERT INTO work_source(work_id,source,source_pid,posted_at)
    VALUES(1,'P','101',1),(1,'D','102',1);";

#[test]
fn source_choices() {
    let dir = seeded(POSTS);
    let root = dir.path();
    let first = gui(
        root,
        &["open", "visible=Y 1", "absent=P 101", "absent=D 102"],
    );
    assert!(first.contains("image=Y tags=Y"), "EA-844");
    inject(
        root,
        r#"INSERT INTO artist_name(id,artist_id,name,source) VALUES(2,1,'Dan','D'),(3,1,'Pix','P');
        UPDATE artist SET source_names='{"d":2,"p":3}' WHERE id=1;
        UPDATE artist_name SET is_falsified=1 WHERE id=1;
        UPDATE work_source SET status='unavailable_confirmed' WHERE source='Y' AND work_id=1;
        INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at) VALUES(1,'["pastel"]','D',1);"#,
    );
    let last = gui(
        root,
        &["open", "visible=P 101", "visible=pastel", "absent=D 102"],
    );
    assert!(last.contains("image=P tags=D"), "EA-844 {last}");
    assert!(
        last.contains("artist=Dan ") && last.contains("image=P tags=D"),
        "EA-959 {last}"
    );
}

#[test]
fn same_work_once() {
    let dir = seeded(POSTS);
    inject(
        dir.path(),
        "INSERT INTO crawl_work(round_id,source,work_id,artist_id,release_state,created_at)
        VALUES(1,'P',1,1,'released',99),(1,'D',1,1,'released',100);",
    );
    let last = gui(
        dir.path(),
        &[
            "open",
            "visible=Y 1",
            "label=›",
            "visible=Y 2",
            "back",
            "next",
        ],
    );
    assert!(
        last.contains("page=2/4 count=40 first=41 "),
        "EA-859 {last}"
    );
}

#[test]
fn raw_tags() {
    let dir = seeded(
        r#"INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at)
        VALUES(1,'["青空"]','Y',1),(2,'{"tags":["winter"]}','Y',2);"#,
    );
    let last = gui(
        dir.path(),
        &[
            "open",
            "visible=青空",
            "absent=winter",
            "right",
            "absent=青空",
            "visible=winter",
        ],
    );
    assert!(last.contains("detail=2 "), "EA-893");
}

#[test]
fn no_implicit_rating_filter() {
    let dir = seeded(
        r#"INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at)
        VALUES(1,'["rating:explicit"]','Y',1);"#,
    );
    let last = gui(dir.path(), &["open", "visible=rating:explicit"]);
    assert!(
        last.contains("first=1 ") && last.contains("detail=1 "),
        "EA-916 {last}"
    );
}

#[test]
fn similarity_scope() {
    let dir=seeded("INSERT INTO similarity_pair(artist_id,work_id,peer_work_id,pair_result,pair_state,pair_origin,created_at)
        VALUES(1,2,3,'match','completed','new',1),(1,1,4,'no_match','completed','new',2),
              (1,1,51,'match','completed','new',3);");
    let last = gui(
        dir.path(),
        &[
            "open",
            "visible=相似 #2",
            "visible=相似 #3",
            "absent=相似 #4",
            "absent=相似 #51",
            "label=相似 #3",
            "visible=3 / 40",
        ],
    );
    assert!(last.contains("detail=3 similar=1,2 "), "EA-966 {last}");
}

#[test]
fn strict_history() {
    let dir = seeded(
        "INSERT INTO ui_pref(key,value) VALUES('waterfall_strict','strict');
        INSERT INTO dpy_marker(artist_id,platform,boundary_work_id,updated_at) VALUES(1,'Y',6,100);
        UPDATE work_source SET posted_at=6 WHERE work_id IN (3,7);",
    );
    let last = gui(
        dir.path(),
        &["open", "visible=Y 6", "label=›", "visible=Y 8"],
    );
    assert!(
        last.contains("first=6 ") && last.contains("detail=8 "),
        "EA-973 {last}"
    );
    let reopened = gui(dir.path(), &["open", "visible=Y 6"]);
    assert!(reopened.contains("first=6 "), "EA-933 {reopened}");
}

#[test]
fn justified_geometry() {
    let dir = seeded(
        "UPDATE crawl_work SET release_state='candidate' WHERE work_id>3;
        INSERT INTO work_version(work_id,source,source_pid,resolution,created_at)
        VALUES(1,'Y','1','800x400',1),(2,'Y','2','400x400',1),(3,'Y','3','400x800',1);
        INSERT OR REPLACE INTO ui_pref(key,value) VALUES('waterfall_justified_base_width','200');",
    );
    let log = run(
        dir.path(),
        &["headless", "layout", "viewport=710x800", "geometry"],
    );
    let rows: Vec<Vec<f32>> = log
        .lines()
        .filter_map(|line| line.strip_prefix("card="))
        .map(|s| s.split_whitespace().map(|v| v.parse().unwrap()).collect())
        .collect();
    assert_eq!(rows.len(), 3, "EA-950 {log}");
    for (row, (id, ratio)) in rows.iter().zip([(1., 2.), (2., 1.), (3., 0.5)]) {
        let [work, x, y, w, h]: [f32; 5] = row.as_slice().try_into().unwrap();
        assert_eq!(work, id, "EA-950 {rows:?}");
        assert!(w > 0. && h > 0. && (w - ratio * h).abs() < 0.01, "EA-950 {rows:?}");
        assert!(
            x >= 0. && y >= 0. && x + w <= 710. && y + h <= 800.,
            "EA-950 {rows:?}"
        );
    }
    let (a, b, c) = (&rows[0], &rows[1], &rows[2]);
    assert_eq!(a[2], b[2], "EA-950");
    assert!(
        (a[4] - b[4]).abs() < 0.01 && (a[3] - 2. * b[3]).abs() < 0.01,
        "EA-950 {rows:?}"
    );
    assert!(a[1] + a[3] <= b[1], "EA-950 {rows:?}");
    assert_eq!(c[1], a[1], "EA-950 {rows:?}");
    assert!(c[2] >= a[2] + a[4].max(b[4]), "EA-950 {rows:?}");
    assert_eq!((c[3], c[4]), (100., 200.), "EA-950 {rows:?}");
}

fn remote(root: &Path, port: u16) {
    inject(root,&format!("UPDATE work_source SET origin_url='http://127.0.0.1:{port}/'||source||'/'||work_id||'.webp'
        WHERE work_id IN (3,4);"));
}
const SINGLE: &str = "UPDATE crawl_work SET release_state='candidate' WHERE work_id<>3;";

#[test]
fn failed_original_keeps_detail() {
    let dir = seeded(SINGLE);
    let root = dir.path();
    let bytes = fs::read(root.join("covers/6.webp")).unwrap();
    let paths = transport::observe(
        move |_, _| (403, bytes.clone()),
        |port| {
            remote(root, port);
            let last = gui(
                root,
                &[
                    "open",
                    "visible=高清原图获取失败，已保留占位",
                    "visible=Y 3",
                ],
            );
            assert!(
                last.contains("painted=true detail=3 ") && last.contains("original=false"),
                "EA-919 {last}"
            );
        },
    );
    assert_eq!(paths, ["/Y/3.webp"], "EA-919");
    assert_eq!(
        json(root, &["download", "panel"])["running"],
        json!([]),
        "EA-919"
    );
}

#[test]
fn excluded_formats() {
    let dir = seeded(SINGLE);
    let root = dir.path();
    let paths = transport::observe(
        |_, _| (200, vec![]),
        |port| {
            remote(root, port);
            for tag in ["animated_gif", "animated_webp", "ugoira", "apng"] {
                inject(
                    root,
                    &format!(
                        r#"INSERT OR REPLACE INTO work_meta(work_id,tags_json,meta_source,updated_at)
                VALUES(3,'["{tag}"]','Y',1);"#
                    ),
                );
                let last = gui(root, &["open", "visible=动画类图片已排除，不提供预览"]);
                assert!(last.contains("original=false"), "EA-886 {tag}");
            }
        },
    );
    assert!(paths.is_empty(), "EA-886 {paths:?}");
}

#[test]
fn no_implicit_download() {
    let dir = seeded(SINGLE);
    let root = dir.path();
    let cover = fs::read(root.join("covers/3.webp")).unwrap();
    let bytes = fs::read(root.join("covers/7.webp")).unwrap();
    let paths = transport::observe(
        move |_, _| (200, bytes.clone()),
        |port| {
            remote(root, port);
            let last = gui(
                root,
                &[
                    "open",
                    "visible=Y 3",
                    "back",
                    "click=110,155",
                    "back",
                    "refresh",
                    "click=110,155",
                ],
            );
            assert!(last.contains("original=true"), "EA-900");
        },
    );
    assert_eq!(paths, ["/Y/3.webp", "/Y/3.webp"], "EA-939");
    assert_eq!(
        json(root, &["download", "history"])["history"],
        json!([]),
        "EA-900"
    );
    assert_eq!(
        json(root, &["download", "panel"])["running"],
        json!([]),
        "EA-900"
    );
    assert_eq!(
        fs::read(root.join("covers/3.webp")).unwrap(),
        cover,
        "EA-939"
    );
}

#[test]
fn visible_route() {
    let dir = seeded(SINGLE);
    let root = dir.path();
    inject(
        root,
        "UPDATE crawl_work SET release_state='released' WHERE work_id=4;
        INSERT INTO work_source(work_id,source,source_pid) VALUES(3,'P','930');",
    );
    let bytes = fs::read(root.join("covers/7.webp")).unwrap();
    let paths = transport::observe(
        move |_, _| (200, bytes.clone()),
        |port| {
            remote(root, port);
            let last = gui(root, &["open", "visible=1 / 2"]);
            assert!(
                last.contains("image=Y ") && last.contains("original=true"),
                "EA-911"
            );
        },
    );
    assert_eq!(paths, ["/Y/3.webp"], "EA-911");
}

#[test]
fn placeholder() {
    let dir = seeded(SINGLE);
    let root = dir.path();
    fs::remove_file(root.join("covers/3.webp")).unwrap();
    let last = gui(root, &["visible=暂无封面", "open", "visible=Y 3"]);
    assert!(last.contains("detail=3 "), "EA-875");
    fs::copy(root.join("covers/7.webp"), root.join("covers/3.webp")).unwrap();
    let repaired = gui(root, &["absent=暂无封面", "open", "visible=Y 3"]);
    assert!(repaired.contains("painted=true detail=3 "), "EA-971");
}
