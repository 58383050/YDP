use super::*;
use r275_lab::{Grant, Identity, Sessions, Target, Vault};
use std::time::Instant;

const MANAGE: &str = "label=平台账号管理";
const TALL: &str = "viewport=1200x1600";

#[test]
fn health_belongs_to_each_uid_and_only_lapsed_supported_platforms_raise_a02() {
    let dir = seeded(
        "INSERT INTO platform_account(id,platform,account_uid,platform_username,created_at)
        VALUES(1,'P','100','Valid',1),(2,'P','200','Expired',1),
              (3,'D','300','Unknown',1),(4,'Y','400','Port',1);
        INSERT INTO gallery_account_health(account_id,login_state,checked_at)
        VALUES(1,'valid',unixepoch()),(2,'lapsed',700),(3,'unknown',800),(4,'lapsed',600);",
    );
    let root = dir.path();
    frame(
        root,
        &[
            TALL,
            "settings",
            MANAGE,
            "label=刷新账号状态",
            "visible=100  Valid|200  Expired",
            "visible=100  Valid|登录已失效",
            "visible=上次校验有效|200  Expired",
            "visible=上次校验有效|登录已失效|状态未知",
            "absent=登录 Y",
            "back",
        ],
        &["panel=Some(Settings)"],
    );
    let feed = json(root, &["review", "feed"]);
    let cards = feed["cards"].as_array().unwrap();
    assert_eq!(cards.len(), 1);
    assert_eq!(cards[0]["code"], "A02");
    assert_eq!(cards[0]["count"], 1);
    assert_eq!(cards[0]["items"][0]["platform"], "P");
    // A02 groups by platform. Only UID 200 was checked at 700.
    assert_eq!(cards[0]["items"][0]["lastAt"], 700);
    inject(root, "UPDATE platform_account SET status='disabled'
        WHERE platform='P' AND account_uid='200';");
    assert_eq!(json(root, &["review", "feed"])["cards"], serde_json::json!([]));
}

#[test]
fn a_disabled_identity_stays_disabled_after_refresh_and_reenable_restores_its_warning() {
    let dir = seeded(
        "INSERT INTO platform_account(id,platform,account_uid,platform_username,created_at)
        VALUES(1,'P','102','Example',1);
        INSERT INTO gallery_account_health(account_id,login_state) VALUES(1,'lapsed');",
    );
    let root = dir.path();
    frame(
        root,
        &[
            "settings",
            MANAGE,
            "visible=登录已失效",
            "label=停用",
            "label=刷新账号状态",
            "visible=已停用",
            "absent=停用",
        ],
        &["panel=Some(Accounts)"],
    );
    assert_eq!(json(root, &["review", "feed"])["unread"], 0);
    frame(
        root,
        &[
            "settings",
            MANAGE,
            "visible=已停用",
            "label=启用",
            "visible=登录已失效",
            "absent=已停用",
        ],
        &["panel=Some(Accounts)"],
    );
    assert_eq!(json(root, &["review", "feed"])["cards"][0]["code"], "A02");
}

const OFFLINE: &[u8] = b"synthetic-offline-grant";
fn bind(root: &Path, uid: u64, bytes: &[u8]) -> (Target, Vault) {
    let target = Target {
        site: "BILIBILI",
        uid,
        port: None,
    };
    let vault = Vault(root.join("r275-authorization.sqlite3"));
    let mut sessions = Sessions::default();
    let now = Instant::now();
    let ticket = sessions.begin(target, now).unwrap();
    sessions
        .accept(
            Grant {
                ticket,
                kind: "Cookie",
                bytes,
            },
            now,
            &vault,
            |_, _| {
                Ok(Identity {
                    uid,
                    read_allowed: true,
                })
            },
        )
        .unwrap();
    (target, vault)
}

#[test]
fn malformed_local_grant_fails_validation_without_promoting_or_erasing_it() {
    let dir = sample();
    let root = dir.path();
    let (target, vault) = bind(root, 82, OFFLINE);
    // Invalid syntax fails before any HTTP request. The fixture never starts a QR session.
    let log = run(
        root,
        &[
            "headless",
            TALL,
            "settings",
            MANAGE,
            "visible=登录 Bilibili",
            "visible=已保存 · 待校验",
            "label=校验",
            "visible=哔哩哔哩返回的数据不符合授权协议",
            "absent=已验证",
            "label=刷新账号状态",
            "visible=已保存 · 待校验",
        ],
    );
    assert!(!log.contains("synthetic-offline-grant"));
    assert!(vault.matches(&target.binding(), OFFLINE).unwrap());
}

#[test]
fn escape_and_cancel_preserve_authorization_until_explicit_confirmation() {
    let dir = sample();
    let root = dir.path();
    let (target, vault) = bind(root, 72, OFFLINE);
    frame(
        root,
        &[
            TALL,
            "settings",
            MANAGE,
            "label=移除授权",
            "visible=移除本机 BILIBILI 账号 72 的授权？",
            "back",
            "absent=确认移除",
            "label=移除授权",
            "label=取消",
            "absent=确认移除",
        ],
        &["panel=Some(Accounts)"],
    );
    assert!(vault.matches(&target.binding(), OFFLINE).unwrap());
    frame(
        root,
        &[
            TALL,
            "settings",
            MANAGE,
            "label=移除授权",
            "label=确认移除",
            "visible=已移除本机授权，远端账号未变更",
            "absent=移除授权",
        ],
        &["panel=Some(Accounts)"],
    );
    frame(
        root,
        &[
            TALL,
            "settings",
            MANAGE,
            "visible=登录 Bilibili",
            "absent=校验",
            "absent=重新登录",
        ],
        &["panel=Some(Accounts)"],
    );
}

#[test]
fn rejected_relogin_for_one_account_preserves_both_previous_bindings() {
    let dir = tempfile::tempdir().unwrap();
    let other = b"second-offline-grant";
    let (a, vault) = bind(dir.path(), 61, OFFLINE);
    let (b, _) = bind(dir.path(), 62, other);
    let mut sessions = Sessions::default();
    let now = Instant::now();
    for (uid, read_allowed) in [(b.uid, true), (a.uid, false)] {
        let ticket = sessions.begin(a, now).unwrap();
        let result = sessions.accept(
            Grant {
                ticket,
                kind: "Cookie",
                bytes: b"replacement",
            },
            now,
            &vault,
            |_, _| Ok(Identity { uid, read_allowed }),
        );
        assert!(result.is_err());
        assert!(vault.matches(&a.binding(), OFFLINE).unwrap());
        assert!(vault.matches(&b.binding(), other).unwrap());
    }
    bind(dir.path(), a.uid, b"renewed");
    assert!(vault.matches(&a.binding(), b"renewed").unwrap());
    assert!(vault.matches(&b.binding(), other).unwrap());
}
