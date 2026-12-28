use super::marker_events::{pending, unchanged};
use super::*;

const MENU: &str = "right-click=110,155";
const SET: &str = "label=设置历史标记点";
const OK: &str = "label=确认更新";
const RETRY: &str = "label=重试该批失败项";
const MARK: [&str; 6] = ["review", "mark", "6", "Y", "6", "confirm"];
const AGAIN: [&str; 4] = ["review", "retry-marker", "1", "confirm"];

#[test]
fn a_marker_prompt_owns_page_keys_and_releases_them_on_cancel() {
    let d = library(true);
    frame(
        d.path(),
        &[MENU, SET, "next", "visible=确认更新", "label=取消", "next"],
        &["page=2/4 count=40 first=41 "],
    );
}

#[test]
fn settings_and_artist_shortcuts_cannot_replace_a_pending_confirmation() {
    let d = library(true);
    frame(
        d.path(),
        &[MENU, SET, "settings", "artists", "visible=确认更新"],
        &["panel=None ", "visited=0 "],
    );
}

#[test]
fn hovering_the_notification_edge_does_not_steal_a_card_confirmation() {
    let d = library(true);
    frame(
        d.path(),
        &[MENU, SET, "hover=1199,410", "visible=确认更新", "back"],
        &["page=1/4 ", "panel=None "],
    );
}

#[test]
fn a_failed_retry_replaces_its_handle_and_retains_the_original_sequence() {
    let d = library(false);
    json(d.path(), &MARK);
    let retry = json(d.path(), &AGAIN);
    assert_eq!(retry["status"], "failed");
    assert!(!command(d.path(), &AGAIN).status.success());
    let feed = json(d.path(), &["review", "feed"]);
    let batch = &feed["cards"][0]["items"][0]["batch"];
    assert_eq!(*batch, retry["computationId"]);
    inject(d.path(), "UPDATE account SET first_full_done=1;");
    let result = json(
        d.path(),
        &["review", "retry-marker", &batch.to_string(), "confirm"],
    );
    assert_eq!(result["decisionSeq"], 1);
    assert_eq!(result["status"], "completed");
}

#[test]
fn a_newer_explicit_mark_can_move_the_boundary_backwards() {
    let d = library(true);
    json(d.path(), &MARK);
    let result = json(d.path(), &["review", "mark", "3", "Y", "3", "confirm"]);
    assert_eq!(result["decisionSeq"], 2);
    frame(d.path(), &[], &["first=3 "]);
}

fn library(done: bool) -> TempDir {
    seeded(&format!(
        "INSERT INTO ui_pref(key,value) VALUES('waterfall_strict','strict');
        INSERT INTO account(artist_id,platform,account_uid,first_full_done)
        VALUES(1,'Y','owner',{});",
        i32::from(done)
    ))
}

#[test]
fn cancelling_the_card_menu_confirmation_leaves_no_decision() {
    let d = library(true);
    unchanged(d.path(), || {
        frame(
            d.path(),
            &[
                MENU,
                SET,
                "visible=确认更新",
                "label=取消",
                "absent=确认更新",
            ],
            &["first=1 "],
        )
    });
}

#[test]
fn escape_dismisses_confirmation_without_committing_or_exiting_fullscreen() {
    let d = library(true);
    unchanged(d.path(), || {
        frame(
            d.path(),
            &["fullscreen", MENU, SET, "back", "absent=确认更新"],
            &["fullscreen=true"],
        )
    });
}

#[test]
fn confirmed_card_action_submits_once_and_keeps_the_current_page() {
    let d = library(true);
    frame(
        d.path(),
        &["next", MENU, SET, OK, "visible=历史标记点计算完成", "back"],
        &["page=2/4 "],
    );
    frame(d.path(), &[], &["first=41 "]);
    assert_eq!(json(d.path(), &MARK)["decisionSeq"], 2);
}

