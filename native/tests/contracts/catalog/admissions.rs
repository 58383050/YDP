use super::super::transport;
use super::*;
use serde_json::json;
use std::collections::BTreeSet;

type Admission = (String, i64, i64, Option<i64>, String);

pub(super) fn records(root: &Path, batch: &str) -> Vec<Admission> {
    let db = Connection::open(root.join("sample.db")).unwrap();
    let batch_id = format!("native/{batch}");
    let (total, invalid): (i64, i64) = db.query_row(
        "SELECT count(*), count(*) FILTER (WHERE
            (SELECT count(*) FROM work_source s
             WHERE s.work_id=w.work_id AND s.source=w.source) <> 1)
         FROM crawl_work w JOIN crawl_round r ON r.id=w.round_id WHERE r.batch_id=?",
        [&batch_id], |r| Ok((r.get(0)?, r.get(1)?))
    ).unwrap();
    assert_eq!(invalid, 0, "{batch}: missing or ambiguous source");
    let mut q = db
        .prepare(
            "SELECT w.source,w.artist_id,w.work_id,s.image_count,w.release_state
         FROM crawl_work w JOIN crawl_round r ON r.id=w.round_id
         JOIN work_source s ON s.work_id=w.work_id AND s.source=w.source
         WHERE r.batch_id=? ORDER BY w.source,s.source_pid",
        )
        .unwrap();
    let rows: Vec<Admission> = q.query_map([batch_id], |r| {
        Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?, r.get(4)?))
    })
    .unwrap()
    .collect::<rusqlite::Result<_>>()
    .unwrap();
    assert_eq!(i64::try_from(rows.len()).unwrap(), total, "{batch}");
    rows
}

