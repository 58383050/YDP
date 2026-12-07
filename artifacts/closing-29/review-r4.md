# CLOSING-29 独立二审 r4

批次 B02，派单 seq 1098。基线为 `artifacts/closing-29/review-r3.md`。本轮复核 F-01、F-02、F-03、F-04、F-06、F-07、整改记录、候选差异及直接调用方。

## 1. 候选与独立门禁

### 候选

HEAD 为 `256f6a5eeab1879c566c39f10041622962b3c806`。沿用 r3 的指纹口径，对 `src/`、`tests/`、`artifacts/B01`、`artifacts/B02`、`artifacts/acceptance` 相对 HEAD 的改动与未跟踪文件，按 UTF-8 路径排序后依次散列路径、NUL 和原始文件的 SHA-256 摘要。开审为 128 文件，摘要 `abe5be13d4263cc3854556eadc71d68f362e7a563f5f1298b88ea205ddb42ced`，`INDEX_COUNT=0`。r3 报告只保留了 118 文件的总摘要，本轮以其报告所列路径、整改记录和当前差异核查直接变化。

全量结束后复算候选 `FILES=128 MATCH=true INDEX_COUNT=0`，SHA-256 与开审一致。重跑体积、四支校验器、包核查与差异空白检查，`GATE_EXIT_CODES=0,0,0,0,0,0`。

### 门禁

| 命令或检查 | 独立结果 |
| --- | --- |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`，46 已实现 / 18 未实现 / 4 不涉及 / 7 待依赖 |
| `node tools/verify-batch-table.mjs B01` | `PASS BATCH-TABLE B01` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=2026`，全局属性名计数由调用方复核补足 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，files=102 / G=536 / nonG=572 / old_implementation_payloads=0 |
| `Get-ChildItem src,tests -File -Recurse` 按钩子 12 种代码后缀扫描 | `SCANNED=1496 CODE_COUNT=0 MAX=19977`，最大文件为 `src/server/platform/port-pool.js` |
| `node tools/check-dispatch.mjs artifacts/closing-29/dispatch-review-r4.md` | `OK … (11 lines)` |
| `git -c core.whitespace=cr-at-eol diff --check -- src tests artifacts/B01 artifacts/B02 artifacts/acceptance` | exit 0 |
| `node --test --test-concurrency=1 --test-reporter=dot` | 全量独立运行 exit 0，0 fail。dot 报告器将成功与跳过均显示为点。 |
| `node --test --test-concurrency=1 --test-reporter=tap <149 个定向文件>` | 493 tests / 492 pass / 0 fail / 1 skipped，204,089.0995 ms，exit 0 |
| 同一串行命令，范围为 `tests/integration/closing29/*.test.mjs`、`tests/integration/image/*.test.js`、`tests/unit/image/*.test.js`、`tests/unit/download/*.test.js` | 152 tests / 152 pass / 0 fail / 0 skipped，53,361.995 ms，exit 0 |

149 个定向文件取自 `tests/integration/{closing29,platform,preview,download,cover}` 与 `tests/unit/{platform,arbitration,preview}` 中的 `*.test.js` 和 `*.test.mjs`。范围包含 seq 1098 的账号与端口绑定、会话核验，以及查新、适配器、封面、详情和下载的直接消费者。唯一跳过项是既有 r5 B1 监听故障夹具，TAP 标明该环境无法构造。两个集合都包含本轮的 14 项。

## 2. 逐项复核

### 红绿证据

独立复跑了本轮六个用例文件，14/14 通过。对照执行席 `rem-r4-red.log`，原始红态为 14 项、2 通过、12 失败。F-01 对应日志 L3、L25、L48，F-02 为 L73，F-03 为 L95、L117，F-04 为 L139、L173，F-06 为 L201、L227、L264，F-07 为 L290。F-06 的本地动画行为和 F-07 的非空作用域在红态原已通过（L195、L313），属于保行为用例。F-06 的两条源码文本断言核查结构，运行语义另以实际读取字节和磁盘提交路径核验。

### F-01 · 未闭合 · 实例验收仍可启用无法正式下载的来源

seq 88／G-CAND-94 要求实际下载全流程通过后启用。原来由 URL 主机单独推断站点的问题已缓解，验收和卡片均调用 `downloadPlanOf`。空 ID 与 null 条目用例现均在协议阶段拒绝。

**阻断（REVIEW §1.1、§1.2、§1.4）**

