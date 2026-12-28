use super::super::transport;
use super::*;
use serde_json::json;

fn work_tags(root: &Path, site: &str, pid: i64) -> (i64, Value) {
    let db = Connection::open_with_flags(root.join("sample.db"), rusqlite::OpenFlags::SQLITE_OPEN_READ_ONLY).unwrap();
    let mut query = db.prepare("SELECT s.work_id,m.tags_json FROM work_source s
        LEFT JOIN work_meta m ON m.work_id=s.work_id WHERE s.source=? AND s.source_pid=?").unwrap();
    let mut rows = query.query((site, pid.to_string())).unwrap();
    let row = rows.next().unwrap().expect("EA-609 missing source");
    let id = row.get(0).unwrap();
    let raw: String = row.get(1).unwrap();
    assert!(rows.next().unwrap().is_none(), "EA-609 duplicate source");
    (id, serde_json::from_str(&raw).unwrap())
}

fn rounds(ea: &str, account: &str, site: &'static str, owner: i64, pid: i64, verb: &str) {
    let dir = library();
    let root = dir.path();
    inject(
        root,
        "INSERT INTO account(id,artist_id,platform,account_uid)
        VALUES(8,2,'G','guest'); UPDATE account SET first_full_done=0;",
    );
    let list = move |i: usize, _: &str| {
        let page = match i {
            0 => json!([{"id":1,"tags":"prior","tag_string":"prior"},
                        {"id":pid,"tags":"first","tag_string":"first"}]),
            2 => json!([{"id":0,"tags":"invalid","tag_string":"invalid"}]),
            4 => json!([{"id":pid,"tags":"updated","tag_string":"updated"}]),
            _ => json!([]),
        };
        (200, page.to_string().into_bytes())
    };
    let calls = transport::observe(list, |port| {
        let route = format!("local:{port}");
        let read = |batch| json(root, &["crawl", "monitor", batch]);
        let step = |op, batch| {
            let result = json(root, &["crawl", op, batch, &route, "1", account, account]);
            assert_eq!(result, read(batch), "{ea}");
            assert_eq!(result["batch"], format!("native/{batch}"), "{ea}");
            assert_eq!(result["tasks"].as_array().unwrap().len(), 1, "{ea}");
            let task = &result["tasks"][0];
            assert_eq!(task["artist"], owner, "{ea}");
            assert_eq!(task["site"], site, "{ea}");
            assert_eq!(task["updated"], task["last"]["end"], "{ea}");
            result
        };
        let page = step(verb, "z-first");
        let a = &page["tasks"][0];
        assert_eq!(a["last"]["count"], 2, "{ea}");
        assert_eq!(a["status"], "queued", "{ea}");
        let first = step(verb, "z-first");
        let old = &first["tasks"][0];
        assert_eq!(old["task"], a["task"], "{ea}");
        assert_eq!(old["requests"], 2, "{ea}");
        assert_eq!(old["last"]["count"], 0, "{ea}");
        assert_eq!(old["round"], "settling", "{ea}");
        let original = (ea == "EA-609").then(|| {
            let (work, tags) = work_tags(root, site, pid);
            assert_eq!(tags, json!(["first"]), "{ea}");
            work
        });
        let gap = step("rescan", "a-middle");
        let b = &gap["tasks"][0];
        assert_eq!(b["status"], "failed_retryable", "{ea}");
        assert_eq!(b["last"]["result"], "invalid_catalog", "{ea}");
        assert!(b["last"].get("count").is_none(), "{ea}");
        let latest = step("run", "m-latest");
        let c = &latest["tasks"][0];
        assert_eq!(c["requests"], 1, "{ea}");
        assert_eq!(c["status"], "done", "{ea}");
        assert_eq!(c["last"]["count"], 0, "{ea}");
        assert_ne!(a["task"], b["task"], "{ea}");
        assert_ne!(a["task"], c["task"], "{ea}");
        assert_ne!(b["task"], c["task"], "{ea}");
        assert_eq!(read("a-middle"), gap, "{ea}");
        let summary = format!("visible={site}   failed_retryable   1 项   失败 1 次");
        let last = gui(
            root,
            &[
                "next",
                "crawl",
                &summary,
                "absent=取消排队",
                "absent=全局抓取历史",
                "back",
                "open",
                "visible=Y 41",
                "back",
                "crawl",
                &summary,
                "back",
            ],
        );
        assert!(last.contains("page=2/4 count=40 first=41 "), "{ea} {last}");
        let retry = step("rescan", "a-middle");
        let d = &retry["tasks"][0];
        assert_eq!(d["task"], b["task"], "{ea}");
        assert_eq!(d["last"]["count"], 1, "{ea}");
        assert_eq!(d["status"], "queued", "{ea}");
        let settled = step("rescan", "a-middle");
        let e = &settled["tasks"][0];
        assert_eq!(e["task"], b["task"], "{ea}");
        assert_eq!(e["requests"], 3, "{ea}");
        assert_eq!(e["failures"], 0, "{ea}");
        assert_eq!(e["status"], "done", "{ea}");
        assert_eq!(step("rescan", "a-middle"), settled, "{ea}");
        assert_eq!(read("m-latest"), latest, "{ea}");
        assert_eq!(read("z-first"), first, "{ea}");
        if let Some(work) = original {
            assert_eq!(work_tags(root, site, pid), (work, json!(["updated"])), "{ea}");
        }
        assert_eq!(read("unknown")["tasks"], json!([]), "{ea}");
        let log = json(root, &["review", "diagnostics"]);
        let entries = log["requests"].as_array().unwrap();
        assert_eq!(entries.len(), 6, "{ea}");
        for (event, task) in entries.iter().zip([e, d, c, b, old, a]) {
            assert_eq!(event["taskId"], task["task"], "{ea}");
            assert_eq!(event["ts"], task["updated"], "{ea}");
            assert_eq!(event["kind"], "native_http", "{ea}");
        }
        assert_eq!(
            json(root, &["download", "history"])["history"],
            json!([]),
            "{ea}"
        );
        let screen = gui(root, &[
            "open", "visible=Y 41", "back", "previous", "open", "visible=Y 1", "back", "next",
        ]);
        assert!(
            screen.contains("page=2/4 count=40 first=41 "),
            "{ea} {screen}"
        );
    });
    assert_eq!(calls.len(), 6, "{ea} {calls:?}");
    for (i, page) in [1, 2, 1, 1, 1, 2].into_iter().enumerate() {
        let query = if site == "G" {
            format!("pid={}", page - 1)
        } else {
            format!("page={page}&")
        };
        assert!(calls[i].contains(&query), "{ea} {calls:?}");
    }
    assert_eq!(calls[2], calls[4], "{ea}");
}

macro_rules! history {
    ($($name:ident, $ea:literal, $id:literal, $site:literal, $artist:literal, $pid:literal, $op:literal;)+) => {$(
        #[test]
        fn $name() {
            eprintln!("{}", $ea);
            rounds($ea, $id, $site, $artist, $pid, $op);
        }
    )+};
}

history! {
    checked_again, "EA-197", "1", "Y", 1, 801, "run";
    not_republished, "EA-198", "1", "Y", 1, 802, "rescan";
    stages_separate, "EA-267-02", "3", "D", 2, 803, "run";
    round_receipts, "EA-320-01", "2", "Y", 2, 804, "rescan";
    failed_not_zero, "EA-320-03", "3", "D", 2, 805, "rescan";
    failure_association, "EA-320-06", "1", "Y", 1, 806, "run";
    detailed_evidence, "EA-321-03", "8", "G", 2, 807, "run";
    separate_rounds, "EA-325-02", "3", "D", 2, 808, "run";
    true_chronology, "EA-326-01", "1", "Y", 1, 809, "rescan";
    last_event_vs_round, "EA-326-02", "2", "Y", 2, 810, "run";
    no_global_history, "EA-326-03", "3", "D", 2, 811, "rescan";
    old_round_only, "EA-327-03", "8", "G", 2, 812, "rescan";
    older_pair, "EA-328-02", "1", "Y", 1, 813, "run";
    independent_lookup, "EA-329-02", "3", "D", 2, 814, "run";
    history_source, "EA-330-01", "2", "Y", 2, 815, "rescan";
    registered_guest, "EA-330-02", "8", "G", 2, 816, "run";
    history_units, "EA-330-03", "3", "D", 2, 817, "rescan";
    binding_history, "EA-544", "1", "Y", 1, 818, "run";
    first_scan, "EA-545", "3", "D", 2, 819, "run";
    old_work, "EA-604", "1", "Y", 1, 820, "run";
    explicit_revisit, "EA-605", "1", "Y", 1, 821, "run";
    changed_tag, "EA-609", "1", "Y", 1, 822, "run";
    rescan_replay, "EA-626", "3", "D", 2, 823, "run";
    no_cancel, "EA-627", "1", "Y", 1, 824, "rescan";
    retrying, "EA-629", "3", "D", 2, 825, "rescan";
    independent_progress, "EA-638", "1", "Y", 1, 826, "run";
    history_overlap, "EA-868", "1", "Y", 1, 827, "rescan";
}
