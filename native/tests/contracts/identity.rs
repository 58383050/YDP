use super::*;
mod occupied;
use serde_json::json;
use occupied::reject_split;

const BINDING: &str =
    "INSERT INTO binding_candidate(id,artist_id,platform,account_uid,display_name,evidence)
    VALUES(17,1,'P','812','Orchid','[]');";
const LOCAL: &str =
    "INSERT INTO account(artist_id,platform,account_uid,display_name,binding_origin)
    VALUES(1,'Y','home','Studio 01','manual');";
const CIRCLE: &str = "INSERT INTO society(id,name,source_url,status)
    VALUES(7,'Orchid','https://example.invalid/group','confirmed');
    INSERT INTO society_account(society_id,platform,account_uid) VALUES(7,'P','711');
    INSERT INTO society_relation(society_id,artist_id,kind) VALUES(7,1,'verified_member');";

fn merge(root: &Path, source: &TempDir) {
    let path = source.path().join("sample.db");
    run(
        root,
        &["storage", "import-identities", path.to_str().unwrap()],
    );
}

fn diff(root: &Path) -> Value {
    run(root, &["storage", "export", "after.db"]);
    json(root, &["storage", "inspect", "before.db", "after.db"])["differences"].take()
}

#[test]
fn stable_account_merge_adds_only_the_new_binding_and_preserves_the_local_name() {
    let dest = seeded(LOCAL);
    let source = seeded(LOCAL);
    inject(
        source.path(),
        "UPDATE artist_name SET name='Backup name';
        INSERT INTO account(artist_id,platform,account_uid) VALUES(1,'P','812');",
    );
    let root = dest.path();
    run(root, &["storage", "export", "before.db"]);
    merge(root, &source);
    let delta = diff(root);
    assert_eq!(delta["account"], json!({"added":1,"removed":0,"changed":0}));
    assert!(delta["artist"].is_null());
    frame(
        root,
        &[
            "artists",
            "label=画师名 / 别名 / UID",
            "paste=P/812",
            "visible=Studio 01",
        ],
        &["artist=Studio 01 "],
    );
}

#[test]
fn equal_display_names_or_uids_on_different_sites_do_not_merge_people() {
    let dest = seeded(LOCAL);
    let source =
        seeded("INSERT INTO account(artist_id,platform,account_uid) VALUES(1,'D','home');");
    run(dest.path(), &["storage", "export", "before.db"]);
    merge(dest.path(), &source);
    let delta = diff(dest.path());
    assert_eq!(delta["artist"]["added"], 1);
    assert_eq!(delta["account"]["added"], 1);
    frame(
        dest.path(),
        &["artists", "visible=已选 2"],
        &["artist=Studio 01,Studio 01 "],
    );
}

#[test]
fn a_backup_linking_two_local_owners_aborts_the_entire_identity_import() {
    let dest = seeded(LOCAL);
    let source = seeded(LOCAL);
    inject(
        dest.path(),
        "INSERT INTO artist(id,status) VALUES(2,'confirmed');
        INSERT INTO account(artist_id,platform,account_uid) VALUES(2,'P','812');",
    );
    inject(
        source.path(),
        "INSERT INTO account(artist_id,platform,account_uid) VALUES(1,'P','812');",
    );
    run(dest.path(), &["storage", "export", "before.db"]);
    let file = source.path().join("sample.db");
    let result = command(
        dest.path(),
        &["storage", "import-identities", file.to_str().unwrap()],
    );
    assert!(!result.status.success());
    assert!(String::from_utf8_lossy(&result.stderr).contains("import_conflict"));
    assert_eq!(diff(dest.path()), json!({}));
}

#[test]
fn importing_a_society_keeps_its_account_out_of_the_member_and_reminder_scope() {
    let source = seeded(LOCAL);
    inject(source.path(), CIRCLE);
    let dest = seeded(LOCAL);
    let root = dest.path();
    let before = json(root, &["review", "reminders", "1"]);
    run(root, &["storage", "export", "before.db"]);
    merge(root, &source);
    let delta = diff(root);
    for key in ["society", "society_account", "society_relation"] {
        assert_eq!(delta[key]["added"], 1, "{delta}");
    }
    assert!(delta["account"].is_null() && delta["artist"].is_null());
    assert_eq!(json(root, &["review", "reminders", "1"]), before);
}

