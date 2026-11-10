# B03 fillback-r1：M1/M2/M3 账目回填报告（2026-11-08）

范围：仅证据回填，不改产品代码、不改测试、不改构造方案。

## 1. 结论

- 回填 seq 数：104（M1 33 + M2 29 + M3 42）
- 已实现 100 / 未实现 4（552 移交 M4；555、558、564 UI 展示面随 M5，按方案 §8 M1 出口登记如实处理）
- 勾选表：B03 的 126 行 G-CAND 中填 47 行（状态「已实现/已验收」），保持默认 79 行（M4 28 行、M5/M6 51 行）
- 全量测试：`node --test`（unit+integration）276 pass / 0 fail；Playwright E2E 21 passed。输出：`artifacts/B03/fillback-r1-test.log`
- CSV 自检：556 行不变；47 个填写行的其余列与源件逐列一致；19 行后发裁决未被本任务改动（REQ-D019-2/3 在本任务之前已填，本任务未触碰）

## 2. 104 条逐条表（seq｜规则ID｜实现位置｜证据｜判定）

| seq | 规则ID | 实现位置 | 证据 | 判定 |
|---:|---|---|---|---|
| 11 | G-CAND-15 | src/server/db/migrations/001_identity.sql:2（artist 表字段清单；核验无私人备注字段） | tests/integration/identity/schema-negative.test.js:43 '11 画师与作品实体均无独立私人备注可写字段，无旁路写入与入口'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 12 | G-CAND-16 | src/server/db/migrations/001_identity.sql:48 | tests/integration/identity/schema-negative.test.js:56 '12 无分组表与重点关注标记，且列表、单选、多选、筛选四项能力存在'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 56 | G-CAND-61 | src/server/db/migrations/001_identity.sql:2（artist 表字段清单；核验无代表作品/封面字段） | tests/integration/identity/routes.test.js:179 '56 列表与身份管理仍存在：listArtistPanel + 已存在 PATCH/GET 能力'（tests/ 内 seq 命名用例共 2 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 58 | G-CAND-63 | src/server/identity/conflicts.js:18 | tests/integration/identity/conflicts.test.js:15 '58 同平台同账号 ID 挂在多个画师时产生只读冲突提醒'（tests/ 内 seq 命名用例共 12 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 67 | G-CAND-73 | src/server/db/migrations/001_identity.sql:2（artist 表字段清单；核验无纯文本备注字段） | tests/integration/identity/schema-negative.test.js:106 '67 画师实体无人工纯文本备注字段，名称、别名、身份账号与来源证据仍在'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 72 | G-CAND-78 | src/server/identity/names.js:77 | tests/integration/identity/names.test.js:25 '72 别名证伪后退出检索与身份辅助判断，可撤销且原始记录留存'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 537 | GM-001 | src/server/identity/binding.js:103 | tests/integration/identity/binding.test.js:22 '537 人工绑定与自动结论并存时解析取人工，冲突只记录不丢弃'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 538 | GM-002 | src/server/identity/binding.js:125 | tests/integration/identity/binding.test.js:51 '538 自动识别重复运行不改写人工绑定，自动流程无解除/改写权限'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 539 | GM-003 | src/server/identity/binding.js:155 | tests/integration/identity/binding.test.js:65 '539 仅未绑定账号进入自动关联，强证据落库、弱证据不落库'（tests/ 内 seq 命名用例共 2 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 540 | GM-004 | src/server/identity/binding.js:155 | tests/integration/identity/binding.test.js:94 '540 强弱两路分流互斥，同一账号对不重复处理'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 541 | GM-005 | src/server/identity/names.js:21 | tests/integration/identity/names.test.js:15 '541 各平台名全部作为别名保留且可检索'（tests/ 内 seq 命名用例共 2 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 542 | GM-009 | src/server/identity/binding.js:208 | tests/integration/identity/binding.test.js:112 '542 解除后按剩余绑定重算画师身份状态，原始图片文件不动（作品归属重算移交 M4）'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 543 | GM-010 | src/server/identity/binding.js:18 | tests/integration/identity/binding.test.js:140 '543 已有人工绑定的账号改判给另一画师后，目标画师确认并纳管抓取'（tests/ 内 seq 命名用例共 2 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 544 | GM-011 | src/server/identity/repository.js:220 | tests/integration/identity/repository.test.js:33 '544 首次全量标记按账号维度建立，互不覆盖'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 545 | GM-027 | src/server/identity/repository.js:208 | tests/integration/identity/repository.test.js:47 '545 新画师首次收录即登记全量任务'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 546 | GM-065 | src/server/identity/repository.js:27 | tests/integration/identity/repository.test.js:60 '546 重新添加生成新画师记录，不复活旧记录'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 547 | GM-073 | src/server/identity/repository.js:27 | tests/integration/identity/repository.test.js:75 '547 待识别画师不进抓取集合，自动识别不改状态，人工确认后转正常'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 548 | GM-074 | src/server/identity/binding.js:168 | tests/integration/identity/binding.test.js:159 '548 弱证据只入候选不写绑定，人工确认后写绑定并留痕'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 549 | GM-075 | src/server/identity/binding.js:187 | tests/integration/identity/binding.test.js:175 '549 否认只清候选不自动建档，独立建档由用户选择触发'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 550 | GM-090 | src/server/identity/names.js:57 | tests/integration/identity/names.test.js:49 '550 当前名、曾用名与模糊三路检索，且检索不写绑定'（tests/ 内 seq 命名用例共 4 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 551 | GM-130 | src/server/identity/binding.js:2 | tests/integration/identity/repository.test.js:90 '551 同一画师同一平台多账号并存且统一管理'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 552 | GM-131 | src/server/attribution/ownership.js（未建；M1 出口移交 M4，见 artifacts/B03/evidence/m1-deferred.md §1/§4） | 回填核查(2026-11-08)：实现落点未建（M1 出口移交 M4）；<br>tests/ 无 552 命名用例，判未实现 | 未实现 |
| 553 | GM-132 | src/server/identity/binding.js:84；src/server/db/migrations/001_identity.sql:31 | tests/integration/identity/repository.test.js:103 '553 新增同平台账号补扫该账号全部历史，不受画师边界截断'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 554 | GM-168 | src/server/identity/repository.js:27 | tests/integration/identity/binding.test.js:193 '554 来源恢复后未确认前不放开抓取，识别失败保持待识别（识别流程移交 M5）'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 555 | GM-170 | src/server/identity/routes.js:2（服务端两入口已建；UI 展示面未建，随 M5） | 回填核查(2026-11-08)：服务端入口面已实现 tests/integration/identity/routes.test.js:40（绿）；<br>UI 展示面与入口枚举 E2E 未建随 M5（方案 §8 M1 出口登记），判未实现 | 未实现 |
| 556 | GM-213 | src/server/identity/repository.js:135 | tests/integration/identity/repository.test.js:119 '556 平台账号改名不改绑定，显示名按命名优先级重算且旧名保留'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 557 | GM-236 | src/server/identity/repository.js:135 | tests/integration/identity/repository.test.js:138 '557 永久注销只产生待确认提示，归档需用户确认且未确认期间保留绑定'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 558 | GM-237 | src/server/identity/repository.js:135（读模型已备；UI 展示面 RowStatus.vue 未建，随 M5） | 回填核查(2026-11-08)：服务端读模型已实现 tests/integration/identity/repository.test.js:156（绿）；<br>UI 展示面未建随 M5，判未实现 | 未实现 |
| 559 | GM-238 | src/server/identity/repository.js:135 | tests/integration/identity/repository.test.js:169 '559 恢复后自动取消归档、回到原画师、纳入抓取且不新建身份'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 561 | GM-240 | src/server/identity/binding.js:250 | tests/integration/identity/repository.test.js:187 '561 恢复按有效账号数重算画师状态并重置账号级全量标记'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 562 | GM-243 | src/server/identity/names.js:5 | tests/unit/identity/names.test.js:13 '562 YWiki 最新画师名第一优先，无记录时回退 541 的 Y>D>P'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 563 | GM-294 | src/server/identity/names.js:33 | tests/integration/identity/names.test.js:74 '563 旧名命中同一画师并显示当前名，不重复建档'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 564 | GM-295 | src/server/identity/names.js:87（数据面已建；UI 展示面 ArtistRow.vue 未建，随 M5） | 回填核查(2026-11-08)：服务端数据面已实现 tests/integration/identity/names.test.js:87（绿）；<br>UI 展示面未建随 M5，判未实现 | 未实现 |
| 565 | GM-006 | src/server/library/renamer.js:271 | tests/integration/library/renamer-core.test.js:9 '565 同一画师多文件夹可安全合并，保留不同图片及原始编号/页码/格式，失败注入不丢图'（tests/ 内 seq 命名用例共 3 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 566 | GM-007 | src/server/library/naming.js:81 | tests/unit/library/naming.test.js:31 '566 文件名含旧名或已知旧别名时更新为标准名；<br>无画师名则追加'（tests/ 内 seq 命名用例共 2 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 567 | GM-008 | src/server/library/renamer.js:137 | tests/integration/library/renamer-core.test.js:85 '567 自动标准名与既有文件夹名不同时执行安全重命名，允许覆盖人工命名'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 568 | GM-014 | src/server/db/migrations/001_identity.sql:48 | tests/integration/library/routes.test.js:13 '568 勾选/取消任一画师后抓取集合前后快照不变，未勾选画师仍在抓取'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 569 | GM-025 | src/server/library/presence.js:26 | tests/integration/library/presence.test.js:11 '569 本地文件缺失只标状态，作品记录与下载历史不动，不误判从未管理、不自动重下'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 570 | GM-061 | src/server/library/removal.js:26 | tests/integration/library/removal.test.js:18 '570 确认文件夹被移除后清除画师管理项与关联状态，不凭旧记录复活，范围限于该画师'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 571 | GM-062 | src/server/library/scanner.js:85 | tests/integration/library/scanner.test.js:12 '571 新建画师文件夹被扫描发现并收录，初始勾选，身份未确认保持待识别不抓取'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 572 | GM-063 | src/server/library/scanner.js:39 | tests/integration/library/scanner.test.js:28 '572 文件名可解析且可靠匹配时标记为已拥有/已下载，匹配不确定不标记、不触发重下'（tests/ 内 seq 命名用例共 2 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 573 | GM-064 | src/server/library/scanner.js:33 | tests/integration/library/scanner.test.js:51 '573 归属不确定的本地图片不移动/不改名、不入瀑布流、可在人工核对清单被查看'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 574 | GM-079 | src/server/library/scanner.js:93 | tests/integration/library/scanner.test.js:70 '574 画师文件夹整体新增/移除持续同步，不把内部文件增删纳入本条判据'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 575 | GM-080 | src/server/library/scanner.js:1 | tests/integration/library/scanner.test.js:88 '575 内部文件增删在启动/手动刷新时扫描，不注册监听，结果更新已拥有/缺失标记'（tests/ 内 seq 命名用例共 2 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 576 | GM-142 | src/server/library/removal.js:1 | tests/integration/library/removal.test.js:54 '576 移除画师时其登记项被清理，不删除本地正式原图、不影响其他画师（缓存实现移交 B06）'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 577 | GM-143 | src/server/library/scanner.js:68 | tests/integration/library/scanner.test.js:111 '577 库路径暂时不可访问时冻结同步、不触发批量删除，恢复后正常同步'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 578 | GM-171 | src/server/library/path-config.js:71 | tests/integration/library/path-config.test.js:16 '578 图库迁移完成后关联路径指向新目录且图片可经该关联访问，配置与画师数据保留'（tests/ 内 seq 命名用例共 2 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 579 | GM-172 | src/server/library/path-config.js:7 | tests/integration/library/path-config.test.js:53 '579 默认管理备份目录随图库位置更新，既有备份记录保留可查，更新失败不覆盖旧配置'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 580 | GM-173 | src/server/library/path-config.js:25 | tests/integration/library/path-config.test.js:73 '580 切换期间暂停受影响下载、安全切换后自动恢复，暂停期间不产生半写文件'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 581 | GM-175 | src/server/library/removal.js:1 | tests/integration/library/removal.test.js:74 '581 移除画师只终止该画师相关任务，其他画师任务继续，收敛终止不留悬挂'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 582 | GM-226 | src/server/library/removal.js:21 | tests/integration/library/removal.test.js:97 '582 清除该画师历史登记，不清理其他画师、不删除库外原图、清理可重入'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 583 | GM-227 | src/server/library/removal.js:19 | tests/integration/library/removal.test.js:123 '583 确认移除后当前会话内画师即从列表消失，不要求重启，未确认前不提前移除'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 584 | GM-228 | src/server/library/removal.js:1 | tests/integration/library/removal.test.js:141 '584 不新增强制关闭大图预览的行为，行为清单断言无新增关闭调用'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 585 | GM-251 | src/server/library/presence.js:2 | tests/integration/library/presence.test.js:34 '585 存在性核查时机限于后端启动与手动刷新，不注册监听、浏览路径不发起检查'（tests/ 内 seq 命名用例共 2 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 586 | GM-252 | src/server/library/presence.js:34 | tests/integration/library/presence.test.js:56 '586 核验放后台执行不阻塞，确认丢失后更新为缺失状态，核验期间不改作品记录与下载历史'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 587 | GM-272 | src/server/library/presence.js:26；src/server/library/removal.js:3 | tests/integration/library/routes.test.js:32 '587 软件内不存在删除本地原图入口，软件外删除仅核实缺失时标记、不自动重下'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 588 | GM-288 | src/server/library/routes.js:50 | tests/integration/library/routes.test.js:59 '588 缺失状态下点击下载直接发起重下、无二次确认，既有下载历史保留（执行归 B06）'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 589 | GM-289 | src/server/library/renamer.js:1 | tests/integration/library/renamer-core.test.js:110 '589 标准名变化时原文件夹自动改名为新名，图片随之保留并改名，后续下载落新目录'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 590 | GM-290 | src/server/library/renamer.js:204 | tests/integration/library/renamer-core.test.js:131 '590 改名期间短暂暂停保存，改名成功后自动恢复，暂停窗口不产生写旧目录的新文件'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 591 | GM-291 | src/server/library/renamer.js:235 | tests/integration/library/renamer-core.test.js:150 '591 改名失败继续旧目录下载、后台有界重试、成功后切新目录并迁移'（tests/ 内 seq 命名用例共 2 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 592 | GM-292 | src/server/library/naming.js:26 | tests/unit/library/naming.test.js:15 '592 界面显示来源原名，本地目录名替换非法字符，替换表可核、映射可追溯'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 593 | GM-293 | src/server/library/renamer.js:177 | tests/integration/library/renamer-core.test.js:190 '593 目录名与已有图片名同步替换，保留编号/格式/内容并同步路径，同名冲突不覆盖不丢图'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 144 | G-CAND-151 | src/server/account-health/faults.js:22；src/web/artist-panel/SourceButtons.vue:5 | tests/e2e/account-buttons-interaction.spec.js:63 '144 真实记录输入：按钮渲染自本地读取面、左键面不可跳转（主页待平台核实）、右键动作仅「正常」「停用」两项（r4 / SR-M3-B06；<br>r6 / B12 已登记移交）'（tests/ 内 seq 命名用例共 6 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 145 | G-CAND-152 | src/server/account-health/human-actions.js:18 | tests/e2e/account-buttons-interaction.spec.js:146 '145 恢复后按钮变化：停用隐藏的账号经后台核验恢复后按钮重现，不刷新页面即生效（r5 / SR-M3-B13）'（tests/ 内 seq 命名用例共 6 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 146 | G-CAND-153 | src/server/account-health/probe-plan.js:15 | tests/unit/account-health/probe-plan.test.js:29 '146 相邻探活间隔 1→2→4→4→4… 第四段起永久重复、非指数递增'（tests/ 内 seq 命名用例共 3 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 147 | G-CAND-154 | src/server/account-health/probe-plan.js:23 | tests/unit/account-health/probe-plan.test.js:46 '147 一个月固定 30 天、段长 30/60/120；<br>跨 2 月与闰年边界不按日历月'（tests/ 内 seq 命名用例共 2 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 148 | G-CAND-155 | src/server/account-health/probe-verdict.js:24 | tests/integration/account-health/runner-core.test.js:22 '148/165 后台核验成功恢复隐藏按钮、只关当次主页故障、无额外通知或新待办'（tests/ 内 seq 命名用例共 4 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 149 | G-CAND-156 | src/server/account-health/probe-verdict.js:9 | tests/integration/account-health/runner-core.test.js:44 '149/151/173 不确定/暂态结果不推进阶段、不建故障、计划 7 天复检且重启可读回'（tests/ 内 seq 命名用例共 7 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 150 | G-CAND-157 | src/server/account-health/probe-plan.js:59 | tests/integration/account-health/runner-core.test.js:108 '150 离线跨多个节点后单次补检只发一个请求，不补发每个过期节点'（tests/ 内 seq 命名用例共 2 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 151 | G-CAND-158 | src/server/account-health/probe-plan.js:83 | tests/integration/account-health/runner-evidence.test.js:36 '151 真实 429 + Retry-After 秒数按 30 天排期、请求时间线只一次（r3 / FR-M3-05）'（tests/ 内 seq 命名用例共 6 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 152 | G-CAND-159 | src/server/account-health/probe-verdict.js:16 | tests/integration/account-health/runner-core.test.js:10 '152/166 可信主页 404 归并单一主待办并留逐次事件历史（本地假平台真实 socket）'（tests/ 内 seq 命名用例共 5 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 153 | G-CAND-160 | src/server/account-health/probe-plan.js:47 | tests/unit/account-health/probe-plan.test.js:100 '153 按停用以来总时长选档：240 天→下一档 120 天→下次第 360 天'（tests/ 内 seq 命名用例共 2 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 154 | G-CAND-161 | src/server/account-health/human-actions.js:15 | tests/unit/account-health/human-actions.test.js:41 '154 首次 30 天从右键确认停用瞬间起算（注入延迟写入）'（tests/ 内 seq 命名用例共 3 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 155 | G-CAND-162 | src/server/account-health/probe-verdict.js:13 | tests/integration/account-health/runner-core.test.js:120 '155 同一官方域名内合法跳转允许，跨域名迁移保持不确定（真实 302）'（tests/ 内 seq 命名用例共 5 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 156 | G-CAND-163 | src/server/account-health/probe-verdict.js:30 | tests/unit/account-health/probe-verdict.test.js:142 '156 三条件缺一即失败：官方平台 / 稳定标识 / 主页结构'（tests/ 内 seq 命名用例共 3 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 157 | G-CAND-164 | src/server/account-health/probe-verdict.js:34 | tests/unit/account-health/probe-verdict.test.js:162 '157 需登录且无可用会话判不确定，不新增自动登录/不绕验证码/不借他人凭证'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 158 | G-CAND-165 | src/server/platform/profile.js:1 | tests/integration/account-health/runner-core.test.js:140 '158 P/Y/D 三平台各自独立核验（本地假平台真实 socket）'（tests/ 内 seq 命名用例共 5 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 159 | G-CAND-166 | src/server/account-health/probe-runner.js:20 | tests/integration/account-health/runner-core.test.js:60 '159/160/164/168 人工状态变更后旧在途结果作废、仅留含账号关联的作废审计'（tests/ 内 seq 命名用例共 2 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 160 | G-CAND-167 | src/server/account-health/probe-runner.js:37 | tests/integration/account-health/actions.test.js:34 '160/172 界面写/读操作不触发网络请求、只读本地记录（裁定三）'（tests/ 内 seq 命名用例共 4 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 161 | G-CAND-168 | src/server/account-health/human-actions.js:9 | tests/unit/account-health/human-actions.test.js:72 '161 已停用不可重复提交、不重置停用时刻与 30→60→120 计划'（tests/ 内 seq 命名用例共 2 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 162 | G-CAND-169 | src/server/account-health/human-actions.js:37 | tests/e2e/account-buttons-interaction.spec.js:105 '162 保存失败如实反馈：动作请求失败时按钮状态不变、错误可见（r4 / SR-M3-B06）'（tests/ 内 seq 命名用例共 7 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 163 | G-CAND-170 | src/server/account-health/human-actions.js:32 | tests/integration/account-health/actions.test.js:105 '163 人工正常提交成功清除当次 open 故障、按既有规则落账（r2 / 172 同故障 ID）'（tests/ 内 seq 命名用例共 6 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 164 | G-CAND-172 | src/server/account-health/human-actions.js:50 | tests/integration/account-health/runner-core.test.js:82 '164 旧轮次仍未恢复结果也不得覆盖新停用、不得新建 404 待办'（tests/ 内 seq 命名用例共 3 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 165 | G-CAND-173 | src/server/account-health/probe-runner.js:47 | tests/unit/account-health/faults.test.js:102 '165 恢复只把该次主页故障标已解决，其它账号/来源/故障保留'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 166 | G-CAND-174 | src/server/account-health/faults.js:68 | tests/unit/account-health/faults.test.js:112 '166 同账号同故障类型只保留一个主待办，逐次 404 作为时间顺序事件附历史'（tests/ 内 seq 命名用例共 3 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 167 | G-CAND-175 | src/server/account-health/human-actions.js:91 | tests/integration/account-health/runner-core.test.js:93 '167/169/171 人工正常后 24 小时滚动冷却暂停专门可用性核验，到期只恢复资格'（tests/ 内 seq 命名用例共 4 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 168 | G-CAND-176 | src/server/account-health/probe-runner.js:20 | tests/integration/account-health/runner-evidence.test.js:10 '168 作废审计落库保留旧请求身份与旧请求时间（数据库读回，r3 / FR-M3-04）'（tests/ 内 seq 命名用例共 3 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 169 | G-CAND-177 | src/server/account-health/probe-plan.js:8 | tests/unit/account-health/human-actions.test.js:144 '169 冷却重启后仍可按已存时间与系统时间判定，不引入校时'（tests/ 内 seq 命名用例共 2 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 170 | G-CAND-178 | src/server/account-health/human-actions.js:21 | tests/integration/account-health/actions.test.js:49 '170 已正常且无新待办不可重复提交正常、不刷新 24 小时冷却'（tests/ 内 seq 命名用例共 5 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 171 | G-CAND-179 | src/server/account-health/human-actions.js:91 | tests/unit/account-health/human-actions.test.js:165 '171 24 小时保护覆盖同账号全部专门可用性核验（单一门），不跨账号'（tests/ 内 seq 命名用例共 3 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 172 | G-CAND-180 | src/server/account-health/faults.js:3 | tests/integration/account-health/actions.test.js:90 '172 GET faults 只读返回该账号故障（两处入口读同一份状态）'（tests/ 内 seq 命名用例共 5 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 173 | G-CAND-181 | src/server/account-health/probe-verdict.js:9 | tests/integration/account-health/runner-core.test.js:150 '173 暂态异常不进入人工故障处理、不标故障色'（tests/ 内 seq 命名用例共 4 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 174 | G-CAND-182 | src/web/artist-panel/SourceButtons.vue:75；src/web/shell/tokens.json:20 | tests/e2e/account-buttons-visual.spec.js:59 '174 三态与停用隐藏、文字不只靠颜色、主色与淡红整行明显分离（G-CAND-182）'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 175 | G-CAND-183 | src/web/shell/tokens.json:24；src/web/artist-panel/SourceButtons.vue:75 | tests/e2e/account-buttons-visual.spec.js:86 '175 已确认主页故障按钮主色 #A54438、未核验阶段不提前标色（G-CAND-183）'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 176 | G-CAND-184 | src/web/shell/tokens.json:27；src/web/artist-panel/SourceButtons.vue:76 | tests/e2e/account-buttons-visual.spec.js:97 '176 身份/归属待确认按钮主色 #66509B 且与主页故障色独立（G-CAND-184）'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 177 | G-CAND-185 | src/web/artist-panel/SourceButtons.vue:77 | tests/e2e/account-buttons-visual.spec.js:106 '177 两类按钮浅底＋彩色边框＋同色文字，不回退灰边框/实心填充（G-CAND-185）'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 178 | G-CAND-186 | src/web/artist-panel/SourceButtons.vue:78 | tests/e2e/account-buttons-visual.spec.js:118 '178 双问题并存时主页故障为主体＋独立紫色次标记、右键保留两项真实问题（G-CAND-186）'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 179 | G-CAND-187 | src/web/artist-panel/SourceButtons.vue:77 | tests/e2e/account-buttons-visual.spec.js:132 '179 状态边框固定 2px、solid、对应状态色；<br>键盘焦点框呈现 PENDING 不作验收（G-CAND-187）'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 180 | G-CAND-188 | src/web/shell/tokens.json:32 | tests/e2e/account-buttons-visual.spec.js:144 '180 深色主题保持 #A54438 与 #66509B 两主色不变（G-CAND-188）'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 181 | G-CAND-189 | src/web/artist-panel/SourceButtons.vue:78 | tests/e2e/account-buttons-visual.spec.js:158 '181 双问题按钮右上角紫色小圆点、右键保留两项真实待办（G-CAND-189）'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 182 | G-CAND-190 | src/web/shell/tokens.json:22 | tests/e2e/account-buttons-visual.spec.js:179 '182 紫点直径 6px 且位于按钮边框内侧、不外溢（G-CAND-190）'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 183 | G-CAND-191 | src/web/shell/tokens.json:33 | tests/e2e/account-buttons-visual.spec.js:199 '183 深色主题低饱和暗底且保留主色/2px 边框/对应色文字（G-CAND-191）'；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 184 | G-CAND-192 | src/web/artist-panel/SourceButtons.vue:33 | tests/e2e/account-buttons-interaction.spec.js:171 '184 详细记录入口为真实可点控件、点击可见该账号故障记录（r4 / SR-M3-B06）'（tests/ 内 seq 命名用例共 3 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |
| 560 | GM-239 | src/server/account-health/probe-runner.js:95 | tests/integration/account-health/runner-core.test.js:159 '560 归档复查低频内置周期、检查失败只留痕不影响主流程'（tests/ 内 seq 命名用例共 2 例）；<br>全量绿 artifacts/B03/fillback-r1-test.log | 已实现 |

