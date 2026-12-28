//! Binding of late paging decisions to the public decision register.
use super::super::read;

macro_rules! decision {
    ($($name:ident, $ea:literal, $rule:literal, $scenario:literal, $limit:literal;)+) => {$(
        #[test]
        fn $name() {
            let ledger = read("ledger/DECISION_LEDGER.md");
            let key = $ea.strip_prefix("EA-").unwrap();
            let mut entries = ledger.split("### ").filter(|s| s.starts_with(key));
            let section = entries.next().expect($ea);
            assert!(entries.next().is_none(), "duplicate {}", $ea);
            let decision = $rule.split_once(' ').unwrap().0;
            let header = section.lines().next().unwrap();
            assert!(header.contains(decision) && header.ends_with("B04-01"), "{}", $ea);
            let mut rules = section.lines().filter_map(|s| s.strip_prefix("- 原文（逐字）："));
            assert_eq!(rules.next(), Some($rule), "{}", $ea);
            assert_eq!(rules.next(), None, "{}", $ea);
            for (field, text) in [("- 验收断言：", $scenario), ("- 约束（回 02，不新增裁决）：", $limit)] {
                assert!(section.lines().any(|s| s.starts_with(field) && s.contains(text)),
                    "{} missing {text}", $ea);
            }
        }
    )+};
}

decision! {
    fold_on_page_return, "EA-SUP-08", "D020-1 在独立「抓取成果」页，同一实际批次、同一画师筛选范围内，翻到其他画师分页后再返回原页，之前在该页展开的画师组全部收起，不恢复展开状态。", "A、B 均为收起态", "不改批次、排序、每页 20 位与筛选保留";
    restart_on_first, "EA-SUP-09", "D020-2 程序重启后，独立「抓取成果」页不恢复上次选中的画师页码，回到第 1 页。", "不出现上次的页码残留", "分栏比例仍照旧跨重启保存";
    clamp_reduced_batch, "EA-SUP-10", "D020-3 可信当前批次变化使画师数量或最大页号减少、原选中页码超出有效范围时，钳到最后一页；不显示不存在的页码，不伪造该页内容。", "页码条不出现 4—15", "不得为保住页码而保留已不属于当前批次的画师";
}


use crate::{desktop_fixture::sample, reader::frame};
use rusqlite::Connection;

// Twenty Y participants and one D participant. Staggered activity timestamps
// and duplicate participation for the first owner must not change page size.
fn paged() -> tempfile::TempDir {
    let dir = sample();
    let db = Connection::open(dir.path().join("sample.db")).unwrap();
    db.execute_batch(r#"INSERT INTO crawl_round(id,batch_id,kind,status,started_at)
        VALUES(25,'native/pages','incremental','running',10);
        WITH RECURSIVE n(i) AS (SELECT 101 UNION ALL SELECT i+1 FROM n WHERE i<122)
        INSERT INTO artist(id,status) SELECT i,'confirmed' FROM n;
        INSERT INTO artist_name(artist_id,name,kind)
            SELECT id,printf('Owner %02d',id-100),'current' FROM artist WHERE id>=101;
        INSERT INTO crawl_participation(batch_id,artist_id,source,first_at)
            SELECT 'native/pages',id,CASE WHEN id=121 THEN 'D' ELSE 'Y' END,300-id
            FROM artist WHERE id BETWEEN 101 AND 121;
        INSERT INTO crawl_participation(batch_id,artist_id,source,first_at)
            VALUES('native/pages',101,'D',200);
        INSERT INTO crawl_task(artist_id,round_id,status,created_at,updated_at,progress_json)
            SELECT artist_id,25,'done',first_at,first_at+1,json_object('site',source)
            FROM crawl_participation WHERE batch_id='native/pages';"#).unwrap();
    dir
}

fn page(dir: &tempfile::TempDir, actions: &[&str]) {
    let mut steps = vec!["viewport=1200x2400","crawl","label=抓取成果","visible=抓取来源",
        "visible=Owner 01|Owner 02|Owner 20","absent=Owner 21","absent=Owner 22"];
    steps.extend_from_slice(actions);
    frame(dir.path(),&steps,&["panel=Some(Crawl)","page=1/4 count=40 first=1 "]);
    let db = Connection::open(dir.path().join("sample.db")).unwrap();
    assert_eq!(db.query_row("SELECT count(DISTINCT artist_id),count(*) FROM crawl_participation
        WHERE batch_id='native/pages'",[],|r|Ok((r.get::<_,i64>(0)?,r.get::<_,i64>(1)?)))
        .unwrap(),(21,22));
}

#[test]
fn restart_resets_the_result_page_and_does_not_add_nonparticipants() {
    let d = paged();
    page(&d,&["label=2","visible=Owner 21","absent=Owner 20","absent=Owner 22"]);
    page(&d,&["label=2","visible=Owner 21","label=1","visible=Owner 01","absent=Owner 21"]);
}

#[test]
fn last_page_disappears_when_only_twenty_owners_qualify() {
    page(&paged(),&["label=2","visible=Owner 21","label=Y","visible=已选 1 个来源",
        "visible=Owner 01|Owner 20","absent=Owner 21","absent=Owner 22",
        "label=D","visible=已选 2 个来源","label=2","visible=Owner 21","absent=Owner 01"]);
}

#[test]
fn groups_expand_independently_and_fold_after_page_return() {
    page(&paged(), &["absent=YID","absent=DID","label=Owner 01",
        "visible=DID","label=Owner 02","visible=DID","visible=YID",
        "label=Owner 01","absent=DID","visible=YID","label=Owner 01",
        "visible=DID","label=2","visible=Owner 21","label=1",
        "visible=Owner 01|Owner 02","absent=YID","absent=DID"]);
}
