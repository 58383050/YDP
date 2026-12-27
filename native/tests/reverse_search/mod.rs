use super::*;
mod handoff;
mod resume;

fn candidates(rows: Value) -> (u16, Value) {
    (200, json!({"status":"ok","candidates":rows}))
}

#[test]
fn first_verified_source_stops_queries_and_preserves_two_unqueried_sites() {
    let (root, input) = sample();
    let dir = root.path();
    let data = fs::read(input.join("a.png")).unwrap();
    scan(dir, &input);
    let (batch, requests) = advance(
        dir,
        vec![candidates(json!([candidate(900, 31)])), proof(900, 31)],
    );
    assert_eq!(
        requests,
        vec![
            ("/yande".to_string(), data.clone()),
            ("/ajax/illust/900".to_string(), vec![])
        ]
    );
    let item = &batch["items"][0];
    assert_eq!(item["source"], "yande");
    assert_eq!(item["artistId"], "P:31");
    assert_eq!(item["artistName"], "核实作者");
    assert_eq!(
        item["evidence"]["notQueried"],
        json!([
            {"sourceId":"iqdb","reason":"stopped_after_verified"},
            {"sourceId":"saucenao","reason":"stopped_after_verified"}
        ])
    );
    assert_eq!(run(dir, &["batch", "1"]), batch);
    assert_eq!(run(dir, &["artist", "1", "1"])["action"], "verify");
    assert_eq!(fs::read(input.join("a.png")).unwrap(), data);
}

#[test]
fn authority_mismatch_is_not_a_hit_and_later_verified_source_wins() {
    let (root, input) = sample();
    let dir = root.path();
    scan(dir, &input);
    let (batch, requests) = advance(
        dir,
        vec![
            candidates(json!([candidate(900, 31)])),
            proof(900, 32),
            candidates(json!([{"kind":"similar","artist":{"name":"guess"}}])),
            candidates(json!([candidate(901, 33)])),
            proof(901, 33),
        ],
    );
    assert_eq!(
        requests.iter().map(|x| x.0.as_str()).collect::<Vec<_>>(),
        [
            "/yande",
            "/ajax/illust/900",
            "/iqdb",
            "/saucenao",
            "/ajax/illust/901"
        ]
    );
    let row = &batch["items"][0];
    assert_eq!(row["evidence"]["attempts"][0]["reason"], "author_mismatch");
    assert_eq!(row["source"], "saucenao");
    assert_eq!(row["originalUrl"], "https://www.pixiv.net/artworks/901");
    assert_eq!(batch["groups"].as_array().unwrap().len(), 1);
    assert_eq!(batch["groups"][0]["artistId"], "P:33");
    assert!(input.join("a.png").exists());
}

#[test]
fn untrusted_link_is_never_followed_and_does_not_count_as_an_empty_search() {
    let (root, input) = sample();
    let dir = root.path();
    scan(dir, &input);
    let mut row = candidate(91, 18);
    row["originalUrl"] = json!("https://www.pixiv.net/artworks/91?token=invalid");
    let (batch, requests) = advance(dir, vec![candidates(json!([row])), empty(), empty()]);
    assert_eq!(
        requests.iter().map(|r| r.0.as_str()).collect::<Vec<_>>(),
        ["/yande", "/iqdb", "/saucenao"]
    );
    assert_eq!(batch["items"][0]["reason"], "unverified_candidates");
    assert_eq!(batch["groups"], json!([]));
    assert!(!cli(dir, &["artist", "1", "1"]).status.success());
    assert!(input.join("a.png").exists());
    assert!(!input.join("not found/a.png").exists());
}

#[test]
fn repeated_scan_and_close_preserve_pending_identity_until_bytes_change() {
    let (root, input) = sample();
    let dir = root.path();
    let file = input.join("a.png");
    let initial = scan(dir, &input);
    assert_eq!(initial["items"][0]["status"], "pending");
    assert!(!cli(dir, &["resolve", "1", "1"]).status.success());
    assert_eq!(run(dir, &["close", "1"])["remaining"], 1);
    assert_eq!(scan(dir, &input), initial);
    picture(&file, 128);
    let stale = run(dir, &["batch", "1"]);
    assert_eq!(stale["items"][0]["reason"], "changed_or_missing");
    let fresh = scan(dir, &input);
    assert_eq!(fresh["id"], initial["id"]);
    assert_eq!(fresh["items"].as_array().unwrap().len(), 1);
    assert_eq!(fresh["items"][0]["status"], "pending");
    assert_ne!(fresh["items"][0]["sha256"], initial["items"][0]["sha256"]);
    assert_eq!(run(dir, &["batch", "1"]), fresh);
}
