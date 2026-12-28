use super::*;
use std::{
    fs::{self, FileTimes, OpenOptions},
    os::windows::fs::OpenOptionsExt,
    time::{Duration, UNIX_EPOCH},
};

pub(super) fn artists() -> TempDir {
    seeded(
        "INSERT INTO artist(id,status) VALUES(2,'confirmed'),(3,'confirmed'),(4,'confirmed');
        INSERT INTO artist_name(artist_id,name,kind) VALUES
            (2,'Artist 10','current'),(3,'Artist 2','current'),(4,'Artist 5','current'),
            (3,'MyAlias','alias'),(4,'Disproved','alias');
        UPDATE artist_name SET is_falsified=1 WHERE name='Disproved';
        INSERT INTO account(artist_id,platform,account_uid) VALUES(2,'P','7301'),(3,'P','73012');
        UPDATE crawl_work SET artist_id=2 WHERE work_id IN (42,161);
        UPDATE crawl_work SET artist_id=3 WHERE work_id=41;
        UPDATE crawl_work SET artist_id=4 WHERE work_id=43;",
    )
}

pub(super) const SEARCH: &str = "label=画师名 / 别名 / UID";

pub(super) fn dated_artists() -> TempDir {
    let dir = artists();
    let root = dir.path();
    let db = Connection::open(root.join("sample.db")).unwrap();
    for (id, day) in [(2, 10), (3, 2), (4, 2)] {
        let relative = format!("registration-{id}");
        db.execute(
            "INSERT INTO artist_folder(artist_id,rel_path) VALUES(?,?)",
            (id, &relative),
        )
        .unwrap();
        let folder = root.join("originals").join(relative);
        fs::create_dir_all(&folder).unwrap();
        // FILE_WRITE_ATTRIBUTES and FILE_FLAG_BACKUP_SEMANTICS allow setting a directory timestamp.
        let handle = OpenOptions::new()
            .access_mode(0x100)
            .custom_flags(0x02000000)
            .open(folder)
            .unwrap();
        handle
            .set_times(
                FileTimes::new()
                    .set_modified(UNIX_EPOCH + Duration::from_secs(1_700_000_000 + day * 86400)),
            )
            .unwrap();
    }
    dir
}

#[test]
fn natural_order_and_registered_folder_time_are_independent_of_insertion_order() {
    let dir = dated_artists();
    frame(
        dir.path(),
        &[
            "artists",
            "visible=Artist 2|Artist 5|Artist 10|Studio 01",
            "label=文件夹修改日期",
            "visible=Artist 10|Artist 2|Artist 5|Studio 01",
            SEARCH,
            "paste=aRtIsT",
            "visible=Artist 10|Artist 2|Artist 5",
            "visible=已选总数 1 · 当前筛选内已选 0",
            "label=用户名",
            "visible=Artist 2|Artist 5|Artist 10",
        ],
        &["artist=Studio 01 "],
    );
}

#[test]
fn alias_exact_uid_and_empty_results_never_change_the_waterfall() {
    let dir = artists();
    frame(
        dir.path(),
        &[
            "next",
            "artists",
            SEARCH,
            "paste=myALIAS",
            "visible=Artist 2",
            "absent=Artist 10",
            "visible=已选总数 1 · 当前筛选内已选 0",
            "label=重置筛选",
            SEARCH,
            "paste=P/7301",
            "visible=Artist 10",
            "absent=Artist 2",
            "label=重置筛选",
            SEARCH,
            "paste=Disproved",
            "visible=暂无匹配的画师",
            "label=全选",
            "label=重置筛选",
            "visible=已选 1",
            "back",
        ],
        &["page=2/4 count=40", "artist=Studio 01 "],
    );
}

#[test]
fn work_links_only_resolve_released_items_on_the_named_host() {
    let dir = artists();
    frame(
        dir.path(),
        &[
            "artists",
            SEARCH,
            "paste=https://yande.re/post/show/42",
            "label=搜索",
            "visible=Artist 10",
            "absent=Artist 2",
            "label=重置筛选",
            SEARCH,
            "paste=yid161",
            "label=搜索",
            "visible=暂无匹配的画师",
            "label=重置筛选",
            SEARCH,
            "paste=https://example.invalid/post/show/42",
            "label=搜索",
            "visible=暂无匹配的画师",
        ],
        &["artist=Studio 01 "],
    );
}

