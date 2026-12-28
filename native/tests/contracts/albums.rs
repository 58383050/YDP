use super::*;
use std::fs;

pub(super) fn album() -> TempDir {
    let dir = seeded(
        "UPDATE crawl_work SET release_state='candidate' WHERE work_id<>3;
         UPDATE work_source SET source='P',image_count=12 WHERE work_id=3;
         INSERT INTO work_version(id,work_id,source,source_pid,page_key,resolution,created_at)
         VALUES(11,3,'P','3','p10','1600x900',3),(2,3,'P','3','p1','900x600',2),
               (1,3,'P','3','p0','640x480',1);",
    );
    for page in [0, 1, 10] {
        fs::copy(
            dir.path().join(format!("covers/{}.webp", page + 1)),
            dir.path().join(format!("covers/3_p{page}.webp")),
        )
        .unwrap();
    }
    dir
}

#[test]
fn numeric_page_keys_walk_in_order_without_inventing_missing_pages() {
    let dir = album();
    frame(
        dir.path(),
        &[
            "open",
            "visible=第 1 / 12 张",
            "visible=640x480",
            "label=›",
            "visible=第 2 / 12 张",
            "visible=900x600",
            "label=›",
            "visible=第 11 / 12 张",
            "visible=1600x900",
            "label=›",
            "visible=3 / 3",
        ],
        &["page=1/1 count=3 first=3 ", "detail=3:p10 ", "visited=3 "],
    );
}

#[test]
fn multiple_versions_of_one_page_still_produce_one_card() {
    let dir = album();
    inject(
        dir.path(),
        "INSERT INTO work_version(work_id,source,source_pid,page_key,resolution,created_at)
        VALUES(3,'P','3','p1','2000x900',4);",
    );
    frame(
        dir.path(),
        &["open", "label=›", "label=›", "visible=第 11 / 12 张"],
        &["count=3 ", "detail=3:p10 "],
    );
}

#[test]
fn preview_reverse_navigation_and_revisit_reuse_only_the_selected_page() {
    let dir = album();
    frame(
        dir.path(),
        &[
            "open",
            "label=›",
            "label=›",
            "label=‹",
            "visible=900x600",
            "absent=1600x900",
        ],
        &["detail=3:p1 ", "visited=3 "],
    );
}

#[test]
fn page_specific_resolution_filter_keeps_the_original_position_in_the_post() {
    let dir = album();
    inject(
        dir.path(),
        r#"INSERT INTO ui_pref(key,value) VALUES('waterfall_resolution_filter',
        '{"enabled":true,"root":{"kind":"cmp","axis":"width","op":"gte","value":1200}}');"#,
    );
    frame(
        dir.path(),
        &[
            "open",
            "visible=1 / 1",
            "visible=第 11 / 12 张",
            "visible=1600x900",
        ],
        &["count=1 ", "detail=3:p10 "],
    );
}

#[test]
fn saving_the_middle_page_never_hides_pending_siblings() {
    let dir = album();
    inject(
        dir.path(),
        "INSERT INTO local_file(artist_id,rel_path,present,owned,version_id)
        VALUES(1,'album/3-1.webp',1,1,2);",
    );
    frame(
        dir.path(),
        &[
            "open",
            "visible=第 1 / 12 张",
            "label=›",
            "visible=第 11 / 12 张",
        ],
        &["count=2 ", "detail=3:p10 "],
    );
}

#[test]
fn strict_filter_reinstates_only_the_deleted_page_after_restart() {
    let dir = album();
    inject(
        dir.path(),
        "INSERT INTO local_file(artist_id,rel_path,present,owned,version_id)
        VALUES(1,'album/zero.webp',1,1,1),(1,'album/one.webp',0,1,2);",
    );
    frame(
        dir.path(),
        &["label=仅排除已下载", "open", "visible=第 2 / 12 张"],
        &["count=2 ", "detail=3:p1 "],
    );
    frame(
        dir.path(),
        &["open", "visible=900x600", "label=›", "visible=1600x900"],
        &["count=2 ", "detail=3:p10 "],
    );
}

#[test]
fn second_page_post_link_keeps_the_post_id_and_never_advances_the_viewer() {
    let dir = album();
    frame(
        dir.path(),
        &[
            "open",
            "label=›",
            "label=P 3",
            "url=https://www.pixiv.net/artworks/3",
            "visible=第 2 / 12 张",
        ],
        &["detail=3:p1 ", "visited=2 "],
    );
}

