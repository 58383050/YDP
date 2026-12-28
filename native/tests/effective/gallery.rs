clauses! { "B02";
    supported_accounts, "EA-88", "G-CAND-94";
    foreground_transfer, "EA-94", "G-CAND-100";
    dedicated_details, "EA-95", "G-CAND-101";
    isolated_details, "EA-96", "G-CAND-102";
    lifo_budget, "EA-97", "G-CAND-103";
    background_limits, "EA-98", "G-CAND-104";
    resume_login, "EA-813", "GM-135";
    multi_client, "EA-814", "GM-174";
    disconnected_view, "EA-815", "GM-178";
    failed_actions, "EA-816", "GM-179";
    foreground_priority, "EA-818", "GM-188";
    loopback, "EA-822", "GM-212";
    manual_launch, "EA-823", "GM-214";
    browser_start, "EA-824", "GM-215";
    shared_pool, "EA-1084", "R09-IMAGE-SHARED-03";
    split_login, "EA-1095", "S08";
}

clauses! { "B05";
    translation, "EA-41", "G-CAND-46";
    overflow_hint, "EA-459-01", "G-CAND-480";
    snap, "EA-460-01", "G-CAND-481";
    snap_motion, "EA-460-03", "G-CAND-481";
    hover, "EA-461-01", "G-CAND-482";
    affordance, "EA-461-03", "G-CAND-482";
    pressed, "EA-463-01", "G-CAND-484";
    stable_bounds, "EA-463-02", "G-CAND-484";
    cancel_press, "EA-463-03", "G-CAND-484";
    no_latch, "EA-464-01", "G-CAND-485";
    visual_scope, "EA-464-03", "G-CAND-485";
    resume_nearby, "EA-651", "GM-052";
    clear_cover, "EA-655", "GM-083";
    reveal_local, "EA-696", "GM-114";
    reuse_complete, "EA-704", "GM-203";
    reuse_inflight, "EA-705", "GM-204";
    close_preview, "EA-706", "GM-205";
    resume_dpy, "EA-758", "GM-122";
    keep_features, "EA-124-02", "G-CAND-131";
    exclude_shell, "EA-125-01", "G-CAND-132";
}

clauses! { "B06";
    retry_cover, "EA-747", "GM-305";
    stop_removed, "EA-719", "GM-088";
    regenerate_local, "EA-742", "GM-147";
    targeted_clear, "EA-743", "GM-149";
    lazy_rebuild, "EA-745", "GM-229";
    visible_first, "EA-746", "GM-230";
    no_eager_fill, "EA-750", "GM-313";
    suspicious, "EA-798", "GM-266";
    postpone_review, "EA-799", "GM-267";
    skip_pending, "EA-801", "GM-269";
    single_retry, "EA-803", "GM-271";
    none_selected, "EA-805", "GM-274";
    select_visible, "EA-806", "GM-275";
    cumulative, "EA-807", "GM-276";
    clear_visible, "EA-808", "GM-277";
    no_reconfirm, "EA-809", "GM-278";
}

use super::fixtures::*;
use std::fs;

use crate::transport;

#[test]
fn prefill() {
    super::original("EA-661","B05","GM-148");
    super::original("EA-747","B06","GM-305");
    let d = sample();
    let root = d.path();
    for n in [1,41] {
        fs::remove_file(root.join(format!("covers/{n}.webp"))).unwrap();
    }
    frame(root, &["visible=暂无封面","open","visible=Y 1","label=›","visible=Y 2",
        "back","next","visible=暂无封面","open","visible=Y 41","label=›","visible=Y 42"],
        &["page=2/4 count=40 first=41 ","painted=true","detail=42 "]);
    no_download(root);
}

