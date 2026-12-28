use super::*;
use super::operations::{FAILED, TASK};
use super::super::artists::{SEARCH, artists};

const DATA: &str = "visible=数据管理";
const VIEW: &str = "visible=浏览";
const ART: &str = "visible=已选 1";
const SCAN: &str = "visible=完整重扫";
const EXIT: &str = "click=1164,32";
const PROMPT: &str = "visible=等待写入结束并退出程序？";
const STAY: &str = "label=继续浏览";
const RETRY: &str = "visible=连接失败，稍后自动重试";

screens! {
    no_bulk_admission, "EA-10", "",
    ["artists","visible=画师名 / 别名 / UID","absent=批量识别","absent=批量导入画师","absent=粘贴多个主页"], "panel=Some(Artists)";
    no_per_artist_timer, "EA-13", "",
    ["artists",ART,"absent=暂停自动查新","absent=恢复自动查新","back","crawl","label=抓取任务", SCAN], "panel=Some(Crawl)";
    counters_without_statistics, "EA-16", TASK,
    ["crawl","label=抓取任务", "visible=目录任务","absent=图库统计","absent=按来源统计","back",BELL,"visible=发生 3 次"], "panel=Some(Notices)";
    no_quota_guard, "EA-23", FAILED,
    [TALL,"settings",VIEW,"absent=剩余空间保护","absent=自动清理原图","back","downloads",RETRY], "panel=Some(Downloads)";
    no_cloud_sync, "EA-27", "",
    [TALL,"settings",DATA,"visible=导出管理包","visible=预览导入","absent=自动同步","absent=跨电脑同步"], "panel=Some(Settings)";
    no_sleep_after_tasks, "EA-28", "",
    ["crawl","label=抓取任务", SCAN,"absent=完成后休眠","back",EXIT,PROMPT,"absent=自动休眠",STAY], "panel=None";
    no_password_prompt, "EA-29", "",
    [TALL,"settings",DATA,"visible=备份数据库","visible=还原到新库","absent=备份密码","absent=加密口令"], "panel=Some(Settings)";
    no_bandwidth_slider, "EA-30", FAILED,
    [TALL,"settings",VIEW,"absent=下载限速","absent=带宽上限","back","downloads",RETRY,"visible=停止","absent=暂停"], "panel=Some(Downloads)";
    no_release_ping, "EA-33", "",
    [TALL,"settings",VIEW,"absent=版本检查","absent=新版本提醒","absent=检查更新","back","next"], "page=2/4 count=40 first=41 ";
    no_sound, "EA-34", FAILED,
    [TALL,"settings",VIEW,"absent=任务完成提示音","absent=声音通知","back","downloads",RETRY,"absent=播放提示音"], "panel=Some(Downloads)";
    no_wake_lock_option, "EA-40", FAILED,
    ["downloads",RETRY,"absent=阻止休眠","back",TALL,"settings",VIEW,"absent=下载时保持唤醒"], "panel=Some(Settings)";
    no_economy_mode, "EA-42", "",
    [TALL,"settings",VIEW,"visible=详情页预加载","absent=低资源模式","absent=省内存模式","back","next"], "page=2/4 count=40 first=41 ";
    no_lan_viewer, "EA-44", "",
    [TALL,"settings",VIEW,"absent=局域网访问","absent=手机浏览","absent=分享图库","back","open","visible=Y 1"], "detail=1 ";
    no_artist_root, "EA-45", "",
    ["artists",ART,"visible=Studio 01","absent=打开画师目录","absent=打开画师文件夹","absent=打开根目录"], "panel=Some(Artists)";
    no_manual_probe, "EA-49", D,
    [TALL,"settings",MANAGE,"visible=73  Account D","absent=连通性测试","absent=测试连接","absent=测试图源"], "panel=Some(Accounts)";
    no_dictionary, "EA-51", "",
    [TALL,"settings","label=标签与分辨率筛选","visible=复制名单","absent=翻译词典","absent=纠错词典","absent=编辑翻译"], "panel=Some(Settings)";
    no_preferred_pixiv_uid, "EA-52", P,
    [TALL,"settings",MANAGE,"visible=100  Valid|200  Expired","absent=设为默认","absent=首选账号","absent=优先使用"], "panel=Some(Accounts)";
    no_pinned_cover, "EA-56", "",
    ["artists",ART,"absent=指定封面","back","open","visible=Y 1","absent=设为画师封面","absent=固定代表作"], "detail=1 ";
    no_space_alert_option, "EA-61", "",
    [TALL,"settings",VIEW,"absent=磁盘空间提醒","absent=容量预警","back","open","visible=下载原图","absent=空间不足提醒"], "detail=1 ";
    no_artist_package, "EA-62", "",
    ["artists",ART,"absent=导出此画师","absent=导入画师资料","back",TALL,"settings",DATA,"visible=导出管理包","absent=单画师导出"], "panel=Some(Settings)";
    no_periodic_backup_scan, "EA-64", "",
    [TALL,"settings","visible=每日管理备份保留份数","label=只读检查与比较","visible=检查第一份","absent=自动复核","absent=定期检查备份"], "panel=Some(Settings)";
    no_artist_memo, "EA-67", "",
    ["artists","visible=Studio 01","visible=画师名 / 别名 / UID","absent=画师备注","absent=添加备注","absent=编辑备注"], "panel=Some(Artists)";
    no_snapshot_note, "EA-70", "",
    [TALL,"settings",DATA,"label=只读检查与比较","visible=第二份备份文件","absent=备份备注","absent=编辑备注"], "panel=Some(Settings)";
    no_tray, "EA-78", "",
    ["next",EXIT,PROMPT,"visible=安全退出","absent=最小化到托盘","absent=后台驻留",STAY], "page=2/4 count=40 first=41 ";
    managed_hd_location, "EA-79", "",
    [TALL,"settings","visible=高清临时预览缓存上限","absent=高清缓存目录","absent=预览缓存路径","absent=选择缓存盘"], "panel=Some(Settings)";
    no_updater, "EA-82", "",
    [TALL,"settings",VIEW,"absent=自动升级","absent=检测新版本","absent=发布提醒","absent=立即更新"], "panel=Some(Settings)";
    no_eta, "EA-83", FAILED,
    ["downloads",RETRY,"absent=预计剩余时间","absent=ETA","back","crawl","label=抓取任务", SCAN,"absent=倒计时","absent=ETA"], "panel=Some(Crawl)";
    no_master_reset, "EA-86", "",
    [TALL,"settings",VIEW,"absent=恢复全部默认值","absent=重置所有偏好","label=深色主题","back"], "theme=dark ";
    no_parallel_binding, "EA-555", CANDIDATE,
    [BELL,"visible=确认关联","visible=拒绝关联","absent=高级绑定","absent=批量绑定"], "panel=Some(Notices)";
    expired_identity, "EA-812", P,
    [BELL,"label=前往账号管理","visible=200  Expired","visible=登录已失效","visible=上次校验有效"], "panel=Some(Accounts)";
    no_tab_sync, "EA-817", "",
    [TALL,"settings",VIEW,"absent=多标签页同步","absent=同步到其他标签页","back","next"], "page=2/4 count=40 first=41 ";
    no_session_manager, "EA-909", "",
    [TALL,"settings",DATA,"absent=管理浏览器标签页","absent=跨标签同步","back","open","visible=Y 1"], "detail=1 ";
    explicit_exit, "EA-934", "",
    ["next",EXIT,PROMPT,"visible=安全退出",STAY,"absent=等待写入结束并退出程序？"], "page=2/4 count=40 first=41 ";
    combined_inbox, "EA-976", ISSUE,
    [BELL,"visible=待审核","label=定位审核项","visible=source_conflict · 22","visible=暂缓","visible=查看依据"], "panel=Some(Notices)";
    no_manual_restart, "EA-984", "",
    [EXIT,PROMPT,"absent=重启后端","absent=重启当前瀑布流",STAY,"open","visible=Y 1"], "detail=1 ";
    no_patch_replay_ui, "EA-987", "",
    [TALL,"settings",DATA,"absent=补丁回放","absent=Codex 审核","absent=开发诊断"], "panel=Some(Settings)";
    dashboard_task, "EA-1092", TASK,
    ["crawl","label=抓取任务", SCAN,"visible=目录任务","back",BELL,"label=查看任务 #73","visible=状态 failed_retryable · 失败 3 次"], "panel=Some(Crawl)";
    immutable_login_identity, "EA-1096", P,
    [TALL,"settings",MANAGE,"label=刷新账号状态","visible=100  Valid|200  Expired","absent=修改备注","absent=编辑昵称","absent=重命名"], "panel=Some(Accounts)";
    integrated_login, "EA-1099", "",
    [TALL,"settings","absent=登录浏览器",MANAGE,"visible=登录 Bilibili","absent=登录浏览器","absent=登录 Y"], "panel=Some(Accounts)";
    no_daily_round, "EA-1100", "",
    [TALL,"settings",VIEW,"absent=06:00","absent=每日查新","back","crawl","label=抓取任务", SCAN,"absent=新一轮查新","absent=重建待取队列"], "panel=Some(Crawl)";
    coverage_without_statistics, "EA-1102", CANDIDATE,
    ["crawl","label=抓取任务", SCAN,"absent=来源覆盖统计","absent=核对进度","back",BELL,"visible=确认关联","visible=拒绝关联"], "panel=Some(Notices)";
    exit_confirmation, "EA-1105", "",
    ["next",EXIT,PROMPT,"visible=安全退出","next",STAY,"absent=等待写入结束并退出程序？"], "page=2/4 count=40 first=41 ";
    exit_without_restart, "EA-1106", "",
    ["next","settings",VIEW,"absent=手动重启","back",EXIT,PROMPT,"absent=重启当前瀑布流",STAY], "page=2/4 count=40 first=41 ";
    missing_source_read_only, "EA-1107", "",
    ["artists","label=缺失来源","visible=P · 暂无来源","absent=检查此画师的补充源","absent=加入补源队列","absent=手动补源"], "panel=Some(Artists)";
    embedded_queue, "EA-1108", TASK,
    [BELL,"label=查看任务 #73","visible=任务 #73 · 画师 #1","absent=独立任务队列","absent=打开队列页面"], "panel=Some(Crawl)";
}

#[test]
fn aliases_are_not_current_names() {
    let d = artists();
    for (query, expected) in [("MyAlias", "Artist 2"), ("Disproved", "暂无匹配的画师")] {
        let last = gui(d.path(), &["artists", SEARCH, &format!("paste={query}"),
            &format!("visible={expected}"), "absent=Artist 5", "absent=改名时间"]);
        assert!(last.contains("artist=Studio 01 "), "EA-26 {query} {last}");
    }
}