#[test]
fn missing_or_negative_confirmation_cannot_start_a_decision() {
    let d = library(true);
    unchanged(d.path(), || {
        for args in [&MARK[..5], &["review", "mark", "6", "Y", "6", "false"][..]] {
            assert!(!command(d.path(), args).status.success());
        }
    });
}

#[test]
fn a_missing_account_provider_cannot_create_an_empty_success() {
    let d = sample();
    unchanged(d.path(), || {
        let r = command(d.path(), &MARK);
        assert!(!r.status.success());
        assert!(String::from_utf8_lossy(&r.stderr).contains("dpy_account_provider_unavailable"));
    });
}

#[test]
fn undated_anchor_rejects_the_whole_request() {
    let d = library(true);
    inject(
        d.path(),
        "UPDATE work_source SET posted_at=NULL WHERE work_id=6;",
    );
    unchanged(d.path(), || {
        assert!(!command(d.path(), &MARK).status.success())
    });
}

#[test]
fn a_pid_from_another_card_cannot_supply_the_anchor_date() {
    let d = library(true);
    unchanged(d.path(), || {
        assert!(
            !command(d.path(), &["review", "mark", "6", "Y", "5", "confirm"])
                .status
                .success()
        )
    });
}

#[test]
fn a_completed_platform_survives_a_peer_failure_and_reopening() {
    let d = library(true);
    inject(
        d.path(),
        "INSERT INTO account(artist_id,platform,account_uid) VALUES(1,'P','71');",
    );
    let result = json(d.path(), &MARK);
    assert_eq!(result["status"], "partial");
    assert_eq!(result["results"][1]["boundaryWorkId"], 6);
    frame(d.path(), &[], &["first=6 "]);
    let feed = json(d.path(), &["review", "feed"]);
    assert_eq!(feed["cards"][0]["items"][0]["id"], "1:P");
}

#[test]
fn partial_account_coverage_preserves_the_previous_marker() {
    let d = library(true);
    json(d.path(), &MARK);
    inject(
        d.path(),
        "INSERT INTO account(artist_id,platform,account_uid) VALUES(1,'Y','other');",
    );
    let r = json(d.path(), &["review", "mark", "9", "Y", "9", "confirm"]);
    assert_eq!(r["results"][0]["status"], "partial");
    assert_eq!(
        r["results"][0]["failedAccountUids"],
        serde_json::json!(["other"])
    );
    frame(d.path(), &[], &["first=6 "]);
}

#[test]
fn archived_and_unselected_accounts_do_not_expand_the_target_set() {
    let d = library(true);
    inject(
        d.path(),
        "INSERT INTO artist(id,status) VALUES(2,'confirmed');
        INSERT INTO account(artist_id,platform,account_uid,status)
        VALUES(1,'P','old','archived'),(2,'D','other','active');",
    );
    let r = json(d.path(), &MARK);
    assert_eq!(r["results"].as_array().unwrap().len(), 1);
    assert_eq!(r["results"][0]["platform"], "Y");
}

#[test]
fn platform_without_eligible_history_does_not_abort_the_next_target() {
    let d = library(true);
    inject(
        d.path(),
        "INSERT INTO account(artist_id,platform,account_uid,first_full_done)
        VALUES(1,'D','other',1);
        INSERT INTO work_source(work_id,source,source_pid,posted_at) VALUES(4,'D','40',7);",
    );
    let r = json(d.path(), &MARK);
    assert_eq!(r["status"], "completed");
    assert!(r["results"][0]["boundaryWorkId"].is_null());
    assert_eq!(r["results"][1]["boundaryWorkId"], 6);
}

#[test]
fn boundary_uses_the_latest_released_platform_date_at_or_before_anchor() {
    let d = library(true);
    inject(
        d.path(),
        "INSERT INTO account(artist_id,platform,account_uid,first_full_done)
        VALUES(1,'D','other',1);
        INSERT INTO work_source(work_id,source,source_pid,posted_at)
        VALUES(3,'D','30',5),(4,'D','40',7),(161,'D','1610',6),(1,'D','10',1);",
    );
    assert_eq!(json(d.path(), &MARK)["results"][0]["boundaryWorkId"], 3);
}

