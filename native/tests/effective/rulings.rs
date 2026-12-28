//! Full text and authority for additions outside the numbered source array.
use super::{probes, fixtures::{db, frame, cli as reply}};
use crate::desktop_fixture::{command, run, sample};
use std::fs;

fn empty_tasks() {
    let d = sample();
    let root = d.path();
    frame(root, &["next","crawl","visible=暂无抓取任务","absent=收起详情",
        "back","crawl","visible=暂无抓取任务"], &["page=2/4 count=40 first=41 "]);
    assert_eq!(db(root).query_row("SELECT count(*) FROM crawl_round", [],
        |r| r.get::<_,i64>(0)).unwrap(), 1);
    db(root).execute_batch("INSERT INTO crawl_task(artist_id,round_id,status,created_at,updated_at,fail_count)
        VALUES(1,1,'failed_retryable',1,2,3)").unwrap();
    frame(root, &["crawl","absent=暂无抓取任务","visible=-   failed_retryable   1 项   失败 3 次"],
        &["panel=Some(Crawl)"]);
}

fn versions() {
    let d = sample();
    let root = d.path();
    let sql = db(root);
    sql.execute_batch(r#"UPDATE crawl_work SET release_state='candidate' WHERE work_id<>5;
        INSERT INTO work_source(work_id,source,source_pid,posted_at) VALUES(5,'D','305',1);
        INSERT INTO work_version(work_id,source,source_pid,resolution,created_at)
        VALUES(5,'D','305','1900x900',1),(5,'Y','5','1899x900',2);
        INSERT INTO ui_pref(key,value) VALUES('waterfall_resolution_filter',
        '{"enabled":true,"root":{"kind":"cmp","axis":"width","op":"gte","value":1900}}');"#).unwrap();
    frame(root, &["open","visible=D 305","visible=1900x900"], &["page=1/1 count=1 first=5 "]);
    sql.execute_batch("UPDATE work_version SET resolution='1900x900'").unwrap();
    frame(root, &["open","visible=Y 5","absent=D 305"], &["page=1/1 count=1 first=5 "]);
    sql.execute_batch("UPDATE work_version SET resolution='1899x900'").unwrap();
    frame(root, &[], &["page=0/0 count=0 first=0 "]);
}

fn damaged_backup() {
    let d = sample();
    let root = d.path();
    run(root, &["storage","export","good.db"]);
    assert_eq!(reply(root, &["storage","inspect","good.db"])["compatible"], true);
    let data = fs::read(root.join("good.db")).unwrap();
    fs::write(root.join("short.db"), &data[..64]).unwrap();
    assert!(!command(root, &["storage","restore","short.db","target.db"]).status.success());
    assert!(!root.join("target.db").exists());
    assert_eq!(fs::read(root.join("good.db")).unwrap(), data);
}

fn daily() {
    let d = sample();
    let root = d.path();
    assert_eq!(run(root, &["storage","daily"]).trim(), "saved");
    let files = || fs::read_dir(root.join("backups")).unwrap()
        .map(|f| f.unwrap().path()).collect::<Vec<_>>();
    let paths = files();
    assert_eq!(paths.len(), 1);
    let before = fs::read(&paths[0]).unwrap();
    db(root).execute_batch("UPDATE artist_name SET name='Later'").unwrap();
    assert_eq!(run(root, &["storage","daily"]).trim(), "already_saved");
    assert_eq!(files(), paths);
    assert_eq!(fs::read(&paths[0]).unwrap(), before);
    frame(root, &["artists","visible=Later"], &["artist=Later "]);
}

fn snapshot() {
    let d = sample();
    let root = d.path();
    let sql = db(root);
    sql.execute_batch("BEGIN IMMEDIATE; UPDATE artist_name SET name='Later'").unwrap();
    run(root, &["storage","export","snapshot.db"]);
    sql.execute_batch("COMMIT").unwrap();
    frame(root, &["artists","visible=Later"], &["artist=Later "]);
    let dst = tempfile::tempdir().unwrap();
    run(dst.path(), &["storage","restore",root.join("snapshot.db").to_str().unwrap(),"sample.db"]);
    frame(dst.path(), &["artists","visible=Studio 01","absent=Later"], &["artist=Studio 01 "]);
}

fn tags() {
    let d = sample();
    let root = d.path();
    let raw = r#"{"tags":["Garden","hidden_field"],"types":{"Garden":"copyright","hidden_field":"general"}}"#;
    db(root).execute("INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at)
        VALUES(1,?,'Y',1)", [raw]).unwrap();
    frame(root, &["open","visible=Garden","absent=hidden_field"], &["image=Y tags=Y"]);
    let stored: String = db(root).query_row("SELECT tags_json FROM work_meta WHERE work_id=1",
        [], |r| r.get(0)).unwrap();
    assert_eq!(stored, raw);
}

fn zoom() {
    let d = sample();
    let root = d.path();
    frame(root, &["next","open","visible=下载原图","absent=重新下载","absent=原始大小",
        "label=查看大图","visible=缩小","right","label=缩小","visible=查看大图",
        "absent=重新下载"], &["detail=41 "]);
    assert_eq!(reply(root, &["download","history"])["history"], serde_json::json!([]));
}

macro_rules! decisions {
    ($($name:ident, $ea:literal, $area:literal, $(=> $probe:expr,)? $origin:literal, $rule:literal, $basis:literal;)+) => {$(
        #[test]
        fn $name() {
            let key = $ea.strip_prefix("EA-").unwrap();
            super::exported($ea, key, key, $origin, $area, $rule, $basis);
            $($probe;)?
        }
    )+};
}

decisions! {
    sup_03, "EA-SUP-03", "B04", => empty_tasks(),
        "ledger/DECISION_LEDGER.md §2 SUP-03",
        "上述确证空历史状态下，分组标题呈不可展开的禁用/低强调视觉，并明确显示「暂无记录」（可在标题旁组成「更早抓取历史 · 暂无记录」）；用户点击、键盘操作不得打开虚构的旧历史正文。不得生成假历史轮次、空白轮次卡、无数据页码或无意义的独立滚动区。",
        "历史后发裁决（19 项历史后发之一，原文保留于原 555 行矩阵与原始规则文件）";
    sup_05, "EA-SUP-05", "B04", => probes::priority(),
        "ledger/DECISION_LEDGER.md §2 SUP-05",
        "D019-1 抓取调度按三档：当前勾选的画师任务为第一优先（前台队列）；取消勾选后其未完成任务降为第二优先，不取消、不改任务内容、不影响已得成果与历史；从未勾选过的画师任务为第三优先。；D019-2 优先级变化只改调度次序，不触发已完成的相似度重算，不改变 G14/G15 的完成与重排合并提示语义。；D019-3 高优先级任务可插队：不打断正在抓取的当前图片，抓完当前进行中的图片后暂停低优先级任务；高优先级任务结束后立即接续被暂停的任务，按已持久化进度继续，不重抓已完成部分、不重算已完成相似度。",
        "历史后发裁决（19 项历史后发之一，原文保留于原 555 行矩阵与原始规则文件）";
    lat_adj_03, "EA-LAT-ADJ-03", "B03",
        "pending-user-requirements-20261219.md 第二至第六阶段统一裁决清单 第3项",
        "【场景】第二阶段：勾选五位合作作者，四位成功一位失败【用户最终裁定】保留四位成功结果；列出哪位失败、具体原因及单独重试，重复执行不重复建档。",
        "统一裁决 03/16（2026-12-19 用户确认）";
    lat_adj_07, "EA-LAT-ADJ-07", "B05", => probes::reverse(false),
        "pending-user-requirements-20261219.md 第二至第六阶段统一裁决清单 第7项",
        "【场景】第四阶段：同簇图片宽高不一致，必须选一张反查【用户最终裁定】杂图文件夹内用瀑布流相同算法和阈值形成相似簇，每簇只反查总像素数（宽×高）最大的一张；像素数相同的稳定选择一张。",
        "统一裁决 07/16（2026-12-19 用户确认）";
    lat_adj_08, "EA-LAT-ADJ-08", "B05", => probes::reverse(true),
        "pending-user-requirements-20261219.md 第二至第六阶段统一裁决清单 第8项",
        "【场景】第四阶段：相似簇代表经过三站成功查询仍无结果【用户最终裁定】仅对确属同一图的簇成员共享未命中并移动，无法确认同一图的近似成员保留为未确认。",
        "统一裁决 08/16（2026-12-19 用户确认）";
    lat_adj_10, "EA-LAT-ADJ-10", "B05", => versions(),
        "pending-user-requirements-20261219.md 第二至第六阶段统一裁决清单 第10项",
        "【场景】第四阶段：同作品Y版较小不达标，D版较大达标【用户最终裁定】按每个来源版本真实宽高执行同一准入规则，符合要求的才进入瀑布流，不符合的排除；有多个符合的版本时仍遵守现有来源选择和去重规则，全部不符合则不展示该作品。",
        "统一裁决 10/16（2026-12-19 用户确认）";
    lat_adj_11, "EA-LAT-ADJ-11", "B07", => damaged_backup(),
        "pending-user-requirements-20261219.md 第二至第六阶段统一裁决清单 第11项",
        "【场景】第五阶段：验证旧版备份时可按当年真实迁移文件生成空库填充测试数据；历史生产备份包含实际用户数据【用户最终裁定】优先采用真实历史结构测试样本，若用户要求额外使用实际历史备份再单独授权取样。",
        "统一裁决 11/16（2026-12-19 用户确认）";
    lat_adj_12, "EA-LAT-ADJ-12", "B07", => daily(),
        "pending-user-requirements-20261219.md 第二至第六阶段统一裁决清单 第12项",
        "【场景】第五阶段：新版本跨日备份与内存稳定性验收【用户最终裁定】至少连续24小时且实际跨一次自然日备窗口；短期发布门禁和长期运行观察均有实际记录。",
        "统一裁决 12/16（2026-12-19 用户确认）";
    lat_adj_15, "EA-LAT-ADJ-15", "B07", => snapshot(),
        "pending-user-requirements-20261219.md 第二至第六阶段统一裁决清单 第15项",
        "【场景】第五阶段：手动备份大型图库，页面卡住【用户最终裁定】与自动备份一样分步，页面持续可操作，备份内容与一致性保持原要求。",
        "统一裁决 15/16（2026-12-19 用户确认）";
    lat_adj_16, "EA-LAT-ADJ-16", "B12",
        "pending-user-requirements-20261219.md 第二至第六阶段统一裁决清单 第16项",
        "【场景】第六阶段：桌面启动后页面先可读、数据库仍在后台进行完整性检查，此时用户点击下载【用户最终裁定】立即接受并展示待处理任务，检查通过且归属确定后自动执行；检查失败明确提示，不将暂缓冒充完成。",
        "统一裁决 16/16（2026-12-19 用户确认）";
    lat_m04_04, "EA-LAT-M04-04", "B05", => tags(),
        "pending-user-requirements-20261219.md 维护验收编号 04-04",
        "分类/general完整抓取与保存、详情按抓取来源及原件分类顺序显示并默认隐藏general、社团身份和青底白字、无重复错误作者标签、下载角标不穿透",
        "后发细化/覆盖关联：G-CAND-02、493/495/533、535–537及后发UI和标签裁决；新版0.39.2原件";
    lat_m04_05, "EA-LAT-M04-05", "B05", => zoom(),
        "pending-user-requirements-20261219.md 维护验收编号 04-05",
        "卡片右上仅来源简称/左上状态角标、合并原始大小和查看大图、删除独立重下按钮且提示1秒、画师面板半屏/去独立别名入口但悬停直显、仪表盘短标签、下载旋转与主题色、最新原件登记",
        "后发细化/覆盖关联：G-CAND-31保留别名悬停、80按后发去fetchDate、REQ-D019-1、GM-035/036、原件样式规则";
    lat_m06_01, "EA-LAT-M06-01", "B12",
        "pending-user-requirements-20261219.md 维护验收编号 06-01",
        "真实桌面双击几秒内可读/滚动/封面与操作；完整性检查期间立即接受显示等待，成功后才下载，失败提示",
        "后发细化/覆盖关联：GM-148(seq661)、GM-214(seq823)、G-CAND-96";
    lat_m06_03, "EA-LAT-M06-03", "B12", => probes::local_only(),
        "pending-user-requirements-20261219.md 维护验收编号 06-03",
        "本机监听、动态已下载图/缓存图地址均为本机、不允许外部直连；修正静态检查后保留真实行为负例",
        "后发细化/覆盖关联：G-CAND-49(seq44)及既有仅同源访问义务";
    lat_m06_04, "EA-LAT-M06-04", "B12",
        "pending-user-requirements-20261219.md 维护验收编号 06-04",
        "构建、全量Node/结构/原件/20KB/diff、选择性提交推送，真实桌面与全量门禁并行；T+0/5/10/15一次T+10 group，高强度；历史失败全部归因处理，未通过不登记交付",
        "后发细化/覆盖关联：AGENTS §6–7、终局历史验收基线及用户后发流程裁定";
    lat_naming, "EA-LAT-NAMING", "B06", => probes::naming(),
        "pending-user-requirements-20261219.md 下载命名最新裁决（第152行）与 report-group-phase3-classified-filename-research.md",
        "以原始Grill与真实主流Y文件名统计统一新旧类Yande名称：2026-12-19用户最终明确 Y前缀yande.re、D=danbooru、R34=rule34、G=gelbooru、S=sakugabooru；站点名、作品ID、标签之间单空格，标签字典序（画师参与排序），无hash，保留原扩展名及合法字符，标签内部空格用下划线，240字节边界按完整标签删减。标签取新版原件0.39.2详情页显示规则（general等隐藏标签从文件名删除，无法识别分类则全部保留，不臆测分类）；完整标签仍抓取和存储。历史文件名也统一改名，mpkg对应移动/改名、路径记录同步且禁止重复图片、误归属或丢失，保留历史旧名识别供重扫且迁移/重试一致；保持直接下载覆盖、old直接重下不移动、点数字档移动（含old）既定行为。jfif为历史浏览器X源下载，此轮不额外适配。",
        "LAT-NAMING（最新裁决）";
    lat_gate, "EA-LAT-GATE", "B12",
        "AGENTS.md §6–7；pending-user-requirements-20261219.md 维护项 06-04",
        "收口门禁（AGENTS §6–7）：每项有效独立义务有可运行证据；Node 0 fail、代码20KB 0超限、原件/四校验器 PASS、五项最高要求同时满足、构建与真实桌面实机验收通过；未验收不得销账或宣称交付。",
        "LAT-GATE（最新裁决）";
    lat_acct_03, "EA-LAT-ACCT-03", "B03",
        "pending-user-requirements-20261219.md；report-group-phase2-latest-name-account-rulings-inventory.md §5.3",
        "账号写成功后的回执使用实际更新后的主名，不能使用写前面板缓存名；不滚动、不遮挡、不强制定位，定位不可见如实提示；读取失败不得显示旧名假成功，应使用写响应权威名或明确提示已保存但读取失败。",
        "LAT-ACCT-03（用户 2026-12-19 最新裁决）；报告 §5.3";
}
