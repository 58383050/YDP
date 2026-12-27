use super::filtered_counts::selected;
use super::*;
use serde_json::json;

fn issues(root: &Path, dark: bool, expected: bool, ea: &str) {
    let mut actions = vec!["artists", "label=异常筛选"];
    if dark {
        actions.insert(0, "theme");
    }
    if expected {
        actions.extend(["visible=待人工确认 1 位画师", "visible=North"]);
    } else {
        actions.extend(["visible=待人工确认 0 位画师", "absent=North"]);
    }
    actions.extend(["absent=South", "url="]);
    let last = gui(root, &actions);
    assert!(last.contains("panel=Some(Artists)"), "{ea} {last}");
}

// The two channels share an account, not a lifecycle. A second site
// uses the same UID. Drop one signal, reopen, then drop the other.
fn signals(ea: &str, site: &str, dark: bool, fault_first: bool, times: &[i64]) {
    let other = if site == "P" { "D" } else { "P" };
    let key = format!("identity:{}:712", site.to_lowercase());
    let d = seeded(&format!(
        "INSERT INTO artist(id,status) VALUES(2,'confirmed'),(3,'confirmed');
        INSERT INTO artist_name(artist_id,name,kind) VALUES
            (2,'North','current'),(3,'South','current');
        INSERT INTO account(id,artist_id,platform,account_uid) VALUES
            (21,2,'{site}','712'),(22,3,'{other}','712');
        INSERT INTO account_fault(id,account_id) VALUES(41,21);
        INSERT INTO fault_event(account_fault_id,at,event_type,voided) VALUES
            (41,999,'404',1),(41,998,'timeout',0);
        INSERT INTO review_item(id,kind,subject_key,evidence)
            VALUES(57,'source_conflict','{key}','[]');"
    ));
    let root = d.path();
    let faults = || {
        let feed = json(root, &["review", "feed"]);
        feed["cards"].as_array().unwrap().iter()
            .find(|c| c["code"] == "G174")
            .map(|c| c["items"].clone()).unwrap_or(json!([]))
    };
    let pending = || json(root, &["review", "pending"])["items"].take();
    let before = pending();
    assert_eq!(before[0]["subjectKey"], key, "{ea}");
    assert_eq!(before.as_array().unwrap().len(), 1, "{ea}");
    for (i, at) in times.iter().enumerate() {
        inject(root, &format!("INSERT INTO fault_event(account_fault_id,at,event_type,voided)
            VALUES(41,{at},'404',0);"));
        assert_eq!(faults(), json!([{
            "id":41,"accountId":21,"artistId":2,"platform":site,"uid":"712",
            "kind":"homepage_404","occurrences":i+1,"lastAt":times[..=i].iter().max()
        }]), "{ea}");
    }
    let original = faults();
    issues(root, dark, true, ea);
    assert_eq!(pending(), before, "{ea}");
    assert_eq!(faults(), original, "{ea}");
    for remove_fault in [fault_first, !fault_first] {
        if remove_fault {
            inject(root, "UPDATE account_fault SET state='resolved' WHERE id=41;");
            assert_eq!(faults(), json!([]), "{ea}");
        } else {
            let receipt = json(root, &["review","decide","57","reject"]);
            assert_eq!(receipt["status"], "resolved", "{ea}");
            assert_eq!(pending(), json!([]), "{ea}");
        }
        let one_left = fault_first == remove_fault;
        if one_left && remove_fault {
            assert_eq!(pending(), before, "{ea}");
        } else if one_left {
            assert_eq!(faults(), original, "{ea}");
        }
        issues(root, dark, one_left, ea);
        selected(&d, &[1]);
    }
}

macro_rules! states {
    ($($case:ident, $ea:literal, $site:literal, $dark:literal, $first:literal, $times:expr;)+) => {$(
        #[test]
        fn $case() {
            eprintln!("{}", $ea);
            signals($ea, $site, $dark, $first, $times);
        }
    )+};
}

// State inputs and identity only. The headless frame exposes no RGB or geometry.
states! {
    independent_identity, "EA-176", "P", false, true, &[21];
    light_pair, "EA-177", "Y", false, false, &[22,19];
    same_account, "EA-178", "D", false, true, &[23,24];
    light_single_to_none, "EA-179", "P", false, false, &[25];
    dark_independent, "EA-180", "Y", true, true, &[26];
    fault_survives, "EA-181", "D", true, false, &[27,26];
    identity_survives, "EA-182", "P", true, true, &[28,29];
    dark_pair, "EA-183", "Y", true, false, &[30,27];
    confirmed_homepage, "EA-1019", "D", false, false, &[31];
    unresolved_identity, "EA-1020", "Y", false, true, &[32];
    light_fault, "EA-1021", "P", false, false, &[33,30];
    concurrent_owner, "EA-1022", "Y", false, true, &[34,35];
    single_after_dual, "EA-1023", "D", false, false, &[36,34];
    dark_fault, "EA-1024", "P", true, false, &[37];
    pending_after_fault, "EA-1025", "D", true, true, &[38];
    separate_resolution, "EA-1026", "Y", true, true, &[39,38];
    dark_remaining, "EA-1027", "D", true, false, &[40,41];
    keep_both_states, "EA-461-02", "P", true, true, &[42,43];
    persistent_warning, "EA-464-02", "Y", false, false, &[44,43];
    row_and_issue, "EA-511-03", "P", false, true, &[45,46];
}

#[test]
fn shared_account_1103_does_not_count_voided_or_uncertain_events() {
    signals("B08-1103", "Y", true, true, &[101, 104, 102]);
}
