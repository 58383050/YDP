# 终局第二段整改 r1

候选基线 619aef7。执行席自测，未提交。

## R-14 与浏览器

裁决见 artifacts/B12/rulings.md:311-313。图片与标签共用 DISPLAY_ORDER（Y>P>D），名称维 Y>D>P。db.js:54 初始化、priority.js:16-29 读取与 :65-75 调序校验使用同一来源。旧库固定项按序读取，保留新来源插位，不迁移旧库。定向红态 22 项中 12 失败，整改后 22 通过。原始输出见同目录 stage2-rem-r1-red.log 与 stage2-rem-r1-green.log。

隔离 Vite 构建后使用系统 Chrome、默认视口、单 worker、自有回环地址和临时 SQLite。四份 settings 文件全跑，另跑 row-state.spec.js:100 及 sup-13-restart-search-empty.spec.js:82，共 23/23，退出 0。stage2-rem-r1-browser.json 与 .log 对应最终运行。初次隔离副本缺少 node_modules 联接，SUP-13 启动失败，补齐依赖联接后重跑。G128 行内报错提示按现行文本断言，继续验证 hash 不变、任务跳转与选中状态。以下行号均含表头。

| CSV | seq | 实测位置 |
|---|---|---|
|77|76|tests/unit/platform/76-new-source-tail.test.mjs:22/29/47，priority.test.js:81|
|515、516|514、515|tests/integration/settings/514-source-priorities.test.mjs:7、515-save-takes-effect.test.mjs:13|
|85|84|tests/e2e/settings/84-preference-overlap.spec.js:177、84-preference-refresh.spec.js:26/75/101/115/215|
|517、535|516、534|tests/e2e/settings/516-priority-input.spec.js:3、515-priority-save.spec.js:3|

## 矩阵与批次账

矩阵 SHA-256 为 95ce03d87bccccdfb9719eb76f3779095da47a34bccad4c08e59d5dd1c05414f。保留 536 条 G、19 条后发的 ID 与次序，553 已实现、2 不涉及。修订 136 行，134 条有 seq 的修订与对应 fill 的 loc、ev、status 比对差异为零。后发两条无独立 seq，按排期和矩阵记账。后发 19 行均有通过关联，ledger/SCHEDULE.md §6 补勾其中 9 项。

| F-01 矩阵行 | seq | 现行位置 | 用例 |
|---|---|---|---|
|50|49|src/server/platform/network-health.js:15-40|tests/integration/platform/49-network-self-heal.test.mjs:31/50|
|73|72|src/server/identity/names.js:152-168|tests/unit/b03/72-alias-entry.test.mjs:26/46/62/81/98|
|192|191|src/web/shell/exception-notice.js:10-26|tests/unit/b03/191-new-artist-count.test.mjs:19/33/48、195-click-locate-new.test.mjs:192/226|
|469|468|src/web/artist-panel/OtherSourcesPopover.vue:53-69|tests/unit/b03/468-popover-float-up.test.mjs:22，上翻与固定定位。467 只证限高|

审核的 99 行待定位与其余差异一并核对。21 行简称按 matrix-evidence-r1-source-corrections.json 的文件和符号定位。CSV:136、212 另改到 135-source-progress.test.js:29 和 219-pixiv-kpi.test.js:33/54。SUP-13 的浏览器用例从 :82 开始，REQ-D019-1 的 1066-static-version-selection.test.js 对应 :11/23/42/73。G269、270、279、280 的工序裁决仍以 m6-closeout.md 为据，新增的是对应交付物实测。G131、132 保留 V5 不涉及。

修正 gap_scan.py 的文件末行计数，同时检查实现、证据及斜线分隔的多处引用。使用 `python -B artifacts/closing-final/gap_scan.py artifacts/closing-final/stage2-rem-r1-scan.json` 保留原报告。扫描 555 行，路径缺失、越界、无证据均为 0。stage2-rem-r1-linked.csv 按矩阵行列出声明行、Node 原始事件行号或 Playwright spec ID。先按文件与声明行、用例范围或原具名用例定位，再以新运行结果替换同用例历史结果，跳过项不作通过。核对 1869 个测试引用，行内去重后 1760 次通过关联，未定位和失败关联均为 0。跨行复用不按独立测试计数。30 行含本轮运行，其他行沿用 matrix-evidence-r1 的 Node 与浏览器原始通过记录。关联仅说明运行结果，义务段完整性留独立审核。