### 未实现 4 条的缺口说明

| seq | 缺哪一面 |
|---:|---|
| 552 | 实现落点 `src/server/attribution/ownership.js` 未建。M1 出口已按 `artifacts/B03/evidence/m1-deferred.md` §1 移交 M4；`tests/` 无 552 命名用例。 |
| 555 | UI 展示面（SearchCandidates.vue / SourceManagerModal.vue）与入口枚举 E2E 未建，随 M5（方案 §8 M1 出口登记）。服务端入口面已实现并绿：`tests/integration/identity/routes.test.js:40` 起共 7 例。 |
| 558 | UI 展示面（RowStatus.vue 画师行状态位）未建，随 M5。服务端读模型已备并绿：`tests/integration/identity/repository.test.js:156`。 |
| 564 | UI 展示面（ArtistRow.vue 悬停展示）未建，随 M5。服务端数据面已实现并绿：`tests/integration/identity/names.test.js:87`。 |

## 3. 勾选表覆盖统计（126 行 G-CAND）

填 47 行 / 保持默认 79 行。填写判据：该 G 行对应 seq 全部落在 M1/M2/M3 且均已实现。

### 已填 47 行

- M1（6 行，seq 11/12/56/58/67/72）：G-CAND-15、G-CAND-16、G-CAND-61、G-CAND-63、G-CAND-73、G-CAND-78
- M3（41 行，seq 144—184）：G-CAND-151、G-CAND-152、G-CAND-153、G-CAND-154、G-CAND-155、G-CAND-156、G-CAND-157、G-CAND-158、G-CAND-159、G-CAND-160、G-CAND-161、G-CAND-162、G-CAND-163、G-CAND-164、G-CAND-165、G-CAND-166、G-CAND-167、G-CAND-168、G-CAND-169、G-CAND-170、G-CAND-172、G-CAND-173、G-CAND-174、G-CAND-175、G-CAND-176、G-CAND-177、G-CAND-178、G-CAND-179、G-CAND-180、G-CAND-181、G-CAND-182、G-CAND-183、G-CAND-184、G-CAND-185、G-CAND-186、G-CAND-187、G-CAND-188、G-CAND-189、G-CAND-190、G-CAND-191、G-CAND-192
- M2 的 29 条 seq 均为 GM 规则，无对应 G-CAND 行（GM 行只回填 fill.json，不占勾选表行）。

