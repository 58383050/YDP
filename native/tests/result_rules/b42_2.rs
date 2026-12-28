//! Observable inputs to the results page. The task panel is a separate surface:
//! its frames can prove source summaries and isolation, not result filters or KPI layout.
use crate::desktop_fixture::{command, run, sample};
use rusqlite::Connection;
use serde_json::{Value, json};
use std::path::Path;

use crate::transport;

fn library() -> tempfile::TempDir {
    let dir = sample();
    Connection::open(dir.path().join("sample.db")).unwrap().execute_batch(
        "INSERT INTO artist(id,status) VALUES(2,'confirmed'),(3,'confirmed');
         INSERT INTO artist_name(artist_id,name,kind) VALUES
            (2,'Studio 02','current'),(3,'Outside','current');
         INSERT INTO artist_fetch_scope VALUES(1),(2);
         INSERT INTO account(id,artist_id,platform,account_uid) VALUES
            (11,1,'Y','ink'),(12,2,'D','paper'),(13,1,'G','amber'),
            (14,2,'S','blue'),(15,2,'G','violet'),(16,3,'Y','outside'),
            (17,1,'unregistered','denied'),(18,1,'P','77');"
    ).unwrap();
    dir
}

fn monitor(root: &Path, name: &str) -> Value {
    serde_json::from_str(&run(root, &["crawl", "monitor", name])).unwrap()
}

fn fetch(root: &Path, port: u16, batch: &str, limit: &str, ids: &[&str]) -> Value {
    let route = format!("local:{port}");
    let mut args = vec!["crawl", "rescan", batch, &route, limit];
    args.extend_from_slice(ids);
    let result: Value = serde_json::from_str(&run(root, &args)).unwrap();
    assert_eq!(result["batch"], format!("native/{batch}"));
    assert_eq!(monitor(root, batch), result);
    result
}

fn rows(root: &Path, sql: &str, name: &str) -> Value {
    let db = Connection::open(root.join("sample.db")).unwrap();
    let mut query = db.prepare(sql).unwrap();
    let values = query.query_map([format!("native/{name}")], |r| r.get::<_, String>(0))
        .unwrap().map(|s| serde_json::from_str(&s.unwrap()).unwrap()).collect();
    Value::Array(values)
}

