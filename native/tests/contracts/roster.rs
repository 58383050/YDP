use super::artists::{SEARCH, artists};
use super::filtered_counts::selected;
use super::*;

const RESET: &str = "label=重置筛选";
const NORTH: &str = "visible=Artist 10";
const SOUTH: &str = "visible=Artist 2";
const BOTH: &str = "visible=Artist 2|Artist 10";
const NONE: &str = "visible=暂无匹配的画师";
const FIRST: &str = "paste=G/8100";
const LAST: &str = "paste=G/8123";
const PEER: &str = "paste=G/81001";
const CROSS: &str = "paste=R34/8100";
const ZERO: &str = "visible=已选总数 1 · 当前筛选内已选 0";
const NARROW: &str = "viewport=850x900";
const WIDE: &str = "viewport=1500x960";
const ISSUE: &str = "label=异常筛选";
const COUNT: &str = "visible=待人工确认 1 位画师";
const ONE: &str = "absent=Artist 2";
const TWO: &str = "absent=Artist 10";
const DATE: &str = "label=文件夹修改日期";
const NAME: &str = "label=用户名";
const BADGE: &str = "visible=Y +1";
const MISS: &str = "label=缺失来源";

fn roster() -> TempDir {
    let d = artists();
    inject(d.path(), "WITH RECURSIVE ids(n) AS (
        VALUES(8100) UNION ALL SELECT n+1 FROM ids WHERE n<8123)
        INSERT INTO account(artist_id,platform,account_uid)
        SELECT 2,'G',cast(n AS TEXT) FROM ids;
        INSERT INTO account(artist_id,platform,account_uid,status) VALUES
        (3,'G','81001','pending_archive'),(3,'R34','8100','active'),
        (2,'G','8199','archived'),(2,'D','81001','active'),
        (3,'Y','8123','active'),(2,'P','7333','active');
        INSERT INTO artist_name(artist_id,name,kind) VALUES
        (2,'Shared','former'),(3,'Shared','alias');
        UPDATE crawl_work SET initial_site=1,released_at=83 WHERE work_id=42;");
    d
}

fn exercise(ea: &str, steps: &[&str]) {
    let d = roster();
    let root = d.path();
    let feed = || {
        let feed = json(root, &["review","feed"]);
        feed["cards"].as_array().unwrap().iter().find(|c| c["code"] == "A03")
            .unwrap().clone()
    };
    let before = feed();
    assert_eq!(before["items"][0]["uid"], "81001", "{ea}");
    assert_eq!(before["items"][0]["artistId"], 3, "{ea}");
    let snapshot = || {
        let db = Connection::open(root.join("sample.db")).unwrap();
        db.query_row("SELECT json_group_array(json_array(artist_id,platform,account_uid,status)
            ORDER BY id) FROM account", [], |r| r.get::<_,String>(0)).unwrap()
    };
    let accounts = snapshot();
    let mut actions = vec!["next","artists",SEARCH,FIRST,NORTH,ONE,BADGE,ZERO];
    actions.extend_from_slice(steps);
    actions.extend([RESET,SEARCH,"paste=G/8199",NONE,"url="]);
    eprintln!("{ea} {actions:?}");
    let last = gui(root, &actions);
    assert!(last.contains("panel=Some(Artists)"), "{ea} {last}");
    assert!(last.contains("page=2/4 count=40 first=44 "), "{ea} {last}");
    assert_eq!(feed(), before, "{ea}");
    assert_eq!(snapshot(), accounts, "{ea}");
    selected(&d, &[1]);
}

macro_rules! lookups {
    ($($case:ident, $ea:literal, [$($step:expr),+];)+) => {$(
        #[test]
        fn $case() {
            exercise($ea, &[$($step),+]);
        }
    )+};
}

// Reachability via public search, never proof of a popover or button layout.
lookups! {
    last_of_many, "EA-466-01", [RESET,SEARCH,LAST,NORTH,ONE,BADGE];
    main_accounts, "EA-466-02", [RESET,SEARCH,"paste=P/7333",NORTH,RESET,SEARCH,"paste=P/7301",NORTH];
    narrow_last, "EA-466-03", [NARROW,RESET,SEARCH,LAST,NORTH,ONE,ZERO];
    sources_reachable, "EA-467-02", [RESET,SEARCH,"paste=G/8112",NORTH,RESET,SEARCH,CROSS,SOUTH,TWO];
    valid_only, "EA-467-03", [RESET,SEARCH,"paste=K/8100",NONE,RESET,SEARCH,PEER,SOUTH];
    viewport_owner, "EA-468-02", [NARROW,NORTH,BADGE,MISS,NORTH,WIDE,NORTH,ZERO];
    dismiss_panel, "EA-469-03", ["back","artists",RESET,SEARCH,FIRST,NORTH,ONE,ZERO];
    replace_owner, "EA-470-01", [RESET,SEARCH,PEER,SOUTH,TWO,RESET,SEARCH,FIRST,NORTH,ONE];
    peer_issue, "EA-470-02", [ISSUE,COUNT,SOUTH,TWO,"absent=Y +1",RESET,SEARCH,CROSS,SOUTH,TWO];
    committed_only, "EA-500-03", [RESET,SEARCH,"paste=8100",BOTH,BADGE,ISSUE,SOUTH,TWO,COUNT];
    no_rebinding, "EA-500-04", [RESET,SEARCH,"paste=D/81001",NORTH,ONE,RESET,SEARCH,PEER,SOUTH,TWO];
    filter_removes_owner, "EA-501-01", [RESET,SEARCH,"paste=MyAlias",SOUTH,TWO,"absent=Y +1"];
    sorting_scope, "EA-501-03", [DATE,NORTH,BADGE,NAME,RESET,SEARCH,"paste=Shared",BOTH,ZERO];
    return_after_filter, "EA-501-04", [ISSUE,COUNT,SOUTH,TWO,RESET,SEARCH,FIRST,NORTH,ONE];
    main_and_extra, "EA-508-02", [RESET,SEARCH,"paste=Y/8123",SOUTH,TWO,RESET,SEARCH,LAST,NORTH,ONE];
    no_hover_action, "EA-LAT-ACCT-05", ["hover=180,210","idle",NORTH,ZERO,ISSUE,SOUTH,COUNT];
}