fn check(ea: &str, pages: Option<i64>, extra: bool, same: bool, width: &str) {
    let d = library();
    let root = d.path();
    inject(
        root,
        &format!(
            "INSERT INTO account(id,artist_id,platform,account_uid) VALUES
        (6,{},'D','ink'),(8,2,'G','guest');
        UPDATE account SET first_full_done=0 WHERE id=5;",
            if same { 1 } else { 2 }
        ),
    );
    let mut detail = json!({"error":false,"body":{"works":{
        "8101":{"id":"8101","userId":"77","tags":["one"]},
        "8102":{"id":"8102","userId":"77","tags":["two"],"pageCount":1}
    }}});
    if let Some(n) = pages {
        detail["body"]["works"]["8101"]["pageCount"] = json!(n);
    }
    let calls = transport::observe(
        move |i, url| {
            let body = if url.contains("/profile/all") {
                json!({"error":false,"body":{"illusts":{"8101":{},"8102":{}},"manga":{"8101":{}}}})
            } else if url.contains("/profile/illusts") {
                let mut data = detail.clone();
                if i == 1 {
                    data["body"]["works"]["8101"]["userId"] = json!("78");
                }
                data
            } else if url.contains("page=2&") || url.contains("pid=1&") {
                json!([])
            } else {
                json!([{"id":8101,"tags":"ink","tag_string":"ink"}])
            };
            (200, body.to_string().into_bytes())
        },
        |port| {
            let route = format!("local:{port}");
            let scan = |batch, budget| {
                let mut args = vec!["crawl", "rescan", batch, &route, budget, "5", "5"];
                if batch == "history" {
                    args.extend(["1", "6"]);
                    if extra {
                        args.push("8");
                    }
                }
                json(root, &args)
            };
            // Isolate a failed P detail response before the multi-site round.
            let list = scan("probe", "1");
            assert_eq!(list["tasks"][0]["last"]["count"], 0, "{ea}");
            assert_eq!(list["tasks"][0]["status"], "queued", "{ea}");
            let failure = scan("probe", "1");
            let p = &failure["tasks"][0];
            assert_eq!(p["status"], "failed_retryable", "{ea}");
            assert_eq!(p["last"]["result"], "invalid_catalog", "{ea}");
            assert!(p["last"].get("count").is_none(), "{ea}");
            assert!(records(root, "probe").is_empty(), "{ea}");
            let screen = gui(
                root,
                &[
                    "next",
                    "crawl",
                    "visible=P   failed_retryable   1 项   失败 1 次",
                    "absent=完整收录作品 0",
                    "absent=新收录图片页 0",
                    "back",
                ],
            );
            assert!(
                screen.contains("page=2/4 count=40 first=41 "),
                "{ea} {screen}"
            );
            let current = scan("history", "12");
            let tasks = current["tasks"].as_array().unwrap();
            assert_eq!(tasks.len(), if extra { 4 } else { 3 }, "{ea}");
            let sites = if extra {
                &["P", "Y", "D", "G"][..]
            } else {
                &["P", "Y", "D"][..]
            };
            for (task, site) in tasks.iter().zip(sites) {
                assert_eq!(task["site"], *site, "{ea}");
                let owner = match *site {
                    "G" => 2,
                    "D" if !same => 2,
                    _ => 1,
                };
                assert_eq!(task["artist"], owner, "{ea}");
                assert_eq!(task["round"], "settling", "{ea}");
                assert_eq!(task["status"], "done", "{ea}");
                assert_eq!(task["requests"], 2, "{ea}");
                assert_eq!(
                    task["last"]["count"],
                    if *site == "P" { 2 } else { 0 },
                    "{ea}"
                );
            }
            let rows = records(root, "history");
            assert_eq!(rows.len(), sites.len() + 1, "{ea} {rows:?}");
            let unique: BTreeSet<_> = rows.iter().map(|r| r.2).collect();
            assert_eq!(unique.len(), rows.len(), "{ea}");
            for (site, artist, _, _, state) in &rows {
                let expected = if site == "G" || (site == "D" && !same) {
                    2
                } else {
                    1
                };
                assert_eq!(*artist, expected, "{ea}");
                assert_eq!(state, "candidate", "{ea}");
            }
            let pixiv: Vec<_> = rows.iter().filter(|r| r.0 == "P").map(|r| r.3).collect();
            assert_eq!(pixiv, [pages, Some(1)], "{ea}");
            for site in sites.iter().skip(1) {
                assert_eq!(rows.iter().filter(|r| r.0 == *site).count(), 1, "{ea}");
            }
            assert_eq!(monitor(root), current, "{ea}");
            let screen = gui(
                root,
                &[
                    width,
                    "crawl",
                    "visible=P   done   1 项   失败 0 次",
                    "visible=Y   done   1 项   失败 0 次",
                    "visible=D   done   1 项   失败 0 次",
                    if extra {
                        "visible=G   done   1 项   失败 0 次"
                    } else {
                        "absent=G   done   1 项   失败 0 次"
                    },
                    "back",
                ],
            );
            assert!(screen.contains("panel=None"), "{ea} {screen}");
            assert_eq!(scan("history", "12"), current, "{ea}");
            let prior = scan("probe", "1");
            assert_eq!(prior["tasks"][0]["task"], p["task"], "{ea}");
            assert_eq!(prior["tasks"][0]["status"], "done", "{ea}");
            assert_eq!(prior["tasks"][0]["requests"], 3, "{ea}");
            let diagnostics = json(root, &["review", "diagnostics"]);
            let events: Vec<_> = diagnostics["requests"]
                .as_array()
                .unwrap()
                .iter()
                .filter(|r| r["taskId"] == p["task"])
                .map(|r| &r["ts"])
                .collect();
            assert_eq!(
                events,
                [
                    &prior["tasks"][0]["updated"],
                    &p["updated"],
                    &list["tasks"][0]["updated"]
                ],
                "{ea}"
            );
            let checked = records(root, "probe");
            assert_eq!(checked.len(), 2, "{ea}");
            for (old, new) in checked.iter().zip(rows.iter().filter(|r| r.0 == "P")) {
                assert_eq!(old.2, new.2, "{ea}");
                assert_eq!(old.4, "checked", "{ea}");
            }
            assert_eq!(records(root, "history"), rows, "{ea}");
            assert_eq!(monitor(root), current, "{ea}");
            assert_eq!(
                json(root, &["download", "history"])["history"],
                json!([]),
                "{ea}"
            );
        },
    );
    assert_eq!(calls.len(), if extra { 11 } else { 9 }, "{ea} {calls:?}");
    assert_eq!(calls[1], calls.last().unwrap().as_str(), "{ea}");
    for url in calls.iter().filter(|s| s.contains("/profile/illusts")) {
        assert_eq!(url.matches("8101").count(), 1, "{ea}");
        assert_eq!(url.matches("8102").count(), 1, "{ea}");
    }
}

