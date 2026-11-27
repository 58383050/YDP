# B06 M1 整改 r1-H（A1—A5）

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**（原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4）。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行（见「收口判据」第二段），**不作为单批收口条件**——已实测：在功能未长齐时逐批复判，同一行会被后续批次反复推翻，判据永远补不完。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**四个子条（用户 2026-11-16 定，自即日起适用于新派单与审核；存量代码不豁免——按「存量重审两段制」执行：①登记审＝M3 方案二审 PASS 后启动的只读盘点，产出四清单［深引用/单一职责存疑/extends/未登记全局可变状态］，不阻断在途施工；②整改审＝M3 施工收口后按登记账逐项出整改方案、走两审落码。已 PASS 方案不因判据变更而失格，但存量整改方案须另走两审）**：
   - **依赖接口不依赖实现**：模块间只认导出的函数签名与事件契约；消费方不得深引用对方内部路径、不得读写对方内部字段。判定＝一审核对 import/调用面（不为此新建机检工具，守 2026-11-03「不解析散文」裁定）。
   - **单一职责**：一个模块的全部输出只归属一个问题——移走该问题则全部输出一起失效（共灭）；需「还…还…顺手…」才算完即为屎山信号，须按功能边界拆分。判定＝**审核席读代码的导出面与全部调用方**，逐个回答「移走这个问题，哪些输出一起失效」（一审全量、二审全量与增量均须判；用户 2026-11-20 裁定：主控与机检只报候选信号，不作通过或否决结论）；`tools/export-contract.mjs` 的归属快照只作检索索引，不作判据；不以导出个数、句中有无「还」、动词个数为据，不由用户判。
   - **组合优先于继承**：新代码不得新增 `extends`；复用一律函数注入、事件、组合根装配（如 `createRoutes(deps)`）。
   - **状态纪律**：全局/模块级可变状态只允许**代码内 `@state-holder` 登记在案**的持有者（现存豁免名单：`store.js`、`panel-stream.js`；新增未登记即违规）；新逻辑优先纯函数——输入→输出、不碰外部。判定＝审核席对照 `tools/export-contract.mjs` 快照里的状态持有者清单，核对全部读写方；登记与代码不一致即违规。
   **单文件上限 20 KB**（用户 2026-11-10 定，是本条的机检落地，不是外部限制，**与上述四子条并列、不得因四子条增删而弱化**）：`.git/hooks/pre-commit` `LIMIT=20000`，凡 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 超限即拒绝提交。超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。钩子原话「Split by feature before committing. Do not compress or generate around this limit.」
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。
功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

## §0 基线、范围与取证

- 缺陷原文：`artifacts/B06/review/B06-m1-build-second-r2.md` §7 阻断 1—5（A1—A5）；候选树以该报告 §0 记录的 83 件 `FD86C44B…DA68F7E` 为起点。
- 本单允许写：`src/server/download/**`、`tests/unit/download/**`、`tests/integration/download/**`、`artifacts/B06/m1/**`、`D:/tmp/b06-fix-h/**`。`src/web/**`、`src/server/crawl/**`、`src/server/platform/**`、账目 CSV、审核报告只读。
- 顺序：每组先落红用例 → 红态原始输出 → 改实现 → 绿态。报告逐组落盘，不攒到最后。
- 探针与原始输出目录：`D:/tmp/b06-fix-h/`。

## §A1 验证读取故障＝可观测失败终态＋清理＋重试（F3，影响 714/717/720/725/734/737/1031/1066/1070）

### 红态（修前）

`node --test --test-reporter=tap --test-timeout=20000 tests/unit/download/720-file-read-error-retry.test.js`（原始输出 `D:/tmp/b06-fix-h/a1-red.txt`）：

```
TAP version 13
# Subtest: 720 验证读取故障进入失败终态并清理，不终止进程，重试后成功
not ok 1 - 720 验证读取故障进入失败终态并清理，不终止进程，重试后成功
  ---
  duration_ms: 143.6261
  type: 'test'
  location: '...tests/unit/download/720-file-read-error-retry.test.js:28:1'
  failureType: 'uncaughtException'
  error: "ENOENT: no such file or directory, open 'D:\\tmp\\r275-b06-BPuk09\\library\\画师甲\\9101 画师甲.png.part-11192-1795483995857-f4d74100e905'"
  code: 'ENOENT'
  ...
1..1
# tests 1
# suites 0
# pass 0
# fail 1
# cancelled 0
# skipped 0
# todo 0
# duration_ms 541.6554
```

