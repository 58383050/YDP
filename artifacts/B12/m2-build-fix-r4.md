# B12 M2 整改 r4

BATCH=B12；SEQ=832,833,884,907,945。判据＝项目最高要求五项（原文见 `AGENTS.md`「最高要求」）。
本报告逐 seq 一节，每节先复现二审阻断，再写根因、反例用例与红/绿输出。

## seq 832 · PF-004 多画师同批改名原子性

### 阻断复现
复跑二审探针（其 import 指向被审候选）：
```
# {"result":{"error":"target_folder_exists"},"stored":"旧名","files":["occupied-target","other-old","新标准名"],"name":"旧名","order":["Y","D","P","K"]}
# fail 1
```
库回滚到旧名，但磁盘已出现 `新标准名`，第一个画师的文件已搬走——与二审 M2-01 一致。

### 根因与改法
- 根因：`http/routes.js` 的 `onNameOrder` 逐个调用 `renameArtistFolder`，第二个目标冲突时
  第一个已搬完；随后抛错让整笔 SQLite（含名称序）回滚，形成「库回滚、盘已搬」。
- `src/server/identity/names.js:25-50`：把「哪些画师换名」的枚举与标准名判定收成
  `nameOrderRenames` 唯一实现；`applyNameOrder` 复用它，不再在路由层再写一份名称序规则
  （同时消掉二审 S-01 的画师规则双表示）。
- `src/server/library/renamer.js:35-53`：新增 `preflightRenames`，在任何 mkdir/移动之前检查
  批内重名目标、已存在目标与包根同名目标；冲突即整批拒绝。
- `src/server/http/routes.js:89-93`：先取换名清单、预检全部目标，再 `applyNameOrder` 与搬盘。
  预检失败发生在名称序落库前，SQLite 与磁盘都保持原名。未新增补偿层或第二套改名事务。

### 反例用例
- `tests/unit/b12/832-name-order-atomic.test.mjs`：
  `832 两画师同批改名时第二个目标已占用：整批不发生，库与磁盘一致`
- 原单画师用例 `tests/unit/b12/832-name-order-renames-folder.test.mjs` 保留并同跑。

### 红态
被审候选探针输出见上（`stored=旧名` 与 `files` 含 `新标准名` 并存）。

### 绿态末行
```
node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/832-name-order-atomic.test.mjs tests/unit/b12/832-name-order-renames-folder.test.mjs
# pass 2
# fail 0
```

### 反证点
- 用例同时断言：错误为 `target_folder_exists`、两画师 `artist_folder.rel_path` 与
  `currentName` 均未变、磁盘目录集合仍为 `occupied-target/other-old/旧名`、两份原图字节不变、
  不存在 `新标准名` 半成品目录。
- 名称序测试 `tests/integration/settings/515-legacy-source-keys.test.mjs` 与
  `tests/unit/identity/names.test.js` 同跑 `# pass 5 / # fail 0`，证明收敛枚举未改既有语义。

## seq 833 · PF-005 无关证据与 D 标签撤销

### 阻断复现
二审 `M2-02`：事项 evidence 仅 `{type:"participant_update",marker:"audit metadata only"}` 时
`http=200 status=resolved bindings=1 applied=1`；D 标签撤销 `before=1 after=1 expected=2`，
只回写 open、未恢复绑定。复跑二审探针（按当前工作树改写 import 路径）在修复前得
`http=200 status=resolved bindings=1 applied=1`（与报告一致）。

### 根因与改法
- `src/server/attribution/confirm.js:28-41`：原 `hasExplicitCorrectionEvidence` 只要条目里有任意
  非白名单字符串字段就算证据，`marker` 也过闸。改为只认来源事实：type 只允许 `source`
  （历史条目可省略 type），且必须携带 `sourceId` 或 `authorUid`；`participant_update` 等
  审计元数据不再构成证据。判定仍只读事项自身 append-only evidence，未新增第二套证据表。