#[test]
fn a_similarity_jump_reaches_the_matched_page_and_siblings_have_no_phantom_peer() {
    let dir = album();
    inject(dir.path(),"UPDATE crawl_work SET release_state='released' WHERE work_id=4;
        INSERT INTO similarity_pair(artist_id,work_id,page_key,peer_work_id,pair_state,pair_result,pair_origin,created_at)
        VALUES(1,3,'p1',4,'completed','match','new',1);");
    frame(
        dir.path(),
        &[
            "open",
            "absent=相似 #4",
            "label=›",
            "label=相似 #4",
            "visible=Y 4",
            "label=相似 #3:p1",
            "visible=第 2 / 12 张",
        ],
        &["detail=3:p1 similar=4 ", "visited=3 "],
    );
}

#[test]
fn a_cluster_on_one_page_does_not_move_the_rest_of_the_post() {
    let dir = album();
    inject(
        dir.path(),
        "UPDATE crawl_work SET release_state='released' WHERE work_id=4;
        INSERT INTO similarity_cluster(id,round_id,artist_id,anchor_work_id,anchor_page_key)
        VALUES(2,1,1,3,'p1');
        INSERT INTO similarity_cluster_member(cluster_id,work_id,page_key)
        VALUES(2,3,'p1'),(2,4,NULL);",
    );
    frame(
        dir.path(),
        &[
            "open",
            "visible=第 1 / 12 张",
            "label=›",
            "visible=第 2 / 12 张",
            "label=›",
            "visible=Y 4",
            "label=›",
            "visible=第 11 / 12 张",
        ],
        &["count=4 ", "detail=3:p10 ", "visited=4 "],
    );
}

#[test]
fn a_download_click_passes_the_visible_page_and_its_own_rotation_to_the_queue() {
    let dir = album();
    let root = dir.path();
    let bytes = fs::read(root.join("covers/9.webp")).unwrap();
    let paths = transport::observe(
        move |_, _| (200, bytes.clone()),
        |port| {
            inject(
                root,
                &format!(
                    "UPDATE work_source SET origin_url='http://127.0.0.1:{port}/3_p0.webp' WHERE work_id=3;"
                ),
            );
            frame(
                root,
                &[
                    "open",
                    "label=旋转",
                    "label=›",
                    "label=旋转",
                    "label=旋转",
                    "label=下载原图",
                ],
                &["detail=3:p1 ", "panel=Some(Downloads)"],
            );
            let panel = json(root, &["download", "panel"]);
            let history = json(root, &["download", "history"]);
            let rows = panel["running"]
                .as_array()
                .unwrap()
                .iter()
                .chain(history["history"].as_array().unwrap())
                .filter(|row| row["workId"] == 3)
                .collect::<Vec<_>>();
            assert!(!rows.is_empty());
            assert!(
                rows.iter()
                    .all(|r| r["id"] == rows[0]["id"] && r["pageIndex"] == 1 && r["angle"] == 180)
            );
        },
    );
    assert_eq!(paths[0], "/3_p0.webp");
    assert!(paths.len() >= 2 && paths[1..].iter().all(|path| path == "/3_p1.webp"));
}

#[test]
fn an_absent_page_cover_never_reuses_the_work_or_previous_page_texture() {
    let dir = album();
    fs::remove_file(dir.path().join("covers/3_p1.webp")).unwrap();
    frame(
        dir.path(),
        &["open", "label=›", "visible=暂无封面或本地原图"],
        &["painted=false detail=3:p1 ", "original=false"],
    );
}

#[test]
fn failed_second_page_badge_disappears_when_that_page_alone_is_filtered() {
    let dir = album();
    inject(
        dir.path(),
        "INSERT INTO download_task(artist_id,work_id,page_index,url,ext,target_rel_path,
        status,attempts,run_epoch,created_at,updated_at,last_error)
        VALUES(1,3,1,'','png','one.png','failed',1,1,1,9999999999999,'download_timeout');",
    );
    frame(dir.path(), &["visible=下载失败"], &["count=3 "]);
    inject(
        dir.path(),
        "INSERT INTO local_file(artist_id,rel_path,present,owned,version_id)
        VALUES(1,'album/one.webp',1,1,2);",
    );
    frame(dir.path(), &["absent=下载失败"], &["count=2 "]);
}