`src/server/platform/adapters/registry.js:167–168,185–189` 在验收内两次把相对地址补成绝对地址。正式客户端的 `src/server/platform/adapters/yandere.js:104` 仍返回原始 `file_url`。正式路径从 `src/server/wiring/platform-clients.js:33–36` 取同一已启用实例，通过 `src/server/download/card-resolver.js:91,109–121,165–173` 原样交给 `src/server/download/service.js:148–156`，继而由 `src/server/download/naming.js:59–64` 的无基址 URL 解析拒绝。用环回 Moebooru 实例返回正常作品、画师与 1700×770 PNG，作品 JSON 的 `file_url` 为 `/data/1.png`。复核经真实注册表、客户端工厂、卡片解析器及正式服务。

```text
F01_RELATIVE {"passed":true,"state":"active","url":"/data/1.png","submit":{"status":400,"message":"card_source_unknown"}}
```

`tests/integration/closing29/1098-f01-instance-download-chain.test.mjs:20–31,85–91` 给验收的是真实相对地址，但给正式消费者的是替身返回的绝对地址，恰好绕过反例。

### F-02 · 未闭合 · 重登信号先于失败登记时丢失

seq 90／G-CAND-96 要求在授权恢复后继续核验。顺序场景已修复，`1098-f02-reauth-resume.test.mjs:16–41` 在第一轮结束且待办已写入后重登，恢复轮完成。生产组合根在 `src/server/main.js:148–161` 等端口资格登记后调用恢复入口。

**阻断（REVIEW §1.1、§1.5）**

`src/server/platform/refresh.js:264–274` 先在待办为空时返回，后判断活动轮。核验尚在途时，重登和资格登记可以先完成。此时没有记下恢复事件，随后旧请求返回 `requires_login`，由 L166–174 写入待办，L203 无恢复标记可消费。用已迁移内存库、真实端口池和可控的上游响应，令同一账号的旧凭据核验在途，端口以新凭据通过资格登记，执行与生产回调相同的 `resumePending()`，再释放旧请求的登录失败响应。

```text
F02_REAUTH_REAL_POOL {"reauth":{"resumed":0},"pending":[{"accountUid":"777","reason":"requires_login"}],"sent":[{"port":7911,"cookies":"fixture-old"}],"events":["refresh_cache_displayed","refresh_round_completed"],"log":["refresh_check_pending"],"newPortStillQualified":true}
```

本进程没有再发核验，待办继续保留。原绿用例在第一轮 `done` 之后重登，未覆盖这项事件次序。

### F-03 · 未闭合 · 实际不可竞争的任务仍计入准入排位

seq 94／G-CAND-100 要求排队状态与实际可授槽相符。单端口内排序从插入次序改为按优先级。等待准入时 `running=0,waiting=1` 已独立复跑通过。删除了 grant `position` 和详情报告的私有端口字段。

**阻断（REVIEW §1.1、§1.2）**

`src/server/platform/port-pool.js:261–280` 在比较优先级之外还按指定端口和实际资格筛选，L285–288 的排位只对全局等待者排序。`src/server/preview/detail-channel.js:32–38` 明确以 `onlyPort` 排队，`src/server/preview/detail-queue.js:160–169` 把该全局下标暴露为 `admissionPosition`（HTTP 读面 `src/server/preview/routes.js:74–79`）。占满 7911 的普通图片与 Ajax 槽，让正式下载等到公平晋升时点，再打开当前详情。经真实状态路由读取后，只释放一个 Ajax 槽，详情立即开始，正式下载仍在等待自己的普通图片槽。

```text
F03_DISJOINT_SLOTS before={phase:"admission",admissionPosition:1,running:0,waiting:1}
F03_DISJOINT_SLOTS after={phase:"fetching",upstreamStarted:true,running:1,waiting:0} first=7911 downloadStarted=false
```

`1098-f03-queue-projection.test.mjs:18–55` 的同口优先级和独立计数成立。独立通道的排位仍把不能竞争其准入槽的请求计在前面。另用两个都被占满的合格口复核。一个只可用 7912 的同级等待者使 7911 详情显示排位 1，仅释放 7911 后该详情立即开始。

### F-04 · 未闭合 · HTTP 日期限流跳过冷却

seq 92、93、95–99／GM-196 保留服务端限流约束。数字秒数下只延长的冷却和到期唤醒均复跑通过（`1098-f04-cooldown-authority.test.mjs:14,24`）。统一结算已先处理 429 再释放槽。

**阻断（REVIEW §1.1、§1.4）**