- `src/server/attribution/undo.js:7-13,38`：绑定恢复条件由「仅 account_ownership」改为
  「account_ownership 或 `u-d-` artist_label」，复用 `before.accounts` 与既有
  `writeBinding`/`unbindAccount` 写路径；撤销仍在同一事务内恢复 before 快照、生命周期位与审计行。

### 反例用例
- `tests/integration/b12/833-confirm-requires-item-evidence.test.mjs`：
  `833 无关证据类型（participant_update 审计元数据）不得授权身份修正`
- 同文件：`833 D 标签撤销后两名画师的绑定集合回到确认前`（确认前 `[1,0]` → 确认后 `[0,1]` → 撤销后 `[1,0]`）

### 红态
```
not ok 2 - 833 无关证据类型（participant_update 审计元数据）不得授权身份修正
# pass 11
# fail 1
```

### 绿态末行
```
node --test --test-concurrency=1 --test-reporter=tap tests/integration/b12/833-confirm-requires-item-evidence.test.mjs tests/unit/b12/833-manual-correction-approval-evidence.test.mjs
# pass 14
# fail 0
```

### 反证点
- D 标签撤销用例的绑定计数回到确认前，且旧/新画师两侧集合互换，证明不是只回写事项状态。
- 无关证据用例同时断言 `item=open`、无 P 绑定、无 applied confirm，证明拦截发生在写入前。

## seq 884 · PF-056 容器正常但像素不可解码

### 阻断复现
复跑二审探针（指向被审候选）：
```
# {"http":200,"fullyDecodes":false,"sourceFetches":1,"stillCorrupt":true}
not ok 1 - 884 普通封面缓存损坏后请求自动重建，未损坏时命中缓存不重复抓取
# fail 1
```
损坏 PNG 的 IDAT 被改写后，IHDR/元数据仍可解析，旧判定只调 `metadata()`，于是把坏像素当健康缓存返回。

### 根因与改法
- `src/server/cover/generator.js:57-70`：新增缓存可用性唯一判定 `readUsableCache`，用
  `decodeProbe(bytes, { full: true })` 做整像素解码（`stats`）；IDAT 坏而 IHDR 正常时也会失败并返回 null。
- `src/server/cover/generator.js:94,198`：正常 GET 与生成路径都改走同一判定，删除原先两处重复的
  「读缓存→探测→失败再生成」代码（同时收敛二审 S-01 的封面缓存双表示）。
- 损坏只触发这一份缓存的既有单次生成链（`fetcher.fetchCover` → `cache.write`），未新增清理入口、
  未扩大为全库/按画师扫描。

### 反例用例
- `tests/integration/b12/884-corrupt-cover-rebuilds.test.mjs`：
  `884 IDAT 损坏但元数据可解析：整像素解码识别并单次重建`
- 用例内先断言反例前提：`sharp(corrupt).metadata()` 成功、`sharp(corrupt).stats()` 拒绝。

### 红态
见上（`fullyDecodes=false / sourceFetches=1 / stillCorrupt=true`）。

### 绿态末行
```
node --test --test-concurrency=1 --test-reporter=tap tests/integration/b12/884-corrupt-cover-rebuilds.test.mjs
# pass 2
# fail 0
```

### 反证点
- 重建后 `fullyDecodes=true` 且 `sourceFetches=2`；紧接着再次 GET 仍 `fullyDecodes=true` 且
  `sourceFetches=2`，证明健康命中不重复抓取。
- 原「非图坏缓存」用例保留同跑，证明旧触发条件未被弱化。
- 与 972 的关系：普通封面自动替换义务由本链承担；缓存被识别为不可完整解码即自动单次重建，
  无需用户手动清理。本报告不改 972 账目。

## seq 907 · PF-079 延迟排队保 force 与人工重下入口

