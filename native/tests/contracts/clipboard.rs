use super::*;

pub(super) fn library() -> TempDir {
    seeded(
        r#"INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at)
        VALUES(1,'["rain"]','Y',1),(2,'["青空"]','Y',1),(3,'["rainbow"]','Y',1);
        INSERT INTO ui_pref(key,value) VALUES('waterfall_blacklist','["old"]');"#,
    )
}

pub(super) fn edit(dir: &TempDir, commands: &[&str], facts: &[&str]) {
    let mut actions = vec![
        "viewport=1200x2200",
        "next",
        "settings",
        "label=标签与分辨率筛选",
    ];
    actions.extend_from_slice(commands);
    frame(dir.path(), &actions, facts);
}

pub(super) const SELECT: &str = "label=全选名单";
pub(super) const COPY: &str = "label=复制名单";
pub(super) const SAVE: &str = "label=应用筛选并返回首页";

#[test]
fn multiline_replacement_trims_and_deduplicates_in_first_occurrence_order() {
    let d = library();
    edit(
        &d,
        &[
            SELECT,
            "paste= rain\n青空\n rain\n\n blue ",
            COPY,
            "copied=rain\n青空\nblue",
            SAVE,
        ],
        &["page=1/4 count=40 first=3 "],
    );
    edit(
        &d,
        &[COPY, "copied=rain\n青空\nblue", "back"],
        &["page=2/4 "],
    );
}

#[test]
fn copying_the_draft_does_not_commit_it() {
    let d = library();
    edit(
        &d,
        &[SELECT, "paste=rain", COPY, "copied=rain", "back"],
        &["page=2/4 "],
    );
    edit(&d, &[COPY, "copied=old", SAVE], &["first=1 "]);
}

#[test]
fn a_second_replacement_removes_all_entries_from_the_first() {
    let d = library();
    edit(
        &d,
        &[SELECT, "paste=rain\n青空", SELECT, "paste=青空", SAVE],
        &["first=1 "],
    );
    frame(
        d.path(),
        &["open", "label=›", "visible=Y 3"],
        &["detail=3 "],
    );
}

#[test]
fn windows_line_endings_and_unicode_whitespace_do_not_leak_into_copied_tags() {
    let d = library();
    edit(
        &d,
        &[
            SELECT,
            "paste=　青空　\r\n\r\nRain\r\n青空",
            COPY,
            "copied=青空\nRain",
            SAVE,
        ],
        &["first=3 "],
    );
}

#[test]
fn a_blank_replacement_clears_the_saved_exclusion() {
    let d = library();
    edit(&d, &[SELECT, "paste=rain", SAVE], &["first=2 "]);
    edit(&d, &[SELECT, "paste= \n  ", SAVE], &["first=1 "]);
    frame(d.path(), &["open", "label=›", "visible=Y 2"], &["first=1 "]);
}

#[test]
fn an_empty_paste_does_not_erase_the_selection_or_block_the_next_edit() {
    let d = library();
    edit(
        &d,
        &[
            SELECT,
            "paste=",
            "paste=rain",
            COPY,
            "copied=rain",
            SAVE,
        ],
        &["first=2 "],
    );
}

#[test]
fn an_empty_paste_preserves_the_selected_text() {
    let d = library();
    edit(
        &d,
        &[SELECT, "paste=", COPY, "copied=old", SAVE],
        &["first=1 "],
    );
}

#[test]
fn editing_after_replacement_appends_at_the_new_caret() {
    let d = library();
    edit(
        &d,
        &[
            SELECT,
            "paste=rain",
            "paste=\n青空",
            COPY,
            "copied=rain\n青空",
            SAVE,
        ],
        &["first=3 "],
    );
}
