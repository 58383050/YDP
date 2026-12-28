use super::*;
use super::super::{local_image, transport};
use serde_json::json;
use std::fs;

fn no_download(root: &Path, ea: &str) {
    assert_eq!(json(root, &["download","panel"])["running"], json!([]), "{ea}");
    assert_eq!(json(root, &["download","history"])["history"], json!([]), "{ea}");
}

// One real request leaves a resumable checkpoint. Keep its endpoint alive
// across desktop sessions to detect even a request that leaves no receipt.
macro_rules! passive {
    ($($name:ident, $ea:literal, $uid:literal, $body:literal, [$($step:literal),+];)+) => {$(
        #[test]
        fn $name() {
            let dir = library();
            let root = dir.path();
            let paths = transport::observe(|_, _| (200, $body.as_bytes().to_vec()), |port| {
                let route = format!("local:{port}");
                let batch = json(root, &["crawl","rescan","history",&route,"1",$uid]);
                assert_eq!(batch["tasks"][0]["status"], "queued", "{}", $ea);
                assert_eq!(batch["tasks"][0]["requests"], 1, "{}", $ea);
                let last = gui(root, &[$($step),+, "label=抓取任务", "visible=完整重扫", "url="]);
                assert!(last.contains("panel=Some(Crawl)"), "{} {last}", $ea);
                assert_eq!(monitor(root), batch, "{}", $ea);
                no_download(root, $ea);
            });
            assert_eq!(paths.len(), 1, "{} {paths:?}", $ea);
        }
    )+};
}

passive! {
    no_initial_probe, "EA-227", "5", r#"{"error":false,"body":{"illusts":{"721":{}},"manga":[]}}"#,
        ["crawl","visible=P   queued   1 项   失败 0 次","idle"];
    no_switch_on_refresh, "EA-235", "5", r#"{"error":false,"body":{"illusts":[],"manga":{"722":{}}}}"#,
        ["click=988,32","visible=P   queued   1 项   失败 0 次","absent=切换节点","idle","idle"];
    no_dispatch_after_downloads, "EA-250", "1", r#"[{"id":801,"tags":"sky"}]"#,
        ["crawl","back","downloads","visible=暂无下载任务","back","crawl"];
    no_request_on_return, "EA-273-04", "3", r#"[{"id":802,"tag_string":"rain"}]"#,
        ["next","crawl","visible=D   queued   1 项   失败 0 次","back","click=988,32"];
    reopen_pending_pid, "EA-276-04", "5", r#"{"error":false,"body":{"illusts":{"723":{}},"manga":{"724":{}}}}"#,
        ["crawl","back","next","crawl","visible=P   queued   1 项   失败 0 次"];
    restore_without_retry, "EA-277-04", "1", r#"[{"id":803,"tags":"moon"}]"#,
        ["crawl","back","settings","back","crawl","visible=Y   queued   1 项   失败 0 次"];
}

#[test]
fn candidate_ids_are_not_details_or_image_pages() {
    let dir = library();
    let root = dir.path();
    let listener = loopback::listen().unwrap();
    let (index, pending) = once(root, &listener, &["5"],
        r#"{"error":false,"body":{"illusts":{"800":{},"801":{}},"manga":{"801":{}}}}"#);
    assert!(index.contains("/ajax/user/77/profile/all"), "EA-866");
    assert_eq!(pending["tasks"][0]["last"]["count"], 0, "EA-138");
    assert_eq!(pending["tasks"][0]["status"], "queued", "EA-137");
    let (request, done) = once(root, &listener, &["5"], r#"{"error":false,"body":{"works":{
        "800":{"id":"800","userId":"77","tags":["blue"],"pageCount":1},
        "801":{"id":"801","userId":"77","tags":["sky"],"pageCount":12}}}}"#);
    for pid in ["=800","=801"] {
        assert_eq!(request.matches(pid).count(), 1, "EA-866 {request}");
    }
    let row = &done["tasks"][0];
    assert_eq!(row["task"], pending["tasks"][0]["task"], "EA-137");
    assert_eq!(row["last"]["count"], 2, "EA-201");
    assert_eq!(row["status"], "done", "EA-210");
    no_download(root, "EA-208");
    let last = gui(root, &["crawl","visible=P   done   1 项   失败 0 次",
        "absent=逐 UID 候选数","absent=跨 UID 重叠数","absent=跨 UID 去重数"]);
    assert!(last.contains("panel=Some(Crawl)"), "EA-142 {last}");
    assert_eq!(monitor(root), done, "EA-208");
}