### 阻断复现
复跑二审探针（指向被审候选）：
```
# {"http":200,"result":{"triggered":false,"deferred":true,"pending":false,"noConfirmation":true,"relPath":"画师甲/910 p0 画师甲.jpg","taskId":null,"created":false},"waiting":false,"tasks":1,"originalIntact":true}
not ok 1 - 907 real application domain assembles force route and keeps the automatic skip
# fail 1
```
429 恢复后只消费出 1 个任务：排队记录丢了人工 `force`，重试撞 `local_complete` 被跳过。
二审同时实测桌面卡片/详情下载只发普通 `/api/download/request`，前端无人工重下入口。

### 根因与改法
- `src/server/download/service.js:228`：`runAdmission` 把 `card.force === true` 一并交给
  `deferred.hold`；此前 hold 只收 workId/pageKey/tier/angle。
- `src/server/download/deferred-request.js:9,22-28,43-51`：延迟队列以卡片键保存人工 `force`
  意图，恢复后的 `request({...row, force:true})` 继续走同一条准入；成功/释放/400 即清除。
  未新增第二套下载开关，自动路径仍不带 force。
- `src/web/waterfall/download-actions.js:47-70`：新增 `submitRedownload(relPath)`，只发
  `POST /api/library/redownload { relPath, force:true }`；回执复用既有提示条。
- `src/web/waterfall/CardActions.vue:35-41`、`WaterfallCard.vue`、`WaterfallMasonry.vue`、
  `WaterfallPage.vue:34,79,383`：已拥有作品（`card.relPath` 存在）的卡片动作条提供「重下」，
  页面经同一 `submitRedownload` 发起请求。
- `src/web/waterfall/PreviewToolbar.vue:46-52`、`PreviewDialog.vue:32,150-151,168-170`：
  详情工具条同一入口，点击不前进、不关闭，回执写既有 notice。

### 反例用例
- `tests/integration/b12/907-deferred-force.test.mjs`：
  `907 首次 429 排队保留人工 force，恢复后仍建新任务且原图不变`
- `tests/unit/b12/907-ui-redownload-entry.test.mjs`：
  `907 重下请求走 /api/library/redownload 且显式 force，自动下载不带 force`；
  `907 卡片动作条只对已拥有作品渲染重下入口，点击发出重下意图`；
  `907 详情工具条只对已拥有作品渲染重下入口，点击发出重下意图`；
  `907 卡片把重下意图连同卡片身份转发给页面`

### 红态
见上（`tasks=1`）。

### 绿态末行
```
node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/907-ui-redownload-entry.test.mjs tests/integration/b12/907-manual-redownload-existing.test.mjs tests/integration/b12/907-deferred-force.test.mjs
# pass 6
# fail 0
```

### 反证点
- 延迟路径：429→恢复后排队行被消费、任务数 2、原图字节不变；自动 `requestCard` 同轮仍
  `local_complete`。
- 前端入口用真 SFC 渲染断言：只有 `relPath` 存在才出现「重下」，点击发出意图；
  `submitDownload` 请求体不含 `force`，两套路径不混用。

## seq 945 · PF-117 人工停用复查与永久注销分流

### 阻断复现
复跑二审探针（指向被审候选）：
```
# {"http":200,"manualBefore":"disabled","manualAfter":"disabled","permanent":"active","requests":["/profile/p/94502"],"review":{"checked":1,"restored":1}}
not ok 1 - 945 真进程复查人工停用归档账号，恢复经身份写回并与通知读面同库
# fail 1
```
复查把永久注销归档的对照账号探活后直接写 active；真正人工停用的账号未被探测、状态仍 disabled。

### 根因与改法
- 根因一：复查对象取 `identity account.status='archived'`，把永久注销归档误当人工停用；
  恢复直接 `applyAccountChange(... active)`，没有人工停用标记。
- 根因二：`checkArchivedAccounts` 只返回 `unarchive` 决策与无消费方的 `recordWrites`，
  健康域自身的停用状态没有写回路径。
