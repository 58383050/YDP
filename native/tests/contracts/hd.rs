use super::*;
use serde_json::json;
use std::fs;

fn single() -> TempDir {
    seeded("UPDATE crawl_work SET release_state='candidate' WHERE work_id<>3;")
}

fn attach(root: &Path, port: u16) {
    inject(root,&format!("UPDATE work_source SET origin_url='http://127.0.0.1:{port}/'||source||'/'||work_id||'.webp'
        WHERE work_id IN (3,4,5);"));
}

#[test]
fn every_registered_site_can_replace_the_cover_without_a_formal_download() {
    let dir = single();
    let root = dir.path();
    let sites = run(root, &["sites"]);
    let names = sites
        .lines()
        .map(|row| row.split('\t').next().unwrap())
        .collect::<Vec<_>>();
    assert_eq!(names.len(), 18);
    let bytes = fs::read(root.join("covers/7.webp")).unwrap();
    let cover = fs::read(root.join("covers/3.webp")).unwrap();
    let paths = transport::observe(
        move |_, _| (200, bytes.clone()),
        |port| {
            for (i, site) in names.iter().enumerate() {
                inject(root,&format!("INSERT INTO source_adapter(source,state) VALUES('{site}','active')
                ON CONFLICT(source) DO UPDATE SET state='active';
                INSERT OR IGNORE INTO source_priority(dimension,source,position) VALUES('image','{site}',{});
                UPDATE work_source SET source='{site}' WHERE work_id=3;",i+20));
                attach(root, port);
                frame(
                    root,
                    &["open", "absent=高清原图获取失败，已保留占位"],
                    &["detail=3 ", &format!("image={site} "), "original=true"],
                );
            }
        },
    );
    assert_eq!(
        paths,
        names
            .iter()
            .map(|s| format!("/{s}/3.webp"))
            .collect::<Vec<_>>()
    );
    assert_eq!(fs::read(root.join("covers/3.webp")).unwrap(), cover);
    assert_eq!(json(root, &["download", "history"])["history"], json!([]));
    assert_eq!(json(root, &["download", "panel"])["running"], json!([]));
}

#[test]
fn a_successful_http_response_with_broken_pixels_keeps_the_cover_and_can_retry() {
    let dir = single();
    let root = dir.path();
    let bytes = fs::read(root.join("covers/5.webp")).unwrap();
    let paths = transport::observe(
        move |n, _| {
            (
                200,
                if n == 0 {
                    b"broken".to_vec()
                } else {
                    bytes.clone()
                },
            )
        },
        |port| {
            attach(root, port);
            frame(
                root,
                &[
                    "open",
                    "visible=高清原图获取失败，已保留占位",
                    "back",
                    "click=110,155",
                    "absent=高清原图获取失败，已保留占位",
                ],
                &["painted=true detail=3 ", "original=true"],
            );
        },
    );
    assert_eq!(paths, ["/Y/3.webp", "/Y/3.webp"]);
}

#[test]
fn an_http_error_does_not_become_an_image_or_a_download_retry() {
    let dir = single();
    let root = dir.path();
    let bytes = fs::read(root.join("covers/6.webp")).unwrap();
    let paths = transport::observe(
        move |_, _| (403, bytes.clone()),
        |port| {
            attach(root, port);
            frame(
                root,
                &["open", "visible=高清原图获取失败，已保留占位"],
                &["painted=true detail=3 ", "original=false"],
            );
        },
    );
    assert_eq!(paths, ["/Y/3.webp"]);
    assert_eq!(json(root, &["download", "panel"])["running"], json!([]));
}

#[test]
fn a_decoded_image_larger_than_the_budget_is_displayed_but_not_retained() {
    let dir = single();
    let root = dir.path();
    inject(
        root,
        "INSERT INTO ui_pref(key,value) VALUES('hd_preview_cache_max_bytes','4096');",
    );
    let bytes = fs::read(root.join("covers/6.webp")).unwrap();
    let paths = transport::observe(
        move |_, _| (200, bytes.clone()),
        |port| {
            attach(root, port);
            frame(
                root,
                &["open", "back", "click=110,155"],
                &["original=true", "visited=1 "],
            );
        },
    );
    assert_eq!(paths, ["/Y/3.webp", "/Y/3.webp"]);
}

#[test]
fn decoded_cache_evicts_the_least_recently_viewed_work_at_capacity() {
    let dir = single();
    let root = dir.path();
    let image = root.join("covers/1.webp");
    let (width, height) = image::image_dimensions(&image).unwrap();
    let original = format!("texture={width}x{height}");
    let budget = 2 * width * height * 4;
    inject(
        root,
        &format!(
            "UPDATE crawl_work SET release_state='released' WHERE work_id IN (4,5);
             INSERT INTO ui_pref(key,value) VALUES('hd_preview_cache_max_bytes','{budget}');"
        ),
    );
    let bytes = fs::read(image).unwrap();
    let paths = transport::observe(
        move |_, _| (200, bytes.clone()),
        |port| {
            attach(root, port);
            frame(
                root,
                &[
                    "click=300,155",
                    "visible=Y 4",
                    &original,
                    "label=›",
                    "visible=Y 5",
                    "label=‹",
                    "visible=Y 4",
                    &original,
                    "label=‹",
                    "visible=Y 3",
                    "label=›",
                    "visible=Y 4",
                    &original,
                    "label=›",
                    "visible=Y 5",
                ],
                &["detail=5 ", "original=true", "visited=3 "],
            );
        },
    );
    assert_eq!(paths, ["/Y/4.webp", "/Y/5.webp", "/Y/3.webp", "/Y/5.webp"]);
}

#[test]
fn reopening_after_a_view_refresh_discards_the_previous_image_revision() {
    let dir = single();
    let root = dir.path();
    let bytes = fs::read(root.join("covers/9.webp")).unwrap();
    let paths = transport::observe(
        move |_, _| (200, bytes.clone()),
        |port| {
            attach(root, port);
            frame(
                root,
                &[
                    "open",
                    "back",
                    "click=110,155",
                    "back",
                    "refresh",
                    "click=110,155",
                ],
                &["original=true", "visited=1 "],
            );
        },
    );
    assert_eq!(paths, ["/Y/3.webp", "/Y/3.webp"]);
}

#[test]
fn animation_tags_block_the_transfer_before_any_bytes_are_requested() {
    let dir = single();
    let root = dir.path();
    let paths = transport::observe(
        |_, _| (200, vec![]),
        |port| {
            attach(root, port);
            for tag in ["animated_gif", "animated_webp", "ugoira", "apng"] {
                inject(
                    root,
                    &format!(
                        "INSERT OR REPLACE INTO work_meta(work_id,tags_json,meta_source,updated_at)
                VALUES(3,'[\"{tag}\"]','Y',1);"
                    ),
                );
                frame(
                    root,
                    &["open", "visible=动画类图片已排除，不提供预览"],
                    &["original=false"],
                );
            }
        },
    );
    assert!(paths.is_empty());
}

#[test]
fn a_missing_thumbnail_does_not_prevent_loading_a_valid_original() {
    let dir = single();
    let root = dir.path();
    fs::remove_file(root.join("covers/3.webp")).unwrap();
    let bytes = fs::read(root.join("covers/4.webp")).unwrap();
    let paths = transport::observe(
        move |_, _| (200, bytes.clone()),
        |port| {
            attach(root, port);
            frame(
                root,
                &["visible=暂无封面", "open", "absent=暂无封面或本地原图"],
                &["painted=true detail=3 ", "original=true"],
            );
        },
    );
    assert_eq!(paths, ["/Y/3.webp"]);
}

#[test]
fn an_existing_complete_local_original_precedes_the_remote_route() {
    let dir = single();
    let root = dir.path();
    let bytes = fs::read(root.join("covers/9.webp")).unwrap();
    let paths = transport::observe(
        move |_, _| (200, bytes.clone()),
        |port| {
            attach(root, port);
            let saved = json(root, &["download", "add", "3"]);
            assert_eq!(saved["status"], "completed");
            frame(
                root,
                &["open", "visible=Y 3"],
                &["detail=3 ", "original=true"],
            );
        },
    );
    assert_eq!(paths, ["/Y/3.webp"]);
}

#[test]
fn disabled_prefetch_does_not_request_the_next_card_or_a_hidden_source() {
    let dir = single();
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
            attach(root, port);
            frame(
                root,
                &["open", "visible=1 / 2"],
                &["original=true", "image=Y "],
            );
        },
    );
    assert_eq!(paths, ["/Y/3.webp"]);
}
