use super::filtered_counts::selected;
use super::*;
use serde_json::json;

fn card(feed: &Value, code: &str) -> Value {
    feed["cards"]
        .as_array()
        .unwrap()
        .iter()
        .find(|c| c["code"] == code)
        .cloned()
        .unwrap_or(Value::Null)
}

fn check(ea: &str, site: &str, uid: &str, times: &[i64], peer: bool, archive: bool) {
    let d = seeded(&format!(
        "INSERT INTO artist(id,status) VALUES(2,'confirmed'),(3,'confirmed');
         INSERT INTO artist_name(artist_id,name,kind) VALUES
            (2,'North','current'),(3,'South','current');
         INSERT INTO account(id,artist_id,platform,account_uid,status) VALUES
            (21,2,'{site}','{uid}','active'),(22,2,'G','neighbour','pending_archive'),
            (23,3,'P','99999','{}');
         INSERT INTO account_fault(id,account_id) VALUES(41,21);
         INSERT INTO fault_event(account_fault_id,at,event_type,voided) VALUES
            (41,900,'404',1),(41,901,'voided_audit',0);",
        if peer { "pending_archive" } else { "active" }
    ));
    let root = d.path();
    let read = || json(root, &["review", "feed"]);
    for (i, at) in times.iter().enumerate() {
        inject(
            root,
            &format!(
                "INSERT INTO fault_event(account_fault_id,at,event_type,voided)
             VALUES(41,{at},'404',0);"
            ),
        );
        let group = card(&read(), "G174");
        assert_eq!(
            group["items"],
            json!([{
                "id":41,"accountId":21,"artistId":2,"platform":site,"uid":uid,
                "kind":"homepage_404","occurrences":i+1,"lastAt":times[..=i].iter().max()
            }]),
            "{ea}"
        );
    }
    let issues = |count: usize, north: bool| {
        let label = format!("visible=待人工确认 {count} 位画师");
        let last = gui(
            root,
            &[
                "artists",
                "label=异常筛选",
                &label,
                if north {
                    "visible=North"
                } else {
                    "absent=North"
                },
                if peer {
                    "visible=South"
                } else {
                    "absent=South"
                },
            ],
        );
        assert!(last.contains("panel=Some(Artists)"), "{ea} {last}");
        selected(&d, &[1]);
    };
    let others = usize::from(peer);
    issues(1 + others, true);
    let before = read();
    assert_eq!(card(&before, "A03")["count"], 1 + others, "{ea}");
    let resolve = || {
        inject(
            root,
            "UPDATE account_fault SET state='resolved' WHERE id=41;",
        )
    };
    let decide = || {
        let action = if archive { "confirm" } else { "reject" };
        let receipt = json(root, &["review", "archive", "22", action]);
        assert_eq!(
            receipt["status"],
            if archive { "archived" } else { "active" },
            "{ea}"
        );
        let replay = command(
            root,
            &[
                "review",
                "archive",
                "22",
                if archive { "reject" } else { "confirm" },
            ],
        );
        assert!(!replay.status.success(), "{ea}");
    };
    if archive {
        decide();
        assert_eq!(
            card(&read(), "G174")["items"],
            card(&before, "G174")["items"],
            "{ea}"
        );
        issues(1 + others, true);
        resolve();
    } else {
        resolve();
        assert!(card(&read(), "G174").is_null(), "{ea}");
        assert_eq!(
            card(&read(), "A03")["items"],
            card(&before, "A03")["items"],
            "{ea}"
        );
        issues(1 + others, true);
        decide();
    }
    issues(others, false);
    let after = read();
    assert!(card(&after, "G174").is_null(), "{ea}");
    if peer {
        let remaining = card(&after, "A03");
        assert_eq!(after["cards"].as_array().unwrap().len(), 1, "{ea}");
        assert_eq!(remaining["count"], 1, "{ea}");
        assert_eq!(
            remaining["items"],
            json!([{"id":23,"artistId":3,"platform":"P","uid":"99999","displayName":""}]),
            "{ea}"
        );
    } else {
        assert_eq!(after["cards"], json!([]), "{ea}");
    }
    inject(
        root,
        "INSERT INTO account_fault(id,account_id) VALUES(42,21);
         INSERT INTO fault_event(account_fault_id,at,event_type,voided) VALUES(42,950,'404',0);",
    );
    let reopened = card(&read(), "G174");
    assert_eq!(reopened["count"], 1, "{ea}");
    assert_eq!(reopened["items"][0]["id"], 42, "{ea}");
    assert_eq!(reopened["items"][0]["uid"], uid, "{ea}");
    assert_eq!(reopened["items"][0]["occurrences"], 1, "{ea}");
    issues(1 + others, true);
}

macro_rules! cases {
    ($($name:ident, $ea:literal, $site:literal, $uid:literal, $times:expr, $peer:literal, $archive:literal;)+) => {$(
        #[test]
        fn $name() {
            eprintln!("{}", $ea);
            check($ea,$site,$uid,$times,$peer,$archive);
        }
    )+};
}

cases! {
    row_pending, "EA-120", "Y", "ink", &[14], false, false;
    parallel_states, "EA-121", "D", "wash", &[13,21], true, true;
    exact_account, "EA-144", "P", "701", &[19,9], true, false;
    sibling_preserved, "EA-145", "Y", "brush", &[8,18], false, true;
    audit_is_not_failure, "EA-160", "D", "later", &[29,7], false, false;
    committed_only, "EA-162", "P", "702", &[9,11], true, true;
    recurring_reports, "EA-163", "P", "703", &[30,40,50], false, false;
    independent_review, "EA-165", "Y", "pair", &[5,17,8], true, false;
    stale_result, "EA-168", "D", "past", &[31], false, true;
    no_repeat_action, "EA-170", "P", "704", &[42], true, false;
    excluded_observations, "EA-173", "Y", "quiet", &[7], true, true;
    fault_not_row, "EA-174", "P", "705", &[13,2], false, true;
    reliable_events, "EA-175", "D", "umber", &[10,20], true, true;
    reason_and_count, "EA-184", "Y", "reason", &[10,30,20], true, false;
    final_owner, "EA-192", "P", "706", &[21,12], false, true;
    remaining_owner, "EA-194", "D", "other", &[11], true, true;
    background_resolution, "EA-196", "Y", "final", &[16,42], false, true;
    pending_archive, "EA-558", "P", "707", &[17], true, false;
    supplementary_pixiv, "EA-858", "P", "708", &[17,29], false, false;
    review_entry, "EA-945", "Y", "archive", &[18,15], true, true;
    fault_detail, "EA-1028", "P", "709", &[11,31,21], false, false;
    selection_on_empty, "EA-SUP-11", "D", "cleared", &[22,14], false, false;
}

#[test]
fn late_1103_resolution_then_new_fault_has_no_inherited_events() {
    let d = seeded(
        "INSERT INTO account(id,artist_id,platform,account_uid) VALUES(21,1,'Y','y77');
        INSERT INTO account_fault(id,account_id,state) VALUES(1,21,'resolved'),(2,21,'open');
        INSERT INTO fault_event(account_fault_id,at,event_type,voided) VALUES
            (1,2,'404',0),(1,3,'404',0),(2,4,'404',0),(2,5,'404',1);",
    );
    let feed = json(d.path(), &["review", "feed"]);
    let faults = card(&feed, "G174");
    assert_eq!(faults["items"].as_array().unwrap().len(), 1);
    assert_eq!(faults["items"][0]["id"], 2);
    assert_eq!(faults["items"][0]["occurrences"], 1);
    assert_eq!(faults["items"][0]["lastAt"], 4);
}