- `src/server/http/routes.js:118-149`：复查对象改为健康域 `state='disabled'` 的人工停用账号；
  永久注销归档（健康状态非 disabled）不进入清单。恢复决策先由健康域 `deliverResult` 写回，
  仅当身份仍 `archived` 时经 `applyAccountChange` 取消归档（GM-238），其余保持。
- `src/server/account-health/probe-runner.js:101-130`：复查成功的账号走既有
  `deliverResult → recoverByProbe` 同一条状态写回路径；删除无读者的 `recordWrites`（二审 S-02）。
- `src/server/http/routes.js:184-203`：新增界面「复查恢复」单账号入口，只对人工停用账号执行一次
  即时复查并返回 `{checked, restored}`；永久注销返回 `{checked:0,restored:0}`，不直写 active。
- `src/web/artist-panel/SourceManagerModal.vue:38-50,206-214`：归档账号按钮改为「复查恢复」并调用
  `/api/accounts/:id/archived-review`；`pending_archive` 仍走既有「拒绝归档/恢复」决定，两者分流。

### 反例用例
- `tests/integration/b12/945-archived-account-review.test.mjs`：
  `945 复查只处理人工停用账号：健康域恢复，永久注销归档保持，UI 入口经复查`
  覆盖：人工停用（健康域 active）、人工停用且身份归档（GM-238 取消归档）、永久注销归档保持、
  待归档确认保持、只探测两名人工停用账号、通知清单同库、低频周期、单账号入口。
- `tests/unit/b12/945-ui-review-entry.test.mjs`：
  `945 已归档账号的恢复入口走复查，不直写 active`；
  `945 待归档确认仍走既有拒绝归档决定，不误用复查入口`。

### 红态
见上（`manualAfter=disabled / permanent=active / requests=["/profile/p/94502"]`）。

### 绿态末行
```
node --test --test-concurrency=1 --test-reporter=tap tests/integration/b12/945-archived-account-review.test.mjs
# pass 1
# fail 0
node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/945-ui-review-entry.test.mjs
# pass 2
# fail 0
node --test --test-concurrency=1 --test-reporter=tap tests/integration/account-health/runner-core.test.js tests/integration/b12/945-archived-account-review.test.mjs tests/unit/b12/945-ui-review-entry.test.mjs
# pass 16
# fail 0
```

### 反证点
- 真实假平台请求日志只有 `/profile/p/94501`、`/profile/p/94504`；永久注销对照账号 94502
  虽主页健康也不被探测，且身份保持 archived。
- 人工停用且身份归档的账号同时满足健康 state=active 与身份 active，证明 GM-238 的取消归档
  由复查决策驱动，不是 UI 直写。
- UI 用例断言归档按钮只发 `POST /api/accounts/41/archived-review`、零 PATCH；待归档按钮仍发
  既有 PATCH（拒绝归档语义未被复查入口替代）。

## 技术出口