### 保持默认 79 行（逐行原因）

| 保持默认行数 | 原因 | 涉及 G 行（对应 seq） |
|---:|---|---|
| 28 | 归属 M4（方案 r4 尚在审，未编码；63、472—479、481—499） | G-CAND-493(472)、G-CAND-494(473)、G-CAND-495(474)、G-CAND-496(475)、G-CAND-497(476)、G-CAND-498(477)、G-CAND-499(478)、G-CAND-500(479)、G-CAND-502(481)、G-CAND-503(482)、G-CAND-504(483)、G-CAND-505(484)、G-CAND-506(485)、G-CAND-507(486)、G-CAND-508(487)、G-CAND-509(488)、G-CAND-510(489)、G-CAND-511(490)、G-CAND-512(491)、G-CAND-513(492)、G-CAND-514(493)、G-CAND-515(494)、G-CAND-516(495)、G-CAND-517(496)、G-CAND-518(497)、G-CAND-519(498)、G-CAND-520(499)、G-CAND-69(63) |
| 51 | 归属 M5/M6（未开工：M5 51 条 seq、M6 13 条 seq；含 5 个双 seq 的 G-CAND-126…130） | G-CAND-14(10)、G-CAND-126(119/1004)、G-CAND-127(120/1005)、G-CAND-128(121/1006)、G-CAND-129(122/1007)、G-CAND-130(123/1008)、G-CAND-133(126)、G-CAND-134(127)、G-CAND-136(129)、G-CAND-150(143)、G-CAND-193(185)、G-CAND-194(186)、G-CAND-195(187)、G-CAND-196(188)、G-CAND-197(189)、G-CAND-198(190)、G-CAND-199(191)、G-CAND-200(192)、G-CAND-201(193)、G-CAND-202(194)、G-CAND-203(195)、G-CAND-204(196)、G-CAND-31(26)、G-CAND-03(3)、G-CAND-50(45)、G-CAND-486(465)、G-CAND-487(466)、G-CAND-488(467)、G-CAND-489(468)、G-CAND-490(469)、G-CAND-491(470)、G-CAND-492(471)、G-CAND-501(480)、G-CAND-521(500)、G-CAND-522(501)、G-CAND-526(505)、G-CAND-527(506)、G-CAND-528(507)、G-CAND-529(508)、G-CAND-530(509)、G-CAND-531(510)、G-CAND-532(511)、G-CAND-533(512)、G-CAND-534(513)、G-CAND-72(66)、G-CAND-80(74) |