失败形态与该轮探针一致（`READ_RUNNER` 停在 running、随后 `Unhandled 'error' event`、`NODE_EXIT=1`）：读流错误不经 `pipe` 传给 sharp，等待中的 `image.metadata()` 永不结算；ReadStream 的 `'error'` 无监听，进程直接退出，runner 的失败回执与清理没有机会执行。

### 修法（单一根因，不套补丁）

`src/server/download/size-admission.js:33—52`：`assertOriginalFileAdmission` 给读流挂一条失败通道 `readFailed`（`:38`），与「完整解码＋尺寸判定」用 `Promise.race` 合流（`:41—48`）。读流错误（ENOENT/EACCES/磁盘读错）与解码错误走同一个 Promise；解码错误仍由 `decodeFully` 唯一映射为 `download_integrity_rejected`。`finally` 仍只负责销毁读流。

下游不改：`transfer.js` 的 `catch` 仍 `sink.discard()` 后上抛；`runner.js` 仍 `recordFailure` + 既有 `schedule`/`retry`。因此失败终态、临时文件清理、持续重试全部沿用既有唯一实现（第 3 条：无第二套策略）。

### 绿态（修后）

同一命令（原始输出 `D:/tmp/b06-fix-h/a1-green.txt`）：

```
TAP version 13
# Subtest: 720 验证读取故障进入失败终态并清理，不终止进程，重试后成功
ok 1 - 720 验证读取故障进入失败终态并清理，不终止进程，重试后成功
  ---
  duration_ms: 208.6774
  type: 'test'
  ...
1..1
# tests 1
# suites 0
# pass 1
# fail 0
```

用例同时断言：失败终态 `status=failed`、`attempts=1`、执行槽 `activeCount()=0`、正式文件未落、`.part-*` 清零；随后同一任务经既有重试链第二次验证通过后 `completed`，文件字节与来源一致，库记录 `present=1`，`verifies=2`。

### 逐项自证（最高要求 2—5）

- **第 2 条（模块化）**：改动只落在 `size-admission.js`（唯一尺寸/完整性判定模块），依赖方向不变（仅 `node:fs`＋`sharp`）；新状态只存在于本函数调用栈的 Promise，不是模块级可变状态；文件 2122 B，远低于 20 KB。单一职责未变：移走「实得尺寸准入」，文件与 buffer 两条输入形态的输出一起失效。
- **第 3 条（禁止补丁套补丁）**：没有新增失败分类、没有旁路 `transfer`/`runner`；读流错误与解码错误合流到同一个结算口，重试仍只有 `runner` 一条权威链。
- **第 4 条（不给不存在的东西加判定）**：`readFailed` 是本函数真实需要的错误通道（红态已证实其缺口），不新增公开面、不加可达性未知的分支；`Promise.race` 的失败分支已被红→绿用例覆盖。
- **第 5 条（修改空间）**：修复点集中在一个函数内的三行结构；`size-admission.js` 不复制 `transfer`/`runner` 的重试或清理事实，改读流处理只动本文件一处。

## §A2 缺登录会话不跨站，停在原来源（F3，1066）

### 红态（修前）

`node --test --test-reporter=tap --test-timeout=20000 tests/unit/download/1066-absent-session-stop-at-source.test.js`（原始输出 `D:/tmp/b06-fix-h/a2-red.txt`）：

```
TAP version 13
# Subtest: 1066 缺登录会话时停在原来源，不跨站取图
not ok 1 - 1066 缺登录会话时停在原来源，不跨站取图
  ---
  failureType: 'testCodeFailure'
  error: |-
    临时失败如实回执，不返回换站结果
    + actual - expected
    + { artistId: 1, artistName: '画师甲',
    +   sourcePid: '22',
    +   url: 'https://yande.re/22.jpg'
    +   ... }
...
# pass 2
# fail 1
```

缺会话被当作「该源无候选」返回 `null`，解析循环继续落到 Y 站并成功取图；与实际临时故障（429/503）走的分支不同。两条对照用例（有会话 429、有会话正常）在修前即为绿，证明缺口只在「缺会话」输入形态。

### 修法

`src/server/download/card-resolver.js:31—34`：P 源缺 `cookies` 时返回 `{ transient: true }`（`:34`），与 429/503 共用 `:36`、`:42` 的临时故障出口；`resolveCard` 在 `transient` 时立即返回 `null`，不再进入下一站循环。失败语义由服务端既有 `card_source_unavailable` 400 承接（未新增错误码）。

### 绿态（修后）

