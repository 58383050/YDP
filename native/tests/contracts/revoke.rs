use super::*;

const MANAGE: &str = "label=平台账号管理";
const OPEN: &str = "label=移除授权";
const CONFIRM: &str = "label=确认移除";
const TALL: &str = "viewport=1200x1600";

fn library() -> TempDir {
    seeded(
        "INSERT INTO platform_account(id,platform,account_uid,platform_username,created_at)
        VALUES(1,'P','72','Primary',1),(2,'D','72','Peer',1),(3,'P','73','Other',1);
        INSERT INTO gallery_account_health(account_id,login_state) VALUES(2,'valid'),(3,'lapsed');
        INSERT INTO platform_credential VALUES(1,'synthetic-primary','iv',1),
            (2,'synthetic-peer','iv',1),(3,'synthetic-other','iv',1);
        INSERT INTO port_account(port,saved_account_id) VALUES(7911,1),(7912,1),(7913,2),(7914,3);
        INSERT INTO port_account(port,account_uid,username,cipher,iv)
            VALUES(7915,'72','Y user','synthetic-y','iv');",
    )
}

// Inspect the published SQLite snapshot, never the live writer's connection.
fn check(root: &Path, removed: bool) {
    run(root, &["storage", "backup", "state.db"]);
    let db = Connection::open_with_flags(
        root.join("state.db"),
        rusqlite::OpenFlags::SQLITE_OPEN_READ_ONLY,
    )
    .unwrap();
    let list = |sql: &str| db.query_row(sql, [], |r| r.get::<_, String>(0)).unwrap();
    assert_eq!(
        list("SELECT group_concat(status,',' ORDER BY id) FROM platform_account"),
        if removed {
            "disabled,active,active"
        } else {
            "active,active,active"
        }
    );
    assert_eq!(
        list("SELECT group_concat(cipher,',' ORDER BY account_id) FROM platform_credential"),
        if removed {
            "synthetic-peer,synthetic-other"
        } else {
            "synthetic-primary,synthetic-peer,synthetic-other"
        }
    );
    assert_eq!(
        list("SELECT group_concat(port || ':' || coalesce(saved_account_id, 'Y/' || account_uid, '?'),
             ',' ORDER BY port) FROM port_account"),
        if removed {
            "7913:2,7914:3,7915:Y/72"
        } else {
            "7911:1,7912:1,7913:2,7914:3,7915:Y/72"
        }
    );
}

#[test]
fn cancelling_platform_revocation_preserves_all_account_and_port_bindings() {
    let d = library();
    frame(
        d.path(),
        &[
            TALL,
            "settings",
            MANAGE,
            OPEN,
            "visible=移除本机 P 账号 72 的授权？",
            "label=取消",
            "absent=确认移除",
            OPEN,
            "back",
            "absent=确认移除",
        ],
        &["panel=Some(Accounts)"],
    );
    check(d.path(), false);
}

#[test]
fn confirming_revocation_clears_only_bound_ports_and_keeps_the_library() {
    let d = library();
    frame(
        d.path(),
        &[
            TALL,
            "settings",
            MANAGE,
            OPEN,
            CONFIRM,
            "visible=已移除本机授权，远端账号未变更",
            "absent=移除授权",
        ],
        &["panel=Some(Accounts)"],
    );
    frame(d.path(), &[], &["first=1 ", "count=40 "]);
    check(d.path(), true);
}

#[test]
fn revoked_platform_account_stays_disabled_after_refresh_and_reopening() {
    let d = library();
    frame(
        d.path(),
        &[TALL, "settings", MANAGE, OPEN, CONFIRM],
        &["panel=Some(Accounts)"],
    );
    frame(
        d.path(),
        &[
            TALL,
            "settings",
            MANAGE,
            "label=刷新账号状态",
            "visible=已停用",
            "absent=移除授权",
            "visible=登录已失效",
        ],
        &["panel=Some(Accounts)"],
    );
    check(d.path(), true);
}

#[test]
fn failed_credential_removal_rolls_back_status_and_port_unbinding() {
    let d = library();
    inject(
        d.path(),
        "CREATE TRIGGER simulated_failure BEFORE DELETE ON platform_credential
        BEGIN SELECT RAISE(ABORT,'fixture write refused'); END;",
    );
    frame(
        d.path(),
        &[TALL, "settings", MANAGE, OPEN, CONFIRM, "visible=移除授权"],
        &["panel=Some(Accounts)"],
    );
    check(d.path(), false);
}
