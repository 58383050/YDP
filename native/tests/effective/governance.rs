clauses! { "B00";
    deferred_choice, "EA-1011", "F17-UI01-NAVIGATION-REGRILL-01";
    decision_order, "EA-1076", "RUN-10";
    withdrawn_items, "EA-1077", "RUN-11";
}

clauses! { "B01";
    legacy_baseline, "EA-1029", "G01";
    disambiguate_questions, "EA-1037", "G10";
    compare_locked, "EA-1042", "G04-SOURCE-AUDIT";
    audit_candidates, "EA-1060", "G-FEAT-ARCHIVE-20261026";
    evidence_before_question, "EA-1061", "G-GRILL-BATCH-DETAIL-20261026";
    cross_feature_batch, "EA-1062", "G-GRILL-BATCH-DETAIL-20261026-ADDENDUM";
    outline_first, "EA-1063", "G-GOV-ARCH-CODE-QUALITY-20261029";
    preview_gate, "EA-1064", "G-GOV-UI-PREIMPLEMENTATION-20261029";
}

clauses! { "B07";
    missing_list, "EA-503-01", "G-CAND-524";
    list_scope, "EA-503-05", "G-CAND-524";
    management_entry, "EA-520-01", "G-CAND-541";
    import_fairness, "EA-785", "GM-255";
    request_replacement, "EA-790", "GM-260";
}

clauses! { "B08";
    no_sidebar, "EA-1049", "G25";
    no_notifications, "EA-1050", "G26";
}

clauses! { "B10";
    preferences, "EA-84", "G-CAND-90";
    save_draft, "EA-515-01", "G-CAND-536";
    discard_draft, "EA-515-02", "G-CAND-536";
    keyboard_order, "EA-516-03", "G-CAND-537";
}

clauses! { "B12";
    home_evidence, "EA-830", "PF-002";
    incremental, "EA-863", "PF-035";
    original_cover, "EA-883", "PF-055";
    selection_translation, "EA-894", "PF-066";
    creator_tags, "EA-896", "PF-068";
    missing_bulk, "EA-898", "PF-070";
    source_filter, "EA-917", "PF-089";
    feedback_position, "EA-920", "PF-092";
    new_directory, "EA-943", "PF-115";
    health_recovery, "EA-985", "FS037";
}

use super::fixtures::*;

#[test]
fn same_creator() {
    super::original("EA-941", "B12", "PF-113");
    super::original("EA-539", "B03", "GM-003");
    let common = "INSERT INTO account(artist_id,platform,account_uid,binding_origin)
        VALUES(1,'Y','901','manual');";
    let donor = seed(common);
    db(donor.path()).execute_batch("UPDATE artist_name SET name='Donor';
        INSERT INTO account(artist_id,platform,account_uid) VALUES(1,'P','902'),(1,'P','903');")
        .unwrap();
    let source = donor.path().join("sample.db");
    let import = ["storage","import-identities",source.to_str().unwrap()];
    for split in [true,false] {
        let d = seed(common);
        let root = d.path();
        if split {
            db(root).execute_batch("INSERT INTO artist(id,status) VALUES(2,'confirmed');
                INSERT INTO account(artist_id,platform,account_uid) VALUES(2,'P','903');").unwrap();
            let refused = command(root, &import);
            assert!(!refused.status.success());
            assert!(String::from_utf8_lossy(&refused.stderr).contains("import_conflict"));
        } else {
            run(root, &import);
            run(root, &import);
            for uid in ["902","903"] {
                frame(root, &["artists","label=画师名 / 别名 / UID",&format!("paste=P/{uid}"),
                    "visible=已选总数 1 · 当前筛选内已选 1","visible=Studio 01"],
                    &["artist=Studio 01 "]);
            }
        }
        let owners: String = db(root).query_row(
            "SELECT group_concat(platform||account_uid||':'||artist_id,',' ORDER BY account_uid)
             FROM account", [], |r| r.get(0)).unwrap();
        assert_eq!(owners, if split {"Y901:1,P903:2"} else {"Y901:1,P902:1,P903:1"});
    }
}

#[test]
fn extra_sites() {
    super::original("EA-960", "B12", "FS012");
    super::original("EA-88", "B02", "G-CAND-94");
    let d = seed("INSERT INTO source_adapter(source,state,target_domain)
        VALUES('S','pending_verification','https://www.sakugabooru.com');
        INSERT INTO source_priority(dimension,source,position) VALUES('image','S',-1);
        INSERT INTO work_source(work_id,source,source_pid,posted_at) VALUES(1,'S','999',1);");
    let root = d.path();
    let sites = run(root, &["sites"]);
    let codes: Vec<_> = sites.lines().map(|s| s.split('\t').next().unwrap()).collect();
    assert!(codes.contains(&"Y") && codes.contains(&"S"));
    assert!(!codes.contains(&"K"));
    // A login protocol entry is not evidence of an enabled gallery source.
    assert_eq!(cli(root, &["review","reminders","1"])["items"],
        json!([{"platform":"Y"},{"platform":"P"},{"platform":"D"}]));
    for (state, post, hidden, image) in [
        ("pending_verification","Y 1","S 999","image=Y "),
        ("active","S 999","Y 1","image=S "),
        ("disabled","Y 1","S 999","image=Y "),
    ] {
        db(root).execute("UPDATE source_adapter SET state=? WHERE source='S'",[state]).unwrap();
        frame(root, &["artists","visible=重置勾选","absent=G","back",
            "open",&format!("visible={post}"),&format!("absent={hidden}")],
            &["detail=1 ",image,"artist=Studio 01 "]);
    }
    no_download(root);
}

#[test]
fn ea_1049_1050_503_05_missing_file_does_not_hijack_navigation() {
    let d = seed("INSERT INTO work_version(id,work_id,source,source_pid,created_at)
        VALUES(3,3,'Y','3',1);
        INSERT INTO local_file(artist_id,rel_path,present,owned,version_id)
        VALUES(1,'old/3.png',0,1,3);");
    let root = d.path();
    let before = cli(root, &["review","feed"])["cards"].take();
    assert!(before.as_array().unwrap().iter().all(|c| c["code"] == "A01"));
    frame(root, &["label=仅排除已下载","next","artists","visible=重置勾选",
        "absent=无本地原图","absent=导入本地目录","absent=补回","back",
        "absent=补回","open","visible=Y 41","back"],
        &["page=2/4 count=40 first=41 ","panel=None"]);
    assert_eq!(cli(root, &["review","feed"])["cards"],before);
    no_download(root);
}
