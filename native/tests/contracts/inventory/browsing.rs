use super::*;
use super::super::{albums::album, clipboard};

const TAGS: &str = r#"INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at)
    VALUES(1,'["rain","ai_generated"]','Y',1);"#;
const FILTER: &str = "label=标签与分辨率筛选";
const APPLY: &str = "visible=应用筛选并返回首页";
const POST: &str = "label=Y 1";
const LINK: &str = "url=https://yande.re/post/show/1";
const CARD: &str = "visible=仅排除已下载";

screens! {
    no_positive_tag_query, "EA-4-05", TAGS,
    [TALL,"settings",FILTER,"visible=复制名单","absent=按标签搜索","absent=只看命中标签","back","open","visible=rain"], "detail=1 ";
    multiple_urls, "EA-5-01", "",
    [CARD,"absent=复制全部链接","absent=导出链接清单","next","absent=批量复制 URL","open","label=Y 41","url=https://yande.re/post/show/41"], "detail=41 ";
    no_batch_actions, "EA-5-02", "",
    [CARD,"absent=批量下载","absent=批量导出链接","open","visible=下载原图","absent=下载全部","absent=批量复制链接"], "detail=1 ";
    no_tag_dump, "EA-6-01", TAGS,
    [CARD,"absent=导出标签","open","visible=rain","absent=复制标签","absent=导出标签","absent=复制全部标签"], "detail=1 ";
    links_preserved, "EA-6-06", TAGS,
    ["open","visible=rain","visible=下载原图",POST,LINK,"label=rain","url=https://yande.re/post?tags=rain","visible=1 / 40"], "visited=1 ";
    read_only_post, "EA-7-01", "",
    ["open","visible=Y 1","absent=加入原站收藏","absent=点赞","absent=投票","url=",POST,LINK], "detail=1 ";
    single_download_and_post, "EA-7-02", "",
    ["open","visible=下载原图",POST,LINK,"label=›","label=Y 2","url=https://yande.re/post/show/2","visible=下载原图"], "detail=2 ";
    no_popular_feed, "EA-8-01", "",
    [CARD,"absent=热门作品","absent=每日热门","absent=热门榜","next","open","visible=Y 41"], "detail=41 ";
    no_pool, "EA-8-02", "",
    [CARD,"absent=作品池","absent=Pool","open","visible=Y 1","absent=作品池详情","absent=池内图片"], "detail=1 ";
    retained_reader, "EA-8-03", "",
    ["artists","visible=已选 1","back","open",POST,LINK,"back","next"], "page=2/4 count=40 first=41 ";
    no_private_notes, "EA-11", TAGS,
    ["artists","visible=已选 1","absent=私人备注","back","open","visible=rain","absent=作品备注","absent=私人备注"], "detail=1 ";
    no_stars, "EA-14", "",
    [CARD,"absent=我的收藏","absent=星标作品","open","visible=Y 1","absent=收藏","absent=加星"], "detail=1 ";
    no_shuffle, "EA-15", "",
    [CARD,"absent=随机浏览","open","absent=随机一张","right","visible=Y 2"], "detail=2 ";
    no_aspect_selector, "EA-17", "",
    [TALL,"settings",FILTER,APPLY,"absent=横图","absent=竖图","absent=宽高比","back","next"], "page=2/4 count=40 first=41 ";
    no_calendar_filter, "EA-18", "",
    [TALL,"settings",FILTER,APPLY,"absent=开始日期","absent=结束日期","absent=发布时间范围","back","open","right","visible=Y 2"], "detail=2 ";
    no_extension_filter, "EA-19", "",
    [TALL,"settings",FILTER,APPLY,"absent=文件格式","absent=JPEG","absent=PNG","absent=WebP","absent=GIF","back",CARD], "panel=None";
    no_bytes_filter, "EA-20", "",
    [TALL,"settings",FILTER,APPLY,"absent=原图大小","absent=文件大小","absent=大于 20MB","back","open","visible=下载原图"], "detail=1 ";
    no_rating_filter, "EA-22", "",
    [TALL,"settings",FILTER,APPLY,"absent=最低评分","absent=评分范围","back","open",POST,LINK], "detail=1 ";
    no_exif, "EA-25", TAGS,
    ["open","visible=rain","absent=EXIF","absent=拍摄信息","label=查看大图","visible=缩小"], "detail=1 ";
    no_copy_post, "EA-32", "",
    ["open","visible=Y 1","absent=复制作品链接","absent=复制 URL","absent=复制原站链接",POST,LINK], "detail=1 ";
    no_recent_list, "EA-47", "",
    ["next","open","visible=Y 41","right","back",CARD,"absent=最近浏览","absent=浏览历史"], "page=2/4 count=40 first=41 ";
    no_slideshow, "EA-48", "",
    ["open","absent=自动播放","absent=幻灯片","idle","visible=Y 1","right","visible=Y 2","idle","left","visible=Y 1"], "detail=1 ";
    no_pixels_to_clipboard, "EA-57", "",
    ["open","label=查看大图","visible=缩小","absent=复制图像","absent=复制图片","absent=复制到剪贴板"], "detail=1 ";
    no_risk_panel, "EA-63", "INSERT INTO work_source(work_id,source,source_pid,posted_at)
        VALUES(1,'P','101',1),(1,'D','102',1);",
    ["open","visible=相似 #2","absent=内容差异风险","absent=跨来源风险","label=相似 #2","visible=Y 2"], "detail=2 ";
    no_tag_history, "EA-65", TAGS,
    ["open","visible=rain","absent=标签历史","absent=标签变更记录","absent=恢复旧标签"], "detail=1 ";
    return_after_preview, "EA-75", "",
    ["next","open","visible=Y 41","right","visible=Y 42","back",CARD], "page=2/4 count=40 first=41 ";
    no_licence_editor, "EA-81", TAGS,
    ["open","visible=rain","absent=Creative Commons","absent=版权许可","absent=授权类型",POST,LINK], "detail=1 ";
    ai_is_ordinary, "EA-606", TAGS,
    [TALL,"settings",FILTER,APPLY,"absent=排除 AI","absent=仅 AI","back","open","visible=ai_generated","visible=下载原图"], "detail=1 ";
    no_new_version_badge, "EA-657", "INSERT INTO work_version(work_id,source,source_pid,resolution,created_at)
        VALUES(1,'Y','1','800x600',5),(1,'Y','1','1600x900',9);",
    [CARD,"absent=新版本","open","visible=Y 1","absent=新版本"], "detail=1 ";
    no_id_search, "EA-658", "",
    [CARD,"absent=作品 ID 搜索","absent=按 PID 搜索","artists","visible=画师名 / 别名 / UID","back","next"], "page=2/4 count=40 first=41 ";
    no_date_jump, "EA-665", "",
    [CARD,"absent=跳转到年份","absent=选择月份","next","absent=按月跳转","open","visible=Y 41"], "detail=41 ";
    no_tag_facets, "EA-670", TAGS,
    [CARD,"absent=标签筛选","label=仅排除已下载","visible=仅看未下载","open","visible=rain"], "detail=1 ";
    no_cluster_editor, "EA-680", "",
    ["open","visible=相似 #2","absent=拆簇","absent=合簇","absent=移出相似簇","label=相似 #2"], "detail=2 ";
    no_threshold, "EA-681", "",
    [TALL,"settings","visible=浏览","absent=相似度阈值","absent=最低相似度","back","open","label=相似 #2"], "detail=2 ";
    no_ignore, "EA-727", "",
    [CARD,"open","visible=Y 1","absent=忽略","absent=不感兴趣","right","visible=Y 2"], "detail=2 ";
    no_title_editor, "EA-1080", TAGS,
    ["open","visible=rain","absent=作品标题","absent=同步标题","absent=编辑标题",POST,LINK], "detail=1 ";
    no_comparison_tools, "EA-1093", "",
    ["open","visible=相似 #2","absent=版本对照","absent=叠图","absent=闪烁对照","absent=并排对照","label=相似 #2","visible=Y 2"], "detail=2 ";
}

