use super::*;

fn pending(root: &Path) -> Value {
    json(root, &["review", "pending"])["items"].take()
}

const COAUTHORS: &str = r#"INSERT INTO review_item(id,kind,subject_key,evidence)
    VALUES(32,'work_owner_pending','22','[{"authorUid":"77"},{"authorUid":"78"}]');"#;

#[test]
fn one_pending_work_for_two_authors() {
    let dir = seeded(COAUTHORS);
    let root = dir.path();
    let feed = json(root, &["review","feed"]);
    let cards = feed["cards"].as_array().unwrap();
    assert_eq!(cards.len(), 1, "EA-SUP-06");
    assert_eq!(cards[0]["count"], 1, "EA-SUP-06");
    assert_eq!(cards[0]["zone"], "important", "EA-478-01");
    assert_eq!(cards[0]["code"], "G499", "EA-478-01");
    let issue = &cards[0]["items"][0];
    assert_eq!(issue["subjectKey"], "22", "EA-475-01");
    assert_eq!(issue["evidence"], json!([{"authorUid":"77"},{"authorUid":"78"}]), "EA-478-02");
    let last = gui(root, &[BELL,"label=定位审核项","visible=work_owner_pending · 22"]);
    assert!(last.contains("panel=Some(Notices)"), "EA-475-03 {last}");
    assert_eq!(pending(root), cards[0]["items"], "EA-499-03");
    assert_eq!(json(root, &["review","diagnostics"])["tasks"], json!([]), "EA-499-03");
}

macro_rules! blocked {
    ($($name:ident, $ea:literal, $evidence:literal, $payload:expr, $reason:literal;)+) => {$(
        #[test]
        fn $name() {
            let dir = seeded(&format!(
                "INSERT INTO review_item(id,kind,subject_key,evidence)
                 VALUES(45,'work_owner_pending','123','{}');", $evidence));
            let root = dir.path();
            let before = pending(root);
            assert_eq!(before[0]["subjectKey"], "123", $ea);
            let out = command(root, &["review","decide","45","confirm",&$payload.to_string()]);
            assert!(!out.status.success(), "{} accepted {:?}", $ea, $payload);
            let error = String::from_utf8_lossy(&out.stderr);
            assert!(error.contains($reason), "{} expected {} in {}", $ea, $reason, error);
            assert_eq!(pending(root), before, $ea);
            assert_eq!(json(root, &["review","feed"])["cards"][0]["items"], before, $ea);
        }
    )+};
}

blocked! {
    participants_without_main, "EA-473-02", r#"[{"authorUid":"77"},{"authorUid":"78"}]"#,
        json!({"participants":[1]}), "mainArtistId required";
    no_verified_origin, "EA-475-02", "[]", json!({"mainArtistId":1}), "missing source evidence";
    tag_is_not_evidence, "EA-483-02", r#"[{"type":"tag","authorUid":"77"}]"#,
        json!({"mainArtistId":1}), "missing source evidence";
    no_confirmation_by_note, "EA-490-02", r#"[{"type":"note","authorUid":"77"}]"#,
        json!({"mainArtistId":1,"note":"assign"}), "missing source evidence";
    empty_uid, "EA-831", r#"[{"type":"source","authorUid":"  "}]"#,
        json!({"mainArtistId":1}), "missing source evidence";
}

#[test]
fn conflict_is_not_ownership_and_a_pause_does_not_clear_it() {
    let dir = seeded(ISSUE);
    let root = dir.path();
    inject(root, COAUTHORS);
    let claim = ["review","decide","32","confirm",r#"{"mainArtistId":1}"#];
    let result = json(root, &["review","decide","31","defer"]);
    assert_eq!(result["status"], "open", "EA-494-03");
    assert_eq!(pending(root)[1]["lastVerdict"], "pause", "EA-492-01");
    let refused = command(root, &claim);
    assert!(!refused.status.success(), "EA-473-02");
    assert!(String::from_utf8_lossy(&refused.stderr).contains("ownership blocked"), "EA-473-02");
    assert_eq!(pending(root)[1]["evidence"], json!([{"sourceId":"Y22"}]), "EA-486-02");
    let saved = json(root, &["review","decide","31","confirm"]);
    assert!(saved["decisionId"].as_i64() > result["decisionId"].as_i64(), "EA-492-03");
    assert_eq!(pending(root).as_array().unwrap().len(), 1, "EA-494-03");
    assert_eq!(json(root, &claim)["status"], "resolved", "EA-473-01");
    assert_eq!(pending(root), json!([]), "EA-473-01");
    assert!(!command(root, &claim).status.success(), "EA-492-03");
}

#[test]
fn new_issue_never_inherits_a_nearby_verdict() {
    let dir = seeded(ISSUE);
    let root = dir.path();
    let last = gui(root, &["theme",BELL,"label=待审核","visible=source_conflict · 22",
        "label=查看依据",r#"visible=[{"sourceId":"Y22"}]"#,"visible=拒绝","visible=暂缓"]);
    assert!(last.contains("theme=dark "), "EA-493-02 {last}");
    assert_eq!(pending(root)[0]["lastVerdict"], Value::Null, "EA-493-03");
    assert_eq!(json(root, &["review","decide","31","confirm"])["status"], "resolved", "EA-492-01");
    inject(root, r#"INSERT INTO review_item(id,kind,subject_key,evidence)
        VALUES(33,'source_conflict','222','[]');"#);
    let fresh = pending(root);
    assert_eq!(fresh[0]["subjectKey"], "222", "EA-498-02");
    assert!(fresh[0]["lastVerdict"].is_null(), "EA-498-02");
    assert!(!command(root, &["review","decide","33","confirm"]).status.success(), "EA-498-01");
    assert_eq!(pending(root), fresh, "EA-498-01");
}

#[test]
fn attribution_does_not_bind_a_participant_account() {
    let dir = seeded(COAUTHORS);
    let root = dir.path();
    let missing = || json(root, &["review","reminders","1"])["items"].take();
    let before = missing();
    assert!(before.as_array().unwrap().contains(&json!({"platform":"P"})), "EA-484-02");
    let receipt = json(root, &["review","decide","32","confirm",r#"{"mainArtistId":1}"#]);
    assert_eq!(receipt["status"], "resolved", "EA-487-02");
    assert_eq!(missing(), before, "EA-484-02");
    let last = gui(root, &["artists","label=画师名 / 别名 / UID","paste=P/77",
        "visible=暂无匹配的画师"]);
    assert!(last.contains("artist=Studio 01 "), "EA-487-02 {last}");
}
