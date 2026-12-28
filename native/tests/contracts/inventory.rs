use super::*;
use serde_json::json;

const BELL: &str = "click=1170,415";
const MANAGE: &str = "label=平台账号管理";
const TALL: &str = "viewport=1200x1600";
const D: &str = "INSERT INTO platform_account(id,platform,account_uid,platform_username,created_at)
    VALUES(7,'D','73','Account D',1);
    INSERT INTO gallery_account_health(account_id,login_state) VALUES(7,'lapsed');";
const P: &str = "INSERT INTO platform_account(id,platform,account_uid,platform_username,created_at)
    VALUES(1,'P','100','Valid',1),(2,'P','200','Expired',1);
    INSERT INTO gallery_account_health(account_id,login_state) VALUES(1,'valid'),(2,'lapsed');";
const ISSUE: &str = r#"INSERT INTO review_item(id,kind,subject_key,evidence)
    VALUES(31,'source_conflict','22','[{"sourceId":"Y22"}]');"#;
const CANDIDATE: &str = r#"INSERT INTO binding_candidate
    (id,artist_id,platform,account_uid,display_name,evidence)
    VALUES(12,1,'P','701','Candidate','[{"source":"Y"}]');"#;

// Each row is independently selectable. A positive landmark in the same view
// prevents an absent control from passing on a closed or unrelated surface.
macro_rules! screens {
    ($($name:ident, $ea:literal, $sql:expr, [$($step:expr),+], $fact:literal;)+) => {$(
        #[test]
        fn $name() {
            let dir = seeded($sql);
            let actions = [$($step),+];
            eprintln!("{} {actions:?}", $ea);
            let last = gui(dir.path(), &actions);
            assert!(last.contains($fact), "{} expected {} in {last}", $ea, $fact);
        }
    )+};
}

