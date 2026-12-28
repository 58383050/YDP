use super::super::artists::{SEARCH, artists};
use super::*;

const ISSUES: &str = "label=异常筛选";
const ONE: &str = "visible=待人工确认 1 位画师";
const TWO: &str = "visible=待人工确认 2 位画师";
const NO_MATCH: &str = "visible=暂无匹配的画师";
const HIDING: &str = "visible=已选总数 1 · 当前筛选内已选 0";

macro_rules! list {
    ($($name:ident, $ea:literal, [$($step:expr),+], $result:literal;)+) => {$(
        #[test]
        fn $name() {
            let dir = artists();
            eprintln!("{}", $ea);
            let last = gui(dir.path(), &["artists",$($step),+]);
            assert!(last.contains($result), "{} {last}", $ea);
        }
    )+};
}

list! {
    editing_outside, "EA-127",
    [SEARCH,"paste=MyAlias","hover=1100,400","idle","visible=Artist 2",HIDING], "panel=Some(Artists)";
    reentry, "EA-1010",
    ["hover=120,180","hover=1050,200","hover=120,180","idle","visible=重置勾选"], "panel=Some(Artists)";
    no_match_selection, "EA-509-02",
    ["click=20,@Artist 2",SEARCH,"paste=zzzz",NO_MATCH,"label=重置筛选","visible=已选 2","visible=Artist 2|Artist 10"], "artist=Studio 01,Artist 2 ";
    no_match_not_empty_library, "EA-509-03",
    [SEARCH,"paste=Disproved",NO_MATCH,"absent=尚未添加画师","label=重置筛选","visible=Artist 5"], "artist=Studio 01 ";
    no_match_counter, "EA-509-04",
    [SEARCH,"paste=absent-artist",NO_MATCH,HIDING,"visible=重置筛选"], "panel=Some(Artists)";
    switch_scope, "EA-568",
    ["click=20,@Artist 2","visible=已选 2","label=Artist 10","visible=已选 1","back"], "page=1/1 count=1 first=42 ";
    retained_multiselect, "EA-662",
    ["click=20,@Artist 2","click=20,@Artist 5","visible=已选 3","absent=跨库全选","absent=全选所有分页"], "panel=Some(Artists)";
}

#[test]
fn alias_and_current_name_find_one_owner() {
    for term in ["MyAlias","Artist 2"] {
        let d = artists();
        let last = gui(d.path(), &["artists",SEARCH,&format!("paste={term}"),
            "visible=Artist 2","absent=Artist 10","label=全选",
            "visible=已选总数 2 · 当前筛选内已选 1"]);
        assert!(last.contains("artist=Studio 01,Artist 2 "), "EA-563 {term} {last}");
    }
}

#[test]
fn search_is_not_a_persistent_filter() {
    let d = artists();
    gui(d.path(), &["artists",SEARCH,"paste=MissingXYZ",NO_MATCH]);
    let last = gui(d.path(), &["artists","visible=Artist 2|Artist 5|Artist 10","visible=已选 1"]);
    assert!(last.contains("panel=Some(Artists)"), "EA-509-05 {last}");
}

fn archive_ids(root: &Path) -> Value {
    json(root, &["review","feed"])["cards"][0]["items"].take()
}

