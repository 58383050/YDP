FIRST_REVIEW_FULL: FAIL/1

# B06 M1 施工一审 r23（全量）

## 0 派单越界检查

逐项核对派单：五项判据原文在正文开头完整出现；「同意保留既有旧命名」是事实口径（用户 2026-11-25 确认）而非预下合规结论；`SEQ=708-739,1030,1031,1066,1070` 与共用清单覆盖一致；`MUTATE=artifacts/B06/review/**` 只开放本席报告；报告首末行、轮次、唯一路径均明确。派单要求「全文执行」共用清单，未把引用当豁免；未给出施工步骤；全量一审口径与 2026-11-24 裁定一致。

`派单越界检查：无`。

本席取证根目录：`D:/tmp/b06-m1/first-r23/`。全量 `node --test --test-reporter=tap`（命令＋实际输出）：`node --test --test-reporter=tap` → `# tests 1703 / # pass 1702 / # fail 0 / # skipped 1`，退出 0；原始 TAP `D:/tmp/b06-m1/first-r23/node-test.tap.txt`。体积检查按 `.git/hooks/pre-commit` 扩展名集合重跑：`HOOK_EXT_COUNT=0`；另按「全部文件 >20KB」观察为 2 件，均为数据文件 `src/server/pinyin-table.json`、`src/server/tag-cn.json`，不在钩子扩展名集合内。四校验器：`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B06`、`PASS ZERO-READER keys=1367`，均退出 0；原文见同目录四日志。以下不再以全量测试代替任何清单要求的定向取证。

## 1 Q3-1 seq 721 同页无内容键换版

判：成立（绿），红态反例可复现。

红：`node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-1-721-same-path-keyless.test.mjs` → `not ok 1 - Q3-1 / 721 / P 双无键换版：第二次请求不得 local_complete`、`# pass 0 / # fail 1`、exit 1。原始输出 `D:/tmp/b06-m1/first-r23/red-q3-1-721-same-path-keyless.tap.txt`。

绿：`$env:B06_PROBE_ROOT="D:/program files/tools/codeg-YDP"; node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-1-721-same-path-keyless.test.mjs` → `# Q3_1 {"versions":[{"id":1,"content_key":null},{"id":2,"content_key":null}],"first":1,"second":{"created":true,"id":2},"firstVersionId":1,"secondVersionId":2,"taskCount":2,"files":["画师甲/910 p0 画师甲.jpg|present=1","画师甲/910 p0 画师甲-1.jpg|present=1"],"onDisk":["910 p0 画师甲-1.jpg","910 p0 画师甲.jpg"],"secondBytes":"q3-1-p-original-v2"}`；`ok 1`、`# pass 1 / # fail 0`、exit 0。原始输出 `D:/tmp/b06-m1/first-r23/green-q3-1-721-same-path-keyless.tap.txt`。第二任务独立创建、两任务两文件，第二任务字节为新版。

## 2 Q3-2 seq 726 GM-207 双义务

判：两段分别成立（绿），红态后段不成立、前段已绿。

红：`node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-2-726-gm207-version-obligations.test.mjs` → `not ok 1 - Q3-2a / 726 GM-207 后段：P 双无键换版后旧档不得冒充当前版`、`ok 2 - Q3-2b / 726 GM-207 前段：等键跨站仍共享已下载状态`、`# pass 1 / # fail 1`、exit 1。原始输出 `red-q3-2-726-gm207-version-obligations.tap.txt`。

绿（后段）：`# Q3_2A {"versions":[1,2],"oldBytesOnDisk":"q3-2-old-original","card":{"downloadState":"not_downloaded","present":null,"owned":null,"relPath":"画师甲/910 p0 画师甲.jpg"},"preview":null,"reveal":null}`；旧字节在盘但卡片不报已下载，预览与定位为空。绿（前段）：`# Q3_2B {"sharedBytesOnDisk":"q3-2-shared","card":{"downloadState":"downloaded","present":1,"relPath":null},"preview":"画师甲/302 画师甲.jpg","reveal":"画师甲/302 画师甲.jpg"}`；`ok 1`、`ok 2`、`# pass 2 / # fail 0`、exit 0。原始输出 `green-q3-2-726-gm207-version-obligations.tap.txt`。前段借字节不借本卡路径，后段不把旧档冒充当前版，分别有判格。