#[test]
fn repeated_import_of_a_verified_membership_preserves_one_history_record() {
    let source = seeded(LOCAL);
    inject(source.path(), CIRCLE);
    let dest = seeded(LOCAL);
    merge(dest.path(), &source);
    run(dest.path(), &["storage", "export", "before.db"]);
    merge(dest.path(), &source);
    assert_eq!(diff(dest.path()), json!({}));
}

#[test]
fn an_explicit_split_preserves_the_selection_and_does_not_move_prior_works() {
    let dir = seeded(BINDING);
    let root = dir.path();
    inject(root, LOCAL);
    run(root, &["storage", "export", "before.db"]);
    let decision = json(root, &["review", "binding", "17", "split"]);
    assert_eq!(decision["status"], "denied");
    assert!(decision["accountId"].as_i64().is_some());
    let changes = diff(root);
    for table in ["artist", "artist_name", "artist_fetch_scope", "account"] {
        assert_eq!(changes[table]["added"], 1, "{table} {changes}");
    }
    assert!(changes["artist_selection"].is_null());
    assert!(changes["work"].is_null() && changes["crawl_work"].is_null());
    frame(
        root,
        &[
            "artists",
            "label=画师名 / 别名 / UID",
            "paste=P/812",
            "visible=Orchid",
            "visible=已选总数 1 · 当前筛选内已选 0",
        ],
        &["count=40 first=1 ", "artist=Studio 01 "],
    );
    assert!(
        !command(root, &["review", "binding", "17", "split"])
            .status
            .success()
    );
}

#[test]
fn the_notification_split_action_survives_restart_and_leaves_the_original_reminder_open() {
    let dir = seeded(BINDING);
    let root = dir.path();
    let before = json(root, &["review", "reminders", "1"]);
    frame(
        root,
        &[
            "click=1170,415",
            "visible=拒绝关联",
            "label=拒绝并独立建档",
            "absent=拒绝并独立建档",
        ],
        &["panel=Some(Notices)"],
    );
    assert_eq!(json(root, &["review", "reminders", "1"]), before);
    frame(
        root,
        &["artists", "visible=Orchid|Studio 01"],
        &["artist=Studio 01 "],
    );
}

#[test]
fn exclusive_import_preference_selects_only_the_independent_artist() {
    let dir = seeded(BINDING);
    inject(
        dir.path(),
        "INSERT INTO ui_pref(key,value) VALUES('import_select_only_new_artist','true');",
    );
    json(dir.path(), &["review", "binding", "17", "split"]);
    frame(
        dir.path(),
        &[
            "artists",
            "visible=已选 1",
            "visible=Orchid|Studio 01",
            "back",
        ],
        &["artist=Orchid ", "page=0/0 count=0 "],
    );
}

#[test]
fn a_society_name_alone_cannot_absorb_an_independent_person() {
    let dir = seeded(BINDING);
    let root = dir.path();
    inject(root, CIRCLE);
    run(root, &["storage", "export", "before.db"]);
    json(root, &["review", "binding", "17", "split"]);
    let delta = diff(root);
    assert_eq!(delta["artist"]["added"], 1);
    for key in ["society", "society_account", "society_relation"] {
        assert!(delta[key].is_null(), "{delta}");
    }
}

#[test]
fn an_existing_society_account_cannot_be_reassigned_to_a_new_person() {
    let dir = seeded(BINDING);
    inject(dir.path(), CIRCLE);
    inject(dir.path(), "UPDATE society_account SET account_uid='812';");
    reject_split(dir.path());
}

