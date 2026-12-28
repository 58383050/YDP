use super::clipboard::{COPY, SAVE, SELECT, edit, library};
use super::*;

#[test]
fn copying_twice_reports_the_latest_replacement_only() {
    let d = library();
    edit(
        &d,
        &[
            SELECT,
            "paste=rain",
            COPY,
            "copied=rain",
            SELECT,
            "paste=青空",
            COPY,
            "copied=青空",
            SAVE,
        ],
        &["first=1 "],
    );
    frame(d.path(), &["open", "right", "visible=Y 3"], &["detail=3 "]);
}

#[test]
fn copy_keeps_internal_spaces_and_trims_line_edges() {
    let d = library();
    edit(
        &d,
        &[
            SELECT,
            "paste=  blue sky  \r\n　青空　\r\nblue sky",
            COPY,
            "copied=blue sky\n青空",
            SAVE,
        ],
        &["first=1 "],
    );
    edit(&d, &[COPY, "copied=blue sky\n青空", "back"], &["page=2/4 "]);
}

#[test]
fn replacing_unicode_selection_does_not_leave_a_partial_character() {
    let d = library();
    edit(
        &d,
        &[
            SELECT,
            "paste=星🌙\n青空",
            SELECT,
            "paste=rain",
            COPY,
            "copied=rain",
            SAVE,
        ],
        &["first=2 "],
    );
    edit(&d, &[COPY, "copied=rain", "back"], &["page=2/4 "]);
}

#[test]
fn cancelling_a_second_import_preserves_the_last_saved_list_and_view() {
    let d = library();
    edit(&d, &[SELECT, "paste=rain\n青空", SAVE], &["first=3 "]);
    edit(
        &d,
        &[SELECT, "paste=rainbow", COPY, "copied=rainbow", "back"],
        &["page=2/4 "],
    );
    frame(d.path(), &[], &["first=3 "]);
    edit(&d, &[COPY, "copied=rain\n青空", "back"], &["page=2/4 "]);
}

#[test]
fn repeated_import_is_idempotent_after_reopening() {
    let d = library();
    for _ in 0..2 {
        edit(
            &d,
            &[
                SELECT,
                "paste=青空\r\nrain\r\n青空",
                COPY,
                "copied=青空\nrain",
                SAVE,
            ],
            &["page=1/4 count=40 first=3 "],
        );
    }
    edit(&d, &[COPY, "copied=青空\nrain", "back"], &["page=2/4 "]);
}

#[test]
fn replacement_followed_by_append_preserves_only_the_new_draft() {
    let d = library();
    edit(
        &d,
        &[
            SELECT,
            "paste=rainbow",
            SELECT,
            "paste=rain",
            "paste=\n青空\nrain",
            SAVE,
        ],
        &["first=3 "],
    );
    edit(&d, &[COPY, "copied=rain\n青空", "back"], &["page=2/4 "]);
}

#[test]
fn removing_a_tag_by_replacement_restores_the_previously_hidden_work() {
    let d = library();
    edit(&d, &[SELECT, "paste=rain\n青空", SAVE], &["first=3 "]);
    edit(&d, &[SELECT, "paste=rain", SAVE], &["first=2 "]);
    frame(
        d.path(),
        &["open", "visible=Y 2", "right", "visible=Y 3"],
        &["detail=3 "],
    );
}

#[test]
fn empty_clipboard_event_does_not_poison_the_following_replacement() {
    let d = library();
    edit(
        &d,
        &[
            SELECT,
            "paste=青空",
            SELECT,
            "paste=",
            COPY,
            "copied=青空",
            SAVE,
        ],
        &["first=1 "],
    );
    edit(&d, &[COPY, "copied=青空", "back"], &["page=2/4 "]);
    frame(d.path(), &["open", "right", "visible=Y 3"], &["detail=3 "]);
    edit(
        &d,
        &[
            SELECT,
            "paste=rain",
            COPY,
            "copied=rain",
            SAVE,
        ],
        &["first=2 "],
    );
}
