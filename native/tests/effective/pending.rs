use super::fixtures::*;
use std::fs;

const PENDING: &str = "INSERT INTO artist_folder(artist_id,rel_path) VALUES(1,'studio');
    INSERT INTO restore_pending(id,artist_id,work_id,target_rel_path,temp_path,reason,angle)
    VALUES(41,1,3,'studio/recovered.webp','candidate.bin','unexpected size',90)";
const BELL: &str = "click=1170,415";

#[test]
fn only_explicit_approval_of_the_seen_image_can_publish_a_pending_download() {
    let d = seed(PENDING);
    let root = d.path();
    let target = root.join("originals/studio/recovered.webp");
    let staged = root.join("restore-pending/candidate.bin");
    fs::create_dir(root.join("restore-pending")).unwrap();
    fs::copy(root.join("covers/3.webp"), &staged).unwrap();
    let status = || {
        db(root)
            .query_row("SELECT status FROM restore_pending WHERE id=41", [], |r| {
                r.get::<_, String>(0)
            })
            .unwrap()
    };
    frame(
        root,
        &[
            BELL,
            "label=审核图片 #41",
            "visible=待确认图片 #41",
            "visible=unexpected size",
            "label=暂不保存",
            "visible=审核图片 #41",
        ],
        &["panel=Some(Notices)"],
    );
    assert_eq!(status(), "pending");
    assert!(!target.exists());
    no_download(root);
    let preview = cli(root, &["review", "candidate", "41"]);
    let token = preview["token"].as_str().unwrap();
    fs::copy(root.join("covers/4.webp"), &staged).unwrap();
    assert!(
        !command(root, &["review", "approve-image", "41", token])
            .status
            .success()
    );
    assert_eq!(status(), "pending");
    assert!(!target.exists());
    let bytes = fs::read(&staged).unwrap();
    frame(
        root,
        &[
            BELL,
            "label=审核图片 #41",
            "visible=待确认图片 #41",
            "label=确认保存该图片",
            "absent=审核图片 #41",
        ],
        &["artist=Studio 01 "],
    );
    assert_eq!(status(), "confirmed");
    assert_eq!(fs::read(&target).unwrap(), bytes);
    assert_eq!(
        fs::read_to_string(target.with_added_extension("rot")).unwrap(),
        "90"
    );
    assert_eq!(
        db(root)
            .query_row(
                "SELECT present AND owned FROM local_file
        WHERE artist_id=1 AND rel_path='studio/recovered.webp'",
                [],
                |r| r.get::<_, bool>(0)
            )
            .unwrap(),
        true
    );
    assert!(
        !command(root, &["review", "candidate", "41"])
            .status
            .success()
    );
    assert_eq!(fs::read(target).unwrap(), bytes);
}

#[test]
fn shared_candidate_waits_for_every_overlapping_batch_but_not_an_unrelated_download() {
    let d = seed(PENDING);
    let root = d.path();
    db(root)
        .execute_batch(
            "INSERT INTO restore_batch_member(batch_id,work_id,task_id)
        VALUES('a',3,NULL),('a',4,4),('b',3,NULL),('b',5,5);
        INSERT INTO download_task(id,artist_id,work_id,page_index,url,ext,target_rel_path,
            status,attempts,run_epoch,created_at,updated_at,source)
        VALUES(4,1,4,0,'','png','studio/4.png','pending',0,1,1,1,'Y'),
              (5,1,5,0,'','png','studio/5.png','running',1,1,1,1,'Y'),
              (6,1,6,0,'','png','studio/6.png','pending',0,1,1,1,'Y')",
        )
        .unwrap();
    let notices = || {
        cli(root, &["review", "feed"])["cards"]
            .as_array()
            .unwrap()
            .iter()
            .filter(|c| c["code"] == "A06")
            .cloned()
            .collect::<Vec<_>>()
    };
    for id in [4, 5] {
        assert!(notices().is_empty());
        db(root)
            .execute(
                "UPDATE download_task SET status='completed' WHERE id=?",
                [id],
            )
            .unwrap();
    }
    let cards = notices();
    assert_eq!(cards.len(), 1);
    assert_eq!(cards[0]["count"], 1);
    assert_eq!(cards[0]["items"][0]["workId"], 3);
    assert_eq!(
        db(root)
            .query_row("SELECT status FROM download_task WHERE id=6", [], |r| {
                r.get::<_, String>(0)
            })
            .unwrap(),
        "pending"
    );
    assert!(!root.join("originals/studio/recovered.webp").exists());
}
