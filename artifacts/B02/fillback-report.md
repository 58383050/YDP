# B02 账目回填报告（fillback r6→r7 全量重写轮）

日期：2026-11-09。轮次性质：B02 代码轮收尾后的账目回填（里程碑回填，BATCH_PLAN.md §6 里程碑回填三条全文适用）。
判据 = 项目最高要求（五项原文照抄，`AGENTS.md` 顶部，2026-11-04 定）：

1. **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖；本批对应的**原始 grill 勾选表**行全部勾满（`_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv`，536 行 G-CAND；项目工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，逐行填实现位置／实际证据／状态；工作副本另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4，与 G 行同为收口判据）。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

前置状态：代码轮一审 r7 `PASS / 0`；二审 r4 `FAIL / 1`，唯一阻断 R4-E01 为**证据可得性**（无 r5 快照可比对「其余行未变」），非代码缺陷。本轮全量重写 `fill.json`，自身给出改前/改后完整哈希链，R4-E01 由本轮取代。

---

## §0 基线复算 + 哈希链 + 逐行差异摘要

### 0.1 基线复算（改前）

- 快照 `artifacts/B02/snapshots/fill-pre-fillback-r6.json` 实测 SHA-256 = `bdd50bf79de728a90998d79d38aa9d81e8b0551c4e540277b5e5b4b449ce51f1`，145020 B——与派单所载 `BDD50BF79DE728A90998D79D38AA9D81E8B0551C4E540277B5E5B4B449CE51F1` 一致。
- 改前 `artifacts/B02/fill.json` 与该快照**逐字节一致**（同哈希同字节数），改前态无漂移。
- 改前判定分布：未实现 71 / 不涉及 4（75 行）。

### 0.2 改后

- `artifacts/B02/fill.json` SHA-256 = `f70bac01bdb6fe91d6213b4e7619dd5a7123e8f4a50b75f5fe54e6caf96fbf1c`，160380 B。
- 改后判定分布：**已实现 22 / 待依赖 13（depends 结构化数组）/ 不符 0 / 未实现 36 / 不涉及 4**（75 行全覆盖，`verify-batch-table.mjs B02` 统计同值）。
- 派单预期「约 40 已实现」与本轮终态（22 已实现 + 13 待依赖 = 35 行有可运行交付证据）的差异说明：`works/metadata.js`、`works/availability.js`、`priority.js`、`adapters/registry.js`、`network-health.js`（verifyLine/pickHealthyLine）五组符号**交付了但无生产调用方**（§2 扫描②），其对应行按分支 D (乙) 不得判已实现、且 (b) 不成立不得写待依赖——以证据为准，落在哪就是哪，不按预期凑数。

### 0.3 逐行差异摘要（57 行改写 / 18 行未动）

**status 翻转 35 行**（改前全部「未实现」）：

- → **已实现 22 行**：seq 13（G-CAND-17）、65（G-CAND-71）、91（G-CAND-97）、594（GM-012）、599（GM-082）、601（GM-086）、605（GM-210）、606（GM-216）、607（GM-231）、815（GM-178）、816（GM-179）、819（GM-189）、820（GM-192）、821（GM-196）、823（GM-214）、1082（R09-CACHE-01）、1090（S03-1）、1095（S08）、1096（S08-1）、1097（S08-2）、1098（S08-3/Pixiv）、1099（S08-3）。
- → **待依赖 13 行**：seq 90（→B04/B05/B06）、92（→B04/B05/B06）、93（→B05/B06）、94（→B05/B06）、602（GM-087→B05）、811（GM-119→B05）、812（GM-134→B08）、813（GM-135→B06）、818（GM-188→B05/B06）、1044（G16→B08）、1081（=90）、1083（=92）、1084（=93）。

**status 保持「未实现」、仅重写 loc/ev 22 行**（改前 loc 多为「无代码；将来落 B02/M03」——本轮按当前源码改为「已交付符号面 + 乙类缺链 / 基线缺件不可核」的精确判定）：seq 9、49、60、76、88、595、598、603、604、608、609、610、611、612、613、814、822、824、1036、1072、1091、1094。

**未动 18 行**：seq 95—104、1085—1088（14 行，整簇移交 B05-03 的移交登记原样维持——本轮复核 src/ 全仓仍无详情专属通道任何代码，登记继续成立）；seq 596、597、600、817（4 行「不涉及」，撤销性证据即其正文自身，note 13 已登记证据编号与哈希，维持原样）。

notes 改动：note 0（原「工程零产品代码」判断已失效）替换为回填轮改判基础；追加两条（新增三列跨批登记、分支 D 适用面提示）。其余 20 条登记类 notes（notes[1..20]）逐字保留。（整改 r7 更正：原追加 4 条中 `notes[21]≡notes[23]`、`notes[22]≡notes[24]` 两组逐字重复已删，净追加 2 条、notes 25→23；详见 `fillback-fix-report-r7.md` §1 R1-E02。）

---

## §1 判定总表（75 行）

| seq | 规则ID | status | 依赖批 | 一句理由 |
|---:|---|---|---|---|
| 9 | G-CAND-09 | 未实现 | — | 甲段（仅 .com、无 .net 入口）缺席可证；乙段（失败标识/重试/通知）无生产链，K 客户端未接线 |
| 13 | G-CAND-17 | 已实现 | — | 甲类：逐位停用/恢复功能缺席可证；保留面载体（启动查新/池内后台优先级）生产运行 |
| 49 | G-CAND-54 | 未实现 | — | 甲段缺席可证；保留段 S06-B 线路验证/切换无生产调用方；S04-A→B04、G-CAND-36→B08 |
| 60 | G-CAND-65 | 未实现 | — | disable/enable/runVerification 均 0 生产调用方，取数链不读 state，关闭无运行效果 |
| 65 | G-CAND-71 | 已实现 | — | 甲类：无历史表缺席可证；「按 209/309 更新」＝保留型载体已交付（运行面归 604/609 行） |
| 76 | G-CAND-82 | 未实现 | — | 解析器 0 生产调用方；登记/调序/选源消费均未接线（B10 未建） |
| 88 | G-CAND-94 | 未实现 | — | 实例验收流水线 0 生产调用方（无添加实例入口） |
| 90 | G-CAND-96 | 待依赖 | B04/B05/B06 | 启动查新生产链已交付；缺 B05 展示面、B04 门控（636/637）、B06 恢复（1070） |
| 91 | G-CAND-97 | 已实现 | — | sweep→compress 生产链（组合根启动钩子）；三前置回收/原子写/VACUUM 全落地 |
| 92 | G-CAND-98 | 待依赖 | B04/B05/B06 | 端口池/六项核验/换口纪律生产运行；缺 B04 出口观测（seq 239）与 B05/B06 图片消费方 |
| 93 | G-CAND-99 | 待依赖 | B05/B06 | 每口 3 槽池内实现已交付；图片传输任务发起方未建 |
| 94 | G-CAND-100 | 待依赖 | B05/B06 | rankOf 仲裁（防饿死 [选择]3）已交付；前台任务发起方未建 |
| 95—104 | G-CAND-101…110 | 未实现 | — | 整簇移交 B05-03（SR-B03 终局裁定），本批零实现（登记原样） |
| 594 | GM-012 | 已实现 | — | 绑定补捞生产链：onAccountAdded→onArtistAccountBound→runBackfill→admission 同一准入 |
| 595 | GM-060 | 未实现 | — | 换源运行链无生产调用方（availability/priority.pick 均 TEST_ONLY） |
| 596 | GM-068 | 不涉及 | — | 正文即撤销证据「本题为旧规则；以Q216最新规则为准」（note 13） |
| 597 | GM-069 | 不涉及 | — | 同 596 |
| 598 | GM-076 | 未实现 | — | previewFallbackPermitted 0 生产调用方；预览面 B05、正式下载面 B06（notes 16/17） |
| 599 | GM-082 | 已实现 | — | 甲类：全仓无成人/R18 过滤判定（关键词 0 命中；准入判据集无分级项） |
| 600 | GM-084 | 不涉及 | — | 同 596 |
| 601 | GM-086 | 已实现 | — | work_version 载体＋插行链生产可达（backfill→admission→versions） |
| 602 | GM-087 | 待依赖 | B05 | 再发现 versioned 路径生产链已交付；「进入瀑布流」展示面在 B05 |
| 603 | GM-208 | 未实现 | — | isWorkFullyUnavailable 0 生产调用方；本地预览/卡片展示面在 B05/B06 |
| 604 | GM-209 | 未实现 | — | applyVisit 0 生产调用方——再访问生产链（refresh→admission）不经过 metadata |
| 605 | GM-210 | 已实现 | — | 甲类：无定时器/回访任务（setInterval 全仓仅登录轮询） |
| 606 | GM-216 | 已实现 | — | 甲类：全仓无作品 AI 过滤（ai-proposals.js 属 B03 归属域，不同对象） |
| 607 | GM-231 | 已实现 | — | 甲类：scan_missing 归临时＋唯一置失效入口拒绝非确认输入＋全仓无扫描删除路径 |
| 608 | GM-296 | 未实现 | — | 甲段缺席可证；乙段（确认后置失效动作）0 生产调用方 |
| 609 | GM-309 | 未实现 | — | applyTagsFromVisit 0 生产调用方（同 604） |
| 610 | GM-310 | 未实现 | — | priority.pick('tag') 0 生产调用方 |
| 611 | GM-311 | 未实现 | — | 同 609 |
| 612 | GM-312 | 未实现 | — | 旧版标签展示基线不可核＋展示面 B05 未建 |
| 613 | GM-329 | 未实现 | — | 甲段缺席可证；乙段（再访问替换）0 生产调用方 |
| 811 | GM-119 | 待依赖 | B05 | 缓存读写面生产运行（refresh 差分基）；断网浏览读取面在 B05 |
| 812 | GM-134 | 待依赖 | B08 | 失效检测→factJournal 生产链已交付；提醒展示面在 B08 |
| 813 | GM-135 | 待依赖 | B06 | 恢复事件位生产链已交付（activateSession→recoveryConsumer）；任务恢复执行面 RUN-04（1070）在 B06 |
| 814 | GM-174 | 未实现 | — | 旧项目多实例机制包内不可核（note 19 缺件），「保持」不可证 |
| 815 | GM-178 | 已实现 | — | ping 端点＋ConnectionBanner（App.vue 挂载）＋EventSource 原生重连，覆盖层不清空已显示 |
| 816 | GM-179 | 已实现 | — | api.js 失败明示 throw、按钮不置灰、无离线队列（缺席可证） |
| 817 | GM-180 | 不涉及 | — | choice 逐字「取消」，无可施工对象（原登记维持） |
| 818 | GM-188 | 待依赖 | B05/B06 | 池内 tier 分级生产运行（后台任务已消费）；前台任务发起方未建 |
| 819 | GM-189 | 已实现 | — | LIMITS 全键溯源＋Object.freeze 无配置项；eligible/grant/switchPort 生产消费 |
| 820 | GM-192 | 已实现 | — | 甲类：无 beforeunload 钩子；抓取轮次唯一触发位＝进程启动 |
| 821 | GM-196 | 已实现 | — | Retry-After 只采集不判定；429→markRateLimited 冷却生产链 |
| 822 | GM-212 | 未实现 | — | 负向面（仅回环绑定）已交付生产；「保持旧版地址/端口」基线缺件不可核（note 19） |
| 823 | GM-214 | 已实现 | — | 甲类：无自启代码（package.json scripts 枚举）；标签关闭不停止后端＝无停机逻辑 |
| 824 | GM-215 | 未实现 | — | 旧版打开浏览器方式不可核（note 19）；当前无实现可对照 |
| 1036 | G09 | 未实现 | — | 序表种子已落；解析器 0 生产调用方，两套顺序未在运行期约束选源 |
| 1044 | G16 | 待依赖 | B08 | P/D 登录入口＋Y 拒绝＋失效检测生产链已交付；重要提醒区展示面在 B08（G29 seq 1053） |
| 1072 | RUN-06 | 未实现 | — | 正式面/名称/标签维消费链未接线；验收流水线无调用方；K403=pending_verification 如实 |
| 1081 | R09-FRESH-01 | 待依赖 | B04/B05/B06 | 与 seq 90 同一判定（双重登记，单实现收敛） |
| 1082 | R09-CACHE-01 | 已实现 | — | 与 seq 91 同一判定（双重登记） |
| 1083 | R09-PORT-01 | 待依赖 | B04/B05/B06 | 与 seq 92 同一判定（双重登记） |
| 1084 | R09-IMAGE-SHARED-03 | 待依赖 | B05/B06 | 与 seq 93 同一判定（双重登记） |
| 1085—1088 | R09-DETAIL-BG-01/G-CAND-108/109/110 | 未实现 | — | 与 seq 97/102/103/104 同行移交登记（原样） |
| 1090 | S03-1 | 已实现 | — | P/Y/D 种子 active＋platformClient 生产组装＋无总开关（缺席可证）；K 不冒充 |
| 1091 | S03-2 | 未实现 | — | 解析器 0 生产调用方；调序/登记/消费运行面均未接线 |
| 1094 | S06 | 未实现 | — | isLineFault 已入生产换口判定；verifyLine/pickHealthyLine 0 调用方——切换/回退未整合 |
| 1095 | S08 | 已实现 | — | 甲类：三子功能独立落点无互推；会话/验证协议单一实现无覆盖 |
| 1096 | S08-1 | 已实现 | — | 表无备注列＋无改名端点＋无输入控件（缺席可证）；三字段白名单 SELECT 列面→routes→AccountPanel |
| 1097 | S08-2 | 已实现 | — | 二次确认 400 门→disableAccount 事务→sessionDisabled 同账号作用域，全链生产可达 |
| 1098 | S08-3/Pixiv | 已实现 | — | 受控浏览器→自动提取→UID 校验→加密保存→激活复用全链生产可达 |
| 1099 | S08-3 | 已实现 | — | 入口整合 AccountPanel；独立登录浏览器入口缺席可证；Pixiv 流程保留（同 1098 链） |