## 3 Q3-3 seq 728 在办任务换版

判：成立（绿），红态反例可复现。

红：`node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-3-728-inflight-keyless.test.mjs` → `not ok 1 - Q3-3 / 728 / P 双无键在办：新版必须获得独立任务`、`# pass 0 / # fail 1`、exit 1。

绿：`# Q3_3 {"first":1,"second":{"created":true,"id":2},"firstVersionId":1,"secondVersionId":2}`；`# Q3_3_AFTER {"taskCount":2,"onDisk":["910 p0 画师甲-1.jpg","910 p0 画师甲.jpg"],"bytesByPath":{"画师甲/910 p0 画师甲-1.jpg":"q3-3-p-original-v2","画师甲/910 p0 画师甲.jpg":"q3-3-p-original-v1"}}`；`ok 1`、`# pass 1 / # fail 0`、exit 0。回执为 `created=true`、无 `task_exists`，任务 id 1→2；两文件分别承载 v1/v2 字节。原始输出 `D:/tmp/b06-m1/first-r23/green-q3-3-728-inflight-keyless.tap.txt`。

## 4 Q3-4 seq 735 本地完成计数

判：成立（绿），红态反例可复现。

红：`node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-4-735-local-complete-counts.test.mjs` → `not ok 1 - Q3-4 / 735 / 已准入双无键新版：任务数与在盘文件数各 2`、`# pass 0 / # fail 1`、exit 1。

绿：`# Q3_4_ADMIT {"result":"versioned","workId":1,"workSourceId":1,"versionIds":[2]}`；`# Q3_4 {"second":{"created":true,"id":2},"taskCount":2,"onDisk":["910 p0 画师甲-1.jpg","910 p0 画师甲.jpg"],"files":["画师甲/910 p0 画师甲.jpg|present=1","画师甲/910 p0 画师甲-1.jpg|present=1"]}`；`ok 1`、`# pass 1 / # fail 0`、exit 0。实际数字为 `taskCount=2`、`onDisk.length=2`。原始输出 `D:/tmp/b06-m1/first-r23/green-q3-4-735-local-complete-counts.tap.txt`。

## 5 Q3-5 seq 736 版本事实读端对账

判：成立（绿），红态反例可复现。

红：`node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-5-736-read-end-bytes.test.mjs` → `not ok 1 - Q3-5 / 736 / 已准入新版而本地只有旧原图：三消费者字节对账`、`# pass 0 / # fail 1`、exit 1。

绿：`# Q3_5_ADMIT {"result":"versioned","workId":1,"workSourceId":1,"versionIds":[2]}`；`# Q3_5 {"card":{"downloadState":"not_downloaded","present":null,"owned":null,"relPath":"画师甲/910 p0 画师甲.jpg"},"preview":null,"previewBytes":null,"reveal":null,"revealBytes":null,"v1":"q3-5-p-original-1800x800","v2":"q3-5-p-original-2000x900"}`；`ok 1`、`# pass 1 / # fail 0`、exit 0。卡片下载态为未下载、预览路径与字节为空、定位路径与字节为空；当前版未下载时不回退旧版。原始输出 `D:/tmp/b06-m1/first-r23/green-q3-5-736-read-end-bytes.tap.txt`。未改动处算点/落库/读面由 736 定向用例的同源断言覆盖，见 §7。

## 6 Q3-6 公开面 recovery/stop

判：成立（绿），红态反例可复现。

红：`node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-6-public-surface-recovery-stop.test.mjs` → `not ok 1 - Q3-6 / 公开面 / recovery 与 stop 不得只由测试消费`、`# pass 0 / # fail 1`、exit 1。