#[test]
fn retry_requires_a_second_explicit_confirmation() {
    let d = library(false);
    json(d.path(), &MARK);
    unchanged(d.path(), || {
        assert!(!command(d.path(), &AGAIN[..3]).status.success());
        frame(
            d.path(),
            &[
                "click=1170,415",
                RETRY,
                "label=取消",
                "visible=重试该批失败项",
            ],
            &["panel=Some(Notices)"],
        );
    });
}

#[test]
fn retry_from_notifications_resolves_the_prompt_and_persists_the_marker() {
    let d = library(false);
    json(d.path(), &MARK);
    inject(d.path(), "UPDATE account SET first_full_done=1;");
    frame(
        d.path(),
        &[
            "click=1170,415",
            RETRY,
            OK,
            "visible=历史标记点计算完成",
            "absent=重试该批失败项",
        ],
        &["panel=Some(Notices)"],
    );
    frame(d.path(), &[], &["first=6 "]);
}

#[test]
fn retry_uses_original_date_and_decision_even_after_selection_changes() {
    let d = library(false);
    let first = json(d.path(), &MARK);
    inject(
        d.path(),
        "DELETE FROM artist_selection; UPDATE account SET first_full_done=1;
        UPDATE work_source SET posted_at=10 WHERE work_id=6;",
    );
    let r = json(d.path(), &AGAIN);
    assert_eq!(first["decisionSeq"], r["decisionSeq"]);
    assert_ne!(first["computationId"], r["computationId"]);
    assert_eq!(r["results"][0]["boundaryWorkId"], 5);
}

#[test]
fn replay_cannot_revive_an_obsolete_failure() {
    let d = library(false);
    json(d.path(), &MARK);
    inject(d.path(), "UPDATE account SET first_full_done=1;");
    json(d.path(), &["review", "mark", "8", "Y", "8", "confirm"]);
    unchanged(d.path(), || {
        assert!(!command(d.path(), &AGAIN).status.success())
    });
    frame(d.path(), &[], &["first=8 "]);
}

#[test]
fn retry_limits_itself_to_still_failed_artists_and_cannot_be_replayed() {
    let d = library(true);
    inject(
        d.path(),
        "INSERT INTO artist(id,status) VALUES(2,'confirmed');
        INSERT INTO artist_selection(artist_id) VALUES(2);
        INSERT INTO account(artist_id,platform,account_uid) VALUES(2,'Y','second');
        UPDATE crawl_work SET artist_id=2 WHERE work_id=5;
        INSERT INTO similarity_round(artist_id,status,created_at,completed_at,completed_seq)
            VALUES(2,'completed',10,20,2);",
    );
    assert_eq!(json(d.path(), &MARK)["status"], "partial");
    pending(d.path(), &[("2:Y", "failed")]);
    inject(
        d.path(),
        "UPDATE account SET first_full_done=1 WHERE artist_id=2;",
    );
    let r = json(d.path(), &AGAIN);
    assert_eq!(r["results"].as_array().unwrap().len(), 1);
    assert_eq!(r["status"], "completed");
    let target = &r["results"][0];
    assert_eq!(target["artistId"], 2);
    assert_eq!(target["platform"], "Y");
    assert_eq!(target["status"], "completed");
    assert_eq!(target["boundaryWorkId"], 5);
    pending(d.path(), &[]);
    assert!(!command(d.path(), &AGAIN).status.success());
}

#[test]
fn newly_bound_account_must_also_be_complete_when_retrying() {
    let d = library(false);
    json(d.path(), &MARK);
    inject(
        d.path(),
        "UPDATE account SET first_full_done=1;
        INSERT INTO account(artist_id,platform,account_uid) VALUES(1,'Y','new');",
    );
    assert_eq!(json(d.path(), &AGAIN)["results"][0]["status"], "partial");
    frame(d.path(), &[], &["first=1 "]);
}
