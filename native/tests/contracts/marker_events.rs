use super::feed::feed;
use super::*;

fn attempt(root: &Path, id: i64, decision: i64, artist: i64, site: &str, status: &str) {
    inject(
        root,
        &format!(
            "INSERT INTO dpy_computation(id,decision_seq,created_at) VALUES({id},{decision},{id});
         INSERT INTO dpy_target(computation_id,artist_id,platform,status,decision_seq)
         VALUES({id},{artist},'{site}','{status}',{decision});"
        ),
    );
}

pub(super) fn pending(root: &Path, expected: &[(&str, &str)]) {
    let data = feed(root);
    let cards = data["cards"].as_array().unwrap();
    if expected.is_empty() {
        assert!(cards.is_empty(), "{data}");
        return;
    }
    assert_eq!(cards.len(), 1);
    let card = &cards[0];
    assert_eq!(card["code"], "A15");
    assert_eq!(card["count"], expected.len());
    let rows = card["items"].as_array().unwrap();
    assert_eq!(rows.len(), expected.len());
    for &(key, state) in expected {
        assert!(
            rows.iter().any(|r| r["id"] == key && r["state"] == state),
            "{data}"
        );
    }
}

#[test]
fn successful_retry_clears_the_failure_without_a_new_decision() {
    let d = sample();
    let root = d.path();
    attempt(root, 1, 7, 1, "Y", "failed");
    pending(root, &[("1:Y", "failed")]);
    attempt(root, 2, 7, 1, "Y", "completed");
    pending(root, &[]);
}

#[test]
fn partial_retry_replaces_the_old_state_instead_of_duplicating_a_target() {
    let d = sample();
    attempt(d.path(), 1, 4, 1, "P", "failed");
    attempt(d.path(), 2, 4, 1, "P", "partial");
    pending(d.path(), &[("1:P", "partial")]);
}

#[test]
fn running_retry_withholds_the_old_prompt_until_a_new_failure_arrives() {
    let d = sample();
    let root = d.path();
    attempt(root, 1, 9, 1, "D", "partial");
    attempt(root, 2, 9, 1, "D", "running");
    pending(root, &[]);
    inject(
        root,
        "UPDATE dpy_target SET status='failed' WHERE computation_id=2;",
    );
    pending(root, &[("1:D", "failed")]);
}

#[test]
fn older_decision_retried_last_cannot_revive_a_resolved_prompt() {
    let d = sample();
    attempt(d.path(), 1, 5, 1, "Y", "completed");
    attempt(d.path(), 2, 4, 1, "Y", "failed");
    pending(d.path(), &[]);
}

#[test]
fn later_success_from_an_obsolete_decision_cannot_erase_a_new_failure() {
    let d = sample();
    attempt(d.path(), 1, 8, 1, "Y", "partial");
    attempt(d.path(), 2, 7, 1, "Y", "completed");
    pending(d.path(), &[("1:Y", "partial")]);
}

#[test]
fn late_update_of_the_original_attempt_does_not_defeat_its_retry() {
    let d = sample();
    attempt(d.path(), 1, 8, 1, "Y", "running");
    attempt(d.path(), 2, 8, 1, "Y", "completed");
    inject(
        d.path(),
        "UPDATE dpy_target SET status='failed' WHERE computation_id=1;",
    );
    pending(d.path(), &[]);
}

#[test]
fn retry_resolves_only_one_artist_and_platform_pair() {
    let d = seeded("INSERT INTO artist(id,status) VALUES(2,'confirmed');");
    let root = d.path();
    attempt(root, 1, 8, 1, "Y", "failed");
    inject(
        root,
        "INSERT INTO dpy_target(computation_id,artist_id,platform,status,decision_seq)
        VALUES(1,2,'Y','partial',8),(1,1,'P','failed',8);",
    );
    attempt(root, 2, 8, 1, "Y", "completed");
    pending(root, &[("2:Y", "partial"), ("1:P", "failed")]);
}

#[test]
fn removing_one_artist_retires_only_their_failure_prompt() {
    let d = seeded("INSERT INTO artist(id,status) VALUES(2,'confirmed');");
    let root = d.path();
    attempt(root, 1, 8, 1, "Y", "failed");
    attempt(root, 2, 9, 2, "Y", "partial");
    pending(root, &[("1:Y", "failed"), ("2:Y", "partial")]);
    inject(root, "DELETE FROM artist WHERE id=2;");
    pending(root, &[("1:Y", "failed")]);
}

pub(super) fn unchanged(root: &Path, op: impl FnOnce()) {
    run(root, &["storage", "export", "before.db"]);
    op();
    run(root, &["storage", "export", "after.db"]);
    let delta = json(root, &["storage", "inspect", "before.db", "after.db"]);
    for table in [
        "dpy_marker",
        "dpy_computation",
        "dpy_target",
        "dpy_account_result",
    ] {
        assert!(
            delta["differences"]
                .as_object()
                .unwrap()
                .get(table)
                .is_none(),
            "{delta}"
        );
    }
}

fn passive(actions: &[&str]) -> TempDir {
    let d = seeded(
        "INSERT INTO ui_pref(key,value) VALUES('waterfall_strict','strict');
        INSERT INTO dpy_marker VALUES(1,'Y',6,100);",
    );
    let root = d.path();
    unchanged(root, || frame(root, actions, &["page=2/4 "]));
    d
}

#[test]
fn paging_and_scrolling_do_not_implicitly_confirm_a_marker() {
    let d = passive(&["viewport=1200x440", "next", "hover=500,300", "scroll=-300"]);
    frame(d.path(), &[], &["first=6 "]);
}

#[test]
fn reading_multiple_details_does_not_submit_a_marker() {
    let d = passive(&["next", "open", "right", "visible=2 / 40", "back"]);
    frame(d.path(), &[], &["page=2/4 count=40 first=46 "]);
    frame(d.path(), &["previous"], &["page=1/4 count=40 first=6 "]);
}

#[test]
fn dismissing_the_drawer_does_not_trigger_an_implicit_retry() {
    let d = sample();
    attempt(d.path(), 1, 3, 1, "Y", "failed");
    unchanged(d.path(), || {
        frame(
            d.path(),
            &["next", "click=1170,415", "visible=重要通知", "back"],
            &["page=2/4 "],
        );
    });
    pending(d.path(), &[("1:Y", "failed")]);
}
