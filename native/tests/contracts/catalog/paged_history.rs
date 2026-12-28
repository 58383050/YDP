use super::super::transport;
use super::admissions::records;
use super::*;
use serde_json::json;
use std::collections::BTreeSet;

// A new process consumes each page. The last page is short but nonempty.
// A bad second page must not publish its good prefix or advance the cursor.
fn scan(ea: &str, id: &str, site: &str, tag: &str, artist: i64, invalid: bool) {
    let d = library();
    let root = d.path();
    let dan = site == "D";
    let paths = transport::observe(
        move |i, _| {
            let post = |pid: i64| {
                if dan {
                    json!({"id":pid, "tag_string":"third", "image_width":20, "image_height":10})
                } else {
                    json!({"id":pid, "tags":"picked"})
                }
            };
            let page = match i {
                0 => (9122..=9141).rev().map(post).collect(),
                1 if invalid => vec![post(9121), post(0)],
                n if n == 1 + usize::from(invalid) => vec![post(9121)],
                _ => vec![],
            };
            (200, serde_json::to_vec(&page).unwrap())
        },
        |port| {
            let route = format!("local:{port}");
            let step = || {
                let batch = json(root, &["crawl", "rescan", "history", &route, "1", id, id]);
                assert_eq!(batch, monitor(root), "{ea}");
                assert_eq!(batch["tasks"].as_array().unwrap().len(), 1, "{ea}");
                let task = &batch["tasks"][0];
                assert_eq!(task["artist"], artist, "{ea}");
                assert_eq!(task["site"], site, "{ea}");
                task.clone()
            };
            let first = step();
            assert_eq!(first["last"]["count"], 20, "{ea}");
            assert_eq!(first["status"], "queued", "{ea}");
            let before = records(root, "history");
            assert_eq!(before.len(), 20, "{ea}");
            if invalid {
                let failed = step();
                assert_eq!(failed["task"], first["task"], "{ea}");
                assert_eq!(failed["status"], "failed_retryable", "{ea}");
                assert_eq!(failed["last"]["result"], "invalid_catalog", "{ea}");
                assert_eq!(records(root, "history"), before, "{ea}");
            }
            let second = step();
            assert_eq!(second["task"], first["task"], "{ea}");
            assert_eq!(second["last"]["count"], 1, "{ea}");
            assert_eq!(second["status"], "queued", "{ea}");
            let done = step();
            assert_eq!(done["task"], first["task"], "{ea}");
            assert_eq!(done["status"], "done", "{ea}");
            assert_eq!(done["requests"], 3 + usize::from(invalid), "{ea}");
            assert_eq!(done["last"]["count"], 0, "{ea}");
            assert_eq!(step(), done, "{ea}");
            let rows = records(root, "history");
            assert_eq!(rows.len(), 21, "{ea}");
            assert_eq!(rows.iter().map(|r| r.2).collect::<BTreeSet<_>>().len(), 21, "{ea}");
            assert!(rows.iter().all(|r| r.0 == site && r.1 == artist), "{ea}");
            assert!(before.iter().all(|r| rows.iter().any(|s| r.2 == s.2)), "{ea}");
            let screen = gui(root, &["next", "crawl", "label=抓取任务", "visible=目录任务", "back",
                "click=110,155", "visible=Y 41"]);
            assert!(screen.contains("detail=41 "), "{ea} {screen}");
            assert_eq!(monitor(root)["tasks"][0], done, "{ea}");
        },
    );
    let endpoint = if dan { "posts" } else { "post" };
    let pages = if invalid { vec![1, 2, 2, 3] } else { vec![1, 2, 3] };
    let expected: Vec<_> = pages.iter().map(|page|
        format!("/{endpoint}.json?page={page}&limit=100&tags={tag}")).collect();
    assert_eq!(paths, expected, "{ea}");
}

#[test]
fn danbooru_short_tail_survives_restart() {
    scan("1098-catalog-start", "3", "D", "third", 2, false);
}

#[test]
fn danbooru_rejects_partial_second_page() {
    scan("1098-catalog-start", "3", "D", "third", 2, true);
}

#[test]
fn yande_keeps_one_record_per_work_across_retry() {
    scan("EA-1033", "1", "Y", "picked", 1, true);
}