#[test]
fn invalid_owner_or_incomplete_response_never_earns_detail_credit() {
    for invalid in [r#""userId":"78","tags":[]"#, r#""userId":"77""#] {
        let dir = library();
        let root = dir.path();
        let listener = loopback::listen().unwrap();
        once(root, &listener, &["5"], r#"{"error":false,"body":{"illusts":{"900":{}},"manga":[]}}"#);
        let body = r#"{"error":false,"body":{"works":{"900":{"id":"900","pageCount":9,FIELDS}}}}"#;
        let (url, rejected) = once(root, &listener, &["5"], &body.replace("FIELDS", invalid));
        let failed = &rejected["tasks"][0];
        assert_eq!(failed["last"]["result"], "invalid_catalog", "EA-879 {invalid}");
        assert!(failed["last"].get("count").is_none(), "EA-199 {invalid}");
        assert_eq!(failed["status"], "failed_retryable", "EA-946 {invalid}");
        let (retry, accepted) = once(root, &listener, &["5"],
            &body.replace("FIELDS", r#""userId":"77","tags":[]"#));
        assert_eq!(retry, url, "EA-879");
        let valid = &accepted["tasks"][0];
        assert_eq!(valid["failures"], 0, "EA-946");
        assert_eq!(valid["last"]["count"], 1, "EA-199");
        assert_eq!(valid["requests"], 3, "EA-199");
    }
}

#[test]
fn malformed_second_page_must_be_retried_before_end_of_catalog() {
    let dir = library();
    let root = dir.path();
    let listener = loopback::listen().unwrap();
    let (_, start) = once(root, &listener, &["1"], r#"[{"id":9003,"tags":"sky"}]"#);
    let (line, bad) = once(root, &listener, &["1"],
        r#"[{"id":9002,"tags":"sky"},{"id":0,"tags":"broken"}]"#);
    assert!(line.contains("page=2&"), "EA-135");
    assert_eq!(bad["tasks"][0]["status"], "failed_retryable", "EA-135");
    assert_eq!(bad["tasks"][0]["last"]["result"], "invalid_catalog", "EA-135");
    let (retry, fixed) = once(root, &listener, &["1"], r#"[{"id":9002,"tags":"sky"}]"#);
    assert_eq!(retry, line, "EA-135");
    assert_eq!(fixed["tasks"][0]["task"], start["tasks"][0]["task"], "EA-135");
    let (end, done) = once(root, &listener, &["1"], "[]");
    assert!(end.contains("page=3&"), "EA-135");
    assert_eq!(done["tasks"][0]["status"], "done", "EA-135");
}

#[test]
fn catalog_with_display_urls_does_not_fetch_originals_for_format_detection() {
    let dir = library();
    let root = dir.path();
    let listener = loopback::listen().unwrap();
    let images = transport::observe(|_, _| (404, vec![]), |port| {
        let base = format!("http://127.0.0.1:{port}");
        let body = json!([
            {"id":901,"tags":"sky","file_ext":"jpg","file_url":format!("{base}/full.jpg"),
             "sample_url":format!("{base}/sample.jpg")},
            {"id":902,"tags":"lake","file_url":format!("{base}/full.png"),
             "preview_url":format!("{base}/preview.jpg")}
        ]);
        let (_, first) = once(root, &listener, &["1"], &body.to_string());
        assert_eq!(first["tasks"][0]["last"]["count"], 2, "EA-208");
        let (_, end) = once(root, &listener, &["1"], "[]");
        assert_eq!(end["tasks"][0]["status"], "done", "EA-208");
        no_download(root, "EA-208");
    });
    assert!(!images.iter().any(|url| url.starts_with("/full.")), "EA-208 {images:?}");
}

#[test]
fn empty_rescan_is_not_a_deletion_certificate() {
    let dir = local_image::originals();
    let root = dir.path();
    let path = root.join("originals/studio/saved.png");
    image::RgbImage::new(37,29).save(&path).unwrap();
    let original = fs::read(&path).unwrap();
    inject(root, "INSERT INTO artist_fetch_scope(artist_id) VALUES(1);
        INSERT INTO account(id,artist_id,platform,account_uid,first_full_done)
        VALUES(1,1,'Y','picked',1);");
    let (_, done) = once(root, &loopback::listen().unwrap(), &["1"], "[]");
    assert_eq!(done["tasks"][0]["status"], "done", "EA-607");
    let frame = gui(root, &["next","label=只看新站","open","visible=Y 1",
        "label=Y 1","url=https://yande.re/post/show/1"]);
    assert!(frame.contains("original=true pixels=37x29"), "EA-607 {frame}");
    assert!(frame.contains("detail=1 "), "EA-608 {frame}");
    assert_eq!(fs::read(path).unwrap(), original, "EA-608");
}
