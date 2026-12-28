use super::*;

pub(super) fn roster(tasks: &[Value], served: &[i64]) -> std::collections::BTreeMap<i64,i64> {
    assert_eq!(tasks.len(), 40);
    let mut mapping = std::collections::BTreeMap::new();
    for row in tasks {
        let id = row["artist"].as_i64().unwrap();
        let task = row["task"].as_i64().unwrap();
        assert!(task > 0 && (1..=40).contains(&id));
        assert!(mapping.insert(id, task).is_none(), "{row}");
        assert_eq!(row["site"], "Y");
        let done = served.contains(&id);
        assert_eq!(row["requests"], u8::from(done));
        assert_eq!(row["status"], if done { "done" } else { "queued" });
    }
    assert_eq!(mapping.values().collect::<std::collections::BTreeSet<_>>().len(), 40);
    mapping
}

// Reopen with a due clock instead of sleeping through a real network cooldown.
pub(super) fn expire(root: &Path, lane: &str) {
    let db = Connection::open(root.join("sample.db")).unwrap();
    assert_eq!(db.execute("UPDATE crawl_task_event SET detail_json=json_set(detail_json,
        '$.clock.cool',unixepoch()*1000-1,'$.clock.next',unixepoch()*1000-1)
        WHERE kind='native_http' AND json_extract(detail_json,'$.lane')=?
        AND json_extract(detail_json,'$.clock.cool')>0", [lane]).unwrap(), 1);
}

pub(super) fn resume_selected(root: &Path, listener: &TcpListener, batch: &Value) {
    let db = Connection::open(root.join("sample.db")).unwrap();
    assert_eq!(db.query_row("SELECT group_concat(artist_id) FROM artist_selection", [],
        |r| r.get::<_,String>(0)).unwrap(), "2");
    let peer = &batch["tasks"][1];
    assert_eq!(peer["artist"], 2);
    assert_eq!(peer["status"], "queued");
    expire(root, "Y/1/api");
    let (line, resumed) = once(root, listener, &["1","2"], "[]");
    assert_eq!(line.split_whitespace().nth(1).unwrap(), "/post.json?page=1&limit=100&tags=second");
    let row = &resumed["tasks"][1];
    assert_eq!(row["task"], peer["task"]);
    assert_eq!(row["requests"], 1);
    assert_eq!(row["status"], "done");
    assert_eq!(resumed["tasks"][0]["requests"], 1);
}
