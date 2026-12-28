use super::*;

const COMPACT: &str = "viewport=560x900";
const NARROW: &str = "viewport=400x900";
const PAGE: &str = "visible=40 Posts - Page [";

const LIST: &str = "visible=异常筛选";
const JOB: &str = "visible=目录任务";
const SCAN: &str = "visible=完整重扫";
const EMPTY: &str = "visible=暂无下载任务";
const DATA: &str = "visible=数据管理";
const MIGRATE: &str = "label=隔离实例迁移";
const COPY: &str = "visible=复制实例";
const VERIFY: &str = "visible=验证并还原实例";
const BROWSE: &str = "visible=浏览";
const USER: &str = "visible=73  Account D";
const NO_NAV: &str = "absent=主导航";
const OPEN: &str = "label=定位审核项";

#[test]
fn compact_settings() {
    let dir = seeded("");
    eprintln!("EA-459-03");
    frame(
        dir.path(),
        &[
            COMPACT,
            "click=404,32",
            "click=448,32",
            "click=492,32",
            BROWSE,
            "back",
            PAGE,
        ],
        &["theme=dark ", "panel=None fullscreen=true "],
    );
}

// At 560 the strip just overflows. At 400 only its leading controls
// are exposed. Check actual hit targets and page state after each resize.
screens! {
    compact_row, "EA-457-01", "",
    [COMPACT,PAGE,"click=272,32",LIST,"back","click=316,32",EMPTY,"back","click=360,32","label=抓取任务",SCAN], "panel=Some(Crawl)";
    independent_pager, "EA-457-02", "",
    [NARROW,PAGE,"click=162,25","select-all","paste=2","open",PAGE,"click=272,32",LIST,"back"], "page=2/4 count=40 first=41 ";
    last_hit, "EA-459-02", "",
    [COMPACT,"next","click=536,32","visible=继续浏览","label=继续浏览",PAGE], "page=2/4 count=40 first=41 ";
    no_spurious_motion, "EA-460-02", "",
    ["hover=1150,32","idle","click=1120,32",DATA,"back","click=1164,32","label=继续浏览"], "panel=None";
    reenter_strip, "EA-462-01", "",
    [NARROW,"click=272,32",LIST,"back","viewport=1200x800","next",NARROW,"click=272,32",LIST,"back"], "page=2/4 count=40 first=41 ";
    stable_hover, "EA-462-02", "",
    [COMPACT,"click=404,32","hover=525,32","idle","click=492,32",BROWSE], "theme=dark ";
    leading_order, "EA-462-03", "",
    [NARROW,"click=272,32",LIST,"back","click=316,32",EMPTY,"back","click=360,32","label=抓取任务",JOB], "panel=Some(Crawl)";
    dashboard_dark, "EA-251", "",
    ["theme","crawl","label=抓取任务", SCAN,"visible=抓取 / 继续","back",PAGE], "theme=dark ";
    global_order, "EA-267-06", "",
    ["click=900,32",LIST,"back","click=944,32",EMPTY,"back","click=988,32","label=抓取任务", SCAN,"back","click=1032,32","click=1076,32","click=1120,32",BROWSE,"back","click=1164,32","label=继续浏览"], "panel=None fullscreen=true";
    task_not_results, "EA-267-01", "",
    ["crawl","label=抓取任务", JOB,SCAN,"absent=新增 PID","absent=本批次成果","absent=新增图片"], "panel=Some(Crawl)";
    no_health_mixed, "EA-268-01", "",
    ["crawl","label=抓取任务", JOB,"visible=抓取 / 继续","absent=封面缓存容量","absent=P AJAX 缓存","absent=调度器健康"], "panel=Some(Crawl)";
    task_not_history_snapshot, "EA-268-02", "",
    ["next","crawl","label=抓取任务", JOB,"absent=画师历史成果","absent=整批成果","back"], "page=2/4 count=40 first=41 ";
    tabs_not_global, "EA-271-01", "",
    [PAGE,"absent=端口监控","absent=抓取任务","absent=抓取成果","absent=运行状态","click=988,32","label=抓取任务", JOB], "panel=Some(Crawl)";
    inherited_theme, "EA-271-02", "",
    ["theme","next","click=988,32","label=抓取任务", JOB,"back","theme","crawl","label=抓取任务", SCAN], "theme=light ";
    no_left_navigation, "EA-271-03", "",
    ["hover=1,250","idle",NO_NAV,"crawl","label=抓取任务", SCAN,NO_NAV,"back","hover=1,180","idle",NO_NAV,PAGE], "panel=None";
    no_left_menu_after_return, "EA-272-04", "",
    ["next","crawl","label=抓取任务", JOB,"back","downloads",EMPTY,"back","crawl","label=抓取任务", SCAN,NO_NAV,"back"], "page=2/4 count=40 first=41 ";
    reader_independence, "EA-274-02", "",
    ["next","next","crawl","label=抓取任务", JOB,"hover=900,300","scroll=-100","back","open","visible=Y 81"], "detail=81 ";
    artist_not_task_sidebar, "EA-278-05", "",
    ["artists",LIST,"absent=目录任务","back","crawl","label=抓取任务", JOB,"absent=画师名 / 别名 / UID"], "panel=Some(Crawl)";
    separate_search, "EA-279-05", "",
    ["next","crawl","label=抓取任务", JOB,"back","artists",LIST,"visible=画师名 / 别名 / UID",NO_NAV,"back"], "page=2/4 count=40 first=41 ";
    dark_preserves_selection, "EA-521-04", "",
    ["next","theme","artists","visible=已选 1","back","settings","visible=深色主题","back"], "page=2/4 count=40 first=41 ";
    settings_sixth, "EA-530-05", "",
    ["click=1076,32","click=1120,32",DATA,NO_NAV,"back","click=1164,32","label=继续浏览"], "panel=None fullscreen=true";
    keep_layout_without_legacy, "EA-531-02", "",
    [TALL,"settings","absent=兼容模式","absent=旧版设置","label=横向排列","visible=基准宽度","back"], "layout=justified";
    preserve_account_route, "EA-531-04", D,
    [TALL,"settings","absent=旧版兼容",MANAGE,USER,"visible=登录已失效","back",DATA], "panel=Some(Settings)";
    account_section, "EA-533-01", D,
    [TALL,"settings",BROWSE,DATA,MANAGE,"visible=全平台账号",USER], "panel=Some(Accounts)";
    overlay_return, "EA-533-04", D,
    [TALL,"next","theme","settings",MANAGE,USER,"back",DATA,"back"], "page=2/4 count=40 first=41 ";
    explicit_target, "EA-533-05", P,
    [TALL,"settings",DATA,MANAGE,"visible=100  Valid|200  Expired","back",BROWSE,MANAGE,"visible=全平台账号"], "panel=Some(Accounts)";
    direct_account_intent, "EA-534-02", D,
    [BELL,"label=前往账号管理",USER,"visible=登录已失效"], "panel=Some(Accounts)";
    inspect_without_merge, "EA-534-04", "",
    [TALL,"settings",DATA,"label=预览导入","absent=确认合并","back","settings",DATA,"absent=确认合并"], "panel=Some(Settings)";
    local_controls, "EA-535-01", "",
    [TALL,"settings",BROWSE,"visible=详情页预加载","visible=显示图片尺寸",DATA,"visible=快捷键"], "panel=Some(Settings)";
    drawer_routes, "EA-535-02", D,
    [TALL,"settings",DATA,MANAGE,USER,"back","visible=备份数据库","back",PAGE], "panel=None";
    data_and_accounts, "EA-535-04", D,
    [TALL,"settings",MIGRATE,"idle",VERIFY,COPY,MANAGE,USER], "panel=Some(Accounts)";
    data_location, "EA-517-01", "",
    [TALL,"settings",DATA,"visible=备份数据库",MIGRATE,"idle",COPY,VERIFY], "panel=Some(Settings)";
    separate_targets, "EA-517-02", "",
    [TALL,"settings",MIGRATE,"idle","visible=输出路径","visible=预览导入",VERIFY,"absent=确认合并"], "panel=Some(Settings)";
    no_empty_copy, "EA-517-03", "",
    [TALL,"settings",MIGRATE,"idle","label=复制实例","absent=操作完成","back","open","visible=Y 1"], "detail=1 ";
    no_implicit_transfer, "EA-517-04", "",
    [TALL,"settings","visible=导出管理包","absent=复制实例",MIGRATE,"idle",COPY,"absent=操作完成"], "panel=Some(Settings)";
    same_data_entry, "EA-517-05", "",
    [TALL,"theme","settings",DATA,MIGRATE,"idle","visible=还原到新库",VERIFY], "theme=dark ";
    both_transfer_modes, "EA-520-05", "",
    [TALL,"settings",MIGRATE,"idle",COPY,VERIFY,"visible=新文件或目录（不覆盖已有内容）"], "panel=Some(Settings)";
    shared_review, "EA-493-01", ISSUE,
    ["next",BELL,OPEN,"visible=source_conflict · 22","label=查看依据","visible=暂缓","back"], "page=2/4 count=40 first=41 ";
    review_in_notices, "EA-499-04", ISSUE,
    [BELL,"visible=重要通知",OPEN,"visible=确认","visible=暂缓"], "panel=Some(Notices)";
    no_coverage_dashboard, "EA-1101", CANDIDATE,
    [BELL,"visible=确认关联","visible=拒绝关联","absent=覆盖统计","absent=核对进度"], "panel=Some(Notices)";
    delay_and_backlink, "EA-1075", "",
    ["artists","label=缺失来源","label=暂缓 P 提醒","absent=P · 暂无来源","back","open","label=Y 1","url=https://yande.re/post/show/1"], "detail=1 ";
    no_favorite_write, "EA-7-04", "",
    ["open","visible=Y 1","absent=加入源站收藏","absent=取消源站收藏","url="], "detail=1 ";
    read_only_post, "EA-7-03", "",
    ["open","label=Y 1","url=https://yande.re/post/show/1","visible=下载原图","absent=同步收藏"], "detail=1 ";
    no_pool_jobs, "EA-8-04", "",
    ["crawl","label=抓取任务", SCAN,"absent=抓取热门","absent=抓取作品池","back","open","visible=Y 1"], "detail=1 ";
    no_pool_browser, "EA-8-05", "",
    ["open","visible=1 / 40","absent=作品池","absent=热门","absent=pool","label=›","visible=Y 2"], "detail=2 ";
    no_invented_title, "EA-1039", "",
    ["open","visible=Y 1","absent=作品标题","absent=未命名作品","label=›","visible=Y 2","absent=标题"], "detail=2 ";
}
