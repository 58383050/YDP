use super::*;

const OPEN: &[&str] = &["artist", "1", "1"];
const EXISTING: &str = "INSERT INTO account(artist_id,platform,account_uid)
    VALUES(1,'P','77');";

fn hit() -> (u16, Value) {
    candidates(json!([candidate(357,77)]))
}

fn identities(dir: &Path) -> Vec<(i64, Option<i64>, Option<String>, Option<String>)> {
    let db = Connection::open_with_flags(dir.join("sample.db"), rusqlite::OpenFlags::SQLITE_OPEN_READ_ONLY).unwrap();
    db.prepare("SELECT a.id,c.id,c.platform,c.account_uid FROM artist a
        LEFT JOIN account c ON c.artist_id=a.id ORDER BY a.id,c.id").unwrap()
        .query_map([], |row| Ok((row.get(0)?, row.get(1)?, row.get(2)?, row.get(3)?)))
        .unwrap().collect::<Result<Vec<_>, _>>().unwrap()
}

// Start at each possible winning source. Every earlier response is empty.
// The request recorder also detects queries after a verified result.
macro_rules! searches {
    ($($name:ident, $ea:literal, $prior:literal, $sql:expr, $action:literal;)+) => {$(
        #[test]
        fn $name() {
            let (root, input) = sample();
            let dir = root.path();
            let file = input.join("a.png");
            let bytes = fs::read(&file).unwrap();
            Connection::open(dir.join("sample.db")).unwrap().execute_batch($sql).unwrap();
            let legacy = input.join(".yande_state.json");
            fs::write(&legacy, b"{}").unwrap();
            let original = identities(dir);
            scan(dir, &input);
            assert_eq!(identities(dir), original, $ea);
            let mut replies = vec![empty(); $prior];
            replies.extend([hit(), proof(357,77)]);
            let (batch, requests) = advance(dir, replies);
            let mut expected: Requests = ["/yande","/iqdb","/saucenao"][..=$prior]
                .iter().map(|s| (s.to_string(),bytes.clone())).collect();
            expected.push(("/ajax/illust/357".into(), vec![]));
            assert_eq!(requests, expected, $ea);
            assert_eq!(batch["groups"].as_array().unwrap().len(), 1, $ea);
            assert_eq!(batch["groups"][0]["artistId"], "P:77", $ea);
            assert_eq!(batch["groups"][0]["artistName"], "核实作者", $ea);
            assert_eq!(identities(dir), original, $ea);
            let link = run(dir, OPEN);
            assert_eq!(identities(dir), original, $ea);
            assert_eq!(link["home"], "https://www.pixiv.net/users/77", $ea);
            assert_eq!(link["action"], $action, $ea);
            let owner = if $action == "view" { json!(1) } else { Value::Null };
            assert_eq!(link["artistId"], owner, $ea);
            assert_eq!(run(dir, OPEN), link, $ea);
            assert_eq!(run(dir, &["batch","1"]), batch, $ea);
            assert_eq!(run(dir, &["close","1"])["remaining"], 0, $ea);
            assert_eq!(run(dir, &["batches"])["items"], json!([]), $ea);
            assert_eq!(identities(dir), original, $ea);
            assert_eq!(fs::read(file).unwrap(), bytes, $ea);
            assert_eq!(fs::read(legacy).unwrap(), b"{}", $ea);
        }
    )+};
}

searches! {
    preserve_after_yande, "EA-522-06", 0, "", "verify";
    settled_removed, "EA-522-08", 1, EXISTING, "view";
    no_folder_registration, "EA-523-04", 2, "", "verify";
    first_hit_group, "EA-523-05", 0, EXISTING, "view";
    third_source_authority, "EA-524-04", 2, EXISTING, "view";
    grouping_is_read_only, "EA-524-05", 1, "", "verify";
    view_before_close, "EA-524-06", 0, EXISTING, "view";
    specific_home, "EA-525-01", 2, EXISTING, "view";
    same_uid_different_platform, "EA-525-02", 0,
        "INSERT INTO account(artist_id,platform,account_uid) VALUES(1,'D','77');", "verify";
    unknown_requires_confirmation, "EA-525-03", 0, "", "verify";
    no_bulk_import, "EA-525-05", 1, "", "verify";
    last_source_handoff, "EA-525-06", 2, "", "verify";
    folder_name_is_not_uid, "EA-525-07", 1,
        "UPDATE artist_name SET name='核实作者';", "verify";
    preserve_legacy_history, "EA-526-04", 0, EXISTING, "view";
    verified_lifecycle, "EA-526-05", 1, EXISTING, "view";
}

#[test]
fn mixed_folder_keeps_each_identity() {
    let (root, input) = sample();
    let dir = root.path();
    fs::write(input.join("broken.png"), b"not an image").unwrap();
    scan(dir, &input);
    let (batch, _) = advance(dir, vec![hit(), proof(357,77)]);
    assert_eq!(batch["groups"][0]["imageIds"], json!([1]), "EA-522-02");
    assert_eq!(batch["items"][1]["reason"], "invalid_image", "EA-522-02");
    assert!(!cli(dir, &["artist","1","2"]).status.success(), "EA-522-02");
    assert_eq!(run(dir, &["close","1"])["remaining"], 1, "EA-522-02");
    assert_eq!(fs::read(input.join("broken.png")).unwrap(), b"not an image", "EA-522-02");
}

#[test]
fn unavailable_source_is_not_a_negative_hit() {
    let (root, input) = sample();
    let dir = root.path();
    scan(dir, &input);
    let (batch, requests) = advance(dir, vec![empty(),(503,json!({})),empty()]);
    assert_eq!(requests.len(), 3, "EA-522-07");
    assert_eq!(batch["items"][0]["status"], "failed", "EA-522-07");
    let notices = run(dir, &["feed"]);
    assert_eq!(notices["cards"][0]["code"], "misc_search_source_failed", "EA-522-07");
    assert_eq!(notices["cards"][0]["items"][0]["state"], "failed", "EA-522-07");
    assert_eq!(batch["groups"], json!([]), "EA-525-04");
    assert!(!cli(dir, OPEN).status.success(), "EA-525-04");
    assert_eq!(run(dir, &["close","1"])["remaining"], 1, "EA-525-04");
    let (retry, log) = advance(dir, vec![hit(),proof(357,77)]);
    assert_eq!(log.len(), 2, "EA-522-07");
    assert_eq!(log[0].0, "/iqdb", "EA-522-07");
    assert_eq!(retry["items"][0]["artistId"], "P:77", "EA-525-04");
    assert_eq!(run(dir, &["feed"])["cards"], json!([]), "EA-522-07");
}

#[test]
fn replacement_invalidates_even_a_bound_artist() {
    let (root, input) = sample();
    let dir = root.path();
    Connection::open(dir.join("sample.db")).unwrap().execute_batch(EXISTING).unwrap();
    scan(dir, &input);
    advance(dir, vec![hit(), proof(357,77)]);
    assert_eq!(run(dir, OPEN)["action"], "view", "EA-526-06");
    picture(&input.join("a.png"), 128);
    assert!(!cli(dir, OPEN).status.success(), "EA-526-06");
    let stale = run(dir, &["batch","1"]);
    assert_eq!(stale["groups"], json!([]), "EA-526-06");
    assert_eq!(stale["items"][0]["reason"], "changed_or_missing", "EA-526-06");
}