#[test]
fn resolving_one_of_two_accounts_retains_the_owner() {
    let d = artists();
    let root = d.path();
    inject(root, "UPDATE account SET status='pending_archive' WHERE account_uid='7301';");
    gui(root, &["artists",ISSUES,ONE,"visible=Artist 10"]);
    inject(root, "INSERT INTO account(artist_id,platform,account_uid,status)
        VALUES(2,'D','921','pending_archive');");
    let items = archive_ids(root);
    assert_eq!(items.as_array().unwrap().len(), 2, "EA-193");
    let last = gui(root, &["artists",ISSUES,ONE,"absent=待人工确认 2 位画师",
        "absent=新增1位待确认画师","visible=Artist 10"]);
    assert!(last.contains("panel=Some(Artists)"), "EA-191 {last}");
    inject(root, "UPDATE account SET status='pending_archive' WHERE account_uid='73012';");
    let last = gui(root, &["artists",ISSUES,TWO,"visible=Artist 2|Artist 10"]);
    assert!(last.contains("panel=Some(Artists)"), "EA-188 {last}");
    for item in items.as_array().unwrap() {
        let id = item["id"].to_string();
        assert_eq!(json(root,&["review","archive",&id,"reject"])["status"],"active","EA-172");
        let after = archive_ids(root);
        assert!(!after.as_array().unwrap().iter().any(|r| r["id"] == item["id"]), "EA-172");
        if item == &items[0] {
            let remaining = after.as_array().unwrap();
            assert_eq!(remaining.len(), 2, "EA-193 {after}");
            assert_eq!(items[1]["artistId"], 2, "EA-193");
            assert!(remaining.contains(&items[1]), "EA-193 {after}");
            assert!(remaining.iter().any(|r| r["uid"] == "73012" && r["artistId"] == 3),
                "EA-193 {after}");
            gui(root, &["artists", ISSUES, TWO, "visible=Artist 2|Artist 10"]);
        }
    }
    let last = gui(root, &["artists",ISSUES,ONE,"visible=Artist 2","absent=Artist 10"]);
    assert!(last.contains("artist=Studio 01 "), "EA-190 {last}");
    assert_eq!(archive_ids(root)[0]["uid"],"73012","EA-190");
}

#[test]
fn binding_is_explicit_and_scoped_to_the_chosen_uid() {
    let d = seeded(CANDIDATE);
    let root = d.path();
    let before = json(root, &["review","feed"]);
    let last = gui(root, &[BELL,"visible=701","visible=确认关联","visible=拒绝关联","back"]);
    assert!(last.contains("panel=None"), "EA-540 {last}");
    assert_eq!(json(root, &["review","feed"]), before, "EA-540");
    let receipt = json(root, &["review","binding","12","confirm"]);
    assert_eq!(receipt["artistId"], 1, "EA-489-01");
    assert_eq!(receipt["status"], "confirmed", "EA-489-01");
    assert!(receipt["accountId"].is_number(), "EA-489-01");
    for (query,expected) in [("paste=P/701","visible=已选总数 1 · 当前筛选内已选 1"),
        ("paste=P/70",NO_MATCH),("paste=D/701",NO_MATCH)] {
        let last = gui(root, &["artists",SEARCH,query,expected]);
        assert!(last.contains("artist=Studio 01 "), "EA-489-02 {query} {last}");
    }
}

#[test]
fn second_classified_account_does_not_replace_manual_binding() {
    let d = seeded("INSERT INTO account(artist_id,platform,account_uid,binding_origin)
        VALUES(1,'Y','880','manual');
        INSERT INTO binding_candidate(id,artist_id,platform,account_uid,display_name)
        VALUES(19,1,'Y','881','Second');");
    let root = d.path();
    let before = json(root,&["review","feed"]);
    run(root,&["storage","export","before.db"]);
    for _ in 0..2 {
        let refused = command(root, &["review","binding","19","confirm"]);
        assert!(!refused.status.success(), "EA-551");
        let error = String::from_utf8_lossy(&refused.stderr);
        assert!(error.contains("同站身份冲突") && !error.contains("candidate_not_found"),
            "EA-LAT-ACCT-04 {error}");
        assert_eq!(json(root,&["review","feed"]), before, "EA-LAT-ACCT-04");
    }
    run(root,&["storage","export","after.db"]);
    assert_eq!(json(root,&["storage","inspect","before.db","after.db"])["differences"],
        json!({}), "EA-LAT-M02-02");
    let last = gui(root, &["artists",SEARCH,"paste=Y/880",
        "visible=已选总数 1 · 当前筛选内已选 1"]);
    assert!(last.contains("artist=Studio 01 "), "EA-LAT-M02-02 {last}");
}
