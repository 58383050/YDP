use crate::*;

#[test]
fn rescan_reuses_skeb_round_and_does_not_repeat_completed_site() -> Result<()> {
    let temp = sample()?;
    let (route, server) = serve(vec![
        ("/api/users/sky/works","200 OK","[]"), ("tags=alice","503 Unavailable",""), ("tags=alice","200 OK","[]")
    ])?;
    let first = crawl(temp.path(), &["rescan","round",&route,"2","4","1"])?;
    let prior = &first["tasks"];
    assert_eq!(prior[0]["site"], "SKEB");
    assert_eq!(prior[0]["status"], "done");
    assert_eq!(prior[1]["status"], "failed_retryable");
    assert_eq!(prior[1]["round"], "running");
    let resumed = crawl(temp.path(), &["rescan","round",&route,"2","4","1"])?;
    let tasks = &resumed["tasks"];
    assert_eq!(tasks[0]["task"], prior[0]["task"]);
    assert_eq!(tasks[0]["requests"], 1);
    assert_eq!(tasks[1]["task"], prior[1]["task"]);
    assert_eq!(tasks[1]["status"], "done");
    assert_eq!(tasks[1]["round"], "settling");
    let calls = server.join().unwrap()?;
    assert_eq!(calls.iter().filter(|s| s.contains("/api/users/sky/works")).count(), 1);
    Ok(())
}
