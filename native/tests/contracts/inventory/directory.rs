use super::*;
use super::super::artists::{SEARCH, dated_artists};

// Studio 01 remains in the navigation bar. The filtered selection count below
// excludes that sole selected artist from the results even when all three others match.
const EMPTY: &str = "暂无匹配的画师";
const ALL: &str = "visible=Artist 2|Artist 5|Artist 10|Studio 01";
const DATE: &str = "visible=Artist 10|Artist 2|Artist 5|Studio 01";
const RESET: &str = "label=重置筛选";

// One active artist on page two. Both account namespaces own 7301.
// A false alias, an old name and an alias shared across two rows are distinct.
fn search(ea: &str, query: &str, hit: &str, miss: &str) {
    let dir = dated_artists();
    let root = dir.path();
    inject(root, "INSERT INTO account(artist_id,platform,account_uid) VALUES(4,'D','7301');
        INSERT INTO artist_name(artist_id,name,kind) VALUES
        (2,'冰MiNg猫','alias'),(4,'OceanBlue','former'),
        (2,'A shared','alias'),(4,'Z shared','alias');");
    let before = json(root, &["review","feed"]);
    let term = format!("paste={query}");
    let positive = format!("visible={hit}");
    let negative = format!("absent={miss}");
    let last = gui(root, &[
        "next","artists",ALL,SEARCH,&term,&positive,&negative,
        "visible=已选总数 1 · 当前筛选内已选 0",RESET,ALL,
        "label=文件夹修改日期",DATE,SEARCH,"paste=ShArEd",
        "visible=Artist 10|Artist 5","absent=Artist 2","label=用户名",
        "visible=Artist 5|Artist 10","absent=Artist 2",RESET,ALL,
        SEARCH,"paste=Disproved","visible=暂无匹配的画师","absent=Artist 5",
        RESET,ALL,"visible=已选 1",SEARCH,"paste=MyAlias","visible=Artist 2",
        "label=异常筛选","visible=待人工确认 0 位画师","absent=Artist 2",
        "label=异常筛选","visible=Artist 2","absent=Artist 10",
        "absent=待人工确认 0 位画师","back","url="
    ]);
    assert!(last.contains("artist=Studio 01 "), "{ea} {query} {last}");
    assert!(last.contains("page=2/4 count=40 first=44 "), "{ea} {query} {last}");
    assert_eq!(json(root, &["review","feed"]), before, "{ea}");
    let reopened = gui(root, &["artists",ALL,"visible=已选 1",SEARCH,
        "paste=P/7301","visible=Artist 10","absent=Artist 5","absent=Artist 2"]);
    assert!(reopened.contains("artist=Studio 01 "), "{ea} {reopened}");
}

macro_rules! queries {
    ($($name:ident, $ea:literal, $term:literal, $hit:expr, $miss:expr;)+) => {$(
        #[test]
        fn $name() {
            eprintln!("{}", $ea);
            search($ea, $term, $hit, $miss);
        }
    )+};
}

queries! {
    stable_order, "EA-346-01", "Artist", "Artist 2|Artist 5|Artist 10", EMPTY;
    natural_pair, "EA-346-02", "shared", "Artist 5|Artist 10", "Artist 2";
    keep_nonparticipants, "EA-347-03", "Artist 5", "Artist 5", "Artist 2";
    local_scope, "EA-348-01", "Alias", "Artist 2", "Artist 10";
    relative_order, "EA-349-02", "aRtIs", "Artist 2|Artist 5|Artist 10", EMPTY;
    exclude_falsified, "EA-351-02", "sProV", EMPTY, "Artist 5";
    qualified_owner, "EA-351-04", "D/7301", "Artist 5", "Artist 10";
    interior_match, "EA-352-01", "yAli", "Artist 2", "Artist 5";
    exact_only, "EA-352-03", "P/730", EMPTY, "Artist 10";
    list_name, "EA-352-04", "ist 10", "Artist 10", "Artist 2";
    latin_case, "EA-353-04", "aRTist 2", "Artist 2", "Artist 5";
    authorized_alias, "EA-354-02", "冰mINg", "Artist 10", "Artist 2";
    literal_fragment, "EA-355-02", "InG猫", "Artist 10", "Artist 5";
    no_uid_suffix, "EA-355-03", "3012", EMPTY, "Artist 2";
    clear_preserves_list, "EA-356-02", "NotRegistered", EMPTY, "Artist 5";
    list_empty_state, "EA-356-05", "Unlisted", EMPTY, "Artist 10";
    exact_platform, "EA-358-05", "p/73012", "Artist 2", "Artist 10";
    no_other_owner, "EA-360-05", "Y/7301", EMPTY, "Artist 5";
    contiguous_only, "EA-361-06", "Art 10", EMPTY, "Artist 10";
    existing_fields, "EA-362-06", "OcEaN", "Artist 5", "Artist 2";
    unchanged_lookup, "EA-363-04", "d/73012", EMPTY, "Artist 2";
    no_source_or, "EA-364-03", "p/7301", "Artist 10", "Artist 5";
    keep_valid_binding, "EA-364-04", "P/73012", "Artist 2", "Artist 5";
    no_token_join, "EA-365-02", "Ocean Blue", EMPTY, "Artist 5";
    no_approximation, "EA-365-04", "P/73010", EMPTY, "Artist 10";
    unchanged_sort, "EA-389-02", "HaReD", "Artist 5|Artist 10", "Artist 2";
    ordered_after_reset, "EA-390-03", "ist", "Artist 2|Artist 5|Artist 10", EMPTY;
    existing_sequence, "EA-394-03", "rTiSt", "Artist 2|Artist 5|Artist 10", EMPTY;
    false_name_excluded, "EA-474-03", "disPROVED", EMPTY, "Artist 5";
    no_false_partial, "EA-498-03", "proved", EMPTY, "Artist 5";
    filter_only, "EA-513-03", "MyAlias", "Artist 2", "Artist 10";
}