#[test]
fn temporary_failure() {
    super::original("EA-598", "B02", "GM-076");
    let d = seed("UPDATE crawl_work SET release_state='candidate' WHERE work_id<>3;
        INSERT INTO work_source(work_id,source,source_pid,posted_at) VALUES(3,'P','703',2);
        UPDATE work_source SET source='D' WHERE work_id=3 AND source='Y';");
    let root = d.path();
    let cover = fs::read(root.join("covers/3.webp")).unwrap();
    let bytes = fs::read(root.join("covers/7.webp")).unwrap();
    let calls = transport::observe(move |i,_| (if i == 0 {503} else {200}, bytes.clone()), |port| {
        db(root).execute("UPDATE work_source SET origin_url=?||source||'.webp' WHERE work_id=3",
            [format!("http://127.0.0.1:{port}/")]).unwrap();
        frame(root, &["open","visible=P 703","visible=高清原图获取失败，已保留占位"],
            &["detail=3 ", "image=P ", "original=false"]);
        no_download(root);
        frame(root, &["open","visible=P 703","absent=高清原图获取失败，已保留占位"],
            &["detail=3 ", "image=P ", "original=true"]);
    });
    assert_eq!(calls, ["/P.webp","/P.webp"]);
    assert_eq!(fs::read(root.join("covers/3.webp")).unwrap(),cover);
    no_download(root);
}

#[test]
fn upload_time() {
    super::original("EA-644", "B05", "GM-020");
    let d = seed("UPDATE crawl_work SET release_state='candidate' WHERE work_id NOT BETWEEN 3 AND 5;
        UPDATE work_source SET posted_at=CASE work_id WHEN 4 THEN 9 WHEN 5 THEN 8 END
            WHERE work_id BETWEEN 3 AND 5;");
    frame(d.path(), &["open","visible=Y 5","label=›","visible=Y 4","label=›","visible=Y 3"],
        &["count=3 first=5 ", "detail=3 "]);
    db(d.path()).execute("UPDATE work_source SET posted_at=7 WHERE work_id=3",[]).unwrap();
    frame(d.path(), &["open","visible=Y 3","label=›","visible=Y 5","label=›","visible=Y 4"],
        &["count=3 first=3 ", "detail=4 "]);
}

#[test]
fn restart_filters() {
    super::original("EA-1073", "B05", "RUN-07");
    let d = seed("UPDATE crawl_work SET release_state='candidate' WHERE work_id NOT BETWEEN 3 AND 5;
        INSERT INTO work_version(id,work_id,source,source_pid,created_at)
        VALUES(3,3,'Y','3',1),(4,4,'Y','4',1);
        INSERT INTO local_file(artist_id,rel_path,present,owned,version_id)
        VALUES(1,'old/3.jpg',0,1,3),(1,'old/4.jpg',1,1,4);");
    let root = d.path();
    frame(root, &["open","visible=Y 5"], &["count=1 first=5 "]);
    frame(root, &["label=仅排除已下载"], &["count=2 first=3 "]);
    frame(root, &["visible=仅看未下载","open","visible=Y 3","label=›","visible=Y 5"],
        &["count=2 first=3 ", "detail=5 "]);
    frame(root, &["label=仅看未下载"], &["count=1 first=5 "]);
    frame(root, &["visible=仅排除已下载","open","absent=Y 3"], &["detail=5 "]);
    no_download(root);
}

#[test]
fn ea_742_883_missing_cover_local_original_and_network_control() {
    // Checks the reader's fallback, not production of a new thumbnail.
    let d = seed("UPDATE crawl_work SET initial_site=1,released_at=100 WHERE work_id=2;
        INSERT INTO work_version(id,work_id,source,source_pid,created_at) VALUES(1,1,'Y','1',1);
        INSERT INTO local_file(artist_id,rel_path,present,owned,version_id)
        VALUES(1,'studio/local.png',1,1,1);");
    let root = d.path();
    fs::remove_file(root.join("covers/1.webp")).unwrap();
    fs::create_dir_all(root.join("originals/studio")).unwrap();
    let path = root.join("originals/studio/local.png");
    image::RgbImage::new(53,31).save(&path).unwrap();
    let saved = fs::read(&path).unwrap();
    let bytes = fs::read(root.join("covers/8.webp")).unwrap();
    for present in [1,0] {
        let calls = transport::observe({
            let reply = bytes.clone();
            move |_,_| (200,reply.clone())
        }, |port| {
            db(root).execute("UPDATE local_file SET present=? WHERE version_id=1",[present]).unwrap();
            db(root).execute("UPDATE work_source SET origin_url=? WHERE work_id=1",
                [format!("http://127.0.0.1:{port}/1.webp")]).unwrap();
            let expected = if present == 1 {"pixels=53x31"} else {"original=true"};
            frame(root, &["next","label=只看新站","open","visible=Y 1"],
                &["detail=1 ","count=2 first=1 ",expected]);
        });
        if present == 1 {
            assert!(calls.is_empty(), "{calls:?}");
        } else {
            assert_eq!(calls, ["/1.webp"]);
        }
        assert_eq!(fs::read(&path).unwrap(),saved);
        no_download(root);
    }
}


#[test]
fn completed_preview_and_formal_save_share_bytes_without_a_second_request() {
    let d = seed("UPDATE crawl_work SET release_state='candidate' WHERE work_id<>3;");
    let root = d.path();
    let image = fs::read(root.join("covers/8.webp")).unwrap();
    let cover = fs::read(root.join("covers/3.webp")).unwrap();
    let reply = image.clone();
    let calls = transport::observe(move |_,_| (200,reply.clone()), |port| {
        db(root).execute("UPDATE work_source SET origin_url=? WHERE work_id=3",
            [format!("http://127.0.0.1:{port}/original.webp")]).unwrap();
        no_download(root);
        let log = run(root,&["headless","open","visible=Y 3","visible=下载原图",
            "label=下载原图","wait-visible=本次下载已完成","back"]);
        assert!(log.lines().any(|line| line.starts_with("peak=") && line.contains("detail=3 ")
            && line.contains("original=true") && line.contains("panel=None")), "{log}");
        let history = cli(root,&["download","history"]);
        let saved = history["history"].as_array().unwrap();
        assert_eq!(saved.len(),1);
        assert_eq!(saved[0]["workId"],3);
        assert_eq!(saved[0]["present"],true);
        let path = saved[0]["fileRelPath"].as_str().unwrap();
        assert_eq!(fs::read(root.join("originals").join(path)).unwrap(),image);
        assert_eq!(fs::read(root.join("covers/3.webp")).unwrap(),cover);
    });
    assert_eq!(calls,["/original.webp"]);
}

#[test]
fn reader_reopens_near_last_work_without_reselecting_an_artist() {
    let d = sample();
    let root = d.path();
    frame(root,&["next","idle","next","open","visible=Y 81","label=›","visible=Y 82","back"],
        &["page=3/4 count=40 first=81 ","artist=Studio 01 "]);
    frame(root,&["geometry"], &["page=3/4 count=40 first=81 ","artist=Studio 01 "]);
    no_download(root);
}

#[test]
fn missing_original_list_has_an_empty_selection_and_a_real_placeholder() {
    let d = seed("INSERT INTO work_version(id,work_id,source,source_pid,created_at)
        VALUES(3,3,'Y','3',1),(4,4,'Y','4',1);
        INSERT INTO local_file(artist_id,rel_path,present,owned,version_id)
        VALUES(1,'old/3.png',0,1,3),(1,'old/4.png',1,1,4);");
    let root = d.path();
    fs::remove_file(root.join("covers/3.webp")).unwrap();
    let calls = transport::observe(|_,_| (404,vec![]),|port| {
        db(root).execute("UPDATE work_source SET origin_url=? WHERE work_id=3",
            [format!("http://127.0.0.1:{port}/missing.webp")]).unwrap();
        frame(root,&["viewport=1200x2200","settings","visible=数据管理","label=无本地原图",
            "visible=无可用缩略图","visible=Y 3","absent=Y 4","visible=已选 0",
            "label=全选","visible=已选 1","label=筛选来源或编号","paste=Y 4",
            "absent=Y 3","label=取消当前选择","visible=已选 1",
            "label=清空所有选择","visible=已选 0"],
            &["artist=Studio 01 "]);
        assert_eq!(cli(root,&["download","panel"])["running"],json!([]));
    });
    assert!(calls.is_empty(),"{calls:?}");
}