```
# Subtest: 1066 缺登录会话时停在原来源，不跨站取图
ok 1 - ...
# Subtest: 1066 对照：有会话而源站 429 时同样停在 P，不换站
ok 2 - ...
# Subtest: 1066 对照：会话可用时正常返回 P 站原图
ok 3 - ...
1..3
# tests 3
# suites 0
# pass 3
# fail 0
```

用例断言：缺会话时 `resolved === null`，且 `fetch:Y`／`client:Y` 均未发生（不构造第二站点客户端）；有会话 429 同样不换站；有会话正常仍返回 P 原图（确认修复未误伤可用路径）。

### 逐项自证（最高要求 2—5）

- **第 2 条**：改动只在 `card-resolver.js` 的 P 分支，仍只消费注入的 `session`/`clients` 接口；无模块级状态；文件 4289 B。
- **第 3 条**：没有新增故障分类——登录态缺失复用 `isTransientOutcome` 同一口径（`failure.classifyOutcome` 已将 `requires_login` 列为 temporary）；换源判定仍只有本文件一处。
- **第 4 条**：不新增公开面、不新增分支类型（`transient` 形态已有两个生产者与消费者），删除的是错误地把缺会话映射成「无候选」的旧分支。
- **第 5 条**：临时/永久判定无第二份表；修改集中在一行语义修正，后续调整登录口径只动这一处。

## §A3 跨站同内容两卡共享已下载状态（F6，726）——PARTIAL（修复点在边界外）

### 红态证据（沿用该轮原始输出，本轮不新增探针执行）

`artifacts/B06/review/B06-m1-build-second-r2.md` §7.3 的实测输出：

```
observations=[["D","independent","versioned",1],["Y","independent","versioned",2]]
本地及两站版本摘要均 1a52e8a6d1b8a505323e61811cc71de1
D 卡 downloaded／「已下载」；Y 卡 not_downloaded／空徽标
```

即：两站 work_version 的 content_key 已相等（可靠验证同内容），本地已有 D 站原文件（local_file.content_key 同值、present=1），但 Y 卡只按「站点＋PID＋页」查文件，未消费同画师同内容证据。

### 根因与唯一修复点

`src/server/waterfall/repository.js:67—76,109—124`（`matchLocalFile`／`cardOf`）：卡片下载态的唯一推导链只做文件名归属匹配，缺「同画师同 content_key 的已下载文件」回退。GM-207 的原文义务是「同画师跨平台来源的原始文件若可靠验证内容完全一致，则共享已下载状态；不同版本分别管理」，回退条件必须严格等于 `content_key` 全等且 `present=1`，不得按视觉相似或同 PID 猜。

精确改法（一处，不新增第二套状态语义）：

1. `cardOf` 在 `matchLocalFile` 未命中、且该卡本页版本行的 `contentKey` 非空时，在同一 `files`（该画师全部本地文件，已由 `cardsOf` 一次读入）中找 `present === 1 && contentKey` 命中本页任一条版本行 `contentKey` 的文件，得 `shared`。
2. `downloadState: downloadStateOf(file ?? shared)`——三态判定仍只有 `library/download-state.js` 一处；`relPath/present/owned` 仍只反映该卡自身文件（跨站文件不得冒充本卡路径，696 的页级定位语义不变）。
3. 736 既有反例保持：无 content_key 证据时（D/Y 同号但内容未知）不共享；不同 content_key 的版本仍各自管理。

配套测试（待授权后落 `tests/integration/download/726-cross-site-shared-status.test.js`）：用 `tests/integration/waterfall/_waterfall-fixture.js` 建 D/Y 同画师两作品、两站 work_version 写同一 content_key、`libraryRepo.upsertFile({ present:1, owned:1, contentKey })` 落 D 文件，断言 `cardsOf` 两卡均 `downloadState='downloaded'`，并保留「同号不同内容仍 not_downloaded」的反例。

### 为何本单不落码（边界事实）

本单允许写为 `src/server/download/**`、`tests/unit/download/**`、`tests/integration/download/**`、`artifacts/B06/m1/**`、`D:/tmp/b06-fix-h/**`；`src/server/waterfall/**`（B05 已收口面）不在其中。修复点在 `waterfall/repository.js`，测试要先落进 `tests/integration/download/` 再等产品面授权才能转绿；若现在落红用例，本批 gate 将长期 0 fail 不成立。故按「二选一」口径登记 **PARTIAL：A3 待主控追加单文件授权 `src/server/waterfall/repository.js` 后按上节三步落码**，不在本单越权改 B05 面，也不把该段写成已实现。

