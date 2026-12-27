# R275 第三阶段 L2 独立门禁报告（Group）

- 日期：2026-12-20（Asia/Shanghai）
- 席位：Group `group/group`
- 依据：`artifacts/B03/circle-y123-20261218/report-astra-phase3-remediation.md`
- 结论：**NOT PASS**
- 原因：隔离快照全量 Node 回归退出码 1，仍有 48 项失败；其余指定的原件、结构、体积和空白检查均通过。Astra 报告的定向 93/93 不作为本轮独立全量门禁结论。

## 1. 范围与隔离

本轮只读产品、测试、配置、原件和台账，仅新增本报告；未修改代码或测试，未提交、未推送，未启动或重启生产服务，未访问或修改 `.data/r275.db`。

- 隔离工程副本：`D:\tmp\r275-phase3-l2-gate-clean-20261220-141119\repo`
- 最终 Node 数据目录：`D:\tmp\r275-phase3-l2-gate-clean-20261220-141119\data\node-full-r2`
- 临时目录：`D:\tmp\r275-phase3-l2-gate-clean-20261220-141119\data\tmp-node-full-r2`
- Node：`v24.21.0`；Python：`3.10.3`
- 环境：清除 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY` 及大小写变体；清除既有 `R275_*`；设置独立 `R275_DATA_DIR`、`R275_LIBRARY_ROOT`、`R275_PORT=0`、`TMP`、`TEMP`；`R275_E2E_WEB_ROOT` 指向副本 `dist\web`
- 副本不含 `.git`、`.data` 和归档测试副本；按测试实际消费补齐只读 `artifacts` 夹具
- 起始及结束基线：2,982 个产品、测试、工具、原件和夹具文件 SHA256 一致，运行期间工作树漂移 0
- 本轮未重建构建物，Node 回归使用副本内工作树现有 `dist/web`；本报告不代替发布构建验收

口径校正：

- 首次快照默认发现误扫 `artifacts/**` 内 1,183 个历史测试副本，该次结果已废弃。
- 清洁快照首次运行发现漏带 `AGENTS-history-before-cleanup-20261219.md` 等只读夹具，导致 3 项工具测试因 `ENOENT` 失败；补齐夹具后重新执行最终全量命令，以下只采用最终结果。

## 2. 实际命令与结果

| 检查 | 实际命令 | 退出码 | 结果 |
|---|---|---:|---|
| 全量 Node | `node --test --test-concurrency=1 --test-timeout=120000` | **1** | tests 4113 / pass 4064 / fail 48 / skipped 1 / cancelled 0 / todo 0；耗时 1,448,768 ms |
| 原件核查 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | 0 | `PASS_PACKAGE_CHECKS_ONLY`；files 102，G 536，nonG 572，do_not_reask 123，functional_tests_executed=false |
| 批计划 | `node tools/verify-batch-plan.mjs` | 0 | `PASS V1–V7` |
| 有效排期 | `node tools/verify-schedule.mjs --effective artifacts/acceptance/effective-acceptance.csv --coverage artifacts/acceptance/source-coverage.csv` | 0 | PASS；14 PASS + 1 预期 SKIP（S6 历史过渡）；fail 0 |
| B05 批表 | `node tools/verify-batch-table.mjs B05` | 0 | `PASS BATCH-TABLE B05`；T1–T7 全 PASS；表/计划 153/153 |
| 读者索引 | `node tools/verify-readers.mjs` | 0 | ZERO_READER 0 / TEST_ONLY 74 / 通过 2390；`PASS ZERO-READER keys=2464` |
| 20KB 扫描 | `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Extension -match '^\.(js\|mjs\|cjs\|jsx\|ts\|tsx\|vue\|css\|scss\|sass\|less\|html)$' -and $_.Length -gt 20000 }` | 0（无超限） | 扫描 1969 个代码文件，超限 0 |
| 空白检查 | `git diff --check` | 0 | 0 字节输出，无尾随空白或冲突标记 |

有效排期统计：55 项 / 1120 条；有效条款 2313 / 来源覆盖 1187 行 / 原始 1120/1120 / 历史后发 19/19 / 最新裁决 48 行。S6 为候选模式下的历史过渡跳过项，不是失败，也不构成业务语义验收。

B05 批表统计：已实现 118 / 不涉及 2 / 待依赖 25 / 未实现 8。

原始日志：

- `D:\tmp\r275-phase3-l2-gate-clean-20261220-141119\node-full-r2.log`
- `D:\tmp\r275-phase3-l2-gate-clean-20261220-141119\gates\original-check.log`
- `D:\tmp\r275-phase3-l2-gate-clean-20261220-141119\gates\verify-batch-plan.log`
- `D:\tmp\r275-phase3-l2-gate-clean-20261220-141119\gates\verify-schedule.log`
- `D:\tmp\r275-phase3-l2-gate-clean-20261220-141119\gates\verify-batch-table-B05.log`
- `D:\tmp\r275-phase3-l2-gate-clean-20261220-141119\gates\verify-readers.log`
- `D:\tmp\r275-phase3-l2-gate-clean-20261220-141119\gates\size-and-diff.log`

## 3. 全量 Node 跳过项

- `tests/integration/platform/504-gallery-verification.test.mjs:7`
- 用例：`504 real X cookie through encrypted storage and native worker`
- 原因：未设置 `R275_X_COOKIE_FILE`，按隔离要求未使用真实 X 凭据。该跳过是环境缺凭据，不计通过，也不证明真实 X 路径已验收。

## 4. 剩余失败项（48 项）

以下只记录本轮清洁快照中的客观断言，不作根因归属。Node 汇总的 48 项包含 47 个叶用例和 1 个因失败子用例而计失败的父用例。

### 下载、封面、图片与恢复相关（9 项）

1. `tests/integration/closing29/1098-f01-instance-download-chain.test.mjs:78:1` — `1098 实例验收必须能通过正式下载准入（站点/文件名/目标路径）`：`false !== true`。
2. `tests/integration/cover/1098-y-cover-original-body-timeout.test.mjs:142:11` — `通用下载消费者收到字节进度，原件超时仍拒绝交付`：实际错误 `download_http_connection`，不匹配 `/download_http_timeout/`。
3. 同一文件的父用例 `1098 Y 封面供货与 GM-067 原件准入回环` 因上述子用例失败而计为失败（父用例第 1 项，与第 2 项合计 2 个汇总失败）。
4. `tests/integration/download/1066-pixiv-unknown-size.test.js:24:1` — `1066 P 生产链：真实适配器无尺寸响应 → stream=1，取件带 Pixiv Referer`：实际 `failed`，期望 `completed`。
5. `tests/integration/image/77-static-avif-chain.test.js:116:1` — `77 静态 AVIF 解码探测与 1700x770 尺寸准入（缓冲与文件流），动图 AVIF 被拒绝`：缺少期望的 `download_size_rejected` 拒绝。
6. `tests/integration/restore/801-pending-terminal-no-retry.test.js:12:1` — `801 待确认任务不再重试；720 尺寸不符与无法证明完整的截断仍按失败重试`：`720 尺寸不符走失败重试`，实际 `completed`，期望 `failed`。
7. `tests/integration/restore/801-pending-terminal-no-retry.test.js:69:1` — `720 并发大图完整性判定互不影响，截断 PNG 不能获准`：缺少期望拒绝。
8. `tests/unit/download/708-download-boundaries.test.js:17:1` — `708 下载准入与执行器装配分离，生产面不保留测试控制或未消费成员`：实际成员含 `stop`，期望不含。
9. `tests/unit/download/739-session-history.test.js:13:1` — `739 面板历史仅本次运行；重启恢复任务成功后计入本次历史，持久记录与文件不动`：实际路由含 `POST /api/download/stop`，期望不含。

### 命名、目录、改名与重试相关（18 项）

10. `tests/integration/b12/946-startup-autorename.test.mjs:55:1` — `946 目录名与标准名不同时图库、子目录图片与包根三处一起改`：`renamed: 1`，期望 `renamed: 0`。
11. `tests/integration/identity/25-folder-discovery.test.mjs:79:1` — `25 local names sanitize reserved components and pin author before Y tags`：实际 `yande.re 71 A_B A_B sky.jpg`，期望 `yande.re 71 A_B sky.jpg`。
12. `tests/integration/identity/25-profile-index.test.mjs:11:1` — `592 clean device names and preserve multiword author on repeat rename`：实际 `yande.re 7 New__Artist New__Artist cat.png`，期望 `null`。
13. `tests/integration/library/640-startup-library-scan.test.mjs:359:1` — `640 PID, YID and DID lookups stop at the first verified folder match`：`renamed: 3`，期望 `renamed: 0`。
14. `tests/integration/library/640-startup-library-scan.test.mjs:381:1` — `640 an earlier nonmatch does not suppress a later verified folder match`：`renamed: 1`，期望 `renamed: 0`。
15. `tests/integration/library/renamer-core.test.js:150:1` — `591 改名失败继续旧目录下载、后台有界重试、成功后切新目录并迁移`：`2 !== 1`。
16. `tests/integration/library/renamer-removal.test.js:9:1` — `GM-061/seq 570 确认移除画师后其失败改名任务随移除被清除，直接重试不再滞留、其他画师不受影响`：`后台重试已排队一次`。
17. `tests/integration/library/renamer-removal.test.js:76:1` — `GM-175/seq 581 移除收尾按画师隔离：移除他画师不清除本画师任务，只清除被移除画师的任务`：`后台重试回调已排队但未执行`。
18. `tests/integration/library/renamer-rollback-terminal.test.js:9:1` — `GM-291/seq 591 默认调度后台重试回退失败：后台回调不抛未捕获异常、失败可观察、pending 一致`：`后台重试已排队一次`。
19. `tests/integration/library/renamer-rollback-terminal.test.js:54:1` — `GM-291/seq 591 一次性枚举失败收复后无自建空目标残留，故障消除后重试成功、扫描不新增画师`：`后台重试已排队一次`。
20. `tests/integration/library/renamer-rollback-terminal.test.js:110:1` — `GM-291/seq 591 失败终态为重试职责统一闸门：默认调度等价下后续回调不清空、不重排、任务与失败原因保留`：`两次改名各排队一个后台回调`。
21. `tests/integration/library/renamer-rollback-terminal.test.js:163:1` — `GM-293/seq 593 失败终态直接重试：返回如实反映失败终态、不重排队、终态与失败原因保留`：`后台重试已排队一次`。
22. `tests/integration/library/renamer-rollback-undo.test.js:9:1` — `GM-291/seq 591 改名遇真实 UNIQUE 冲突致事务失败后权威回退，旧目录真实可用、continueOnOldDir 承诺成立`：`后台自动重试已排队`。
23. `tests/unit/b12/832-production-retry-consistency.test.mjs:15:1` — `832 生产调度下批内改名失败回滚后不得由后台重试破坏库盘一致`：实际出现 `free-target`、`newExists: true`、`oldExists: false`，期望 `other-old`。
24. `tests/unit/b12/946-r19-closures.test.mjs:288:1` — `946 r19 F-04 E2 只有 yid 归属的 Y 作品也要写缺失，其他画师与字节不动`：`1 !== 0`。
25. `tests/unit/identity/562-gallery-names.test.mjs:23:1` — `1030 long tag lists cannot crowd out the artist or the image suffix`：长标签列表截断结果未匹配要求正则，艺术家后缀未保留。
26. `tests/unit/library/592-firstparty-name.test.mjs:6:1` — `592 preserve dotted handles and sanitize only the local name including reserved names`：实际 `_CON/BLUESKY art.bsky.social~3sky!2 _CON.png`，期望下划线连接。
27. `tests/unit/platform/works-metadata.test.js:96:1` — `613 (1)(2)(4) 标签侧永久失效：既有标签保留、不补抓；暂时故障不进入本场景`：导出成员实际含 `tagFactsForSource`，期望不含。

### 平台、来源与设置相关（21 项）

28. `tests/integration/platform/135-firstparty.test.mjs:34:3` — `135 TWITTER profile, work, binding, album, admission and lookup`：实际 `null`，期望含 `source: 'TWITTER'` 的对象。
29. 同文件 `BLUESKY profile, work, binding, album, admission and lookup`：实际 `null`，期望含 `source: 'BLUESKY'` 的对象。
30. 同文件 `SKEB profile, work, binding, album, admission and lookup`：实际 `null`，期望含 `source: 'SKEB'` 的对象。
31. 同文件 `MISSKEY profile, work, binding, album, admission and lookup`：实际 `null`，期望含 `source: 'MISSKEY'` 的对象。
32. 同文件 `PAWOO profile, work, binding, album, admission and lookup`：实际 `null`，期望含 `source: 'PAWOO'` 的对象。
33. 同文件 `ARTSTATION profile, work, binding, album, admission and lookup`：实际 `null`，期望含 `source: 'ARTSTATION'` 的对象。
34. 同文件 `DEVIANTART profile, work, binding, album, admission and lookup`：实际 `null`，期望含 `source: 'DEVIANTART'` 的对象。
35. 同文件 `TUMBLR profile, work, binding, album, admission and lookup`：实际 `null`，期望含 `source: 'TUMBLR'` 的对象。
36. 同文件 `NEWGROUNDS profile, work, binding, album, admission and lookup`：实际 `null`，期望含 `source: 'NEWGROUNDS'` 的对象。
37. 同文件 `BILIBILI profile, work, binding, album, admission and lookup`：实际 `null`，期望含 `source: 'BILIBILI'` 的对象。
38. 同文件 `WEIBO profile, work, binding, album, admission and lookup`：实际 `null`，期望含 `source: 'WEIBO'` 的对象。
39. 同文件 `LOFTER profile, work, binding, album, admission and lookup`：实际 `null`，期望含 `source: 'LOFTER'` 的对象。
40. `tests/integration/platform/88-adapter-work-identity.test.mjs:84:1` — `88 只有 PNG 签名、不能完整解码的字节不得通过原图阶段`：实际 `connection`，期望 `invalid_image_bytes`。
41. `tests/integration/platform/88-instance-real-verification.test.mjs:65:1` — `88 真实适配器协议与可解码原图都通过后才 active`：`false !== true`。
42. 同文件 `:74:1` — `88 原图端点返回 text/plain 不得通过原图阶段`：实际 `connection`，期望 `invalid_image_bytes`。
43. 同文件 `:84:1` — `88 画师端点不可解析正文不得通过全流程阶段`：实际 `original_image`，期望 `full_pipeline`。
44. `tests/integration/platform/88-instance-registration.test.mjs:75:1` — `88 六阶段全部通过才 active，并默认排到图片/名称/标签三序队尾`：`false !== true`。
45. 同文件 `:103:1` — `88 协议不兼容 / 认证未拒绝 / 缺原图 / 标签端点缺失均不得 active`：实际 `original_image`，期望 `full_pipeline`，并出现 `{"tagStatus":404}`。
46. `tests/integration/platform/88-source-routes-http.test.mjs:76:1` — `88 HTTP POST /api/sources/instances 验收通过后回执 active 适配器`：`false !== true`。
47. `tests/integration/platform/registry-verify.test.js:85:1` — `§11 行 12：全阶段通过 → 置正式可用（active）；逐段有 outcome 记录`：`false !== true`。
48. `tests/integration/settings/516-verified-source-joins-orders.test.mjs:45:1` — `516 a pending source joins all three orders when verification passes and can then be reordered`：`false !== true`。

计数核对：9 + 18 + 21 = 48 个 Node 汇总失败（47 个叶失败 + 1 个父失败），不存在重复或未列出的失败项。

## 5. 未解决与边界

- **未通过**：全量 Node 48 项失败，不能把定向 93/93、结构 PASS 或原件 PASS 合并为第三阶段 L2 通过。
- **未执行**：本轮未执行浏览器 E2E、未重建隔离构建物、未做发布候选 L3、未访问生产服务或生产数据库；因此不能据此判断浏览器、构建或发布候选状态。
- **环境跳过**：1 项真实 X 凭据用例因无 `R275_X_COOKIE_FILE` 跳过，不能计为通过。
- **结构结果边界**：原件检查是包结构检查（`functional_tests_executed=false`）；有效排期校验是结构与覆盖检查，不是业务语义审核；读者索引是静态索引检查。
- **并行保护**：未清理、覆盖、暂存或提交其他并行改动；报告为唯一新增文件。

## 6. 下一步

主控应先按当前工作树和本报告处理 48 项 Node 失败及 1 项无凭据跳过，区分真实产品失败、旧测试预期和测试夹具问题后再决定是否重新进入第三阶段整改；在重新运行全量 Node 并取得 exit 0 前，本阶段 L2 门禁保持 **NOT PASS**。