#[test]
fn two_open_pages_fetch_distinct_originals_and_back_navigation_hits_the_cache() {
    let dir = album();
    let root = dir.path();
    let original = |width, height| {
        let mut bytes = std::io::Cursor::new(Vec::new());
        image::RgbImage::new(width, height)
            .write_to(&mut bytes, image::ImageFormat::WebP)
            .unwrap();
        bytes.into_inner()
    };
    let first = original(73, 51);
    let second = original(89, 63);
    let paths = transport::observe(
        move |_, path| match path {
            "/3_p0.webp" => (200, first.clone()),
            "/3_p1.webp" => (200, second.clone()),
            _ => (404, Vec::new()),
        },
        |port| {
            inject(
                root,
                &format!(
                    "UPDATE work_source SET origin_url='http://127.0.0.1:{port}/3_p0.webp' WHERE work_id=3;"
                ),
            );
            frame(
                root,
                &[
                    "open",
                    "visible=640x480",
                    "texture=73x51",
                    "label=›",
                    "visible=900x600",
                    "texture=89x63",
                    "label=‹",
                    "visible=640x480",
                    "texture=73x51",
                ],
                &["detail=3:p0 ", "original=true", "visited=2 "],
            );
        },
    );
    assert_eq!(paths, ["/3_p0.webp", "/3_p1.webp"]);
    assert_eq!(
        json(root, &["download", "history"])["history"],
        serde_json::json!([])
    );
}

#[test]
fn second_page_never_fetches_the_posts_generic_first_image() {
    let dir = album();
    let root = dir.path();
    let bytes = fs::read(root.join("covers/4.webp")).unwrap();
    let paths = transport::observe(
        move |_, _| (200, bytes.clone()),
        |port| {
            inject(
                root,
                &format!(
                    "UPDATE work_source SET origin_url='http://127.0.0.1:{port}/first.webp' WHERE work_id=3;"
                ),
            );
            frame(
                root,
                &["open", "label=›", "visible=暂无高清原图，已保留封面"],
                &["detail=3:p1 ", "original=false"],
            );
        },
    );
    assert_eq!(paths, ["/first.webp"]);
}

#[test]
fn downloading_one_explicit_page_publishes_only_its_bytes_and_keeps_other_cards() {
    let dir = album();
    let root = dir.path();
    let bytes = fs::read(root.join("covers/8.webp")).unwrap();
    let original = bytes.clone();
    let paths = transport::observe(
        move |_, _| (200, bytes.clone()),
        |port| {
            inject(
                root,
                &format!(
                    "UPDATE work_source SET origin_url='http://127.0.0.1:{port}/3_p0.webp' WHERE work_id=3;"
                ),
            );
            let result = json(root, &["download", "add", "3", "page=1", "angle=90"]);
            assert_eq!(result["pageIndex"], 1);
            assert_eq!(result["status"], "completed");
            assert_eq!(result["angle"], 90);
        },
    );
    assert_eq!(paths, ["/3_p1.webp"]);
    assert_eq!(
        fs::read(root.join("originals/Studio 01/3 p1 Studio 01.webp")).unwrap(),
        original
    );
    inject(
        root,
        "UPDATE work_source SET origin_url=NULL WHERE work_id=3;",
    );
    frame(
        root,
        &["open", "label=›", "visible=第 11 / 12 张"],
        &["count=2 ", "detail=3:p10 "],
    );
}

fn pending_page(root: &Path, key: &str) {
    inject(root,&format!("INSERT INTO restore_pending(artist_id,work_id,page_key,target_rel_path,temp_path,reason)
        VALUES(1,3,'{key}','album/item.jpg','temp-item','unreadable');"));
}

#[test]
fn a_restore_notification_navigates_to_the_requested_page_of_the_post() {
    let dir = album();
    pending_page(dir.path(), "p10");
    frame(
        dir.path(),
        &[
            "click=1170,415",
            "label=查看作品 #3",
            "visible=第 11 / 12 张",
            "visible=1600x900",
        ],
        &["detail=3:p10 ", "panel=None"],
    );
}

#[test]
fn a_notification_for_a_missing_page_never_substitutes_an_available_sibling() {
    let dir = album();
    pending_page(dir.path(), "p2");
    frame(
        dir.path(),
        &[
            "click=1170,415",
            "label=查看作品 #3",
            "visible=该作品不在当前筛选结果中",
            "absent=下载原图",
        ],
        &["panel=Some(Notices)", "visited=0 "],
    );
}
