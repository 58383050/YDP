use super::super::{albums::album, transport};
use super::*;
use std::fs;

// A real local file with a matching ownership record. Verify the bytes and
// directory after the reader closes, including actions that change the view.
macro_rules! owned {
    ($($name:ident, $ea:literal, [$($action:literal),+];)+) => {$(
        #[test]
        fn $name() {
            let d = super::super::local_image::originals();
            let root = d.path();
            let folder = root.join("originals/studio");
            let file = folder.join("saved.png");
            image::RgbImage::from_fn(37, 29, |x, y| image::Rgb([x as u8, y as u8, 219]))
                .save(&file).unwrap();
            let bytes = fs::read(&file).unwrap();
            eprintln!("{}", $ea);
            let last = gui(root, &["next", "label=只看新站", "open", "visible=Y 1", $($action),+]);
            assert!(last.contains("original=true"), "{} {last}", $ea);
            assert_eq!(fs::read(&file).unwrap(), bytes, "{}", $ea);
            assert_eq!(fs::read_dir(folder).unwrap().count(), 1, "{}", $ea);
            assert_eq!(json(root, &["download","history"])["history"], json!([]), "{}", $ea);
        }
    )+};
}

owned! {
    no_external_viewer, "EA-36", ["absent=打开方式","absent=使用默认程序打开","label=查看大图","visible=缩小"];
    no_copy_path, "EA-38", ["absent=复制文件路径","absent=复制原图路径","absent=复制完整路径"];
    no_manual_integrity, "EA-55", ["absent=检查完整性","absent=校验原图","absent=验证可读性"];
    no_wallpaper_copy, "EA-87", ["absent=加入壁纸","absent=复制到壁纸目录","absent=设为壁纸"];
    no_delete, "EA-587", ["absent=删除原图","absent=删除本地文件","absent=移至回收站"];
    in_place_read, "EA-902", ["label=适应高度","absent=导入旧数据库"];
    rotation_preserves_bytes, "EA-903", ["label=旋转","label=旋转","label=旋转","label=旋转","visible=Y 1"];
    no_destructive_classification, "EA-1074", ["absent=删除原图","absent=AI 分类","absent=跨画师共享","label=旋转"];
}

#[test]
fn moved_file_is_not_adopted_by_name() {
    let d = super::super::local_image::originals();
    let root = d.path();
    let moved = root.join("originals/elsewhere/saved.png");
    fs::create_dir_all(moved.parent().unwrap()).unwrap();
    image::RgbImage::new(37,29).save(&moved).unwrap();
    let before = fs::read(&moved).unwrap();
    let last = gui(root, &["next","label=只看新站","open","visible=Y 1",
        "absent=重新定位原图","absent=修复路径","absent=指定新路径"]);
    assert!(last.contains("original=false"), "EA-59 {last}");
    assert_eq!(fs::read(moved).unwrap(), before, "EA-59");
    assert!(!root.join("originals/studio/saved.png").exists(), "EA-59");
    assert_eq!(json(root, &["download","panel"])["running"], json!([]), "EA-587");
}

#[test]
fn independent_album_download() {
    let d = album();
    let root = d.path();
    let original = fs::read(root.join("covers/8.webp")).unwrap();
    let reply = original.clone();
    let paths = transport::observe(
        move |_, _| (200, reply.clone()),
        |port| {
            inject(root, &format!(
                "UPDATE work_source SET origin_url='http://127.0.0.1:{port}/3_p0.webp' WHERE work_id=3;"
            ));
            let task = json(root, &["download","add","3","page=1"]);
            assert_eq!(task["pageIndex"], 1, "EA-673");
            assert_eq!(task["status"], "completed", "EA-901");
        },
    );
    assert_eq!(paths, ["/3_p1.webp"], "EA-673");
    let folder = root.join("originals/Studio 01");
    let file = folder.join("3 p1 Studio 01.webp");
    assert!(file.is_file(), "EA-901");
    assert_eq!(fs::read(file).unwrap(), original, "EA-80");
    let names: Vec<_> = fs::read_dir(folder).unwrap()
        .map(|f| f.unwrap().file_name().into_string().unwrap()).collect();
    assert_eq!(names, ["3 p1 Studio 01.webp"], "EA-54");
    inject(root, "UPDATE work_source SET origin_url=NULL WHERE work_id=3;");
    let rest = gui(root, &["open","visible=第 1 / 12 张","label=›","visible=第 11 / 12 张"]);
    assert!(rest.contains("count=2 ") && rest.contains("detail=3:p10 "), "EA-1034 {rest}");
    assert_eq!(json(root, &["download","history"])["history"].as_array().unwrap().len(), 1, "EA-1034");
}

