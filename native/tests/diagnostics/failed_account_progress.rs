use crate::*;

#[test]
fn same_site_new_uid_passes_a_backed_off_account() -> Result<()> {
    let temp = sample()?;
    let (route, server) = serve(vec![("tags=alice","403 Forbidden",""), ("tags=alice","403 Forbidden",""), ("tags=bob","200 OK","[]")])?;
    let first = crawl(temp.path(), &["run","old",&route,"2","1"])?;
    assert_eq!(first["tasks"][0]["failures"], 2);
    let next = crawl(temp.path(), &["run","new",&route,"2","1","2"])?;
    let tasks = &next["tasks"];
    assert_eq!(tasks[0]["failures"], 2);
    assert_eq!(tasks[0]["requests"], 0);
    assert_eq!(tasks[1]["status"], "done");
    let calls = server.join().unwrap()?;
    assert!(calls[..2].iter().all(|s| s.contains("tags=alice")));
    assert!(calls[2].contains("tags=bob"));
    assert_eq!(crawl(temp.path(), &["monitor","old"])?["tasks"][0]["requests"], 2);
    Ok(())
}
