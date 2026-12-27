use super::*;
use r275_lab::{Grant, Identity, Sessions, Target, Ticket, Vault};
use std::time::{Duration, Instant};

pub(super) fn target(site: &'static str, uid: u64, port: Option<u16>) -> Target {
    Target { site, uid, port }
}
pub(super) fn store(root: &Path) -> Vault {
    Vault(root.join("r275-authorization.sqlite3"))
}
fn accept(s: &mut Sessions, ticket: Ticket, at: Instant, v: &Vault, bytes: &[u8]) -> bool {
    s.accept(
        Grant {
            ticket,
            kind: "Cookie",
            bytes,
        },
        at,
        v,
        |t, _| {
            Ok(Identity {
                uid: t.uid,
                read_allowed: true,
            })
        },
    )
    .is_ok()
}
pub(super) fn save(v: &Vault, t: Target, bytes: &[u8]) {
    let mut s = Sessions::default();
    let at = Instant::now();
    let key = s.begin(t, at).unwrap();
    assert!(accept(&mut s, key, at, v, bytes));
}

#[test]
fn same_uid_on_two_y_ports_and_another_site_keeps_three_distinct_grants() {
    let d = tempfile::tempdir().unwrap();
    let v = store(d.path());
    let a = target("Y", 71, Some(7911));
    let b = target("Y", 71, Some(7912));
    let c = target("P", 71, Some(7911));
    save(&v, a, b"first");
    save(&v, b, b"second");
    save(&v, c, b"third");
    save(&v, a, b"rotated");
    let reopened = store(d.path());
    assert!(reopened.matches(&a.binding(), b"rotated").unwrap());
    assert!(!reopened.matches(&a.binding(), b"first").unwrap());
    assert!(reopened.matches(&b.binding(), b"second").unwrap());
    assert!(reopened.matches(&c.binding(), b"third").unwrap());
}

#[test]
fn identical_bindings_in_independent_libraries_do_not_share_secrets() {
    let a = tempfile::tempdir().unwrap();
    let b = tempfile::tempdir().unwrap();
    let t = target("P", 7, None);
    save(&store(a.path()), t, b"alpha");
    save(&store(b.path()), t, b"beta");
    assert!(store(a.path()).matches(&t.binding(), b"alpha").unwrap());
    assert!(store(b.path()).matches(&t.binding(), b"beta").unwrap());
}

#[test]
fn duplicate_start_does_not_extend_the_original_authorization_deadline() {
    let d = tempfile::tempdir().unwrap();
    let v = store(d.path());
    let t = target("P", 7, None);
    save(&v, t, b"previous");
    let mut s = Sessions::default();
    let at = Instant::now();
    let first = s.begin(t, at).unwrap();
    let second = s.begin(t, at + Duration::from_secs(119)).unwrap();
    assert!(first == second);
    assert!(!accept(
        &mut s,
        second,
        at + Duration::from_secs(120),
        &v,
        b"late"
    ));
    assert!(v.matches(&t.binding(), b"previous").unwrap());
}

#[test]
fn stale_cancellation_cannot_cancel_a_replacement_session() {
    let d = tempfile::tempdir().unwrap();
    let v = store(d.path());
    let t = target("D", 3, None);
    let mut s = Sessions::default();
    let at = Instant::now();
    let old = s.begin(t, at).unwrap();
    assert!(s.cancel(old));
    let new = s.begin(t, at).unwrap();
    assert!(!s.cancel(old));
    assert!(!accept(&mut s, old, at, &v, b"old"));
    assert!(accept(&mut s, new, at, &v, b"fresh"));
    assert!(v.matches(&t.binding(), b"fresh").unwrap());
}

#[test]
fn expiry_of_one_port_does_not_consume_a_younger_session_on_the_other() {
    let d = tempfile::tempdir().unwrap();
    let v = store(d.path());
    let mut s = Sessions::default();
    let at = Instant::now();
    let a = s.begin(target("Y", 8, Some(7911)), at).unwrap();
    let b = s
        .begin(target("Y", 8, Some(7912)), at + Duration::from_secs(1))
        .unwrap();
    let end = at + Duration::from_secs(120);
    assert!(!accept(&mut s, a, end, &v, b"late"));
    assert!(accept(&mut s, b, end, &v, b"live"));
    assert!(!v.matches(&a.target.binding(), b"late").unwrap());
}

