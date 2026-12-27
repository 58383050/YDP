use super::*;

#[test]
fn post_id_and_content_backlink_keep_distinct_destinations() {
    let dir = seeded(
        "UPDATE work_source SET origin_url='https://www.pixiv.net/artworks/72'
        WHERE work_id=1;",
    );
    frame(
        dir.path(),
        &[
            "open",
            "label=Y 1",
            "url=https://yande.re/post/show/1",
            "label=原站",
            "url=https://www.pixiv.net/artworks/72",
            "visible=1 / 40",
        ],
        &["detail=1 ", "visited=1 ", "panel=None"],
    );
}

#[test]
fn pixiv_and_danbooru_use_the_selected_post_identity_including_leading_zeroes() {
    let dir = seeded(
        "UPDATE work_source SET source='P',source_pid='007' WHERE work_id=1;
        UPDATE work_source SET source='D',source_pid='73' WHERE work_id=2;",
    );
    frame(
        dir.path(),
        &[
            "open",
            "label=P 007",
            "url=https://www.pixiv.net/artworks/007",
            "label=›",
            "absent=P 007",
            "label=D 73",
            "url=https://danbooru.donmai.us/posts/73",
            "absent=原站",
        ],
        &["detail=2 ", "visited=2 "],
    );
}

#[test]
fn tag_on_pixiv_image_opens_the_classified_site_without_filtering_the_reader() {
    let dir = seeded(
        r#"UPDATE work_source SET source='P',source_pid='314' WHERE work_id=1;
        INSERT INTO work_source(work_id,source,source_pid,posted_at) VALUES(1,'D','19',1);
        INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at)
        VALUES(1,'{"tags":["a/b&c"]}','D',1);"#,
    );
    frame(
        dir.path(),
        &[
            "absent=a/b&c",
            "open",
            "visible=P 314",
            "label=a/b&c",
            "url=https://danbooru.donmai.us/posts?tags=a%2Fb%26c",
            "visible=1 / 40",
            "back",
            "absent=a/b&c",
        ],
        &["page=1/4 count=40 first=1 ", "panel=None", "visited=1 "],
    );
}

#[test]
fn pixiv_tag_is_a_single_path_component_even_with_slashes_and_spaces() {
    let dir = seeded(
        r#"UPDATE work_source SET source='P' WHERE work_id=1;
        INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at)
        VALUES(1,'["sky / sea"]','P',1);"#,
    );
    frame(
        dir.path(),
        &[
            "open",
            "label=sky / sea",
            "url=https://www.pixiv.net/tags/sky%20%2F%20sea/artworks",
        ],
        &["detail=1 ", "image=P tags=P"],
    );
}

#[test]
fn original_tag_stays_in_detail_and_does_not_follow_the_next_work() {
    let dir = seeded(
        r#"INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at)
        VALUES(1,'["青空"]','Y',1),(2,'{"tags":["winter"]}','Y',2);"#,
    );
    frame(
        dir.path(),
        &[
            "absent=青空",
            "open",
            "absent=winter",
            "label=青空",
            "url=https://yande.re/post?tags=%E9%9D%92%E7%A9%BA",
            "label=›",
            "absent=青空",
            "label=winter",
            "url=https://yande.re/post?tags=winter",
        ],
        &["detail=2 ", "visited=2 "],
    );
}

#[test]
fn missing_site_origin_leaves_plain_text_but_never_borrows_a_content_backlink() {
    let dir = seeded(
        r#"UPDATE source_adapter SET target_domain=NULL WHERE source='Y';
        UPDATE work_source SET origin_url='https://www.pixiv.net/artworks/55' WHERE work_id=1;
        INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at)
        VALUES(1,'["ink"]','Y',1);"#,
    );
    frame(
        dir.path(),
        &["open", "absent=Y 1", "visible=原站", "label=ink", "url="],
        &["detail=1 "],
    );
}

#[test]
fn insecure_or_credentialed_backlinks_are_not_offered_in_preview() {
    let dir = seeded(
        "UPDATE work_source SET origin_url='http://example.invalid/1' WHERE work_id=1;
        UPDATE work_source SET origin_url='https://fixture@example.invalid/2' WHERE work_id=2;",
    );
    frame(
        dir.path(),
        &[
            "open",
            "absent=原站",
            "visible=Y 1",
            "label=›",
            "absent=原站",
            "label=Y 2",
            "url=https://yande.re/post/show/2",
        ],
        &["detail=2 "],
    );
}

#[test]
fn alternate_source_after_permanent_loss_owns_the_only_post_link() {
    let dir = seeded(
        "UPDATE work_source SET status='unavailable_confirmed' WHERE work_id=1;
        INSERT INTO work_source(work_id,source,source_pid,posted_at) VALUES(1,'P','81',1),(1,'D','82',1);",
    );
    frame(
        dir.path(),
        &[
            "open",
            "absent=Y 1",
            "absent=D 82",
            "label=P 81",
            "url=https://www.pixiv.net/artworks/81",
        ],
        &["detail=1 ", "image=P tags=D"],
    );
}

#[test]
fn disabled_tag_site_does_not_turn_its_text_into_an_image_site_link() {
    let dir = seeded(
        r#"UPDATE source_adapter SET state='disabled' WHERE source='D';
        INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at)
        VALUES(1,'["cloud"]','D',1);"#,
    );
    frame(
        dir.path(),
        &[
            "open",
            "visible=Y 1",
            "label=cloud",
            "url=",
            "visible=1 / 40",
        ],
        &["detail=1 "],
    );
}
