use super::super::transport;
use super::*;
use serde_json::json;

// A registered supplemental source belongs only to the owner who
// actually participated. A rejected mixed request must leave no partial
// batch, including when the invalid account comes last.
fn owners(ea: &str, primary: &str, secondary: &str, guest: i64, bad: &str, op: &str) {
    let d = library();
    let root = d.path();
    inject(root, &format!("INSERT INTO account(id,artist_id,platform,account_uid) VALUES
        (6,1,'D','dan'),(7,2,'P','78'),(8,{guest},'G','guest'),(9,2,'{bad}','denied');"));
    let paths = transport::observe(|_, url| {
        let body = if url.contains("/profile/all") {
            r#"{"error":false,"body":{"illusts":[],"manga":[]}}"#
        } else {
            "[]"
        };
        (200, body.as_bytes().to_vec())
    }, |port| {
        let endpoint = format!("local:{port}");
        let read = |key| json(root, &["crawl","monitor",key]);
        let account = |id| match id {
            "1" => ("Y",1),
            "2" => ("Y",2),
            "3" => ("D",2),
            "5" => ("P",1),
            "6" => ("D",1),
            "7" => ("P",2),
            "8" => ("G",guest),
            _ => unreachable!(),
        };
        let start = |key, id| {
            let result = json(root, &["crawl",op,key,&endpoint,"2",id,id]);
            assert_eq!(read(key), result, "{ea}");
            let rows = result["tasks"].as_array().unwrap();
            assert_eq!(rows.len(), 1, "{ea}");
            let row = &rows[0];
            let (site,owner) = account(id);
            assert_eq!(row["artist"], owner, "{ea}");
            assert_eq!(row["site"], site, "{ea}");
            assert_eq!(row["last"]["lane"], format!("{site}/1/api"), "{ea}");
            assert_eq!(row["requests"], 1, "{ea}");
            assert_eq!(row["last"]["count"], 0, "{ea}");
            assert_eq!(row["status"], "done", "{ea}");
            result
        };
        let a = start("first",primary);
        let b = start("second",secondary);
        let c = start("extra","8");
        let reject = command(root, &["crawl",op,"illegal",&endpoint,"3",primary,"9"]);
        assert!(!reject.status.success(), "{ea}");
        assert!(String::from_utf8_lossy(&reject.stderr).contains("unsupported public catalog"),
            "{ea} {reject:?}");
        assert_eq!(read("illegal")["tasks"], json!([]), "{ea}");
        // A successful empty list still establishes participation. Neither
        // a registered account nor a rejected submission does so by itself.
        let participants = || {
            let db = Connection::open(root.join("sample.db")).unwrap();
            let mut query = db.prepare(
                "SELECT batch_id,artist_id,source,first_at FROM crawl_participation
                 WHERE batch_id LIKE 'native/%' ORDER BY batch_id"
            ).unwrap();
            query.query_map([], |row| Ok((
                row.get::<_,String>(0)?, row.get::<_,i64>(1)?,
                row.get::<_,String>(2)?, row.get::<_,i64>(3)?
            ))).unwrap().collect::<rusqlite::Result<Vec<_>>>().unwrap()
        };
        let members = participants();
        assert_eq!(members.len(), 3, "{ea}");
        for ((name,artist,site,at), batch) in members.iter().zip([&c,&a,&b]) {
            let row = &batch["tasks"][0];
            assert_eq!(batch["batch"], name.as_str(), "{ea}");
            assert_eq!(row["artist"], *artist, "{ea}");
            assert_eq!(row["site"], site.as_str(), "{ea}");
            assert_eq!(row["last"]["start"], *at, "{ea}");
        }
        let log = json(root, &["review","diagnostics"]);
        let events = log["requests"].as_array().unwrap();
        assert_eq!(events.len(),3,"{ea}");
        for (event,batch) in events.iter().zip([&c,&b,&a]) {
            assert_eq!(event["taskId"], batch["tasks"][0]["task"], "{ea}");
            assert_eq!(event["ts"], batch["tasks"][0]["updated"], "{ea}");
        }
        let mut steps = vec!["next","crawl","visible=G   done   1 项   失败 0 次",
            "absent=K   done","absent=Konachan","absent=全局抓取历史"];
        let labels = ["Y","P","D"].map(|site| {
            let n = [primary,secondary].iter().filter(|id| account(**id).0 == site).count();
            if n == 0 { format!("absent={site}   done") }
            else { format!("visible={site}   done   {n} 项   失败 0 次") }
        });
        steps.extend(labels.iter().map(String::as_str));
        steps.extend(["back","open","visible=Y 41"]);
        let screen = gui(root, &steps);
        assert!(screen.contains("detail=41 "), "{ea} {screen}");
        assert_eq!(read("extra"), c, "{ea}");
        assert_eq!(read("first"), a, "{ea}");
        assert_eq!(read("second"), b, "{ea}");
        assert_eq!(participants(), members, "{ea}");
        assert_eq!(json(root, &["review","diagnostics"])["requests"], log["requests"], "{ea}");
    });
    let expected = [primary, secondary, "8"].map(|id| match id {
        "1" => "/post.json?page=1&limit=100&tags=picked",
        "2" => "/post.json?page=1&limit=100&tags=second",
        "3" => "/posts.json?page=1&limit=100&tags=third",
        "5" => "/ajax/user/77/profile/all",
        "6" => "/posts.json?page=1&limit=100&tags=dan",
        "7" => "/ajax/user/78/profile/all",
        "8" => "/index.php?page=dapi&s=post&q=index&json=1&pid=0&limit=100&tags=guest",
        _ => unreachable!(),
    });
    assert_eq!(paths, expected, "{ea}");
}

macro_rules! sources {
    ($($case:ident, $ea:literal, $one:literal, $two:literal, $owner:literal, $bad:literal, $op:literal;)+) => {$(
        #[test]
        fn $case() {
            eprintln!("{}", $ea);
            owners($ea,$one,$two,$owner,$bad,$op);
        }
    )+};
}

sources! {
    independent_details, "EA-319-01", "5","7",1,"K","rescan";
    progress_is_not_history, "EA-319-03", "1","2",2,"unregistered","run";
    extensible_catalog, "EA-331-04", "6","7",2,"unregistered","rescan";
    available_records, "EA-333-02", "5","3",1,"K","run";
    registered_only, "EA-335-03", "1","3",1,"K","rescan";
    no_foreign_detail, "EA-338-01", "6","3",1,"unregistered","run";
    missing_supplement, "EA-338-02", "1","7",1,"K","rescan";
    no_empty_owner, "EA-338-03", "5","2",2,"K","run";
    no_inherited_data, "EA-339-03", "3","1",2,"unregistered","rescan";
    legal_supplement, "EA-340-03", "7","6",2,"K","run";
    summary_source_scope, "EA-343-04", "1","7",2,"K","run";
    concurrent_source_scope, "EA-344-05", "2","5",1,"K","rescan";
    separate_source_scope, "EA-345-05", "6","2",2,"K","rescan";
    grouped_source_scope, "EA-346-05", "7","1",1,"K","run";
    unapproved_search_source, "EA-348-05", "5","7",2,"K","run";
    distinct_account_owners, "EA-350-02", "2","1",1,"K","rescan";
    forbidden_filter_source, "EA-368-04", "3","6",2,"K","rescan";
    independent_guest_results, "EA-433-02", "5","3",2,"unregistered","rescan";
    no_batch_substitution, "EA-436-03", "1","6",2,"K","run";
}

sources! {
    registered_extra_only, "EA-88", "6","3",2,"unregistered","run";
    no_excluded_account, "EA-468-03", "5","3",2,"K","rescan";
    reject_excluded_before_fetch, "EA-470-03", "3","5",1,"K","run";
    no_phantom_owner, "EA-471-04", "1","7",2,"K","rescan";
}