fn participants(root: &Path, name: &str) -> Value {
    rows(root, "SELECT json_array(artist_id,source,first_at) FROM crawl_participation
        WHERE batch_id=? ORDER BY artist_id,source", name)
}

fn works(root: &Path, name: &str) -> Value {
    rows(root, "SELECT json_array(w.artist_id,w.source,CAST(s.source_pid AS TEXT),
            w.release_state,s.image_count)
        FROM crawl_work w JOIN crawl_round r ON r.id=w.round_id
        JOIN work_source s ON s.work_id=w.work_id AND s.source=w.source
        WHERE r.batch_id=? ORDER BY w.artist_id,w.source,s.source_pid", name)
}

fn frame(root: &Path, actions: &[&str]) {
    let mut args = vec!["headless", "crawl", "label=抓取任务", "visible=目录任务"];
    args.extend_from_slice(actions);
    args.extend(["back", "absent=目录任务", "visible=40 Posts - Page ["]);
    let log = run(root, &args);
    let last = log.lines().rev().find(|s| s.starts_with("peak=")).unwrap();
    assert!(last.contains("panel=None"), "{log}");
}

fn empty(_: usize, _: &str) -> (u16, Vec<u8>) {
    (200, b"[]".to_vec())
}

pub(super) fn reserve_space() {
    let d = library();
    let root = d.path();
    frame(root, &["visible=暂无抓取任务", "absent=其他来源", "absent=G   done   1 项   失败 0 次"]);
    let paths = transport::observe(empty, |port| {
        let before = fetch(root, port, "main", "1", &["11"]);
        frame(root, &["visible=Y   done   1 项   失败 0 次", "absent=其他来源",
            "absent=G   done   1 项   失败 0 次", "absent=S   done   1 项   失败 0 次", "absent=暂无抓取任务"]);
        assert_eq!(monitor(root, "main"), before);
    });
    assert_eq!(paths.len(), 1);
    assert!(paths[0].contains("tags=ink"));
}

pub(super) fn hidden_records() {
    let d = library();
    let root = d.path();
    let paths = transport::observe(|_, _| (200, br#"[{"id":810,"tags":"amber"}]"#.to_vec()),
        |port| {
            let first = fetch(root, port, "extra", "1", &["13"]);
            assert_eq!(first["tasks"][0]["last"]["count"], 1);
            let expected = json!([[1,"G","810","candidate",null]]);
            assert_eq!(works(root, "extra"), expected);
            for size in ["viewport=850x900", "viewport=1500x960"] {
                frame(root, &[size, "visible=G   queued   1 项   失败 0 次",
                    "absent=Y   queued   1 项   失败 0 次", "absent=完整收录作品"]);
                assert_eq!(monitor(root, "extra"), first);
                assert_eq!(works(root, "extra"), expected);
            }
        });
    assert_eq!(paths.len(), 1);
    assert!(paths[0].contains("tags=amber"));
}

pub(super) fn accepted_only() {
    let d = library();
    let root = d.path();
    let paths = transport::observe(empty, |port| {
        let route = format!("local:{port}");
        for (id, reason) in [("17","unsupported public catalog"), ("16","unmanaged artist")] {
            let result = command(root, &["crawl","rescan","blocked",&route,"2","13",id]);
            assert!(!result.status.success());
            assert!(String::from_utf8_lossy(&result.stderr).contains(reason), "{result:?}");
            assert_eq!(monitor(root,"blocked")["tasks"], json!([]));
            assert_eq!(participants(root,"blocked"), json!([]));
        }
        let data = fetch(root,port,"extras","2",&["14","13","14"]);
        let tasks = &data["tasks"];
        assert_eq!(tasks.as_array().unwrap().len(), 2);
        assert_eq!(participants(root,"extras"), json!([
            [1,"G",tasks[1]["last"]["start"]], [2,"S",tasks[0]["last"]["start"]]
        ]));
        frame(root, &["visible=G   done   1 项   失败 0 次",
            "visible=S   done   1 项   失败 0 次", "absent=unregistered", "absent=Y   done   1 项   失败 0 次"]);
    });
    assert_eq!(paths.len(), 2);
    for tag in ["tags=amber","tags=blue"] {
        assert_eq!(paths.iter().filter(|p| p.contains(tag)).count(), 1);
    }
}

pub(super) fn replace_owner() {
    let d = library();
    let root = d.path();
    let paths = transport::observe(|i, _| if i == 0 {
        (200, br#"[{"id":900,"tags":"amber"}]"#.to_vec())
    } else { empty(i, "") }, |port| {
        let old = fetch(root,port,"before","1",&["13"]);
        let new = fetch(root,port,"after","1",&["15"]);
        assert_eq!(new["tasks"][0]["artist"], 2);
        assert_eq!(new["tasks"][0]["last"]["count"], 0);
        assert_eq!(participants(root,"after"), json!([[2,"G",new["tasks"][0]["last"]["start"]]]));
        assert_eq!(works(root,"after"), json!([]));
        assert_eq!(monitor(root,"before"), old);
        assert_eq!(works(root,"before"), json!([[1,"G","900","candidate",null]]));
    });
    assert_eq!(paths.len(), 2);
    assert!(paths[0].contains("tags=amber") && paths[1].contains("tags=violet"));
}

pub(super) fn no_cross_owner() {
    let d = library();
    let root = d.path();
    let paths = transport::observe(|_, path| {
        let body = if path.contains("tags=ink") {
            r#"[{"id":900,"tags":"ink"},{"id":900,"tags":"ink"}]"#
        } else {
            r#"[{"id":900,"tag_string":"paper"}]"#
        };
        (200, body.as_bytes().to_vec())
    }, |port| {
        let result = fetch(root,port,"collision","2",&["11","12"]);
        assert_eq!(result["tasks"][0]["last"]["count"], 2);
        assert_eq!(result["tasks"][1]["last"]["count"], 1);
        assert_eq!(works(root,"collision"), json!([
            [1,"Y","900","candidate",null], [2,"D","900","candidate",null]
        ]));
        assert_eq!(works(root,"missing"), json!([]));
    });
    assert_eq!(paths.len(), 2);
    assert!(paths.iter().any(|p| p.contains("tags=paper")));
}

pub(super) fn zero_added() {
    let d = library();
    let root = d.path();
    let paths = transport::observe(|_, _| (200, br#"[{"id":41,"tags":"ink"}]"#.to_vec()),
        |port| {
            let report = fetch(root,port,"known","1",&["11","11"]);
            let task = &report["tasks"][0];
            assert_eq!(task["last"]["count"], 1);
            assert_eq!(works(root,"known"), json!([[1,"Y","41","checked",null]]));
            assert_eq!(participants(root,"known"), json!([[1,"Y",task["last"]["start"]]]));
        });
    assert_eq!(paths.len(), 1);
}

pub(super) fn default_all() {
    let d = library();
    let root = d.path();
    let paths = transport::observe(empty, |port| {
        let scan = |budget| fetch(root,port,"live",budget,&["12","11","13"]);
        let start = scan("1");
        let first = &start["tasks"][1];
        assert_eq!(first["last"]["count"], 0);
        assert_eq!(start["tasks"][0]["requests"], 0);
        assert_eq!(start["tasks"][2]["requests"], 0);
        assert_eq!(participants(root,"live"), json!([[1,"Y",first["last"]["start"]]]));
        let done = scan("2");
        let t = &done["tasks"];
        let expected = json!([[1,"G",t[2]["last"]["start"]], [1,"Y",first["last"]["start"]],
            [2,"D",t[0]["last"]["start"]]]);
        assert_eq!(participants(root,"live"), expected);
        assert_eq!(works(root,"live"), json!([]));
        assert_eq!(scan("3"), done);
        assert_eq!(participants(root,"live"), expected);
    });
    assert_eq!(paths.len(), 3);
    assert!(paths[0].contains("tags=ink"));
}

pub(super) fn no_zero() {
    let d = library();
    let root = d.path();
    let paths = transport::observe(|i, _| if i == 0 {
        (200, br#"[{"id":987,"tags":"ink"},{"id":0,"tags":"ink"}]"#.to_vec())
    } else { empty(i, "") }, |port| {
        let scan = || fetch(root,port,"retry","1",&["11"]);
        let failed = scan();
        let row = &failed["tasks"][0];
        assert_eq!(row["last"]["result"], "invalid_catalog");
        assert!(row["last"].get("count").is_none());
        assert_eq!(works(root,"retry"), json!([]));
        frame(root, &["viewport=850x900","visible=Y   failed_retryable   1 项   失败 1 次",
            "absent=完整收录作品 0","absent=新收录图片页 0"]);
        let done = scan();
        let recovered = &done["tasks"][0];
        assert_eq!(recovered["task"], row["task"]);
        assert_eq!(recovered["status"], "done");
        assert_eq!(recovered["last"]["count"], 0);
        assert_eq!(participants(root,"retry"), json!([[1,"Y",row["last"]["start"]]]));
        assert_eq!(works(root,"retry"), json!([]));
    });
    assert_eq!(paths.len(), 2);
    assert_eq!(paths[0], paths[1]);
}

pub(super) fn verified_only() {
    let d = library();
    let root = d.path();
    let paths = transport::observe(|_, _| (429, b"{}".to_vec()), |port| {
        let initial = fetch(root,port,"limited","1",&["18"]);
        let task = &initial["tasks"][0];
        assert_eq!(task["last"]["result"], "http_429");
        assert!(task["updated"].as_i64().unwrap() > 0);
        assert!(task["last"].get("count").is_none());
        frame(root, &["viewport=1500x960","visible=P   failed_retryable   1 项   失败 1 次",
            "idle","absent=最近核实","absent=核实时间待核实","absent=刚刚核实"]);
        assert_eq!(monitor(root,"limited"), initial);
        assert_eq!(works(root,"limited"), json!([]));
    });
    assert_eq!(paths, ["/ajax/user/77/profile/all"]);
}
