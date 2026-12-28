use super::artists::{SEARCH, artists, dated_artists};
use super::*;

const EMPTY: &str = "暂无匹配的画师";

fn live(dir: &TempDir, term: &str, expected: &str) {
    let paste = format!("paste={term}");
    // Studio 01 also appears in the gallery header. Only its result row
    // follows the filtered count, and it is the sole selected artist.
    let selected = usize::from(expected.split('|').any(|hit| hit == "Studio 01"));
    let visible = format!("visible=已选总数 1 · 当前筛选内已选 {selected}|{expected}");
    let checks: Vec<_> = ["Artist 2", "Artist 5", "Artist 10"]
        .into_iter()
        .map(|name| {
            if expected.split('|').any(|hit| hit == name) {
                format!("unique={name}")
            } else {
                format!("absent={name}")
            }
        })
        .collect();
    let mut steps = vec!["next", "artists", SEARCH, &paste, &visible];
    if selected == 0 {
        steps.push("unique=Studio 01");
    }
    steps.extend(checks.iter().map(String::as_str));
    steps.extend(["label=重置筛选", "visible=已选 1", "back"]);
    frame(
        dir.path(),
        &steps,
        &["artist=Studio 01 ", "page=2/4 count=40 first=44 "],
    );
}

#[test]
fn alias_suffix_and_display_prefix_cannot_form_a_new_search_key() {
    live(&artists(), " / ", EMPTY);
}

#[test]
fn a_slash_inside_one_registered_alias_remains_searchable() {
    let d = artists();
    inject(
        d.path(),
        "INSERT INTO artist_name(artist_id,name,kind) VALUES(4,'Paper / Ink','alias');",
    );
    live(&d, "PER / in", "Artist 5");
}

#[test]
fn middle_of_mixed_script_alias_folds_only_the_latin_letters() {
    let d = artists();
    inject(
        d.path(),
        "INSERT INTO artist_name(artist_id,name,kind) VALUES(2,'冰MiNg123猫','alias');",
    );
    live(&d, "冰mINg1", "Artist 10");
}

#[test]
fn leading_and_trailing_spaces_do_not_hide_the_alias() {
    live(&artists(), "  mYALiAS  ", "Artist 2");
}

#[test]
fn display_name_requires_a_contiguous_fragment() {
    live(&artists(), "Art 10", EMPTY);
}

#[test]
fn case_folding_never_restores_a_falsified_alias() {
    live(&artists(), "sPROv", EMPTY);
}

#[test]
fn same_alias_can_be_false_for_one_artist_and_valid_for_another() {
    let d = artists();
    inject(
        d.path(),
        "INSERT INTO artist_name(artist_id,name,kind) VALUES(2,'Disproved','alias');",
    );
    live(&d, "disPROVED", "Artist 10");
}

#[test]
fn a_former_name_does_not_change_the_current_names_sort_key() {
    let d = artists();
    inject(
        d.path(),
        "INSERT INTO artist_name(artist_id,name,kind) VALUES
        (2,'A_shared','former'),(4,'Z_shared','former');",
    );
    live(&d, "_SHARED", "Artist 5|Artist 10");
}

#[test]
fn uid_suffix_is_not_a_live_account_hit() {
    live(&artists(), "3012", EMPTY);
}

#[test]
fn archived_uid_is_excluded_even_before_search_submission() {
    let d = artists();
    inject(
        d.path(),
        "UPDATE account SET status='archived' WHERE account_uid='73012';",
    );
    live(&d, "P/73012", EMPTY);
}

#[test]
fn a_bare_uid_can_show_two_owners_across_platforms() {
    let d = artists();
    inject(
        d.path(),
        "INSERT INTO account(artist_id,platform,account_uid) VALUES(4,'D','7301');",
    );
    live(&d, "7301", "Artist 5|Artist 10");
}

#[test]
fn qualified_uid_suppresses_the_other_platform_owner() {
    let d = artists();
    inject(
        d.path(),
        "INSERT INTO account(artist_id,platform,account_uid) VALUES(4,'D','7301');",
    );
    live(&d, "d/7301", "Artist 5");
}

#[test]
fn current_name_match_can_include_the_active_artist_on_page_two() {
    live(&artists(), "UDiO 0", "Studio 01");
}

#[test]
fn date_sort_keeps_only_matching_owners_and_uses_name_for_ties() {
    let d = dated_artists();
    inject(
        d.path(),
        "INSERT INTO artist_name(artist_id,name,kind) VALUES(4,'MyAlias','alias');",
    );
    frame(
        d.path(),
        &[
            "next",
            "artists",
            "label=文件夹修改日期",
            SEARCH,
            "paste=myalias",
            "visible=Artist 2|Artist 5",
            "absent=Artist 10",
            "visible=已选总数 1 · 当前筛选内已选 0",
        ],
        &["artist=Studio 01 ", "page=2/4 count=40 first=44 "],
    );
}