#[test]
fn exclusion_list_is_transferable() {
    let d = clipboard::library();
    use clipboard::{COPY, SAVE, SELECT, edit};
    edit(&d, &[SELECT, "paste=rain\n青空\nrain", COPY, "copied=rain\n青空", SAVE], &["first=3 "]);
    let last = gui(d.path(), &[TALL, "settings", FILTER, COPY, "copied=rain\n青空", "back", "open", "visible=rainbow", "absent=复制标签"]);
    assert!(last.contains("detail=3 "), "EA-6-04 {last}");
}

#[test]
fn no_album_only_mode() {
    let d = album();
    let last = gui(d.path(), &["open","visible=第 1 / 12 张","absent=连续浏览本作品",
        "label=›","visible=第 2 / 12 张","label=›","visible=第 11 / 12 张","absent=整组下载"]);
    assert!(last.contains("detail=3:p10 "), "EA-43 {last}");
}

#[test]
fn restarting_does_not_reopen_the_previous_detail() {
    let d = sample();
    let previous = gui(d.path(), &["next", "open", "visible=Y 41", "label=查看大图"]);
    assert!(previous.contains("detail=41 "), "EA-75 {previous}");
    let current = gui(d.path(), &[CARD, "absent=缩小", "absent=最近浏览"]);
    assert!(!current.contains("detail="), "EA-75 {current}");
}

#[test]
fn independent_dimensions_reclassify_without_an_aspect_filter() {
    // tests/integration/phase4/phase4-resolution-filter-view.test.mjs
    let d = seeded(r#"UPDATE crawl_work SET release_state='candidate' WHERE work_id NOT IN (3,4,5);
        INSERT INTO ui_pref(key,value) VALUES('waterfall_resolution_filter',
        '{"enabled":true,"root":{"kind":"group","op":"and","children":[
        {"kind":"cmp","axis":"width","op":"gte","value":770},
        {"kind":"cmp","axis":"height","op":"gte","value":770}]}}');
        INSERT INTO work_version(work_id,source,source_pid,resolution,created_at) VALUES
        (3,'Y','3','769x',1),(4,'Y','4','770x1700',1),(5,'Y','5','1700x770',1);"#);
    let first = gui(d.path(), &["open","visible=Y 3","label=›","visible=770x1700","label=›","visible=1700x770"]);
    assert!(first.contains("count=3 first=3 "), "EA-17 {first}");
    inject(d.path(), "UPDATE work_version SET resolution='769x1700' WHERE work_id=3;");
    let second = gui(d.path(), &["open","visible=Y 4","label=›","visible=Y 5"]);
    assert!(second.contains("count=2 first=4 "), "EA-LAT-M04-01 {second}");
}
