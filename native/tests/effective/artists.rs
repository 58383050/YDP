clauses! { "B03";
    strong_link, "EA-539", "GM-003";
    preserve_sidebar, "EA-512-04", "G-CAND-533";
    review_boundary, "EA-492-04", "G-CAND-513";
    normal_row, "EA-123", "G-CAND-130";
    manage_sources, "EA-126", "G-CAND-133";
    disabled_schedule, "EA-146-01", "G-CAND-153";
    calendar_example, "EA-146-02", "G-CAND-153";
    same_identity, "EA-146-03", "G-CAND-153";
    intervals, "EA-147", "G-CAND-154";
    verified_response, "EA-148", "G-CAND-155";
    inconclusive, "EA-149", "G-CAND-156";
    offline_replay, "EA-150", "G-CAND-157";
    retry_clock, "EA-151", "G-CAND-158";
    real_request, "EA-152", "G-CAND-159";
    missed_checks, "EA-153", "G-CAND-160";
    first_wait, "EA-154", "G-CAND-161";
    redirect, "EA-155", "G-CAND-162";
    final_identity, "EA-156", "G-CAND-163";
    lawful_session, "EA-157", "G-CAND-164";
    platform_specific, "EA-158", "G-CAND-165";
    normal_commit, "EA-159", "G-CAND-166";
    already_disabled, "EA-161", "G-CAND-168";
    latest_disable, "EA-164", "G-CAND-172";
    rolling_day, "EA-167", "G-CAND-175";
    durable_gate, "EA-169", "G-CAND-177";
    probe_scope, "EA-171", "G-CAND-179";
    popover_height, "EA-467-01", "G-CAND-488";
    popover_side, "EA-468-01", "G-CAND-489";
    popover_scroll, "EA-468-03", "G-CAND-489";
    close_gestures, "EA-469-01", "G-CAND-490";
    delayed_close, "EA-469-02", "G-CAND-490";
    single_popover, "EA-470-03", "G-CAND-491";
    follow_anchor, "EA-471-01", "G-CAND-492";
    anchor_gone, "EA-471-02", "G-CAND-492";
    nested_scroll, "EA-471-03", "G-CAND-492";
    identity_boundary, "EA-471-04", "G-CAND-492";
    mixed_rows, "EA-474-01", "G-CAND-495";
    sidebar_scope, "EA-474-02", "G-CAND-495";
    former_member, "EA-477-02", "G-CAND-498";
    correct_pid, "EA-482-01", "G-CAND-503";
    unlink, "EA-488-01", "G-CAND-509";
    separate_replace, "EA-488-03", "G-CAND-509";
    undo, "EA-492-02", "G-CAND-513";
    no_new_layout, "EA-493-04", "G-CAND-514";
    society_exception, "EA-495-04", "G-CAND-516";
    competing_groups, "EA-496-01", "G-CAND-517";
    toolbar_motion, "EA-506-04", "G-CAND-527";
    no_presumed_acceptance, "EA-506-05", "G-CAND-527";
    society_row, "EA-512-01", "G-CAND-533";
    main_row, "EA-512-02", "G-CAND-533";
    unlink_artist, "EA-542", "GM-009";
    readd_artist, "EA-546", "GM-065";
    unknown_folder, "EA-547", "GM-073";
    extra_account, "EA-553", "GM-132";
    rename_history, "EA-556", "GM-213";
    unarchive, "EA-559", "GM-238";
    periodic_check, "EA-560", "GM-239";
    catch_up, "EA-561", "GM-240";
    remove_folder, "EA-570", "GM-061";
    discover_folder, "EA-571", "GM-062";
    sync_scope, "EA-574", "GM-079";
    cache_cleanup, "EA-576", "GM-142";
    switch_root, "EA-580", "GM-173";
    stop_one_artist, "EA-581", "GM-175";
    purge_history, "EA-582", "GM-226";
    remove_now, "EA-583", "GM-227";
    open_preview, "EA-584", "GM-228";
    pause_rename, "EA-590", "GM-290";
    retry_rename, "EA-591", "GM-291";
    centered_modal, "EA-1009", "F17-UI04-SOURCE-UI01";
}