---

## §2 两次机械扫描结果

### 2.1 扫描①——拟判「已实现」行的最后一跳生产消费方（grep 实测，src/ 排除 tests/）

| 行 | 最后一跳符号 | 生产消费方（文件:行 / 唯一 grep 字面） |
|---|---|---|
| 13 | `startupRefresh.startRound` | src/server/main.js 启动钩子（字面 `qualifyPixivPorts(auth.accountUid).then(() => startupRefresh.startRound())`，全仓唯一调用位）；tier 消费＝port-pool.js:178-184 rankOf |
| 65 | metadata.js 当前值容器（保留型载体） | 保留型不要求调用链（分支 D 甲）；任务日志载体 fact-journal append←main.js publishLoginFact |
| 91 | `cacheGovernor.sweep` / `compress` | src/server/main.js 组合根字面（`cacheGovernor.sweep({ managedUids, inFlightKeys: () => startupRefresh.inFlightCacheKeys() })`） |
| 594 | `admission.admitSourceRecord` | works/backfill.js:16（runBackfill 逐条准入）← main.js `platformBackfill.runBackfill(platform, async () => records)`；触发位 main.js `onAccountAdded: (fact) => onArtistAccountBound(fact)` |
| 601 | `versions.insertVersion` | works/admission.js:226/240（insertVersionRows）← backfill.js:16 admitSourceRecord（同 594 链） |
| 815 | `connection.ping` | platform/routes.js:74（GET /api/platform/connection）← main.js `createPlatformRoutes({ …, connection: createConnectionState() })`；前端 ConnectionBanner.vue check()←App.vue `<ConnectionBanner />` 挂载行 |
| 816 | `readOk`（api.js:8） | api.js 各请求函数；requestDisable←AccountPanel.vue disableAccount（data-testid=disable-ok） |
| 819 | `LIMITS.*` | src/server/main.js:102（PORT_CANDIDATES 循环）；port-pool.js:125/127/134-137/263/267 |
| 821 | `markRateLimited` | port-pool.js:309（run 内 429 分支，池内生产路径）；`retryAfter` 采集←http-get.js:91 collectHeaders（:66/:76 消费） |
| 1082 | 同 91 | 同 91（双重登记单实现） |
| 1090 | `platformClient` | src/server/main.js 组合根函数（origin 唯一来源字面）；经 recordFetcher/startupRefresh 注入（main.js:127/171）进入 pool.run 生产链 |
| 1096 | `repo.listAccounts`（platform） | platform/routes.js:16（GET /api/platform/accounts）← src/web/api.js fetchAccounts←AccountPanel.vue |
| 1097 | `repo.disableAccount` / `login.sessionDisabled` | platform/routes.js:42/43（POST disable）← api.js requestDisable←AccountPanel 二次确认流 |
| 1098 | `login.startLogin` | platform/routes.js:53（POST /api/platform/login）← api.js requestLogin←AccountPanel（login-P/login-D） |
| 1099 | AccountPanel 挂载 | src/web/App.vue `<AccountPanel v-else-if="route.page === 'platform'" />` 挂载行 |

缺席断言类（已实现行的证据是「不存在」而非调用链）：599（R18 过滤 0 命中）、605/606（定时回访/AI 过滤 0 命中）、607（扫描删除路径 0 命中＋置失效门拒绝）、820（beforeunload 0 命中）、823（自启 0 命中）、1095（互推代码 0 命中）。

### 2.2 扫描②——`node tools/verify-readers.mjs` 只定义符号清单与逐个归判

末行：`PASS ZERO-READER keys=542`；统计行：`判定：ZERO_READER 0 / TEST_ONLY 87 / 通过 455`。

platform 域 TEST_ONLY（src=0）符号逐个归判：

| 符号 | 归判 |
|---|---|
| createPriorityResolver.orderFor/availableSources/registerNewSource/reorder | 乙类缺链 → seq 76/1036/1072/1091/610 判**未实现**（本报告 §1） |
| createAdapterRegistry.getState/listStates/disable/enable/validateInstanceInput/runVerification | 乙类缺链 → seq 60/88 判**未实现** |
| createAvailability.getSource/listByWork/markTemporaryFailure/markRecovered/confirmSourceDeletion/isWorkFullyUnavailable | 乙类缺链 → seq 603/608/613 判**未实现**；607 的甲类缺席断言不依赖其调用链 |
| createMetadata.applyVisit/applyTagsFromVisit | 乙类缺链 → seq 604/609/611/613 判**未实现**；65 的保留型载体引用不要求调用链 |
| createVersions.listByWork/getVersion | 按行读面备用（601「删除或更新一版不影响另一版」的载体面）；插行主链 insertVersion 有生产消费（admission） |
| verifyLine.lineFault / pickHealthyLine.line | 乙类缺链 → seq 1094/49 判**未实现**（isLineFault 例外：port-pool.js:261 生产消费） |
| createPortPool.setExitMapping | 待依赖供给缺口 → seq 92/1083 depends B04（seq 239 G-CAND-251） |
| createPortPool.acquire / switchPort / markRateLimited | 池内 `run()` 内部生产消费（port-pool.js:292/315/309）——扫描器按返回对象属性访问计数故标 TEST_ONLY，实际有生产路径，不构成缺链 |
| createAccountLogin.verifyStored | 复用路径备用（存储凭据在线核验）；1044/812 的检测面经 markSessionInvalid/verifySession 生产可达 |
| createPixivClient.fetchIllust、createMoebooruClient.fetchArtist/fetchTag、createDanbooruClient.fetchArtist | 名称/标签维取数面备用 → 消费行（610/612/1091 等）判未实现 |
| createKonachanClient | 0 生产调用方（K 未接线）→ seq 9 乙段缺链，判未实现 |

（非 platform 域的 TEST_ONLY 符号属 B03/B04 域账目，不在本轮回填范围。）

### 2.3 B02 域测试（本轮实跑）

`node --test "tests/unit/platform/**/*.test.js" "tests/integration/platform/**/*.test.js"` → **tests 177 / pass 176 / fail 0 / skipped 1**（skip＝本机 8 候选口被占用的环境自适应分支），与派单所载主控实跑结果一致。测试证据只证明「符号行为符合用例断言」，不构成生产调用链证据——生产链证据以 §2.1 为准。

---

## §3 逐行证据（按 seq 顺序）

体例：**义务段**（规则原文关键句，逐字）→ **交付事实** → **ev 源码原文**（与本轮 `fill.json` 对应行 ev 字段逐字一致）→ **判定**。18 行未动行（95—104、1085—1088、596/597/600/817）只列登记要点；其余 57 行全文。跨批可变文件（src/server/main.js、src/web/App.vue）一律用「文件＋唯一可 grep 字面」锚定，不用裸行号。

### seq 9｜G-CAND-09｜未实现
义务段：「新版K（Konachan）来源目标仅使用konachan.com，不提供konachan.net…」；「遇到.com端访问失败…时按照已有真实错误与恢复处理Locked进行标识、重试/通知」。
交付事实：konachan.js 白名单单一常量＋解析复用 yandere.js；迁移种子 K=pending_verification；负向扫描 PASS。乙段：createKonachanClient 0 生产调用方，K 客户端未接线。
ev 源码原文（konachan.js:10-14）：
```js
export const KONACHAN_ORIGIN = 'https://konachan.com';

export function createKonachanClient({ headers } = {}) {
  return createMoebooruClient({ origin: KONACHAN_ORIGIN, headers });
}
```
ev 源码原文（009_platform.sql:71）：`  ('K', 'pending_verification', 'https://konachan.com');`
扫描证据：`node tools/scan-konachan-net.mjs` → `PASS konachan-net hits=0（K 目标域仅 konachan.com）`；grep createKonachanClient src/ 仅定义 1 命中。
判定：甲段缺席可证；乙段无生产链 → **未实现**。

### seq 13｜G-CAND-17｜已实现
义务段：「不新增“逐位画师手动停用/恢复今后自动查新”的业务功能；依照已Locked的画师抓取、增量发现、优先级和后台自动机制运行。」
交付事实：managedAccounts 无开关位；routes 无查新开关端点；启动查新作业生产运行（唯一触发位＝组合根启动钩子）；抓取任务 tier:'background' 经池仲裁。
ev 源码原文（refresh.js:44-51）：
```js
  function managedAccounts() {
    return db
      .prepare(
        `SELECT account_uid, display_name FROM account
          WHERE platform = 'P' AND status = 'active' ORDER BY id`,
      )
      .all();
  }
```
ev 源码原文（src/server/main.js 启动钩子字面，全仓唯一 startRound 调用位）：
```js
  const roundJob = auth
    ? qualifyPixivPorts(auth.accountUid).then(() => startupRefresh.startRound())
    : Promise.resolve(startupRefresh.startRound());
```
ev 源码原文（refresh.js:65）：`    const task = { kind: 'ajax', category: 'catalog', tier: 'background', accountUid: auth.accountUid, batchCount: 0 };`
判定：甲类（否定＋保留）缺席可证＋载体 B02 内生产运行 → **已实现**。