`src/server/platform/http-get.js:269` 保留原始 `Retry-After`，`src/server/platform/failure.js:65–71` 已有接受秒数和 HTTP 日期的正式解析器。`src/server/platform/port-pool.js:206–218` 另用 `Number`，使 HTTP 日期无法进入唯一的截止值写入点。给定同一端口已有 3 个 Ajax 占位和 1 个等待者，首个在途任务回 429，并携带晚于夹具时钟 30 秒的 HTTP 日期，等待任务立即得到授予。

```text
F04_DATE_COOLDOWN {"retryAfter":"Tue, 08 Dec 2026 00:00:30 GMT","at":1796688000000,"verdict":{"outcome":"http_429"},"granted":7911}
```

队列在服务器要求的冷却窗口内继续得口，查新消费者也拿不到 `retryAfterMs`（`refresh.js:120–130`）。另以 `rg -n 'markRateLimited' src tests` 核对，端口池对外导出的 `markRateLimited`（L450）只由测试通过该公开面调用，生产结算直接调用闭包里的函数，详见 §3。

### F-06 · 未闭合 · 同键替换中断后，旧元数据确认了未提交的新字节

seq 100、101、1086–1088／G-CAND-106 至 110 要求退出时丢弃未完成详情缓存、保留已完成缓存，并以校验成功保存起算有效期。远端和本地现在统一使用 `src/server/preview/hd.js:57–71,138,201` 的完整性策略。启动盘点清理新键遗留的 `.part` 与无元数据的 `.bin`，内存容量不再维护自指 `totalBytes`。

**阻断（REVIEW §1.1、§1.5）**

普通预取和详情允许同键独立在途（`src/server/preview/cache.js:22–24,84–105,113–127`）。若预取先提交，后一份详情仍可更新同一键。持久层 `src/server/preview/cache-store.js:57–71` 先用新 `.bin` 替换旧字节，再提交 `.json`。在两次改名之间退出，旧 `.json` 仍在。r4 新增的启动盘点只认配对文件名，删除新 `.json.part` 后保留新字节配旧元数据（L80–104）。随后 L32–54 与 `cache.js:59–68` 把这一对当作已提交缓存直接返回。

独立启动子进程，走真实 `prefetch → get → store.write`，用两个可完整解码的静态 PNG。预取在夹具时刻 1000 提交红图，详情在 2000 写蓝图。夹具令写入进程在蓝图 `.bin` 改名后、蓝图 `.json` 改名前退出 79，再从新进程构造缓存读取。

```text
F06_PROCESS_EXIT {"childExit":79,"leftovers":[".bin",".json",".json.part"],"afterFiles":[".bin",".json"],"metadataStart":1000,"firstPixel":[0,0,255],"refetch":0}
```

旧已完成红图被覆盖，蓝图继续借用旧时刻跨进程命中。仅构造孤立字节的绿用例（`1098-f06-integrity-and-temp-bytes.test.mjs:48–59`）覆盖不了同键替换。

### F-07 · 闭合 · 路由作用域决定 Pixiv 取图授权

seq 95、99、1088。路由入口在 `src/server/http/routes.js:136–149` 把无会话记为空串。`src/server/preview/routes.js:28–30,39–42,64–67` 将采样值交给队列或预取。HD 的 `authorizationAtBoundary` 对显式空串直接给出未获授权（`src/server/preview/hd.js:37–52`），详情与预取均在进入端口池前跳过 Pixiv（L146、L163）。对非空作用域，池按账号授予凭据，HD 消费授予结果。

用真实路由处理函数、缓存、详情队列、HD 和端口池，分别把两个测试账号资格登记在 7911、7912。空作用域跑详情和普通预取均无出网调用。`P:u1` 只使用匹配的 7912。夹具在授权场景返回空页列表，因此状态码同为 404。夹具记录了会话读点和适配器调用。

```text
F07_ROUTE_SCOPE {"anonymousStatus":404,"anonymousCalls":0,"scopedStatus":404,"routeSessionReads":3,"hdSessionReads":0,"seen":[{"port":7912,"cookies":"fixture-u1"}]}
```

`1098-f07-empty-scope-single-fact.test.mjs:37,47` 与既有版本/账号作用域回归通过。F-05、F-08 沿用 r2／r3 的已关闭结论。

## 3. 账目与五项判据

在内存重跑 `tools/export-batch-table.mjs`，`artifacts/B01/rule-table.md` 与 `artifacts/B02/rule-table.md` 均为 `REGENERATED_MATCH true`（仅规范化换行）。在内存截获 `tools/export-contract.mjs --seqs 9,49,60,76,88,90,92-101,536,1086-1088,1098` 的快照输出，得到 `modules=496 seq=294/21 missing=0 state=28`。