#[test]
fn wrong_grant_kind_consumes_only_its_own_callback_before_verification() {
    let d = tempfile::tempdir().unwrap();
    let v = store(d.path());
    let mut s = Sessions::default();
    let at = Instant::now();
    let a = s.begin(target("P", 10, None), at).unwrap();
    let b = s.begin(target("P", 11, None), at).unwrap();
    assert!(
        s.accept(
            Grant {
                ticket: a,
                kind: "ApiToken",
                bytes: b"wrong"
            },
            at,
            &v,
            |_, _| panic!("unexpected verification")
        )
        .is_err()
    );
    assert!(!accept(&mut s, a, at, &v, b"replay"));
    assert!(accept(&mut s, b, at, &v, b"peer"));
}

#[test]
fn denied_read_access_requires_a_new_login_and_preserves_the_existing_grant() {
    let d = tempfile::tempdir().unwrap();
    let v = store(d.path());
    let t = target("P", 12, None);
    save(&v, t, b"prior");
    let mut s = Sessions::default();
    let at = Instant::now();
    let ticket = s.begin(t, at).unwrap();
    assert!(
        s.accept(
            Grant {
                ticket,
                kind: "Cookie",
                bytes: b"denied"
            },
            at,
            &v,
            |_, _| Ok(Identity {
                uid: 12,
                read_allowed: false
            })
        )
        .is_err()
    );
    assert!(!accept(&mut s, ticket, at, &v, b"replay"));
    assert!(v.matches(&t.binding(), b"prior").unwrap());
}

#[test]
fn local_revocation_is_scoped_to_the_requested_uid_site_and_port() {
    let d = tempfile::tempdir().unwrap();
    let v = store(d.path());
    let a = target("BILIBILI", 72, None);
    let peers = [
        target("BILIBILI", 73, None),
        target("P", 72, None),
        target("BILIBILI", 72, Some(7912)),
    ];
    save(&v, a, b"synthetic-private-grant");
    for t in peers {
        save(&v, t, b"peer");
    }
    let args = ["login", "forget", "BILIBILI", "72"];
    let log = run(d.path(), &args);
    assert!(!log.contains("synthetic-private-grant"));
    assert!(!command(d.path(), &args).status.success());
    assert!(!v.matches(&a.binding(), b"synthetic-private-grant").unwrap());
    for t in peers {
        assert!(v.matches(&t.binding(), b"peer").unwrap());
    }
}

#[test]
fn invalid_revocation_requests_never_fall_back_to_the_first_saved_uid() {
    let d = tempfile::tempdir().unwrap();
    let v = store(d.path());
    let a = target("BILIBILI", 72, None);
    save(&v, a, b"kept");
    for (site, uid) in [
        ("BILIBILI", "0"),
        ("BILIBILI", "73"),
        ("P", "72"),
        ("BILIBILI", "bad"),
    ] {
        assert!(
            !command(d.path(), &["login", "forget", site, uid])
                .status
                .success()
        );
        assert!(v.matches(&a.binding(), b"kept").unwrap());
    }
}

#[test]
fn revoked_binding_stays_absent_after_restart_and_account_refresh() {
    let d = sample();
    let v = store(d.path());
    save(&v, target("BILIBILI", 72, None), b"synthetic-offline-grant");
    run(d.path(), &["login", "forget", "BILIBILI", "72"]);
    frame(
        d.path(),
        &[
            "viewport=1200x1600",
            "settings",
            "label=平台账号管理",
            "label=刷新账号状态",
            "visible=登录 Bilibili",
            "absent=已保存 · 待校验",
            "absent=移除授权",
        ],
        &["panel=Some(Accounts)"],
    );
}