#[test]
fn new_site_filter_does_not_add_an_owner_or_consume_the_badge() {
    exercise("new-site-banner", &["label=有新站图", NORTH, ONE, BADGE, ZERO,
        RESET, ISSUE, SOUTH, TWO, RESET, SEARCH, LAST, NORTH, BADGE, ZERO]);
}

macro_rules! archive_changes {
    ($($case:ident, $ea:literal, $action:literal, $state:literal, $owner:expr;)+) => {$(
        #[test]
        fn $case() {
            let d = roster();
            let root = d.path();
            let before = json(root, &["review","feed"]);
            let group = before["cards"].as_array().unwrap().iter()
                .find(|c| c["code"] == "A03").unwrap();
            let id = group["items"][0]["id"].as_i64().unwrap().to_string();
            let read = |expected| {
                let last = gui(root, &["artists", SEARCH, PEER, expected, TWO, RESET,
                    SEARCH, CROSS, SOUTH, TWO, RESET, SEARCH, FIRST, NORTH, ONE, BADGE, ZERO]);
                assert!(last.contains("panel=Some(Artists)"), "{} {last}", $ea);
                selected(&d, &[1]);
            };
            read(SOUTH);
            let out = json(root, &["review","archive",&id,$action]);
            assert_eq!(out["status"], $state, "{}", $ea);
            read($owner);
            let opposite = if $action == "confirm" { "reject" } else { "confirm" };
            assert!(!command(root, &["review","archive",&id,opposite]).status.success(), "{}", $ea);
            read($owner);
            let last = gui(root, &["artists", ISSUE, "visible=待人工确认 0 位画师", NONE]);
            assert!(last.contains("panel=Some(Artists)"), "{} {last}", $ea);
        }
    )+};
}

archive_changes! {
    removed_account, "EA-500-01", "confirm", "archived", NONE;
    committed_state, "EA-500-04", "reject", "active", SOUTH;
}

macro_rules! names {
    ($($case:ident, $ea:literal, $width:expr, $query:literal;)+) => {$(
        #[test]
        fn $case() {
            let d = roster();
            let root = d.path();
            let prefix = "长名称同名前缀".repeat(12);
            let north = format!("{prefix}NorthEnd");
            let south = format!("{prefix}SouthEnd");
            inject(root, &format!("UPDATE artist_name SET name='{north}'
                WHERE artist_id=2 AND kind='current';
                UPDATE artist_name SET name='{south}'
                WHERE artist_id=3 AND kind='current';"));
            let last = gui(root, &[$width, "artists", SEARCH, $query, BADGE, ZERO,
                RESET, SEARCH, "paste=SouthEnd", "absent=Y +1", ZERO,
                RESET, SEARCH, "paste=NorthEnd", BADGE, ZERO, "url="]);
            assert!(last.contains("panel=Some(Artists)"), "{} {last}", $ea);
            let db = Connection::open(root.join("sample.db")).unwrap();
            for (owner, name) in [(2,north),(3,south)] {
                let stored: String = db.query_row("SELECT name FROM artist_name
                    WHERE artist_id=? AND kind='current'", [owner], |r| r.get(0)).unwrap();
                assert_eq!(stored, name, "{}", $ea);
            }
            selected(&d, &[1]);
        }
    )+};
}

names! {
    suffix_search, "EA-507-01", NARROW, "paste=northend";
    full_value, "EA-507-02", WIDE, "paste=G/8123";
    same_prefix, "EA-507-04", NARROW, "paste=P/7301";
    history_independent, "EA-LAT-ACCT-02", WIDE, "paste=Shared";
}

// tests/integration/waterfall/new-site-banner-contract.test.mjs
// docs/new-site-banner-selection-and-split-diagnostics-20261225.md
#[test]
fn mixed_release_counts_and_ack_exclude_rediscovery_and_other_owners() {
    let d = seeded("INSERT INTO artist(id,status) VALUES(2,'confirmed');
        INSERT INTO artist_name(artist_id,name,kind) VALUES(2,'Second','current');
        INSERT INTO crawl_work(round_id,source,work_id,artist_id,created_at,
            release_state,initial_site,released_at) VALUES(1,'D',45,1,1,'released',1,98);
        UPDATE crawl_work SET initial_site=1,released_at=90 WHERE work_id=46;
        UPDATE crawl_work SET initial_site=1,released_at=92,artist_id=2 WHERE work_id=47;
        UPDATE crawl_work SET initial_site=1,released_at=99,release_state='gate_pending'
            WHERE work_id=161;");
    let root = d.path();
    frame(root, &["next","visible=新站（Y）刚入流 1 张作品","label=只看新站"],
        &["count=1 first=46 "]);
    frame(root, &["next","label=显示全部","absent=只看新站"], &["page=2/4 "]);
    frame(root, &["next","absent=只看新站","artists","label=有新站图",
        "visible=Second","visible=Y +1",ZERO,"absent=D +1"], &["artist=Studio 01 "]);
    selected(&d, &[1]);
}