矩阵仍为 555 条数据行。抽取本轮 11 条变更行及相邻 seq 93，对照 `fill.json`，实现位置和状态 12/12 一致，实际证据 11/12 一致。矩阵 L105 为 seq 1088 另列本轮空作用域用例且独立跑通，`fill.json:521` 保留此前已存在的两个缓存用例。差异是证据索引的覆盖面。

**账目阻断（REVIEW §1.1，与本轮已修改行直接相关）**

| seq | 当前账目位置 | 可核证据 |
| --- | --- | --- |
| 88 | `artifacts/B02/fill.json:48–50`、矩阵 L89 | 声称验收和正式链准入等价，F-01 真链返回 active 后 400。实现区间写到 `registry.js:246`，文件在 L232 结束。 |
| 90 | `artifacts/B02/fill.json:55–57`、矩阵 L91 | 实现区间写到 `refresh.js:283`，文件在 L280 结束。F-02 可达时序下未恢复待办。 |
| 92、93 | `artifacts/B02/fill.json:74,86`、矩阵 L93–94 | seq 92 封面转移锚定到 `cover/fetcher.js:192`（实为本地路径判断），池入场在 L38–44。seq 93 声称 `port-pool.js:145` 是图片 3 槽约束，实为冷却调度。槽约束在 L166–172，`acquire` 在 L333，普通预取派发在 `hd.js:142–153`。 |
| 94、1087 | `artifacts/B02/fill.json:97–99,512–514`、矩阵 L95、L104 | 当前排位与实际竞争槽不符、同键替换跨进程误命中，见 F-03、F-06。 |

本轮只核有关锚点与义务的证据，终局矩阵状态未操作。

### 最高要求逐项判定

1. **功能完整 · FAIL。** seq 索引覆盖和现有用例绿态成立。F-01、F-02、F-03、F-04、F-06 的可达反例对应仍未交付的义务，且当前已实现证据存在失真，见上表。
2. **模块化 · FAIL。** 导出面和调用方已核。登记中的组合根、端口池和新增冷却定时器符合状态持有边界（`main.js:69`、`port-pool.js:55–57,136–152`）。详情生命周期、持久缓存和调度状态分别由各自工厂闭包持有。受审核增量中无新增 `extends`，体积过门禁。按单一职责核对，移除端口仲裁会使授权、优先级和排位输出共同失去语义，移除详情调度会使详情状态与入队/退出输出共同失效。跨模块接缝仍在生产上断裂。F-01 的注册表与正式适配器交付不同 URL 事实，F-03 的公开排位和同模块实际授予资格分离。
3. **禁止补丁套补丁 · FAIL。** 本地与远端的完整性策略已合一，冷却截止值已收回单一写点。F-01 仍用验收专属地址补全解释同一份作品源数据。F-04 的 `Number` 重复并收窄 `failure.js` 已有的限流头解析。
4. **禁止给不存在的东西加判定、校验 · FAIL。** 已确认删掉 verdict `action`、grant `position`、无读点的详情端口字段和缓存 `totalBytes`。`rg -n 'markRateLimited' src tests` 和独立读者扫描一致，`port-pool.js:450` 的公开 `markRateLimited` 只供测试调用，生产唯一入口 `settleGrant` 直接调用闭包中的 L125。另有重复身份校验，`createMoebooruClient().fetchPosts` 在 `yandere.js:95,117` 已以空字符串标记无有效身份，`registry.js:131–137` 消费 `invalidPost` 拒绝后再检查同一个不变量。无效正文形状也已在前置分支排除。Pixiv 候选只会在 L146 或 L163 的授权判定通过后进入 `hd.js:96–102`。其中再次检查 `auth.authorized` 没有新增可达分支，实际出网凭据仍要存在。
5. **必须留下良好的修改空间 · FAIL。** 容量规则及缓存/队列的详情键共用，空授权轮次也已固定。正式地址和验收地址仍各自解释，排位和仲裁分别维护不同的候选关系，持久缓存配对缺乏能区分本次提交和旧提交的事实（F-01、F-03、F-06）。

## 4. 结论

原六项关闭 1 项（F-07），F-01、F-02、F-03、F-04、F-06 保持阻断。F-01 和 F-02 延续 r3 确认的两项同根因，仍适用 REVIEW §4.1 的熔断口径。本轮门禁全绿，候选指纹一致。报告仅记录本轮独立审核结论。

CLOSING29_AUDIT_R4: FAIL
