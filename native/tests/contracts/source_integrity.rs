use super::*;
use serde_json::json;
use std::fs;

#[test]
fn missing_cover_and_original_do_not_trigger_repair_or_create_review_evidence() {
    let d = seeded(
        "UPDATE crawl_work SET release_state='candidate' WHERE work_id NOT IN (3,4);
        INSERT INTO work_version(id,work_id,source,source_pid,created_at) VALUES(3,3,'Y','3',1);
        INSERT INTO local_file(artist_id,rel_path,present,owned,version_id)
        VALUES(1,'old/3.png',0,1,3);
        INSERT INTO review_item(kind,subject_key,evidence)
        VALUES('source_conflict','42','[{\"note\":\"separate\"}]');",
    );
    let root = d.path();
    let pending = || json(root, &["review", "pending"])["items"].clone();
    let before = pending();
    assert_eq!(before[0]["evidence"][0]["note"], "separate", "EA-503-04");
    fs::remove_file(root.join("covers/3.webp")).unwrap();
    let last = gui(
        root,
        &[
            "label=仅排除已下载",
            "visible=暂无封面",
            "open",
            "visible=Y 3",
        ],
    );
    assert!(last.contains("original=false"), "EA-503-02 {last}");
    assert!(!root.join("covers/3.webp").exists(), "EA-503-02");
    assert_eq!(pending(), before, "EA-503-04");
    assert_eq!(
        json(root, &["download", "panel"])["running"],
        json!([]),
        "EA-503-03"
    );
}

#[test]
fn unavailable_sites_change_only_the_eligible_dimension() {
    let d = seeded(
        r#"INSERT INTO work_source(work_id,source,source_pid,posted_at)
        VALUES(1,'P','101',1),(1,'D','102',1);
        INSERT INTO artist_name(id,artist_id,name,source) VALUES(2,1,'Dan','D'),(3,1,'Pix','P');
        UPDATE artist SET source_names='{"y":1,"d":2,"p":3}' WHERE id=1;
        INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at)
        VALUES(1,'["old-blue"]','Y',1);"#,
    );
    let root = d.path();
    let cover = fs::read(root.join("covers/1.webp")).unwrap();
    for (lost, post, expected, hidden) in [
        ("none", "Y 1", "image=Y tags=Y", "D 102"),
        ("Y", "P 101", "image=P tags=D", "Y 1"),
        ("P", "D 102", "image=D tags=D", "P 101"),
    ] {
        inject(
            root,
            &format!(
                "UPDATE work_source SET status='unavailable_confirmed' WHERE work_id=1 AND source='{lost}'"
            ),
        );
        let last = gui(
            root,
            &[
                "open",
                &format!("visible={post}"),
                &format!("absent={hidden}"),
            ],
        );
        assert!(last.contains(expected), "EA-1072 {last}");
        assert!(last.contains("artist=Studio 01 "), "EA-516-05 {last}");
        assert!(last.contains("detail=1 "), "EA-668 {last}");
        assert_eq!(
            fs::read(root.join("covers/1.webp")).unwrap(),
            cover,
            "EA-595"
        );
        assert_eq!(
            json(root, &["download", "history"])["history"],
            json!([]),
            "EA-514-03"
        );
    }
    inject(
        root,
        r#"UPDATE work_meta SET tags_json='["new-green"]',meta_source='D',updated_at=2 WHERE work_id=1;
        UPDATE artist_name SET is_falsified=1 WHERE id=1;"#,
    );
    let last = gui(
        root,
        &[
            "open",
            "visible=Dan",
            "visible=new-green",
            "absent=old-blue",
            "visible=D 102",
        ],
    );
    assert!(
        last.contains("artist=Dan ") && last.contains("image=D tags=D"),
        "EA-514-03 {last}"
    );
}

#[test]
fn disabled_optional_provider_keeps_its_records_and_cannot_displace_y() {
    let d = seeded(
        "INSERT INTO source_adapter(source,state,target_domain)
        VALUES('S','pending_verification','https://www.sakugabooru.com');
        INSERT INTO source_priority(dimension,source,position) VALUES('image','S',-1);
        INSERT INTO work_source(work_id,source,source_pid,posted_at) VALUES(1,'S','999',1);",
    );
    let root = d.path();
    for (state, image) in [
        ("pending_verification", "Y"),
        ("active", "S"),
        ("disabled", "Y"),
        ("active", "S"),
    ] {
        inject(
            root,
            &format!("UPDATE source_adapter SET state='{state}' WHERE source='S'"),
        );
        let last = gui(
            root,
            &[
                "open",
                if image == "S" {
                    "visible=S 999"
                } else {
                    "absent=S 999"
                },
            ],
        );
        assert!(
            last.contains(&format!("image={image} ")),
            "EA-60 {state} {last}"
        );
        assert!(last.contains("artist=Studio 01 "), "EA-516-05 {last}");
    }
    let db = Connection::open(root.join("sample.db")).unwrap();
    assert_eq!(
        db.query_row(
            "SELECT count(*) FROM work_source WHERE work_id=1 AND source='S' AND source_pid='999'",
            [],
            |r| r.get::<_, i64>(0)
        )
        .unwrap(),
        1,
        "EA-60"
    );
}

