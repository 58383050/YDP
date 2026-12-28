use super::*;

const TALL: &str = "viewport=1200x2200";

const SIZES: &str = r#"INSERT INTO work_version(work_id,source,source_pid,resolution,created_at)
    VALUES(1,'Y','1','800x600',1),(2,'Y','2','900x500',1),(3,'Y','3','600x900',1);
    INSERT INTO ui_pref(key,value) VALUES('waterfall_resolution_filter',
    '{"enabled":false,"root":{"kind":"group","op":"and","children":[
       {"kind":"cmp","axis":"width","op":"gte","value":800},
       {"kind":"not","child":{"kind":"group","op":"or","children":[
         {"kind":"cmp","axis":"height","op":"eq","value":600},
         {"kind":"cmp","axis":"width","op":"lte","value":600}]}}]}}');"#;

#[test]
fn nested_filter_applies_before_paging_and_can_be_disabled_after_restart() {
    let dir = seeded(SIZES);
    let root = dir.path();
    frame(
        root,
        &[
            TALL,
            "next",
            "settings",
            "label=标签与分辨率筛选",
            "label=按来源版本筛选分辨率",
            "visible=排除以下条件",
            "label=应用筛选并返回首页",
        ],
        &["page=1/1 count=1 first=2 ", "panel=None"],
    );
    frame(root, &["open", "visible=900x500"], &["detail=2 "]);
    frame(
        root,
        &[
            TALL,
            "settings",
            "label=标签与分辨率筛选",
            "visible=排除以下条件",
            "label=按来源版本筛选分辨率",
            "label=应用筛选并返回首页",
        ],
        &["page=1/4 count=40 first=1 "],
    );
    frame(root, &["next"], &["page=2/4 count=40 first=41 "]);
}

#[test]
fn closing_settings_discards_filter_draft_without_moving_the_reader() {
    let dir = seeded(SIZES);
    frame(
        dir.path(),
        &[
            TALL,
            "next",
            "settings",
            "label=标签与分辨率筛选",
            "label=按来源版本筛选分辨率",
            "visible=排除以下条件",
            "back",
        ],
        &["page=2/4 count=40 first=41 ", "panel=None"],
    );
    frame(
        dir.path(),
        &[
            TALL,
            "settings",
            "label=标签与分辨率筛选",
            "absent=排除以下条件",
        ],
        &["page=1/4 count=40 first=1 "],
    );
}

#[test]
fn first_launch_and_invalid_theme_start_light_without_opening_a_wizard() {
    for sql in [
        "DELETE FROM ui_pref WHERE key='waterfall_theme'",
        "INSERT OR REPLACE INTO ui_pref(key,value) VALUES('waterfall_theme','obsolete')",
    ] {
        let dir = seeded(sql);
        frame(
            dir.path(),
            &[],
            &["theme=light ", "panel=None", "painted=true"],
        );
    }
}

#[test]
fn explicit_dark_survives_restart_and_layout_changes_do_not_reset_it() {
    let dir = sample();
    let root = dir.path();
    frame(
        root,
        &["settings", "label=深色主题", "back"],
        &["theme=dark layout=masonry"],
    );
    frame(
        root,
        &[
            "settings",
            "label=横向排列",
            "visible=基准宽度",
            "absent=列数",
            "back",
        ],
        &["theme=dark layout=justified", "count=40 "],
    );
    frame(
        root,
        &["next"],
        &["theme=dark layout=justified", "page=2/4 count=40 first=41 "],
    );
    frame(root, &["theme"], &["theme=light layout=justified"]);
    frame(root, &[], &["theme=light layout=justified"]);
}

#[test]
fn escape_closes_the_drawer_before_exiting_fullscreen() {
    let dir = sample();
    let log = run(
        dir.path(),
        &["headless", "next", "fullscreen", "settings", "back", "back"],
    );
    let mut end = log.lines().rev();
    for full in [false, true] {
        let row = end.next().unwrap();
        assert!(
            row.contains(&format!("panel=None fullscreen={full}")) && row.contains("page=2/4"),
            "{log}"
        );
    }
}

#[test]
fn restored_button_focus_allows_letters_but_page_editing_owns_them() {
    let dir = sample();
    frame(
        dir.path(),
        &["click=1170,415", "back", "settings", "visible=浏览"],
        &["panel=Some(Settings)"],
    );
    frame(
        dir.path(),
        &["click=162,25", "artists", "theme", "settings", "down"],
        &["panel=None", "theme=light ", "page=2/4 "],
    );
}

#[test]
fn conflicting_preview_key_cannot_be_saved_or_leak_after_dismissal() {
    let dir = sample();
    frame(
        dir.path(),
        &[
            TALL,
            "settings",
            "label=快捷键",
            "label=Escape",
            "visible=按下新组合键",
            "right",
            "visible=同一区域内的按键不能重复",
            "absent=保存快捷键",
            "back",
        ],
        &["panel=None"],
    );
    frame(
        dir.path(),
        &[TALL, "settings", "label=快捷键", "visible=Escape",
          "absent=同一区域内的按键不能重复", "back"],
        &["panel=None"],
    );
    let last = gui(dir.path(), &["open", "right", "visible=2 / 40", "back"]);
    assert!(!last.contains("detail="), "{last}");
}

#[test]
fn unsaved_binding_is_discarded_when_leaving_settings() {
    let dir = sample();
    frame(
        dir.path(),
        &[
            TALL,
            "settings",
            "label=快捷键",
            "label=Escape",
            "up",
            "absent=Escape",
            "visible=保存快捷键",
            "back",
        ],
        &["panel=None"],
    );
    frame(dir.path(), &["open", "up"], &["detail=1 "]);
}

#[test]
fn saved_close_binding_is_scoped_and_reset_is_persistent() {
    let dir = sample();
    let root = dir.path();
    frame(
        root,
        &[
            TALL,
            "settings",
            "label=快捷键",
            "label=Escape",
            "up",
            "absent=同一区域内的按键不能重复",
            "label=保存快捷键",
            "back",
        ],
        &["panel=None"],
    );
    frame(root, &["open", "back", "visible=1 / 40"], &["detail=1 "]);
    let last = gui(root, &["open", "up"]);
    assert!(!last.contains("detail="), "{last}");
    frame(root, &["next", "click=162,25", "up"], &["page=1/4 "]);
    frame(
        root,
        &[
            TALL,
            "settings",
            "label=快捷键",
            "absent=Escape",
            "label=恢复默认",
            "visible=Escape",
            "label=保存快捷键",
            "back",
        ],
        &["panel=None"],
    );
    let last = gui(root, &["open", "up", "visible=1 / 40", "back"]);
    assert!(!last.contains("detail="), "{last}");
}

#[test]
fn settings_zoom_step_and_reset_restore_the_displayed_scale() {
    let dir = sample();
    frame(
        dir.path(),
        &[
            TALL,
            "settings",
            "visible=缩放 100%",
            "label=+",
            "visible=缩放 110%",
            "label=重置缩放",
            "visible=缩放 100%",
            "back",
        ],
        &["count=40 ", "panel=None"],
    );
}
