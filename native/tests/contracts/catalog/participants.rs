use super::super::transport;
use super::*;
use serde_json::json;
use std::collections::BTreeSet;

fn account(id: &str) -> (i64, &'static str, &'static str) {
    match id {
        "1" => (1, "Y", "tags=picked"),
        "2" => (2, "Y", "tags=second"),
        "3" => (2, "D", "tags=third"),
        "5" => (1, "P", "/ajax/user/77/profile/all"),
        "6" => (1, "D", "tags=dan"),
        "7" => (2, "P", "/ajax/user/78/profile/all"),
        "8" => (2, "G", "tags=guest"),
        _ => unreachable!(),
    }
}

fn matches_account(target: &str, id: &str) -> bool {
    let (_, site, expected) = account(id);
    if site == "P" {
        return target == expected;
    }
    let url = url::Url::parse(&format!("http://127.0.0.1{target}")).unwrap();
    let path = match site {
        "Y" => "/post.json",
        "D" => "/posts.json",
        "G" => "/index.php",
        _ => unreachable!(),
    };
    let mut tags = url.query_pairs().filter(|(key, _)| key == "tags");
    url.path() == path
        && tags.next().is_some_and(|(_, uid)| uid == expected.strip_prefix("tags=").unwrap())
        && tags.next().is_none()
}

fn verify(ea: &str, ids: &[&str], first: &str, view: &str) {
    let dir = library();
    let root = dir.path();
    inject(
        root,
        "INSERT INTO account(id,artist_id,platform,account_uid) VALUES
        (6,1,'D','dan'),(7,2,'P','78'),(8,2,'G','guest');",
    );
    let calls = transport::observe(
        |_, path| {
            let body = if path.contains("/profile/all") {
                r#"{"error":false,"body":{"illusts":[],"manga":[]}}"#
            } else {
                "[]"
            };
            (200, body.as_bytes().to_vec())
        },
        |port| {
            let route = format!("local:{port}");
            let scan = |budget| {
                let mut args = vec!["crawl", "rescan", "history", &route, budget];
                args.extend_from_slice(ids);
                args.push(ids[0]);
                json(root, &args)
            };
            let start = scan("1");
            assert_eq!(start["batch"], "native/history", "{ea}");
            assert_eq!(start["tasks"].as_array().unwrap().len(), ids.len(), "{ea}");
            for (i, id) in ids.iter().enumerate() {
                let row = &start["tasks"][i];
                let (artist, site, _) = account(id);
                assert_eq!(row["artist"], artist, "{ea} {id}");
                assert_eq!(row["site"], site, "{ea} {id}");
                assert_eq!(row["round"], "running", "{ea}");
                if *id == first {
                    assert_eq!(row["requests"], 1, "{ea}");
                    assert_eq!(row["status"], "done", "{ea}");
                    assert_eq!(row["last"]["count"], 0, "{ea}");
                } else {
                    assert_eq!(row["requests"], 0, "{ea}");
                    assert_eq!(row["status"], "queued", "{ea}");
                    assert_eq!(row["last"], Value::Null, "{ea}");
                }
            }
            assert_eq!(monitor(root), start, "{ea}");
            let done = scan("10");
            let rows = done["tasks"].as_array().unwrap();
            assert_eq!(rows.len(), ids.len(), "{ea}");
            let mut tasks = BTreeSet::new();
            let log = json(root, &["review", "diagnostics"]);
            let requests = log["requests"].as_array().unwrap();
            assert_eq!(requests.len(), ids.len(), "{ea}");
            for (i, row) in rows.iter().enumerate() {
                let (artist, site, _) = account(ids[i]);
                assert_eq!(row["artist"], artist, "{ea}");
                assert_eq!(row["site"], site, "{ea}");
                assert_eq!(row["task"], start["tasks"][i]["task"], "{ea}");
                assert!(tasks.insert(row["task"].as_i64().unwrap()), "{ea}");
                assert_eq!(row["status"], "done", "{ea}");
                assert_eq!(row["round"], "settling", "{ea}");
                assert_eq!(row["requests"], 1, "{ea}");
                assert_eq!(row["last"]["result"], "ok", "{ea}");
                assert_eq!(row["last"]["count"], 0, "{ea}");
                assert_eq!(row["last"]["lane"], format!("{site}/1/api"), "{ea}");
                if ids[i] == first {
                    assert_eq!(row["last"], start["tasks"][i]["last"], "{ea}");
                }
                assert_eq!(
                    requests
                        .iter()
                        .filter(|r| r["taskId"] == row["task"] && r["ts"] == row["updated"])
                        .count(),
                    1,
                    "{ea}"
                );
            }
            let mut actions = vec![
                "next",
                "crawl",
                view,
                "label=抓取任务",
                "visible=目录任务",
                "absent=全局抓取历史",
            ];
            let mut labels = Vec::new();
            for site in ["Y", "P", "D", "G"] {
                let n = ids.iter().filter(|id| account(id).1 == site).count();
                if n != 0 {
                    labels.push(format!("visible={site}   done   {n} 项   失败 0 次"));
                } else {
                    labels.push(format!("absent={site}   done"));
                }
            }
            actions.extend(labels.iter().map(String::as_str));
            actions.extend(["absent=其他来源全部失败", "absent=K   done", "absent=Konachan", "back", "url="]);
            let screen = gui(root, &actions);
            assert!(
                screen.contains("page=2/4 count=40 first=41 "),
                "{ea} {screen}"
            );
            assert_eq!(scan("10"), done, "{ea}");
            let denied = command(
                root,
                &["crawl", "rescan", "outside", &route, "2", first, "4"],
            );
            assert!(!denied.status.success(), "{ea}");
            assert!(
                String::from_utf8_lossy(&denied.stderr).contains("unmanaged artist"),
                "{ea}"
            );
            assert_eq!(
                json(root, &["crawl", "monitor", "outside"])["tasks"],
                json!([]),
                "{ea}"
            );
            assert_eq!(monitor(root), done, "{ea}");
        },
    );
    assert_eq!(calls.len(), ids.len(), "{ea} {calls:?}");
    assert!(matches_account(&calls[0], first), "{ea} {calls:?}");
    for id in ids {
        assert_eq!(
            calls.iter().filter(|p| matches_account(p, id)).count(),
            1,
            "{ea} {calls:?}"
        );
    }
}

