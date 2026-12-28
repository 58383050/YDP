//! docs/isolated-oauth-account-login-requirement-20261225.md §§2.1, 3.
//! Independent expected formats. No real session, callback server or account.
use super::grant_scope::{store, target};
use r275_lab::{Grant, Identity, Result, Sessions, Target, Vault};
use std::time::Instant;

const FORMATS: &[(&str, &str)] = &[
    ("Y", "Cookie"),
    ("P", "Cookie"),
    ("D", "Cookie"),
    ("TWITTER", "Cookie"),
    ("ARTSTATION", "Cookie"),
    ("DEVIANTART", "Cookie"),
    ("NEWGROUNDS", "Cookie"),
    ("BILIBILI", "Cookie"),
    ("WEIBO", "Cookie"),
    ("LOFTER", "Cookie"),
    ("R34", "ApiKeyUid"),
    ("G", "ApiKeyUid"),
    ("TUMBLR", "OAuth1Pair"),
    ("MISSKEY", "ApiToken"),
    ("PAWOO", "AccessToken"),
    ("SKEB", "Bearer"),
    ("BLUESKY", "AppPassword"),
];

fn verify(t: Target, _: &[u8]) -> Result<Identity> {
    Ok(Identity {
        uid: t.uid,
        read_allowed: true,
    })
}

fn submit(v: &Vault, t: Target, kind: &'static str, bytes: &[u8]) -> Result<()> {
    let mut s = Sessions::default();
    let now = Instant::now();
    let ticket = s.begin(t, now)?;
    let saved = s.accept(
        Grant {
            ticket,
            kind,
            bytes,
        },
        now,
        v,
        |account, payload| {
            assert!(account == t);
            assert_eq!(payload, bytes);
            verify(account, payload)
        },
    )?;
    assert!(saved == t);
    Ok(())
}

#[test]
fn same_port_account_switch_and_return_preserve_the_other_uid() -> Result<()> {
    let d = tempfile::tempdir()?;
    for &(site, kind) in FORMATS {
        let a = target(site, 47, Some(7911));
        let b = target(site, 48, Some(7911));
        let vault = store(d.path());
        let first = format!("{site}-first");
        let second = format!("{site}-second");
        let rotated = format!("{site}-rotated");
        submit(&vault, a, kind, first.as_bytes())?;
        submit(&vault, b, kind, second.as_bytes())?;
        assert!(vault.matches(&a.binding(), first.as_bytes())?, "{site}");
        submit(&vault, a, kind, rotated.as_bytes())?;
        let reopened = store(d.path());
        assert!(reopened.matches(&b.binding(), second.as_bytes())?, "{site}");
        assert!(
            reopened.matches(&a.binding(), rotated.as_bytes())?,
            "{site}"
        );
        assert!(!reopened.matches(&a.binding(), first.as_bytes())?, "{site}");
    }
    let reopened = store(d.path());
    for &(site, _) in FORMATS {
        for (uid, value, wrong) in [(47, "rotated", "second"), (48, "second", "rotated")] {
            let key = target(site, uid, Some(7911)).binding();
            assert!(reopened.matches(&key, format!("{site}-{value}").as_bytes())?);
            assert!(!reopened.matches(&key, format!("{site}-{wrong}").as_bytes())?);
        }
    }
    Ok(())
}

#[test]
fn unrelated_protocols_never_reach_the_verifier_or_overwrite_the_saved_grant() -> Result<()> {
    let d = tempfile::tempdir()?;
    let vault = store(d.path());
    for &(site, expected) in FORMATS {
        let t = target(site, 19, Some(7911));
        submit(&vault, t, expected, b"prior")?;
        let mut pending = Sessions::default();
        for kind in [
            "Cookie",
            "ApiKeyUid",
            "OAuth1Pair",
            "ApiToken",
            "AccessToken",
            "Bearer",
            "AppPassword",
        ] {
            if kind == expected {
                continue;
            }
            let now = Instant::now();
            let ticket = pending.begin(t, now)?;
            let bad = Grant {
                ticket,
                kind,
                bytes: b"wrong",
            };
            assert!(
                pending
                    .accept(bad, now, &vault, |_, _| panic!("{site}: {kind}"))
                    .is_err()
            );
            let replay = Grant {
                ticket,
                kind: expected,
                bytes: b"late",
            };
            assert!(
                pending.accept(replay, now, &vault, verify).is_err(),
                "{site}: {kind}"
            );
            assert!(vault.matches(&t.binding(), b"prior")?, "{site}: {kind}");
        }
    }
    Ok(())
}
