use super::*;

fn gallery() -> TempDir {
    seeded(
        "INSERT INTO work_version(work_id,source,source_pid,resolution,created_at) VALUES
        (1,'Y','1','800x400',1),(41,'Y','41','711x355',1);",
    )
}

const SHOW: &str = "label=显示图片尺寸";

#[test]
fn dimensions_start_hidden_but_the_detail_still_identifies_the_image() {
    let d = gallery();
    frame(
        d.path(),
        &["absent=800x400", "open", "visible=800x400"],
        &["detail=1 "],
    );
}

#[test]
fn enabling_dimensions_repaints_existing_cards_and_survives_restart() {
    let d = gallery();
    frame(
        d.path(),
        &["settings", SHOW, "back", "visible=800x400"],
        &["page=1/4 count=40 first=1 "],
    );
    frame(d.path(), &["visible=800x400"], &["layout=masonry"]);
}

#[test]
fn disabling_dimensions_leaves_no_old_label_after_restart() {
    let d = gallery();
    inject(
        d.path(),
        "INSERT OR REPLACE INTO ui_pref(key,value) VALUES('waterfall_show_reso','true');",
    );
    frame(
        d.path(),
        &[
            "visible=800x400",
            "settings",
            SHOW,
            "back",
            "absent=800x400",
        ],
        &["count=40 "],
    );
    frame(d.path(), &["absent=800x400"], &["painted=true"]);
}

#[test]
fn page_two_uses_its_own_dimensions_after_live_preference_change() {
    let d = gallery();
    frame(
        d.path(),
        &[
            "next",
            "settings",
            SHOW,
            "back",
            "visible=711x355",
            "absent=800x400",
        ],
        &["page=2/4 count=40 first=41 ", "artist=Studio 01 "],
    );
}

#[test]
fn justified_layout_and_dark_theme_share_the_dimension_preference() {
    let d = gallery();
    frame(
        d.path(),
        &[
            "settings",
            SHOW,
            "back",
            "layout",
            "theme",
            "visible=800x400",
        ],
        &["theme=dark layout=justified"],
    );
    frame(
        d.path(),
        &["visible=800x400", "layout", "visible=800x400"],
        &["theme=dark layout=masonry"],
    );
}

#[test]
fn malformed_layout_and_badge_values_restore_safe_defaults() {
    let d = gallery();
    inject(
        d.path(),
        "INSERT OR REPLACE INTO ui_pref(key,value) VALUES
        ('waterfall_masonry_layout','grid'),('waterfall_show_reso','1');",
    );
    frame(
        d.path(),
        &["absent=800x400"],
        &["layout=masonry", "painted=true"],
    );
}

#[test]
fn showing_sizes_keeps_the_same_work_and_image_source_in_detail() {
    let d = gallery();
    inject(
        d.path(),
        "INSERT INTO work_version(work_id,source,source_pid,resolution,created_at)
         VALUES(2,'Y','2','640x480',1);",
    );
    frame(
        d.path(),
        &[
            "settings", SHOW, "back", "click=120,145",
            "visible=Y 1", "visible=800x400", "absent=640x480",
            "label=›", "visible=Y 2", "visible=640x480", "absent=800x400",
            "label=‹", "visible=Y 1", "visible=800x400", "absent=640x480",
        ],
        &["detail=1 ", "image=Y ", "artist=Studio 01 "],
    );
}
