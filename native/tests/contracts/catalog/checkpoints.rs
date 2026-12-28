use super::super::transport;
use super::admissions::records;
use super::*;
use serde_json::json;

// A late retry on an older round must not change the owner, receipt,
// or candidate set of a newer round, even when both saw the same PID.
fn retry(ea: &str, id: &str, owner: i64, site: &'static str, pid: i64, failure: u16) {
    let d = library();
    let root = d.path();
    inject(root, "INSERT INTO account(id,artist_id,platform,account_uid)
        VALUES(8,2,'G','guest'); UPDATE account SET first_full_done=0;");
    let calls = transport::observe(move |i,_| {
        let post = |n| json!({"id":n,"tags":"blue","tag_string":"blue"});
        let body = match i {
            0 => json!([post(pid)]),
            2 if failure != 200 => return (failure,vec![]),
            2 => json!([post(pid+1),post(0)]),
            3 => json!([post(pid),post(pid+1)]),
            5 => json!([post(pid+1)]),
            _ => json!([]),
        };
        (200,body.to_string().into_bytes())
    }, |port| {
        let route = format!("local:{port}");
        let read = |name| json(root, &["crawl","monitor",name]);
        let step = |name| {
            let batch = json(root, &["crawl","rescan",name,&route,"1",id,id]);
            assert_eq!(batch, read(name), "{ea}");
            let rows = batch["tasks"].as_array().unwrap();
            assert_eq!(rows.len(),1,"{ea}");
            let task = &rows[0];
            assert_eq!(task["site"], site, "{ea}");
            assert_eq!(task["artist"], owner, "{ea}");
            assert_eq!(task["last"]["end"], task["updated"], "{ea}");
            task.clone()
        };
        let old = step("z-old");
        assert_eq!(old["last"]["count"],1,"{ea}");
        let ended = step("z-old");
        assert_eq!(old["task"],ended["task"],"{ea}");
        assert_eq!(ended["status"],"done","{ea}");
        let initial = records(root,"z-old");
        assert_eq!(initial.len(),1,"{ea}");
        assert_eq!(initial[0].4,"candidate","{ea}");
        let bad = step("a-retry");
        assert_eq!(bad["status"],"failed_retryable","{ea}");
        assert_eq!(bad["last"]["result"], if failure == 200 {
            "invalid_catalog".to_string()
        } else { format!("http_{failure}") }, "{ea}");
        assert!(bad["last"].get("count").is_none(),"{ea}");
        assert!(records(root,"a-retry").is_empty(),"{ea}");
        let page = step("m-current");
        assert_eq!(page["last"]["count"],2,"{ea}");
        let current = step("m-current");
        assert_eq!(current["last"]["count"],0,"{ea}");
        assert_eq!(current["status"],"done","{ea}");
        let rows = records(root,"m-current");
        assert_eq!(rows.len(),2,"{ea}");
        assert_eq!(rows[0].2,initial[0].2,"{ea}");
        assert_eq!(rows[0].4,"checked","{ea}");
        assert_eq!(rows[1].4,"candidate","{ea}");
        assert_ne!(rows[1].2,rows[0].2,"{ea}");
        let summary = format!("visible={site}   failed_retryable   1 项   失败 1 次");
        let done = format!("visible={site}   done   2 项   失败 0 次");
        let screen = gui(root, &["next","crawl",&summary,&done,"absent=全局抓取历史",
            "click=988,32","visible=40 Posts - Page [","open","visible=Y 41","back",
            "crawl",&summary,&done,"back"]);
        assert!(screen.contains("page=2/4 count=40 first=41 "),"{ea} {screen}");
        assert_eq!(read("a-retry")["tasks"][0],bad,"{ea}");
        let fix = step("a-retry");
        assert_eq!(fix["last"]["count"],1,"{ea}");
        let resolved = step("a-retry");
        assert_eq!(resolved["task"],bad["task"],"{ea}");
        assert_eq!(resolved["requests"],3,"{ea}");
        assert_eq!(resolved["status"],"done","{ea}");
        assert_eq!(resolved["failures"],0,"{ea}");
        let late = records(root,"a-retry");
        assert_eq!(late.len(),1,"{ea}");
        assert_eq!(late[0].2,rows[1].2,"{ea}");
        assert_eq!(late[0].4,"checked","{ea}");
        assert_eq!(records(root,"m-current"),rows,"{ea}");
        assert_eq!(records(root,"z-old"),initial,"{ea}");
        assert_eq!(read("z-old")["tasks"][0],ended,"{ea}");
        assert_eq!(read("m-current")["tasks"][0],current,"{ea}");
        assert_eq!(json(root, &["download","history"])["history"],json!([]),"{ea}");
        let log = json(root, &["review","diagnostics"]);
        let events = log["requests"].as_array().unwrap();
        assert_eq!(events.len(),7,"{ea}");
        for (row, receipt) in events.iter().zip([resolved,fix,current,page,bad,ended,old]) {
            assert_eq!(row["taskId"],receipt["task"],"{ea}");
            assert_eq!(row["ts"],receipt["updated"],"{ea}");
        }
    });
    let expected = [1, 2, 1, 1, 2, 1, 2].map(|page| match (site, id) {
        ("Y", "1") => format!("/post.json?page={page}&limit=100&tags=picked"),
        ("Y", "2") => format!("/post.json?page={page}&limit=100&tags=second"),
        ("D", "3") => format!("/posts.json?page={page}&limit=100&tags=third"),
        ("G", "8") => format!(
            "/index.php?page=dapi&s=post&q=index&json=1&pid={}&limit=100&tags=guest",
            page - 1
        ),
        _ => unreachable!(),
    });
    assert_eq!(calls, expected, "{ea}");
}

macro_rules! history {
    ($($case:ident, $ea:literal, $id:literal, $owner:literal, $site:literal, $pid:literal, $code:literal;)+) => {$(
        #[test]
        fn $case() {
            eprintln!("{}", $ea);
            retry($ea,$id,$owner,$site,$pid,$code);
        }
    )+};
}

history! {
    inspected_not_retained, "EA-136", "1",1,"Y",9101,200;
    linked_recovery, "EA-316-07", "2",2,"Y",9201,503;
    detail_timeline, "EA-317-06", "3",2,"D",9301,200;
    replay_evidence, "EA-318-06", "8",2,"G",9401,503;
    separate_histories, "EA-328-01", "1",1,"Y",9501,503;
    older_round_intact, "EA-328-03", "3",2,"D",9601,503;
    preserve_failure_chain, "EA-343-04", "2",2,"Y",9801,200;
    no_overwrite_by_retry, "EA-344-05", "3",2,"D",9901,200;
    history_after_switch, "EA-345-05", "8",2,"G",1051,200;
    recovery_without_recount, "EA-346-05", "1",1,"Y",1061,503;
    distinct_scope, "EA-436-03", "3",2,"D",1081,200;
    existing_values, "EA-450-03", "1",1,"Y",1091,200;
}