### seq 49｜G-CAND-54｜未实现
义务段：「不新增对单个图源主动手动只读连通性测试；保留S06-B自动网络自愈、S04-A仪表盘、G-CAND-36=A脱敏诊断包与既定真实失败说明，403/429不得绕过。」
交付事实：routes.js 端点枚举即证据；S06-B 的 verifyLine/pickHealthyLine 0 生产调用方（仅 isLineFault 入生产换口判定）。
ev 源码原文（routes.js:1-9）：
```js
// B02 /api/platform/* 端点装配（方案卷一 §3.1；只有本批已有调用方，不为 B10/B08 预留）：
// - GET  /api/platform/accounts                账号列表，恰三字段白名单（1096）
// - POST /api/platform/accounts/:platform/:accountUid/disable
//                                              停用账号（稳定账号标识沿链传递）；缺 confirm:true
//                                              即 400、无凭据删除动作（1097；二审 r4 D3）
// - POST /api/platform/login                   发起 P/D 登录（同平台在途去重）（1098/1099/1044）
// - GET  /api/platform/login/:flowId           登录流程状态（1098）
// - GET  /api/platform/connection              连接 ping（815/816，M7 接线 connection-state）
// 不新增：「测连通」诊断入口（49）、独立登录浏览器导航/管理入口（1099）、优先级/适配器开关设置端点（B10）。
```
扫描证据：`TEST_ONLY pickHealthyLine.line (src/server/platform/network-health.js:34) src=0 tests=2`。
判定：甲段缺席可证；保留段不全 → **未实现**。

### seq 60｜G-CAND-65｜未实现
义务段：「未来新增、经过正式内置与合法访问验收的站点适配器默认启用，并可由用户单独关闭这个未来新增图源，关闭仅阻止该新源后续合法来源发现/抓取，不删除既有管理数据…」
交付事实：状态载体与 disable/enable 动作已交付（只动 state 不删数据）；但 runVerification/disable/enable 0 生产调用方，且取数链不读 state。
ev 源码原文（registry.js:41-47）：
```js
  function disable(source) {
    withTransaction(db, () => {
      const row = getState(source);
      if (!row) throw Object.assign(new Error('unknown_source'), { status: 404 });
      db.prepare("UPDATE source_adapter SET state = 'disabled' WHERE source = ?").run(source);
    });
  }
```
ev 源码原文（src/server/main.js platformClient 组装字面，全仓唯一取 origin 位）：
```js
    const origin = db.prepare('SELECT target_domain FROM source_adapter WHERE source = ?').get(source)?.target_domain;
```
（不读 state。）扫描证据：`TEST_ONLY createAdapterRegistry.disable … src=0 tests=2`、`TEST_ONLY createAdapterRegistry.runVerification … src=0 tests=4`。
判定：(b) 不成立 → **未实现**（不写待依赖）。

### seq 65｜G-CAND-71｜已实现
义务段：「不新增已收录作品标签变化的独立历史版本记录，继续于正常再访问时按GM209/309更新当前标签，保留必要任务日志，不主动重访旧作品。」
交付事实：work_meta 当前值容器无历史表；保留型载体 metadata.js 已交付；任务日志载体 fact-journal；无回访调度。
ev 源码原文（metadata.js:1-5 头注）：
```js
// work_meta 是当前值容器（PRIMARY KEY work_id），无历史表（65）；写入只在正常抓取再次访问时机
// （604 (5)/609 (1)），无批量回访入口（605 (1)——调度任务类型负向断言见 refresh 用例）。
```
ev 源码原文（009_platform.sql:39-45）：
```sql
-- 604/605/609/65/611：当前值覆盖，无历史表（65）、只落单源标签（611）。
CREATE TABLE work_meta (
  work_id INTEGER PRIMARY KEY REFERENCES work(id),
  tags_json TEXT,
  meta_source TEXT,
  updated_at INTEGER NOT NULL
);
```
判定：甲类（否定＋保留，不要求生产调用链）→ **已实现**（运行面判定归 seq 604/609 行，单一事实单一表示）。

### seq 76｜G-CAND-82｜未实现
义务段：「…新图源在图片来源及名称/标签来源两条既有优先级序列中默认排到队尾；允许用户分别调整…但既有P、Y、D三者的相对次序严格保留…」
交付事实：三序表种子＋解析器全量已交付；解析器四符号 0 生产调用方。
ev 源码原文（priority.js:31-45 registerNewSource）：
```js
  function registerNewSource(source, { now } = {}) {
    withTransaction(db, () => {
      for (const dimension of ['image', 'name', 'tag']) {
        const max = db
          .prepare('SELECT MAX(position) AS m FROM source_priority WHERE dimension = ?')
          .get(dimension).m;
        db.prepare(
          'INSERT INTO source_priority (dimension, source, position) VALUES (?, ?, ?)',
        ).run(dimension, source, (max ?? -1) + 1);
      }
      db.prepare(
        "INSERT INTO source_adapter (source, state, target_domain) VALUES (?, 'pending_verification', NULL)",
      ).run(source);
    });
  }
```
扫描证据：`TEST_ONLY createPriorityResolver.orderFor … src=0 tests=12`、`TEST_ONLY createPriorityResolver.registerNewSource … src=0 tests=3`、`TEST_ONLY createPriorityResolver.reorder … src=0 tests=4`。
判定：乙缺链 → **未实现**。

### seq 88｜G-CAND-94｜未实现
义务段：「用户输入的新实例须先经过实例级合法访问、实际协议兼容性、身份/账号隔离、认证权限、原图获取、作品/画师信息及抓取下载全流程验证，验证通过后才能作为正式可用来源；未通过不得显示为已支持或默认开启。」
交付事实：六阶段流水线全量交付；无「用户主动添加」入口，0 生产调用方。
ev 源码原文（registry.js:80-87）：
```js
  async function runVerification(source, instanceOrigin) {
    const origin = validateInstanceInput(instanceOrigin);
    const failed = [];
    const moe = `${origin}/post.json?limit=1`;
    // 1. 合法访问
    let res = await httpGet(moe, { timeoutMs: 8000 });
    let outcome = outcomeFromResponse(res);
    if (outcome !== 'ok') return { source, origin, passed: false, failedStage: STAGES.legalAccess, outcome, failed: mark(failed, STAGES.legalAccess, outcome) };
```
判定：乙缺链 → **未实现**。

### seq 90｜G-CAND-96｜待依赖（B04/B05/B06）
义务段（逐字关键句）：「每次Grill-me正常启动时，立即从现有有效缓存展示…；同时后台…对本次启动所管理的各Pixiv画师账号的作品列表分别进行一次在线新鲜性核验。…同一次启动对同一稳定Pixiv账号…去重…；…遇到网络、登录或429限流问题，保持旧缓存可浏览，将未完成在线核验作为未完成任务交给已Locked的合规退避…；…禁止恢复手动查新和定时每日查新。」
交付事实：启动查新生产链全量（唯一触发位、缓存先行同步发布、逐管理账号核验、同轮去重+单次重试、requires_login→812 单点、429→池冷却、pending 落 fact-journal）；无手动/定时查新。
ev 源码原文（main.js 启动钩子字面）：同 seq 13 引文（唯一触发位）。
ev 源码原文（refresh.js:144-152）：
```js
    // 缓存先行（同步发布，先于任何在线核验完成）：旧缓存保持可浏览，这里只报告就绪事实。
    const withCache = accounts.filter((a) => governor.readResponse(CACHE_KIND, cacheKey(a.account_uid)) != null);
    publish({
      type: 'refresh_cache_displayed',
      platform: 'P',
      accounts: accounts.length,
      withCache: withCache.length,
      at: now(),
    });
```
ev 源码原文（refresh.js:93-95）：
```js
    if (r.outcome === 'requires_login') {
      login.markSessionInvalid('P'); // 812 失效事实（login 域单点）；本轮不再重试该账号
      return { ok: false, reason: 'requires_login', retryable: false };
    }
```
判定：三条件 (a)(b)(c) 成立 → **待依赖**，depends=["B04","B05","B06"]（B05 缓存展示读取面；B04 GM-324/325 门控 seq 636/637；B06 RUN-04 seq 1070 恢复消费）。

### seq 91｜G-CAND-97｜已实现
义务段（关键句）：「仅在逐项证实其冗余或失效、没有在途/恢复任务依赖、且删除不会破坏离线浏览或引起历史全量重抓时执行。…JSON基准/last-good及SQLite增量层不能仅凭文件较旧或占空间而整体删除。…回收与数据库压缩的实施须具备一致性、原子性和失败恢复。不新增用户清理设置、磁盘预警或独立页面…」
交付事实：组合根启动一次 sweep→compress；三前置逐项回收；原子写；VACUUM；无设置/页面（缺席可证）。
ev 源码原文（src/server/main.js 组合根字面，唯一生产调用位）：
```js
  Promise.resolve()
    .then(() => cacheGovernor.sweep({ managedUids, inFlightKeys: () => startupRefresh.inFlightCacheKeys() }))
    .then(() => cacheGovernor.compress())
    .catch((err) => console.error('cache sweep failed', err));
```
ev 源码原文（cache-governor.js:77-84）：
```js
      // (a) 失效已证实：仅不可解析条目成为候选；一切可解析条目（无论多旧多大）全保。
      if (entry) continue;
      // (b) 无在途/恢复依赖。
      if (inFlight.has(key)) continue;
      // (c) 可重建且不引发全量重抓：仅托管账号的 profile/all 条目（经合法授权请求重建）；
      //     未托管账号不可可靠重建——保留。
      if (!managed.has(key)) continue;
```
ev 源码原文（cache-governor.js:36-41 原子写）：
```js
  function writeResponse(kind, key, value) {
    const entry = { kind, key, storedAt: now(), value };
    const tmp = `${entryPath(key)}.tmp-${process.pid}-${Math.random().toString(36).slice(2)}`;
    fs.writeFileSync(tmp, JSON.stringify(entry), 'utf8');
    fs.renameSync(tmp, entryPath(key));
```
ev 源码原文（cache-governor.js:91-93）：`  function compress() { db.exec('VACUUM'); }`
判定：乙类生产链 → **已实现**。

### seq 92｜G-CAND-98｜待依赖（B04/B05/B06）
义务段（关键句）：「Pixiv全链路统一采用最多8个候选专用代理端口（旧源码候选7911～7918…）…端口必须经过实际监听、有效Cookie、目标资源访问授权、出口健康、独立IP/账号隔离及当前冷却状态核验…应先在其余已核验且当前可用的端口中依次尝试最多4个不同备用端口…对429和其他服务端限流须严格遵守GM-196冷却/退避…401/403/404等应保留账号权限、资源可见性与真实性核验…」
交付事实：8 口常量＋六项资格逐口实际核验＋完整换口纪律 run()＋Ajax 限速参数，生产消费＝refresh/backfill 的 pool.run。
ev 源码原文（port-qualification.js:52-61）：
```js
    if (listener && cookies && accountUid) {
      try {
        const v = await verifySession({ accountUid, cookies, egress: { kind: 'port', port } });
        probe = v.ok ? 'ok' : (v.reason ?? 'unknown');
        const m = STATUS_REASON_RE.exec(probe);
        const status = m ? Number(m[1]) : null;
        if (v.ok) {
          cookieAccountUid = accountUid; // 既有权威校验通过＝Cookie 有效（不以存在冒充有效）
          exitHealth = true;
          resourceAccess = true;
          cooldownClear = true;
```
ev 源码原文（port-pool.js:259-263）：
```js
  function switchPort({ port, outcome, tried, accountUid }) {
    if (outcome === 'http_429') return { allowed: false, reason: 'rate_limit_cooldown_gm196' };
    if (!isLineFault(outcome)) return { allowed: false, reason: 'not_a_switchable_failure' };
    const used = tried ?? [port];
    if (used.length - 1 >= LIMITS.MAX_ALTERNATE_PORTS) {
      return { allowed: true, next: null, reason: 'alternates_exhausted' };
    }
```
ev 源码原文（limits.js:13-15）：
```js
  PORT_CANDIDATES: Object.freeze([7911, 7912, 7913, 7914, 7915, 7916, 7917, 7918]),
  // R09-PORT-01：「依次尝试最多4个不同备用端口」
  MAX_ALTERNATE_PORTS: 4,
```
判定：(a)(b) 成立、(c)＝B04 出口观测登记（seq 239 G-CAND-251——未登记则隔离未核验、整口如实不合格并暂停，port-qualification.js:80-83）＋B05/B06 图片消费方 → **待依赖**，depends=["B04","B05","B06"]。

