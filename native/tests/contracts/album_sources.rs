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