macro_rules! cohorts {
    ($($name:ident, $ea:literal, [$($id:literal),+], $first:literal, $size:literal;)+) => {$(
        #[test]
        fn $name() {
            eprintln!("{}", $ea);
            verify($ea, &[$($id),+], $first, $size);
        }
    )+};
}

cohorts! {
    current_batch, "EA-243", ["2","1","3","5"], "1", "viewport=1500x960";
    source_identity, "EA-313-02", ["1","5","6"], "1", "viewport=1200x900";
    distinct_units, "EA-314-03", ["5","6","1"], "5", "viewport=850x900";
    all_sources, "EA-315-03", ["6","1","5"], "6", "viewport=1500x960";
    no_missing_source, "EA-319-02", ["5","2"], "5", "viewport=1200x900";
    no_cross_source_sum, "EA-320-04", ["5","1","6"], "5", "viewport=1200x900";
    legal_extra, "EA-331-01", ["8","1","5","6"], "1", "viewport=1500x960";
    peer_source, "EA-332-01", ["3","8","1"], "1", "viewport=1200x900";
    no_empty_peer, "EA-334-01", ["1","6"], "1", "viewport=850x900";
    other_artist_only, "EA-334-02", ["8","5"], "5", "viewport=1200x900";
    current_owners, "EA-341-01", ["2","3","1"], "1", "viewport=1200x900";
    verified_totals, "EA-341-02", ["7","1","3","6"], "1", "viewport=1500x960";
    artist_first, "EA-342-01", ["3","1","5"], "1", "viewport=850x900";
    grouped_sources, "EA-342-02", ["2","5","7"], "5", "viewport=1500x960";
    summary_members, "EA-343-01", ["6","3","2"], "6", "viewport=1200x900";
    parallel_owners, "EA-344-02", ["1","3","5"], "1", "viewport=1200x900";
    individual_owners, "EA-345-02", ["3","5","1"], "5", "viewport=850x900";
    participant_only, "EA-347-01", ["7","1"], "1", "viewport=1500x960";
    zero_or_absent, "EA-347-02", ["2","6"], "6", "viewport=1200x900";
    included_zero, "EA-347-04", ["3","6"], "6", "viewport=850x900";
    known_site, "EA-362-02", ["8","6","7"], "6", "viewport=1500x960";
    pixiv_participation, "EA-362-03", ["7","6","2"], "6", "viewport=1200x900";
    two_sources, "EA-363-01", ["1","7","3"], "1", "viewport=1200x900";
    shared_artist, "EA-363-02", ["5","2","1"], "5", "viewport=850x900";
    overlap, "EA-364-01", ["2","1","5","7"], "1", "viewport=1500x960";
    d_only_control, "EA-364-02", ["1","3","5"], "1", "viewport=850x900";
    later_participant, "EA-383-01", ["2","5","3"], "5", "viewport=1200x900";
    active_artist, "EA-384-01", ["1","6","3"], "1", "viewport=1500x960";
    stable_receipt, "EA-384-02", ["7","5","6"], "5", "viewport=1200x900";
    new_owner, "EA-385-01", ["3","1"], "1", "viewport=850x900";
    stable_identity, "EA-385-02", ["8","2","5"], "5", "viewport=1500x960";
    batch_not_artist, "EA-435-02", ["6","7","2","1"], "6", "viewport=1200x900";
    no_phantom_pages, "EA-435-03", ["3","1","7","5"], "1", "viewport=1500x960";
    selection_priority, "EA-864", ["2","3","7","1"], "1", "viewport=1200x900";
}

