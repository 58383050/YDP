- 口径：逐行读 `ledger/rules.jsonl` 原文，摘「保留／保持／不得删除／不取消／不改变」句；承接批与 seq 取自 `ledger/SCHEDULE.md` 与 `ledger/BATCH_PLAN.csv`；4/6/24/57 的保留载体在本批（4=BlacklistModal，24/57=696），不另判跨批。
- 运行：浏览器用例从 `$env:TEMP\pwrun-sweep2` 运行（testDir 指向仓库 `tests/e2e`，截图落临时目录）。A 组 7 passed (2.5m) exit 0（4/5/6/19/20/24/57）；B 组 4 passed (7.9s) exit 0（108/110、130/1014、106/991、464）；C 组 2 passed (4.7s) exit 0（128/1012、521）；D 组 1 passed (7.3s) exit 0（112/113/997/998）；E 组 3 passed (6.6s) exit 0（41/1040/seq 6）；Node 11 passed exit 0（filter/external-links/routes 696）。
- 汇总：13 行＝已实现 3（4、24、57）／待依赖 10（6、19、20、5、106、110、112、130、464、521）／未实现 0；二审 r6 F-01—F-04 的 20、130、110、464、5 全部保持，新增 6、19、106、112、521 的同型跨批缺口。
- 4 的复制=导出多行文本、导入=服务端 importBlacklist，均生产实装；24/57 的 GM-114 即本批 696，探到 explorer /select，e2e 的本地文件行由夹具种入、实际下载供数属 @B06，不另立依赖。
- 106、112 原文的「3px 左隐藏导航」已被 G136（seq 110）取消，不判保留；其余保留段照原文。F13/G111 宿主与下载页、数据管理页确无生产落点（`src/web/App.vue:10-21` 内容槽仅 home/review/dashboard/platform/misc-search）。
- depends 均落到具体承接 seq：@B02-02（604/609/610/611）、@B06-01（708/712/716/717）、@B06-04（744）、@B07-01（762/779）、@B08（105/1053/1103）、@B12-01（830）；无 @Bxx? 待查项。
- 只读偏差：首次两轮浏览器尝试误从仓库根启动，刷新了 5 张既有未跟踪截图（其中 4 张经哈希比对与临时复跑字节一致，01-521 已用通过态暗色图恢复）并新增 7 张（已移至 `$env:TEMP\sweep2-quarantine`）；`src/`、`tests/`、`ledger/`、`fill.json`、`rule-table.md` 均未改。
M6_SWEEP2: DONE 13 IMPL 3 DEP 10 UNIMPL 0