macro_rules! admissions {
    ($($name:ident, $ea:literal, $pages:expr, $extra:literal, $same:literal, $view:literal;)+) => {$(
        #[test]
        fn $name() {
            eprintln!("{}", $ea);
            check($ea,$pages,$extra,$same,$view);
        }
    )+};
}

admissions! {
    source_keys, "EA-313-01", Some(2), false, true, "viewport=1200x900";
    pid_and_pages, "EA-313-03", Some(7), false, true, "viewport=1200x900";
    three_sources, "EA-314-01", Some(3), false, true, "viewport=850x900";
    key_numbers, "EA-315-01", Some(6), false, true, "viewport=1500x960";
    detail_retained, "EA-315-02", Some(5), false, true, "viewport=1200x900";
    status_by_source, "EA-316-04", None, false, true, "viewport=1200x900";
    independent_units, "EA-319-04", Some(8), false, true, "viewport=850x900";
    no_combined_total, "EA-320-02", Some(4), false, true, "viewport=1200x900";
    measured_round, "EA-321-02", Some(41), false, true, "viewport=1200x900";
    no_identity_join, "EA-321-04", Some(10), false, true, "viewport=1500x960";
    unknown_component, "EA-322-02", None, false, true, "viewport=1500x960";
    distinct_ids, "EA-322-04", Some(9), false, true, "viewport=1200x900";
    unknown_not_zero, "EA-323-02", None, false, true, "viewport=850x900";
    details_by_site, "EA-325-04", Some(11), false, true, "viewport=850x900";
    actual_history, "EA-330-04", Some(3), true, false, "viewport=1200x900";
    registered_sites, "EA-331-02", Some(4), true, false, "viewport=1200x900";
    extra_progress, "EA-332-02", Some(5), true, true, "viewport=1500x960";
    actual_extra, "EA-332-03", Some(6), true, false, "viewport=850x900";
    historical_subset, "EA-332-04", Some(7), true, true, "viewport=1200x900";
    no_empty_guest, "EA-334-05", Some(8), false, false, "viewport=1200x900";
    round_candidates, "EA-623", Some(203), true, true, "viewport=850x900";
    scoped_batch, "EA-341-03", Some(10), true, false, "viewport=1200x900";
    distinct_count, "EA-360-04", Some(11), true, false, "viewport=1500x960";
    batch_evidence, "EA-431-02", Some(12), true, true, "viewport=1200x900";
    per_artist_evidence, "EA-432-02", Some(13), false, true, "viewport=1500x960";
    summary_and_detail, "EA-433-03", Some(14), false, true, "viewport=850x900";
    batch_units, "EA-435-01", Some(15), true, false, "viewport=1500x960";
    reliable_zero, "EA-436-04", None, true, false, "viewport=850x900";
    missing_pages, "EA-439-02", None, true, false, "viewport=1200x900";
    updates_isolated, "EA-441-03", Some(16), true, false, "viewport=1200x900";
    incomplete_evidence, "EA-443-03", None, true, true, "viewport=1500x960";
    task_identity, "EA-1016", Some(17), true, true, "viewport=850x900";
    failure_recovery, "EA-1017", Some(18), false, false, "viewport=1200x900";
    current_participation, "EA-SUP-04", Some(19), true, false, "viewport=850x900";
    preserved_history, "EA-SUP-14", Some(20), true, true, "viewport=1200x900";
    independent_pid_totals, "EA-317-03", Some(7), true, true, "viewport=1500x960";
}

