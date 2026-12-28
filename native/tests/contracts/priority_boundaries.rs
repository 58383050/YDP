use super::filtered_counts::selected;
use super::*;
use serde_json::json;
use std::fs;

const SOURCES: &str = r#"
    INSERT INTO work_source(work_id,source,source_pid,posted_at)
        VALUES(1,'P','101',1),(1,'D','102',1),(1,'S','103',1);
    INSERT INTO artist_name(id,artist_id,name,source) VALUES(2,1,'Dan','D'),(3,1,'Pix','P');
    UPDATE artist SET source_names='{"y":1,"d":2,"p":3}' WHERE id=1;
    INSERT INTO source_adapter(source,state,target_domain)
        VALUES('S','pending_verification','https://www.sakugabooru.com');
    UPDATE source_priority SET position=CASE source
        WHEN 'D' THEN 0 WHEN 'P' THEN 2 ELSE 3 END WHERE dimension='image';
    INSERT INTO source_priority(dimension,source,position) VALUES('image','S',1);"#;

macro_rules! sources {
    ($($name:ident, $ea:literal, $state:literal, $lost:literal, $reject:literal,
        $post:literal, $hidden:literal, $order:literal, $artist:literal;)+) => {$(
        #[test]
        fn $name() {
            let d = seeded(SOURCES);
            let root = d.path();
            inject(root, &format!("UPDATE source_adapter SET state='{}' WHERE source='S';
                UPDATE work_source SET status='unavailable_confirmed'
                    WHERE work_id=1 AND instr('{}',source)>0;
                UPDATE artist_name SET is_falsified=1 WHERE instr('{}',CAST(id AS TEXT))>0;",
                $state,$lost,$reject));
            let old = fs::read(root.join("covers/1.webp")).unwrap();
            let last = gui(root, &["settings","label=深色主题","back","open",
                concat!("visible=",$post),concat!("absent=",$hidden),concat!("visible=",$artist)]);
            assert!(last.contains($order), "{} {last}", $ea);
            assert!(last.contains(concat!("artist=",$artist," ")), "{} {last}", $ea);
            assert_eq!(fs::read(root.join("covers/1.webp")).unwrap(),old,"{}", $ea);
            assert_eq!(json(root,&["download","history"])["history"],json!([]),"{}", $ea);
        }
    )+};
}

// The persisted order is deliberately inconsistent with today's core order.
// Each case observes all three consumers, including a conflicting name source.
sources! {
    core_first, "EA-514-01", "active","","","Y 1","S 103","image=Y tags=Y","Studio 01";
    new_site_unverified, "EA-516-02", "pending_verification","Y","1","P 101","S 103","image=P tags=D","Dan";
    verified_slot, "EA-516-01", "active","Y","1","S 103","D 102","image=S tags=S","Dan";
    disabled_site, "EA-516-04", "disabled","Y","12","P 101","S 103","image=P tags=D","Pix";
    theme_independent, "EA-515-04", "active","YS","1","P 101","D 102","image=P tags=D","Dan";
    name_is_not_image, "EA-LAT-ACCT-01", "disabled","YP","","D 102","P 101","image=D tags=D","Studio 01";
    name_fallback, "EA-LAT-ACCT-01", "active","","12","Y 1","P 101","image=Y tags=Y","Pix";
    classified_loss, "EA-514-03", "disabled","YD","1","P 101","S 103","image=P tags=P","Dan";
}

#[test]
fn new_site_acknowledgement_is_not_a_sort_or_selection_change() {
    for dismiss in [true, false] {
        let d = seeded(
            "UPDATE crawl_work SET initial_site=1,released_at=90 WHERE work_id=45;
            INSERT INTO artist(id,status) VALUES(2,'confirmed');
            INSERT INTO artist_name(artist_id,name,kind) VALUES(2,'Outside','current');
            UPDATE crawl_work SET artist_id=2,initial_site=1,released_at=100 WHERE work_id=150;
            INSERT INTO crawl_work(round_id,source,work_id,artist_id,created_at,
                release_state,initial_site,released_at) VALUES(1,'D',46,1,1,'released',1,120);",
        );
        let root = d.path();
        let watermark = || {
            let db = Connection::open(root.join("sample.db")).unwrap();
            // The artist watermark identifies the release, which carries the source.
            let mut query = db
                .prepare(
                    "SELECT a.artist_id,w.source,a.ack_released_at
                     FROM artist_new_site_ack a LEFT JOIN crawl_work w
                       ON w.artist_id=a.artist_id AND w.released_at=a.ack_released_at
                       AND w.initial_site=1 AND w.release_state='released'",
                )
                .unwrap();
            query
                .query_map([], |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)))
                .unwrap()
                .collect::<rusqlite::Result<Vec<(i64, String, i64)>>>()
                .unwrap()
        };
        let mut steps = vec![
            "absent=只看新站",
            "next",
            "next",
            "visible=新站（Y）刚入流 1 张作品",
            "absent=标为已看",
        ];
        if dismiss {
            steps.push("label=显示全部");
        } else {
            let subset = gui(
                root,
                &[
                    "next",
                    "visible=新站（Y）刚入流 1 张作品",
                    "label=只看新站",
                    "visible=返回全部",
                    "absent=显示全部",
                ],
            );
            assert!(
                subset.contains("page=1/1 count=1 first=45 "),
                "EA-672 {subset}"
            );
            assert!(watermark().is_empty(), "EA-672");
            steps.extend([
                "label=只看新站",
                "visible=仅看新站（Y）",
                "absent=显示全部",
                "visible=返回全部",
                "label=返回全部",
            ]);
        }
        steps.extend(["absent=只看新站", "absent=返回全部", "absent=标为已看"]);
        let last = gui(root, &steps);
        assert_eq!(watermark(), [(1, "Y".to_owned(), 90)], "EA-672");
        assert!(
            last.contains("page=3/4 count=40 first=81 "),
            "EA-672 {last}"
        );
        let reopened = gui(
            root,
            &[
                "next",
                "absent=只看新站",
                "artists",
                "label=有新站图",
                "visible=已选总数 1 · 当前筛选内已选 0|Outside",
                "visible=Y +1",
            ],
        );
        assert!(
            reopened.contains("page=2/4 count=40 first=41 "),
            "EA-513-04 {reopened}"
        );
        selected(&d, &[1]);
    }
}