### seq 93｜G-CAND-99｜待依赖（B05/B06）
义务段（关键句）：「…每个经过身份、Cookie/权限、网络与冷却验证的端口，合计最多允许3个正在进行的图片传输。三个槽位属于该端口所有共享图片任务共同争用的总额，不是封面3个加预览3个加原图3个…」
交付事实：IMAGE_SLOTS_PER_PORT=3＋eligible/grant/release 计数＋类别面收口（detail 即抛错）；图片任务发起方未建。
ev 源码原文（limits.js:16-19）：
```js
  // R09-IMAGE-SHARED-03（GM-189 后发例外，定点覆盖旧「每口2个传输槽」）：「每个经过身份、
  // Cookie/权限、网络与冷却验证的端口，合计最多允许3个正在进行的图片传输」——封面/预览/原图
  // 共争总额，不是各类各3。
  IMAGE_SLOTS_PER_PORT: 3,
```
ev 源码原文（port-pool.js:124-131）：
```js
    if (task.kind === 'image') {
      if (s.imageSlots >= LIMITS.IMAGE_SLOTS_PER_PORT) return false;
      if (
        task.batchCount > LIMITS.IMAGE_LARGE_BATCH_MIN_SIZE &&
        now() - s.lastLargeImageStart < LIMITS.IMAGE_LARGE_BATCH_MIN_INTERVAL_MS
      ) {
        return false;
      }
      return true;
    }
```
判定：**待依赖**，depends=["B05","B06"]。

### seq 94｜G-CAND-100｜待依赖（B05/B06）
义务段（关键句）：「当Pixiv前台当前正在等待的高清预览，与用户主动提交的正式原图下载同时竞争一个合格图片端口的下一个共享传输槽位时，优先为当前高清预览分配新空闲槽位；正式原图下载继续属于高优先级，必须获得持续且可检验的公平执行机会…不能…无限期排队或饿死。」
交付事实：rankOf 仲裁序＋arbitrate 只影响等待者不中止在途＋FAIRNESS_WAIT_MS=30000（[选择]3，note 12 登记）；前台任务发起方未建。
ev 源码原文（port-pool.js:176-184）：
```js
  // 仲裁序（seq 94 (1)(2)(3) + GM-188）：0＝等待超阈值的正式下载（防饿死收敛）→ 1＝当前高清预览
  // → 2＝正式下载 → 3＝后台；同级 FIFO（后台内部顺序保留，封面不取消）。
  function rankOf(waiter, at) {
    const { tier } = waiter.task;
    if (tier === 'download' && at - waiter.enqueuedAt >= FAIRNESS_WAIT_MS) return 0;
    if (tier === 'preview') return 1;
    if (tier === 'download') return 2;
    return 3;
  }
```
判定：**待依赖**，depends=["B05","B06"]。

### seq 95—104、1085—1088｜未实现（登记原样维持）
义务要点：详情预览与导航整簇（直通/LIFO/专属通道/24h 临时缓存/进程退出清空/缓存复用）。交付事实：src/ 全仓 grep 0 命中（本批零实现）；port-pool.js:217-224 对 image category=detail 即抛错（专属通道边界明确不归本池）。
ev 源码原文（port-pool.js:217-221）：
```js
  function acquire(task, { onlyPort = null } = {}) {
    // 类别面（seq 93 (3) 例外边界）：图片仅三类；详情专属通道不归本池（移交 B05-03，卷三 §7）。
    if (task.kind === 'image' && !IMAGE_CATEGORIES.has(task.category)) {
      throw new Error(`image_category_not_in_pool:${task.category}`);
    }
```
判定：整簇移交 B05-03（SR-B03 终局裁定）→ **未实现**（随 B05-03 收口回填）。

### seq 594｜GM-012｜已实现
义务段：「补入新绑定平台账号的历史作品按既有准入和去重规则进入候选；即使严格筛选也允许历史补扫发现的合格作品纳入。」
交付事实：绑定写入唯一触发位→历史回捞→同一准入权威实现；结果/失败落 fact-journal。
ev 源码原文（src/server/main.js 注入字面＋onArtistAccountBound）：
```js
  onAccountAdded: (fact) => onArtistAccountBound(fact),
```
```js
function onArtistAccountBound({ platform, accountUid }) {
  const job = (async () => {
    if (platform === 'P') {
      const auth = pixivAuthorization();
      if (!auth) throw new Error('no_credential');
      await qualifyPixivPorts(auth.accountUid);
      return recordFetcher.fetchAccountRecords('P', accountUid, auth.accountUid);
    }
    return recordFetcher.fetchAccountRecords(platform, accountUid);
  })();
  job
    .then((records) => platformBackfill.runBackfill(platform, async () => records))
    .then((r) => factJournal.append({ type: 'backfill_completed', platform, accountUid, total: r.total }))
    .catch((err) =>
      factJournal.append({ type: 'backfill_failed', platform, accountUid, reason: String(err?.message ?? err) }),
    );
}
```
ev 源码原文（backfill.js:14-16）：
```js
  async function runBackfill(platform, fetchRecords) {
    const records = await fetchRecords(platform);
    const results = records.map((record) => admission.admitSourceRecord(record, { now: now() }));
```
判定：乙类生产链 → **已实现**。

### seq 595｜GM-060｜未实现
义务段：「作品原来源永久失效而另一有效来源仍可用时按P>Y>D寻找可用来源；不要删除已有正式本地原图。」
交付事实：isConfirmedDeletion/pick 符号已交付；换源运行链 0 生产调用方；全仓 work* 四表 0 DELETE（甲段）。
ev 源码原文（failure.js:50-52）：
```js
export function isConfirmedDeletion(outcome) {
  return classifyOutcome(outcome) === 'permanent';
}
```
ev 源码原文（priority.js:85-90）：
```js
  function pick(dimension, isValid) {
    for (const source of orderFor(dimension)) {
      if (isValid(source)) return source;
    }
    return null;
  }
```
扫描证据：grep `DELETE FROM` src/server → 仅 attribution/identity/library/platform_credential 域命中，work/work_source/work_version/work_meta 四表 0 命中。
判定：乙缺链 → **未实现**。

### seq 596/597/600｜GM-068/069/084｜不涉及（原样）
撤销性证据即正文自身「本题为旧规则；以Q216最新规则为准。」（note 13 已登记出处与 textSha256；Q216＝GM-216 seq 606）。实质内容由 seq 606 行承载（note 14 互指登记）。

### seq 598｜GM-076｜未实现
义务段：「…封面或高清预览可以临时使用较低优先级的Yande.re（或Danbooru）来源；但正式下载必须坚持等待Pixiv恢复并按既定规则重试…只有Pixiv被可靠确认永久删除/下架时，正式下载才按P＞Y＞D采用仍有效的备选来源。」
交付事实：previewFallbackPermitted 许可判定已交付（跨源＋同页、待定行不冒充）；0 生产调用方。
ev 源码原文（failure.js:58-61）：
```js
export function previewFallbackPermitted(failedRow, candidateRow) {
  if (failedRow.source === candidateRow.source) return false; // 同源无回退意义
  return samePage(failedRow, candidateRow);
}
```
判定：乙缺链 → **未实现**（预览消费 B05、正式下载 B06，notes 16/17 移交登记）。

### seq 599｜GM-082｜已实现
义务段：「正常展示不额外过滤成人/R18内容。」
交付事实：全仓（server+web）r18/成人/adult 关键词 0 命中；准入判据集无内容分级项。
ev 源码原文（admission.js:4-7 头注）：
```js
// 归同判据（准入函数 admitSourceRecord 事内判定顺序，返回枚举五值，无模糊分支）：
//   (0) 同 (source, source_pid) 再发现 → 内容不变 'revisited'／变则新版本行 'versioned'，不进跨源步。
//   (1) work 级：①content_key（Y/D 原生 md5）与他源行相等，或 ②Y/D 原生 source 指回 P
//       （illust_id＝P 记录 source_pid）→ 入该 work；无 → 新建独立 work＝'independent'，不猜（D015）。
```
判定：甲类缺席可证 → **已实现**。

### seq 601｜GM-086｜已实现
义务段：「同一作品出现不同分辨率/不同内容版本时可保留独立版本及各自原始关联。」
交付事实：work_version 载体＋插行链生产可达＋按行读写面。
ev 源码原文（009_platform.sql:26-37）：
```sql
CREATE TABLE work_version (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  work_id INTEGER NOT NULL REFERENCES work(id),
  source TEXT NOT NULL,
  source_pid TEXT NOT NULL,
  resolution TEXT,
  content_key TEXT,
  source_work_id TEXT,
  page_key TEXT,
  page_basis TEXT CHECK (page_basis IS NULL OR page_basis IN ('pages_response', 'pximg_p_url', 'md5_equal')),
  created_at INTEGER NOT NULL
);
```
ev 源码原文（main.js 补扫触发链字面）：`.then((records) => platformBackfill.runBackfill(platform, async () => records))`
ev 源码原文（versions.js:27-36 insertVersion）：
```js
  function insertVersion({ workId, source, sourcePid, resolution, contentKey, sourceWorkId, pageKey, pageBasis, now }) {
    const result = db
      .prepare(
        `INSERT INTO work_version
           (work_id, source, source_pid, resolution, content_key, source_work_id, page_key, page_basis, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(workId, source, sourcePid, resolution ?? null, contentKey ?? null, sourceWorkId ?? null, pageKey ?? null, pageBasis ?? null, now);
    return result.lastInsertRowid;
  }
```
判定：乙类生产链 → **已实现**。

### seq 602｜GM-087｜待依赖（B05）
义务段：「旧PID出现新版本，若是后来新出现的有效内容，允许按原DPY新作品规则进入瀑布流。」
交付事实：再发现路径按实际版本事实证明，新事实插 versioned 行、旧行不动。
ev 源码原文（admission.js:144-151）：
```js
        // 旧 PID 新内容（602）：同一 work 下新版本行，各自保留分辨率与来源关联，不吞并、不改旧行。
        // r6 R3-B03：versioned ⟺ 实际新增了版本事实（versionIds 非空）——零插行不得虚报 versioned
        //（如提交页均为已证未变页），此时按再发现未变化处理（不触旧行）。
        const versionIds = insertVersionRows(existing.work_id, existing.id, record, now, prior);
        if (versionIds.length === 0) {
          return { result: 'revisited', workId: existing.work_id, workSourceId: existing.id };
        }
        return { result: 'versioned', workId: existing.work_id, workSourceId: existing.id, versionIds };