绿：`# Q3_6 {"verdict":[{"object":"waterfallDomain","key":"recovery","present":false,"prodReaders":0,"testReaders":1,"verdict":"ABSENT"},{"object":"downloadDomain","key":"stop","present":false,"prodReaders":0,"testReaders":0,"verdict":"ABSENT"}],"prodHits":[],"testHits":[{"file":"D:\\\\program files\\\\tools\\\\codeg-YDP\\\\tests\\\\unit\\\\waterfall\\\\756-recovery-fact-boundary.test.js","line":20,"object":"waterfallDomain","key":"recovery"}]}`；`ok 1`、`# pass 1 / # fail 0`、exit 0。两键均不在返回对象上；对象级读者已按接收者名分列，未按属性名跨对象汇总。原始输出 `D:/tmp/b06-m1/first-r23/green-q3-6-public-surface-recovery-stop.tap.txt`。

## 7 R14-1 36 行逐行证据

判：成立（36/36 自洽）。

`node D:/tmp/b06-m1/first-r23/row-fill-check2.js` → `ROWS=36 FILLROWS=36 BAD=0`；逐行对 `id/loc/ev/status/depends` 与 CSV 全字段比对，并检查每个 `loc` 文件存在、行号非空、每个 `ev` 文件存在。原始输出 `row-fill-check2.txt`。

本席用 Node 从 CSV 直接去重得到 69 个测试文件，实跑 `node --test --test-reporter=tap @tests` → `# tests 120 / # pass 120 / # fail 0 / # skipped 0`、exit 0；原始输出 `rows-evidence2.tap.txt`。这 120 条是 36 行账目声明证据命令的实际输出，不以全量 1703 条替代。典型逐行摘录（表格每行均有同一集合中的专属用例，命令输出见 TAP）：