screens! {
    account_fields, "EA-837", P,
    [TALL,"settings",MANAGE,"visible=100  Valid|200  Expired","absent=Cookie","absent=密码","absent=access_token"], "panel=Some(Accounts)";
    expired_route, "EA-840", D,
    [BELL,"visible=重要通知","label=前往账号管理","visible=登录已失效"], "panel=Some(Accounts)";
    pixiv_health, "EA-954", P,
    [TALL,"settings",MANAGE,"label=刷新账号状态","visible=100  Valid|200  Expired","visible=上次校验有效|登录已失效"], "panel=Some(Accounts)";
    danbooru_route, "EA-955", D,
    ["next",BELL,"label=前往账号管理","visible=73  Account D","back"], "page=2/4 count=40 first=41 ";
    no_yande_login, "EA-956", D,
    [TALL,"settings",MANAGE,"visible=73  Account D","absent=登录 Y","absent=登录 Yande.re"], "panel=Some(Accounts)";
    no_account_notes, "EA-957", P,
    [TALL,"settings",MANAGE,"visible=200  Expired","absent=修改备注","absent=账号备注","absent=重命名"], "panel=Some(Accounts)";
    evidence, "EA-843", ISSUE,
    [BELL,"label=定位审核项","visible=source_conflict · 22","label=查看依据",r#"visible=[{"sourceId":"Y22"}]"#], "panel=Some(Notices)";
    no_manual_source, "EA-846", "",
    ["artists","label=缺失来源","visible=P · 暂无来源","absent=检查此画师的补充源","absent=手动补源"], "panel=Some(Artists)";
    no_source_dashboard, "EA-847", "",
    ["crawl","label=抓取任务", "visible=完整重扫","absent=补源进度","absent=来源核对进度"], "panel=Some(Crawl)";
    unresolved_in_drawer, "EA-848", ISSUE,
    [BELL,"label=待审核","visible=source_conflict · 22","visible=暂缓"], "panel=Some(Notices)";
    no_collaboration_override, "EA-851", ISSUE,
    [BELL,"label=定位审核项","visible=确认","absent=合作","absent=多画师作品","absent=跨画师放行"], "panel=Some(Notices)";
    review_not_a_page, "EA-922", ISSUE,
    ["next",BELL,"label=定位审核项","visible=查看依据","back"], "page=2/4 count=40 first=41 ";
    identity_entry, "EA-978", CANDIDATE,
    [BELL,"visible=确认关联","visible=拒绝关联","absent=作者冲突管理"], "panel=Some(Notices)";
    archive_entry, "EA-979", "INSERT INTO account(artist_id,platform,account_uid,status) VALUES(1,'P','771','pending_archive');",
    [BELL,"visible=771","visible=保留账号","visible=确认归档"], "panel=Some(Notices)";
    source_checks, "EA-977", CANDIDATE,
    [BELL,"visible=确认关联","absent=独立核对进度","absent=检查此画师的补充源"], "panel=Some(Notices)";
    no_global_round, "EA-861", "",
    ["crawl","label=抓取任务", "visible=完整重扫","absent=全局查新","absent=新一轮检索"], "panel=Some(Crawl)";
    no_timer, "EA-862", "",
    [TALL,"settings","visible=浏览","absent=定时查新","absent=每日查新"], "panel=Some(Settings)";
    no_generic_cancel, "EA-876", "",
    ["crawl","label=抓取任务", "visible=完整重扫","absent=暂停全部","absent=取消全部"], "panel=Some(Crawl)";
    no_queue_page, "EA-962", "",
    ["crawl","label=抓取任务", "visible=完整重扫","absent=通用任务队列","absent=独立任务队列"], "panel=Some(Crawl)";
    dashboard, "EA-963", "",
    ["next","crawl","label=抓取任务", "visible=完整重扫","visible=目录任务","back"], "page=2/4 count=40 first=41 ";
    no_six_am, "EA-964", "",
    [TALL,"settings","visible=缩放 100%","absent=06:00","absent=查新时间"], "panel=Some(Settings)";
    rescan_only, "EA-965", "",
    ["next","crawl","label=抓取任务", "visible=完整重扫","absent=新一轮查新","absent=重置轮次","back"], "page=2/4 count=40 first=41 ";
    no_mass_download, "EA-899", "",
    ["open","visible=下载原图","absent=批量下载","absent=下载全部","absent=全选下载"], "detail=1 ";
    fit_detail, "EA-912", "",
    ["open","label=查看大图","visible=缩小","right","visible=1 / 40"], "detail=1 ";
    sequential_return, "EA-913", "",
    ["next","open","right","visible=2 / 40","idle","left","visible=1 / 40","back"], "page=2/4 count=40 first=41 ";
    switch_layout, "EA-914", "",
    ["next","settings","label=横向排列","visible=基准宽度","absent=列数","back"], "layout=justified";
    no_rank_feed, "EA-915", "",
    ["next","open","visible=1 / 40","absent=热门作品","absent=收藏作品","back"], "page=2/4 count=40 first=41 ";
    no_log_browser, "EA-924", ISSUE,
    [BELL,"label=定位审核项","visible=查看依据","absent=日志查看器","absent=技术日志"], "panel=Some(Notices)";
    no_patch_switch, "EA-932", "",
    [TALL,"settings","visible=浏览","absent=清除旧缓存","absent=补丁缓存"], "panel=Some(Settings)";
    no_restart, "EA-935", "",
    [TALL,"settings","visible=浏览","absent=重启当前瀑布流","absent=手动重启"], "panel=Some(Settings)";
    no_version_tools, "EA-968", "",
    ["open","visible=相似 #2","absent=叠图","absent=并排对照","absent=闪烁对照","label=相似 #2"], "detail=2 ";
    no_cache_page, "EA-972", "",
    [TALL,"settings","visible=浏览","absent=缓存维护","absent=清理普通封面"], "panel=Some(Settings)";
    no_explanation, "EA-980", "",
    ["open","visible=Y 1","absent=为什么显示","absent=为什么被拦截","absent=查询原因"], "detail=1 ";
    no_technical_results, "EA-981", "",
    ["crawl","label=抓取任务", "visible=完整重扫","absent=技术日志","absent=结果解释"], "panel=Some(Crawl)";
    no_guardian, "EA-983", "",
    [TALL,"settings","visible=浏览","absent=Network Guardian","absent=网络守护器"], "panel=Some(Settings)";
}

#[test]
fn zoom_modes() {
    let dir = sample();
    image::RgbImage::new(200, 100)
        .save(dir.path().join("covers/1.webp"))
        .unwrap();
    let last = gui(
        dir.path(),
        &[
            "viewport=1200x800",
            "open",
            "texture=200x100@1200x600",
            "label=适应高度",
            "texture=200x100@1600x800",
            "scroll=-100",
            "visible=1 / 40",
            "texture=200x100@1600x800",
            "label=缩小",
            "texture=200x100@1200x600",
            "right",
            "visible=2 / 40",
        ],
    );
    assert!(last.contains("detail=2 "), "EA-967 {last}");
}

mod archives;
mod authorization;
mod browsing;
mod controls;
mod operations;
mod original_files;
mod ownership;
mod reading;
mod toolbar;
mod dashboard;
mod selected_task;
mod surface_boundaries;
mod preferences;
mod task_history;
mod adjudication;
mod artist_scope;
mod login_switch;
mod separation;
mod inspection;
mod incident;
mod targeting;
mod directory;

fn start_observed_round(root: &Path) {
    inject(root, "INSERT INTO crawl_round(id,batch_id,kind,status,started_at)
        VALUES(25,'native/observation','incremental','running',1);");
}

fn observed_round(root: &Path) -> Value {
    json(root, &["crawl", "monitor", "observation"])
}
