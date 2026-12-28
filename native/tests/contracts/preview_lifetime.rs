use super::*;
use serde_json::json;
use std::fs;

fn attach(root: &Path, port: u16) {
    inject(
        root,
        &format!(
            "UPDATE work_source SET origin_url='http://127.0.0.1:{port}/3_p0.webp' WHERE work_id=3;"
        ),
    );
}

#[test]
fn pixiv_page_keys_survive_reverse_navigation() {
    let dir = albums::album();
    let root = dir.path();
    let first = fs::read(root.join("covers/7.webp")).unwrap();
    let second = fs::read(root.join("covers/8.webp")).unwrap();
    let cover = fs::read(root.join("covers/3_p0.webp")).unwrap();
    let calls = transport::observe(
        move |_, path| match path {
            "/3_p0.webp" => (200, first.clone()),
            "/3_p1.webp" => (200, second.clone()),
            _ => (404, Vec::new()),
        },
        |port| {
            attach(root, port);
            let last = gui(
                root,
                &[
                    "open",
                    "visible=640x480",
                    "texture=192x240",
                    "label=›",
                    "visible=900x600",
                    "texture=192x144",
                    "label=‹",
                    "visible=640x480",
                    "texture=192x240",
                ],
            );
            assert!(
                last.contains("original=true pixels=192x240 ") && last.contains("visited=2 "),
                "EA-104 {last}"
            );
            assert_eq!(
                json(root, &["download", "panel"])["running"],
                json!([]),
                "EA-100"
            );
            assert_eq!(
                json(root, &["download", "history"])["history"],
                json!([]),
                "EA-100"
            );
        },
    );
    assert_eq!(calls, ["/3_p0.webp", "/3_p1.webp"], "EA-104");
    assert_eq!(
        fs::read(root.join("covers/3_p0.webp")).unwrap(),
        cover,
        "EA-102"
    );
}

#[test]
fn damaged_pixiv_response_cannot_poison_the_next_session() {
    let dir = albums::album();
    let root = dir.path();
    let bytes = fs::read(root.join("covers/7.webp")).unwrap();
    let cover = fs::read(root.join("covers/3_p0.webp")).unwrap();
    let calls = transport::observe(
        move |i, _| {
            (
                200,
                if i == 0 {
                    b"truncated".to_vec()
                } else {
                    bytes.clone()
                },
            )
        },
        |port| {
            attach(root, port);
            let failed = gui(root, &["open", "visible=高清原图获取失败，已保留占位"]);
            assert!(failed.contains("original=false"), "EA-101 {failed}");
            assert_eq!(
                json(root, &["download", "panel"])["running"],
                json!([]),
                "EA-103"
            );
            let next = gui(root, &["open", "absent=高清原图获取失败，已保留占位"]);
            assert!(next.contains("original=true"), "EA-103 {next}");
        },
    );
    assert_eq!(calls, ["/3_p0.webp", "/3_p0.webp"], "EA-101");
    assert_eq!(
        fs::read(root.join("covers/3_p0.webp")).unwrap(),
        cover,
        "EA-91"
    );
}

#[test]
fn eviction_under_low_budget_keeps_the_completed_original_and_cover() {
    let d = albums::album();
    let root = d.path();
    inject(
        root,
        "INSERT INTO ui_pref(key,value) VALUES('hd_preview_cache_max_bytes','4096');",
    );
    let bytes = fs::read(root.join("covers/6.webp")).unwrap();
    let reply = bytes.clone();
    let cover = fs::read(root.join("covers/3_p1.webp")).unwrap();
    let calls = transport::observe(
        move |_, _| (200, reply.clone()),
        |port| {
            attach(root, port);
            let last = gui(
                root,
                &["open", "label=›", "label=‹", "visible=第 1 / 12 张"],
            );
            assert!(last.contains("original=true"), "EA-104 {last}");
            let task = json(root, &["download", "add", "3", "page=1"]);
            assert_eq!(task["status"], "completed", "EA-91");
            let file = root
                .join("originals")
                .join(task["fileRelPath"].as_str().unwrap());
            assert_eq!(fs::read(file).unwrap(), bytes, "EA-91");
            assert_eq!(
                fs::read(root.join("covers/3_p1.webp")).unwrap(),
                cover,
                "EA-102"
            );
        },
    );
    assert_eq!(
        calls,
        ["/3_p0.webp", "/3_p1.webp", "/3_p0.webp", "/3_p1.webp"],
        "EA-104"
    );
}

#[test]
fn permanent_source_loss_cannot_replace_a_local_original() {
    let d = seeded("UPDATE crawl_work SET release_state='candidate' WHERE work_id<>3;");
    let root = d.path();
    let bytes = fs::read(root.join("covers/9.webp")).unwrap();
    let reply = bytes.clone();
    let calls = transport::observe(
        move |_, _| (200, reply.clone()),
        |port| {
            attach(root, port);
            let task = json(root, &["download", "add", "3"]);
            let file = root
                .join("originals")
                .join(task["fileRelPath"].as_str().unwrap());
            inject(
                root,
                "UPDATE work_source SET status='unavailable_confirmed' WHERE work_id=3;",
            );
            let history = json(root, &["download", "history"]);
            assert_eq!(history["history"][0]["present"], true, "EA-603");
            assert_eq!(fs::read(file).unwrap(), bytes, "EA-595");
            assert_eq!(history["history"][0]["source"], "Y", "EA-1072");
        },
    );
    assert_eq!(calls, ["/3_p0.webp"], "EA-595");
}

#[test]
fn confirmed_circle_uses_its_own_tier_and_no_personal_fallback() {
    for tier in [2, 3, 4, 5] {
        let d = seeded(
            "INSERT INTO society(id,name,source_url,status)
             VALUES(7,'Collective','https://example.invalid/group','confirmed');
             INSERT INTO work_attribution(pid,yid,archive_society_id) VALUES(999,'4',7);",
        );
        let root = d.path();
        let bytes = fs::read(root.join("covers/4.webp")).unwrap();
        let reply = bytes.clone();
        let paths = transport::observe(
            move |_, _| (200, reply.clone()),
            |port| {
                let url = format!("http://127.0.0.1:{port}/circle.webp");
                let task = json(
                    root,
                    &["download", "add", "4", &url, &format!("tier={tier}")],
                );
                let path = task["fileRelPath"].as_str().unwrap();
                assert!(
                    path.starts_with(&format!("Collective/{tier}/")),
                    "EA-LAT-ADJ-05 {path}"
                );
                assert_eq!(
                    fs::read(root.join("originals").join(path)).unwrap(),
                    bytes,
                    "EA-LAT-ADJ-05"
                );
                assert!(!root.join("originals/Studio 01").exists(), "EA-LAT-M03-01");
            },
        );
        assert_eq!(paths, ["/circle.webp"], "EA-LAT-ADJ-05");
    }
}
