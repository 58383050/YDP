use super::*;
use r275_lab::{Grant, Identity, Sessions, Target, Ticket, Vault};
use serde_json::json;
use std::{
    fs,
    io::{BufRead, BufReader, ErrorKind, Read, Write},
    thread,
    time::{Duration, Instant},
};

// N3. Record all requests, including unexpected verification attempts.
fn review_requests(root: &Path, url: &str) -> (Value, Vec<String>) {
    let listener = loopback::listen().unwrap();
    let endpoint = format!("local:{}", listener.local_addr().unwrap().port());
    listener.set_nonblocking(true).unwrap();
    thread::scope(|scope| {
        let client = scope.spawn(|| json(root, &["review", "advance", "1", &endpoint]));
        let mut requests = Vec::new();
        while !client.is_finished() {
            let mut socket = match listener.accept() {
                Ok((socket, _)) => socket,
                Err(e) if e.kind() == ErrorKind::WouldBlock => {
                    thread::sleep(Duration::from_millis(3));
                    continue;
                }
                Err(e) => panic!("{e}"),
            };
            socket.set_nonblocking(false).unwrap();
            socket.set_read_timeout(Some(Duration::from_secs(6))).unwrap();
            let mut reader = BufReader::new(&socket);
            let mut lines = reader.by_ref().lines().map(Result::unwrap);
            let request = lines.next().unwrap();
            let mut size = 0;
            for line in lines {
                if line.is_empty() {
                    break;
                }
                if let Some(n) = line.to_ascii_lowercase().strip_prefix("content-length:") {
                    size = n.trim().parse().unwrap();
                }
            }
            reader.read_exact(&mut vec![0; size]).unwrap();
            requests.push(request.split_whitespace().nth(1).unwrap().to_owned());
            let candidates = if requests.len() == 1 {
                json!([{"kind":"original","match":"exact","originalUrl":url,
                    "artist":{"id":"18","name":"untrusted"}}])
            } else {
                json!([])
            };
            let body = json!({"status":"ok","candidates":candidates}).to_string();
            write!(
                socket,
                "HTTP/1.1 200 OK\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",
                body.len()
            )
            .unwrap();
        }
        (client.join().unwrap(), requests)
    })
}

#[test]
fn lookalike_host_plain_http_and_profile_never_trigger_work_verification() {
    for url in [
        "https://www.pixiv.net.example.org/artworks/91",
        "http://www.pixiv.net/artworks/91",
        "https://www.pixiv.net/users/91",
    ] {
        let dir = sample();
        let input = dir.path().join("input");
        fs::create_dir(&input).unwrap();
        let file = input.join("a.png");
        image::RgbImage::from_fn(64, 64, |x, y| image::Rgb([x as u8, y as u8, 80]))
            .save(&file)
            .unwrap();
        let before = fs::read(&file).unwrap();
        let scan = json(dir.path(), &["review", "scan", input.to_str().unwrap()]);
        assert_eq!(scan["id"], 1);
        let (batch, requests) = review_requests(dir.path(), url);
        assert_eq!(requests, ["/yande", "/iqdb", "/saucenao"], "{url}");
        let item = &batch["items"][0];
        assert_eq!(item["status"], "no_match", "{url}");
        assert_eq!(item["reason"], "unverified_candidates", "{url}");
        assert_eq!(batch["groups"], json!([]), "{url}");
        assert!(!command(dir.path(), &["review", "artist", "1", "1"]).status.success());
        assert_eq!(fs::read(file).unwrap(), before);
        assert!(!input.join("not found/a.png").exists());
    }
}

// N13. At i64::MAX a new start cannot represent its next spacing deadline.
#[test]
fn retry_after_distinguishes_saturated_deadlines_from_unparseable_seconds() {
    let dir = tempfile::tempdir().unwrap();
    for raw in ["9223372036854775", "9223372036854776", "9223372036854775807"] {
        let events = json!([
            {"site":"G","port":7911,"at":2000,"result":"http_429","after":raw},
            {"site":"G","port":7911,"at":62000},
            {"site":"G","port":7911,"at":i64::MAX - 1}
        ]);
        let rows = json(dir.path(), &["crawl", "timeline", &events.to_string()]);
        assert_eq!(rows[0]["clock"]["cool"], i64::MAX, "{raw}");
        assert_eq!(rows[1]["granted"], false, "{raw}");
        assert_eq!(rows[2]["granted"], false, "{raw}");
    }
    let events = json!([
        {"site":"G","port":7911,"at":2000,"result":"http_429","after":"9223372036854775808"},
        {"site":"G","port":7911,"at":61999},
        {"site":"G","port":7911,"at":62000}
    ]);
    let rows = json(dir.path(), &["crawl", "timeline", &events.to_string()]);
    assert_eq!(rows[0]["clock"]["cool"], 62000);
    assert_eq!(rows[1]["granted"], false);
    assert_eq!(rows[2]["granted"], true);
}