| seq | 状态成立 | `loc` 回读代码片段（摘录） | `ev` 实跑输出摘录 |
|---|---|---|---|
| 708 | 待依赖 @B06-M2 | `src/server/download/service.js:191` 卡片载荷建任务；服务端已接，前端 UI 归 M2 | `ok 12 - 708 卡片载荷直建任务，Y 站命名取 sourcePid 而非内部 workId` |
| 709 | 已实现 | `src/server/download/admission.js:19` 准入单页单位 | `ok 79 - 709 相似簇请求只落选中成员，其余簇成员不建立任务` |
| 710 | 已实现 | `src/server/download/service.js:87` 本地完成校验 | `ok 80 - 710 本地同作品同页完整文件存在则跳过建任务，已下载状态不变` |
| 711 | 已实现 | `src/server/download/repository.js:71` 页索引落任务行 | `ok 81 - 711 多页作品只落被点页，其他页不建任务` |
| 712 | 已实现 | `src/server/download/routes.js:10` 单张请求入口 | `ok 82 - 712 批量请求被拒绝且不落任何任务，单张请求仍可用` |
| 713 | 已实现 | `src/server/download/runner.js:22` 并发泵 | `ok 83 - 713 进行中仍可建第二个独立任务，两条同时运行` |
| 714 | 已实现 | `src/server/download/runner.js:43` 失败重试 | `ok 84 - 714 失败自动重试且无暂停/取消公开面` |
| 715 | 已实现 | `src/server/download/repository.js:160` 恢复未完成 | `ok 85 - 715 重启后未完成（pending/running）任务自动恢复并完成` |
| 716 | 已实现 | `src/server/download/admission.js:22` 原格式准入 | `ok 86 - 716 落盘字节与来源一致、扩展名保持原格式，显式转换被拒` |
| 717 | 待依赖 @B06-M2 | `src/server/download/panel.js:20/29` 服务端读面成立 | `ok 87 - 717 进度面板带角标、可展开，失败任务保留并自动重试` |
| 718 | 待依赖 @B06-M2 | `src/server/download/panel.js:21`、`repository.js:168` 本次历史分账 | `ok 88 - 718 完成后移出运行面板、本次运行历史可见，重启后面板不续列但管理历史仍在` |
| 719 | 已实现 | `src/server/library/removal.js:20` 移除接线 | `ok 89 - 719 终止该画师未完成任务，其他画师不受影响，已成任务不落历史` |
| 720 | 已实现 | `src/server/download/size-admission.js:32` 实得尺寸准入 | `ok 92 - 720 宽高同时达到 1700x770 才完成并原字节落盘` |
| 721 | 已实现 | `src/server/download/service.js:87` 真实完整判定 | `ok 25 - 721 无内容键换版：旧版在盘不得触发 local_complete，新版本落盘归新版本行` |
| 722 | 已实现 | `src/server/download/admission.js:41` 无损坏处理分支 | `ok 96 - 722 损坏本地原图不被自动检测/重下/修复，文件原样保留` |
| 723 | 已实现 | `src/server/download/service.js:248` 有效任务去重 | `ok 98 - 723 重复点击沿用同一任务；同作品不同页各自建任务` |
| 724 | 待依赖 @B06-M2 | `src/server/download/panel.js:29`、`read-model.js:5` 服务端读面成立 | `ok 100 - 724 下载进度只复用既有可展开面板，不复制第二套进度控件或端点` |
| 725 | 已实现 | `src/server/download/runner.js:43` 仅自动重试 | `ok 101 - 725 失败后仅由既有自动重试机制再次执行，无立即重试人工入口` |
| 726 | 已实现 | `src/server/library/repository.js:70`、`scanner.js:54` 共享/版本分别管理 | `ok 102 - 726 同画师跨平台内容键一致时共享已下载状态`；`ok 103 - 726 同作品同页的不同内容版本分别管理，不因视觉相似共享状态` |
| 727 | 已实现 | `src/server/waterfall/repository.js:111` 既有筛选边界 | `ok 105 - 727 无单图忽略/不感兴趣独立功能，既有下载状态与 DPY 筛选不变` |
| 728 | 已实现 | `src/server/download/repository.js:82` 内容身份去重 | `ok 108 - 728 同一图片已在队列时不重复建任务，沿用原任务` |
| 729 | 已实现 | `src/server/download/repository.js:160` 成功不动 | `ok 110 - 729 重启保留成功文件，仅恢复未完成任务` |
| 730 | 已实现 | `src/server/download/writer.js:17` 整份覆盖写 | `ok 111 - 730 失败后重试从头取整份并覆盖残留，成功后不再重下` |
| 731 | 已实现 | `src/server/download/repository.js:112` 留队重试 | `ok 112 - 731 断网期间不空转、任务留队，恢复后自动完成` |
| 732 | 待依赖 @B06-M2 | `src/server/download/service.js:265` 同步回执 | `ok 113 - 732 取件未结束时请求已返回，后台继续且可在任意时刻查进度` |
| 733 | 待依赖 @B06-M2 | `src/server/download/panel.js:21/29` 持久历史 | `ok 114 - 733 下载与失败保持可见，成功进可展开历史且不删文件，重启只清面板历史` |
| 734 | 已实现 | `src/server/download/runner.js:22/43` FIFO＋无限重试 | `ok 116 - 734 已发任务失败后不限次数自动重试，任务行只有一条` |
| 735 | 已实现 | `src/server/download/service.js:87/139` 本地完成计数 | `ok 117 - 735 目标路径已有完整文件时跳过，不重下、不复制、不替换`；Q3-4 数字见 §4 |
| 736 | 已实现 | `src/server/waterfall/repository.js:111/123/145` 当前版选择点 | `ok 44 - 736 同页两版并存：卡片路径、下载态、定位同指当前版`；字节对账见 §5 |
| 737 | 已实现 | `src/server/download/routes.js:10` 无暂停取消 | `ok 119 - 737 无暂停取消入口；重启恢复未完成任务；失败自动重试；已完成不重下` |
| 738 | 待依赖 @B06-M2 | `src/server/library/presence.js:22` 删除事实；点击归 M2 | `ok 45 - 738 外部删除当前版：卡片出「已删除」，重下入口仍能定位当前版` |
| 739 | 待依赖 @B06-M2 | `src/server/download/repository.js:160` run_epoch 过滤；UI 归 M2 | `ok 120 - 739 面板历史仅本次运行；重启恢复任务成功后计入本次历史，持久记录与文件不动` |
| 1030 | 已实现 | `src/server/download/naming.js:15`、`library/naming.js:30/82/149` 三站命名与解析 | `ok 49 - 1030 三站文件名独立规则：P 带页段、Y 无页段、D 保留 D_ 前缀`；`ok 50 - 1030 Y 站命名输出 yande.re <yid> <tags...>.<ext>` |
| 1031 | 已实现 | `src/server/download/runner.js:43` 无限重试 | `ok 60 - 1031 失败无限自动重试，成功后不重下，且无暂停取消入口` |
| 1066 | 已实现 | `src/server/download/source-selection.js:35/59` 小版选择；迁移 026 承诺尺寸 | `ok 61 - 1066 32MiB 是同尺寸小版触发阈值，不是下载上限`；`ok 6 - 1066 替代版证伪回落不得覆写另一版本的已完成文件` |
| 1070 | 已实现 | `src/server/download/repository.js:160`、`runner.js:64` 恢复未完成 | `ok 74 - 1070 未完成与失败任务重启后恢复，已完成不重下，且无暂停取消入口` |