### 自证（最高要求 2—5）

- 第 2 条：提案只改读模型的一处匹配回退，方向仍是 repository→libraryRepo 只读面；不改 UI、不新增状态。
- 第 3 条：不建第二套下载态/相似度判定，复用 `downloadStateOf` 与 content_key 既有事实。
- 第 4 条：回退只在本页版本行确有 content_key 且本地文件 `present=1` 时成立，无「以后可能」回退、无无证据共享。
- 第 5 条：状态语义仍单点（download-state.js），共享条件只在一处表达；后续改判定只动该回退函数。

## §A4 738 用户点击段：如实登记 @B06-M2 待依赖（二选一之第二项）

### 现场证据（只读）

```
src/web/waterfall/PreviewDialog.vue:31   @download="dispatch('download', $event)"
src/web/waterfall/PreviewDialog.vue:153  this.$emit('download', req);   // req 来自 preview-model.downloadRequest
src/web/waterfall/WaterfallPage.vue:69   @download="download"
src/web/waterfall/WaterfallPage.vue:361  download() {},
src/server/download/routes.js:8          path: '/api/download/request'
src/server/library/routes.js:54          path: '/api/library/redownload'
```

服务端链路已成立且有可运行证据：`588-redownload-triggers.test.js`（真实落任务行／重复沿用／非缺失 404）与 `738-deleted-redownload.test.js`（外部删除→已删除、主动重下→已下载、历史保留）。缺口只在用户点击消费：`PreviewDialog` 已构造 `{workId,pageKey,tier,angle}` 并向上派发，`WaterfallPage.download()` 为空实现，无 api 调用。

### 裁定与登记

选择「登记为 @B06-M2 待依赖」：真实点击消费在 `src/web/**`，本单边界只读，不能越权改 UI，也不能把空实现写成已实现。回填行落 `artifacts/B06/m1/rows-fix-h.csv`（`738,GM-317,…,待依赖,@B06-M2`），由主控按「记账回填并入施工」在 M 收口时写入 `fill.json`／验收矩阵；本单不写账目 CSV。

- 第 2 条：只登记，不改结构；未新增前端面。
- 第 3 条：服务端链路仍是唯一实现，未造第二套下载入口。
- 第 4 条：未给空处理器补假证据；登记即如实描述不存在的能力。
- 第 5 条：UI 接线归 M2 一次落地，不牵动服务端。

## §A5 F5 结构残留收敛（零调用面／页键解释／在办集合／批量判定）

### 收敛前（`rg` 原始命中）

```
src/server/download/domain.js:66        activeCount: service.activeCount          ← 零读者
src/server/download/runner.js:35        result.staged ? … : (result.written ?? …)  ← 无生产者
src/server/download/card-resolver.js:9  function pageIndexOf(pageKey)
src/server/download/service.js:15       function pageIndexOf(pageKey)
src/server/download/service.js:26       const pageNumberOf = /^p(\d+)$/…
src/server/download/panel.js:2          const RUNNING = new Set(['pending','running','failed'])
src/server/download/repository.js:4     const ACTIVE = "('pending','running','failed')"
src/server/download/repository.js:116   WHERE status IN ('pending','running','failed')
src/server/download/admission.js:17     Array.isArray(input.items)  → batch_not_supported（生产通路不可达）
src/server/download/service.js:153,187  批量判定两处
```

### 收敛后（`rg` 原始命中）

```
src/server/download/domain.js           （无 activeCount；rg 退出 1）
src/server/download/service.js:193      activeCount: runner.activeCount   ← 测试读者：713/719/720，唯一来源 runner.js:63
src/server/download/card-resolver.js:10 export function pageIndexOf(pageKey)
src/server/download/card-resolver.js:11 const n = /^p(\d+)$/                ← 页键正则仅此一处
src/server/download/service.js:14       import { pageIndexOf } from './card-resolver.js'
src/server/download/repository.js:5     export const ACTIVE_STATUSES = Object.freeze([...])  ← 唯一声明
src/server/download/repository.js:6     const ACTIVE = `(${ACTIVE_STATUSES…})`
src/server/download/repository.js:118   WHERE status IN ${ACTIVE}
src/server/download/panel.js:4          const RUNNING = new Set(ACTIVE_STATUSES)
src/server/download/service.js:150      batch_not_supported（request 唯一判定）
src/server/download/service.js:184      批量载荷→request（仅入口形态路由，不另判）
```