```
判定：(a)(b)(c) 成立（瀑布流展示面 B05）→ **待依赖**，depends=["B05"]。

### seq 603｜GM-208｜未实现
义务段：「当所有来源永久不可访问但本地已有正式原图时，瀑布流仍保留卡片和已下载状态，封面/预览可用本地原图。」
交付事实：isWorkFullyUnavailable 判定已交付；0 生产调用方；展示/本地取图面 B05/B06 未建。
ev 源码原文（availability.js:53-57）：
```js
  // 603 (1)：全部来源确认永久失效的判定（消费方 B05/B06；作品行不删、无作品级失效标记）。
  function isWorkFullyUnavailable(workId) {
    const rows = listByWork(workId);
    return rows.length > 0 && rows.every((r) => r.status === 'unavailable_confirmed');
  }
```
判定：乙缺链 → **未实现**。

### seq 604｜GM-209｜未实现
义务段：「正常抓取再访问已收录作品时，已有标签及其他真实存在的元数据发生变化则更新管理资料，不因元数据更新重下载原图或新增重复作品；不做旧作品定期全量回访（GM-210）。」
交付事实：applyVisit 实现已交付（只写 work_meta 单表、缺字段不清空不补齐）；生产再访问链（refresh→fetchIllustRecords→admission）不经过 metadata——0 生产调用方。
ev 源码原文（metadata.js:20-24）：
```js
  function applyVisit({ workId, source, tags, now: at }) {
    return withTransaction(db, () => {
      const existing = getMeta(workId);
      const next = {
        tags_json: tags === undefined ? existing?.tags_json ?? null : JSON.stringify(tags),
```
ev 源码原文（refresh.js:76-79——生产再访问链上无 metadata 调用）：
```js
        // 新发现作品经同一准入（594 (1)）；记录构建经记录获取面（页列表 JSON，无原图字节）。
        const newRecords = await records.fetchIllustRecords('P', uid, newIds, auth.accountUid);
        const result = await backfill.runBackfill('P', async () => newRecords);
        admitted = result.total;
```
扫描证据：`TEST_ONLY createMetadata.applyVisit … src=0 tests=5`、`TEST_ONLY createPixivClient.fetchIllust (src/server/platform/adapters/pixiv.js:46) src=0 tests=2`。
判定：乙段缺链（「不做定期回访」甲段已另证）→ **未实现**。

### seq 605｜GM-210｜已实现
义务段：「已收录多年旧作品只在增量抓取正常再次访问时更新元数据，不额外定期全量回访历史。」
交付事实：setInterval 全仓仅 login.js:182 登录流程轮询；setTimeout 仅 http-get 超时/renamer 微任务调度；main.js 启动钩子仅三类动作，均非回访。
ev 源码原文（refresh.js:1-3 头注）：
```js
// - 每启动一轮（组合根 main.js 启动钩子调用一次；页面 F5 不触发新轮——轮次只在进程启动时开启，
//   轮内去重使重复 startRound 返回同一轮）。无手动查新、无定时每日查新（S09=B）、无新增设置/UI。
```
判定：甲类缺席可证 → **已实现**。

### seq 606｜GM-216｜已实现
义务段：「不对AI生成图片作特殊自动识别、排除或人工AI筛选；是否留存下载由用户自己决定；覆盖此前AI专门规则。」
交付事实：全仓无作品内容 AI 过滤；ai-proposals.js 属 B03 归属审核域（不同对象，main.js:69 装配于 review 链）。
ev 源码原文（main.js:69）：`const ai = createAiGate({ attributionRepo, applyDecision: review.applyDecision, publish: publishReview });`
（判定依据同 seq 599 的准入判据集引文——判据集无内容来源类型项。）
判定：甲类缺席可证 → **已实现**。

### seq 607｜GM-231｜已实现
义务段：「画师全量重扫后，单因平台扫描结果没返回某旧作品不可视为永久删除；保留元数据与本地正式原图。」
交付事实：scan_missing 归临时分类；置失效唯一入口拒绝非确认输入；全仓无扫描删除路径。
ev 源码原文（failure.js:19-31）：
```js
export function classifyOutcome(outcome) {
  const TEMPORARY = new Set([
    'timeout',
    'connection',
    'read_failed',
    'http_403',
    'http_429',
    'http_401',
    'requires_login',
    'scan_missing', // 607：重扫缺项 ≠ 永久删除
  ]);
  if (outcome === 'source_confirmed_deleted') return 'permanent';
```
ev 源码原文（availability.js:41-45）：
```js
  function confirmSourceDeletion(workSourceId, { outcome, now }) {
    if (!isConfirmedDeletion(outcome)) {
      // 607 (3)：扫描缺项等不得被升级为永久删除判据——非确认输入到此即拒。
      throw Object.assign(new Error('not_a_confirmed_deletion'), { status: 400 });
    }
```
判定：甲类缺席可证 → **已实现**。

### seq 608｜GM-296｜未实现
义务段：「保留本地已下载图片及作品记录；确认来源删除才标记失效」
交付事实：甲段（保留）缺席可证（同 seq 595 扫描）；乙段（确认后置失效动作发生）——confirmSourceDeletion 0 生产调用方，确认观测产生方在 B05/B06。
ev 源码原文（availability.js:40-51）：
```js
  // 唯一置失效入口（608 (1)）：只接受「来源确认删除」观测；确认门在 failure.js。
  function confirmSourceDeletion(workSourceId, { outcome, now }) {
    if (!isConfirmedDeletion(outcome)) {
      throw Object.assign(new Error('not_a_confirmed_deletion'), { status: 400 });
    }
    withTransaction(db, () => {
      db.prepare("UPDATE work_source SET status = 'unavailable_confirmed' WHERE id = ?").run(
        workSourceId,
      );
    });
  }
```
判定：乙缺链 → **未实现**。

### seq 609｜GM-309｜未实现
义务段：「来源网站的同一作品标签发生变动时，下一次正常抓取再次访问该作品后，自动以最新标签更新作品管理资料；不因标签变化重复下载图片或建立重复作品记录。…」
交付事实：applyTagsFromVisit 已交付（非最高源不生效、不合并）；0 生产调用方（同 604 链证据）。
ev 源码原文（metadata.js:49-55）：
```js
    const top = priority.pick('tag', isValid);
    if (top !== source) {
      return { applied: false, topSource: top }; // 611：低优先来源标签不另存、不合并
    }
    applyVisit({ workId, source, tags });
    return { applied: true, topSource: top };
```
判定：乙缺链 → **未实现**。

### seq 610｜GM-310｜未实现
义务段：「同一画师同一作品在多个来源平台都有标签时，有效标签来源按Yande.re（Y）＞Danbooru（D）＞Pixiv（P）选取最高优先级可用来源；只使用该来源的标签。…」
交付事实：tag 维序表种子（Y,D,P）＋pick 解析已交付；0 生产调用方。
ev 源码原文（009_platform.sql:55-58）：
```sql
INSERT INTO source_priority (dimension, source, position) VALUES
  ('image', 'P', 0), ('image', 'Y', 1), ('image', 'D', 2),
  ('name', 'Y', 0), ('name', 'D', 1), ('name', 'P', 2),
  ('tag', 'Y', 0), ('tag', 'D', 1), ('tag', 'P', 2);
```
判定：乙缺链 → **未实现**。

### seq 611｜GM-311｜未实现
义务段：「…作品标签只保留当前最高优先级可用来源的标签（Y＞D＞P），不额外保存其他低优先级平台的标签；不将各平台标签合并。…」
交付事实：applyTagsFromVisit 只落最高源实现已交付；0 生产调用方（同 609）。
ev 源码原文（metadata.js:37-48）：
```js
  // 611 (1)(2)：只落当前最高优先级可用来源那一套标签（Y>D>P；P 为有效最高源时依序取用）。
  // 非最高优先源（或该源 work 级已永久失效）的标签写入不生效；不产生跨源合并。
  // isValid(source)：标签维来源有效性＝该 work 下该 source 的 work_source.status 未永久失效（613 (3)）。
  function applyTagsFromVisit({ workId, source, tags }) {
    const isValid = (candidate) => {
      const row = db
        .prepare(
          `SELECT status FROM work_source WHERE work_id = ? AND source = ? ORDER BY id DESC LIMIT 1`,
        )
        .get(workId, candidate);
      return row != null && row.status !== 'unavailable_confirmed';
    };
```
判定：乙缺链 → **未实现**。

### seq 612｜GM-312｜未实现
义务段：「标签在软件界面上的展示方式完整沿用旧项目实际已有的行为：旧版哪里显示就继续在哪里显示…须由WorkBuddy只读核实旧代码及实际UI后准确还原…」
交付事实：旧版标签展示基线包内不可核（note 19 同源缺件）；标签展示面本体在 B05 未建。
扫描证据：src/web 渲染层无标签展示控件（grep 0 命中）；verify-readers metadata/priority 符号均 src=0。
判定：两段均不成立 → **未实现**（展示面 B05；来源判据运行面随 604/609/610/611 接线）。

### seq 613｜GM-329｜未实现
义务段：「当作品标签原最高优先级来源可靠确认永久删除/下架时，保留作品、本地正式原图及既有标签，不额外发起历史标签补抓；直到下一次正常抓取确实再访问该作品时，才按当时Y>D>P顺序取有效最高优先级来源的完整标签替换。…」
交付事实：甲段（保留、不补抓）缺席可证；乙段（再访问整体替换）载体 applyTagsFromVisit 0 生产调用方。
ev 源码原文（metadata.js:6-7 头注）：
```js
// 永久失效后的标签保留与再访问整体替换（613）由「既有值不动 + 写入时按当时有效最高源」自然成立。
```
ev 源码原文（failure.js:48-52）：
```js
// 确认门（595/598/607/608 共用）：返回该观测是否构成「来源确认删除」。
// 除 source_confirmed_deleted 外一切输入恒 false——置失效入口（availability.js）据此拒绝。
export function isConfirmedDeletion(outcome) {
  return classifyOutcome(outcome) === 'permanent';
}
```
判定：乙缺链 → **未实现**。

### seq 811｜GM-119｜待依赖（B05）
义务段：「断网时可凭现有缓存浏览瀑布流，高清预览优先利用已有本地或预览缓存。」
交付事实：缓存条目读写面生产运行（refresh 差分基读取/缓存更新）；断网浏览读取面 B05 未建。
ev 源码原文（refresh.js:64,72）：
```js
    const previous = governor.readResponse(CACHE_KIND, cacheKey(uid)); // 差分基＝旧缓存（读取先于写入）
```
```js
      governor.writeResponse(CACHE_KIND, cacheKey(uid), { illustIds });
```
ev 源码原文（cache-governor.js:45-48）：
```js
  function readResponse(kind, key) {
    let raw;
    try {
      raw = fs.readFileSync(entryPath(key), 'utf8');
    } catch {
      return null;
    }
```
判定：**待依赖**，depends=["B05"]。

### seq 812｜GM-134｜待依赖（B08）
义务段：「确认平台登录过期时以明显提示提醒用户重新登录。」
交付事实：失效检测→失效事实单点落盘生产链（refresh requires_login → login.markSessionInvalid → publishLoginFact → platform-facts.jsonl）。
ev 源码原文（login.js:342-345）：
```js
  function markSessionInvalid(platform) {
    invalidateSession(platform);
    publish({ type: 'login_invalidated', platform });
  }
```
ev 源码原文（src/server/main.js publish 唯一注入位）：
```js
function publishLoginFact(detail) {
  factJournal.append(detail);
}
```
判定：**待依赖**，depends=["B08"]（提醒展示面 B08；重要区顺序依 G29 seq 1053）。

### seq 813｜GM-135｜待依赖（B06）
义务段：「平台账号恢复登录后，未完成的合法抓取、下载任务自动恢复。」
交付事实：恢复事件位生产链（activateSession recovered → recoveryConsumer → fact-journal recovery_event）。
ev 源码原文（sessions.js:25-38）：
```js
export function activateSession(session) {
  const wasLapsed = lapsed.has(session.platform);
  sessions.set(session.platform, {
    platform: session.platform,
    accountUid: session.accountUid,
    username: session.username,
    cookies: session.cookies,
    activatedAt: session.activatedAt,
  });
  lapsed.delete(session.platform);
  if (wasLapsed && recoveryConsumer) {
    recoveryConsumer({ type: 'session_recovered', platform: session.platform });
  }
  return wasLapsed ? 'recovered' : 'activated';
}
```
ev 源码原文（src/server/main.js 唯一消费位注入）：`setRecoveryConsumer((event) => factJournal.append({ type: 'recovery_event', ...event }));`
判定：**待依赖**，depends=["B06"]（任务恢复执行面 RUN-04 seq 1070）。

### seq 814｜GM-174｜未实现
义务段：「软件多实例/多浏览器访问行为保持旧项目现有机制，不擅自更改。」
交付事实：不新增多实例管理代码缺席可证（BroadcastChannel/requestSingleInstanceLock/singleton 全仓 0 命中）；但旧机制基线包内不可核（note 19），「保持」不可证。
判定：**未实现**（不冒充、不脑补；基线提供后补验）。

### seq 815｜GM-178｜已实现
义务段：「浏览器与后端连接中断时，前端展示连接异常但尽量保留已显示瀑布流；恢复后自动重连且不重复任务。」
交付事实：ping 端点＋ConnectionBanner（覆盖层不清空已渲染内容、恢复自动消隐）＋SSE EventSource 原生重连；前端无任务重放逻辑。
ev 源码原文（ConnectionBanner.vue:2-6 与 check 方法）：
```html
  <!-- 815：连接异常横幅——断链可见、恢复自动消隐；覆盖层挂载，不清空/不改已渲染瀑布流。
       无重连任务（本组件只读 ping，不触发任何抓取/下载请求，816 无指令队列）。 -->
  <div v-if="disconnected" data-testid="connection-banner" class="connection-banner" role="alert">
    连接异常，自动重连中
  </div>
```
```js
      fetchConnection()
        .then(() => {
          this.disconnected = false;
        })
        .catch(() => {
          this.disconnected = true;
        });
```
ev 源码原文（src/web/main.js:27）：`    this.es = new EventSource('/api/artist-panel/stream');`
ev 源码原文（connection-state.js:7-13）：
```js
export function createConnectionState() {
  return {
    ping() {
      return { connected: true };
    },
  };
}
```
判定：乙类生产链 → **已实现**。

### seq 816｜GM-179｜已实现
义务段：「后端断线时按钮可以保持可点击，但必须明确告知操作失败；不新增断网指令队列。」
交付事实：api.js 失败明示 throw（不排队、不重放）；按钮无 disabled 绑定；离线队列全仓不存在。
ev 源码原文（api.js:7-19）：
```js
// 共同的失败明示路径：不 ok 或非 JSON → throw（不排队、不重放）。
async function readOk(res) {
  let payload = null;
  try {
    payload = await res.json();
  } catch {
    /* 非 JSON 响应按错误处理 */
  }
  if (!res.ok) {
    throw new Error(payload && payload.error ? payload.error : `HTTP ${res.status}`);
  }
  return payload;
}
```
ev 源码原文（AccountPanel.vue:49）：`          <a href="#" class="account-panel__btn" data-testid="disable-ok" @click.prevent="disableAccount">确认停用</a>`
判定：乙+甲 → **已实现**。

### seq 817｜GM-180｜不涉及（原样）
choice 逐字「取消」，本条取消的是跨标签页同步管理状态的功能议题，无可施工对象（原 loc/ev 维持）。

### seq 818｜GM-188｜待依赖（B05/B06）
义务段：「用户正在使用的前台高清预览/正式下载等优先于不紧急的后台缓存与分析任务。」
交付事实：池内 tier 分级仲裁生产运行（后台任务 refresh/backfill 已消费 rankOf）；前台任务发起方未建。
ev 源码原文：rankOf 同 seq 94 引文；refresh.js:65 tier:'background' 同 seq 13 引文。
判定：**待依赖**，depends=["B05","B06"]。

### seq 819｜GM-189｜已实现
义务段：「并发数量和调度参数沿用旧代码的现有策略，不在访谈中任意另造一套。 后发例外：G-CAND-98 Pixiv全链路最多8合格端口/失败最多4其他合格口；G-CAND-99 共用图片传输池每口合计3并发。其余策略照旧。」
交付事实：LIMITS 全键逐项溯源、Object.freeze 无 setter 不进 loadConfig；例外只覆盖两条例外所列域；生产消费（main.js:102、port-pool eligible/grant/switchPort）。
ev 源码原文（limits.js:11-32 全表，键序原文）：PORT_CANDIDATES(7911—7918)/MAX_ALTERNATE_PORTS=4/IMAGE_SLOTS_PER_PORT=3/THEORETICAL_SLOT_CAP=24/AJAX_CONCURRENCY_PER_PORT=3/AJAX_SLOW_BATCH_MIN_SIZE=100/AJAX_SLOW_BATCH_MAX_OVERLAP=2/AJAX_SLOW_BATCH_MIN_INTERVAL_MS=1800/IMAGE_LARGE_BATCH_MIN_SIZE=150/IMAGE_LARGE_BATCH_MIN_INTERVAL_MS=1000——每键上方溯源注释逐条标注 R09-PORT-01/R09-IMAGE-SHARED-03 条款（全文见 limits.js 原文，与 fill.json ev 一致）。
ev 源码原文（main.js:102）：`  for (const port of LIMITS.PORT_CANDIDATES) {`
判定：甲+乙 → **已实现**。

### seq 820｜GM-192｜已实现
义务段：「浏览器F5只重新载入前端页面，不自动等同于主动刷新画师作品抓取。」
交付事实：src/web 无 beforeunload/unload 监听（grep 0 命中）；抓取轮次唯一触发位＝进程启动（refresh.js 头注＋main.js 唯一 startRound 调用位，引文同 seq 13/90）。
判定：甲类缺席可证 → **已实现**。

### seq 821｜GM-196｜已实现
义务段：「网络请求限速及相关节流行为保持旧版本现有机制。」
交付事实：无新造限速数值（limits.test.js 键集枚举断言 0 命中）；Retry-After 只采集不判定；429→池冷却生产链。
ev 源码原文（port-pool.js:306-310）：
```js
      const outcome = res?.outcome ?? 'ok';
      if (outcome === 'http_429') {
        const retryAfter = Number(res?.retryAfter);
        if (Number.isFinite(retryAfter) && retryAfter > 0) markRateLimited(grant.port, retryAfter * 1000);
        return { ok: false, outcome, result: res, port: grant.port, tried };
      }
```
ev 源码原文（http-get.js:90-91）：
```js
    // 151：保留平台明确 Retry-After，随观察记录传到探活排期；不做产品判定，只采集。
    retryAfter: headers.get('retry-after') ?? '',
```
判定：乙+保留 → **已实现**。

### seq 822｜GM-212｜未实现
义务段：「本地服务网络访问方式、监听地址和端口保持旧项目当前版本，不额外开放局域网访问。」
交付事实：负向面已交付生产——host 恒定 127.0.0.1 无覆盖入口；「保持旧版地址/端口」基线缺件不可核（note 19）。
ev 源码原文（config.js:28-29）：
```js
    // 822：仅回环绑定——host 恒定 127.0.0.1，不提供环境变量/配置文件覆盖入口（无局域网暴露开关）。
    host: '127.0.0.1',
```
ev 源码原文（src/server/main.js 监听字面，唯一监听位）：`server.listen(config.port, config.host, () => {`
判定：按段级最严 → **未实现**（负向面已落地；基线提供后仅补验对照）。

### seq 823｜GM-214｜已实现
义务段：「Windows开机时不自动启动应用后端，必须用户主动启动程序；浏览器标签关闭不等于停止后端。」
交付事实：package.json scripts 枚举（dev/build/start/test/test:e2e，无自启项）；src/ 无自启安装代码；服务端常驻无停机逻辑。
ev 源码原文（package.json:9-15）：
```json
  "scripts": {
    "dev": "…",
    "build": "vite build",
    "start": "node src/server/main.js",
    "test": "node --test \"tests/unit/**/*.test.js\" \"tests/integration/**/*.test.js\"",
    "test:e2e": "playwright test"
  },
```
ev 源码原文（main.js:222-223）：
```js
const server = http.createServer(createHandler({ routes, staticRoot: config.staticRoot }));
server.listen(config.port, config.host, () => {
```
判定：甲类缺席可证 → **已实现**。

### seq 824｜GM-215｜未实现
义务段：「手动启动后端时打开浏览器的方式保持旧版现有逻辑，不额外更改。」
交付事实：旧版打开浏览器方式包内不可核（note 19）；当前无实现可对照（main.js 启动仅 console.log 访问地址）。
ev 源码原文（main.js:223）：`  console.log(\`R275 访问地址: http://${config.host}:${config.port}/\`);`
判定：**未实现**（基线相关验收项待用户提供后执行）。

### seq 1036｜G09｜未实现
义务段：「图片瀑布流来源优先级P>Y>D；画师名称来源优先级以更晚用户修订为Y>D>P。两套优先级适用对象不同。」
交付事实：两套序表种子已落（分维分行表示一次）；解析器 0 生产调用方——运行期无消费。
ev 源码原文：009_platform.sql:55-58（同 seq 610 引文）；`TEST_ONLY createPriorityResolver.orderFor … src=0 tests=12`。
判定：乙缺链 → **未实现**（[选择] 登记 note 6 维持：模块归属与 B10 入口分离）。

### seq 1044｜G16｜待依赖（B08）
义务段（关键句）：「只有Pixiv(P)及Danbooru(D)有软件内登录功能与相应登录页面；仅当P或D实际登录状态失效时，在右侧栏上端重要提醒区持续显示失效的具体平台及需要重新登录。点击该提醒，进入对应平台的既有登录界面；不得为Yande.re(Y)新建不存在的登录入口或同类登录失效提醒。…重要区固定顺序依G29。」
交付事实：P/D 登录入口生产链＋Y 拒绝（no_login_for_platform 400）＋Y 登录按钮永不渲染＋失效检测单点。
ev 源码原文（login.js:146-150）：
```js
    const protocol = PROTOCOLS[platform];
    if (!protocol) {
      const err = new Error('no_login_for_platform');
      err.status = 400;
      throw err;
    }
```
ev 源码原文（AccountPanel.vue:35-36）：
```html
      <a href="#" class="account-panel__btn" data-testid="login-P" @click.prevent="startLogin('P')">Pixiv 登录（受控浏览器）</a>
      <a href="#" class="account-panel__btn" data-testid="login-D" @click.prevent="startLogin('D')">Danbooru 登录</a>
```
判定：**待依赖**，depends=["B08"]（提醒展示与点击进入登录界面的展示面 B08）。

### seq 1072｜RUN-06｜未实现
义务段：「正式原图基础三源相对顺序P>Y>D；画师名称及标签Y>D>P；预览临时回退不改变正式图源/原字节/命名。新站点须合法且通过验收才正式启用，K403未解决。」
交付事实：序表种子＋解析器＋预览回退许可判定（正式面不改——failure.js 头注显式）；消费链未接线；验收流水线无调用方；K=pending_verification 如实。
ev 源码原文（failure.js:8-9 头注）：
```js
// - 正式面不改（1072 (2)(4)）：本文件不提供任何改变正式选源的入口——正式面选源只经 priority.js。
// - 恢复无粘滞（598 (5)）：许可按行状态即时计算，无粘滞状态存储。
```
ev 源码原文（009_platform.sql:67-71）：
```sql
INSERT INTO source_adapter (source, state, target_domain) VALUES
  ('P', 'active', 'https://www.pixiv.net'),
  ('Y', 'active', 'https://yande.re'),
  ('D', 'active', 'https://danbooru.donmai.us'),
  ('K', 'pending_verification', 'https://konachan.com');
```
判定：乙缺链 → **未实现**。

### seq 1081/1082/1083/1084｜待依赖/已实现（双重登记）
与 seq 90/91/92/93 同一判定（note 7/9 单实现收敛；判定与引文不重复表示，见对应行）。1082 判**已实现**，1081/1083/1084 判**待依赖**（depends 同原行）。

### seq 1090｜S03-1｜已实现
义务段：「新版所有已实现且通过站点级实际验收的来源适配器默认处于启用状态，包括P/Y/D…；新增来源不需要用户逐一打开总开关。」
交付事实：P/Y/D 种子 active＋platformClient 生产组装出网；无总开关（缺席可证）；K 不冒充（pending_verification 不建客户端）。
ev 源码原文：009:67-71（同 seq 1072 引文）；src/server/main.js platformClient 组装字面：
```js
const platformClients = new Map();
function platformClient(source) {
  if (!platformClients.has(source)) {
    const origin = db.prepare('SELECT target_domain FROM source_adapter WHERE source = ?').get(source)?.target_domain;
    let client;
    if (source === 'P') client = createPixivClient(origin ? { origin } : {});
    else if (source === 'D') client = createDanbooruClient(origin ? { origin } : {});
    else client = createMoebooruClient(origin ? { origin } : {}); // Y（及将来同族）
    platformClients.set(source, client);
  }
  return platformClients.get(source);
}
```
（同文件注释：「K（pending_verification）不产生流量，不建客户端。」）
判定：甲+乙 → **已实现**（未来新增源的验收后默认启用随 seq 60 流水线，本行不重复判定）。

### seq 1091｜S03-2｜未实现
义务段：「为图片展示来源、画师名称来源、标签来源维护三个彼此独立的可配置图源优先级。P/Y/D已有Locked的相对顺序作为不可破坏的子序列…允许在设置中调整…新增来源尚未实现/尚未验收者不得冒充可用。」
交付事实：三维种子＋不可破坏子序校验＋队尾登记＋仅 active 枚举已交付；解析器 0 生产调用方（设置入口 B10 未建）。
ev 源码原文（priority.js:49-60）：
```js
  function assertPreservesBaseSubsequence(dimension, nextOrder) {
    const base = dimension === 'image' ? ['P', 'Y', 'D'] : ['Y', 'D', 'P'];
    const positions = base.map((s) => nextOrder.indexOf(s));
    if (positions.includes(-1)) {
      throw Object.assign(new Error('missing_base_source'), { status: 400 });
    }
    for (let i = 1; i < positions.length; i += 1) {
      if (positions[i] <= positions[i - 1]) {
        throw Object.assign(new Error('irreversible_subsequence'), { status: 400 });
      }
    }
  }
```
判定：乙缺链 → **未实现**。

### seq 1094｜S06｜未实现
义务段：「保留程序级网络健康监测、故障分类、可供本应用使用的代理线路验证与自动切换、失败安全回退功能，将其整合入Grill-me主程序、既定网络请求/下载重试/任务恢复流程；不再保留或原样移植独立Network Guardian守护进程、专属操作页面、硬编码环境…」
交付事实：isLineFault 已入生产换口判定（port-pool.js:261）；无守护进程/页面/硬编码（缺席可证）；verifyLine/pickHealthyLine 0 生产调用方——切换与安全回退未整合入运行期。
ev 源码原文（network-health.js:27-35）：
```js
// 线路验证与切换：按候选顺序验证，取第一条健康线路；安全回退＝全部故障时不选任何线路
//（返回 null，调用方按直连/既有路径处理），不采用已验证故障的线路。
export async function pickHealthyLine(lines, targetUrl, { verify = verifyLine } = {}) {
  for (const line of lines) {
    const verdict = await verify(line, targetUrl);
    if (verdict.ok) return { line, verdict };
  }
  return { line: null, verdict: null };
}
```
ev 源码原文（port-pool.js:261）：`    if (!isLineFault(outcome)) return { allowed: false, reason: 'not_a_switchable_failure' };`
判定：乙段缺链 → **未实现**。

### seq 1095｜S08｜已实现
义务段：「不得将一次 D 选择解释为三个子功能都保留、取消或整合，也不得因页面拆分而覆盖现有登录/账号安全 Locked。」
交付事实：三子功能独立落点无互推（S08-1 白名单 SELECT 列面／S08-2 停用端点／S08-3 受控登录，各自独立代码路径）；登录验证协议与会话事实单一实现。
ev 源码原文（login.js:19-20）：
```js
// 站点登录/验证协议（登录域职责，与适配器取数协议分离；§11 行 1—3）。
const PROTOCOLS = {
```
ev 源码原文（sessions.js:6 头注）：`// 会话有效事实只在这里存一份（§2.3 不落盘运行态）；凭据密文落 platform_credential（§2.4）。`
判定：甲类缺席可证 → **已实现**。

### seq 1096｜S08-1｜已实现
义务段：「不允许用户添加、修改登录账号的本地显示备注和人工改名；对应设置、按钮、编辑入口从新版移除。账号信息仅展示登录平台、账号的稳定身份标识（平台UID/账号ID）、平台当前用户名。」
交付事实：表无备注列、无改名端点、无输入控件（缺席可证）；三字段白名单生产链 SELECT 列面→routes→AccountPanel。
ev 源码原文（repository.js:9-18）：
```js
  // 展示白名单恰三项（1096 (2)）：SELECT 列面即白名单，无第四列出口。
  function listAccounts() {
    return db
      .prepare(
        `SELECT platform, account_uid AS accountUid, platform_username AS platformUsername
           FROM platform_account
          WHERE status = 'active'
          ORDER BY id`,
      )
      .all();
  }
```
ev 源码原文（AccountPanel.vue:15-17）：
```html
        <span class="account-panel__platform" :data-testid="'account-platform-' + acc.platform">{{ acc.platform }}</span>
        <span :data-testid="'account-uid-' + acc.platform">{{ acc.accountUid }}</span>
        <span :data-testid="'account-name-' + acc.platform">{{ acc.platformUsername }}</span>
```
判定：甲+乙 → **已实现**。

### seq 1097｜S08-2｜已实现
义务段：「允许用户选择特定登录平台账号，经明确二次确认后停用该账号并安全移除本地有效登录凭据/会话配置。移除仅作用于本地身份验证状态，不等于删除平台远端账号或项目历史资源。」
交付事实：确认门（缺 confirm:true 即 400 无删除动作）→ disableAccount 单事务（status=disabled＋DELETE platform_credential）→ sessionDisabled 同账号作用域；无出网调用。
ev 源码原文（routes.js:21-27）：
```js
        // 1097 (1)：必须先经明确二次确认——缺 confirm:true 即 400，无任何凭据删除动作。
        if (!body || body.confirm !== true) {
          const err = new Error('confirm_required');
          err.status = 400;
          throw err;
        }
```
ev 源码原文（repository.js:61-66）：
```js
  function disableAccount(accountId, { now }) {
    withTransaction(db, () => {
      db.prepare("UPDATE platform_account SET status = 'disabled' WHERE id = ?").run(accountId);
      db.prepare('DELETE FROM platform_credential WHERE account_id = ?').run(accountId);
    });
  }
```
ev 源码原文（login.js:350-352）：
```js
  function sessionDisabled(platform, accountUid) {
    if (sessionAccountUid(platform) === accountUid) invalidateSession(platform);
  }
```
判定：乙类生产链 → **已实现**。

### seq 1098｜S08-3/Pixiv｜已实现
义务段（关键句）：「按平台选择登录时启动可控浏览器窗口，用户登录后程序自动提取并验证Pixiv登录状态，加密保存并复用；失效时重新授权、稳定UID校验及账号隔离遵循已有Locked。正常流程无需用户手动从平时浏览器复制Cookie。」
交付事实：puppeteer 受控窗口→轮询自动提取→稳定 UID 校验→AES-256-GCM 加密仅密文落盘→激活复用，全链生产可达；同平台在途去重；失效重授权同入口（lapsed→recovered）。
ev 源码原文（login.js:188-196）：
```js
          const cookies = await handle.cookies();
          const uid = protocol.uidFromPath(await handle.pageUrl());
          if (!cookies || (protocol === PROTOCOLS.P && !uid)) return; // 登录未完成，继续等
          flow.status = 'verifying';
          const verdict = await protocol.verify({ baseUrl, cookies, uid });
          if (verdict.ok) {
            await completeLogin(flow, { cookies, uid: verdict.uid, username: verdict.username });
```
ev 源码原文（login.js:220-221）：
```js
    // 加密保存（1098 (3)）：仅密文落盘。
    repo.saveCredential(accountId, { ...encryptCredential(credentialKey, cookies), now: now() });
```
ev 源码原文（009_platform.sql:85-87）：
```sql
-- 1097/1098：仅密文落盘（cipher/iv），无明文列。
CREATE TABLE platform_credential (
```
判定：乙类生产链 → **已实现**。

### seq 1099｜S08-3｜已实现
义务段：「登录/重新授权入口整合到相应平台账号管理；取消多余的独立“登录浏览器”导航/管理入口。Pixiv继续沿用旧项目专用浏览器辅助登录、自动验证会话、加密保存及复用…」
交付事实：入口恰两处均在 AccountPanel（App.vue 挂载）；独立登录浏览器导航/管理入口缺席可证（routes.js 头注显式）；Pixiv 流程保留（同 1098 链）。
ev 源码原文（src/web/App.vue:10）：`        <AccountPanel v-else-if="route.page === 'platform'" />`
ev 源码原文（routes.js:9）：`// 不新增：「测连通」诊断入口（49）、独立登录浏览器导航/管理入口（1099）、优先级/适配器开关设置端点（B10）。`
判定：乙+甲 → **已实现**。

---

## §4 勾选表 22 行改前/改后对照

工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`（CRLF、UTF-8 带 BOM、556 行＝1 表头＋555 数据、每行 10 列、RFC4180）。本轮仅改 22 行的第 7 列（新工程实现位置）、第 9 列（实际证据）、第 10 列（状态）；第 8 列（验收计划）与其余 534 行未动。

改前 22 行三列一律为占位值：实现位置「待新E1设计」／实际证据「未执行」／状态「未设计/未实现/未验收」。改后：

| CSV 行 | G ID | 对应 seq | 状态（改后） |
|---:|---|---:|---|
| 10 | G-CAND-09 | 9 | 未实现（甲段缺席可证；乙段无生产调用链，K 客户端未接线） |
| 14 | G-CAND-17 | 13 | 已实现（甲类：否定面缺席可证＋保留面载体生产运行） |
| 50 | G-CAND-54 | 49 | 未实现（甲段缺席可证；保留段 S06-B 未接线；B04/B08 三列登记保留） |
| 61 | G-CAND-65 | 60 | 未实现（关闭/验收运行面无生产调用链） |
| 66 | G-CAND-71 | 65 | 已实现（甲类：无历史表；保留型载体已交付） |
| 77 | G-CAND-82 | 76 | 未实现（解析器 0 生产调用方） |
| 89 | G-CAND-94 | 88 | 未实现（验收流水线无生产调用方） |
| 91 | G-CAND-96 | 90 | 待依赖 @B04/@B05/@B06（本批链路已生产运行） |
| 92 | G-CAND-97 | 91 | 已实现（乙类生产链：sweep→compress） |
| 93 | G-CAND-98 | 92 | 待依赖 @B04/@B05/@B06（Ajax 链路已生产运行） |
| 94 | G-CAND-99 | 93 | 待依赖 @B05/@B06（槽位机制随首个图片任务运行） |
| 95 | G-CAND-100 | 94 | 待依赖 @B05/@B06（仲裁随首个前台任务运行） |
| 96 | G-CAND-101 | 95 | 未实现（整簇移交 B05-03） |
| 97 | G-CAND-102 | 96 | 未实现（整簇移交 B05-03） |
| 98 | G-CAND-103 | 97 | 未实现（整簇移交 B05-03） |
| 99 | G-CAND-104 | 98 | 未实现（整簇移交 B05-03） |
| 100 | G-CAND-105 | 99 | 未实现（整簇移交 B05-03） |
| 101 | G-CAND-106 | 100 | 未实现（整簇移交 B05-03） |
| 102 | G-CAND-107 | 101 | 未实现（整簇移交 B05-03） |
| 103 | G-CAND-108 | 102 | 未实现（整簇移交 B05-03） |
| 104 | G-CAND-109 | 103 | 未实现（整簇移交 B05-03） |
| 105 | G-CAND-110 | 104 | 未实现（整簇移交 B05-03） |

各行「实现位置／实际证据」与 `fill.json` 对应 seq 的 loc/ev 一致（CSV 为摘要形态，判定与引文同源）。写前逐行断言了 G ID 与行号映射（EXPECT 表），防止错位。

---

## §5 机检末行 + CSV 列数复验

本轮实跑（改后全部通过）：

```
node tools/verify-batch-plan.mjs    → PASS V1–V7
node tools/verify-schedule.mjs     → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B02 → PASS BATCH-TABLE B02（统计：未实现 36 / 已实现 22 / 待依赖 13 / 不涉及 4，导出器统计与 fill.json 一致）
node tools/verify-readers.mjs      → PASS ZERO-READER keys=542（判定：ZERO_READER 0 / TEST_ONLY 87 / 通过 455）
node tools/export-batch-table.mjs B02 → B02：75 条，已判定 75，未判定 0 → artifacts/B02/rule-table.md
```

CSV 复验：字节面 CRLF=556、孤立 LF=0、BOM 保留；`csv.reader` 解析 556 行、每行 10 列（列数集合={10}）。

改后 `artifacts/B02/fill.json` SHA-256 = `f70bac01bdb6fe91d6213b4e7619dd5a7123e8f4a50b75f5fe54e6caf96fbf1c`（160380 B）；改前快照 `bdd50bf79de728a90998d79d38aa9d81e8b0551c4e540277b5e5b4b449ce51f1`（145020 B）。哈希链完整，R4-E01（证据可得性）由本节取代。

---

## §6 五项自证（每项改法自证不违反，逐条表态）

1. **功能完整**：75 行逐行判定全覆盖（verify-batch-table 已判定 75/75）；本批 22 行 G 行全部登记（实现位置/实际证据/状态三项齐全、与 fill.json 同源可回查）；「已实现」22 行均附生产调用链或甲类缺席证明，「待依赖」13 行均满足三条件并写结构化 depends。**表态：满足。**
2. **模块化**：本轮零代码改动，只改账目与勾选表；所引用的实现本身经代码两审（一审 r7 PASS）。账目分层（fill.json 判定层／CSV 勾选层／rule-table 派生层）依赖单向：rule-table 由导出器从 fill.json 生成，未手写。**表态：满足。**
3. **禁止补丁套补丁**：改判全部落回 fill.json 既有行的 status/loc/ev 字段，未新建旁路文件、未在报告层另立第二套判定；每个判定只引用唯一实现点（双重登记行互认不重复引文）。**表态：满足。**
4. **禁止给不存在的东西加判定**：本轮的判定方向恰恰是反向的——五组无生产调用方的已交付符号（priority/registry/availability/metadata/network-health）被如实判未实现而非「已实现」；未为「B05/B06 将来消费」预写任何已实现判定。**表态：满足。**
5. **必须留下良好的修改空间**：依赖批收口后改判路径明确（原批单一写入者改判待依赖行，BATCH_PLAN §6.1）；22 行未实现行均写明缺哪段、缺谁的调用方——后续接线后只需改该行状态与补证据，不牵涉其他行。同一事实单一表示（双重登记组、互认行）。**表态：满足。**

---

## 附：本轮边界声明

- 未改动 `src/**`、`tests/**`、`ledger/**`、`sources/**`、他批 `artifacts/**`；发现的问题（无）未触发整改派单。
- 未读取 tag `pre-redo-2026-11-03`、旧工程、旧补丁链。
- 施工报告 §10 完成声明未作为任何判定的证据；全部判定基于本轮实读源码与两次机械扫描。
- 移交/不涉及/双重登记/缺件等登记类 notes（原 20 条）逐字保留，未在原文件上追加改写（证据只增不改）。

---

## §7 证据边界与并发写披露（整改 r7 追加节，只增不改）

本节为 B02 回填轮一审 `fillback-first-review-r1.md` 的 R1-E01（要求 1／§5「哈希链完整」取代主张过强）处置，按派单「CSV 改前态快照补做 + 并发写披露」补记。本节只增不改：不改写上文 §5 原句，不重写勾选表 CSV；上文 §0.3 与本节「附」前一行仅作 notes 计数更正（R1-E02 连带，19→20）。

### 7.1 改前 CSV 证据可得性限制——不伪造可复证性

- B02 回填轮改前的 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` **仅存哈希、无只读快照、未入 git**：二审 r4 §0 载 242532 B / `b4e5fae55b98a8d30ad531411c34a175aee9cd39ffc7e1033bc96f3cda4532d2`。
- 一审 r1 §3.3 按占位值三变体重建得 242544 / 242542 / 242541 B，均 ≠ 242532 B；全仓与 `D:/tmp/` 无 242532 B 文件，git `HEAD=dacec4e` 中该 CSV 从未入库，无法取回改前态。
- 因此「其余 534 行未动」「改前 22 行三列一律为占位值」**不可字节级复证**。按派单如实记为证据可得性限制，**不签「已独立验证」**，不补造、不倒推改前态，不宣称可字节复证。

### 7.2 字节锚改以 `fill.json` 为准（哈希链完整）

- 改前基线 `snapshots/fill-pre-fillback-r6.json`（`bdd50bf79de728a90998d79d38aa9d81e8b0551c4e540277b5e5b4b449ce51f1`，145020 B）→ 回填轮末态 `fill.json`（`f70bac01bdb6fe91d6213b4e7619dd5a7123e8f4a50b75f5fe54e6caf96fbf1c`，160380 B）→ 本轮改前快照 `snapshots/fill-pre-fbfix-r7.json`（`f70bac01…`，与回填轮末态逐字节一致）→ 整改 r7 后 `fill.json`（`239760ba7994a978bab4b8423f55159b1dca4f6c0a4a5a0fa4e42754e0bbf841`，159002 B）。四节点哈希链完整，逐行 diff 可独立复算。
- 勾选表 CSV 与 `fill.json` 同源核对（B02 22 行 c7/c9/c10 与对应 seq 的 loc/ev 判定同源）、B03 已勾行抽查，仅为**间接旁证**，不替代字节复证（一审 §3.4 同口径）。
- 据此，§5「哈希链完整，R4-E01（证据可得性）由本节取代」**仅对 fill.json 侧成立**；对 CSV 侧不成立，见 7.1／7.3。

### 7.3 并发写披露（本单重点）

- 一审 §6 已记录：审核收笔后，acceptance CSV 被**本会话之外的 B03 worker** 写入——由审核时点的 250703 B / `516c0e89d6eb`（与留存 `snapshots/csv-post-fillback-r6.csv` 逐字节一致）变为 273908 B / `9942589217fb`（mtime 2026-11-09T13:47:53）；差异 137 单元格全部落在 c7/c9/c10 的 46/46/45 行，形态为「B03 46/536 勾选行」，与 `artifacts/B03/fill.json`、`artifacts/B03/rule-table.md` 同秒同批。
- **本次续查再发现一次并发写**：2026-11-09T16:27:38Z 实读，现 acceptance CSV 为 **277458 B / `3019ae5af6dc48e52b7259c63a1fa26f090d064ab1e271bfdddf0536fe50017f`**（mtime 2026-11-09 22:51:56 +0800），与一审 §6 记录的 273908 B 又不同；同批时间戳 `artifacts/B03/fill.json` 22:51:06、`artifacts/B03/rule-table.md` 22:53:16，仍为 B03 worker 的一次批量写入。即该 CSV 是**活共享工作副本**，在审核收笔后仍被并发改写，这进一步印证 7.1 的结论：CSV 侧不宜、也不能充当稳定字节锚。
- 由此，一审 §0.1 的「acceptance CSV ≡ 留存快照逐字节一致」是**审核时点**结论；后世复跑不等属实，已在 §6 留痕，本单不据改前态作任何字节级主张。

### 7.4 本单 CSV 写者确认与零写入

- **先快照再写**：本单第一步已把改前 `fill.json` 只读快照为 `snapshots/fill-pre-fbfix-r7.json`、改前 CSV 只读快照为 `snapshots/csv-pre-fbfix-r7.csv`（3019ae5a… ，277458 B），两对「快照 ≡ 现件」SHA-256 逐对相等，哈希记于 `fillback-fix-report-r7.md` §0。
- **CSV 写前再确认无其他写者**：快照前对现 CSV 连续两次取哈希（间隔 2s）均为 `3019ae5a…`，`artifacts/acceptance/` 内无 lock / tmp / swap 文件 → 快照时点无并发写者在途，快照为一致的字节态。
- **本单不写 CSV 内容**：派单「本单是当前唯一 CSV 写者」在本单落地为「唯一 CSV 操作是只读快照，无任何 CSV 内容写入」。B02 22 行判定三列保持原值——结构复验 556 行（1 表头＋555 数据）、每行 10 列、BOM `efbbbf`、CRLF 不变；B02 22 行 c10 状态与 `fill.json` 逐行一致（mismatch=0）、c7/c9 占位残留 0。c8 冻结列与其余 534 行零触碰。并发写披露旨在如实说明外部写者存在，本单不与之并存写、不覆盖其成果。

### 7.5 结论

R1-E01 处置为「如实记限制 + 补改前快照 + 披露并发写」三件，不改写 §5 原句、不伪造改前态可复证性、不重写 CSV。字节级复证只认 `fill.json` 哈希链；CSV 侧仅间接核对且改前态不可字节复证，属活共享工作副本。上文 §0.3 与本节「附」前一行仅作 notes 计数 19→20 的更正（R1-E02 连带），与净变更自述一致。