待依赖行均带 `@B06-M2` 且依赖点落在前端 UI；`BAD=0` 已核两账一致，无散文顶替。

## 8 R14-2 I1 改动完备性

判：成立。

`node D:/tmp/b06-m1/i1-check.cjs artifacts/B06/m1/report-b06-m1-fix-t8.md` → `actual=114 / declared=114 / undeclared=0 / extra_declared=0 / size_mismatch=0 / uncovered_hunks=0 / no_iso=2 (两账) / RESULT: PASS`，exit 0。原始输出 `I1.txt`。`no_iso` 仅指两账无 r9 隔离树对照，申报中已按全量覆盖；不构成未申报字节差异。候选体指纹本席实算 `FILE=843 BYTES=4814633 SHA=68dd…611f`，范围含 `src/**`、`tests/**`、两账，与施工申报的 `FILE=841` 口径差异来自指纹脚本是否计入两账；I1 以 `src/**/tests/**` 加两账为界，结果 PASS。

## 9 R14-3 I2 原 FAIL 红转绿复现

判：成立（原阻断项均本席跑绿；A4/R4-3/N3 的覆盖缺口按清单允许的映射取证）。

原标签 TAP（`D:/tmp/b06-m1/review-r20/`，本席逐文件回读）：A1 1/0、A2 5/0、A3 3/0、A5 6/0；R4-1 1/0、R4-2 11/0；N1 2/0、N2/N3 合并 3/0；K1 8/0、K2 135/0、K3 14/0、K4 8/0、K5 3/0。A4 同型＝§4 的 Q3-4 绿；R4-3 映射＝`review-r17/i2-r4-3.txt` 实读 `src/server/platform/ui-pref-catalog.js` 唯一键与唯一 case；N3 映射＝`i2-N2N3.tap` 内 `ok 3 - 683 页身份失效：卡片三输出一起失效，准入页身份照常出料`。以上标签无独立 TAP 的事实如实记录，不冒充独立标签。

696 定位关联：`$env:B06_PROBE_ROOT='D:/program files/tools/codeg-YDP'; node --test --test-reporter=tap D:/tmp/b06-second-r8/duplicate-reveal.mjs` → `# DUPLICATE_REVEAL={"sameKey":true,"relPath":"X/910 X-1.png","present":1,"state":"downloaded","previewPath":"X/910 X-1.png","target":"X/910 X-1.png","exists":true,"spawn":["explorer","/select,",true],"ok":true}`、`ok 1`、`# pass 1 / # fail 0`、exit 0（原始 `i2-duplicate-reveal.tap.txt`）。

