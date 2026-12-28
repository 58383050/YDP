use super::artists::{SEARCH, artists};
use super::*;

fn result(dir: &TempDir, term: &str, expected: &str) {
    frame(
        dir.path(),
        &[
            "next",
            "artists",
            SEARCH,
            &format!("paste={term}"),
            "label=搜索",
            &format!("visible={expected}"),
            "visible=已选总数 1 · 当前筛选内已选 0",
            "label=重置筛选",
            "visible=已选 1",
            "back",
        ],
        &["page=2/4 count=40 first=44 ", "artist=Studio 01 "],
    );
}

const EMPTY: &str = "暂无匹配的画师";

// tests/unit/web/panel-header-and-candidates-ux.test.mjs
#[test]
fn artist_drawer_has_no_local_import_action_through_search_reset_and_theme_change() {
    for (term, owner) in [
        ("MyAlias", "Artist 2"),
        ("uid7301", "Artist 10"),
        ("yid43", "Artist 5"),
        ("https://pixiv.net/users/73012", "Artist 2"),
    ] {
        let d = artists();
        let names = ["Artist 2", "Artist 5", "Artist 10"];
        let checks = names.map(|name| {
            let condition = if name == owner { "unique" } else { "absent" };
            format!("{condition}={name}")
        });
        frame(d.path(), &[
            "theme", "next", "artists", "visible=画师名 / 别名 / UID",
            "absent=导入本地目录", SEARCH, &format!("paste={term}"), "label=搜索",
            &checks[0], &checks[1], &checks[2], "visible=已选总数 1 · 当前筛选内已选 0",
            "absent=导入本地目录", "label=重置筛选", "visible=已选 1",
            "visible=Artist 2", "visible=Artist 5", "visible=Artist 10", "visible=Studio 01",
            SEARCH, "paste=unmatched-b46", "label=搜索", "visible=暂无匹配的画师",
            "absent=Artist 2", "absent=Artist 5", "absent=Artist 10","visible=已选总数 1 · 当前筛选内已选 0",
            "label=重置筛选",
            "absent=导入本地目录", "back",
        ], &["page=2/4 count=40 first=44 ", "artist=Studio 01 "]);
    }
}

#[test]
fn former_name_matches_an_interior_latin_fragment_without_renaming_the_row() {
    let dir = artists();
    inject(
        dir.path(),
        "INSERT INTO artist_name(artist_id,name,kind) VALUES(4,'NewOceanBlue','former');",
    );
    result(&dir, "oCeAn", "Artist 5");
}

#[test]
fn a_shared_alias_finds_two_separate_artists_in_natural_order() {
    let dir = artists();
    inject(
        dir.path(),
        "INSERT INTO artist_name(artist_id,name,kind) VALUES(2,'MyAlias','alias');",
    );
    result(&dir, "mYal", "Artist 2|Artist 10");
}

#[test]
fn chinese_substring_search_keeps_the_display_name() {
    let dir = artists();
    inject(
        dir.path(),
        "UPDATE artist_name SET name='冰芒工作室' WHERE artist_id=2;",
    );
    result(&dir, "芒工", "冰芒工作室");
}

#[test]
fn exact_uid_does_not_match_an_account_with_a_longer_suffix() {
    let dir = artists();
    frame(
        dir.path(),
        &[
            "artists",
            SEARCH,
            "paste=UID7301",
            "label=搜索",
            "visible=Artist 10",
            "absent=Artist 2",
            "absent=Artist 5",
        ],
        &["artist=Studio 01 "],
    );
}

#[test]
fn a_profile_url_resolves_the_exact_account_even_with_a_locale_and_query() {
    result(
        &artists(),
        "https://www.pixiv.net/en/users/73012?ref=test",
        "Artist 2",
    );
}

#[test]
fn archived_accounts_are_excluded_from_both_uid_and_profile_queries() {
    let dir = artists();
    inject(
        dir.path(),
        "UPDATE account SET status='archived' WHERE account_uid='7301';",
    );
    result(&dir, "uid7301", EMPTY);
    result(&dir, "https://pixiv.net/users/7301", EMPTY);
}

#[test]
fn platform_qualified_account_search_does_not_fall_back_to_bare_digits() {
    result(&artists(), "Y/73012", EMPTY);
}

#[test]
fn a_numeric_prefix_is_not_an_exact_uid() {
    result(&artists(), "uid730", EMPTY);
}

#[test]
fn profile_and_artwork_routes_with_the_same_digits_find_different_artists() {
    let dir = artists();
    inject(
        dir.path(),
        "INSERT INTO work_source(work_id,source,source_pid) VALUES(43,'P','7301');",
    );
    result(&dir, "https://pixiv.net/users/7301", "Artist 10");
    result(&dir, "https://pixiv.net/artworks/7301", "Artist 5");
}

#[test]
fn a_shared_post_number_stays_scoped_to_the_requested_site() {
    let dir = artists();
    inject(
        dir.path(),
        "INSERT INTO work_source(work_id,source,source_pid) VALUES(41,'P','42'),(43,'D','42');",
    );
    result(&dir, "pid42", "Artist 2");
    result(&dir, "did42", "Artist 5");
    result(&dir, "yid42", "Artist 10");
}

#[test]
fn partial_release_is_searchable_but_gate_pending_is_not() {
    let dir = artists();
    inject(
        dir.path(),
        "UPDATE crawl_work SET release_state='partial_released' WHERE work_id=43;
        UPDATE crawl_work SET release_state='gate_pending' WHERE work_id=42;",
    );
    result(&dir, "yid43", "Artist 5");
    result(&dir, "yid42", EMPTY);
}

#[test]
fn a_similar_host_name_and_trailing_path_do_not_identify_a_post() {
    let dir = artists();
    result(&dir, "https://yande.re.example.invalid/post/show/42", EMPTY);
    result(&dir, "https://yande.re/post/show/42/43", EMPTY);
}

#[test]
fn editing_the_search_box_invalidates_the_previous_post_result() {
    let dir = artists();
    frame(
        dir.path(),
        &[
            "artists",
            SEARCH,
            "paste=yid42",
            "label=搜索",
            "visible=Artist 10",
            "label=yid42",
            "select-all",
            "paste=yid43",
            "visible=yid43",
            "absent=Artist 10",
            "visible=暂无匹配的画师",
            "select-all",
            "paste=yid42",
            "visible=yid42",
            "absent=Artist 10",
            "visible=暂无匹配的画师",
            "label=搜索",
            "visible=Artist 10",
        ],
        &["artist=Studio 01 "],
    );
}
