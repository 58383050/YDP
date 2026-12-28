use super::placement::order as sequence;
use super::*;

fn tagged() -> TempDir {
    seeded(
        r#"UPDATE crawl_work SET release_state='candidate' WHERE work_id>5;
        INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at) VALUES
        (1,'["Fog","adult"]','Y',1),(2,'{"tags":["winter","FOG"]}','Y',1),
        (3,'["foggy","青空"]','Y',1),(4,'["fog_bank"]','Y',1);"#,
    )
}

fn hide(dir: &TempDir, words: &[&str]) {
    Connection::open(dir.path().join("sample.db"))
        .unwrap()
        .execute(
            "INSERT OR REPLACE INTO ui_pref(key,value) VALUES('waterfall_blacklist',?)",
            [serde_json::to_string(words).unwrap()],
        )
        .unwrap();
}

#[test]
fn unconfigured_lists_have_no_implicit_adult_exclusion() {
    let dir = tagged();
    frame(
        dir.path(),
        &["open", "visible=adult"],
        &["page=1/1 count=5 first=1 "],
    );
}

#[test]
fn explicit_adult_exclusion_is_limited_to_tagged_works() {
    let dir = tagged();
    hide(&dir, &["adult"]);
    sequence(&dir, &[2, 3, 4, 5]);
}

#[test]
fn both_tag_encodings_use_whole_words_and_case_folded_equality() {
    let dir = tagged();
    hide(&dir, &["fOg"]);
    sequence(&dir, &[3, 4, 5]);
}

#[test]
fn a_nonleading_tag_hides_the_work_without_hiding_its_similar_neighbor() {
    let dir = tagged();
    hide(&dir, &["winter"]);
    sequence(&dir, &[1, 3, 4, 5]);
}

#[test]
fn unicode_and_latin_entries_form_a_union_not_an_intersection() {
    let dir = tagged();
    hide(&dir, &["青空", "winter"]);
    sequence(&dir, &[1, 4, 5]);
}

#[test]
fn duplicate_case_variants_do_not_change_the_page_count_or_order() {
    let dir = tagged();
    hide(&dir, &["Fog", "FOG", "Fog", "fog_bank"]);
    sequence(&dir, &[3, 5]);
}

#[test]
fn metacharacters_are_literal_and_do_not_expand_to_tag_patterns() {
    let dir = tagged();
    hide(&dir, &["fog*", "^winter$", "青%"]);
    sequence(&dir, &[1, 2, 3, 4, 5]);
    inject(
        dir.path(),
        r#"INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at)
        VALUES(5,'["fog*"]','Y',1);"#,
    );
    sequence(&dir, &[1, 2, 3, 4]);
}

#[test]
fn replacing_the_list_restores_hidden_cards_and_their_original_links() {
    let dir = tagged();
    hide(&dir, &["fog"]);
    sequence(&dir, &[3, 4, 5]);
    hide(&dir, &["青空"]);
    frame(
        dir.path(),
        &[
            "open",
            "label=Fog",
            "url=https://yande.re/post?tags=Fog",
            "label=›",
            "visible=winter",
        ],
        &["page=1/1 count=4 first=1 ", "detail=2 "],
    );
}

#[test]
fn clearing_the_list_restores_the_cluster_without_reingesting_anything() {
    let dir = tagged();
    hide(&dir, &["fog", "青空", "fog_bank"]);
    sequence(&dir, &[5]);
    hide(&dir, &[]);
    sequence(&dir, &[1, 2, 3, 4, 5]);
}

#[test]
fn excluded_works_do_not_reserve_empty_slots_on_later_pages() {
    let dir = seeded(
        r#"INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at)
        SELECT id,'["fog"]','Y',1 FROM work WHERE id<=40;"#,
    );
    hide(&dir, &["fog"]);
    frame(
        dir.path(),
        &["next", "next", "open", "visible=Y 121"],
        &["page=3/3 count=40 first=121 "],
    );
}

#[test]
fn a_fully_blocked_feed_keeps_the_artist_selected_and_can_be_reopened() {
    let dir = seeded(
        r#"INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at)
        SELECT id,'["fog"]','Y',1 FROM work;"#,
    );
    hide(&dir, &["fog"]);
    frame(
        dir.path(),
        &[],
        &["page=0/0 count=0 first=0 ", "artist=Studio 01 "],
    );
    hide(&dir, &[]);
    frame(dir.path(), &[], &["page=1/4 count=40 first=1 "]);
}

#[test]
fn matching_size_does_not_override_a_blocked_tag_and_vice_versa() {
    let dir = tagged();
    inject(
        dir.path(),
        r#"INSERT INTO work_version(work_id,source,source_pid,resolution,created_at)
        SELECT work_id,source,source_pid,CASE work_id WHEN 3 THEN '799x600' ELSE '800x600' END,1
        FROM work_source WHERE work_id<=5;
        INSERT INTO ui_pref(key,value) VALUES('waterfall_resolution_filter',
        '{"enabled":true,"root":{"kind":"cmp","axis":"width","op":"gte","value":800}}');"#,
    );
    hide(&dir, &["fog"]);
    sequence(&dir, &[4, 5]);
}
