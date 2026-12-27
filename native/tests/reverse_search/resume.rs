//! EA-LAT-ADJ-07/08, LAT-M04-02/03. Observe actual image uploads and moves.
use super::*;

const SITES: [&str; 3] = ["/yande", "/iqdb", "/saucenao"];

// tests/unit/phase4/phase4-misc-search-failure-card.test.mjs
#[test]
fn retry_changes_the_notice_kind_without_losing_or_duplicating_its_target() {
    let (root, input) = sample();
    let dir = root.path();
    let initial = scan(dir, &input);
    let original = fs::read(input.join("a.png")).unwrap();
    let check = |code: &str, status: &str| {
        let feed = run(dir, &["feed"]);
        let cards = feed["cards"].as_array().unwrap();
        assert_eq!(cards.len(), 1, "{feed}");
        assert_eq!(cards[0]["code"], code);
        let rows = cards[0]["items"].as_array().unwrap();
        assert_eq!(rows.len(), 1);
        assert_eq!(rows[0]["id"], initial["items"][0]["id"]);
        assert_eq!(rows[0]["batchId"], initial["id"]);
        assert_eq!(rows[0]["state"], status);
        assert_eq!(run(dir, &["batch","1"])["items"][0]["status"], status);
    };
    let fail = (503, json!({}));
    advance(dir, vec![fail.clone(), empty(), empty()]);
    check("misc_search_source_failed", "failed");
    let (_, retry) = advance(dir, vec![fail]);
    assert_eq!(retry, vec![("/yande".into(), original.clone())]);
    check("misc_search_source_failed", "failed");
    let unverified = candidates(json!([{"kind":"similar","artist":{"name":"guess"}}]));
    let (_, last) = advance(dir, vec![unverified]);
    assert_eq!(last, retry);
    check("misc_search_no_evidence", "no_match");
    assert_eq!(fs::read(input.join("a.png")).unwrap(), original);
}

// tests/integration/misc-search/526-restore-undecided.test.js
// tests/integration/misc-search/526-can-continue-closeout.test.js
#[test]
fn undecided_results_survive_reopen_without_another_upload_until_explicit_resolution() {
    for verdict in ["conflict", "no_match"] {
        let (root, input) = sample();
        let dir = root.path();
        let file = input.join("a.png");
        let bytes = fs::read(&file).unwrap();
        scan(dir, &input);
        let replies = if verdict == "conflict" {
            vec![
                candidates(json!([candidate(22,1),candidate(33,2)])),
                proof(22,1), proof(33,2), empty(), empty(),
            ]
        } else {
            let similar = json!({"kind":"similar","artist":{"name":"guess"}});
            vec![candidates(json!([similar])), empty(), empty()]
        };
        let (batch, log) = advance(dir, replies);
        assert_eq!(log.len(), if verdict == "conflict" { 5 } else { 3 });
        assert_eq!(batch["items"][0]["status"], verdict);
        assert_eq!(batch["groups"], json!([]));
        assert_eq!(run(dir, &["close","1"])["remaining"], 1);
        assert_eq!(run(dir, &["batch","1"]), batch);
        assert_eq!(scan(dir, &input), batch);
        let (reopened, requests) = advance(dir, vec![]);
        assert!(requests.is_empty());
        assert_eq!(reopened, batch);
        assert!(!cli(dir, &["artist","1","1"]).status.success());
        assert_eq!(run(dir, &["resolve","1","1"])["resolved"], true);
        assert!(!cli(dir, &["resolve","1","1"]).status.success());
        assert_eq!(fs::read(&file).unwrap(), bytes);
        assert!(!input.join("not found/a.png").exists());
    }
}

#[test]
fn every_nonempty_failure_subset_retries_only_missing_evidence_before_moving() {
    for mask in 1..8 {
        let (root, input) = sample();
        let dir = root.path();
        let file = input.join("a.png");
        let data = fs::read(&file).unwrap();
        scan(dir, &input);
        let mut missing = vec![];
        let mut replies = vec![];
        for (i, site) in SITES.iter().enumerate() {
            if mask & (1 << i) == 0 {
                replies.push(empty());
            } else {
                missing.push((site.to_string(), data.clone()));
                replies.push((503, json!({})));
            }
        }
        let (first, requests) = advance(dir, replies);
        assert_eq!(
            requests.iter().map(|r| r.0.as_str()).collect::<Vec<_>>(),
            SITES
        );
        assert_eq!(first["items"][0]["status"], "failed", "{mask}");
        assert_eq!(fs::read(&file).unwrap(), data);
        let (finished, retries) = advance(dir, vec![empty(); missing.len()]);
        assert_eq!(retries, missing, "mask {mask}");
        assert_eq!(finished["items"][0]["reason"], "empty");
        assert!(!file.exists());
        assert_eq!(fs::read(input.join("not found/a.png")).unwrap(), data);
        assert!(advance(dir, vec![]).1.is_empty());
    }
}

#[test]
fn verification_on_any_source_stops_before_the_next_upload() {
    for index in 0..3 {
        let (root, input) = sample();
        let dir = root.path();
        let data = fs::read(input.join("a.png")).unwrap();
        scan(dir, &input);
        let mut replies = vec![empty(); index];
        replies.push(candidates(json!([candidate(321, 12)])));
        replies.push(proof(321, 12));
        let (batch, requests) = advance(dir, replies);
        let mut expected: Requests = SITES[..=index]
            .iter()
            .map(|site| (site.to_string(), data.clone()))
            .collect();
        expected.push(("/ajax/illust/321".into(), vec![]));
        assert_eq!(requests, expected);
        let item = &batch["items"][0];
        assert_eq!(item["status"], "verified");
        assert_eq!(item["artistId"], "P:12");
        assert_eq!(
            item["evidence"]["notQueried"].as_array().unwrap().len(),
            2 - index
        );
        assert_eq!(run(dir, &["batch", "1"]), batch);
        assert_eq!(fs::read(input.join("a.png")).unwrap(), data);
    }
}

#[test]
fn equal_pixel_ties_ignore_creation_order_and_only_exact_copies_move() {
    for names in [["b.png", "c.png"], ["c.png", "b.png"]] {
        let (root, input) = sample();
        let dir = root.path();
        for name in names {
            picture(&input.join(name), 128);
        }
        let small = fs::read(input.join("a.png")).unwrap();
        let large = fs::read(input.join("b.png")).unwrap();
        let batch = scan(dir, &input);
        let rows = batch["items"].as_array().unwrap();
        assert_eq!(rows.len(), 3);
        for row in rows {
            assert_eq!(row["evidence"]["representative"], "b.png");
        }
        let (_, requests) = advance(dir, vec![empty(); 3]);
        assert_eq!(requests.len(), 3);
        for (request, site) in requests.iter().zip(SITES) {
            assert_eq!(request.0, site);
            assert_eq!(request.1, large);
        }
        for name in names {
            assert!(!input.join(name).exists());
            assert_eq!(fs::read(input.join("not found").join(name)).unwrap(), large);
        }
        assert_eq!(fs::read(input.join("a.png")).unwrap(), small);
    }
}
