//! docs/work-dedup-strategy.md §1 and phase 4 decision 10.
//! Pre-associated pages exercise presentation, not automatic identification.
use super::albums::album;
use super::*;

fn versions() -> TempDir {
    let d = album();
    inject(
        d.path(),
        r#"UPDATE work_source SET posted_at=100 WHERE work_id=3;
        INSERT INTO work_source(work_id,source,source_pid,posted_at,image_count)
        VALUES(3,'Y','303',98,12),(3,'D','203',99,12);
        INSERT INTO work_version(work_id,source,source_pid,page_key,resolution,created_at)
        VALUES(3,'D','203','p10','2100x900',4),(3,'Y','303','p1','799x600',5),
              (3,'D','203','p1','2000x900',6),(3,'Y','303','p0','800x500',7);
        INSERT INTO ui_pref(key,value) VALUES('waterfall_resolution_filter',
        '{"enabled":true,"root":{"kind":"cmp","axis":"width","op":"gte","value":800}}');"#,
    );
    d
}

#[test]
fn qualifying_source_is_chosen_per_page_without_splitting_or_copying_siblings() {
    let d = versions();
    for (width, second, size) in [(900, "P 3", "900x600"), (799, "D 203", "2000x900")] {
        inject(
            d.path(),
            &format!("UPDATE work_version SET resolution='{width}x600' WHERE id=2;"),
        );
        for (key, post, resolution, position) in [
            ("p0", "Y 303", "800x500", 1),
            ("p1", second, size, 2),
            ("p10", "P 3", "1600x900", 11),
        ] {
            let mut steps = vec!["open"];
            steps.extend(vec![
                "label=›";
                match key {
                    "p0" => 0,
                    "p1" => 1,
                    _ => 2,
                }
            ]);
            let title = format!("visible={post}");
            let dimensions = format!("visible={resolution}");
            let index = format!("visible=第 {position} / 12 张");
            steps.extend([&title as &str, &dimensions, &index]);
            frame(d.path(), &steps, &["count=3 ", &format!("detail=3:{key} ")]);
        }
    }
}

#[test]
fn saving_a_lower_priority_version_excludes_exactly_that_page_across_sites() {
    let d = versions();
    inject(
        d.path(),
        "INSERT INTO local_file(artist_id,rel_path,present,owned,version_id)
        SELECT 1,'album/d.webp',1,1,id FROM work_version WHERE source='D' AND page_key='p1';",
    );
    frame(
        d.path(),
        &[
            "open",
            "visible=第 1 / 12 张",
            "label=›",
            "visible=第 11 / 12 张",
        ],
        &["count=2 ", "detail=3:p10 "],
    );
    inject(
        d.path(),
        "UPDATE local_file SET present=0 WHERE rel_path='album/d.webp';",
    );
    frame(
        d.path(),
        &[
            "label=仅排除已下载",
            "open",
            "label=›",
            "visible=第 2 / 12 张",
            "visible=900x600",
        ],
        &["count=3 ", "detail=3:p1 "],
    );
}

// F331:172. Start from recorded page evidence, without rewriting historical IDs.
#[test]
fn historical_gallery_links_fold_only_the_linked_pixiv_page_and_keep_manual_exceptions() {
    let d = album();
    inject(d.path(), "UPDATE crawl_work SET release_state='released' WHERE work_id BETWEEN 4 AND 6;
        UPDATE work_source SET source=CASE work_id WHEN 5 THEN 'R34' ELSE 'G' END
            WHERE work_id BETWEEN 4 AND 6;
        INSERT INTO work_dedup_pair(artist_id,work_id,page_key,peer_work_id,decision,basis,updated_at)
        VALUES(1,3,'p1',4,'md5_equal','md5',1),(1,3,'p1',5,'md5_equal','md5',2),
              (1,3,'p0',6,'manual_separated','manual',3)");
    for _ in 0..2 {
        let log = run(d.path(), &["headless","geometry"]);
        let mut keys = log.lines().filter_map(|s| s.strip_prefix("card="))
            .map(|s| s.split_whitespace().next().unwrap()).collect::<Vec<_>>();
        keys.sort_unstable();
        assert_eq!(keys, ["3:p0","3:p1","3:p10","6"]);
    }
    run(d.path(), &["storage","backup","observed.db"]);
    let db = Connection::open(d.path().join("observed.db")).unwrap();
    for (id, site) in [(4,"G"),(5,"R34"),(6,"G")] {
        let source: String = db.query_row("SELECT source FROM work_source
            WHERE work_id=?1 AND source_pid=CAST(?1 AS TEXT)", [id], |r| r.get(0)).unwrap();
        assert_eq!(source, site);
    }
}