#[test]
fn short_edge_becomes_known_then_a_new_version_qualifies() {
    let d = seeded(
        r#"UPDATE crawl_work SET release_state='candidate' WHERE work_id NOT IN (3,4);
        INSERT INTO work_version(work_id,source,source_pid,resolution,created_at)
        VALUES(3,'Y','3','1700x',1),(4,'Y','4','900x900',1);
        INSERT INTO ui_pref(key,value) VALUES('waterfall_resolution_filter',
        '{"enabled":true,"root":{"kind":"cmp","axis":"height","op":"gte","value":900}}');"#,
    );
    let root = d.path();
    for (change, n, first) in [
        ("SELECT 1", 2, 3),
        (
            "UPDATE work_version SET resolution='1700x899' WHERE work_id=3",
            1,
            4,
        ),
        (
            "INSERT INTO work_version(work_id,source,source_pid,resolution,created_at) VALUES(3,'Y','3','1700x900',2)",
            2,
            3,
        ),
    ] {
        inject(root, change);
        let last = gui(root, &["open", &format!("visible=Y {first}")]);
        assert!(
            last.contains(&format!("count={n} first={first} ")),
            "EA-LAT-ADJ-09 {last}"
        );
    }
    let last = gui(
        root,
        &[
            "open",
            "visible=1700x900",
            "absent=1700x899",
            "label=›",
            "visible=Y 4",
        ],
    );
    assert!(last.contains("detail=4 "), "EA-602 {last}");
    let db = Connection::open(root.join("sample.db")).unwrap();
    assert_eq!(db.query_row("SELECT count(DISTINCT resolution) FROM work_version WHERE work_id=3 AND source_pid='3'",[],|r|r.get::<_,i64>(0)).unwrap(),2,"EA-601");
}

#[test]
fn late_publication_uses_post_time_without_a_second_card() {
    let d = seeded(
        r#"UPDATE crawl_work SET release_state='candidate' WHERE work_id NOT IN (3,5);
        INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at) VALUES(4,'["R18"]','Y',1);"#,
    );
    let root = d.path();
    placement::order(&d, &[3, 5]);
    inject(
        root,
        "UPDATE crawl_work SET release_state='released',released_at=9999 WHERE work_id=4",
    );
    let last = gui(
        root,
        &[
            "open",
            "visible=Y 3",
            "label=›",
            "visible=Y 4",
            "visible=R18",
            "label=›",
            "visible=Y 5",
            "absent=R18",
        ],
    );
    assert!(last.contains("count=3 first=3 "), "EA-1069 {last}");
    assert!(last.contains("visited=3 "), "EA-599 {last}");
    assert!(last.contains("detail=5 "), "EA-870 {last}");
}

#[test]
fn offline_local_detail_preserves_thumbnail_and_never_queues_a_transfer() {
    let d = local_image::originals();
    let root = d.path();
    let file = root.join("originals/studio/saved.png");
    image::RgbImage::new(37, 29).save(&file).unwrap();
    let bytes = fs::read(&file).unwrap();
    let cover = fs::read(root.join("covers/1.webp")).unwrap();
    for _ in 0..2 {
        let last = gui(
            root,
            &[
                "next",
                "label=只看新站",
                "open",
                "visible=Y 1",
                "label=旋转",
            ],
        );
        assert!(last.contains("original=true"), "EA-811 {last}");
        assert_eq!(fs::read(&file).unwrap(), bytes, "EA-887");
        assert_eq!(
            fs::read(root.join("covers/1.webp")).unwrap(),
            cover,
            "EA-91"
        );
        assert_eq!(
            json(root, &["download", "panel"])["running"],
            json!([]),
            "EA-1035"
        );
        assert_eq!(
            json(root, &["download", "history"])["history"],
            json!([]),
            "EA-1035"
        );
    }
}