#[test]
fn a_manually_owned_account_cannot_be_detached_by_a_candidate_for_another_artist() {
    let dir = seeded(BINDING);
    inject(dir.path(),"INSERT INTO artist(id,status) VALUES(2,'confirmed');
        INSERT INTO account(artist_id,platform,account_uid,binding_origin) VALUES(2,'P','812','manual');");
    reject_split(dir.path());
}

#[test]
fn failed_audit_rolls_back_the_new_identity_selection_and_denial_together() {
    let dir = seeded(BINDING);
    inject(
        dir.path(),
        "CREATE TRIGGER fail_audit BEFORE INSERT ON identity_event
        BEGIN SELECT raise(ABORT,'audit blocked'); END;",
    );
    reject_split(dir.path());
}

#[test]
fn plain_rejection_neither_creates_a_person_nor_changes_a_society() {
    let dir = seeded(BINDING);
    let root = dir.path();
    inject(root, CIRCLE);
    run(root, &["storage", "export", "before.db"]);
    let rejected = json(root, &["review", "binding", "17", "reject"]);
    assert_eq!(rejected.get("accountId"), Some(&Value::Null));
    let delta = diff(root);
    assert_eq!(delta["binding_candidate"]["changed"], 1);
    for key in ["artist", "account", "artist_selection", "society_relation"] {
        assert!(delta[key].is_null());
    }
}

fn split_circle_credit() -> (TempDir, Value) {
    let dir = seeded(BINDING);
    let root = dir.path();
    inject(root, CIRCLE);
    inject(
        root,
        r#"UPDATE society SET name='Collective' WHERE id=7;
        INSERT INTO work_attribution(pid,yid,archive_society_id) VALUES(91,'3',7),(92,'4',7);
        INSERT INTO review_item(id,kind,subject_key,evidence)
        VALUES(29,'work_owner_pending','91','[{"type":"source","authorUid":"812"}]');"#,
    );
    let decision = json(root, &["review", "binding", "17", "split"]);
    let owner = decision["artistId"].as_i64().unwrap();
    assert_ne!(owner, 1);
    (dir, json!({"mainArtistId":owner}))
}

#[test]
fn separately_confirmed_personal_credit_and_pure_society_work_archive_in_different_folders() {
    let (dir, owner) = split_circle_credit();
    let root = dir.path();
    let applied = json(
        root,
        &["review", "decide", "29", "confirm", &owner.to_string()],
    );
    assert_eq!(applied["status"], "resolved");
    let bytes = std::fs::read(root.join("covers/8.webp")).unwrap();
    let paths = transport::observe(
        move |_, _| (200, bytes.clone()),
        |port| {
            for (id, folder) in [("3", "Orchid"), ("4", "Collective")] {
                let url = format!("http://127.0.0.1:{port}/{id}.webp");
                let row = json(root, &["download", "add", id, &url]);
                assert_eq!(row["status"], "completed");
                let path = row["fileRelPath"].as_str().unwrap();
                assert!(path.starts_with(&format!("{folder}/")), "{path}");
                assert!(root.join("originals").join(path).is_file());
            }
        },
    );
    assert_eq!(paths, ["/3.webp", "/4.webp"]);
}

#[test]
fn a_source_conflict_blocks_ownership_even_after_the_person_is_separated() {
    let (dir, owner) = split_circle_credit();
    let root = dir.path();
    inject(
        root,
        "INSERT INTO review_item(kind,subject_key,evidence) VALUES('source_conflict','91','[]');",
    );
    let pending = json(root, &["review", "pending"]);
    let result = command(
        root,
        &["review", "decide", "29", "confirm", &owner.to_string()],
    );
    assert!(!result.status.success());
    assert!(String::from_utf8_lossy(&result.stderr).contains("ownership blocked"));
    assert_eq!(json(root, &["review", "pending"]), pending);
    assert_eq!(json(root, &["download", "panel"])["running"], json!([]));
}

// F180:143,185 (551). Explicit review boundary only.
#[test]
fn existing_owner_bindings_are_not_detached_when_the_candidate_is_already_linked() {
    for origin in ["manual", "auto"] {
        let d = seeded(BINDING);
        inject(d.path(), LOCAL);
        inject(d.path(), &format!("INSERT INTO account(artist_id,platform,account_uid,binding_origin)
            VALUES(1,'P','812','{origin}'),(1,'BILIBILI','902','auto')"));
        let error = reject_split(d.path());
        occupied::check(d.path(), 1, origin, &error);
    }
}

mod split_ownership;
use split_ownership::verify_split;

#[test]
fn a_new_person_leaves_the_original_catalog_social_and_pixiv_accounts_in_place() {
    for site in ["Y", "D", "P"] {
        let d = seeded(BINDING);
        let root = d.path();
        inject(root, LOCAL);
        inject(root, &format!("UPDATE binding_candidate SET platform='{site}';
            INSERT INTO account(artist_id,platform,account_uid,binding_origin)
            VALUES(1,'P','710','manual'),(1,'BILIBILI','902','auto'),(1,'D','710','manual')"));
        run(root, &["storage", "export", "before.db"]);
        verify_split(root, site, "Orchid");
        let delta = diff(root);
        assert_eq!(delta["account"], json!({"added":1,"removed":0,"changed":0}));
        assert_eq!(delta["artist"]["added"], 1);
        assert_eq!(delta["artist_folder"], json!({"added":1,"removed":0,"changed":0}));
        assert!(delta["local_file"].is_null());
        for query in ["Y/home", "P/710", "D/710", "BILIBILI/902"] {
            frame(root, &["artists", "label=画师名 / 别名 / UID", &format!("paste={query}"),
                "visible=已选总数 1 · 当前筛选内已选 1"], &["artist=Studio 01 "]);
        }
    }
}

#[test]
fn unresolved_personal_name_blocks_separation_without_consuming_the_candidate() {
    let d = seeded(BINDING);
    inject(d.path(), LOCAL);
    inject(d.path(), "UPDATE binding_candidate SET display_name='   '");
    reject_split(d.path());
    inject(d.path(), "UPDATE binding_candidate SET display_name='Recovered'");
    verify_split(d.path(), "P", "Recovered");
}

// F179:34,41. A second, unrelated candidate must not be consumed by the split.
#[test]
fn a_fileless_catalog_split_initializes_the_name_and_leaves_the_next_candidate_pending() {
    let d = seeded("INSERT INTO binding_candidate(id,artist_id,platform,account_uid,display_name,evidence)
        VALUES(17,1,'Y','41950','sarena','[]'),(18,1,'Y','42000','unrelated','[]')");
    let root = d.path();
    let decision = json(root, &["review","binding","17","split"]);
    let owner = decision["artistId"].as_i64().unwrap();
    assert_ne!(owner, 1);
    frame(root, &["artists","label=画师名 / 别名 / UID","paste=Y/41950",
        "visible=sarena","absent=unrelated"], &["panel=Some(Artists)"]);
    run(root, &["storage","backup","observed.db"]);
    let db = Connection::open(root.join("observed.db")).unwrap();
    let count = |query| db.query_row(query, [owner], |r| r.get::<_,i64>(0)).unwrap();
    assert_eq!(count("SELECT count(*) FROM artist_name WHERE artist_id=? AND kind='current'
        AND name='sarena'"), 1);
    assert_eq!(count("SELECT count(*) FROM account WHERE artist_id=? AND platform='Y'
        AND account_uid='41950' AND display_name='sarena'"), 1);
    assert_eq!(count("SELECT count(*) FROM artist_folder WHERE artist_id=? AND rel_path='sarena'"), 1);
    assert_eq!(json(root, &["review","binding","18","reject"])["status"], "denied");
}

// 551: no profile discovery is assumed. Exercise independent review decisions.
#[test]
fn two_same_name_credits_keep_distinct_owners_and_the_manual_catalog_account() {
    for (first, second) in [("17","18"),("18","17")] {
        let d = seeded(LOCAL);
        let root = d.path();
        inject(root, "INSERT INTO binding_candidate(id,artist_id,platform,account_uid,display_name,evidence)
            VALUES(17,1,'Y','417','Orchid','[]'),(18,1,'Y','418','Orchid','[]');
            INSERT INTO account(artist_id,platform,account_uid,binding_origin)
            VALUES(1,'P','710','manual'),(1,'BILIBILI','902','auto')");
        let split = |id: &str| json(root, &["review","binding",id,"split"])["artistId"].as_i64().unwrap();
        let a = split(first);
        occupied::roster(root, 2);
        assert!(!command(root, &["review","binding",first,"split"]).status.success());
        occupied::roster(root, 2);
        let b = split(second);
        occupied::roster(root, 3);
        assert_ne!(a,b);
        assert!(a != 1 && b != 1);
        run(root, &["storage","backup","observed.db"]);
        let db = Connection::open(root.join("observed.db")).unwrap();
        for (uid, owner) in [("home".to_string(),1),(format!("4{first}"),a),(format!("4{second}"),b)] {
            let found: i64 = db.query_row("SELECT artist_id FROM account WHERE platform='Y'
                AND account_uid=?", [uid], |r| r.get(0)).unwrap();
            assert_eq!(found,owner);
        }
        let count = |sql| db.query_row(sql, [], |r| r.get::<_,i64>(0)).unwrap();
        assert_eq!(count("SELECT count(*) FROM account WHERE artist_id=1 AND
            ((platform='P' AND account_uid='710' AND binding_origin='manual') OR
             (platform='BILIBILI' AND account_uid='902' AND binding_origin='auto'))"),2);
        assert_eq!(count("SELECT count(*) FROM artist_folder WHERE artist_id<>1"),1);
        assert_eq!(count("SELECT artist_id FROM artist_folder WHERE rel_path='Orchid'"),a);
        assert_eq!(count("SELECT count(*) FROM artist_selection WHERE artist_id=1"),1);
    }
}

// 549: start after discovery and supply the candidate set as input.
#[test]
fn reviewing_a_new_persons_pixiv_candidates_never_confirms_a_competing_uid() {
    for competing in [false,true] {
        let d = seeded("INSERT INTO binding_candidate(id,artist_id,platform,account_uid,display_name,evidence)
            VALUES(17,1,'Y','41950','sarena','[]')");
        let root = d.path();
        let owner = json(root, &["review","binding","17","split"])["artistId"].as_i64().unwrap();
        let candidate = |id, uid| inject(root, &format!("INSERT INTO binding_candidate
            (id,artist_id,platform,account_uid,display_name,evidence)
            VALUES({id},{owner},'P','{uid}','sarena','[]')"));
        candidate(18,9368614);
        if competing {
            candidate(19,75736365);
            let feed = json(root, &["review","feed"]);
            let items = feed["cards"][0]["items"].as_array().unwrap();
            assert_eq!(items.len(),2);
            for uid in ["9368614","75736365"] {
                assert!(items.iter().any(|item| item["artistId"] == owner && item["uid"] == uid));
            }
        } else {
            assert_eq!(json(root, &["review","binding","18","confirm"])["status"],"confirmed");
        }
        run(root, &["storage","backup","observed.db"]);
        let db = Connection::open(root.join("observed.db")).unwrap();
        let count = |sql| db.query_row(sql, [owner], |r| r.get::<_,i64>(0)).unwrap();
        assert_eq!(count("SELECT count(*) FROM account WHERE artist_id=? AND platform='Y'
            AND account_uid='41950'"),1);
        assert_eq!(count("SELECT count(*) FROM account WHERE artist_id=? AND platform='P'"),
            i64::from(!competing));
        split_ownership::verify_pixiv(&db, owner, competing);
        assert_eq!(count("SELECT count(*) FROM binding_candidate WHERE artist_id=?
            AND platform='P' AND status='pending'"), if competing {2} else {0});
    }
}

// B41-04 / 549,551. An existing P owner wins even after the Y split.
#[test]
fn a_new_catalog_artist_cannot_take_over_a_shared_pixiv_uid() {
    for origin in ["auto", "manual"] {
        let d = seeded(LOCAL);
        let root = d.path();
        inject(root, &format!("INSERT INTO account(artist_id,platform,account_uid,binding_origin)
            VALUES(1,'P','812','{origin}');
            INSERT INTO binding_candidate(id,artist_id,platform,account_uid,display_name,evidence)
            VALUES(18,1,'Y','41950','sarena','[]')"));
        let owner = json(root, &["review","binding","18","split"])["artistId"].as_i64().unwrap();
        assert_ne!(owner, 1);
        inject(root, &format!("INSERT INTO binding_candidate
            (id,artist_id,platform,account_uid,display_name,evidence)
            VALUES(17,{owner},'P','812','sarena','[]')"));
        run(root, &["storage","export","before.db"]);
        let rejected = command(root, &["review","binding","17","confirm"]);
        assert!(!rejected.status.success());
        occupied::check(root, owner, origin, &rejected.stderr);
        assert_eq!(diff(root), json!({}));
        let feed = json(root, &["review","feed"]);
        let item = &feed["cards"][0]["items"][0];
        assert_eq!(item["artistId"], owner);
        assert_eq!(item["uid"], "812");
    }
}