#[test]
fn reviewed_archive_exit_does_not_rewrite_other_persistent_records() {
    let d = seeded(
        "INSERT INTO account(id,artist_id,platform,account_uid,status)
        VALUES(81,1,'P','900','pending_archive');
        INSERT INTO crawl_task(round_id,artist_id,created_at,updated_at) VALUES(1,1,1,1);
        INSERT INTO ui_pref(key,value) VALUES('import_select_only_new_artist','true');",
    );
    let root = d.path();
    inject(
        root,
        "INSERT INTO download_task(artist_id,work_id,page_index,url,ext,target_rel_path,
        status,attempts,run_epoch,created_at,updated_at,completed_at,source)
        VALUES(1,4,0,'','webp','old.webp','completed',1,1,1,2,2,'Y');",
    );
    let file = root.join("originals/old.webp");
    fs::create_dir_all(file.parent().unwrap()).unwrap();
    fs::copy(root.join("covers/4.webp"), &file).unwrap();
    let bytes = fs::read(&file).unwrap();
    let snapshot = || {
        let db = Connection::open(root.join("sample.db")).unwrap();
        [
            "artist",
            "artist_selection",
            "account",
            "crawl_task",
            "crawl_work",
            "work_source",
            "binding_candidate",
            "account_fault",
            "review_item",
            "download_task",
            "crawl_task_event",
        ]
        .map(|table| {
            let mut q = db
                .prepare(&format!("SELECT * FROM {table} ORDER BY 1"))
                .unwrap();
            let n = q.column_count();
            q.query_map([], |row| {
                (0..n)
                    .map(|i| row.get::<_, rusqlite::types::Value>(i))
                    .collect::<rusqlite::Result<Vec<_>>>()
            })
            .unwrap()
            .collect::<rusqlite::Result<Vec<_>>>()
            .unwrap()
        })
    };
    let first = gui(
        root,
        &[
            "artists",
            "label=异常筛选",
            "visible=待人工确认 1 位画师",
            "label=画师名 / 别名 / UID",
            "paste=missing",
            "visible=暂无匹配的画师",
        ],
    );
    assert!(first.contains("artist=Studio 01 "), "EA-SUP-13 {first}");
    let decided = json(root, &["review", "archive", "81", "reject"]);
    assert_eq!(decided["status"], "active", "EA-SUP-11");
    let before = snapshot();
    for _ in 0..2 {
        let last = gui(
            root,
            &[
                "artists",
                "visible=已选 1",
                "absent=missing",
                "label=异常筛选",
                "visible=待人工确认 0 位画师",
                "visible=暂无匹配的画师",
                "label=重置筛选",
                "visible=已选 1",
                "back",
            ],
        );
        assert!(last.contains("artist=Studio 01 "), "EA-513-04 {last}");
        assert_eq!(snapshot(), before, "EA-SUP-11");
        assert_eq!(fs::read(&file).unwrap(), bytes, "EA-SUP-13");
        let db = Connection::open(root.join("sample.db")).unwrap();
        let pref: String = db
            .query_row(
                "SELECT value FROM ui_pref WHERE key='import_select_only_new_artist'",
                [],
                |r| r.get(0),
            )
            .unwrap();
        assert_eq!(pref, "true", "EA-SUP-11");
    }
}

sources! {
    cross_site_image_order, "EA-552", "disabled","","1","Y 1","P 101","image=Y tags=Y","Dan";
    confirmed_loss, "EA-598", "disabled","P","1","Y 1","D 102","image=Y tags=Y","Dan";
}