// N15. Keep the writer open only while making the detached candidate pair.
#[test]
fn restore_reads_committed_wal_without_rewriting_either_candidate_file() {
    let dir = sample();
    let root = dir.path();
    let source = sample();
    let main = root.join("input.db");
    let wal = root.join("input.db-wal");
    {
        let db = Connection::open(source.path().join("sample.db")).unwrap();
        db.execute_batch(
            "PRAGMA journal_mode=WAL; PRAGMA wal_checkpoint(TRUNCATE);
             PRAGMA wal_autocheckpoint=0;",
        )
        .unwrap();
        let baseline = fs::read(source.path().join("sample.db")).unwrap();
        db.execute_batch("UPDATE artist_name SET name='WalOnly' WHERE id=1;").unwrap();
        fs::copy(source.path().join("sample.db"), &main).unwrap();
        fs::copy(source.path().join("sample.db-wal"), &wal).unwrap();
        assert_eq!(fs::read(&main).unwrap(), baseline);
    }
    let before = fs::read(&main).unwrap();
    let frames = fs::read(&wal).unwrap();
    assert!(frames.len() > 32);
    assert!(gui(root, &["--restore", "input.db", "safety"]).contains("artist=WalOnly "));
    assert_eq!(fs::read(main).unwrap(), before);
    assert_eq!(fs::read(wal).unwrap(), frames);
    assert!(gui(root, &[]).contains("artist=WalOnly "));
    assert!(gui(&root.join("safety"), &[]).contains("artist=Studio 01 "));
}

const KINDS: &[(&str, &[&str])] = &[
    ("Cookie", &[
        "Y", "P", "D", "BILIBILI", "TWITTER", "ARTSTATION", "DEVIANTART",
        "NEWGROUNDS", "WEIBO", "LOFTER",
    ]),
    ("ApiKeyUid", &["G", "R34"]),
    ("OAuth1Pair", &["TUMBLR"]),
    ("AccessToken", &["PAWOO"]),
    ("AppPassword", &["BLUESKY"]),
    ("ApiToken", &["MISSKEY"]),
    ("Bearer", &["SKEB"]),
];

fn adapters() -> impl Iterator<Item = (Target, &'static str)> {
    KINDS.iter().flat_map(|&(kind, sites)| {
        sites.iter().map(move |&site| {
            let port = (site == "Y").then_some(7911);
            (Target { site, uid: 101, port }, kind)
        })
    })
}

fn grant(ticket: Ticket, kind: &'static str, bytes: &'static [u8]) -> Grant<'static> {
    Grant { ticket, kind, bytes }
}

fn verified(owner: Target, _: &[u8]) -> r275_lab::Result<Identity> {
    Ok(Identity { uid: owner.uid, read_allowed: true })
}

// N23. Each wrong type gets a live ticket and the same nonempty payload.
#[test]
fn only_the_declared_credential_type_can_reach_verification() -> r275_lab::Result<()> {
    let dir = tempfile::tempdir()?;
    let vault = Vault(dir.path().join("accounts.db"));
    let now = Instant::now();
    let mut sessions = Sessions::default();
    for (owner, kind) in adapters() {
        for &(wrong, _) in KINDS {
            if wrong == kind {
                continue;
            }
            let ticket = sessions.begin(owner, now)?;
            let rejected = sessions.accept(grant(ticket, wrong, b"fixture"), now, &vault, |_, _| {
                panic!("{owner:?} verified {wrong}")
            });
            assert!(rejected.is_err(), "{owner:?} {wrong}");
            assert!(!vault.matches(&owner.binding(), b"fixture")?, "{owner:?} {wrong}");
        }
        let valid = grant(sessions.begin(owner, now)?, kind, b"fixture");
        assert_eq!(sessions.accept(valid, now, &vault, verified)?, owner);
        assert!(vault.matches(&owner.binding(), b"fixture")?);
    }
    Ok(())
}

