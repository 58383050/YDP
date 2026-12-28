//! EA-LAT-ADJ-07/08, LAT-M04-02/03. Observe actual image uploads and moves.
use super::*;

const SITES: [&str; 3] = ["/yande", "/iqdb", "/saucenao"];

// tests/unit/phase4/phase4-misc-search-failure-card.test.mjs
#[test]
fn retry_changes_the_notice_kind_without_losing_or_duplicating_its_target() {
    let (root, input) = sample();
    let dir = root.path();
    let initial = scan(dir, &input);
    let other = dir.join("other");
    fs::create_dir(&other).unwrap();
    picture(&other.join("b.png"), 48);
    let control = scan(dir, &other);
    let target = |batch: &Value, file: &str| {
        let id = batch["id"].as_i64().unwrap();
        let items = batch["items"].as_array().unwrap();
        assert_eq!(items.len(), 1);
        assert_eq!(items[0]["rel"], file);
        let image = items[0]["id"].as_i64().unwrap();
        assert!(id > 0 && image > 0);
        (id, image)
    };
    let (batch, image) = target(&initial, "a.png");
    let (other_batch, other_image) = target(&control, "b.png");
    assert_ne!(batch, other_batch);
    assert_ne!(image, other_image);
    let original = fs::read(input.join("a.png")).unwrap();
    let check = |code: &str, status: &str| {
        let feed = run(dir, &["feed"]);
        let cards = feed["cards"].as_array().unwrap();
        assert_eq!(cards.len(), 1, "{feed}");
        assert_eq!(cards[0]["code"], code);
        let rows = cards[0]["items"].as_array().unwrap();
        assert_eq!(rows.len(), 1);
        assert_eq!(rows[0]["id"], image);
        assert_eq!(rows[0]["batchId"], batch);
        assert_eq!(rows[0]["state"], status);
        let current = run(dir, &["batch", &batch.to_string()]);
        assert_eq!(target(&current, "a.png"), (batch, image));
        assert_eq!(current["items"][0]["status"], status);
        assert_eq!(run(dir, &["batch", &other_batch.to_string()]), control);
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
        let mut expected = vec![("/yande".to_owned(), bytes.clone())];
        if verdict == "conflict" {
            let attempt = &batch["items"][0]["evidence"]["attempts"][0];
            assert_eq!(attempt["verdict"], "conflict");
            assert_eq!(attempt["candidates"].as_array().unwrap().len(), 2);
            for (i, pid) in [22, 33].into_iter().enumerate() {
                let hit = &attempt["candidates"][i];
                assert_eq!(hit["artist"]["id"], (i + 1).to_string());
                assert_eq!(hit["originalUrl"], format!("https://www.pixiv.net/artworks/{pid}"));
                assert_eq!(hit["authorChecked"], true);
                expected.push((format!("/ajax/illust/{pid}"), vec![]));
            }
        }
        expected.extend(SITES[1..].iter().map(|s| (s.to_string(), bytes.clone())));
        assert_eq!(log, expected);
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
        assert!(!cli(dir, &["batch","1"]).status.success());
        assert_eq!(run(dir, &["batches"])["items"], json!([]));
        assert_eq!(run(dir, &["feed"])["cards"], json!([]));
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
        assert!(requests.iter().all(|(_, body)| body == &data));
        let dest = input.join("not found");
        assert!(!dest.exists() || fs::read_dir(dest).unwrap().next().is_none());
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
            item["evidence"]["notQueried"],
            json!(["yande", "iqdb", "saucenao"][index + 1..].iter()
                .map(|site| json!({"sourceId":site,"reason":"stopped_after_verified"}))
                .collect::<Vec<_>>())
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
        let other = input.join("c.png");
        let rgba = image::open(&other).unwrap().into_rgba8();
        rgba.save(&other).unwrap();
        let encoded = fs::read(&other).unwrap();
        let small = fs::read(input.join("a.png")).unwrap();
        let large = fs::read(input.join("b.png")).unwrap();
        assert_ne!(large, encoded);
        assert_eq!(image::load_from_memory(&large).unwrap().into_rgba8(), rgba);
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
            let expected = if name == "b.png" { &large } else { &encoded };
            assert_eq!(&fs::read(input.join("not found").join(name)).unwrap(), expected);
        }
        assert_eq!(fs::read(input.join("a.png")).unwrap(), small);
    }
}
