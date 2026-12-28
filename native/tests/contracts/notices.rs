use super::*;

const BELL: &str = "click=1170,415";

#[test]
fn task_jump_opens_the_identified_failure_and_back_returns_to_the_feed() {
    let dir = seeded(
        "INSERT INTO crawl_task(id,round_id,artist_id,status,created_at,updated_at,fail_count)
        VALUES(73,1,1,'failed_retryable',1,7,3);",
    );
    frame(
        dir.path(),
        &[
            "next",
            BELL,
            "visible=发生 3 次",
            "absent=清除",
            "label=查看任务 #73",
            "visible=任务 #73 · 画师 #1|状态 failed_retryable · 失败 3 次",
            "label=收起详情",
            "absent=任务 #73 · 画师 #1",
            "back",
            "visible=查看任务 #73",
        ],
        &["panel=Some(Notices)", "page=2/4 count=40 first=41 "],
    );
}

#[test]
fn locating_a_pending_artist_resets_a_stale_filter_without_selecting_or_archiving() {
    let dir = seeded("INSERT INTO artist(id,status) VALUES(2,'confirmed');
        INSERT INTO artist_name(artist_id,name,kind) VALUES(2,'Pending artist','current');
        INSERT INTO account(artist_id,platform,account_uid,status) VALUES(2,'P','204','pending_archive');");
    frame(
        dir.path(),
        &[
            "artists",
            "label=已选",
            "absent=Pending artist",
            "back",
            BELL,
            "visible=保留账号",
            "label=定位画师",
            "visible=已选 1|Pending artist",
            "back",
            "visible=确认归档",
            "back",
        ],
        &["panel=None", "artist=Studio 01 "],
    );
    assert_eq!(
        json(dir.path(), &["review", "feed"])["cards"][0]["items"][0]["artistId"],
        2
    );
}

#[test]
fn suspect_work_opens_its_own_page_and_a_filtered_target_cannot_open_a_neighbor() {
    let dir = seeded("INSERT INTO restore_pending(artist_id,work_id,target_rel_path,temp_path,reason)
        VALUES(1,47,'a/47.jpg','temp-47','unreadable'),(1,161,'a/161.jpg','temp-161','unreadable');");
    let root = dir.path();
    let blocked = gui(
        root,
        &[
            BELL,
            "label=查看作品 #161",
            "visible=该作品不在当前筛选结果中",
        ],
    );
    assert!(
        blocked.contains("panel=Some(Notices)") && !blocked.contains("detail="),
        "{blocked}"
    );
    frame(
        root,
        &[BELL, "label=查看作品 #47", "visible=7 / 40"],
        &["page=2/4 count=40 first=41 ", "detail=47 ", "panel=None"],
    );
    let feed = json(root, &["review", "feed"]);
    assert_eq!(feed["cards"][0]["code"], "A06");
    assert_eq!(feed["cards"][0]["count"], 2);
    assert_eq!(feed["cards"][0]["resolved"], false);
}

#[test]
fn review_jump_exposes_evidence_but_does_not_decide_the_issue() {
    let dir = seeded(
        r#"INSERT INTO review_item(kind,subject_key,evidence)
        VALUES('source_conflict','22','[{"sourceId":"D23"}]');"#,
    );
    frame(
        dir.path(),
        &[
            BELL,
            "label=定位审核项",
            "visible=查看依据",
            "label=查看依据",
            r#"visible=[{"sourceId":"D23"}]"#,
            "visible=暂缓",
            "visible=确认",
            "label=通知",
            "visible=定位审核项",
            "absent=清除",
        ],
        &["panel=Some(Notices)"],
    );
    let pending = json(dir.path(), &["review", "pending"]);
    assert_eq!(pending["items"][0]["evidence"][0]["sourceId"], "D23");
}

#[test]
fn active_similarity_is_important_and_unchecking_does_not_cancel_the_round() {
    let dir = seeded("INSERT INTO similarity_round(artist_id,created_at) VALUES(1,201);
        INSERT INTO account(artist_id,platform,account_uid,status) VALUES(1,'P','17','pending_archive');");
    let root = dir.path();
    let live = json(root, &["review", "feed"]);
    assert_eq!(live["similarity"], "red");
    assert_eq!(live["cards"][0]["code"], "A01");
    frame(
        root,
        &[
            BELL,
            "visible=重要通知|相似度检索中|普通通知",
            "absent=清除全部已解决",
            "back",
            "artists",
            "visible=已选 1",
            "label=重置勾选",
            "visible=已选 0",
            "back",
        ],
        &["page=0/0 "],
    );
    let after = json(root, &["review", "feed"]);
    assert_eq!(after["similarity"], "empty");
    assert_eq!(after["cards"][0]["code"], "A01");
    assert_eq!(after["cards"][0]["items"][0]["selected"], 0);
    assert_eq!(after["cards"][0]["items"][0]["state"], "running");
    assert_eq!(after["cards"][0]["items"][0]["id"], 1);
}

#[test]
fn clearing_resolved_login_does_not_clear_an_open_ordinary_notice() {
    let dir = seeded("INSERT INTO platform_account(id,platform,account_uid,platform_username,created_at)
        VALUES(7,'D','73','Account D',1);
        INSERT INTO gallery_account_health(account_id,login_state) VALUES(7,'lapsed');
        INSERT INTO account(artist_id,platform,account_uid,status) VALUES(1,'P','19','pending_archive');");
    frame(
        dir.path(),
        &[
            "next",
            BELL,
            "visible=重要通知|前往账号管理|普通通知",
            "absent=清除全部已解决",
            "label=前往账号管理",
            "visible=73  Account D",
            "label=停用",
            "visible=已停用",
            "back",
            "label=清除全部已解决",
            "absent=前往账号管理",
            "absent=清除全部已解决",
            "visible=保留账号",
        ],
        &["panel=Some(Notices)", "page=2/4 count=40 first=41 "],
    );
    let feed = json(dir.path(), &["review", "feed"]);
    assert_eq!(feed["cards"].as_array().unwrap().len(), 1);
    assert_eq!(feed["cards"][0]["code"], "A03");
}