仓储共灭：`node --test --test-reporter=tap D:/tmp/b06-second-r8/boundaries.mjs` → `select identity/recovery/candidate EXIT=0`、`recovery identity/recovery EXIT=0`、`angle angle/navigation EXIT=0`、`navigation angle/navigation EXIT=0`、四组 `RESTORED=true`，`ok 1`、`# pass 1 / # fail 0`、exit 0（原始 `i2-boundaries.tap.txt`）。`python -B D:/tmp/b06-m1/review-r13/history.py boundaries` 同时给出 r8 隔离红（如 `select identity # pass 1 # fail 5`）与当前候选绿，证明脚本非写死。

T8 新增整改：`node --test --test-reporter=tap tests/integration/library/1030-y-rename-roundtrip.test.js` → 1/0；`node --test --test-reporter=tap tests/integration/download/1066-fallback-path-collision.test.js tests/integration/download/1066-fallback-occupied-library.test.js` → 2/0。生产面消费端 `node --test --test-reporter=tap D:/tmp/b06-m1/review-r13/service-consumed-surface.test.mjs` → `# R13_ASSEMBLY {"keys":["abortForArtist","requestCard","start"],"final":"aborted"}`、1/0。

## 10 R14-4 I3 消费端反证

判：成立（消费端不破），但见 §12 的独立新面问题。

本席 `rg` 实扫（`module-structure.txt`）：`service.js` 直接 import 方 6（含 `download/domain.js:4`、两集成夹具、两单测夹具）；`runner.js` 由 `service.js:10` 注入并调用；`library/naming.js` 具名出口被 `download/naming.js`、`occupancy.js`、`scanner.js`、`renamer.js`、`waterfall/repository.js` 等逐名消费；`page-dates.js` 由 `waterfall/domain.js:15/48` 真实装配；`platform/works/versions.js` 由 `download/domain.js:14`、`waterfall/page-identity.js:6`、`waterfall/repository.js:13` 等消费。全量测试 0 fail 与 36 行 120/120 说明这些直接读者的断言未破。跨层对账：算点 `versions.js#latestVersionRows/versionFacts`、落库 `download/repository.js` 任务行、事件/读面 `download/panel.js` 与 `waterfall/repository.js` 均由 §5/§7 用例同事实验证，无两套判定。

## 11 R14-5 I4 联动反证

判：成立。

Q3-1/Q3-3 在同一业务事实上分别核新任务创建与两文件字节，Q3-2 分列等键跨站共享与无键版本分别管理，Q3-4 给出任务数/文件数，Q3-5 同时核卡片态、预览路径字节、定位路径字节。§7 的 736/710/738/1030 定向用例覆盖未改动路径：内容键算法（`728-content-key-algorithm.test.js`）、展示行选择（`736-selection-parity.test.js`）、下载态（`736-download-state.test.js`）、本地定位（预览/重下 `736-current-version-preview-only.test.js`、`588-redownload-triggers.test.js`）在同一当前版事实上同向。未发现改动处与未改动处两套判定。

## 12 R14-6 模块化四子条

判：FAIL/1（其余三子条成立）。

