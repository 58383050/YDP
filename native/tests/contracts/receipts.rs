use super::*;

const START: &str = "INSERT INTO account(artist_id,platform,account_uid) VALUES(1,'Y','501');
    UPDATE crawl_work SET initial_site=1,released_at=100 WHERE work_id=45;";
const SECOND: &str = "UPDATE crawl_work SET initial_site=1,released_at=200 WHERE work_id=46;";

fn dismiss(root: &Path) {
    frame(
        root,
        &["next", "label=显示全部", "absent=只看新站"],
        &["page=2/4 "],
    );
}

fn quiet(root: &Path) {
    frame(
        root,
        &["next", "absent=只看新站", "absent=显示全部"],
        &["page=2/4 "],
    );
}

fn unread(root: &Path, first: u32) {
    frame(
        root,
        &["next", "visible=新站（Y）刚入流 1 张作品", "label=只看新站"],
        &[&format!("count=1 first={first} ")],
    );
}

#[test]
fn acknowledging_one_artist_never_hides_another_at_the_same_timestamp() {
    let d = seeded(START);
    inject(
        d.path(),
        "INSERT INTO artist(id,status) VALUES(2,'confirmed');
        INSERT INTO artist_name(artist_id,name,kind) VALUES(2,'Second','current');
        UPDATE crawl_work SET initial_site=1,released_at=100,artist_id=2 WHERE work_id=46;",
    );
    dismiss(d.path());
    frame(
        d.path(),
        &["artists", "label=Y +1"],
        &["artist=Second ", "count=1 first=46 "],
    );
}

#[test]
fn a_pending_release_cannot_raise_the_acknowledged_time() {
    let d = seeded(START);
    inject(
        d.path(),
        "UPDATE crawl_work SET initial_site=1,released_at=300,release_state='gate_pending' WHERE work_id=47;",
    );
    dismiss(d.path());
    inject(d.path(), SECOND);
    unread(d.path(), 46);
}

#[test]
fn a_delayed_gate_becomes_unread_only_on_release() {
    let d = seeded(START);
    inject(
        d.path(),
        "UPDATE crawl_work SET initial_site=1,release_state='gate_pending' WHERE work_id=46;",
    );
    dismiss(d.path());
    quiet(d.path());
    inject(
        d.path(),
        "UPDATE crawl_work SET release_state='released',released_at=101 WHERE work_id=46;",
    );
    unread(d.path(), 46);
}

#[test]
fn rediscovery_at_a_later_time_cannot_advance_the_watermark() {
    let d = seeded(START);
    inject(
        d.path(),
        "INSERT INTO crawl_work(round_id,source,work_id,artist_id,created_at,
        release_state,initial_site,released_at) VALUES(1,'D',47,1,1,'released',1,300);",
    );
    dismiss(d.path());
    inject(d.path(), SECOND);
    unread(d.path(), 46);
}

#[test]
fn latest_release_time_wins_over_reverse_posting_order() {
    let d = seeded(START);
    inject(d.path(), SECOND);
    inject(
        d.path(),
        "UPDATE work_source SET posted_at=1 WHERE work_id=46;",
    );
    frame(
        d.path(),
        &[
            "next",
            "label=只看新站",
            "click=120,160",
            "visible=Y 46",
            "back",
            "label=返回全部",
        ],
        &["page=2/4 "],
    );
    inject(
        d.path(),
        "UPDATE crawl_work SET initial_site=1,released_at=150 WHERE work_id=47;",
    );
    quiet(d.path());
}

#[test]
fn a_partial_release_confirmed_before_completion_is_not_announced_twice() {
    let d = seeded(START);
    inject(
        d.path(),
        "UPDATE crawl_work SET release_state='partial_released' WHERE work_id=45;",
    );
    dismiss(d.path());
    inject(
        d.path(),
        "UPDATE crawl_work SET release_state='released' WHERE work_id=45;",
    );
    quiet(d.path());
}

#[test]
fn opening_detail_and_leaving_the_subset_by_exit_does_not_confirm_it() {
    let d = seeded(START);
    frame(
        d.path(),
        &[
            "next",
            "label=只看新站",
            "click=120,160",
            "visible=Y 45",
            "absent=返回全部",
        ],
        &["detail=45 "],
    );
    unread(d.path(), 45);
}

#[test]
fn receipt_is_in_the_backup_and_later_arrivals_are_not_consumed_on_restore() {
    let d = seeded(START);
    dismiss(d.path());
    run(d.path(), &["storage", "backup", "saved.db"]);
    let restored = tempfile::tempdir().unwrap();
    run(
        restored.path(),
        &[
            "storage",
            "restore",
            d.path().join("saved.db").to_str().unwrap(),
            "sample.db",
        ],
    );
    quiet(restored.path());
    inject(restored.path(), SECOND);
    unread(restored.path(), 46);
}

fn merge(root: &Path, donor: &Path, added: u32) {
    run(
        donor,
        &[
            "storage",
            "export",
            root.join("incoming.db").to_str().unwrap(),
        ],
    );
    let plan = json(root, &["storage", "preview", "incoming.db"]);
    assert_eq!(
        plan["counts"]["artist_new_site_ack"],
        serde_json::json!({"added": added, "merged": 1 - added})
    );
    let applied = json(
        root,
        &[
            "storage",
            "import",
            "incoming.db",
            plan["token"].as_str().unwrap(),
            "safety.db",
        ],
    );
    assert_eq!(applied["counts"], plan["counts"]);
}

#[test]
fn importing_a_receipt_for_the_same_identity_leaves_later_local_work_unread() {
    let donor = seeded(START);
    dismiss(donor.path());
    let d = seeded(START);
    inject(d.path(), SECOND);
    merge(d.path(), donor.path(), 1);
    unread(d.path(), 46);
}

#[test]
fn importing_an_older_receipt_cannot_resurrect_confirmed_work() {
    let donor = seeded(START);
    dismiss(donor.path());
    let d = seeded(START);
    inject(d.path(), SECOND);
    dismiss(d.path());
    merge(d.path(), donor.path(), 0);
    quiet(d.path());
}

#[test]
fn newer_imported_receipt_advances_existing_local_watermark() {
    let donor = seeded(START);
    inject(donor.path(), SECOND);
    dismiss(donor.path());
    let d = seeded(START);
    dismiss(d.path());
    inject(d.path(), SECOND);
    merge(d.path(), donor.path(), 0);
    quiet(d.path());
}
