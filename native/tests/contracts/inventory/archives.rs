use super::super::backup::daily;
use super::*;
use std::fs;

#[test]
fn snapshot_restores_links_tags_and_cluster_without_the_donor() {
    let out = tempfile::tempdir().unwrap();
    let root = out.path();
    let package = root.join("portable.db");
    {
        let d = seeded(r#"
            UPDATE crawl_work SET settlement='settled' WHERE work_id IN (1,2);
            INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at)
                VALUES(1,'["archived_rain"]','Y',1);
            INSERT INTO account(artist_id,platform,account_uid) VALUES(1,'P','91737');
            UPDATE work_source SET source_pid='4127' WHERE work_id=1;"#);
        run(d.path(), &["storage","export",package.to_str().unwrap()]);
    }
    let bytes = fs::read(&package).unwrap();
    run(root, &["storage","restore","portable.db","sample.db"]);
    let last = gui(root, &["artists", "label=画师名 / 别名 / UID","paste=P/91737",
        "visible=Studio 01","back","open","visible=archived_rain","absent=导出标签"]);
    assert!(last.contains("page=1/1 count=2 first=1 "), "EA-6-05 {last}");
    assert!(last.contains("detail=1 "), "EA-6-05 {last}");
    let linked = gui(root, &["open","label=Y 4127","url=https://yande.re/post/show/4127"]);
    assert!(linked.contains("detail=1 "), "EA-5-04 {linked}");
    let cluster = gui(root, &["open","visible=archived_rain","label=相似 #2","visible=Y 2"]);
    assert!(cluster.contains("detail=2 "), "EA-779 {cluster}");
    assert_eq!(fs::read(package).unwrap(), bytes, "EA-5-04");
}

#[test]
fn comparison_leaves_no_extra_export() {
    let dir = sample();
    let root = dir.path();
    run(root, &["storage","export","one.db"]);
    inject(root, "UPDATE artist_name SET name='Revised' WHERE id=1;");
    run(root, &["storage","export","two.db"]);
    let files = || ["one.db","two.db"].map(|name| fs::read(root.join(name)).unwrap());
    let before = files();
    let last = gui(root, &["viewport=1200x2200","settings","label=源路径","paste=one.db",
        "label=只读检查与比较","label=第二份备份文件","paste=two.db","label=比较两份",
        "visible=artist_name   新增 0   删除 0   变更 1","absent=导出差异","absent=保存比较结果"]);
    assert!(last.contains("artist=Revised "), "EA-68 {last}");
    assert_eq!(files(), before, "EA-68");
    for entry in fs::read_dir(root).unwrap() {
        let path = entry.unwrap().path();
        assert!(!matches!(path.extension().and_then(|e| e.to_str()),
            Some("json" | "csv" | "txt" | "html")), "EA-68 {path:?}");
    }
}

#[test]
fn extra_library_files_do_not_enter_management_snapshots() {
    let dir = sample();
    let root = dir.path();
    run(root, &["storage","export","initial.db"]);
    let folder = root.join("originals/Studio 01");
    fs::create_dir_all(&folder).unwrap();
    let raw = fs::read(root.join("covers/8.webp")).unwrap();
    fs::write(folder.join("loose.webp"), &raw).unwrap();
    let backup = daily(root);
    let contents = fs::read(&backup).unwrap();
    assert!(!contents.windows(raw.len()).any(|w| w == raw), "EA-35");
    assert_eq!(fs::read_dir(root.join("backups")).unwrap().count(), 1, "EA-35");
    let comparison = json(root, &["storage","inspect","initial.db",backup.to_str().unwrap()]);
    assert_eq!(comparison["differences"], json!({}), "EA-35");
    inject(root, "UPDATE artist_name SET name='Tomorrow';");
    assert_eq!(run(root, &["storage","daily"]).trim(), "already_saved", "EA-929");
    assert_eq!(fs::read(&backup).unwrap(), contents, "EA-929");
    assert_eq!(fs::read(folder.join("loose.webp")).unwrap(), raw, "EA-35");
}

#[test]
fn diagnostics_survive_drawer_dismissal_without_credentials() {
    let d = seeded(super::operations::TASK);
    let root = d.path();
    inject(root, r#"INSERT INTO log_entry(ts,category,level,message,detail_json)
        VALUES(17,'ui','ERROR','fake-password','{"cookie":"fake-cookie"}');
        INSERT INTO crawl_task_event(task_id,ts,kind,detail_json)
        VALUES(73,19,'native_http','{"result":"http_429","url":"fake-token"}');"#);
    let before = json(root, &["review","diagnostics"]);
    assert_eq!(before["errors"], json!([{"ts":17,"category":"ui","level":"error"}]), "EA-826");
    assert_eq!(before["requests"], json!([{"ts":19,"kind":"native_http","taskId":73,"http":429}]), "EA-826");
    for marker in ["fake-password","fake-cookie","fake-token"] {
        assert!(!before.to_string().contains(marker), "EA-826 {marker}");
    }
    let last = gui(root, &["crawl","label=抓取任务", "visible=完整重扫","absent=独立日志页面","absent=技术诊断","back"]);
    assert!(last.contains("panel=None"), "EA-1104 {last}");
    assert_eq!(json(root, &["review","diagnostics"]), before, "EA-1104");
}