| # | 实际命令 | 结果 |
|---:|---|---|
| 1 | `node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/832-name-order-atomic.test.mjs tests/unit/b12/832-name-order-renames-folder.test.mjs tests/integration/b12/833-confirm-requires-item-evidence.test.mjs tests/unit/b12/833-manual-correction-approval-evidence.test.mjs tests/integration/b12/884-corrupt-cover-rebuilds.test.mjs tests/integration/b12/907-deferred-force.test.mjs tests/integration/b12/907-manual-redownload-existing.test.mjs tests/unit/b12/907-ui-redownload-entry.test.mjs tests/integration/b12/945-archived-account-review.test.mjs tests/unit/b12/945-ui-review-entry.test.mjs` | `# pass 27` / `# fail 0` |
| 2 | `node --test --test-concurrency=1 --test-reporter=tap "tests/integration/b12/*.test.mjs" "tests/unit/b12/*.test.mjs"` | `# pass 48` / `# fail 0` |
| 3 | `node --test --test-concurrency=1 --test-reporter=tap` | `# tests 2292` / `# pass 2291` / `# fail 0` / `# cancelled 0` / `# skipped 1` |
| 4 | `npm.cmd run build` | `BUILD_EXIT=0`（Vite 仅 chunk 体积提示） |
| 5 | `Get-ChildItem src,tests -Recurse -File`（12 个代码后缀） | `SCANNED=1233 CODE_COUNT=0` |
| 6 | `node tools/verify-batch-plan.mjs` / `verify-schedule.mjs` / `verify-batch-table.mjs B12` / `verify-readers.mjs` | `PASS V1–V7` / `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` / `PASS BATCH-TABLE B12` / `PASS ZERO-READER keys=1755` |
| 7 | `node tools/export-contract.mjs --seqs 832,833,884,907,945 --out D:/tmp/b12-m2-r4-contract.json` | `SNAPSHOT modules=434 seq=251/5 missing=0 state=20` |

相邻回归与处置：首轮全量在 TAP `not ok 580`（`tests/integration/import/783-cover-drain.test.js`）
暴露一个只给 `{workId, contentType}` 的缓存桩与新整像素判定不兼容。根因是该用例桩不符合
`createCoverCache` 的既有写入契约（缓存行必须带 `bytes`）；修法只落回测试桩
`tests/integration/import/783-cover-drain.test.js:17`，未给生产代码加兼容分支。
同时把 `getCover` 的健康缓存回读移到 `runSingle` 之后，避免导入闸门场景在请求刚发出时
提前 await 改变 `busyCount` 的可观察时序。定向复跑
`node --test --test-concurrency=1 --test-reporter=tap tests/integration/import/783-cover-drain.test.js tests/integration/b12/884-corrupt-cover-rebuilds.test.mjs`
→ `# pass 3 / # fail 0`；B12 全量加该相邻用例 → `# pass 49 / # fail 0`。

## 结构声明

- 未新增 `extends`：本报告改动文件全部为既有模块内修改或独立用例文件，没有新继承边。
- 未登记全局/模块级可变状态：`src/server/download/deferred-request.js` 的 `forced` 是
  `createDeferredRequests` 工厂调用内的闭包局部集合，随工厂实例创建/消亡，非模块级；
  唯一新增的跨请求节流位沿用 `http/routes.js:116` 已登记的 `@state-holder archived-review`，
  读写仍全在该装配闭包内。
- 无兼容层/旁路：名称序枚举与缓存可用性判定各收敛为一处，删除了路由层重复枚举与
  生成器重复缓存探测；人工重下只走既有 `/api/library/redownload`，复查只走既有
  `deliverResult → applyAccountChange`，没有新增兜底分支或后台迁移修补。

## 最高要求表态

本次改法未违反最高要求第 2—5 项：
- 第 2 项（模块化）：依赖仍单向（identity/names→platform/priority、http→各域公开导出、
  generator→image/format、download/service→deferred 注入面、web→download-actions），
  单一职责按功能边界收敛重复表示，新增复用全为函数/事件/组合装配，无 `extends`，
  无新增未登记全局可变状态；12 个代码后缀 `>20000 B` 为 0。
- 第 3 项（禁止补丁套补丁）：每条规则只有一个权威实现，删除重复的名称序枚举与缓存探测，
  未以覆写/兼容层/后置迁移修缮基线。
- 第 4 项（禁止给不存在的东西加判定/校验）：所有新判定均有真实调用方与反例用例；
  无不可达分支、无对未来假设的回退；删除了无生产读者的 `recordWrites`。
- 第 5 项（良好的修改空间）：同一事实单点表示（证据谓词、换名清单、缓存可用性、人工 force 意图、
  复查对象与恢复写面），每条修法落在承载该问题的既有职责文件，改动面可控。

seq=5/5 gate=PASS

