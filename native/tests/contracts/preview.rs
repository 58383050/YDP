use super::*;

fn panel(root: &Path) -> Value {
    json(root, &["download", "panel"])
}

#[test]
fn two_card_scope_stops_at_both_ends_and_never_opens_an_unselected_work() {
    let dir = seeded(
        "INSERT INTO artist(id,status) VALUES(2,'confirmed');
        INSERT INTO artist_name(artist_id,name,kind) VALUES(2,'Other','current');
        UPDATE crawl_work SET artist_id=2 WHERE work_id>2;",
    );
    frame(
        dir.path(),
        &[
            "click=110,155",
            "visible=1 / 2",
            "left",
            "visible=1 / 2",
            "label=›",
            "visible=2 / 2",
            "label=›",
            "visible=2 / 2",
        ],
        &["detail=2 similar=1 ", "visited=2 "],
    );
}

#[test]
fn preview_follows_the_displayed_order_and_close_restores_the_page() {
    let dir = seeded("UPDATE work_source SET posted_at=300 WHERE work_id=41;");
    let last = gui(
        dir.path(),
        &[
            "next",
            "open",
            "visible=1 / 40",
            "visible=Y 42",
            "right",
            "visible=2 / 40",
            "visible=Y 43",
            "scroll=-100",
            "visible=3 / 40",
            "visible=Y 44",
            "back",
        ],
    );
    assert!(!last.contains("detail="), "{last}");
    assert!(
        last.contains("page=2/4 count=40 first=42 ") && last.contains("visited=3 "),
        "{last}"
    );
}

#[test]
fn non_fit_zoom_blocks_keys_and_wheel_but_page_fit_keeps_navigation() {
    let dir = sample();
    for mode in ["适应宽度", "适应高度", "查看大图"] {
        frame(
            dir.path(),
            &[
                "click=110,155",
                &format!("label={mode}"),
                "right",
                "scroll=-100",
                "visible=1 / 40",
                "label=缩小",
                "absent=缩小",
            ],
            &["detail=1 ", "visited=1 "],
        );
    }
    frame(
        dir.path(),
        &[
            "click=110,155",
            "label=适应页面",
            "right",
            "visible=缩小",
            "scroll=-100",
            "visible=3 / 40",
        ],
        &["detail=3 ", "visited=3 "],
    );
}

#[test]
fn similarity_navigation_includes_transitive_matches_only_in_the_open_sequence() {
    let dir = seeded("INSERT INTO similarity_pair(artist_id,work_id,peer_work_id,pair_result,pair_state,pair_origin,created_at)
        VALUES(1,2,3,'match','completed','new',1),(1,1,4,'no_match','completed','new',2),
              (1,1,51,'match','completed','new',3),(1,1,161,'match','completed','new',4);");
    frame(
        dir.path(),
        &[
            "open",
            "visible=相似 #2",
            "visible=相似 #3",
            "absent=相似 #4",
            "absent=相似 #51",
            "absent=相似 #161",
            "label=相似 #3",
            "visible=3 / 40",
        ],
        &["detail=3 similar=1,2 ", "visited=2 "],
    );
    assert_eq!(panel(dir.path())["running"], serde_json::json!([]));
}

#[test]
fn download_uses_only_the_current_peer_and_its_rotation_and_can_be_stopped_after_restart() {
    let dir = sample();
    let root = dir.path();
    frame(
        root,
        &[
            "open",
            "label=相似 #2",
            "label=旋转",
            "label=下载原图",
            "visible=正在等待可用的原图来源",
            "visible=停止",
        ],
        &["detail=2 ", "panel=Some(Downloads)"],
    );
    let board = panel(root);
    let rows = board["running"].as_array().unwrap();
    assert_eq!(rows.len(), 1, "{board}");
    assert_eq!(rows[0]["workId"], 2);
    assert_eq!(rows[0]["angle"], 90);
    assert_eq!(rows[0]["error"], "waiting_for_source");
    frame(
        root,
        &["downloads", "label=停止", "visible=暂无下载任务"],
        &["panel=Some(Downloads)"],
    );
    assert_eq!(panel(root)["running"], serde_json::json!([]));
}

#[test]
fn stopping_one_pending_work_leaves_the_other_and_history_intact() {
    let dir = sample();
    let root = dir.path();
    for id in ["1", "3"] {
        let result = json(root, &["download", "add", id]);
        assert_eq!(result["error"], "waiting_for_source");
    }
    let before = panel(root);
    let rows = before["running"].as_array().unwrap();
    assert_eq!(rows.len(), 2);
    let first = rows.iter().find(|row| row["workId"] == 1).unwrap();
    let stopped = json(root, &["download", "cancel", &first["id"].to_string()]);
    assert_eq!(stopped["status"], "aborted");
    let after = panel(root);
    assert_eq!(after["running"].as_array().unwrap().len(), 1);
    assert_eq!(after["running"][0]["workId"], 3);
    assert_eq!(before["history"], after["history"]);
}