cohorts! {
    real_peer_only, "EA-331-03", ["8","6"], "6", "viewport=850x900";
    keep_registered, "EA-333-01", ["2","8","6","5"], "6", "viewport=1500x960";
    extra_not_primary, "EA-334-03", ["8","2","5","6","1"], "5", "viewport=1500x960";
    no_unregistered, "EA-335-01", ["7","8","1","3"], "1", "viewport=1200x900";
    normal_progress, "EA-335-02", ["6","8","5","1"], "6", "viewport=1200x900";
    separate_peer, "EA-336-02", ["1","8","3","7"], "1", "viewport=850x900";
    actual_records, "EA-337-01", ["8","7","6","3"], "6", "viewport=1200x900";
    distinct_peers, "EA-339-02", ["2","8","1"], "1", "viewport=850x900";
    batch_members, "EA-348-02", ["5","7","8","2"], "5", "viewport=1200x900";
    verified_zero, "EA-356-03", ["2","3","6","5"], "6", "viewport=850x900";
    no_match_is_not_zero, "EA-357-02", ["3","7","5","8"], "5", "viewport=1500x960";
    no_download_total, "EA-358-02", ["6","2","8"], "6", "viewport=850x900";
    stable_participants, "EA-359-03", ["7","6","5","3","2"], "6", "viewport=1200x900";
    distinct_artists, "EA-361-03", ["7","5","2","1"], "5", "viewport=1500x960";
    real_sites_only, "EA-362-01", ["8","5","3","6"], "5", "viewport=850x900";
    zero_eligible, "EA-365-03", ["3","2","5","1","7"], "5", "viewport=1200x900";
    no_omitted_site, "EA-366-01", ["8","7","6","5","3","2","1"], "6", "viewport=1500x960";
    summary_inputs, "EA-383-02", ["6","7","8","2"], "6", "viewport=850x900";
    multiple_valid_sites, "EA-336-01", ["8","5","7","6"], "5", "viewport=1500x960";
    no_invented_site, "EA-340-02", ["3","1","8","5"], "1", "viewport=1200x900";
}

// Inputs for join notices. Replaying the scan and opening the dashboard must
// preserve task and artist identities, including a participant with zero works.
cohorts! {
    two_new_owners, "EA-387-01", ["1","2"], "1", "viewport=1200x900";
    one_owner_three_sites, "EA-387-03", ["1","6","5"], "1", "viewport=1500x960";
    pixiv_only_peer, "EA-392-02", ["1","7"], "1", "viewport=850x900";
    stable_after_poll, "EA-392-04", ["2","1","6"], "1", "viewport=1200x900";
    retained_pixiv, "EA-394-02", ["7","1"], "1", "viewport=1200x900";
    unchanged_membership, "EA-395-04", ["1","3","7"], "1", "viewport=1500x960";
    away_participants, "EA-412-01", ["2","5"], "5", "viewport=850x900";
    away_peer_two_sites, "EA-412-02", ["2","7","1"], "1", "viewport=1500x960";
}

cohorts! {
    picked_before_three_background_sites, "EA-SUP-05", ["3","2","8","5"], "5", "viewport=850x900";
}
