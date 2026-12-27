use super::*;

fn tagged(tags: Value, stem: &str) {
    let dir = seed();
    db(&dir)
        .execute(
            "INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at)
             VALUES(1,?,'Y',1)",
            [tags.to_string()],
        )
        .unwrap();
    saved(&dir, &format!("Studio 01/yande.re 1 {stem}.png"));
}

#[test]
fn empty_tag_list_keeps_only_the_artist_without_trailing_space() {
    tagged(json!([]), "Studio_01");
}

#[test]
fn blank_entries_and_non_text_metadata_do_not_create_separators() {
    tagged(json!([null, " ", 1, "z", ""]), "Studio_01 z");
}

#[test]
fn normalized_artist_duplicates_do_not_consume_tag_space() {
    tagged(
        json!(["Studio 01", "Studio_01", "Studio   01"]),
        "Studio_01",
    );
}

#[test]
fn forbidden_path_characters_never_create_subdirectories() {
    tagged(
        json!(["a/b", "c:d", "e?f", "x*y"]),
        "Studio_01 a_b c_d e_f x_y",
    );
}

#[test]
fn two_distinct_tags_that_sanitize_to_one_token_appear_once() {
    tagged(json!(["a:b", "a/b", "a b", "a_b"]), "Studio_01 a_b");
}

#[test]
fn general_only_metadata_still_reserves_the_artist() {
    tagged(
        json!({"tags":["fox","sky"],"types":{"fox":"general","sky":"general"}}),
        "Studio_01",
    );
}

#[test]
fn missing_type_is_retained_alongside_known_non_general_types() {
    tagged(
        json!({"tags":["z","A","sky","B"],
            "types":{"A":"character","B":"copyright","sky":"general"}}),
        "A B Studio_01 z",
    );
}

#[test]
fn lexical_order_is_case_sensitive_and_does_not_use_numeric_sort() {
    tagged(json!(["a2", "a10", "A2", "a2"]), "A2 Studio_01 a10 a2");
}

#[test]
fn legal_punctuation_and_non_latin_characters_survive_the_file_round_trip() {
    tagged(
        json!(["青 空", "x+y", "(v.2)", "a-b"]),
        "(v.2) Studio_01 a-b x+y 青_空",
    );
}

#[test]
fn an_oversized_first_tag_cannot_displace_the_artist() {
    tagged(json!(["A".repeat(241)]), "Studio_01");
}

#[test]
fn a_later_overflow_keeps_the_complete_sorted_prefix() {
    tagged(json!(["画".repeat(80), "a", "Z"]), "Studio_01 Z a");
}

#[test]
fn a_multibyte_tag_fits_exactly_at_the_filename_limit() {
    let fixed = "yande.re 1 Studio_01 .png".len();
    let room = 240 - fixed;
    let token = "画".repeat(room / 3) + &"x".repeat(room % 3);
    tagged(json!([token]), &format!("Studio_01 {token}"));
    tagged(json!([format!("{token}x")]), "Studio_01");
}
