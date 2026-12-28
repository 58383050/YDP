use super::artists::{SEARCH, artists};
use super::filtered_counts::selected;
use super::*;
use serde_json::json;

const RESET: &str = "label=重置筛选";
const ISSUES: &str = "label=异常筛选";
const ZERO: &str = "visible=已选总数 1 · 当前筛选内已选 0";
const EMPTY: &str = "visible=暂无匹配的画师";
const UID: &str = "paste=P/7301";
const NORTH: &str = "visible=Artist 10";
const SOUTH: &str = "visible=Artist 2";
const OTHER: &str = "absent=其他来源";

macro_rules! lookup {
    (@fixture) => { artists() };
    (@fixture $factory:path) => { $factory() };
    ($($name:ident, $ea:literal, $($factory:path,)? [$($step:expr),+];)+) => {$(
        #[test]
        fn $name() {
            let d = lookup!(@fixture $($factory)?);
            let root = d.path();
            inject(root, "INSERT INTO account(artist_id,platform,account_uid) VALUES
                (2,'P','7333'),(2,'Y','73012'),(2,'D','7301'),(3,'P','7000');
                UPDATE account SET status='archived' WHERE account_uid='7000';
                UPDATE account SET status='pending_archive' WHERE account_uid='7333';
                INSERT INTO artist_name(artist_id,name,kind) VALUES
                (2,'Northern','former'),(3,'Northern','alias');");
            let snapshot = || {
                let db = Connection::open(root.join("sample.db")).unwrap();
                let mut q = db.prepare("SELECT artist_id,platform,account_uid,status
                    FROM account ORDER BY id").unwrap();
                q.query_map([], |r| Ok((r.get::<_,i64>(0)?, r.get::<_,String>(1)?,
                    r.get::<_,String>(2)?, r.get::<_,String>(3)?)))
                    .unwrap().collect::<rusqlite::Result<Vec<_>>>().unwrap()
            };
            let before = snapshot();
            let actions = ["theme","next","artists",$($step),+,"url="];
            eprintln!("{} {actions:?}", $ea);
            let last = gui(root, &actions);
            assert!(last.contains("page=2/4 count=40 first=44 ") && last.contains("panel=Some(Artists)"), "{} {last}", $ea);
            assert_eq!(snapshot(), before, "{}", $ea);
            selected(&d, &[1]);
            assert_eq!(json(root, &["review","diagnostics"])["tasks"],json!([]),"{}", $ea);
        }
    )+};
}

lookup! {
    no_guessed_home, "EA-3-02", [SEARCH,"paste=https://example.invalid/users/7301","label=搜索",EMPTY];
    verified_lookup_read_only, "EA-3-03", [SEARCH,"paste=https://www.pixiv.net/users/7301","label=搜索",NORTH,"absent=Artist 2"];
    no_background_fetch, "EA-3-04", [SEARCH,UID,NORTH,"label=缺失来源","visible=暂无到期提醒"];
    no_implicit_localization, "EA-195", [ISSUES,"visible=待人工确认 1 位画师",NORTH,ZERO,"absent=保留账号"];
    core_sites_only, "EA-465-01", [SEARCH,UID,NORTH,OTHER];
    no_fake_optional_site, "EA-465-02", [SEARCH,"paste=P/73012",SOUTH,OTHER,"absent=G"];
    hover_without_open, "EA-465-03", [SEARCH,UID,NORTH,"hover=180,210","idle",OTHER,ZERO];
    archived_not_addressable, "EA-500-02", [SEARCH,"paste=P/7000",EMPTY,RESET,SEARCH,"paste=P/73012",SOUTH];
    clear_hidden_owner, "EA-501-02", [SEARCH,UID,NORTH,RESET,SEARCH,"paste=MyAlias",SOUTH,"absent=Artist 10",OTHER];
    shared_alias_keeps_both, "EA-505-01", [SEARCH,"paste=Northern","visible=Artist 2|Artist 10",ZERO];
    exclude_falsified, "EA-505-02", [SEARCH,"paste=Disproved",EMPTY,RESET,SEARCH,"paste=MyAlias",SOUTH];
    dark_candidates, "EA-505-04", [SEARCH,"paste=Northern","visible=Artist 2|Artist 10",ZERO,"absent=自动合并"];
    toolbar_returns, "EA-506-01", super::range_selection::long_list,
        [SEARCH,"paste=Batch","label=用户名","visible=Batch 005","hover=200,450",
         "scroll=-850","absent=Batch 005","absent=文件夹修改日期",
         "scroll=1200","scroll=1200","visible=Batch 005","visible=文件夹修改日期",
         RESET,"visible=画师名 / 别名 / UID","visible=文件夹修改日期"];
    issue_owner_reachable, "EA-507-03", [ISSUES,NORTH,"visible=待人工确认 1 位画师","label=缺失来源","visible=暂无到期提醒"];
    same_site_distinct_ids, "EA-508-01", [SEARCH,UID,NORTH,RESET,SEARCH,"paste=P/7333",NORTH,"absent=Artist 2"];
    multiple_sites_one_issue, "EA-508-03", [SEARCH,"paste=D/7301",NORTH,ISSUES,NORTH,"visible=待人工确认 1 位画师"];
    platform_scoped, "EA-508-04", [SEARCH,"paste=Y/73012",NORTH,"absent=Artist 2",RESET,SEARCH,"paste=P/73012",SOUTH,"absent=Artist 10"];
    sort_preserves_selection, "EA-508-05", [SEARCH,"paste=Northern","label=文件夹修改日期",ZERO,"label=用户名","visible=Artist 2|Artist 10"];
    hover_not_solo, "EA-511-04", [SEARCH,UID,NORTH,"hover=170,205","idle",ZERO,RESET,"visible=已选 1"];
    alias_history, "EA-564", [SEARCH,"paste=nOrThErN","visible=Artist 2|Artist 10",RESET,SEARCH,"paste=Disproved",EMPTY];
    no_shortlink_impersonation, "EA-LAT-SHORTLINK", [SEARCH,"paste=https://pixiv.me.example.invalid/users/7301","label=搜索",EMPTY];
}

const ADD: &str =
    "INSERT INTO binding_candidate(id,artist_id,platform,account_uid,display_name,evidence)
    VALUES(17,1,'P','812','Orchid','[]'),(18,1,'P','813','Orchid','[]');";
const GROUP: &str = "INSERT INTO society(id,name,source_url,status)
    VALUES(7,'Orchid','https://example.invalid/group','confirmed');
    INSERT INTO society_account(society_id,platform,account_uid) VALUES(7,'P','711');
    INSERT INTO society_relation(society_id,artist_id,kind) VALUES(7,1,'verified_member');";

#[test]
fn consecutive_same_name_additions_follow_the_saved_import_preference() {
    for only in [false, true] {
        let d = artists();
        let root = d.path();
        inject(root, ADD);
        inject(root, GROUP);
        inject(
            root,
            &format!(
                "INSERT INTO artist_selection VALUES(3);
            INSERT INTO ui_pref(key,value) VALUES('import_select_only_new_artist','{only}');"
            ),
        );
        let mut created = Vec::new();
        for (candidate, uid) in [("17", "812"), ("18", "813")] {
            let out = json(root, &["review", "binding", candidate, "split"]);
            assert!(out["accountId"].is_number(), "EA-513-01");
            let id = out["artistId"]
                .as_i64()
                .expect("EA-513-02 missing identity");
            assert!(
                !created.contains(&id) && ![1, 2, 3, 4].contains(&id),
                "EA-513-02"
            );
            created.push(id);
            let expected = if only { vec![id] } else { vec![1, 3] };
            selected(&d, &expected);
            let last = gui(
                root,
                &[
                    "artists",
                    SEARCH,
                    &format!("paste=P/{uid}"),
                    "visible=Orchid",
                    "absent=所属社团",
                    "absent=社团成员",
                    if only {
                        "visible=已选总数 1 · 当前筛选内已选 1"
                    } else {
                        ZERO_MULTI
                    },
                ],
            );
            assert!(last.contains("panel=Some(Artists)"), "EA-480-01 {last}");
            if only {
                assert!(last.contains("artist=Orchid "), "EA-640 {last}");
            }
            assert!(
                !command(root, &["review", "binding", candidate, "split"])
                    .status
                    .success(),
                "EA-513-05"
            );
            selected(&d, &expected);
        }
        let db = Connection::open(root.join("sample.db")).unwrap();
        let owners = db
            .query_row(
                "SELECT group_concat(artist_id,',' ORDER BY account_uid)
            FROM account WHERE platform='P' AND account_uid IN ('812','813')",
                [],
                |r| r.get::<_, String>(0),
            )
            .unwrap();
        assert_eq!(
            owners,
            format!("{},{}", created[0], created[1]),
            "EA-513-02"
        );
        let membership: (i64, i64, String) = db
            .query_row(
                "SELECT society_id,artist_id,kind
            FROM society_relation WHERE society_id=7",
                [],
                |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)),
            )
            .unwrap();
        assert_eq!(membership, (7, 1, "verified_member".into()), "EA-512-03");
        assert_eq!(
            db.query_row("SELECT count(*) FROM society_relation", [], |r| r
                .get::<_, i64>(0))
                .unwrap(),
            1,
            "EA-477-04"
        );
    }
}
const ZERO_MULTI: &str = "visible=已选总数 2 · 当前筛选内已选 0";

#[test]
fn reserved_society_uid_rejects_creation_before_exclusive_selection() {
    let d = seeded(GROUP);
    inject(d.path(), ADD);
    inject(
        d.path(),
        "UPDATE society_account SET account_uid='812';
        INSERT INTO ui_pref(key,value) VALUES('import_select_only_new_artist','true');",
    );
    assert!(
        !command(d.path(), &["review", "binding", "17", "split"])
            .status
            .success(),
        "EA-512-03"
    );
    selected(&d, &[1]);
    let last = gui(d.path(), &["artists", SEARCH, "paste=P/812", EMPTY]);
    assert!(last.contains("artist=Studio 01 "), "EA-513-05 {last}");
}