// N26. Replay the failed callback while a fresh login for B is pending.
#[test]
fn identity_mismatch_consumes_ticket_and_preserves_both_accounts() -> r275_lab::Result<()> {
    let dir = tempfile::tempdir()?;
    let vault = Vault(dir.path().join("accounts.db"));
    let now = Instant::now();
    let mut sessions = Sessions::default();
    for (a, kind) in adapters() {
        let b = Target { uid: 102, ..a };
        for (owner, bytes) in [(a, b"first"), (b, b"prior")] {
            let valid = grant(sessions.begin(owner, now)?, kind, bytes);
            assert_eq!(sessions.accept(valid, now, &vault, verified)?, owner);
        }
        let wrong = sessions.begin(b, now)?;
        let mut checked = false;
        let failed = sessions.accept(grant(wrong, kind, b"first"), now, &vault, |owner, _| {
            assert_eq!(owner, b);
            checked = true;
            verified(a, b"first")
        });
        assert!(checked && failed.is_err(), "{b:?}");
        assert!(vault.matches(&b.binding(), b"prior")?);
        let reject_replay = |sessions: &mut Sessions| -> r275_lab::Result<()> {
            let replay = sessions.accept(grant(wrong, kind, b"second"), now, &vault, |_, _| {
                panic!("replayed failed ticket for {b:?}")
            });
            assert!(replay.is_err(), "{b:?}");
            assert!(vault.matches(&a.binding(), b"first")?);
            assert!(vault.matches(&b.binding(), b"prior")?);
            Ok(())
        };
        reject_replay(&mut sessions)?;
        let next = sessions.begin(b, now)?;
        assert!(next != wrong, "{b:?}");
        reject_replay(&mut sessions)?;
        assert_eq!(sessions.accept(grant(next, kind, b"second"), now, &vault, verified)?, b);
        assert!(vault.matches(&a.binding(), b"first")?);
        assert!(vault.matches(&b.binding(), b"second")?);
    }
    Ok(())
}

// N33. Both targets are live and differ in exactly one field.
#[test]
fn changing_only_uid_or_only_port_cannot_redirect_a_callback() -> r275_lab::Result<()> {
    let dir = tempfile::tempdir()?;
    let now = Instant::now();
    for (base, kind) in adapters() {
        let a = Target { port: Some(7911), ..base };
        for b in [Target { uid: 102, ..a }, Target { port: Some(7912), ..a }] {
            let vault = Vault(dir.path().join(if b.uid == a.uid { "port.db" } else { "uid.db" }));
            let mut sessions = Sessions::default();
            let first = sessions.begin(a, now)?;
            let peer = sessions.begin(b, now)?;
            let mut crossed = first;
            crossed.target = b;
            let result = sessions.accept(grant(crossed, kind, b"cross"), now, &vault, |_, _| {
                panic!("verified crossed callback {a:?} -> {b:?}")
            });
            assert!(result.is_err(), "{a:?} -> {b:?}");
            for owner in [a, b] {
                assert!(!vault.matches(&owner.binding(), b"cross")?);
            }
            assert_eq!(sessions.accept(grant(peer, kind, b"peer"), now, &vault, verified)?, b);
            assert_eq!(sessions.accept(grant(first, kind, b"first"), now, &vault, verified)?, a);
            assert!(vault.matches(&a.binding(), b"first")?);
            assert!(vault.matches(&b.binding(), b"peer")?);
        }
    }
    Ok(())
}

// N35. Same port on P, same site on a different port, and a fourth free lane.
#[test]
fn longer_retry_after_stays_local_to_one_site_and_port() {
    let dir = tempfile::tempdir().unwrap();
    let events = json!([
        {"site":"D","port":7911,"at":2000,"result":"http_429","after":"120"},
        {"site":"P","port":7911,"at":2000,"result":"http_429","after":"5"},
        {"site":"D","port":7912,"at":2000,"result":"http_429","after":"10"},
        {"site":"P","port":7912,"at":2000},
        {"site":"D","port":7911,"at":2100,"result":"http_429","after":"bad"},
        {"site":"P","port":7911,"at":6999},
        {"site":"P","port":7911,"at":7000},
        {"site":"D","port":7912,"at":11999},
        {"site":"D","port":7912,"at":12000},
        {"site":"D","port":7911,"at":62100},
        {"site":"D","port":7911,"at":121999},
        {"site":"D","port":7911,"at":122000}
    ]);
    let rows = json(dir.path(), &["crawl", "timeline", &events.to_string()]);
    let expected = [
        (false, 122000), (false, 7000), (false, 12000), (true, 0),
        (false, 122000), (false, 7000), (true, 7000), (false, 12000),
        (true, 12000), (false, 122000), (false, 122000), (true, 122000),
    ];
    assert_eq!(rows.as_array().unwrap().len(), expected.len());
    for (i, (allowed, until)) in expected.into_iter().enumerate() {
        assert_eq!(rows[i]["granted"], allowed, "{}", events[i]);
        assert_eq!(rows[i]["clock"]["cool"], until, "{}", events[i]);
    }
}