另：SUP-06 / SUP-11 / SUP-13 三行保持默认（M4/M6 出口才执行，本任务一行未勾）。

## 4. 全量测试输出摘要

```
$ npm test            # node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
ℹ tests 276 / pass 276 / fail 0 / cancelled 0 / skipped 0
$ npx playwright test # e2e（account-buttons-visual / account-buttons-interaction / smoke）
  21 passed (8.3s)
```

机器原文：`artifacts/B03/fillback-r1-test.log`（2026-11-08 本次运行落盘）。
104 条 seq 中 100 条已实现行均有以其 seq 命名的用例且本次运行通过（174—184 十一条在 E2E 段，其余在 node --test 段）；552 无用例（未实现）。

## 5. 自检

- fill.json：196 行不变；仅 104 行的 status/loc/ev 三字段变化（对其余 92 行与全部 id/plan 字段做了逐行程序比对，无差异）；JSON 可解析。
- 勾选表 CSV：仍 556 行；BOM/CRLF 与建立时一致；47 个填写行只改「新工程实现位置」「实际证据」「状态」三列，其余 7 列与源件（`_intake/extracted/.../G_需求到新实现_验收矩阵.csv`）逐列一致；字段内无 ASCII 逗号、无引号；前 536 行中未填行保持字节不动；19 行后发裁决未被本任务改动（其中 REQ-D019-2/3 在本任务开始前已为非默认值，属 M2 收口时既有登记，本任务未触碰）。
- 证据可回查：实现位置为 `文件:行` 且均含该 seq 的规则锚注（本文表内每行由脚本从当前仓库源码提取，非人工誊写）；用例名均可在 `fillback-r1-test.log` 检索。
- 副作用说明：为刷新证据重跑了 Playwright，`artifacts/B03/screenshots/` 下截图文件按本次运行重新生成（字节级变化，内容同场景）。

## 6. 最高要求第 2—5 项逐条表态

2. **模块化**：本任务零代码改动，只在账目层补指针；实现位置本身即按域分层（identity / library / account-health / platform / web），依赖单向已有 `tests/unit/*/dependency-direction.test.js`、`import-graph.test.js`、`domain-boundary.test.js` 把守，本次全绿。
3. **禁止补丁套补丁**：回填不新建任何「装修补丁文件」；fill.json 与勾选表是方案 §9.5 既有职责内的账目文件，证据指针直接指向唯一权威实现点（如绑定写入只有 binding.js 一处、改名只经 renamer.js），未发现同一规则第二实现。
4. **禁止给不存在的东西加判定**：未为未建面（552/555/558/564 的缺面、M4/M5/M6 全部）标任何「已实现」；4 条未实现行如实登记缺哪一面，79 行勾选表保持默认；未新增任何校验器或判定分支。
5. **必须留下良好的修改空间**：每个事实只在账目里表示一次——fill.json 的 ev 指向用例与日志，勾选表三列与 fill.json 同源生成（未复制粘贴第二份描述）；未在 notes 或规则正文追加任何文字，后续 M5/M6 完工后按同一脚本口径续填即可。

