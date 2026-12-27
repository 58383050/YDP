use super::grant_scope::{save, store, target};
use super::*;
use r275_lab::{Grant, Identity, Sessions, Vault};
use std::time::Instant;

const REMOVE: [&str; 4] = ["login", "forget", "BILIBILI", "72"];

fn refresh(v: &Vault, during: impl FnOnce()) -> bool {
    let mut s = Sessions::default();
    let now = Instant::now();
    let ticket = s.begin(target("BILIBILI", 72, None), now).unwrap();
    s.accept(
        Grant {
            ticket,
            kind: "Cookie",
            bytes: b"refreshed",
        },
        now,
        v,
        |t, _| {
            during();
            Ok(Identity {
                uid: t.uid,
                read_allowed: true,
            })
        },
    )
    .is_ok()
}

#[test]
fn other_process_revocation_during_verification_cannot_be_undone_by_callback() {
    let d = sample();
    let v = store(d.path());
    let a = target("BILIBILI", 72, None);
    save(&v, a, b"initial");
    assert!(!refresh(&v, || {
        run(d.path(), &REMOVE);
    }));
    assert!(!v.matches(&a.binding(), b"refreshed").unwrap());
    assert!(!command(d.path(), &REMOVE).status.success());
}

#[test]
fn replacement_grant_wins_even_when_the_old_process_finishes_last() {
    let d = sample();
    let v = store(d.path());
    let a = target("BILIBILI", 72, None);
    save(&v, a, b"initial");
    assert!(!refresh(&v, || {
        run(d.path(), &REMOVE);
        save(&store(d.path()), a, b"replacement");
    }));
    assert!(v.matches(&a.binding(), b"replacement").unwrap());
}

#[test]
fn two_first_logins_cannot_silently_overwrite_one_another() {
    let d = sample();
    let v = store(d.path());
    let a = target("BILIBILI", 72, None);
    assert!(!refresh(&v, || save(&store(d.path()), a, b"first")));
    assert!(v.matches(&a.binding(), b"first").unwrap());
}

#[test]
fn simultaneous_revocation_of_peer_uid_does_not_abort_refresh() {
    let d = sample();
    let v = store(d.path());
    let a = target("BILIBILI", 72, None);
    save(&v, a, b"initial");
    save(&v, target("BILIBILI", 73, None), b"peer");
    assert!(refresh(&v, || {
        run(d.path(), &["login", "forget", "BILIBILI", "73"]);
    }));
    assert!(v.matches(&a.binding(), b"refreshed").unwrap());
}

#[test]
fn stale_confirmation_cannot_remove_a_new_binding_for_the_same_uid() {
    let d = sample();
    let v = store(d.path());
    let a = target("BILIBILI", 72, None);
    save(&v, a, b"current");
    let out = command(d.path(), &["login", "forget", "BILIBILI", "72", "obsolete"]);
    assert!(!out.status.success());
    assert!(v.matches(&a.binding(), b"current").unwrap());
    frame(
        d.path(),
        &[
            "viewport=1200x1600",
            "settings",
            "label=平台账号管理",
            "visible=已保存 · 待校验",
        ],
        &["panel=Some(Accounts)"],
    );
}

#[test]
fn current_confirmation_removes_grant_and_refresh_clears_controls() {
    let d = sample();
    let v = store(d.path());
    let a = target("BILIBILI", 72, None);
    save(&v, a, b"current");
    frame(
        d.path(),
        &[
            "viewport=1200x1600",
            "settings",
            "label=平台账号管理",
            "label=移除授权",
            "label=确认移除",
            "visible=已移除本机授权，远端账号未变更",
            "label=刷新账号状态",
            "absent=重新登录",
            "absent=移除授权",
        ],
        &["panel=Some(Accounts)"],
    );
    assert!(!v.matches(&a.binding(), b"current").unwrap());
}
