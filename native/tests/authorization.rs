use r275_lab::{Grant, Identity, Result, Sessions, Target, Ticket, Vault};
use std::time::{Duration, Instant};

fn reply(ticket: Ticket, bytes: &[u8]) -> Grant<'_> {
    Grant {
        ticket,
        kind: ticket.target.kind().unwrap(),
        bytes,
    }
}

fn verified(target: Target, _: &[u8]) -> Result<Identity> {
    Ok(Identity {
        uid: target.uid,
        read_allowed: true,
    })
}

#[test]
fn every_adapter_rejects_crossed_sessions_replays_and_late_results() -> Result<()> {
    let dir = tempfile::tempdir()?;
    let vault = Vault(dir.path().join("accounts.db"));
    let now = Instant::now();
    let mut pending = Sessions::default();
    for site in r275_lab::SITES
        .lines()
        .map(|line| line.split('\t').next().unwrap())
    {
        let a = Target {
            site,
            uid: 1,
            port: Some(7911),
        };
        if site == "S" {
            assert!(pending.begin(a, now).is_err());
            continue;
        }
        let b = Target {
            uid: 2,
            port: Some(7912),
            ..a
        };
        let first = pending.begin(a, now)?;
        assert!(first == pending.begin(a, now)?);
        let other = pending.begin(b, now)?;
        let mut crossed = first;
        crossed.target = b;
        assert!(
            pending
                .accept(reply(crossed, b"mismatch"), now, &vault, verified)
                .is_err()
        );
        let mut wrong_site = first;
        wrong_site.target.site = if site == "D" { "P" } else { "D" };
        assert!(
            pending
                .accept(reply(wrong_site, b"bad"), now, &vault, verified)
                .is_err()
        );
        assert_eq!(
            pending.accept(reply(other, b"second"), now, &vault, verified)?,
            b
        );
        assert_eq!(
            pending.accept(reply(first, b"first"), now, &vault, verified)?,
            a
        );
        assert!(
            pending
                .accept(reply(first, b"replay"), now, &vault, verified)
                .is_err()
        );
        let retry = pending.begin(a, now)?;
        assert!(retry != first);
        assert!(pending.cancel(retry));
        assert!(
            pending
                .accept(reply(retry, b"cancelled"), now, &vault, verified)
                .is_err()
        );
        let late = pending.begin(a, now)?;
        assert!(
            pending
                .accept(
                    reply(late, b"expired"),
                    now + Duration::from_secs(120),
                    &vault,
                    verified
                )
                .is_err()
        );
        assert!(vault.matches(&a.binding(), b"first")?);
        assert!(vault.matches(&b.binding(), b"second")?);
    }
    Ok(())
}

#[test]
fn anonymous_or_wrong_identity_offline_and_commit_failure_preserve_old_binding() -> Result<()> {
    let dir = tempfile::tempdir()?;
    let vault = Vault(dir.path().join("accounts.db"));
    let now = Instant::now();
    let mut pending = Sessions::default();
    let a = Target {
        site: "P",
        uid: 9,
        port: None,
    };
    assert!(pending.begin(Target { site: "Y", ..a }, now).is_err());
    let first = pending.begin(a, now)?;
    let secret = b"synthetic-opaque-value-for-dpapi";
    pending.accept(reply(first, secret), now, &vault, verified)?;
    assert!(
        !std::fs::read(&vault.0)?
            .windows(secret.len())
            .any(|w| w == secret)
    );
    for (uid, read_allowed) in [(8, true), (9, false)] {
        let ticket = pending.begin(a, now)?;
        assert!(
            pending
                .accept(reply(ticket, b"x"), now, &vault, |_, _| Ok(Identity {
                    uid,
                    read_allowed
                }))
                .is_err()
        );
    }
    let offline = pending.begin(a, now)?;
    assert!(
        pending
            .accept(reply(offline, b"y"), now, &vault, |_, _| Err(
                "offline".into()
            ))
            .is_err()
    );
    let write = pending.begin(a, now)?;
    assert!(
        pending
            .accept(reply(write, b"z"), now, &Vault(dir.path().into()), verified)
            .is_err()
    );
    assert!(vault.matches(&a.binding(), secret)?);
    let renewed = pending.begin(a, now)?;
    pending.accept(reply(renewed, b"renewed"), now, &vault, verified)?;
    assert!(vault.matches(&a.binding(), b"renewed")?);
    Ok(())
}

#[test]
fn cookies_cannot_substitute_for_a_key_or_delegated_grant() -> Result<()> {
    let dir = tempfile::tempdir()?;
    let vault = Vault(dir.path().join("accounts.db"));
    let now = Instant::now();
    let mut pending = Sessions::default();
    for site in ["G", "R34", "TUMBLR", "PAWOO", "MISSKEY", "SKEB", "BLUESKY"] {
        let ticket = pending.begin(
            Target {
                site,
                uid: 1,
                port: None,
            },
            now,
        )?;
        let wrong = Grant {
            ticket,
            kind: "Cookie",
            bytes: b"sample",
        };
        assert!(
            pending
                .accept(wrong, now, &vault, |_, _| panic!("unexpected verification"))
                .is_err()
        );
    }
    assert!(!vault.0.exists());
    Ok(())
}
