use crate::*;

#[test]
fn challenges_do_not_publish_and_other_sites_continue() -> Result<()> {
    let temp = sample()?;
    let (route, server) = serve(vec![
        ("/gallery/all","202 Accepted","{}"), ("/ajax/statuses/mymblog","200 OK",r#"{"ok":1,"data":{"list":[]}}"#),
    ])?;
    let outcome = crawl(temp.path(), &["run","challenge",&route,"2","6","5"])?;
    let tasks = &outcome["tasks"];
    assert_eq!(tasks[0]["last"]["result"], "http_202");
    assert_eq!(tasks[0]["status"], "failed_retryable");
    assert_eq!(tasks[1]["site"], "WEIBO");
    assert_eq!(tasks[1]["status"], "done");
    assert_eq!(tasks[1]["round"], "running");
    assert_eq!(server.join().unwrap()?.len(), 2);
    Ok(())
}

#[test]
fn missing_binding_cannot_extend_or_revoke_a_verdict() -> Result<()> {
    let temp = sample()?;
    let path = temp.path().join("sample.db");
    let db = Connection::open(&path)?;
    db.execute_batch("INSERT INTO platform_account(id,platform,account_uid,platform_username,created_at)
        VALUES(1,'WEIBO','31','fixture',1);
        INSERT INTO gallery_account_health(account_id,login_state,checked_at) VALUES(1,'valid',123);
        INSERT INTO platform_credential(account_id,cipher,iv,updated_at) VALUES(1,'unused','unused',1)")?;
    let writer = r275_lab::storage::Writer::open(&path)?;
    assert!(r275_lab::storage::verify_gallery(&writer, 1).is_err());
    assert_eq!(db.query_row("SELECT login_state,checked_at FROM gallery_account_health WHERE account_id=1",
        [], |r| Ok((r.get::<_,String>(0)?, r.get::<_,i64>(1)?)))?, ("valid".to_string(),123));
    writer.shutdown()
}

#[test]
fn throttled_lane_survives_unrelated_event_pages_and_leaves_pixiv_free() -> Result<()> {
    let temp = sample()?;
    let (route, server) = serve(vec![
        ("/gallery/all", "429 Too Many Requests\r\nRetry-After: 90", ""),
        ("/ajax/user/71/profile/all", "200 OK", r#"{"error":false,"body":{"illusts":[],"manga":[]}}"#),
    ])?;
    let blocked = crawl(temp.path(), &["run","rate",&route,"1","6"])?;
    let task = &blocked["tasks"][0];
    let last = &task["last"];
    assert_eq!(last["result"], "http_429");
    assert_eq!(last["clock"]["cool"].as_i64().unwrap() - last["end"].as_i64().unwrap(), 90000);
    let db = Connection::open(temp.path().join("sample.db"))?;
    db.execute("WITH RECURSIVE n(x) AS (VALUES(1) UNION ALL SELECT x+1 FROM n WHERE x<2050)
        INSERT INTO crawl_task_event(task_id,ts,kind,detail_json)
        SELECT ?,x,'diagnostic','{}' FROM n", [task["task"].as_i64().unwrap()])?;
    let other = crawl(temp.path(), &["run","next",&route,"2","6","3"])?;
    assert_eq!(other["tasks"][0]["requests"], 0);
    assert_eq!(other["tasks"][1]["site"], "P");
    assert_eq!(other["tasks"][1]["status"], "done");
    assert_eq!(server.join().unwrap()?.len(),2);
    Ok(())
}