use super::fixtures::*;

const SEARCH: &str = "label=画师名 / 别名 / UID";

fn selected(root: &std::path::Path) -> Vec<i64> {
    db(root).prepare("SELECT artist_id FROM artist_selection ORDER BY artist_id")
        .unwrap().query_map([], |r| r.get(0)).unwrap()
        .collect::<rusqlite::Result<_>>().unwrap()
}

#[test]
fn verified_home() {
    super::original("EA-3-01", "B03", "G-CAND-03");
    // Inbound profile lookup only. Outbound account shortcuts remain unverified.
    let d = seed("INSERT INTO artist(id,status) VALUES(2,'confirmed');
        INSERT INTO artist_name(artist_id,name,kind) VALUES(2,'North','current');
        INSERT INTO account(artist_id,platform,account_uid,status) VALUES
        (2,'P','734','active'),(1,'P','7340','active'),(1,'D','734','active'),
        (2,'P','735','archived');");
    for (url, result) in [
        ("www.pixiv.net/en/users/734?ref=7340", "visible=North"),
        ("www.pixiv.net/users/735", "visible=暂无匹配的画师"),
        ("www.pixiv.net.example.invalid/users/734", "visible=暂无匹配的画师"),
        ("www.pixiv.net/users/734/bookmarks", "visible=暂无匹配的画师"),
    ] {
        frame(d.path(), &["next", "artists", SEARCH, &format!("paste=https://{url}"),
            "label=搜索", result, "visible=已选总数 1 · 当前筛选内已选 0", "url="],
            &["artist=Studio 01 ", "page=2/4 count=40 "]);
        assert_eq!(selected(d.path()), [1]);
    }
}

#[test]
fn fast_scroll() {
    super::original("EA-122", "B03", "G-CAND-129");
    super::original("EA-512-04", "B03", "G-CAND-533");
    // Wheel traversal checks selection isolation, not thumb geometry.
    let d = seed("WITH RECURSIVE n(i) AS (SELECT 5 UNION ALL SELECT i+1 FROM n WHERE i<84)
        INSERT INTO artist(id,status) SELECT i,'confirmed' FROM n;
        INSERT INTO artist_name(artist_id,name,kind)
        SELECT id,printf('Batch %03d',id),'current' FROM artist WHERE id>=5;
        INSERT INTO artist_selection VALUES(84);");
    frame(d.path(), &["next", "artists", SEARCH, "paste=Batch", "label=用户名",
        "visible=Batch 005", "hover=200,450", "scroll=-850", "absent=Batch 005",
        "scroll=1200", "scroll=1200", "visible=Batch 005",
        "visible=已选总数 2 · 当前筛选内已选 1", "back"],
        &["page=2/4 count=40 first=41 ", "panel=None"]);
    assert_eq!(selected(d.path()), [1,84]);
}

#[test]
fn separate_snooze() {
    super::original("EA-146-04", "B03", "G-CAND-153");
    let d = seed("INSERT INTO account(id,artist_id,platform,account_uid,status)
        VALUES(41,1,'Y','410','archived'),(42,1,'D','420','pending_archive');");
    let root = d.path();
    let due = || cli(root, &["review","reminders","1"])["items"].clone();
    assert_eq!(due(), json!([{"platform":"P"}]));
    let first = cli(root, &["review","snooze","1","P"]);
    assert_eq!(first["count"], 1);
    assert!(first["until"].as_i64().unwrap() > 0);
    for site in ["Y","D"] {
        let denied = command(root, &["review","snooze","1",site]);
        assert!(!denied.status.success());
        assert!(String::from_utf8_lossy(&denied.stderr).contains("not a missing source"));
    }
    assert_eq!(cli(root, &["review","snooze","1","P"]), first);
    assert_eq!(due(), json!([]));
    assert_eq!(cli(root, &["review","feed"])["cards"][0]["items"][0]["uid"], "420");
    let rows: String = db(root).query_row(
        "SELECT group_concat(account_uid||':'||status,',' ORDER BY id) FROM account",
        [], |r| r.get(0)).unwrap();
    assert_eq!(rows, "410:archived,420:pending_archive");
}

#[test]
fn solo_scope() {
    super::original("EA-511-05", "B03", "G-CAND-532");
    let d = seed("INSERT INTO artist(id,status) VALUES(2,'confirmed');
        INSERT INTO artist_name(artist_id,name,kind) VALUES(2,'North','current');
        UPDATE crawl_work SET artist_id=2 WHERE work_id IN (42,161);");
    let root = d.path();
    frame(root, &["artists", "click=20,@North", "visible=已选 2", "label=North",
        "visible=已选 1", SEARCH, "paste=Studio", "visible=已选总数 1 · 当前筛选内已选 0",
        "label=取消当前筛选内勾选", "back"], &["artist=North ", "count=1 first=42 "]);
    assert_eq!(selected(root), [2]);
    frame(root, &["open","visible=Y 42","absent=Y 161"], &["detail=42 ", "count=1 "]);
}

#[test]
fn earliest_upload() {
    super::original("EA-552", "B03", "GM-131");
    // Cross-site priority and link retention. Same-site duplicate ingestion is separate.
    let d = seed("UPDATE crawl_work SET release_state='candidate' WHERE work_id NOT IN (3,4);
        INSERT INTO work_source(work_id,source,source_pid,posted_at)
        VALUES(3,'D','903',1),(3,'P','703',9);");
    for (lost, first, label, hidden) in [
        ("",3,"Y 3","P 703"), ("Y",4,"P 703","Y 3"), ("P",3,"D 903","P 703")
    ] {
        db(d.path()).execute("UPDATE work_source SET status='unavailable_confirmed'
            WHERE work_id=3 AND source=?", [lost]).unwrap();
        let mut steps = vec!["open"];
        if first == 4 {
            steps.extend(["visible=Y 4","label=›"]);
        }
        let show = format!("visible={label}");
        let hide = format!("absent={hidden}");
        steps.extend([show.as_str(),hide.as_str()]);
        frame(d.path(), &steps, &[&format!("count=2 first={first} "), "detail=3 "]);
        let n: i64 = db(d.path()).query_row("SELECT count(*) FROM work_source WHERE work_id=3",
            [], |r| r.get(0)).unwrap();
        assert_eq!(n,3);
    }
}

#[test]
fn hide_dispute() {
    super::original("EA-486-01","B03","G-CAND-507");
    super::original("EA-492-04","B03","G-CAND-513");
    // Verify the attribution gate, not the appearance of a disputed badge.
    let d = seed(r#"INSERT INTO review_item(id,kind,subject_key,evidence) VALUES
        (31,'source_conflict','22','[{"sourceId":"D23"}]'),
        (32,'work_owner_pending','22','[{"sourceId":"Y22"}]'),
        (33,'source_conflict','222','[{"sourceId":"P222"}]');"#);
    let root = d.path();
    let pending = || cli(root, &["review","pending"])["items"].clone();
    let claim = ["review","decide","32","confirm",r#"{"mainArtistId":1}"#];
    cli(root, &["review","decide","31","defer"]);
    let paused = pending();
    assert_eq!(paused.as_array().unwrap().len(),3);
    let denied = command(root,&claim);
    assert!(!denied.status.success());
    assert!(String::from_utf8_lossy(&denied.stderr).contains("ownership blocked"));
    assert_eq!(pending(),paused);
    assert_eq!(cli(root,&["review","decide","31","confirm"])["status"],"resolved");
    assert_eq!(cli(root,&claim)["status"],"resolved");
    let remaining = pending();
    assert_eq!(remaining.as_array().unwrap().len(),1);
    assert_eq!(remaining[0]["id"],33);
    assert!(!command(root,&claim).status.success());
    assert_eq!(pending(),remaining);
    let owner: i64 = db(root).query_row(
        "SELECT main_artist_id FROM work_attribution WHERE pid=22",[],|r| r.get(0)).unwrap();
    assert_eq!(owner,1);
}