- **依赖接口不依赖实现**：成立。具名 import/注入函数边界，`module-structure.txt` 的调用方清单未发现深引用内部路径或读写对方内部字段。
- **单一职责**：成立（审核席逐模块判）。`download/naming.js` 移走「按平台构造下载文件名」后，`downloadFileName/withExtension/withFreeName/extensionOfUrl` 一起失效；`library/naming.js` 移走「本地文件名文法与改名解析」后，构造、解析、去重、改名一起失效；`scanner.js` 移走「扫描入库」后只导出 `createScanner` 失效；`page-dates.js` 移走「准入页日期投影」后 `createPageDates` 与其唯一装配失效；`service.js` 移走「下载请求编排与任务落库」后 `requestCard/start/abortForArtist` 一起失效；`runner.js` 移走「执行循环」后导出失效。
- **组合优先于继承**：成立。本席实扫 `rg -n '\bextends\b' src tests` 仅 `src/server/library/rename-undo.js:6:export class UndoFailure extends Error` 与 `tests/unit/web/exit-flow.test.js:51:class CountingSource extends FakeEventSource`，均为存量、非本轮新增；本轮新增模块无 `extends`。
- **状态纪律**：成立。`rg -n '@state-holder' src` 给出 4 处登记（main.js:52 组合根槽、artist-focus.js:4、rotation-model.js:15、tag-cn.js:8），本轮新增模块 `occupancy.js`、`page-dates.js`、`download/naming.js` 均为纯函数/工厂，无模块级可变状态；`runner.js` 的 `active/started` 属既有工厂闭包状态，未新增全局可变状态。
- **阻断 B06-01（最高要求 4／5、R14-8 同因）**：`src/server/download/occupancy.js:5` 导出 `freeNameOf`，本席实扫 `rg -n 'freeNameOf|occupancy' src tests` 只得该文件自身 1 行；`module-structure.txt` 显示 `IMPORTERS=0`。施工申报 `report-b06-m1-fix-t8.md:5/20/47` 明确宣告 R13-B 的唯一权威是 `service.js#targetPathFor`，实际占用逻辑在 `service.js:113-142`（`takenNamesOf` + `targetPathFor`）并由 `runner.js:13,48` 消费；`occupancy.js` 只是同一事实的第二份纯函数表示，既无生产读者也无测试读者。删除自检：删掉该文件不影响任一探针或测试（无读者），而 `service.js#targetPathFor` 仍独自承担权威；这正说明它不是根因修复的组成部分，而是无主公开面/重复表示。按最高要求 4「不放无调用方的公开面」与最高要求 5「同一事实不得在多处重复表示」判 FAIL。该问题独立、唯一，不牵连已验证的 36 行功能结果。

## 13 R14-7 根因归并

判：本轮全部 FAIL 归 1 条根因。

**根因 B06-01（唯一权威＝有实际读者的单一表示）**：缺「新增占用算法必须接到唯一权威上」的收口核对。受影响：`src/server/download/occupancy.js:5`（零读者导出）；申报位置 `report-b06-m1-fix-t8.md:5/20/47/69`；影响判据 R14-6（状态纪律四子条中的依赖/单一职责边界延伸）、R14-8（禁止无主判定与重复表示）。删除自检：拿掉 `occupancy.js` 后，Q3-1/Q3-3/Q3-4/Q3-5、r13 回落探针、36 行 120/120 全绿不变，说明它既不是功能根因也不能修复任何症状；保留它则同一路径占用事实有两份代码表示。本轮其余申报根因（R13-B/Y/S、R12-C）均有真实读者与红→绿删除自检，按事实层判已闭环；本条不是对施工改法的建议，只登记唯一权威缺口。

本席不读取先前审核结论用于免验；上述 r13/r20/r17/boundaries 文件只作为本席自己重跑命令的历史红对照与标签映射来源，不作为 PASS 继承。

## 14 R14-8 禁止补丁套补丁／无主判定

判：FAIL/1（同 B06-01，不重复计数）。

同一业务事实「目标路径占用」在 `service.js:113-142` 与 `occupancy.js:5-21` 各有代码实现；前者有真实读者且经 1066/Q3 探针验证，后者零调用。后者不是覆写链或兼容层，但是无主公开面、重复表示，违反最高要求 4/5。其余可得分支均有调用方：Q3-6 确认 `recovery/stop` 不在生产返回对象；`libraryRepo.listAllFiles?.()` 兼容既有可选仓储导出，`service.js:128` 与 `presence.js:22/repair.js:84/routes.js:67` 有真实读者；`service.js` 生产返回面仅 `requestCard/start/abortForArtist`，`onRunner/onRequest` 仅测试注入。未见不可达分支与为以后可能预留的回退。

**结论**：六条 Q3、36 行证据、I1、I2、I3、I4、三子条及公共 gate 全部有本席独立取证且通过；唯一阻断为 `occupancy.js` 零调用公开面/重复表示。按共用清单与派单「任一条 FAIL 即 FAIL」判一审全量 FAIL/1。

B06_M1_BUILD_REVIEW_FIRST_R23: PASS 14 / FAIL 1