#[test]
fn viewing_does_not_write_to_the_provider() {
    let d = seeded("UPDATE crawl_work SET release_state='candidate' WHERE work_id<>3;");
    let root = d.path();
    let reply = fs::read(root.join("covers/9.webp")).unwrap();
    // The observer rejects any non-GET method as well as authentication headers.
    let paths = transport::observe(
        move |_, _| (200, reply.clone()),
        |port| {
            inject(root, &format!("UPDATE work_source SET origin_url='http://127.0.0.1:{port}/3.webp'
                WHERE work_id=3;"));
            let last = gui(root, &["open","visible=Y 3","absent=点赞","absent=收藏到原站",
                "label=查看大图","visible=缩小"]);
            assert!(last.contains("original=true"), "EA-7-01 {last}");
        },
    );
    assert_eq!(paths, ["/3.webp"], "EA-7-01");
    assert_eq!(json(root, &["download","history"])["history"], json!([]), "EA-7-02");
}

#[test]
fn unresolved_page_remains_reviewable() {
    let d = album();
    let root = d.path();
    inject(root, "INSERT INTO restore_pending(artist_id,work_id,page_key,target_rel_path,temp_path,reason)
        VALUES(1,3,'p10','album/item.jpg','temp-item','unreadable');");
    for _ in 0..2 {
        let last = gui(root, &[BELL,"label=查看作品 #3","visible=第 11 / 12 张","visible=1600x900"]);
        assert!(last.contains("detail=3:p10 "), "EA-975 {last}");
        assert_eq!(json(root, &["download","history"])["history"], json!([]), "EA-897");
        assert!(!root.join("originals/album/item.jpg").exists(), "EA-897");
    }
}

#[test]
fn missing_page_never_opens_another_original() {
    let d = album();
    let temp = d.path().join("temp-item");
    fs::write(&temp, b"suspect payload").unwrap();
    inject(d.path(), "INSERT INTO restore_pending(artist_id,work_id,page_key,target_rel_path,temp_path,reason)
        VALUES(1,3,'p2','album/item.jpg','temp-item','unreadable');");
    for _ in 0..2 {
        let last = gui(d.path(), &[BELL,"label=查看作品 #3",
            "visible=该作品不在当前筛选结果中","absent=下载原图"]);
        assert!(last.contains("panel=Some(Notices)") && last.contains("visited=0 "), "EA-800 {last}");
        assert_eq!(fs::read(&temp).unwrap(), b"suspect payload", "EA-800");
        assert_eq!(json(d.path(), &["download","panel"])["running"], json!([]), "EA-796");
    }
}

#[test]
fn local_original_rotates_clockwise_and_returns_to_its_initial_orientation() {
    let d = super::super::local_image::originals();
    let root = d.path();
    let file = root.join("originals/studio/saved.png");
    eprintln!("EA-903");
    super::super::viewer::check_turns(root, &file, (37, 29),
        &["next", "label=只看新站", "open", "visible=Y 1"]);
    assert_eq!(fs::read_dir(file.parent().unwrap()).unwrap().count(), 1);
    assert_eq!(json(root, &["download","history"])["history"], json!([]));
}