#[test]
fn filtered_shortcut_respects_the_editor_and_cancel_keeps_outside_rows() {
    let dir = artists();
    frame(
        dir.path(),
        &[
            "next",
            "artists",
            SEARCH,
            "paste=artist",
            "select-all",
            "visible=已选总数 1 · 当前筛选内已选 0",
            "label=用户名",
            "select-all",
            "visible=已选总数 4 · 当前筛选内已选 3",
            "label=取消当前筛选内勾选",
            "visible=已选总数 1 · 当前筛选内已选 0",
            "back",
        ],
        &["page=1/4 count=40 first=1 ", "artist=Studio 01 "],
    );
    frame(
        dir.path(),
        &[
            "artists",
            "visible=画师名 / 别名 / UID",
            "label=已选",
            "visible=已选总数 1 · 当前筛选内已选 1|Studio 01",
            "absent=Artist 5",
        ],
        &["artist=Studio 01 "],
    );
}

#[test]
fn reverse_shift_range_uses_visible_order_and_discards_a_filtered_out_anchor() {
    let dir = artists();
    let mut steps = vec![
        "artists",
        "label=重置勾选",
        "click=20,@Artist 10",
        "visible=已选 1",
        "shift-click=20,@Artist 2",
        "visible=已选 3",
    ];
    frame(dir.path(), &steps, &["panel=Some(Artists)"]);
    let db = Connection::open(dir.path().join("sample.db")).unwrap();
    let selected = db
        .prepare("SELECT artist_id FROM artist_selection ORDER BY artist_id")
        .unwrap()
        .query_map([], |row| row.get::<_, i64>(0))
        .unwrap()
        .collect::<Result<Vec<_>, _>>()
        .unwrap();
    assert_eq!(selected, [2, 3, 4]);
    drop(db);

    // Replay the range in the same session as the filter so the anchor is live.
    steps.extend([
        "label=重置勾选",
        SEARCH,
        "paste=Studio",
        "shift-click=20,@Studio 01",
        "visible=已选总数 1 · 当前筛选内已选 1",
    ]);
    frame(dir.path(), &steps, &["artist=Studio 01 "]);
}

#[test]
fn checkbox_is_additive_but_name_click_replaces_the_scope_and_survives_restart() {
    let dir = artists();
    frame(
        dir.path(),
        &["next", "artists", "click=20,@Artist 2", "visible=已选 2"],
        &["page=1/4 count=40 first=1 ", "artist=Studio 01,Artist 2 "],
    );
    frame(
        dir.path(),
        &[
            "artists",
            "visible=已选 2",
            "label=Artist 10",
            "visible=已选 1",
            "label=已选",
            "visible=Artist 10",
            "absent=Artist 2",
            "absent=Studio 01",
            "back",
        ],
        &["page=1/1 count=1 first=42 ", "artist=Artist 10 "],
    );
    frame(
        dir.path(),
        &[],
        &["page=1/1 count=1 first=42 ", "artist=Artist 10 "],
    );
}

#[test]
fn exception_filter_toggles_without_mutating_checks_or_archiving() {
    let dir = artists();
    Connection::open(dir.path().join("sample.db"))
        .unwrap()
        .execute(
            "UPDATE account SET status='pending_archive' WHERE account_uid='73012'",
            [],
        )
        .unwrap();
    frame(
        dir.path(),
        &[
            "artists",
            "label=异常筛选",
            "visible=Artist 2",
            "absent=Artist 10",
            "visible=已选总数 1 · 当前筛选内已选 0",
            "label=异常筛选",
            "visible=Artist 10|Studio 01",
        ],
        &["artist=Studio 01 "],
    );
    let feed = json(dir.path(), &["review", "feed"]);
    assert_eq!(feed["cards"][0]["code"], "A03");
    assert_eq!(feed["cards"][0]["items"][0]["uid"], "73012");
}
