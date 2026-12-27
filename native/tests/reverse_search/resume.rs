//! EA-LAT-ADJ-07/08, LAT-M04-02/03. Observe actual image uploads and moves.
use super::*;

const SITES: [&str; 3] = ["/yande", "/iqdb", "/saucenao"];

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