`rg -n 'result\.written' src/server/download` 零命中；唯一剩余命中在 `tests/integration/download/719-stream-abort-no-commit.test.js:64`，是对 `transfer()` 返回面「不得自带即时提交」的断言，不是 runner 的读取。

### 行为证据与一次内部回归

- 首次跑下载域定向全量出现 3 红（`726-card-content-key.test.js` 三例 `invalid_request`）：单页卡 `pageKey=null` 经新解析器得 `null` 而非旧口径 0。按既有页 0 口径在 `service.js:123`（`resolveCardUnit`）补 `?? 0` 后复跑 106/106 绿；`validate` 的非法页键仍拒绝，受理语义不变。
- 定向全量：`tests 106 / pass 106 / fail 0 / skipped 0`（`D:/tmp/b06-fix-h/a5-targeted.txt`）。

### 自证（最高要求 2—5）

- 第 2 条：四类事实各留一处权威——页键解释在 `card-resolver.pageIndexOf`（两个真实调用方：卡片解析、受理校验/命名）；在办三态在 `repository.ACTIVE_STATUSES`（表查询与面板投影共用）；批量拒绝在 `service.request`；`domain` 门面删去零读者。无 `extends`，无新增模块级可变状态。
- 第 3 条：删除的是兼容分支（`result.written` 无生产者）、不可达分支（admission 批量）与零读者透出（domain.activeCount），不是另加旁路。
- 第 4 条：`activeCount` 仍由 runner 提供、service 门面保留（有测试读者）；未新增无调用方的面。`result.written` 的删除消除了「为不存在产出写的回退」。
- 第 5 条：改在办集合规则只动 `ACTIVE_STATUSES` 一处；改页键语义只动 `pageIndexOf` 一处；改批量口径只动 `service.request` 一处。

## §G 交付 gate（实数）

- 全量：`node --test --test-reporter=tap --test-timeout=120000 --test-concurrency=4` → `tests 1615 / pass 1614 / fail 0 / skipped 1`（唯一 skip＝既有 1162 端口环境检查；日志 `D:/tmp/b06-fix-h/full.txt` 末 9 行）。
- 定向：`tests/unit/download`＋`tests/integration/download` 全 106 例 → `tests 106 / pass 106 / fail 0 / skipped 0`（`D:/tmp/b06-fix-h/a5-targeted.txt`）。
- 体积：钩子 12 种后缀过滤 `Get-ChildItem src,tests -Recurse -File | Where-Object { <12 后缀> -contains Extension -and Length -gt 20000 }` → `CODE_COUNT=0`。`main.js` 19885 B；本单改动／新增文件：`size-admission.js` 2122 B、`720-file-read-error-retry.test.js` 3481 B、`1066-absent-session-stop-at-source.test.js` 2704 B，均 ≤20000 B。
  - 附注：不带后缀过滤的 AGENTS 原命令会命中两份数据文件 `src/server/pinyin-table.json` 266981 B、`src/server/tag-cn.json` 388749 B——二者是 `ef53221` 纳入的登记数据，不在钩子 12 后缀内，非本单改动；机检口径（钩子）为 `CODE_COUNT=0`。
- 四校验器末行：`PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS BATCH-TABLE B06`；`PASS ZERO-READER keys=1326`。
- 归属快照（工具生成，仅检索索引）：`node tools/export-contract.mjs --seqs '708-739,1030,1031,1066,1070' --out D:/tmp/b06-fix-h/contract.json` → `SNAPSHOT modules=288 seq=71/36 missing=0 state=2`。
- `rg -n '\bextends\b' src/server/download` 退出 1（零命中）。

## §结论

| 组 | 状态 | 交付 |
|---|---|---|
| A1 | DONE | 读流错误进失败终态＋清理＋既有重试；红→绿原始输出见 §A1 |
| A2 | DONE | 缺会话停原来源、不跨站；三例对照见 §A2 |
| A3 | **PARTIAL** | 红态证据沿用该轮实测；唯一修复点在 `src/server/waterfall/repository.js`（本单边界外），改法与配套测试已定，待主控追加单文件授权 |
| A4 | DONE（登记口径） | 738 用户点击段如实登记 `待依赖 @B06-M2`，回填行 `artifacts/B06/m1/rows-fix-h.csv` |
| A5 | DONE | 零调用面／页键解释／在办集合／批量判定各收敛一处；rg 前/后见 §A5 |

不越权改 `src/web/**`、`src/server/waterfall/**`、账目 CSV 与审核报告；未跑 e2e／Playwright／npm test；未做 git 写操作。

B06_M1_FIX_H: DONE 4 / PARTIAL 1