// B41-13 / F099:148. Saturate both sites, then release only D.
#[test]
fn reselected_d_owner_finishes_while_all_y_slots_are_still_busy() {
    let (d, _) = forty_artists();
    let root = d.path();
    inject(root, "INSERT INTO account(id,artist_id,platform,account_uid)
        SELECT 200+id,id,'D','dan'||id FROM artist WHERE id BETWEEN 5 AND 10");
    let listener = loopback::listen().unwrap();
    let endpoint = route(&listener);
    let args = ["crawl","rescan","history",&endpoint,"9","1","2","103","104","105",
        "205","206","207","208","209","210"];
    let batch = thread::scope(|s| {
        let task = s.spawn(|| json(root, &args));
        let mut y = Vec::new();
        let mut dan = Vec::new();
        let mut waiting = std::collections::BTreeSet::from([
            "picked","second","guest3","guest4","dan5","dan6","dan7","dan8"
        ]);
        for _ in 0..8 {
            let (line, socket) = accept(&listener);
            let tag = line.split_once("tags=").unwrap().1.split_whitespace().next().unwrap();
            assert!(waiting.remove(tag), "{line}");
            assert_eq!(line.contains("/posts.json?"), tag.starts_with("dan"));
            if line.contains("/posts.json?") {
                assert!(!line.contains("tags=dan10 "), "{line}");
                dan.push(socket);
            } else {
                assert!(line.contains("/post.json?"), "{line}");
                y.push(socket);
            }
        }
        assert_eq!((y.len(),dan.len()), (4,4));
        let live = monitor(root);
        let active = live["tasks"].as_array().unwrap().iter()
            .filter(|t| t["status"] == "running").collect::<Vec<_>>();
        assert_eq!(active.len(), 8);
        for id in 1..=8 {
            let site = if id <= 4 { "Y" } else { "D" };
            assert!(active.iter().any(|t| t["site"]==site && t["artist"]==id));
        }
        inject(root, "UPDATE artist_selection SET artist_id=10 WHERE artist_id=1");
        reply(dan.pop().unwrap(), "200 OK", "[]");
        let (line, chosen) = accept(&listener);
        assert!(line.contains("/posts.json?") && line.contains("tags=dan10 "), "{line}");
        reply(chosen, "200 OK", "[]");
        let deadline = Instant::now() + Duration::from_secs(5);
        loop {
            let state = monitor(root);
            let rows = state["tasks"].as_array().unwrap();
            if rows.iter().any(|t| t["artist"] == 10 && t["status"] == "done") {
                assert_eq!(rows.iter().filter(|t| t["site"] == "Y" && t["status"] == "running").count(),4);
                break;
            }
            assert!(Instant::now() < deadline, "{state}");
            thread::sleep(Duration::from_millis(20));
        }
        for socket in y.into_iter().chain(dan) {
            reply(socket, "200 OK", "[]");
        }
        task.join().unwrap()
    });
    let rows = batch["tasks"].as_array().unwrap();
    assert_eq!(rows.len(),11);
    assert_eq!(rows.iter().filter(|t| t["status"] == "done").count(),9);
    assert!(rows.iter().all(|t| t["requests"] == u8::from(t["status"] == "done")));
    for (site, ids) in [("Y", 1..=5), ("D", 5..=10)] {
        for id in ids {
            let row = rows.iter().find(|r| r["artist"]==id && r["site"]==site).unwrap();
            let pending = (site,id)==("Y",5) || (site,id)==("D",9);
            assert_eq!(row["status"], if pending { "queued" } else { "done" });
        }
    }
}

#[test]
fn resumed_selection_finishes_each_artist_once() {
    let d = library();
    let root = d.path();
    let listener = loopback::listen().unwrap();
    let (first, started) = once(root, &listener, &["2","1","1"], "[]");
    let (second, finished) = once(root, &listener, &["1","2"], "[]");
    assert!(first.contains("tags=picked") && second.contains("tags=second"));
    for batch in [&started, &finished] {
        let tasks = batch["tasks"].as_array().unwrap();
        assert_eq!(tasks.len(), 2);
        assert_eq!((tasks[0]["artist"].as_i64(), tasks[1]["artist"].as_i64()), (Some(2), Some(1)));
    }
    assert_ne!(started["tasks"][0]["task"], started["tasks"][1]["task"]);
    for (i, task) in finished["tasks"].as_array().unwrap().iter().enumerate() {
        assert_eq!(task["task"].as_i64().unwrap(), started["tasks"][i]["task"].as_i64().unwrap());
        assert_eq!(task["requests"], 1);
        assert_eq!(task["round"], "settling");
        assert_eq!(task["status"], "done");
    }
}

#[test]
fn rescan_with_old_and_new_posts_leaves_no_download_history() {
    let d = library();
    let root = d.path();
    let listener = loopback::listen().unwrap();
    let (first, _) = once(root, &listener, &["1"], r#"[{"id":1,"tags":"old"},{"id":202,"tags":"new"}]"#);
    let (second, done) = once(root, &listener, &["1"], "[]");
    assert!(first.contains("page=1&") && second.contains("page=2&"));
    assert_eq!(done["tasks"][0]["status"], "done");
    assert_eq!(json(root, &["download","panel"])["running"], json!([]));
    assert_eq!(json(root, &["download","history"])["history"], json!([]));
}
