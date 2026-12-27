use super::grant_scope::{store, target};
use super::*;
use r275_lab::{Grant, Identity, Sessions};
use serde_json::json;
use std::time::Instant;

// docs/isolated-oauth-account-login-requirement-20261225.md
// tests/unit/platform/1098-gallery-credential.test.js
#[test]
fn incompatible_grants_never_replace_an_authorized_identity() {
    let d = tempfile::tempdir().unwrap();
    let vault = store(d.path());
    let mut sessions = Sessions::default();
    let now = Instant::now();
    for (site, kind, wrong) in [
        ("TUMBLR", "OAuth1Pair", "AccessToken"),
        ("PAWOO", "AccessToken", "OAuth1Pair"),
        ("MISSKEY", "ApiToken", "Cookie"),
        ("G", "ApiKeyUid", "Cookie"),
        ("R34", "ApiKeyUid", "Bearer"),
        ("SKEB", "Bearer", "Cookie"),
        ("BLUESKY", "AppPassword", "Cookie"),
        ("BILIBILI", "Cookie", "ApiKeyUid"),
    ] {
        let user = target(site, 81, None);
        let peer = target(site, 82, None);
        let first = sessions.begin(user, now).unwrap();
        let other = sessions.begin(peer, now).unwrap();
        let valid = Grant {
            ticket: first,
            kind,
            bytes: b"synthetic-local",
        };
        sessions
            .accept(valid, now, &vault, |t, _| {
                assert_eq!(t, user);
                Ok(Identity {
                    uid: 81,
                    read_allowed: true,
                })
            })
            .unwrap();
        let retry = sessions.begin(user, now).unwrap();
        let invalid = Grant {
            ticket: retry,
            kind: wrong,
            bytes: b"rejected",
        };
        assert!(
            sessions
                .accept(invalid, now, &vault, |_, _| panic!(
                    "{site}: wrong format accepted"
                ))
                .is_err()
        );
        let crossed = Grant {
            ticket: other,
            kind,
            bytes: b"peer",
        };
        assert!(
            sessions
                .accept(crossed, now, &vault, |_, _| Ok(Identity {
                    uid: 81,
                    read_allowed: true
                }))
                .is_err(),
            "{site}"
        );
        assert!(
            vault.matches(&user.binding(), b"synthetic-local").unwrap(),
            "{site}"
        );
        assert!(!vault.matches(&peer.binding(), b"peer").unwrap(), "{site}");
    }
}

// docs/site-rate-limits.md and tests/unit/platform/821-start-rate.test.mjs
#[test]
fn independent_clocks_keep_longer_retry_after_across_an_invalid_header() {
    let d = tempfile::tempdir().unwrap();
    for (site, spacing) in [
        ("Y", 800),
        ("D", 800),
        ("G", 400),
        ("R34", 1000),
        ("P", 1600),
    ] {
        let attempts = json!([
            {"site":site,"port":7911,"at":0},
            {"site":site,"port":7911,"at":spacing-1},
            {"site":site,"port":7911,"at":spacing},
            {"site":site,"port":7911,"at":2000,"result":"http_429","after":"120"},
            {"site":site,"port":7911,"at":2100,"result":"http_429","after":"bad"},
            {"site":site,"port":7911,"at":62100},
            {"site":site,"port":7911,"at":121999},
            {"site":site,"port":7911,"at":122000},
            {"site":site,"port":7911,"at":122001,"result":"http_429"},
            {"site":site,"port":7911,"at":182000},
            {"site":site,"port":7911,"at":182001}
        ]);
        let result = json(d.path(), &["crawl", "timeline", &attempts.to_string()]);
        let rows = result.as_array().unwrap();
        assert_eq!(rows.len(), 11, "{site}");
        for (i, expected) in [
            true, false, true, false, false, false, false, true, false, false, true,
        ]
        .into_iter()
        .enumerate()
        {
            assert_eq!(rows[i]["granted"], expected, "{site} attempt {i}");
        }
        assert_eq!(rows[4]["clock"]["cool"], 122000, "{site}");
        assert_eq!(rows[8]["clock"]["cool"], 182001, "{site}");
    }
}