## 保留事项

G266（253）按 s04-history-review-r2.md:33 及同库重启实测登记技术交付，整体验收仍待独立复检。旧 exec-report.md 和 gap-scan-final.md 属早期版本。B12 842、958 保留待依赖 @B02，待验分支改指 registry.js:81-82，未访问 K 实站，未判 403 已解决。B02 1036、1091 据运行证据回填，1072 仍保留未实现，只有本轮等待与换源测试不能判定原字节和命名全链。

## 自测与门禁

- 清除本次测试进程的 HTTP_PROXY、HTTPS_PROXY、ALL_PROXY 后，按 stage2-rem-r1-final-node-files.json 的 42 个文件运行 `node --test --test-concurrency=1 --test-reporter=./artifacts/closing-final/matrix-evidence-r1-node-reporter.mjs <文件列表>`。stage2-rem-r1-final-node.ndjson 末条为 134 tests / 133 pass / 0 fail / 1 skipped，退出 0。第 164 条是 port-qualification.test.js:204 原有的监听环境跳过，未用作成功证据。浏览器命令参数、文件和逐项结果见 stage2-rem-r1-browser.json，23 passed。
- 额外扩大回归时，默认代理影响了 831、835、1066 等夹具。清代理后该段未再报错。两次全量尝试均停在 80-desktop-entry-jxl.test.mjs 前两例通过后的 npm 启动用例，未取得退出结果。不能据此宣布全仓通过。其余分组另跑 2384 项，2381 通过、1 跳过、2 条 seq 84 失败。原因是 84-commit-boundary.test.mjs:18 的插位颠倒 Y、P，修正后该文件已在上述 42 文件内通过。扩大回归日志见 stage2-rem-r1-suite.log、-clean.log、-rest.log。
- 十批逐一执行 `node tools/export-batch-table.mjs <批次>`。stage2-rem-r1-final-gates.log:81/88/97/106/115/124/133/142/151/160/169/178/253 记录 verify-batch-plan、verify-schedule、verify-batch-table（B02–B08、B10–B12）、verify-readers 全 PASS，ZERO-READER keys=2151。核查R275.py 对包校验 PASS_PACKAGE_CHECKS_ONLY。第 254–255 行全文件大于 20000 B 共 103 件（101 PNG、2 JSON），钩子代码后缀 CODE_COUNT=0。
- export-contract 生成 stage2-rem-r1-contract.json。文件名前缀索引没有 610、643、842、958、1036、1072、1091。610 由 works-metadata.test.js:57/86 与 priority.test.js:69 覆盖，643 见 sort-key.test.js:5，842/958 的未验保护见 adapters-registry.test.js:22/49，1036/1091 见 priority.test.js:22/41/51/63，1072 的本轮边界见 71-source-priority-no-preview-fallback-state.test.js:11/49。快照未命中不替代这些运行记录。

## 最高要求 2–5 自核

2. 默认值只负责三维固定子序列，删除这一职责则初始化、读序及校验失去共同输入。解析器接口与装配方向不变，未增加继承、模块级可变状态或生产导出。832 夹具只为改名事务准备临时库，调用已导出登记及读序函数。
3. 产品只改既有默认值与相关注释，无覆写、旁路或事后迁移。486 保留 Y 原作断言，另用 P/D 验证争议消除后 P 恢复展示。
4. 未加产品校验或回退。扫描器核对矩阵中确实出现的行号及多段引用，换行符不再虚增末行。
5. 图片与标签使用同一冻结数组，名称单列。832 多份改名用例共用临时库夹具，保存时不再复制非目标维的字面次序。原审报告和原始失败记录均保留。

STAGE2_REM_R1: 定向验证通过，待独立复核。全仓运行未完成。
