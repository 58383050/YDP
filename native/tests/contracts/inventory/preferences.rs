use super::*;
use super::operations::FAILED;

const DATA: &str = "visible=数据管理";
const BROWSE: &str = "visible=浏览";
const FILTER: &str = "label=标签与分辨率筛选";
const COMPARE: &str = "label=只读检查与比较";
const ACCOUNTS: &str = "visible=全平台账号";
const USER: &str = "visible=73  Account D";
const BOTH: &str = "visible=100  Valid|200  Expired";
const PRELOAD: &str = "visible=详情页预加载";
const RETRY: &str = "visible=连接失败，稍后自动重试";
const DOWNLOAD: &str = "visible=下载原图";

screens! {
    unified_data, "EA-502-01", "",
    [TALL,"settings",DATA,"visible=备份数据库","visible=还原到新库","visible=预览导入",COMPARE,"visible=检查第一份","visible=比较两份"], "panel=Some(Settings)";
    snapshot_before_merge, "EA-502-02", "",
    [TALL,"settings",DATA,"visible=预览导入","absent=确认合并","visible=每日管理备份保留份数"], "panel=Some(Settings)";
    no_implicit_restore, "EA-502-03", "",
    [TALL,"settings",DATA,"label=还原到新库","label=预览导入","absent=操作完成","absent=确认合并","back","open","visible=Y 1"], "detail=1 ";
    inspection_in_dark, "EA-502-04", "",
    [TALL,"theme","settings",DATA,COMPARE,"idle","visible=第二份备份文件","visible=比较两份"], "theme=dark ";
    global_theme, "EA-521-03", "",
    ["click=1032,32","artists","visible=已选 1","back","crawl","label=抓取任务", "visible=完整重扫","back","downloads","visible=暂无下载任务","back","settings",DATA,"absent=语言"], "theme=dark ";
    explicit_expansion, "EA-527-02", D,
    [TALL,"settings",BROWSE,"absent=全平台账号",MANAGE,ACCOUNTS,USER], "panel=Some(Accounts)";
    no_language, "EA-527-03", "",
    [TALL,"settings",BROWSE,PRELOAD,"absent=lang","absent=界面语言","absent=语言选择","absent=切换语言"], "panel=Some(Settings)";
    blacklist_and_data, "EA-527-04", "",
    ["viewport=1200x2200","settings",DATA,FILTER,"visible=复制名单","visible=应用筛选并返回首页","back","open",DOWNLOAD], "detail=1 ";
    single_download, "EA-528-01", FAILED,
    ["open",DOWNLOAD,"absent=浏览器下载","back","downloads",RETRY,"visible=停止","url="], "panel=Some(Downloads)";
    no_browser_backend, "EA-528-02", "",
    [TALL,"settings",BROWSE,"absent=downloadBy","absent=下载方式","absent=新标签页下载","absent=Tampermonkey","back","open",DOWNLOAD], "detail=1 ";
    no_site_subfolder, "EA-528-03", "",
    [TALL,"settings",DATA,"absent=isDLSubpath","absent=按站点创建子目录","absent=站点子目录","back","open",DOWNLOAD], "detail=1 ";
    no_success_on_failure, "EA-528-04", FAILED,
    ["downloads",RETRY,"absent=本次下载已完成","absent=已完成","visible=停止","url="], "panel=Some(Downloads)";
    display_controls, "EA-528-05", "",
    [TALL,"settings","visible=纵向瀑布流","visible=显示图片尺寸",PRELOAD,"label=横向排列","visible=基准宽度",FILTER,"idle","visible=复制名单"], "panel=Some(Settings)";
    drawer_to_account, "EA-529-01", P,
    [TALL,"settings",PRELOAD,MANAGE,ACCOUNTS,BOTH], "panel=Some(Accounts)";
    reopen_parent, "EA-529-02", D,
    [TALL,"settings",MANAGE,USER,"back",BROWSE,DATA], "panel=Some(Settings)";
    account_blocks_pager, "EA-529-03", D,
    [TALL,"next","settings",MANAGE,USER,"next",USER], "page=2/4 count=40 first=41 ";
    top_layer, "EA-530-01", P,
    [TALL,"settings",MANAGE,BOTH,"absent=备份数据库","absent=详情页预加载"], "panel=Some(Accounts)";
    covered_drawer, "EA-530-02", D,
    [TALL,"settings",DATA,MANAGE,USER,"absent=预览导入","back","visible=预览导入"], "panel=Some(Settings)";
    resume_reader, "EA-530-03", D,
    [TALL,"next","settings",MANAGE,USER,"back",BROWSE,"back","open","visible=Y 41"], "detail=41 ";
    no_background_click, "EA-530-04", P,
    [TALL,"next","settings",MANAGE,BOTH,"click=1032,32"], "theme=light ";
    adapter_parameters, "EA-531-01", "",
    [TALL,"settings",BROWSE,"absent=credentialQuery","absent=isYandereFetchByHtml","absent=isHoldsFalse","absent=Yande HTML 抓取"], "panel=Some(Settings)";
    retained_health, "EA-531-03", P,
    [TALL,"settings","absent=手动代理",MANAGE,"label=刷新账号状态",BOTH,"visible=上次校验有效|登录已失效"], "panel=Some(Accounts)";
    detail_after_settings, "EA-532-04", "",
    [TALL,"settings",PRELOAD,"visible=显示图片尺寸","absent=浏览器下载","back","fullscreen","open","visible=Y 1"], "fullscreen=true";
    account_group, "EA-533-02", P,
    [TALL,"settings",MANAGE,ACCOUNTS,BOTH,"visible=上次校验有效|登录已失效"], "panel=Some(Accounts)";
    no_automatic_removal, "EA-533-03", D,
    [TALL,"settings",MANAGE,USER,"absent=确认移除","back",DATA,MANAGE,USER], "panel=Some(Accounts)";
    explicit_target, "EA-534-01", D,
    [TALL,"settings",MANAGE,ACCOUNTS,USER,"visible=登录已失效","absent=确认合并"], "panel=Some(Accounts)";
    nested_return, "EA-534-03", P,
    [TALL,"next","fullscreen","settings",MANAGE,BOTH,"back",PRELOAD,"back"], "panel=None fullscreen=true";
    retired_fields, "EA-535-03", "",
    [TALL,"settings",BROWSE,"absent=语言","absent=downloadBy","absent=isDLSubpath","absent=credentialQuery","back","open",DOWNLOAD], "detail=1 ";
    no_global_reset, "EA-1079", "",
    [TALL,"settings",DATA,"absent=恢复默认设置","absent=重置所有偏好","absent=复制到壁纸文件夹","absent=检查更新"], "panel=Some(Settings)";
    no_forbidden_account, "EA-1090", P,
    [TALL,"settings",MANAGE,BOTH,"visible=登录 Bilibili","absent=登录 K","absent=登录 Konachan"], "panel=Some(Accounts)";
}
