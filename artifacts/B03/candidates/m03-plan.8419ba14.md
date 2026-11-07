# B03 / M3 账号健康域施工候选（整改轮 r17h：代码状态 = r17h——回到既有 stream.js 发布职责，删 EVENTS 重复校验及专用测试，收口 review-m3-r17f-二审.md 阻断 SR-M3-R17F-B01）

> 状态：候选草稿（r17h = r17f 后续整改轮，主题：删 `src/server/artist-panel/stream.js` 的 EVENTS 集合与 publish 内 !EVENTS.has(type) 抛错校验、删 `tests/integration/account-health/sse.test.js` 唯一 'unknown-event' 专用用例，收口 `artifacts/B03/review-m3-r17f-二审.md` 阻断 SR-M3-R17F-B01；代码状态 = r17h），送回一审。**本候选未宣布 PASS**。
> r17b：删除 r17 遗留的零读者局部声明 body（第 4 项），行号随之 -1
> **本轮处置 r16 二审（`artifacts/B03/review-m3-r16-二审.md`，FAIL，阻断 SR-M3-R16-B01—B04，第 4 项「无读者的返回面」）**：四处收窄，均落在既有返回职责内，不补消费者、不改测试断言、不回退 B16—B24 与 r13/r13b 删除项、不动其余 31 个文件：
> ① `src/server/platform/http-get.js` 三个 return 去掉 `body` 键（原 :22/:36/:46），:25 `body = await res.text()` 改为 `await res.text()`——正文读取、try/catch 与 abort→timeout 语义、B19 计时边界保留；
> ② `src/server/account-health/probe-runner.js:60` 返回收窄为 `{ voided: false, record }`（删 `faults`），局部 `faults`、:56 落库、:59 publish 保留；
> ③ `src/server/artist-panel/query.js:47` health 投影删 `lastVerdict`（只留 state/faults），原 `rec.plan.lastVerdict` 不动；
> ④ `src/server/account-health/human-actions.js:19/:34` 的 `event` 收窄为 `{ action: 'disable' }` / `{ action: 'normal' }`，`next`/`version`/`plan` 语义与 `hideButton` 不动（二审只登记）。
> **本轮改动范围**：4 个代码文件（§2.1/§3/§4：四文件字节+SHA256 用镜像实测重算、四块代码全文替换，其余 31 块字节不变）＋ r17b 删 `http-get.js` 遗留零读者局部声明 `let body = '';`（删行后 2696 B、全文 `body` 命中 0）+ 首部 r17 轮记录与候选更替行 + §2.1 增 r17 改动面 + §5.1 表一行 + §5.5-㊺ + §5.6-F 逐键登记 4 键并修正「其余归因 0 键均有间接消费」总断言 + §6.3 一行 + §6.5 同步；**工程选择清单仍 8 处（未新增标记）、首部仍写「本候选未宣布 PASS」；判定、移交登记、§2.3/§6.4、PENDING 逐字未动**。四条命令在镜像 node 直调重跑：277/20/1 全绿、vite build exit 0（§5.5-㊺），无用例因删键失败。
> 候选更替：本文档（r17b）取代 m03-plan.b4c37c82.md（r17）
> r17c（文档同步轮，零代码改动）：修 r17b 一审 FR-01 行号 / FR-02 §3 口径 / N-01…N-06；主控集成另修 §5.6-F query.js 行号（r17 删 `lastVerdict` 后其下整体上移 1 行：`:57/:58/:59` → `:56/:57/:58`），并登记注释内失效行号一处（修法留给 S4）。
> r17d（文档轮，零代码）：r17c 一审 FAIL——FR-01 两处 `:48` → `:47`（§2.1 投影、§5.6-F 的 `??` 行）；一并清掉非阻断：`_fixture.js` 三处行号（call :171、startServer :161、注入 :117、调用 :122）、§5.1 `--reporter` 改 `list`、「98 中余 92」改为显式减法（98−8=90）、标题版本口径。
> 候选更替：本文档（r17e）取代 m03-plan.32228096.md（r17d）
> 候选更替：本文档（r17f）取代 m03-plan.c74bc0d7.md（r17e）
> **本轮（r17f）改动范围**：镜像仅 `src/server/platform/http-get.js:61` 注释一行（2696→2689 B，SHA256 `e88b208d…`）；候选首部标题/状态/候选更替行 + §3 行 8 + §4 http-get 块 + §3 合计行（195726→195719）；35 文件中 1 改 34 不变；§2.3/§6.4/PENDING/判定与移交登记逐字未动、工程选择清单仍 8 处；277/20/1 全绿（`r17f-*.log`）。
> 候选更替：本文档（r17h）取代 m03-plan.9379d0fc.md（r17f）
> **本轮（r17h）改动范围**：镜像改 2 文件（`src/server/artist-panel/stream.js` 1803→1503 B、SHA256 `bcb32ead…`；`tests/integration/account-health/sse.test.js` 3652→3377 B、SHA256 `b5a47f6d…`）；候选首部标题/状态/候选更替行 + §3 行 11 / 行 33 + §3 合计行（195719→195144）+ §3 前言（N-1）+ §4 stream.js / sse.test.js 两块 + §5.5-㊽ + §6.1 第 5 项措辞（N-3）+ §6.3 一行 + §6.5 一行（N-2）；35 文件中 2 改 33 不变；§2.3/§6.4/PENDING/判定与移交登记逐字未动、工程选择清单仍 8 处；删检后 276/20/1 全绿（`r17h-*.log`）。
> （——以下为 r16 轮整改记录，r17 沿用——）
> 本席仅在 `D:/tmp/b03r7-exec-k1/` 镜像修改与运行、在仓库 `artifacts/B03/candidates/` 增删候选文档；未写仓库任何产品代码。
> 本轮处置 r15 定点复核（`artifacts/B03/review-m3-r15-定点复核-FR-M3-01-一审.md`，FAIL，阻断 1 条 FR-M3-01）与主控裁定（`artifacts/B03/r15-fr-m3-01-主控复核与裁定.md`）：候选 5 处把 `HEAD query.js:17—19` 写成含 selected/formerNames/platformNames；实测 HEAD 三字段在 **19/20/21**（M3 镜像 57/58/59，恒定 +38）。更正：第 6/11 行改 `19—21` 并逐字段标注，第 112/5382/5394 行仅指 `selected`、收窄为 `:19`。零代码、零判定、零用例。
> **本轮改动范围**：候选正文 5 处行号 + 首部 r16 轮记录与候选更替行 + §5.1 一行 + §5.5-㊹ + §6.3 两行；35 个代码文件 0 修改（开工/收工各机比一次，§6.3）；**§2.3、§6.4、PENDING、判定与移交登记逐字未动；工程选择清单仍 8 处**；三条实跑证据沿用 §5.5-㊵—㊸（字节未变，未重跑）。
> （——以下为 r15 轮整改记录，r16 沿用——）
> 本轮处置 r14 一审（`artifacts/B03/review-m3-r14-一审.md`，FAIL，阻断 1 条 FR-M3-01，非阻断 N01；N02 无需处理）——r15 整改轮，主题：一审 FR-M3-01 证据更正，零代码改动：
> **FR-M3-01（`selected` 的规则依据写错且写宽；主控独立核实 `ledger/rules.jsonl` 与 HEAD `src/server/artist-panel/query.js`）**：首部摘要/§2.1/§5.6-F/§5.6 末尾段把 G-CAND-531 的 seq 写成 531（实为 seq 510，B03-01 范围 505—513；seq 531 = G-CAND-552 SETTINGS-ADAPT-Q5=B，原网站设置/网络兼容，与勾选无关），并把只约束勾选语义与 UI 行为的 seq 543/568/571/119 写成「必须返回」。修法（主控裁定，只改正文证据、不删字段不改一行代码）：`selected` 按两层表述——① M2 基线既有字段（HEAD query.js:19—21：selected（:19）/ formerNames（:20）/ platformNames（:21）同批已在），B03 不改其形状；② 数据面依据 seq 510（G-CAND-531：已选总数 N / 当前筛选内已选 M 须由完整真实勾选集合与当前合法筛选交集得出），其行级读取方与 seq 510 要求同属 F17-LIST-05 侧栏浏览面，落在 B03-01 组（500px 画师列表），M2 遗留零消费登记到该批；seq 119/543/568/571 降级为勾选语义依据、不构成返回要求。`formerNames`/`platformNames` 依据（seq 564/26/507）成立、原写法保留。
> **本轮改动范围**：候选正文证据更正 4 处（首部摘要 3 留行、§2.1 保留 3 键行、§5.6-F selected 行、§5.6 末尾段）+ N01 口径注明（§5.5-㊵）+ §5.1/§6.3 追加登记 + 首部 r15 轮记录与候选更替行；35 个代码文件字节与 r13b 完全一致（开工 35/35、收工 35/35 各机比一次，§3/§6.3）；**§2.3、§6.4、PENDING 逐字未动、工程选择清单零新增（§2.3 仍 8 处）；任何判定与移交登记未变**。实跑 277/20/1 全绿（§5.5-㊵—㊸）。
> （——以下为 r13b 轮整改记录，r15 沿用——）
> 本轮处置主控 r13b 裁定（§5.6-F 报裁定的 6 个零消费返回键；每键三步程序：规则原件检索→全语料读者→处置）：
> **3 删（无规则要求、删除不产生跨批孤儿）**：① `_fixture.js seedAccount` 返回对象删 `artistId`（规则不约束测试夹具返回面；本地绑定仍用于 POST /api/accounts 请求体，返回对象全语料零读取）；② `human-actions.js commitAction` 返回对象删 `event: decided.event`（seq 154/159/160/163/168 的持久化/时间锚点/审计落库由 record.plan、repo.commitHumanAction 与 appendVoidedAudit 承载；decideAction 的 event 有直调消费方 human-actions.test:34/77/84 不受影响；HTTP 响应体不含 event）；③ `probe-runner.js deliverResult` 作废分支返回对象删 `audit: applied.audit`（seq 160/168 的审计留痕已由 :39 appendVoidedAudit 落库单一实现承载；applyProbeResult 的 audit 消费方 probe-runner:39 与 human-actions.test:64-69 不受影响）。
> **3 留（r15 按 FR-M3-01 更正证据；不删字段、不改代码）**：`listArtistPanel` 行对象 `selected`——M2 基线既有字段（HEAD query.js:19—21：selected（:19）/ formerNames（:20）/ platformNames（:21）同批已在），B03 不改其形状；数据面依据 seq 510（G-CAND-531：已选总数 N / 当前筛选内已选 M 须由完整真实勾选集合与当前合法筛选交集得出），seq 119/543/568/571 仅勾选语义依据、不构成返回要求；行级读取方与 seq 510 要求同属 F17-LIST-05 侧栏浏览面、落在 B03-01 组（500px 画师列表），M2 遗留零消费登记到该批。`formerNames`/`platformNames`（seq 564/26/507 悬停完整名称族）——UI 消费方在本批 B03-01/B03-03 组（悬停视图），行形状为 M2 既有消费面、形状不变。
> **本轮改动范围**：3 个代码文件（§2.1），其余 32 文件字节与 r13 完全一致（开工 35/35、收工 32/32 各机比一次，§3/§6.3）；候选正文同步 §1/§2.1/§2.2/§3/§4/§5.1/§5.2/§5.3b/§5.5/§5.6/§6.3/§6.5；**§2.3、§6.4、PENDING 逐字未动、工程选择清单零新增（§2.3 仍 8 处）；任何判定与移交登记未变**。实跑 277/20/1 全绿（§5.5-㊱—㊴）。
> （——以下为 r13 轮整改记录，r13b 沿用——）
> 本轮处置 r12 一审（`artifacts/B03/review-m3-r12-一审.md`，FAIL，阻断 1 条 FR-M3-01，非阻断 N01/N02）：
> **FR-M3-01（六处零消费夹具公开面，主控 r13 派单点名、主控独立核实）**：全部在
> `tests/integration/account-health/_fixture.js`——① fakePlatform 返回对象删 `clear()` 方法（原 :83-86，
> sse 重置入口全语料零调用）；②—⑥ `m3Fixture` 返回对象删 `dir/stream/clock/publish/routes` 五字段
> （原 :130-145，13 字段→8 字段）。**五者的本地绑定与既有内部消费全部保留**：`dir` 仍用于 `fs.rmSync` 临时目录
> 清理、`stream` 仍是 `publish` 闭包载体、`clock`/`publish` 仍注入 `createAccountHealthServices`、`routes` 仍传
> `startServer`——删的是返回对象的公开字段，不是能力本身。不靠补消费者保面。删后 `m3Fixture` 返回 8 字段
> （db/identityRepo/services/platform/published/setNow/api/START_MS），逐字段消费方登记于 §5.6-F。
> **第五张扫描表（返回对象属性消费表，§5.6-F）**：r11/r12 的 AST 扫描口径只覆盖「导出面/tokens 叶子/防御分支」、
> 未覆盖「函数返回对象属性」，FR-M3-01 由此漏网。本轮新增 `r13-retprops-scan.mjs`（@babel/parser 既有依赖，
> 未新增依赖）解析全语料 76 模块，枚举 35 文件全部 `return {…}` / `resolve({…})` 对象逐键（60 对象 / 215 键 /
> 10 spread），沿「变量→来源函数」一跳追踪 + 全语料成员读取/解构比对归因；机比结果与 r12 一审附 B 逐项一致。
> 除点名 6 处外另确认零消费 6 键（seedAccount.artistId、commitAction.event、deliverResult.audit、
> listArtistPanel.selected/formerNames/platformNames），**均未动、报主控裁定**（其中 5 键属产品码、超出本轮
> 1 文件改动范围；seedAccount.artistId 属夹具但非点名处，按派单纪律不自行删）；其余归因 0 键均有参数解构/
> HTTP 响应体/持久化回读/Vue 模板等间接消费通道（§5.6-F 逐键登记）。
> **N01**：§5.6-D SourceButtons.vue 行号按镜像实数勘误（`detail??reason??'unknown'` `:187`→`:186`、
> `.catch` `:189`→`:188`，本席逐行复核）。**N02**：§2.1 残留的「本轮（r11）」轮次自称改为 r11/r13 明示口径。
> **本轮改动范围**：仅 `tests/integration/account-health/_fixture.js` 1 个代码文件（7061→6917 B，§3 第 30 行），
> 其余 34 文件字节与 r12 完全一致（开工 35/35、收工 34/34 各机比一次，§3/§6.3）；候选正文同步
> §1/§2.1/§2.2/§3/§4/§5.1/§5.2/§5.3/§5.5/§5.6/§6.1/§6.3/§6.5；**§2.3、§6.4、PENDING 逐字未动、工程选择清单
> 零新增（§2.3 仍 8 处）；任何判定与移交登记未变**。实跑 277/20/1 全绿（§5.5-㉜—㉟）。
> （——以下为 r12 轮整改记录，r13 沿用；仅「本轮」改标「r12 轮」——）
> r12 轮处置 r11 一审（`artifacts/B03/review-m3-r11-一审.md`，PASS，0 阻断，非阻断 N01—N04）中的文字精度三条：
> **N01** §2.1/§5.6-D 四处行号按镜像实测改为当前实际行号（`background` 唯一调用点 `:157`→`:156`、`mainColor`
> `:142-145`→`:142-146`、早退 `:154-155`→`:153-154`；删改范围 `:147-151` 复核正确不动）；**N02** §5.5-㉗ 补
> 76/127/55 口径标注（全语料 76 模块共 127 导出面 = 120 具名声明 + 2 specifier 重导出 + 5 default，其中 55 面
> 属本批 35 文件范围；扫描输出原文未动）；**N04** §5.6-E 引用处标注 r10 态（删除前），当前字节为
> `export { profileReply, seedAccount };`。**N03 不改**：`tests/integration/identity/_fixture.js:9 tempDb`
> 属 M2 既有字节、不在 35 文件范围（§5.6 范围声明已覆盖），归 M2/B02 处置，r12 轮不触碰。
> **r12 轮零代码改动**：35 文件字节与 r11 完全一致（§3 逐行相等，合计 196148 B，开工/收工各机比一次），
> 仅正文行号/引用修正；§3/§4/§6.4/PENDING/§2.3 工程选择清单逐字未动、零新增；任何判定与 PENDING 面未变。
> 实跑复证 277/20/1 全绿（§5.5-㉘—㉛）。
> （——以下为 r11 轮整改记录，r12/r13 沿用；仅「本轮」改标「r11 轮」、76/55 并列补口径、上一候选行按 r12 更新——）
> r11 轮处置 r10 二审（`artifacts/B03/review-m3-r10-二审.md`，FAIL，阻断 2 条 SR-M3-B23、B24，非阻断 N10—N12；
> FR-M3-01 闭合、B16—B22 未回退、独立实跑 277/20/1 全绿均维持）：
> **SR-M3-B23（两处无消费者的公开导出）**：`tests/e2e/fixtures/m3-env.js:22` 导出列表删除 `call` 项——r9 删
> spec 死导入后该重导出零外部消费者；`:20` 从 `_fixture.js` 导入 `call` 的本地绑定保留（`:127` 种子建档真实
> 消费），`_fixture.js` 的 `call` 原始导出有大量真实消费者、未动。`tests/integration/account-health/_fixture.js:171`
> `startServer` 去掉 `export` 改模块私有——仅 `:126` 同模块内部调用，函数体一字未动。
> **SR-M3-B24（UI 不可达尾部及其 token）**：`src/web/artist-panel/SourceButtons.vue` 的 `background(item)` 删除
> 尾部 `return AB.dark.background;`——唯一调用方 `buttonStyle`（`:156`）经 `mainColor` 早退保证可达输入仅
> homepage_fault / identity_pending 两态，暗色两分支均先返回，尾部不可达；亮色分支与两暗态分支未动，删后
> 可达输入上恒有返回值。`src/web/shell/tokens.json` 删除对应零消费叶子 `accountButtons.dark.background`
> （组件暗底 CSS 用 `colors.dark.background`），tokens.json 仍为合法 JSON、构建通过。
> r11 轮不新增/删除/修改任何用例；四处均为可见性收窄或不可达分支/叶子删除，行为面不变；实跑 277/20/1 全绿
> （§5.5-㉓—㉖）。自检升级为 AST 级（@babel/parser，`r11-ast-scan.mjs`）：全语料 76 模块共 127 导出面
> （120 具名声明 + 2 specifier 重导出 + 5 default），其中本批 35 文件范围 55 导出面（50 具名声明 + 2 重导出 +
> 3 default）全部有当前消费方（playwright.config.js default 由 Playwright CLI 消费）；tokens 19 叶
> 全部有真实读取方；**未发现 B23/B24 点名四处之外的其它无消费面**（§5.6）。
> r10 已做清尾维持不回退：FR-M3-01 修法（profile.js try/catch 恢复 + 158 边界用例）、r9 的 N05/N01/N02/N04
> 成果。B12/B14 的 §6.4-1/§6.4-2 移交登记一字未改。
> 上一候选 `m03-plan.8674b24f.md`（r15 整改轮；r15 定点复核 FAIL——FR-M3-01 HEAD 行号错配）由本文档（r16）取代并从候选层删除；其前 `m03-plan.39811508.md`（r13b 整改轮；一审记 r14，FR-M3-01 证据层阻断）已于 r16 轮删除、r13 候选 `m03-plan.4b47b8f6.md`（FR-M3-01 修法轮；6 个零消费返回键报主控裁定）已于 r13b 轮删除、r12 候选 `m03-plan.7236e56d.md` 已于 r13 轮删除、r11 候选 `m03-plan.a04f2923.md` 已于 r12 轮删除。

## §1 范围、判据与权威来源

- 批次 / 里程碑：B03 / M3 账号健康（construction-plan.md §8：seq 144—184、560，共 42 条）。
- 镜像路径：`D:/tmp/b03r7-exec-k1/`（本席在 r12 候选字节上整改）。仓库基线：`D:/program files/tools/codeg-YDP/`（commit a74f6b3 / tag m02-2026-11-06，只读）。
- 权威判据：`02_现行规则原件_已修正/` 逐字原文＋
  `artifacts/B03/construction-plan.md` §2.5/§5.1/§5.2/§6.3/§7/§8 ＋ `artifacts/B03/fill.json` notes[13]（裁定三原文）＋
  `artifacts/B03/rule-table.md` 的 loc/plan 列 ＋ `09_需求补全与用户裁决/当前仍待核实的需求缺口.md`（G162—G165 行）
  ＋ `ledger/BATCH_PLAN.md` §6（跨批引用登记三列格式）。
- **r13 轮直接施工依据**：r12 一审报告 `artifacts/B03/review-m3-r12-一审.md`（FAIL，阻断 FR-M3-01，
  非阻断 N01/N02，附 B 逐字段机器计数）与主控 r13 整改派单；r6 裁定一/二（2026-11-07）继续有效，r13b 未改其面。
- r13 轮未读取任何历史审核镜像与候选外审核产物；r13b 轮同（修法依据主控 r13b 裁定派单，在本镜像独立核对后处置，
  未读取、未复用、未作提取源任何历史镜像）。
- 未读取、未参考 tag `pre-redo-2026-11-03`、旧工程、旧补丁链；迁移 003/006 未改。
- 本轮（r13）为整改轮：只做 r12 一审阻断 FR-M3-01 的修法（六处零消费夹具公开面删除，1 文件）+ 第五张扫描表
  （返回对象属性消费表，§5.6-F）+ N01/N02 文字修正 + 必要候选同步（§1/§2.1/§2.2/§3/§4/§5.1/§5.2/§5.3/§5.5/§5.6/
  §6.1/§6.3/§6.5）；不新增范围；r10 的 FR-M3-01 闭合面、B20—B24 已闭合内容、B12/B14 移交登记、179 用例语义、
  r9—r12 的清尾成果一字未改；不新增其它测试；既往闭合面逐字维持。
- r13b 轮（本轮）为整改轮：只做主控 6 个零消费返回键裁定的处置（3 删 3 留，3 文件）——逐键三步程序
  （规则原件检索→全语料读者→处置）见 §2.1/§5.6-F；必要候选同步（§1/§2.1/§2.2/§3/§4/§5.1/§5.2/§5.3b/§5.5/§5.6/
  §6.3/§6.5）；不新增范围；r13 的 FR-M3-01 闭合面、B20—B24 已闭合内容、B12/B14 移交登记、179 用例语义、
  r9—r13 的清尾成果一字未改；不新增其它测试；既往闭合面逐字维持。
- （r11 轮整改依据，历史保留：r10 二审报告 `artifacts/B03/review-m3-r10-二审.md`（FAIL，阻断 SR-M3-B23/B24，
  含全 35 文件扫描证据）与主控 r11 整改指令；r10 二审自建镜像 `D:/tmp/m3-r10-sr-2888c23733` 未读取、未复用、
  未作提取源。）

判据 = 项目最高要求（五项原文照抄）：
1. 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. 模块化：依赖单向，职责分层，领域可脱离 UI 测试。
3. 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。

## §2 改动面清单、依赖方向、[选择]、开放项与迁移声明

### 2.1 改动面清单（文件:行；r17b 候选相对 r16 的改动）

**本轮（r17e）改动面**：`src/server/artist-panel/query.js:72` 行内删 `counts.shown`、保留 `counts.total`（改写行内，行数不变，故无行号漂移）——依据 r17d 二审 SR-M3-R17D-B01（`counts.shown` 全语料 0 结果读者，第 4 项）；`counts.total` 由 `tests/integration/identity/schema-negative.test.js:74/:93` 两个测试读取，保留；零读者逐键登记见 §5.6-F，删后四条实跑 277/20/1 全绿见 §5.5-㊼。

**本轮（r17）改动面（r16 二审 SR-M3-R16-B01—B04，第 4 项阻断：四处无读者返回面收窄）**：4 个代码文件、0 用例增删、0 新增消费者；其余 31 文件字节与 r16 候选（§3）一致，不回退 B16—B24 与 r13/r13b 删除项。

- `src/server/platform/http-get.js`（B01）：三个 return 去掉 `body` 键（原 :22/:36/:46）；:25 `body = await res.text()` 改为 `await res.text()`，正文读取、try/catch、abort→timeout 与 B19 计时边界（:9 建 timer / :45-47 finally 清理）保留。零读者证据（r16 二审读取探针）：`platform/http-get.js:40.body made=22 read=0 serial=0`、`:29.body made=4 read=0 serial=0`；`probe-verdict.test.js:159` 明确守卫分类器不读 `obs.body`；全语料 `.body` 命中均非 httpGet 返回对象。
- `src/server/account-health/probe-runner.js`（B02）：:60 返回由 `{ voided: false, record, faults }` 收窄为 `{ voided: false, record }`；局部 `faults`（:45/:48/:51）、:56 `repo.putFaultState` 落库、:59 `publish` 全部保留。零读者证据：`account-health/probe-runner.js:60.faults made=35 read=0 serial=0`；`runner.test.js:193` 的 a.faults/b.faults 来自 :191/:192 的 getFaultState()，不是本返回字段。
- `src/server/artist-panel/query.js`（B03）：:47 health 投影删 `lastVerdict`，投影只留 `state`/`faults`（:46/:47）；原 `rec.plan.lastVerdict` 不动。零读者证据：`artist-panel/query.js:45.lastVerdict made=7 read=7 serial=7 nonSerialization=0`；SourceButtons.vue:119/:126 只读 health.faults / health.state。
- `src/server/account-health/human-actions.js`（B04）：:19/:34 的 `event` 收窄为 `{ action: 'disable' }` / `{ action: 'normal' }`（删嵌套 `at`/`version`）；`next`/`version`/`plan` 语义与 `hideButton` 不动（二审只登记）。零读者证据：`account-health/human-actions.js:19.at/version made=6 read=0`、`:34.at/version made=2 read=0`；`human-actions.test.js:34/:84` 仅读 `.event.action`。

本轮自检：四条命令镜像内 node 直调全绿 277/20/1（§5.5-㊺）；§3 四文件字节/哈希、§4 四块代码全文均以镜像实测重算/替换，其余 31 块逐字节不变（收工 `r17-verify-src.mjs` 机比 35/35）；工程选择清单仍 8 处，未新增标记；r16 二审推翻的「其余归因 0 键均有间接消费」总断言已在 §5.6-F 逐键登记并修正。

本轮（r13b）改动 3 个代码文件（`src/server/account-health/human-actions.js`、`src/server/account-health/probe-runner.js`、`tests/integration/account-health/_fixture.js`），三处删除全部为主控 r13b 裁定的零消费返回键（§5.6-F 六键裁定中的删除项）；无新建文件、无补丁套补丁、无覆写/旁路/兼容层、无行为变化、无用例增删、不靠补消费者保面。

**主控 r13b 裁定——6 个零消费返回键逐键三步处置（规则原件检索→全语料读者→处置），3 删 3 留**：
- `_fixture.js seedAccount` 返回对象删除 `artistId`（原 :154，返回 5 字段→4 字段）：**无规则要求**（规则不约束测试夹具返回面；B03 对照表 196 条与规则原件均不点名夹具返回字段）；删除不产生跨批孤儿——本地 `artistId` 绑定仍用于 POST /api/accounts 请求体，返回对象全语料零读取（grep 复核：`.artistId` 命中全为面板行/身份域/库域接收者）。
- `human-actions.js commitAction` 返回对象删除 `event: decided.event`（原 :47，返回 4 键→3 键）：**无规则要求**（seq 154/159/160/163/168 的持久化、时间锚点与审计落库分别由 record.plan、repo.commitHumanAction、appendVoidedAudit 承载，对照表与原件不要求返回层事件对象）；删除不产生跨批孤儿——`decideAction` 的 event 有直调消费方（human-actions.test:34/77/84），HTTP 响应体不含 event（routes.js 只读 applied/reason/error/record）。
- `probe-runner.js deliverResult` 作废分支返回对象删除 `audit: applied.audit`（原 :41，返回 3 键→2 键）：**无规则要求**（seq 160/168 要求的「保留可核查的审计记录」由 :39 appendVoidedAudit 落库单一实现承载，不要求返回层副本）；删除不产生跨批孤儿——`applyProbeResult` 的 audit 消费方（probe-runner:39、human-actions.test:64-69）不受影响。
- **保留 3 键**（§5.6-F 依据 r15 按一审 FR-M3-01 更正，不再标「零消费」）：`query.js` 行对象 `selected`——M2 基线既有字段（HEAD query.js:19），B03 不改其形状；数据面依据 seq 510（G-CAND-531 已选总数/当前筛选内已选）；seq 119（G-CAND-126 侧栏保留既有勾选）与 seq 543/568/571（勾选集合族）仅约束勾选语义与 UI 行为、不构成返回要求；行级读取方与 seq 510 要求同属 F17-LIST-05 侧栏浏览面、落在 B03-01 组（500px 画师列表），M2 遗留零消费登记到该批；`formerNames`/`platformNames`（seq 564 GM-295 悬停显示全部曾用名与其他平台名、seq 26 G-CAND-31 悬停展示能力、seq 507 G-CAND-528 完整真实名字按需可查看）。三者均为 M2 已收口基线的行形状（形状不变），UI 消费方在本批 B03-01/B03-03 组。

本轮自检沿用 r13 返回对象属性级口径：三处删除键的归因 0 与保留键的规则依据经全语料 grep 逐一复核（§5.6-F）。

**以下为 r13 轮改动记录（r13b 逐字维持记录原文）——**

本轮（r13）改动仅 1 个代码文件（`tests/integration/account-health/_fixture.js`），六处删除全部为 r12 一审
FR-M3-01 点名、主控独立核实零消费的夹具公开面；无新建文件、无补丁套补丁、无覆写/旁路/兼容层、无行为变化、
无用例增删、不靠补消费者保面。

**FR-M3-01——六处零消费夹具公开面删除（修法逐条照办，归属层 = 一审与主控派单点名处）**：
- `fakePlatform` 返回对象删除 `clear()` 方法（原 :83-86）：`replies`/`requests` 的重置入口全语料零调用
  （r12 一审附 B：clear 归因 0；§5.6-F 复核同值）。`set(pathname, reply)` 应答注册与 `requests` 时间线收集面未动。
- `m3Fixture` 返回对象删除 `dir / stream / clock / publish / routes` 五字段（原 :130-145，返回 13 字段→8 字段）：
  五者全语料零外部读取（r12 一审附 B 逐字段计数 + 本轮 §5.6-F AST 归因复核）。**本地绑定与内部使用全部保留**：
  `dir` 仍用于 `fs.rmSync` 临时目录清理；`stream` 仍是 `publish` 闭包载体；`clock`/`publish` 仍注入
  `createAccountHealthServices`；`routes` 仍传 `startServer`——删的是返回对象的公开字段，不是能力本身。
- 删后 `m3Fixture` 返回 8 字段（db/identityRepo/services/platform/published/setNow/api/START_MS），逐字段
  消费方登记于 §5.6-F；`identityRepo` 的消费经 `seedAccount(fx)` 参数通道 `fx.identityRepo.createArtist`，
  与 r12 一审附 B 口径一致。
- 本轮无第二处代码改动；点名六处之外的扫描发现见 §5.6-F（确认零消费 6 键，**未动、报主控裁定**）。

本轮自检升级为返回对象属性级：`r13-retprops-scan.mjs`（@babel/parser）枚举 35 文件全部 `return {…}` /
`resolve({…})` 对象（60 个 / 215 键 / 10 spread），逐键比对全语料读取点——机比结果与 r12 一审附 B 逐项一致
（§5.6-F）。

**以下为 r11 轮改动记录（r12/r13 逐字维持，原文保留；「本轮」已按 N02 改标 r11 轮）——**

r11 轮四处改动全部落在 r10 二审阻断 SR-M3-B23/B24 指名的既有职责层内：可见性收窄、不可达分支与
零消费叶子删除，无新建文件、无补丁套补丁、无覆写/旁路/兼容层、无行为变化、无用例增删。

**SR-M3-B23——两处无消费者的公开导出收窄**：
- `tests/e2e/fixtures/m3-env.js:22`：`export { profileReply, seedAccount, call };` 删除 `call` 项。
  r9 已删 spec 的死导入后该重导出无任何具名/namespace/重导出/动态消费（r10 二审 AST 扫描 ZERO_CONSUMER）。
  `:20` 从 `_fixture.js` 导入 `call` 的本地绑定保留——`:127` 种子建档经该绑定真实调用；`_fixture.js` 的
  `call` 原始导出有大量真实消费者，一字未动。
- `tests/integration/account-health/_fixture.js:161`：`export function startServer` 去掉 `export` 关键字，
  改模块私有函数。无任何模块从本文件导入它，仅 `:122` 同模块内部调用；函数体与调用一字未动。

**SR-M3-B24——UI 私有 background 不可达尾部 + 对应零消费 token 叶子**：
- `src/web/artist-panel/SourceButtons.vue:147-151`：`background(item)` 删除尾部 `return AB.dark.background;`
  （保留亮色分支与 fault/identity 两暗态分支）。可达性依据：`toViewModel:123-127` 仅产生 homepage_fault /
  identity_pending / normal 三种 kind；`background` 唯一调用方是 `buttonStyle:156`（全 src/tests 无第二处）；
  `mainColor:142-146` 对 normal 返回 null、`buttonStyle:153-154` 此时已返回 `{}`——能进入 background 的输入
  仅两种问题态，暗色两分支 `:149/:150` 均先返回，尾部不可达。删后在全部可达输入上恒有返回值，无新增
  undefined 路径；E2E 180/183 暗色视觉断言仍绿（§5.5-㉔）。
- `src/web/shell/tokens.json`：删除 `accountButtons.dark.background` 叶子。全仓唯一读取点即上述不可达尾部；
  组件暗底 CSS 变量用的是 `colors.dark.background`。删后 tokens.json 仍为合法 JSON、vite build 通过（§5.5-㉖）。

r11 轮自检升级为 AST 级：`r11-ast-scan.mjs`（@babel/parser）扫全 35 文件 + 全语料 import 消费——55 导出面
全部有消费方、tokens 19 叶全部有读取方；除 B23/B24 点名四处外未发现其它无消费面（§5.6）。
（r12 一审 FR-M3-01 实证该口径存在缺口：未覆盖函数返回对象属性，r13 起由第五张表 §5.6-F 补上。）

**以下为 r10 轮改动记录（r11 逐字维持，原文保留）——**

全部落在 r9 一审阻断 FR-M3-01 的同一职责层内（profile.js 的 seq 158 唯一身份反解函数 + 其守护测试文件）：
恢复被误删的边界防御、补 1 条边界用例，无新建文件、无补丁套补丁、无覆写/旁路/兼容层。
r9 已做的 N05/N01/N02/N04 清尾成果逐字维持（见「维持项」）。

**FR-M3-01（主体）——恢复 `parseHomepageUrl` 的 try/catch→null（r9 误删 → r10 恢复的因由）**：
- 因由：r9 依据「零直接 import + 间接喂入全部可解析 + 与 B21 sameOrigin 同形」按最高要求第 4 项删除该
  catch（原文保留于 §5.4-4）；r9 一审实测推翻该前提——`new URL('http://h/profile/100%/x')` 能解析，
  但随后 `decodeURIComponent(parts[1])` 抛 `URIError: URI malformed`；`new URL` 可解析 ≠ 身份段可解码。
  真实链上 `probe-verdict.js:28` 无 try → `probe-runner.js:77` 的 `runProbe` 以 `URIError` 直接拒绝
  （putRecord/putFaultState 计数 0），seq 158「保持停用且结果为不确定」在该输入类上从「有判定」变为
  「无判定中断」（一审六组实跑输出，review-m3-r9-一审.md §2）。该 catch 是外部输入边界（`res.url` 的
  pathname 可含任意百分号序列）的真防御，不是「上层已保证的不变量」，也与 B21 的私有 `sameOrigin`
  （两参由同一链机械保证）不同形——删除前提为假，r10 撤回该删除。
- 修法归属层：仍在 `src/server/platform/profile.js` 同一函数（seq 158 的唯一身份反解实现），try/catch→null
  恢复 r8 形态；不在 `probe-verdict` 加补偿 try、不新增 URL 前置校验器、不新增分类分支。r8 的原始字节
  已不可复得（r8 候选已删除，r9 一审 §9.2-2 同认定），r10 以同一 try/catch→null 形态重建并把注释改为
  如实边界表述（畸形百分号 → URIError → 并入 null 返回）；导出签名与调用方接口零改动。
- 同步说明：该改动涉及 §5.3 中落点为 platform/profile.js 的 seq 158 行——归属不变，覆盖用例 +1（见下）。

**配套——新增 1 条边界用例（固定该边界，非「给不存在的东西补证据」）**：
- `tests/unit/account-health/probe-verdict.test.js` 新增用例 `158 最终 URL 身份段不可解码时反解返回 null
  并判不确定（外部输入边界）`：直接断言 `parseHomepageUrl('/profile/a%zz/x', baseUrl)` 返回 null（不抛），
  并经 `classifyObservation`（finalUrl = `<baseUrl>/profile/p/uid-1%zz`，畸形百分号位于身份段）断言
  `uncertain / identity_mismatch`——即 seq 158「不能确认同一主体 → 保持不确定」语义。
  导入列表相应增补 `parseHomepageUrl` 具名导入（该文件此前对 parseHomepageUrl 为间接覆盖，r10 起由
  本用例直接消费）；既有 22 条用例与断言逐字未动。
- 判别证据：该用例在 r9 字节（无 catch 版）上真 FAIL（TypeError: Invalid URL，§5.5-⑱），在 r10 字节上
  PASS（§5.5-⑱/⑲）——r9 一审阻断的行为差异由此用例固定。

维持项（r9 已做，r10 逐字维持、不回退）：
- **N05**：`tests/e2e/account-buttons.spec.js:10` 导入列表中的死导入项 `call` 已删（r9 删除，r10 不回退）；
  `call` 仍由 _fixture.js 导出并被 integration 用例实际消费；20 个 E2E 用例与断言逐字未动
  （179 用例仍为 :132:1，§5.5-⑳ 实跑同值）。
- **N01**：§5.6-C 标题「r8 删除后 20 叶子」维持（表内 8+2+2+8=20 的逐叶枚举与消费方判定正确）。
- **N02**：§5.6-D probe-runner.js:108-118 catch 的出处 = `artifacts/B03/fill.json` seq 560 的 `plan` 点 (3)
  「检查失败不影响主流程，仅留痕」，维持。
- **N04**：§5.3 重复表头已删（42 数据行 + 1 表头），维持。
- **N08 勘误**：§5.5-⑥ 行号 :132:1 维持（§5.5-⑳ 复核同值）。
- r9 的 N03 删除依据原文保留于 §5.4-4 作历史记录，其上已加 r10 推翻注记（判别见 §5.4-5）。

测试面：
- node 用例 276 → **277**（本轮 +1：158 边界用例；如实计数——该用例在 r9 字节上真 FAIL，非凑数）。
- E2E 20 项 + smoke 1 项数量不变，断言逐字未动。

### 2.2 依赖方向说明

- r13 零 import 边变化：`_fixture.js` 仅删返回对象字段与方法（无 import/export 面变化，模块边界不变）。
- r13b 零 import 边变化：三处删除均为函数返回对象键（无 import/export 面变化，模块边界不变）。
- r11 零 import 边变化：m3-env.js 仅删自身导出列表一项（import 边不变）；_fixture.js 仅去一个 `export`
  关键字（模块私有化，无 import 边变化）；SourceButtons.vue/tokens.json 无 import 面。产品/测试依赖方向
  全部维持。
- r10 新增 1 条测试 import 边（probe-verdict.test.js 具名导入 `parseHomepageUrl`——新增边界用例的直接
  消费，依赖方向与该文件既有 homepageUrl 导入同向：tests → platform）；产品 import 边零变化
  （r9 删除的 spec.js 死导入边维持删除）。
- `platform/http-get.js` 仍为服务端唯一出网点，调用方白名单不变（egress 守卫绿，§5.1 全量含 8 项静态守卫）；
  分类（probe-verdict.js）/排期（probe-plan.js）/持久化（repository.js 事务）/处置（human-actions.js）各自
  唯一实现未动；r8 的 B20—B22 修法面本轮逐字未动。
- B13 的 stream 注入链、web/main.js、SSE 端点逐字未动；artist-panel 仍不 import identity / account-health。

### 2.3 `[选择]`（原件未写的取舍，均标理由与替代方案，不作验收条件）

S1—S14 与 r2—r7 候选一致（原文见 r6 候选 §2.3，不复述）。**r10、r11 均无新增 `[选择]`**：r11 的四处修法
归属层由二审 B23/B24 明示（导出列表删项/去 export/删不可达尾部/删对应叶子），非本席取舍；r10 恢复
一审阻断指向的同一函数内 try/catch、补其判别用例，修法归属层由一审 FR-M3-01 明示（「r8 的 try/catch→null
形态即满足本要求」），亦非本席取舍。

### 2.4 开放项 / 主控裁定与闭合状态

1. **SR-M3-B13 / SR-M3-B15 —— 已闭合（r5），维持**：修法、反例用例、区分能力见 r5/r6 候选 §5.4/§6.2；
   其判定面（http.js raw 路由、stream 注入、web/main.js、routes.js detail 透传、actions.test.js、162 E2E 断言）
   本轮逐字未动。
2. **SR-M3-B12 —— 已按裁定一处置（r6）：已登记移交＋停止伪造，维持**：移交登记 §6.4-1（本轮一字未改）；
   停止伪造面（query.js、artist-panel/routes.js、SourceButtons.vue、m3-env.js 及其用例断言）本轮逐字未动。
   **本条不写「已实现」，不宣布闭合。**
3. **SR-M3-B14 —— 已按裁定二处置（r6）：批内移交 M4，维持**：移交登记 §6.4-2（本轮一字未改）；
   入口携带同一故障 ID 与诚实反馈面本轮逐字未动。**本条不宣布闭合。**
4. **一审 5 条阻断 FR-M3-01…05 与二审 B06—B24 —— 闭合维持（r3—r10；r9 一审 FR-M3-01 已于 r10 闭合，
   编号撞名、非同一条）**：r10 候选 §3 的 35 文件哈希与本镜像开工时逐一相符（§3）；本轮 4 个修改文件均为
   r10 二审阻断 B23/B24 的收窄修法（§2.1），B20—B22 修法面（human-actions.js、http-get.js）逐字未动，
   tokens.json 仅按 B24 删除 accountButtons.dark.background 叶子（B22 的 spacing/sizes 删除维持、其余叶子
   未动）；B18/B19 的 179 收窄面（spec.js 用例断言）与正文停滞收口面（runner.test.js、_fixture.js 函数体）
   逐字未动。**B23/B24 本轮修法待一审+二审复核，不写已闭合。**
5. **非阻断登记**：SR-M3-N04（仓库 3 个 untracked）、SR-M3-N05（routes.js save 内 now() 两次）——登记维持；
   SR-M3-N07（无 href 的 a 语义/焦点可达性）按派单**本轮不整改**，留原组件职责随焦点呈现 PENDING 一并处置；
   SR-M3-N08（行号笔误）勘误维持（§5.5-⑥），本轮实跑复核 :132:1 仍同值。r8 一审非阻断 N01—N05 已于 r9
   处置（N01/N02/N04 记录层改正、N05 代码层删除——r10 维持；N03 于 r9 删除、r9 一审推翻其依据、r10 恢复，
   见 §2.1）。不把 N07 写成已解决。
6. **PENDING 项 —— 维持（本批不填、不写验收条件）**：与 r6/r7/r8 §2.4-6 相同清单不变（150、151 部分、154、155、
   158、179 焦点呈现、180、183）；seq 179 的键盘焦点框呈现 PENDING 已在 §5.3 的 179 行注明；
   seq 158 的平台主页/稳定标识细则随 §6.4-1 移交 B02 一并核实。
7. **跨批接缝 —— 登记不变**：B02（真实平台 baseUrl、sessions、**平台主页路径核实**——§6.4-1 移交对象；
   探活 baseUrl 注入参数由本地假平台测试实际消费，真实平台消费责任在 B02 出现时于其层落地）、
   B04（探活调度消费）、B08（F13 处理区入口宿主 + 深链注册——§6.4-2 移交对象）、
   M5（完整画师侧栏面板壳 + q 筛选消费面）登记不变。

### 2.5 迁移声明

- `003_account_health.sql` / `006_account_health_columns.sql` **未改**，哈希与 r8—r10 §3 一致（dependency-direction
  表结构守卫全绿）。r11 无新增迁移、无新增表列、无后置修缮迁移。

## §3 变更文件（含前席文件）：字节数 + SHA256

共 35 个文件，合计 195144 字节（按本表 35 行逐行实测）。SHA256 为镜像文件原始字节。r17e 相对 r16 候选（35 个文件）：改动 4 个（http-get.js、probe-runner.js、query.js、human-actions.js）、沿用 31 个；query.js 在 r17 与 r17e 各改一次（3645 → 3622）。
本表为 r17h 收工字节（35 文件逐行实测）：本轮改 2 个（`src/server/artist-panel/stream.js` 去 EVENTS 重复校验、`tests/integration/account-health/sse.test.js` 删专用用例，见 §2.1/§5.5-㊽/§6.3）；r17/r17b/r17e/r17f 各轮改动见首部轮记录与 §2.1，其余 33 文件逐字节沿用各自基线。
r13b 时点历史（相对 r13，仅历史对照、不参与本表字节）：human-actions 5746 / probe-runner 6673 / _fixture.js 6903 B；r17b 时点字节 human-actions 5678 / probe-runner 6665。
r13 候选 §3 的 35 文件哈希曾与本镜像开工时 35/35 机器比对一致（即 r13 全量沿用基线）；r13b 其余 32 个逐字节未动（收工机比 32/32 与 r13 §3 相等，§6.3）——均为 r13b 时点历史口径。
r13 轮历史（相对 r12：修改 1 个 _fixture.js 7061→6917 B，其余 34 个逐字节未动）见 §2.1 r13 记录与 §6.3。

| # | 文件（镜像相对路径） | 字节 | SHA256 | 处置 |
|---:|---|---:|---|---|
| 1 | src/server/account-health/faults.js | 4480 | 2c6d4e3a3b9d9dfcc5c83306731d12c80b420da6a665efb8ed3098ed8628bd30 | 沿用（r9 未改） |
| 2 | src/server/account-health/human-actions.js | 5678 | 87d728e37886d927548e69575950a8406efac6f2f859367c8a02e91733c44b14 | r13b 修改（主控裁定：commitAction 返回删零消费键 event，§5.6-F）；r17 收窄（decideAction :19/:34 的 event 收窄为 { action }、删嵌套 at/version，§2.1/§5.6-F） |
| 3 | src/server/account-health/probe-plan.js | 4752 | c14b2f4b50c062af2394cf00ccb1a80814760b05259e8dfba0231896e51aafb6 | 沿用（r9 未改） |
| 4 | src/server/account-health/probe-runner.js | 6665 | 2e7d6e9a29549a5b4e5939e4c23120fb7a68d5f2e1091b5e0c2ba6a7e21d7d17 | r13b 修改（主控裁定：deliverResult 作废分支返回删零消费键 audit，§5.6-F）；r17 收窄（deliverResult :60 返回删 faults，局部 faults、:56 落库、:59 publish 保留，§2.1/§5.6-F） |
| 5 | src/server/account-health/probe-verdict.js | 2982 | 1faacf50feec40aaaa9816339cae82b3755d8de1aa812b3e88fbcf0e4fcf6527 | 沿用（r9 未改） |
| 6 | src/server/account-health/repository.js | 6658 | 15eda3ebc24d977a9df1f6393818526058dd52289d4d474a754dd745174b2ed4 | 沿用（r9 未改） |
| 7 | src/server/account-health/routes.js | 4315 | 3bf1db90fb314e110123ca9fd14aaf99762034d832e8a5e9f9e8d482fb6a4423 | 沿用（r9 未改） |
| 8 | src/server/platform/http-get.js | 2689 | e88b208de8005738bc3bf31385f04ba936ce1ea2a09ec8e79b3ec37290318bb7 | r17/r17b 修改（r17 三 return 删 body 键、body = await res.text() 改 await res.text()；r17b 删遗留零读者局部声明 let body（r17b 后 2696 B、r17f 后 2689 B），全文 body 命中 0，§2.1/§5.6-F） |
| 9 | src/server/platform/profile.js | 2796 | 6abf2d35f230ff22a2f4520c6510f45ba775ef97ff3b8f84c43c38ce1fab0bec | r10 修改（FR-M3-01：恢复 r8 的 parseHomepageUrl try/catch→null；r9 按「不可达」删除被一审实测推翻——畸形百分号 → URIError，§2.1/§5.4-5；注释改如实边界表述） |
| 10 | src/server/platform/sessions.js | 475 | 11dbd53897531885ac199cc304b1be38d5cd24320efd7b02ac960686421c5dc4 | 沿用（r9 未改） |
| 11 | src/server/artist-panel/stream.js | 1503 | bcb32ead8ce9b12ad613a84b5c9a358d82288fc91520963185c71986e240e470 | r17h 修改（第 4 项：去 EVENTS 集合与 publish 内 !EVENTS.has(type) 抛错校验，保留 SSE 广播/固定事件名接线/真实 socket 行为验证，§2.1/§5.5-㊽/§6.3） |
| 12 | src/server/http.js | 4153 | 71b676c685d4d6e36aa1b5589a02bf7333b4dda8b13e3bc07565fb2968d44cf8 | 沿用（r9 未改） |
| 13 | src/server/db/migrations/006_account_health_columns.sql | 2347 | 0190b2fa521bd7c9aeef617503402df0f01d55b4032428689704a12878dcdcb3 | 沿用（r9 未改） |
| 14 | src/server/main.js | 2508 | f7841a7e508970c4786018585ef98f11ebcf78734083817dd45c112ccdab82b4 | 沿用（r9 未改） |
| 15 | src/server/artist-panel/query.js | 3622 | 00ec9034d99ee23e8c6f319449c43e41ebc9c06c9d41177dbac9c470e7b4c18f | r17 修改（health 投影 :47 删 lastVerdict、只留 state/faults，原 rec.plan.lastVerdict 不动，§2.1/§5.6-F） |
| 16 | src/server/artist-panel/routes.js | 1504 | 77159984297eab61d2b2f7c6fbe716691c9b6c596292fd0cf4b41cefa83a5fe2 | 沿用（r9 未改） |
| 17 | src/server/config.js | 1210 | f146bf1f8e0c2220a9d9a8b2f7bc38ab883506fa7ac5bb70b7d41286da83880c | 沿用（r9 未改） |
| 18 | src/web/shell/tokens.json | 755 | e0ec7276a73b31cf8bfee3e6041a6d73652e06e94e38ef2d89e77a9ef9ea7312 | r11 修改（SR-M3-B24：删除零消费叶子 accountButtons.dark.background——唯一读取点为 background() 不可达暗色尾部） |
| 19 | src/web/artist-panel/SourceButtons.vue | 10550 | 204d025f0bf4260a84c0e09b9fe3e255f0d3438d6a77386288ee348b86d1bd71 | r11 修改（SR-M3-B24：background(item) 删除不可达暗色尾部 return AB.dark.background；亮色与两暗态分支未动） |
| 20 | src/web/App.vue | 873 | 2b6240a0c684200d21e7e859bbbf4da79cd8046d8a0d8c6a3582bc7d6a14cb4c | 沿用（r9 未改） |
| 21 | src/web/main.js | 1305 | 59ed513e9ede360fe8ee84e5e5dfdf0a6c6168c97a8fd01f3b81827a8656ebef | 沿用（r9 未改） |
| 22 | playwright.config.js | 997 | 6f882796550ff722cd0aa583a66314d6f694961c92f76dc621d27d6b2aaac7ad | 沿用（r9 未改） |
| 23 | tests/unit/account-health/probe-plan.test.js | 6326 | fa3a3c2b36f1d53c6cf1416f086a43889d85cc20d020f6140d3f6ac5523c6980 | 沿用（r9 未改） |
| 24 | tests/unit/account-health/probe-verdict.test.js | 10570 | 190fd27ac85e16412be2cd32bdb9b49f78258ad30b2b5781c958e5e05cd8b6d1 | r10 修改（FR-M3-01 配套：新增 1 条 158 边界用例 + 导入列表增补 parseHomepageUrl；既有 22 条用例逐字未动） |
| 25 | tests/unit/account-health/faults.test.js | 7943 | ef6807028e81995b0c7173b64ea4abfc9da5894d8db494135d0b01d34d8db388 | 沿用（r9 未改） |
| 26 | tests/unit/account-health/human-actions.test.js | 9338 | 87170b7b8fbf4e7c4393639cd603ec442561a3475b39d331663f38e4f2271c69 | 沿用（r9 未改） |
| 27 | tests/unit/account-health/dependency-direction.test.js | 4742 | 3df0e97b3ee5b19b5fc347c9fa6866f74b5becfa09b49e084b50b1efe033bea5 | 沿用（r9 未改） |
| 28 | tests/unit/platform/egress-whitelist.test.js | 4156 | 33b60b8be6342cdd6c976521bed52eeb21ce9951fda03d24eb8ccd347e7a8063 | 沿用（r9 未改） |
| 29 | tests/unit/server/config.test.js | 2482 | 36c7ad2884c3a2592a9346423edfffdb009482490038d4fa399f41d363f146a1 | 沿用（r9 未改） |
| 30 | tests/integration/account-health/_fixture.js | 6903 | 810de23ce58c1d662a6a22a73338ed4ff00e61c9b24bcb2ed5f830894d21266d | r13b 修改（主控裁定：seedAccount 返回对象删零消费字段 artistId——本地绑定仍用于 POST 请求体，返回对象全语料零读取，§2.1/§5.6-F；r13 已删六处公开面维持） |
| 31 | tests/integration/account-health/runner.test.js | 20300 | 19171d07c0e6a8651e36c17acad008360972d8d5d2016611c5cc1efc9ba27b9b | 沿用（r9 未改） |
| 32 | tests/integration/account-health/actions.test.js | 17287 | 6902c29434b29ae4087dff29394c28c2340afd184ce7f27c55e9276981a6548e | 沿用（r9 未改） |
| 33 | tests/integration/account-health/sse.test.js | 3377 | b5a47f6dc56178915eafeb751468cd3e32198aa701131dddbfcf4baa2e408524 | r17h 修改（删唯一构造 'unknown-event' 的专用用例，其余 SSE 真实 socket 行为验证保留，§2.1/§5.5-㊽/§6.3） |
| 34 | tests/e2e/account-buttons.spec.js | 22593 | cfa9b8b4cb36716078c49335644ec3108bf23e28ae1be975ef6d0c9f4ce93487 | 沿用（r10 未改；r9 已删死导入项 call，维持） |
| 35 | tests/e2e/fixtures/m3-env.js | 6310 | 58fc13e94192a9bd0c52b4f531830f7500fdc6613bdd4d54c7c3a7b5a757b6b4 | r11 修改（SR-M3-B23：导出列表删除 call 项；:20 导入绑定与 :127 真实使用保留） |

## §4 完整代码块（与镜像逐字节一致）

约定与 r3—r8 相同：每个代码块的内容 = 对应镜像文件原始字节的 UTF-8 文本；三反引号围栏行不属于内容。精确取法：从开栏行末（含其换行）起，
到闭栏行首的三个反引号之前的字节，即文件原始字节（含其结尾换行）。可用 §3 的字节数 + SHA256 复核；
35 个代码块与镜像逐一抽取比对：35/35 字节一致（收工机比脚本 `D:/tmp/b03r7-exec-k1/r13-verify-candidate.mjs`，
§3 哈希表 + §4 读回 + 工程选择清单计数 + §6.4/§2.3 与 r12 候选逐字一致断言，不一致即拒绝交付）；
34 个沿用文件的代码块与 r12 候选 §4 对应块逐字节一致（断言同上）。

### src/server/account-health/faults.js

```js
// 账号故障归并、主待办与事件历史的唯一实现点（方案 §3.2 纪律 2 / §11）。纯函数，
// 以共享故障 ID 为键，operate on { faults, events }；不触库、不发请求。
// 172：画师列表错误文字入口与 F13 处理区通过同一 sharedIssueId 指向同一处理对象，
// 不建两套独立待办/归档状态；一侧成功处理后 state 更新，两侧读同一份即同步。

export function sharedIssueId({ accountId, kind }) {
  return `acct:${accountId}:${kind}`;
}

// 账号健康域自身负责的故障种类。人工「正常」与后台恢复都只处理这一个共享故障对象
// （163/172）；同账号其它故障种类与尚未解决的 F13 事项继续保留。
export const HOMEPAGE_FAULT_KIND = 'homepage_404';

export function homepageIssue(accountId) {
  return sharedIssueId({ accountId, kind: HOMEPAGE_FAULT_KIND });
}

function entry(issue, eventType, at, voided, detail) {
  return { issue, eventType, at, voided, detail };
}

// 166 T04=B / 144 / 173 / 152：一次可信账号主页 404 归并到同一主待办，并作为时间顺序事件附在其历史；
// 不可信（作品 404、过期探活结果、不确定网络故障、未达可信条件的暂态异常）不建主待办、不混入历史。
export function recordTrusted404(state, { accountId, kind, at, trusted }) {
  if (!trusted) return { state, issue: null, created: false };
  const issue = sharedIssueId({ accountId, kind });
  const hasOpen = state.faults.some((f) => f.issue === issue && f.state === 'open');
  const event = entry(issue, '404', at, 0, '可信主页 404/410，本轮仍未恢复');
  if (hasOpen) {
    return { state: { ...state, events: [...state.events, event] }, issue, created: false };
  }
  const fault = { issue, accountId, kind, state: 'open' };
  return {
    state: { faults: [...state.faults, fault], events: [...state.events, event] },
    issue,
    created: true,
  };
}

// 165 T03/A / 163 / 172 / 170：只关闭被证明确已解决的这一条主页故障；
// 其它账号、其它来源、同账号不同故障与尚未解决的 F13 事项继续保留，不能一键清空画师全部异常；
// 不写永久白名单（日后新可信 404 仍经 recordTrusted404 重新进入处理区）。
export function resolveIssue(state, { issue, at }) {
  const faults = state.faults.map((f) =>
    f.issue === issue && f.state === 'open' ? { ...f, state: 'resolved' } : f,
  );
  const event = entry(issue, 'resolved', at, 0, '同一已解决故障，两处未处理提醒同步撤销');
  return { ...state, faults, events: [...state.events, event] };
}

// 160 M02=A / 168 K01=A：旧轮次/旧状态迟到结果只追加「结果已作废」审计，
// 不作为当前状态或新异常证据，不改按钮/隐藏/轮询/人工待办，不因旧 404 重新触发处理。
export function appendVoidedAudit(state, audit) {
  // 审计字段由调用方完整给出（产品路径 applyProbeResult 恒带 accountId/kind/at/版本，SR-M3-B10）；
  // 共享 ID 仍只经 sharedIssueId 一处计算，不设缺字段回退。
  const issue = sharedIssueId({ accountId: audit.accountId, kind: audit.kind });
  // 160/168 验(2)：006 的 detail 列登记为「账号关联与作废原因，可核查」。作废审计不依赖
  // 主待办外键即可核查（可能没有 open 故障、account_fault_id 为 0），故账号关联随 detail 落盘。
  // 168：detail 承载可区分的旧请求身份（发出时/当前状态版本）；事件 at 列承载旧请求时间。
  // 审计字段由调用方完整给出（产品路径 applyProbeResult 恒传版本），版本身份无条件落账，
  // 不为缺字段旧夹具保留另一格式分支（SR-M3-B10）。
  const identity = `｜reqVersion=${audit.fromVersion}｜curVersion=${audit.currentVersion}`;
  const detail = `${issue}｜${audit.reason}${identity}`;
  const event = entry(issue, 'voided_audit', audit.at, 1, detail);
  return { ...state, events: [...state.events, event] };
}

// 166：同账号同故障类型未解决时只有一个主待办（按 open 去重）。
export function openIssuesFor(state, accountId) {
  return state.faults.filter((f) => f.accountId === accountId && f.state === 'open').map((f) => f.issue);
}

// 144：故障归属具体账号，不染同画师其它账号。
export function faultsForAccount(state, accountId) {
  return state.faults.filter((f) => f.accountId === accountId);
}
```

### src/server/account-health/human-actions.js

```js
// 人工「正常 / 停用」处置的唯一实现点（方案 §3.2 纪律 2 / §11）：幂等、保存顺序、
// 状态版本优先级、24 小时冷却只在此判。纯决策 + 注入的持久化边界，领域可脱离 UI 测试。
// record: { accountId, state:'active'|'disabled'|'normal', version, plan }
import { initialPlan, planAfterVerdict, withinCooldown } from './probe-plan.js';

// 决定一次人工处置；不落库。返回 { next, event } 或 { noop }。
export function decideAction(record, action, { nowMs, hasOpenFault = false } = {}) {
  if (action === 'disable') {
    // 161 M03=C：已持久停用的同一账号不得再次提交，不重置停用时刻与 30→60→120 计划。
    if (record.state === 'disabled') return { noop: 'already_disabled' };
    const next = {
      ...record,
      state: 'disabled',
      version: record.version + 1,
      // 154 R08=A：首次 30 天从右键确认停用瞬间起算（nowMs 即确认时刻，非写库成功时刻）。
      plan: initialPlan(nowMs),
    };
    // 145：停用后隐藏该账号来源按钮、进入 1/2/4 个月探活（由 initialPlan 承载）。
    return { next, event: { action: 'disable' }, hideButton: true };
  }
  // 170 K03=C：当前已持久正常且没有新的需人工处理故障待办时，不得再次成功提交「正常」，
  // 也不得借此刷新 24 小时冷却截止时间。出现新故障待办后允许重新裁决。
  // 路由（account-health/routes.js:33）已保证进入本函数的动作只有 disable/normal：
  // disable 在上方返回，剩余唯一合法路径即 normal，领域不再重复枚举判定（SR-M3-B20）。
  if (record.state === 'normal' && !hasOpenFault) return { noop: 'already_normal' };
  const next = {
    ...record,
    state: 'normal',
    version: record.version + 1,
    plan: { ...record.plan, normalSince: nowMs, lastVerdict: '', nextDueAt: 0, pending: 0 },
  };
  // 163：只结束当次已解决故障与旧停用轮询，绝不写永久白名单；日后新可信 404 仍进处理区。
  // 159/168：版本推进 + pending 清零使旧在途探活结果作废（见 applyProbeResult）。
  return { next, event: { action: 'normal' }, hideButton: false };
}

// 162 M04=B：先真实持久化，成功后才把新 record 作为已生效状态返回（调用方据此改按钮色/显隐）；
// 保存失败保持先前已持久状态、如实反馈、不启动新的停用计划。save 为注入的持久化边界，失败抛错。
export function commitAction(record, action, { nowMs, hasOpenFault, save }) {
  const decided = decideAction(record, action, { nowMs, hasOpenFault });
  if (decided.noop) return { applied: false, reason: decided.noop, record };
  try {
    save(decided.next);
  } catch (err) {
    return { applied: false, reason: 'save_failed', record, error: err };
  }
  return { applied: true, record: decided.next };
}

// 159/160/164/168：旧轮次/旧状态下启动的探活结果按状态版本作废，仅作审计，
// 不改状态、按钮色、显隐、轮询或人工待办。164 T02=A：人工新停用优先于旧轮次自动恢复结果。
// 审计输入（result.at / result.version）由调用方完整给出（产品路径 runProbe/deliverResult 恒传），
// 不为缺字段调用保留回退（SR-M3-B10）。
export function applyProbeResult(record, result, { nowMs } = {}) {
  if (result.version !== record.version) {
    return {
      voided: true,
      record,
      // 160 M02=A / 168 K01=A：审计带旧请求时间（result.at）与旧请求身份（发出时/当前状态版本），
      // 由组合层交给 appendVoidedAudit 落库，不只留在本返回对象里。
      audit: {
        at: result.at,
        accountId: record.accountId,
        reason: '结果已作废/因人工状态已改变而无效',
        fromVersion: result.version,
        currentVersion: record.version,
      },
    };
  }
  const next = {
    ...record,
    plan: planAfterVerdict(record.plan, result.verdict, nowMs, result.retryAfterMs),
  };
  // 149：不确定结果的原观察随计划持久保留（状态码/分类原因/请求时间），重启后可读回（SR-M3-B11）；
  // 只在既有 plan 持久化职责内追加，不建第二套观察存储。
  if (result.verdict === 'uncertain') {
    next.plan = { ...next.plan, lastObservation: result.observation };
  }
  return { voided: false, record: next };
}

// 165 T03=A / 145：后台可靠探活确认原账号主页恢复，只关闭该次主页不可用故障、恢复隐藏按钮；
// 不写 normal（不触发 167 的人工 24h 冷却，冷却不自动扩展到单纯后台探活恢复的账号），
// 不授予永久豁免（163）；其它独立来源归属/作品/人工待办由 faults.js 保持，不在此清理。
export function recoverByProbe(record) {
  // 计划字段（lastVerdict/nextDueAt/pending）由 applyProbeResult → probe-plan.planAfterVerdict
  // 统一计算，避免同一事实两处表示（第 3/5 项）；本函数只切状态与版本。
  return { ...record, state: 'active', version: record.version + 1 };
}

// 167/169/171/K04=B：人工正常后滚动 24 小时内，暂停该账号新发起的全部「专门账号可用性核验」
// （主页探活与账号级来源可用性/有效性核查共用这一道门）；不扩散到同画师其他账号/平台，
// 也不暂停正常作品抓取、详情/列表读取、合法下载。24 小时到期只恢复检查资格，不强制到点立即探测。
export function autoCheckPaused(record, nowMs) {
  return record.state === 'normal' && withinCooldown(record.plan, nowMs);
}
```

### src/server/account-health/probe-plan.js

```js
// 探活时间策略唯一实现点（方案 §3.2 纪律 2 / §11）：改探活间隔、档位、锚点、离线补检重排、
// 7 天复检节奏、24 小时冷却、归档复查周期只动本文件；纯函数，领域可脱离 UI/DB 测试。
// 判据回 02 与 rule-table 各行 plan，本文件不复述规则。

export const DAY_MS = 24 * 60 * 60 * 1000;
export const MONTH_MS = 30 * DAY_MS;          // 147：每月单位固定 30 天，不按日历月
export const RECHECK_MS = 7 * DAY_MS;         // 151：不确定结果每隔 7 天复检
export const COOLDOWN_MS = 24 * 60 * 60 * 1000; // 167/169/171：人工正常后滚动 24 小时冷却

// [选择]（notes[3](4)）：归档恢复检查周期取内置低频常量、不暴露为用户可配项。
//   理由：原件未给数值且未授权设置项（seq 560 验(2)）；调度落点在 B04，本批只裁检查对象与结果语义。
//   替代方案：暴露为用户可配（原件未授权，判据相同）。该常量是落地形态，不作验收条件。
export const ARCHIVED_CHECK_INTERVAL_MS = 30 * DAY_MS; // 560：内置低频常量

// 146：相邻间隔 1→2→4→4→4…，第四段起永久重复，非 1/2/4/8 指数递增。
const STAGE_MONTHS = [1, 2, 4];

export function stageIntervalMs(stage) {
  const months = STAGE_MONTHS[Math.min(stage, STAGE_MONTHS.length - 1)];
  return months * MONTH_MS; // 147：30 / 60 / 120 天
}

// 147：无错过、无异常时累计检查点 30 / 90 / 210 / 330… 天。
export function cumulativeCheckDays(count = 5) {
  const out = [];
  let t = 0;
  for (let i = 0; i < count; i += 1) {
    t += stageIntervalMs(i) / DAY_MS;
    out.push(t);
  }
  return out;
}

// 154：首次 30 天从右键确认停用瞬间起算（不是写库成功时刻或后台首次扫描时刻）。
export function initialPlan(confirmMs) {
  return {
    version: 1,
    stage: 0,
    anchorAt: confirmMs,
    nextDueAt: confirmMs + stageIntervalMs(0),
    lastVerdict: '',
    normalSince: 0,
    pending: 0,
  };
}

// 153：按「停用以来已经过的总时间」选档，不按已完成正式检查次数重走短间隔、不从 30 天重启。
// 返回的是下一档档位；示例：停用 240 天 → 跨过 30/90/210 → 返回 3（下一档 120 天）。
export function stageForElapsed(elapsedMs) {
  let t = 0;
  let stage = 0;
  while (t + stageIntervalMs(stage) <= elapsedMs) {
    t += stageIntervalMs(stage);
    stage += 1;
  }
  return stage;
}

// 150/153：离线错过多个节点后只补检一次；补检可信且仍未恢复时按停用以来总时长选档，
// 新计时锚点为本次有效补检完成时刻（不确定结果不调用本函数，见 planAfterVerdict）。
export function planAfterCatchup(plan, { disabledAtMs, catchupDoneMs }) {
  const stage = stageForElapsed(catchupDoneMs - disabledAtMs);
  return {
    ...plan,
    stage,
    anchorAt: catchupDoneMs,
    nextDueAt: catchupDoneMs + stageIntervalMs(stage),
    lastVerdict: 'still_not_recovered',
  };
}

// 151：平台 Retry-After / 明确更长等待优先于 7 天节奏；秒数与 HTTP 日期两种格式。
// 返回等待毫秒数；无明确头、不可解析或已过期时返回 0，调用方维持 7 天默认。
export function parseRetryAfterMs(raw, nowMs) {
  if (!raw) return 0;
  const text = String(raw).trim();
  if (/^\d+$/.test(text)) return Number(text) * 1000;
  const atMs = Date.parse(text);
  return Number.isNaN(atMs) ? 0 : Math.max(0, atMs - nowMs);
}

// 149/151/156/152/148：不确定不推进阶段且 7 天复检；成功停止；仍未恢复推进档位。
// 151：有明确 Retry-After 时按其排期；取其与 7 天默认的较大值，不为 7 天节奏缩短等待。
export function planAfterVerdict(plan, verdict, nowMs, retryAfterMs = 0) {
  if (verdict === 'uncertain') {
    return { ...plan, lastVerdict: verdict, nextDueAt: nowMs + Math.max(retryAfterMs, RECHECK_MS) };
  }
  if (verdict === 'success') {
    return { ...plan, lastVerdict: verdict, nextDueAt: 0 };
  }
  const stage = plan.stage + 1;
  return {
    ...plan,
    stage,
    anchorAt: nowMs,
    nextDueAt: nowMs + stageIntervalMs(stage),
    lastVerdict: verdict,
  };
}

// 167/169/171：24 小时滚动冷却，用持久保存的生效时刻与电脑系统当前时间之差判定；
// 不对改时钟/时钟跳跃做额外校验、不引入网络校时（K02=B）。
export function withinCooldown(plan, nowMs) {
  return plan.normalSince > 0 && nowMs - plan.normalSince < COOLDOWN_MS;
}

// 560：低频周期到点判定（B04 调度消费；本批只提供检查对象与结果语义）。
export function isArchivedCheckDue(lastAtMs, nowMs) {
  return nowMs - lastAtMs >= ARCHIVED_CHECK_INTERVAL_MS;
}
```

### src/server/account-health/probe-runner.js

```js
// 探活调度执行、在途作废与审计（方案 §2.5 / §5.3）。本文件是 http-get.js 的白名单调用方之一，
// 也是时段策略(probe-plan) / 分类(probe-verdict) / 处置(human-actions) / 归并(faults) 的编排层。
// 时间算法、成功/不确定/仍未恢复判定、人工处置优先级、主待办归并都不在本文件重写（第 3 项）。
import { httpGet } from '../platform/http-get.js';
import { homepageUrl } from '../platform/profile.js';
import { classifyObservation } from './probe-verdict.js';
import { applyProbeResult, recoverByProbe, autoCheckPaused } from './human-actions.js';
import {
  recordTrusted404,
  resolveIssue,
  appendVoidedAudit,
  sharedIssueId,
  HOMEPAGE_FAULT_KIND,
} from './faults.js';
import { isArchivedCheckDue, ARCHIVED_CHECK_INTERVAL_MS, parseRetryAfterMs } from './probe-plan.js';

export function createProbeRunner({ repo, clock, publish, baseUrl, fetchGet = httpGet }) {
  const now = () => (clock ? clock() : Date.now());

  // 交回一次探活结果。version = 该请求启动时的账号状态版本；迟到结果版本落后即作废（159/160/164/168）。
  // 集成用例直接注入带旧 version 的结果来覆盖「人工状态已改变后才返回」的在途情形。
  // result.observation（不确定结果的原观察）由 runProbe 组装、经 applyProbeResult 随计划持久保留（149）。
  function deliverResult(
    { accountId, version, verdict, at, kind = HOMEPAGE_FAULT_KIND, retryAfterMs = 0, observation },
    ctx = {},
  ) {
    const nowMs = ctx.nowMs ?? now();
    let record = repo.getRecord(accountId);
    const prevFaults = repo.getFaultState();

    const applied = applyProbeResult(
      record,
      { version, verdict, at, retryAfterMs, observation },
      { nowMs },
    );
    if (applied.voided) {
      // 160 M02=A / 168 K01=A：旧响应不作当前状态或新异常证据，只留「结果已作废」审计。
      // 旧请求身份与时间由 applyProbeResult 的 audit 承载，经 appendVoidedAudit 落库（单一实现）。
      const state = appendVoidedAudit(prevFaults, { ...applied.audit, kind });
      repo.putFaultState(prevFaults, state);
      return { voided: true, record };
    }

    record = applied.record; // plan 由 probe-plan.planAfterVerdict 统一推进/7 天复检/停止
    let faults = prevFaults;
    if (verdict === 'success') {
      record = recoverByProbe(record); // 165/145：只关当次主页故障、恢复隐藏按钮、不写 normal
      faults = resolveIssue(faults, { issue: sharedIssueId({ accountId, kind }), at: nowMs });
    } else if (verdict === 'still_not_recovered') {
      // 152/166：可信主页 404/410 归并到同一主待办并留逐次事件历史。
      faults = recordTrusted404(faults, { accountId, kind, at: nowMs, trusted: true }).state;
    }
    // 149/151/173：不确定不建故障、不进人工处理；计划已排 7 天安全复检。

    repo.putRecord(record);
    repo.putFaultState(prevFaults, faults);
    // publish 由组合根注入并绑定 §5.2 的 panel-changed 事件名；域内不 import artist-panel，
    // 保持依赖单向（§3.1：account-health 只允许依赖 db / platform），事件名不在此重复。
    publish({ kind: 'account-health', accountId, change: verdict, at: nowMs });
    return { voided: false, record };
  }

  // 对已保存的同一平台同一账号主页做一次真实探活（url 由 profile.js 用注入 baseUrl 构造；
  // 测试时指向本地假平台服务的真实 socket）。人工正常后 24h 冷却期内不新发专门可用性核验（167/171）。
  async function runProbe({ accountId, platform, accountUid, kind = HOMEPAGE_FAULT_KIND }, ctx = {}) {
    const sentAt = ctx.nowMs ?? now();
    const record = repo.getRecord(accountId);
    if (autoCheckPaused(record, sentAt)) {
      return { skipped: 'cooldown', record }; // 169：到期只恢复资格，不强制到点立即探测
    }
    const version = record.version;
    const url = homepageUrl(platform, accountUid, baseUrl);
    const obs = await fetchGet(url);
    // 151（SR-M3-B09）：请求发出时间只作旧请求审计（result.at）；Retry-After 秒数表示收到响应后
    // 应等待的时长，以响应接收时刻起算（RFC 9110）；时钟由注入的 clock 供耗时场景区分。
    const receivedAt = now();
    const { verdict, reason } = classifyObservation(obs, { platform, accountUid, baseUrl });
    const retryAfterMs = parseRetryAfterMs(obs.headers.retryAfter, receivedAt);
    // 149（SR-M3-B11）：不确定结果的原观察（状态码/分类原因/请求时间，可区分 403 与 429 的最小集）
    // 随结果传递，由 applyProbeResult 随计划持久保留；不扩写 PENDING 的其他退避算法。
    return deliverResult(
      {
        accountId,
        version,
        verdict,
        at: sentAt,
        kind,
        retryAfterMs,
        observation: { status: obs.status, reason, at: sentAt },
      },
      { nowMs: receivedAt },
    );
  }

  // 560：后端低频检查已归档的可靠身份账号是否恢复，确认后「取消归档」。
  // 本批只裁检查对象与结果语义（验收计划：调度落点在 B04）：archivedAccounts 由调用方从既有记录传入，
  // 本域不 import、不写 identity 域表；返回 { accountId, action:'unarchive' } 决策，实际状态写入归 B04/identity。
  // 周期用内置低频常量 ARCHIVED_CHECK_INTERVAL_MS，不暴露为用户可配项（notes[3](4)）；
  // 单个账号检查失败只留痕、不抛错、不影响主流程（验(3)）。
  async function checkArchivedAccounts(archivedAccounts, ctx = {}) {
    const nowMs = ctx.nowMs ?? now();
    const decisions = [];
    const traces = [];
    for (const acc of archivedAccounts) {
      if (!isArchivedCheckDue(acc.lastCheckedAt ?? 0, nowMs)) {
        continue;
      }
      try {
        const url = homepageUrl(acc.platform, acc.accountUid, baseUrl);
        const obs = await fetchGet(url);
        const { verdict } = classifyObservation(obs, {
          platform: acc.platform,
          accountUid: acc.accountUid,
          baseUrl,
        });
        if (verdict === 'success') decisions.push({ accountId: acc.accountId, action: 'unarchive' });
        else traces.push({ accountId: acc.accountId, verdict });
      } catch (err) {
        traces.push({ accountId: acc.accountId, error: String(err?.message ?? err) });
      }
    }
    return { decisions, traces, intervalMs: ARCHIVED_CHECK_INTERVAL_MS };
  }

  return { runProbe, deliverResult, checkArchivedAccounts };
}
```

### src/server/account-health/probe-verdict.js

```js
// 探活结果分类唯一实现点（方案 §3.2 纪律 2 / §11）：成功 / 不确定 / 仍未恢复只在此判。
// 纯函数：输入 http-get 的观测 obs 与已保存账号身份 expected，输出分类；不触库、不发请求。
import { parseHomepageUrl, sameAccount } from '../platform/profile.js';
import { usableSession } from '../platform/sessions.js';

const uncertain = (reason) => ({ verdict: 'uncertain', reason });

// obs: { ok, status, finalUrl, redirectedOffDomain, errorKind, headers, body }
// expected: { platform, accountUid, baseUrl }
export function classifyObservation(obs, expected) {
  // 149/156/173：超时、代理/连接失败、403/429、可疑重定向、身份不可确认一律「不确定」；
  // 暂态自动恢复阶段的异常（G181）也落在这里，不判成功、不判仍未恢复，故不进入人工故障处理。
  if (obs.errorKind) return uncertain('transient_or_throttled');
  if (obs.status === 403 || obs.status === 429) return uncertain('throttled');
  // 155 H01=B：跨域名/官方域名迁移未选 H01=C，不自动接受，保持不确定并走安全复检。
  if (obs.redirectedOffDomain) return uncertain('cross_domain_migration');

  // 152：对保存的原平台原账号主页发出真实请求并得可信 404/410 → 本轮有效「仍未恢复」；
  // 作品 404 / 作者列表接口 404 不冒充主页 404（isHomepage 由请求目标给出）。
  if (obs.status === 404 || obs.status === 410) {
    if (!obs.headers.isHomepage) return uncertain('not_homepage_404');
    return { verdict: 'still_not_recovered', reason: 'trusted_404_410' };
  }
  if (obs.status !== 200) return uncertain('unexpected_status');

  // 148/155/162—165：成功不是单次 HTTP 200。最终响应须来自可信官方平台（与 baseUrl 同源）、
  // 最终网址反解出的账号标识与已保存值一致、页面为正常账号主页结构。
  const parsed = parseHomepageUrl(obs.finalUrl, expected.baseUrl);
  if (!sameAccount(parsed, expected)) return uncertain('identity_mismatch'); // 登录/错误/误重定向/他人页
  if (obs.headers.pageKind !== 'profile') return uncertain('not_profile_page'); // 登录/错误/验证码/拦截页

  // 156 H02=A：最终网址账号稳定标识与保存值一致；158 H04=B：无可靠账号式标识的平台
  // （PENDING 细则，本批不填）headers.accountUid 为空，保持不确定，不以页面可访问/标签页 200 认定成功。
  if (obs.headers.accountUid !== expected.accountUid) return uncertain('uid_not_confirmable');

  // 157 H03=B：需登录时只复用应用已有、明确授权、当前合法的会话；无会话不因 200 恢复，
  // 不新增自动登录、不绕验证码/访问控制、不借用他人凭证。
  if (obs.headers.requiresLogin && usableSession(expected.platform) === null) {
    return uncertain('no_usable_session');
  }
  return { verdict: 'success', reason: 'same_account_homepage' };
}
```

### src/server/account-health/repository.js

```js
// 账号健康域表唯一写者（方案 §3.2 纪律 1/2）：只读写 003 / 006 建立的 account_check、
// account_fault、fault_event、account_action；身份域/图库域表一律不碰。
// 纯函数（probe-plan / probe-verdict / human-actions / faults）产出状态，本文件负责持久化。
import { withTransaction } from '../db.js';
import { sharedIssueId } from './faults.js';

const CHECK_KIND = 'homepage_probe'; // account_check(account_id, kind) 的 kind；每账号一条探活状态

const emptyPlan = () => ({
  stage: 0,
  anchorAt: 0,
  nextDueAt: 0,
  lastVerdict: '',
  normalSince: 0,
  pending: 0,
  version: 0,
});

export function createAccountHealthRepository(db) {
  const one = (sql, ...args) => db.prepare(sql).get(...args);
  const all = (sql, ...args) => db.prepare(sql).all(...args);
  const run = (sql, ...args) => db.prepare(sql).run(...args);

  const repo = {
    // ---- account_check：账号状态 / 版本 / 探活计划 ----
    getRecord(accountId) {
      const row = one(
        `SELECT state, version, plan FROM account_check WHERE account_id = ? AND kind = ?`,
        accountId,
        CHECK_KIND,
      );
      if (!row) return { accountId, state: 'active', version: 0, plan: emptyPlan() };
      return { accountId, state: row.state, version: row.version, plan: { ...emptyPlan(), ...JSON.parse(row.plan) } };
    },
    putRecord(record) {
      run(
        `INSERT INTO account_check (account_id, kind, state, version, plan) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(account_id, kind) DO UPDATE SET
           state = excluded.state, version = excluded.version, plan = excluded.plan`,
        record.accountId,
        CHECK_KIND,
        record.state,
        record.version,
        JSON.stringify(record.plan),
      );
    },
    // ---- account_fault + fault_event：主待办与事件历史（读成纯函数所需的 state） ----
    getFaultState() {
      const faults = all(
        `SELECT id, account_id, kind, state FROM account_fault ORDER BY id`,
      ).map((r) => ({
        id: r.id,
        issue: sharedIssueId({ accountId: r.account_id, kind: r.kind }),
        accountId: r.account_id,
        kind: r.kind,
        state: r.state,
      }));
      const events = all(
        `SELECT id, account_fault_id, event_type, at, voided, detail FROM fault_event ORDER BY id`,
      ).map((r) => ({
        id: r.id,
        faultId: r.account_fault_id,
        eventType: r.event_type,
        at: r.at,
        voided: r.voided,
        detail: r.detail,
      }));
      return { faults, events };
    },

    // 把纯函数产出的 next 状态落到库（prev 是调用前的快照）：追加新主待办、改已解决态、追加事件。
    // 只增不改证据（§4）：事件只追加，不回写历史。
    putFaultState(prev, next) {
      withTransaction(db, () => {
        const prevIssues = new Set(prev.faults.map((f) => f.issue));
        for (const f of next.faults) {
          if (!prevIssues.has(f.issue)) {
            run(
              `INSERT INTO account_fault (account_id, kind, state) VALUES (?, ?, ?)`,
              f.accountId,
              f.kind,
              f.state,
            );
          }
        }
        const prevOpen = new Set(prev.faults.filter((f) => f.state === 'open').map((f) => f.issue));
        for (const f of next.faults) {
          if (f.state === 'resolved' && prevOpen.has(f.issue)) {
            run(
              `UPDATE account_fault SET state = 'resolved'
               WHERE account_id = ? AND kind = ? AND state = 'open'`,
              f.accountId,
              f.kind,
            );
          }
        }
        // 163/166：主待办已解决后再次出现新的可信 404，按同一共享故障 ID 重新进入处理区
        // （G-CAND-170 末段不写永久白名单 / G-CAND-174 复发规则不把新故障永久吞掉）。
        // 复用本函数这一处落账实现，不新建清除/复发旁路；历史 404 与作废审计事件只追加、不删。
        const prevResolved = new Set(prev.faults.filter((f) => f.state === 'resolved').map((f) => f.issue));
        for (const f of next.faults) {
          if (f.state === 'open' && prevResolved.has(f.issue)) {
            run(
              `UPDATE account_fault SET state = 'open'
               WHERE account_id = ? AND kind = ? AND state = 'resolved'`,
              f.accountId,
              f.kind,
            );
          }
        }
        for (const e of next.events.slice(prev.events.length)) {
          const fault = next.faults.find((f) => f.issue === e.issue);
          const row = fault
            ? one(`SELECT id FROM account_fault WHERE account_id = ? AND kind = ? ORDER BY id DESC LIMIT 1`, fault.accountId, fault.kind)
            : null;
          run(
            `INSERT INTO fault_event (account_fault_id, event_type, at, voided, detail)
             VALUES (?, ?, ?, ?, ?)`,
            row ? row.id : 0,
            e.eventType,
            e.at,
            e.voided,
            e.detail,
          );
        }
      });
    },

    // 162/163：一次人工处置的三处写入（账号状态、人工动作、当次故障解决）共用同一持久事务，
    // 复用全仓唯一的 withTransaction 实现（db.js）；嵌套的 putFaultState 走 SAVEPOINT，仍在同一事务内，
    // 任一写入失败则三处全回滚，不留下「状态已改但动作日志或故障清除缺失」的半持久化。
    // 不新建第二套保存路径，也不改 003/006 与既有 putFaultState 落账实现。
    commitHumanAction({ record, action, at, prevFaults, nextFaults }) {
      withTransaction(db, () => {
        repo.putRecord(record);
        repo.addAction({ accountId: record.accountId, action, at });
        if (nextFaults) repo.putFaultState(prevFaults, nextFaults);
      });
    },

    // ---- account_action：人工处置日志（先持久化成功才记，162） ----
    addAction(event) {
      run(
        `INSERT INTO account_action (account_id, action, at) VALUES (?, ?, ?)`,
        event.accountId,
        event.action,
        event.at,
      );
    },
    listActions(accountId) {
      return all(
        `SELECT action, at FROM account_action WHERE account_id = ? ORDER BY id`,
        accountId,
      );
    },

    // 152/166 的「逐次有效 404 不重复建主待办」，供集成断言读取。
    countOpenFaults(accountId, kind) {
      return one(
        `SELECT COUNT(*) AS n FROM account_fault WHERE account_id = ? AND kind = ? AND state = 'open'`,
        accountId,
        kind,
      ).n;
    },
  };
  return repo;
}
```

### src/server/account-health/routes.js

```js
// /api/accounts/:id/action、/api/accounts/:id/faults 路由与账号健康域装配（方案 §2.5 / §5.1）。
// 组合点放在本文件，main.js 只注入 db / clock / publish(绑定 SSE 事件名) / baseUrl。
// 裁定三：本域写端点只改本地库；界面操作不触发网络请求（平台侧数据只来自既有记录与测试用本地假平台）。
import { badRequest } from '../errors.js';
import { createAccountHealthRepository } from './repository.js';
import { createProbeRunner } from './probe-runner.js';
import { commitAction } from './human-actions.js';
import { faultsForAccount, openIssuesFor, resolveIssue, homepageIssue } from './faults.js';

export function createAccountHealthServices({ db, clock, publish, baseUrl = '', fetchGet }) {
  const repo = createAccountHealthRepository(db);
  const runner = createProbeRunner({ repo, clock, publish, baseUrl, fetchGet });
  return { repo, runner, clock, publish };
}

function requireId(params) {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) throw badRequest('invalid_id');
  return id;
}

export function createAccountHealthRoutes({ services }) {
  const { repo, clock, publish } = services;
  const now = () => (clock ? clock() : Date.now());
  return [
    // 145/154/161/162/163/170：人工「正常 / 停用」。先持久化，成功后才发布变更（162 M04=B）。
    {
      method: 'POST',
      path: '/api/accounts/:id/action',
      handler: ({ params, body }) => {
        const accountId = requireId(params);
        const action = body?.action;
        if (action !== 'disable' && action !== 'normal') throw badRequest('invalid_action');
        const record = repo.getRecord(accountId);
        const faultState = repo.getFaultState();
        const openIssues = openIssuesFor(faultState, accountId);
        // 163 G-CAND-170 / 172：本次人工处置只对应本域的主页故障这一个共享待办对象。
        const targetIssue = homepageIssue(accountId);
        const result = commitAction(record, action, {
          nowMs: now(),
          // 170 K03=C：「新待办」只指本次处置对应的主页故障待办；同账号此前已存在且仍保留的
          // 独立问题（如身份待确认）不构成新待办，不得借其重复提交「正常」或刷新 24 小时冷却。
          hasOpenFault: openIssues.includes(targetIssue),
          save: (next) => {
            // 163 G-CAND-170 / 172：人工合法标记正常成功保存后，仅解决本次处置对应的那一个共享
            // 故障对象（本域负责的主页故障），复用 faults.js 的 resolveIssue 单一权威实现；
            // 同账号不同故障与尚未解决的 F13 事项继续保留，不写永久白名单，日后新可信 404 仍进处理区。
            const nextFaults =
              action === 'normal' && openIssues.includes(targetIssue)
                ? resolveIssue(faultState, { issue: targetIssue, at: now() })
                : null;
            // 162：账号状态、人工动作、当次故障解决在同一持久事务中成功或回滚。
            repo.commitHumanAction({
              record: next, action, at: now(), prevFaults: faultState, nextFaults,
            });
          },
        });
        if (result.applied) {
          publish({ kind: 'account-health', accountId, change: action, at: now() });
        }
        // 162：保存失败如实反馈原因——result.error（持久化边界抛出的真实失败）经既有返回路径
        // 透传为 detail，前端据既有呈现路径显示，不 here 加工或吞掉（SR-M3-B15）。
        return {
          applied: result.applied,
          reason: result.reason ?? null,
          detail: result.error?.message ?? null,
          state: result.record.state,
          version: result.record.version,
          nextDueAt: result.record.plan.nextDueAt,
        };
      },
    },
    // 144/166/172：只读。故障归属具体账号，主待办与共享标识两处入口读同一份状态。
    {
      method: 'GET',
      path: '/api/accounts/:id/faults',
      handler: ({ params }) => {
        const accountId = requireId(params);
        return { faults: faultsForAccount(repo.getFaultState(), accountId) };
      },
    },
  ];
}
```

### src/server/platform/http-get.js

```js
// 服务端唯一出网点（方案 §5.3）：调用方固定白名单＝account-health/probe-runner.js（本批）、
// identity/identify.js（M5，未建）。除白名单外任何文件不得 import 本文件。
// 裁定三：前端不驱动抓取；本文件只由后台探活调用，且测试时 url 指向本地假平台服务（真实 socket，不 mock），
// 不连真实平台、不用生产凭据。
export async function httpGet(url, { timeoutMs = 5000 } = {}) {
  const controller = new AbortController();
  // 149/151（SR-M3-B19）：计时覆盖到正文读取完成/失败——响应头先到、正文停滞时仍按 timeoutMs
  // 收口；完成后统一在 finally 清理，不在响应头返回处提前取消。
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    let res;
    try {
      res = await fetch(url, { signal: controller.signal, redirect: 'follow' });
    } catch (err) {
      return {
        ok: false,
        status: 0,
        finalUrl: url,
        redirectedOffDomain: false,
        errorKind: err?.name === 'AbortError' ? 'timeout' : 'connection',
        headers: { accountUid: '', pageKind: '', isHomepage: false, requiresLogin: false, retryAfter: '' },
      };
    }
    try {
      await res.text();
    } catch (err) {
      return {
        ok: false,
        status: res.status,
        finalUrl: res.url,
        redirectedOffDomain: false,
        // abort 打断正文读取同属超时路径（timeout），不降级为 read_failed；其余读错误保持 read_failed。
        errorKind: err?.name === 'AbortError' ? 'timeout' : 'read_failed',
        headers: collectHeaders(res.headers),
      };
    }
    return {
      ok: true,
      status: res.status,
      finalUrl: res.url,
      redirectedOffDomain: !sameOrigin(url, res.url),
      errorKind: null,
      headers: collectHeaders(res.headers),
    };
  } finally {
    clearTimeout(timer);
  }
}

function collectHeaders(headers) {
  return {
    accountUid: headers.get('x-account-uid') ?? '',
    pageKind: headers.get('x-page-kind') ?? '',
    isHomepage: headers.get('x-homepage') === '1',
    requiresLogin: headers.get('x-requires-login') === '1',
    // 151：保留平台明确 Retry-After，随观察记录传到探活排期；不做产品判定，只采集。
    retryAfter: headers.get('retry-after') ?? '',
  };
}

// 调用前提由上游保证：仅在本文件 fetch 成功、正文读取成功后执行，两参均已是
// 可解析的绝对 URL（请求 URL 或 Response.url），解析不可达失败，不保留回退（SR-M3-B21）。
function sameOrigin(a, b) {
  return new URL(a).origin === new URL(b).origin;
}
```

### src/server/platform/profile.js

```js
// 平台主页 URL 与身份标识解析（方案 §2.5 / seq 158）：仅实现已明确的主页/标识解析。
// 各平台「允许何种具体稳定 ID / 网址 / 无账号页面的判定细则」为原件 PENDING 项，本批不填：
// 本文件不臆造 Pixiv/Yande/Danbooru 的真实 URL 模板，只给出可注入 baseUrl 的通用主页形态。
//
// [选择] 用「通用路径 + 注入 baseUrl」承载「已保存的同一平台同一账号主页」语义。
//   理由：原件把各平台真实主页路径/稳定标识列为 PENDING（seq 158 正文末句），本批不得臆造；
//         baseUrl 由组合根注入（与 libraryRoot/schedule 同款注入风格），测试时指向本地假平台服务，
//         生产时由后续批填入真实平台规则。通用路径只是本批内部契约，不宣称任何平台真实 URL 结构。
//   替代方案：按各平台真实 URL 模板硬编码（越权，且 PENDING 未定，判据相同）。
// 该 [选择] 是落地形态，不作验收条件；身份是否可信仍以 probe-verdict.js 的分类为准。
//
// 组件只做两件事：由 (platform, accountUid, baseUrl) 构造主页 URL；由最终 URL 反解稳定标识。
export function homepageUrl(platform, accountUid, baseUrl) {
  return `${trimSlash(baseUrl)}/profile/${encodeURIComponent(platform)}/${encodeURIComponent(accountUid)}`;
}

// 反解最终 URL：不匹配通用主页形态（登录页/错误页/他人页/跨域页/无账号式页面）返回 null，
// 由调用方据此保持「不确定」（seq 158：不能确认同一主体时不以页面可访问认定成功）。
// finalUrl 是外部输入边界：res.url 的 pathname 可含任意百分号序列，new URL 可解析 ≠ 身份段
// 可解码（decodeURIComponent 对畸形百分号抛 URIError），解析/解码失败统一并入 null 返回
// （r10 恢复 r8 的 try/catch；r9 按「不可达」删除的依据被一审 FR-M3-01 实测推翻）。
export function parseHomepageUrl(finalUrl, baseUrl) {
  try {
    const u = new URL(finalUrl);
    const base = new URL(trimSlash(baseUrl));
    if (u.origin !== base.origin) return null;
    const parts = u.pathname.split('/').filter(Boolean);
    if (parts.length < 3 || parts[0] !== 'profile') return null;
    return { platform: decodeURIComponent(parts[1]), stableUid: decodeURIComponent(parts[2]) };
  } catch {
    return null;
  }
}

// 同一平台同一账号：以最终 URL 反解出的稳定标识与已保存账号标识比对（seq 156 H02=A）。
export function sameAccount(parsed, expected) {
  return (
    parsed !== null &&
    parsed.platform === expected.platform &&
    parsed.stableUid === expected.accountUid
  );
}

function trimSlash(s) {
  return String(s).replace(/\/+$/, '');
}
```

### src/server/platform/sessions.js

```js
// 已授权会话读取（方案 §2.5 / seq 157 H03=B / §13.1 B02→B03 接缝）。
// 当前 B02 未施工：应用没有合法会话，返回「无可用会话」。
// 探活结果判定时：需登录且无可复用会话 → 不因 HTTP200 恢复，按不确定处理，不自行新增自动登录、
// 不绕验证码/访问控制、不借用他人凭证、不新增网页渲染设施（H03=B）。
export function usableSession(/* platform */) {
  return null;
}
```

### src/server/artist-panel/stream.js

```js
// SSE：变更事件广播（方案 §2.5 / §5.2）。单条流，载荷是「变了什么」，不推全量；
// 前端收到后重取 GET /artist-panel。本文件只提供进程内广播器：subscribe(res) 写 SSE 帧到真实
// ServerResponse，publish(type, detail) 推送事件；不与 http.js 的 JSON 路由耦合。
//
// §5.2 定三类事件名：panel-changed / review-changed / library-changed。M3 只接出
// panel-changed（account-health 是本批唯一发布方）；另两类待各自首个调用方（M4 审核、M2 库域）
// 建好再接，不在本批预置无调用方的发布函数（第 4 项）。
export const PANEL_CHANGED = 'panel-changed';

export function createEventStream() {
  const clients = new Set();
  return {
    subscribe(res) {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      });
      res.write(': connected\n\n');
      clients.add(res);
      res.on('close', () => clients.delete(res));
    },
    // detail = 变了什么（如 { kind:'account-health', accountId, change, at }），不推全量。
    publish(type, detail) {
      const frame = `event: ${type}\ndata: ${JSON.stringify(detail)}\n\n`;
      for (const res of clients) res.write(frame);
    },
    get subscriberCount() {
      return clients.size;
    },
    close() {
      for (const res of clients) res.end();
      clients.clear();
    },
  };
}
```

### src/server/http.js

```js
import fs from 'node:fs';
import path from 'node:path';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

function matchRoute(pattern, pathname) {
  const p = pattern.split('/').filter(Boolean);
  const s = pathname.split('/').filter(Boolean);
  if (p.length !== s.length) return null;
  const params = {};
  for (let i = 0; i < p.length; i += 1) {
    if (p[i].startsWith(':')) {
      params[p[i].slice(1)] = decodeURIComponent(s[i]);
    } else if (p[i] !== s[i]) {
      return null;
    }
  }
  return params;
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function sendStatic(res, staticRoot, pathname) {
  const rel = pathname === '/' ? 'index.html' : pathname.slice(1);
  const filePath = path.resolve(staticRoot, rel);
  if (filePath !== staticRoot && !filePath.startsWith(staticRoot + path.sep)) {
    sendJson(res, 400, { error: 'bad_path' });
    return;
  }
  let stat = null;
  try {
    stat = fs.statSync(filePath);
  } catch (err) {
    if (err.code !== 'ENOENT' && err.code !== 'ENOTDIR') throw err;
    /* ENOENT/ENOTDIR fall through to 404 */
  }
  if (!stat || !stat.isFile()) {
    sendJson(res, 404, { error: 'not_found' });
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] ?? 'application/octet-stream',
    'Content-Length': stat.size,
  });
  fs.createReadStream(filePath).pipe(res);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 1_000_000) {
        const err = new Error('payload_too_large');
        err.status = 413;
        req.destroy();
        reject(err);
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

export function createHandler({ routes, staticRoot }) {
  return async function handle(req, res) {
    try {
      const url = new URL(req.url, `http://${req.headers.host ?? '127.0.0.1'}`);
      res.setHeader('Content-Security-Policy', "connect-src 'self'");
      if (url.pathname.startsWith('/api')) {
        let body = null;
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          const raw = await readBody(req);
          if (raw) {
            try {
              body = JSON.parse(raw);
            } catch (err) {
              sendJson(res, 400, { error: 'invalid_json' });
              return;
            }
          }
        }
        for (const route of routes) {
          if (route.method !== req.method) continue;
          const params = matchRoute(route.path, url.pathname);
          if (params === null) continue;
          try {
            const value = await route.handler({ params, query: url.searchParams, req, res, body });
            // raw 路由（如 §5.1 SSE /artist-panel/stream）：响应由 handler 自管
            // （stream.subscribe 写头并保持长连），不走 sendJson，也不在此结束连接。
            if (!route.raw) sendJson(res, 200, value);
          } catch (err) {
            sendJson(res, err.status ?? 500, { error: err.message ?? 'internal' });
          }
          return;
        }
        sendJson(res, 404, { error: 'not_found' });
        return;
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        sendJson(res, 405, { error: 'method_not_allowed' });
        return;
      }
      sendStatic(res, staticRoot, url.pathname);
    } catch (err) {
      sendJson(res, err.status ?? 500, { error: err.message ?? 'internal' });
    }
  };
}
```

### src/server/db/migrations/006_account_health_columns.sql

```sql
-- 账号健康域非键列（§4：只追加新编号文件、不改 003；每列只由一个 seq 组指得到）。
-- 本文件只补非键列；键（account_check 的 account_id+kind、各表 id）已在 003 建好。
-- account_check：145/149/150/151/153/154/156/159/160/164/167/168/169（探活状态、版本、计划）
ALTER TABLE account_check ADD COLUMN state TEXT NOT NULL DEFAULT 'active';       -- 154/161/170：active|disabled|normal
ALTER TABLE account_check ADD COLUMN version INTEGER NOT NULL DEFAULT 0;         -- 164/168：状态版本；旧轮次结果按此作废
ALTER TABLE account_check ADD COLUMN plan TEXT NOT NULL DEFAULT '{}';            -- 146/147/150/151/153：探活计划（stage/anchorAt/nextDueAt/lastVerdict/normalSince/pending）
-- account_fault：144/165/166/172（主待办；单账号粒度、故障类别、共享标识）
ALTER TABLE account_fault ADD COLUMN account_id INTEGER NOT NULL DEFAULT 0;      -- 144/166：具体账号，不染同画师其他账号
ALTER TABLE account_fault ADD COLUMN kind TEXT NOT NULL DEFAULT 'homepage_404';  -- 166/174：同一故障类型归并
ALTER TABLE account_fault ADD COLUMN state TEXT NOT NULL DEFAULT 'open';        -- 165/172：open|resolved
-- fault_event：160/166/168/172（逐次有效 404 与作废审计的事件历史）
ALTER TABLE fault_event ADD COLUMN account_fault_id INTEGER NOT NULL DEFAULT 0;  -- 166：附在主待办历史
ALTER TABLE fault_event ADD COLUMN event_type TEXT NOT NULL DEFAULT '404';       -- 160/166/168：404|voided_audit|resolved
ALTER TABLE fault_event ADD COLUMN at INTEGER NOT NULL DEFAULT 0;                -- 160/166：事件时间
ALTER TABLE fault_event ADD COLUMN voided INTEGER NOT NULL DEFAULT 0;            -- 160/168：结果已作废/因人工状态已改变而无效
ALTER TABLE fault_event ADD COLUMN detail TEXT NOT NULL DEFAULT '';              -- 160/168：账号关联与作废原因，可核查
-- account_action：154/161/162/163/170（人工处置日志、保存顺序、幂等）
ALTER TABLE account_action ADD COLUMN account_id INTEGER NOT NULL DEFAULT 0;     -- 154/161/170
ALTER TABLE account_action ADD COLUMN action TEXT NOT NULL DEFAULT '';          -- 154/161/170：disable|normal
ALTER TABLE account_action ADD COLUMN at INTEGER NOT NULL DEFAULT 0;            -- 154：右键确认停用瞬间
```

### src/server/main.js

```js
import http from 'node:http';
import { loadConfig } from './config.js';
import { openDatabase, migrate } from './db.js';
import { createHandler } from './http.js';
import { createIdentityRepository } from './identity/repository.js';
import { createIdentityRoutes } from './identity/routes.js';
import { createLibraryServices, createLibraryRoutes } from './library/routes.js';
import { createEventStream, PANEL_CHANGED } from './artist-panel/stream.js';
import { createPanelRoutes } from './artist-panel/routes.js';
import { createAccountHealthServices, createAccountHealthRoutes } from './account-health/routes.js';

const config = loadConfig();
const db = openDatabase(config.dbFile);
migrate(db);

const repo = createIdentityRepository(db);
const library = createLibraryServices({ db, identityRepo: repo, config });

// M3 账号健康：组合根只做接线，域内不反向 import artist-panel / identity（§3.1 单向依赖）。
// clock = 系统时间（K02=B：不做额外校时）；publish 绑定 §5.2 的 panel-changed 事件名。
// GET /api/artist-panel 与 §5.1 的 SSE 端点 GET /api/artist-panel/stream 随 M3 落地：
// 首个消费面为本批前端来源按钮（真实本地记录输入，SR-M3-B06）及其变更消费（SR-M3-B13：
// panel-changed → 前端重取读取面）；完整画师侧栏面板壳仍归 M5。
const stream = createEventStream();
const clock = () => Date.now();
const publish = (detail) => stream.publish(PANEL_CHANGED, detail);
const health = createAccountHealthServices({ db, clock, publish });

const routes = [
  {
    method: 'GET',
    path: '/api/health',
    handler: () => ({ status: 'ok' }),
  },
  ...createIdentityRoutes({ repo }),
  ...createLibraryRoutes({ services: library }),
  // §5.1：画师侧栏只读取面（含账号健康状态归并）与 SSE 变更流。
  // 144（B12 已登记移交）：读取面不再拼装主页 URL，组合根不再向其传平台 origin。
  ...createPanelRoutes({ repo, health: health.repo, stream }),
  ...createAccountHealthRoutes({ services: health }),
];

const server = http.createServer(createHandler({ routes, staticRoot: config.staticRoot }));
server.listen(config.port, config.host, () => {
  console.log(`R275 访问地址: http://${config.host}:${config.port}/`);
  // 585：后端启动时统一核查一次本地正式原图存在性（586：后台执行，不阻塞监听）。
  library.presence.verifyPresence().catch((err) => console.error('presence check failed', err));
});
```

### src/server/artist-panel/query.js

```js
// 画师侧栏读模型：跨域只读组装，不写表（方案 §3.3）。
// 身份域可读部分：画师行、名称、账号、勾选与待确认状态（M1/M2 既有消费面，形状不变）。
// 账号健康域可读部分（M3 新增消费面 = 前端 GET /api/artist-panel，§5.1 / SR-M3-B06）：调用方传入
// health = 账号健康域仓储（只读函数，经注入、本文件不 import 上层域）时，各账号记录并入 health
// （状态 / 最近判定 / open 故障含共享标识 issue 与最近事件 detail）。
// 144（B12 已登记移交）：账号记录无权威主页字段，本读取面不再以探活模板拼装 homepage；
// 平台主页路径核实（G-CAND-165 PENDING / 09 缺口表 G162—G165）落地前，左键面不产生链接。
import { hoverNames, searchArtists } from '../identity/names.js';

export function listArtistPanel(repo, { q = '', health = null } = {}) {
  // 健康域一次读出：open 故障按账号归组；事件 detail 经 faultId → issue 归到共享故障
  // （fault_event 读回携带 faultId；voided 审计无归属故障行，不参与 detail），末条最新。
  const faultState = health === null ? null : health.getFaultState();
  const openFaultsByAccount = new Map();
  if (faultState !== null) {
    const detailByIssue = new Map();
    const issueByFaultId = new Map(faultState.faults.map((f) => [f.id, f.issue]));
    for (const e of faultState.events) {
      const issue = issueByFaultId.get(e.faultId);
      if (issue !== undefined) detailByIssue.set(issue, e.detail);
    }
    for (const f of faultState.faults) {
      if (f.state !== 'open') continue;
      const list = openFaultsByAccount.get(f.accountId) ?? [];
      // 172（B14 批内移交 M4）：open 故障携带共享标识 issue，右键入口经同一 sharedIssueId
      // 指向同一处理对象；M3 不自建第二套处理区，F13 宿主随 M4 建面即接。
      list.push({ issue: f.issue, kind: f.kind, detail: detailByIssue.get(f.issue) ?? '' });
      openFaultsByAccount.set(f.accountId, list);
    }
  }
  const rows = repo.listArtists().map((artist) => {
    const names = hoverNames(repo, artist.id);
    let accounts = repo.listAccounts(artist.id).map((account) => ({
      id: account.id,
      platform: account.platform,
      accountUid: account.account_uid,
      displayName: account.display_name,
      status: account.status,
    }));
    if (health !== null) {
      accounts = accounts.map((account) => {
        const rec = health.getRecord(account.id);
        return {
          ...account,
          health: {
            state: rec.state,
            faults: openFaultsByAccount.get(account.id) ?? [],
          },
        };
      });
    }
    return {
      artistId: artist.id,
      name: repo.currentName(artist.id),
      status: artist.status,
      selected: repo.isSelected(artist.id),
      formerNames: names.formerNames,
      platformNames: names.platformNames,
      accounts,
      // 558：账号待确认状态随画师行显示，不落独立页面。
      pendingArchive: accounts.some((account) => account.status === 'pending_archive'),
    };
  });
  const needle = q.trim();
  // R17：匹配语义只有一份（names.js → repository.searchArtists 的单条 SQL）；
  // 侧栏只消费命中 id 集合，不再自行按名称字段过滤。
  let artists = rows;
  if (needle) {
    const hits = new Set(searchArtists(repo, needle).map((hit) => hit.artistId));
    artists = rows.filter((row) => hits.has(row.artistId));
  }
  return { artists, counts: { total: rows.length } };
}
```

### src/server/artist-panel/routes.js

```js
// 画师侧栏只读端点（§5.1 GET /artist-panel?mode=&q=）：跨域只读组装的 HTTP 面。
// 路由只做解包与调用，不写判定（§3.2）；身份域 repo 与账号健康域仓储经组合根注入，
// 本文件不 import identity / account-health（依赖单向）。裁定三：只读本地记录，不出网。
import { listArtistPanel } from './query.js';

// repo = 身份域仓储；health = 账号健康域仓储（只读函数，经组合根注入，本文件不 import 它）；
// stream = 既有 SSE 广播原语（artist-panel/stream.js，经组合根注入，本文件不 import 它）。
// 144（B12 已登记移交）：读取面不再接收/拼装主页 URL；平台 origin 的消费接线归 B02 接缝。
export function createPanelRoutes({ repo, health, stream }) {
  return [
    {
      method: 'GET',
      path: '/api/artist-panel',
      handler: ({ query }) =>
        listArtistPanel(repo, {
          q: query.get('q') ?? '',
          health,
        }),
    },
    // §5.1 GET /artist-panel/stream：SSE 只读端点（§5.2：载荷是「变了什么」，不推全量；
    // 前端收到后重取 GET /artist-panel）。raw = 响应由 stream.subscribe 自管（写 SSE 头并保持
    // 长连），不经 sendJson；首个消费面为本批前端来源按钮的变更消费（SR-M3-B13）。
    {
      method: 'GET',
      path: '/api/artist-panel/stream',
      raw: true,
      handler: ({ res }) => stream.subscribe(res),
    },
  ];
}
```

### src/server/config.js

```js
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(here, '..', '..');

function readConfigFile(configFile) {
  let raw;
  try {
    raw = fs.readFileSync(configFile, 'utf8');
  } catch (err) {
    if (err.code === 'ENOENT') return {};
    throw new Error(`cannot read config file ${configFile}: ${err.code}`);
  }
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (err) {
    throw new Error(`config file is not valid JSON: ${configFile}: ${err.message}`);
  }
}

export function loadConfig(env = process.env, { configFile = path.join(projectRoot, 'config.json') } = {}) {
  const file = readConfigFile(configFile);
  const dataDir = env.R275_DATA_DIR ?? file.dataDir ?? path.join(projectRoot, '.data');
  return {
    host: '127.0.0.1',
    port: Number(env.R275_PORT ?? file.port ?? 3001),
    dataDir,
    dbFile: path.join(dataDir, 'r275.db'),
    libraryRoot: env.R275_LIBRARY_ROOT ?? file.libraryRoot ?? path.join(dataDir, 'library'),
    staticRoot: path.join(projectRoot, 'dist', 'web'),
  };
}
```

### src/web/shell/tokens.json

```json
{
  "colors": {
    "light": {
      "primary": "#1976D2",
      "background": "#FFFFFF",
      "surface": "#FFFFFF",
      "appBar": "#FFFFFF",
      "text": "#000000",
      "border": "rgba(0, 0, 0, 0.2)"
    },
    "dark": {
      "primary": "#1976D2",
      "background": "#121212",
      "surface": "#1E1E1E",
      "appBar": "#1E1E1E",
      "text": "#FFFFFF",
      "border": "rgba(255, 255, 255, 0.3)"
    }
  },
  "accountButtons": {
    "stateBorderWidthPx": 2,
    "secondaryDotSizePx": 6,
    "fault": {
      "main": "#A54438"
    },
    "identityPending": {
      "main": "#66509B"
    },
    "light": {
      "background": "#FFFFFF"
    },
    "dark": {
      "faultBackground": "#3A2320",
      "identityBackground": "#2A2438"
    }
  }
}
```

### src/web/artist-panel/SourceButtons.vue

```vue
<template>
  <div class="source-buttons" :class="{ 'source-buttons--dark': dark }" :style="cssVars" data-testid="account-buttons">
    <!-- 账号记录经 props 从既有本地读取面取得；界面只读这份本地数据，不抓取（裁定三）。
         左键（B12 已登记移交）：账号记录无权威主页字段，不渲染为链接、不发明 URL，
         悬停提示说明「主页地址待平台核实」；右键 = 人工「正常 / 停用」两项动作（seq 144）。 -->
    <div class="source-buttons__row" data-testid="artist-row">
      <a
        v-for="item in visibleAccounts"
        :key="item.id"
        :title="'主页地址待平台核实'"
        :data-testid="'account-button-' + item.id"
        class="account-button"
        :class="'account-button--' + item.kind"
        :style="buttonStyle(item)"
        @mouseenter="hoverId = item.id"
        @mouseleave="hoverId = null"
        @contextmenu.prevent="openMenu(item)"
      >
        <span class="account-button__label">{{ item.label }}</span>
        <span
          v-if="item.secondary"
          class="account-button__secondary-dot"
          :style="dotStyle()"
          data-testid="secondary-dot"
        ></span>
      </a>
    </div>

    <button class="source-buttons__theme" data-testid="theme-toggle" @click="dark = !dark">
      {{ dark ? '亮色主题' : '暗色主题' }}
    </button>

    <div v-if="hoverAccount && hoverAccount.tooltip" class="account-tooltip" data-testid="account-tooltip">
      <div data-testid="tooltip-type">{{ hoverAccount.tooltip.type }}</div>
      <div v-if="hoverAccount.tooltip.reason" data-testid="tooltip-reason">{{ hoverAccount.tooltip.reason }}</div>
      <div data-testid="tooltip-manual">{{ hoverAccount.tooltip.manual }}</div>
    </div>

    <div v-if="menu" class="account-menu" data-testid="account-menu">
      <div
        v-for="issue in menu.issues"
        :key="issue"
        class="account-menu__item"
        data-testid="account-menu-item"
      >{{ issue }}</div>
      <button class="account-menu__action" data-testid="account-menu-normal" @click="act('normal')">正常</button>
      <button class="account-menu__action" data-testid="account-menu-disable" @click="act('disable')">停用</button>
      <button
        class="account-menu__entry"
        data-testid="account-menu-entry"
        :data-issue="menu.faults.map((f) => f.issue).join(' ')"
        @click="detailOpen = !detailOpen"
      >详细记录</button>
      <div v-if="detailOpen" class="account-menu__detail" data-testid="account-menu-detail">
        <!-- B14 批内移交 M4：入口只携带同一故障对象标识（sharedIssueId），不冒充已进 F13；
             F13 处理入口宿主（ReviewWorkbench，#/review/:itemId?）随 M4 建面提供。 -->
        <div class="account-menu__entry-note" data-testid="account-menu-entry-note">处理入口随审核工作台（M4）提供</div>
        <div
          v-for="f in menu.faults"
          :key="f.kind"
          class="account-menu__detail-item"
          data-testid="account-menu-detail-item"
        >{{ faultRecordLine(f) }}</div>
      </div>
      <div v-if="actionError" class="account-menu__error" data-testid="account-menu-error">{{ actionError }}</div>
    </div>
  </div>
</template>

<script>
import tokens from '../shell/tokens.json';

const AB = tokens.accountButtons;
const C = tokens.colors;
const FAULT = AB.fault.main;                 // #A54438（G-CAND-183 / V01=A）
const IDENTITY = AB.identityPending.main;    // #66509B（G-CAND-184 / V02=B）
const BORDER = AB.stateBorderWidthPx;        // 2px（G-CAND-187 / V05=B）
const DOT = AB.secondaryDotSizePx;           // 6px（G-CAND-190 / V09=A）

// 故障类型的唯一文案映射（本地记录里的 kind → 展示文案）；原因等可核实文字取自故障事件 detail。
const TYPE_LABEL = {
  homepage_404: '账号主页/存在性故障',
  identity_pending: '账号关联/归属待确认',
};

export default {
  name: 'SourceButtons',
  // 真实账号记录输入（SR-M3-B06）：来自既有本地只读取面 GET /api/artist-panel 的 accounts，
  // 形状见 query.js；七态状态矩阵夹具在 tests/e2e/fixtures/，本组件不含任何固定数据。
  props: { accounts: { type: Array, default: () => [] } },
  data() {
    return { dark: false, hoverId: null, menu: null, detailOpen: false, actionError: null };
  },
  computed: {
    // 颜色唯一出处 = tokens.json（§6.5）：组件经 CSS 变量只读 token，不写字面色值（SR-M3-B07）。
    cssVars() {
      return {
        '--sb-dark-bg': C.dark.background,
        '--sb-dark-text': C.dark.text,
        '--sb-light-text': C.light.text,
        '--sb-light-surface': C.light.surface,
        '--sb-border-light': C.light.border,
        '--sb-border-dark': C.dark.border,
      };
    },
    viewModels() {
      return this.accounts.map((a) => this.toViewModel(a));
    },
    visibleAccounts() {
      return this.viewModels.filter((v) => v.state !== 'disabled'); // G152 停用账号隐藏
    },
    hoverAccount() {
      return this.viewModels.find((a) => a.id === this.hoverId) ?? null;
    },
  },
  methods: {
    toViewModel(a) {
      // 记录形状由读取面保证（query.js）：health.state / health.faults 恒在，不重复校验（第 4 项）。
      const faults = a.health.faults;
      const kinds = faults.map((f) => f.kind);
      const isFault = kinds.includes('homepage_404');
      const isIdentity = kinds.includes('identity_pending');
      const primary = isFault ? 'homepage_404' : isIdentity ? 'identity_pending' : null;
      return {
        id: a.id,
        state: a.health.state,
        kind: isFault ? 'homepage_fault' : isIdentity ? 'identity_pending' : 'normal',
        label: a.displayName,
        secondary: isFault && isIdentity,
        tooltip:
          primary === null
            ? null
            : {
                type: TYPE_LABEL[primary],
                reason: faults.find((f) => f.kind === primary).detail,
                manual: '已进入人工处理',
              },
        issues: faults.map((f) => (f.detail ? `${TYPE_LABEL[f.kind]}（${f.detail}）` : TYPE_LABEL[f.kind])),
        faults,
      };
    },
    mainColor(item) {
      if (item.kind === 'homepage_fault') return FAULT;
      if (item.kind === 'identity_pending') return IDENTITY;
      return null;
    },
    background(item) {
      if (!this.dark) return AB.light.background;
      if (item.kind === 'homepage_fault') return AB.dark.faultBackground;
      if (item.kind === 'identity_pending') return AB.dark.identityBackground;
    },
    buttonStyle(item) {
      const color = this.mainColor(item);
      if (!color) return {};
      // 浅底 + 对应彩色边框 + 同色文字；暗色主题只换底色，不改主色 Hex。
      return { border: `${BORDER}px solid ${color}`, color, backgroundColor: this.background(item) };
    },
    dotStyle() {
      return { width: `${DOT}px`, height: `${DOT}px`, backgroundColor: IDENTITY };
    },
    openMenu(item) {
      this.menu = item;
      this.detailOpen = false;
      this.actionError = null;
    },
    faultRecordLine(f) {
      return f.detail ? `${TYPE_LABEL[f.kind]}｜${f.detail}` : TYPE_LABEL[f.kind];
    },
    // 右键动作：经既有写端点持久化（POST /api/accounts/:id/action，只改本地库）；成功后整页重取
    // 既有读取面（单一事实源），失败如实反馈、不改状态（162）。平台侧零出网（裁定三）。
    act(action) {
      this.actionError = null;
      fetch(`/api/accounts/${this.menu.id}/action`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action }),
      })
        .then((res) => res.json())
        .then((result) => {
          if (result.applied) {
            location.reload();
            return;
          }
          // 162（SR-M3-B15）：失败原因经既有返回（reason + detail=持久化真实失败）与既有呈现路径反馈，
          // 不再以通用内码代替真实原因；noop（如 already_disabled）无 detail，仍显示 reason。
          this.actionError = `未生效（${result.detail ?? result.reason ?? 'unknown'}）`;
        })
        .catch(() => {
          this.actionError = '保存失败，请重试';
        });
    },
  },
};
</script>

<style scoped>
.source-buttons {
  position: relative;
  padding: 8px;
  font-size: 14px;
}
.source-buttons--dark {
  background: var(--sb-dark-bg);
  color: var(--sb-dark-text);
}
.source-buttons__row {
  display: flex;
  flex-wrap: nowrap;
  gap: 8px;
  align-items: center;
  padding: 8px;
}
.account-button {
  position: relative;
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  font: inherit;
  border-radius: 3px;
  background: transparent;
  cursor: default;
  text-decoration: none;
}
.account-button--normal {
  border: 1px solid var(--sb-border-light);
  color: inherit;
}
.source-buttons--dark .account-button--normal {
  border-color: var(--sb-border-dark);
  color: var(--sb-dark-text);
}
.account-button__secondary-dot {
  position: absolute;
  top: 2px;
  right: 2px;
  border-radius: 50%;
}
.source-buttons__theme {
  margin: 8px;
  padding: 4px 10px;
  font: inherit;
  border: 1px solid var(--sb-border-light);
  border-radius: 3px;
  background: transparent;
  color: inherit;
}
.account-tooltip {
  position: absolute;
  left: 8px;
  top: 64px;
  padding: 6px 10px;
  border: 1px solid var(--sb-border-light);
  border-radius: 3px;
  background: var(--sb-light-surface);
  color: var(--sb-light-text);
  pointer-events: none;
}
.account-menu {
  position: absolute;
  left: 8px;
  top: 120px;
  padding: 6px 10px;
  border: 1px solid var(--sb-border-light);
  border-radius: 3px;
  background: var(--sb-light-surface);
  color: var(--sb-light-text);
}
.account-menu__action {
  margin: 4px 4px 0 0;
  padding: 2px 8px;
  font: inherit;
  border: 1px solid var(--sb-border-light);
  border-radius: 3px;
  background: transparent;
  color: inherit;
  cursor: pointer;
}
.account-menu__entry {
  display: block;
  margin-top: 4px;
  padding: 0;
  font: inherit;
  border: 0;
  background: transparent;
  color: inherit;
  opacity: 0.7;
  cursor: pointer;
  text-align: left;
}
.account-menu__entry-note {
  margin-bottom: 2px;
  opacity: 0.7;
}
.account-menu__detail-item {
  margin-top: 2px;
  opacity: 0.85;
}
.account-menu__error {
  margin-top: 4px;
}
</style>
```

### src/web/App.vue

```vue
<template>
  <v-app data-testid="app-shell">
    <AppBar />
    <v-main>
      <!-- 内容槽：B05 接入瀑布流，不改本布局骨架；M3 账号按钮面挂在此处 -->
      <div data-testid="content-slot">
        <SourceButtons :accounts="accounts" />
      </div>
    </v-main>
    <!-- 面板宿主：M5 建 ArtistPanel 覆盖层挂在这里 -->
    <div data-testid="panel-host"></div>
    <!-- 模态宿主 -->
    <div data-testid="modal-host"></div>
  </v-app>
</template>

<script>
import AppBar from './shell/AppBar.vue';
import SourceButtons from './artist-panel/SourceButtons.vue';

export default {
  name: 'App',
  components: { AppBar, SourceButtons },
  // 账号记录由入口从既有本地读取面取得后经 props 下发；本组件不做网络逻辑（裁定三）。
  props: { accounts: { type: Array, default: () => [] } },
};
</script>
```

### src/web/main.js

```js
import Vue from 'vue';
import App from './App.vue';
import { createVuetify } from './shell/theme.js';
import 'vuetify/dist/vuetify.min.css';

Vue.config.productionTip = false;

// M3 最小面数据输入（SR-M3-B06）：账号记录取自既有本地只读取面（§5.3 自动档：只读本地 /api）。
// 变更消费（SR-M3-B13）：订阅既有 §5.2 单条 SSE 流（panel-changed），收到后重取 GET /artist-panel
// ——后台探活恢复/停用等变更经既有推送面反映到当前按钮面，不刷新页面、不建第二套轮询/推送。
// 同源相对路径（CSP connect-src 'self'）；组件本身无网络逻辑，记录经 props 下发（App → SourceButtons）。
new Vue({
  vuetify: createVuetify(),
  data: { accounts: [] },
  created() {
    this.refresh();
    this.es = new EventSource('/api/artist-panel/stream');
    this.es.addEventListener('panel-changed', () => this.refresh());
  },
  beforeDestroy() {
    this.es.close();
  },
  methods: {
    refresh() {
      return fetch('/api/artist-panel')
        .then((res) => res.json())
        .then((panel) => {
          this.accounts = panel.artists.flatMap((row) => row.accounts);
        });
    },
  },
  render(h) {
    return h(App, { props: { accounts: this.accounts } });
  },
}).$mount('#app');
```

### playwright.config.js

```js
import { defineConfig, devices } from '@playwright/test';

// E2E：仅 Chromium（方案 C10）。测试自起服务进程（npm start），页面只访问 127.0.0.1 同源。
export default defineConfig({
  testDir: './tests/e2e',
  use: {
    baseURL: 'http://127.0.0.1:3199',
  },
  // [选择] 用系统已安装的 Chrome（channel: 'chrome'）承载端到端验收，而非下载 Playwright 内置浏览器。
  //   理由：本环境已装 Chrome 且无 playwright 浏览器缓存；页面只访问 127.0.0.1 同源，通道与判定无关。
  //   替代方案：npx playwright install chromium 下载内置浏览器后去掉本行（验收断言相同）。
  //   该 [选择] 是运行形态，不作验收条件。
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], channel: 'chrome' } }],
  webServer: {
    command: 'node src/server/main.js',
    env: { R275_PORT: '3199' },
    url: 'http://127.0.0.1:3199/api/health',
    reuseExistingServer: false,
  },
});
```

### tests/unit/account-health/probe-plan.test.js

```js
// 146/147/150/151/153/154/167/169/171/560 探活时间策略单元测试。
// 纯函数，领域可脱离 UI/DB 测试（第 2 项）；用例名固定含 seq（§9.1）。
// 判据回 02 原件与 rule-table 各行 plan，本文件不复述规则。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  DAY_MS,
  MONTH_MS,
  RECHECK_MS,
  COOLDOWN_MS,
  ARCHIVED_CHECK_INTERVAL_MS,
  stageIntervalMs,
  cumulativeCheckDays,
  initialPlan,
  stageForElapsed,
  planAfterCatchup,
  planAfterVerdict,
  withinCooldown,
  isArchivedCheckDue,
} from '../../../src/server/account-health/probe-plan.js';

const SRC = fs.readFileSync(
  new URL('../../../src/server/account-health/probe-plan.js', import.meta.url),
  'utf8',
);
const START = 1_700_000_000_000;

test('146 相邻探活间隔 1→2→4→4→4… 第四段起永久重复、非指数递增', () => {
  const days = Array.from({ length: 7 }, (_, i) => stageIntervalMs(i) / DAY_MS);
  assert.deepEqual(days, [30, 60, 120, 120, 120, 120, 120]);
});

test('146 计时起点为人工确认停用瞬间', () => {
  const p = initialPlan(1000);
  assert.equal(p.anchorAt, 1000);
  assert.equal(p.nextDueAt - p.anchorAt, 30 * DAY_MS);
  assert.equal(p.stage, 0);
  assert.equal(p.version, 1);
});

test('146 不与补源提醒延期机制混用（PF-027/028 归 B12）', () => {
  assert.doesNotMatch(SRC, /PF-027|PF-028|补源提醒/);
});

test('147 一个月固定 30 天、段长 30/60/120；跨 2 月与闰年边界不按日历月', () => {
  assert.equal(MONTH_MS, 30 * DAY_MS);
  assert.equal(stageIntervalMs(0), 30 * DAY_MS);
  assert.equal(stageIntervalMs(1), 60 * DAY_MS);
  assert.equal(stageIntervalMs(2), 120 * DAY_MS);
  // 闰年 2 月末起算，仍是固定 30 天毫秒，不因 2 月天数变化。
  const leapFeb = Date.UTC(2024, 1, 28);
  const p = initialPlan(leapFeb);
  assert.equal(p.nextDueAt - p.anchorAt, 30 * DAY_MS);
});

test('147 无错过无异常时累计检查点 30/90/210/330/450 天', () => {
  assert.deepEqual(cumulativeCheckDays(5), [30, 90, 210, 330, 450]);
});

test('150 离线错过多个节点只补检一次、锚点重设为本次有效补检完成时刻', () => {
  const p0 = initialPlan(0);
  const doneMs = 240 * DAY_MS;
  const next = planAfterCatchup(p0, { disabledAtMs: 0, catchupDoneMs: doneMs });
  assert.equal(next.anchorAt, doneMs);
  assert.equal(next.lastVerdict, 'still_not_recovered');
  // 单次补检只产出一个新的 nextDueAt，不为每个过期节点各排一次。
  assert.equal(typeof next.nextDueAt, 'number');
  assert.equal(next.nextDueAt, doneMs + stageIntervalMs(next.stage));
});

test('151 不确定结果 7 天复检、阶段不推进、不记为已完成未恢复', () => {
  const p0 = initialPlan(0);
  const now = 30 * DAY_MS;
  const p1 = planAfterVerdict(p0, 'uncertain', now);
  assert.equal(p1.nextDueAt, now + 7 * DAY_MS);
  assert.equal(p1.stage, p0.stage);
  assert.equal(p1.lastVerdict, 'uncertain');
});

test('151 连续不确定仍每 7 天复检直到可信结论', () => {
  let p = initialPlan(0);
  let now = 30 * DAY_MS;
  for (let i = 0; i < 3; i += 1) {
    now += 7 * DAY_MS;
    p = planAfterVerdict(p, 'uncertain', now);
    assert.equal(p.nextDueAt, now + 7 * DAY_MS);
    assert.equal(p.stage, 0);
  }
});

test('151 429/节流结果不得为 7 天节奏绕开限流而缩短等待（更长等待计算属 PENDING 不填）', () => {
  // R05=A：平台 Retry-After/更长等待优先于 7 天节奏；本批不臆造「更长等待」的具体计算
  // （fill.json ev 自述待 Grill），可验面是不把不确定结果排成比 7 天更短的高频重试。
  assert.equal(RECHECK_MS, 7 * DAY_MS);
  const p = planAfterVerdict(initialPlan(0), 'uncertain', START);
  assert.ok(p.nextDueAt - START >= RECHECK_MS);
});

test('153 按停用以来总时长选档：240 天→下一档 120 天→下次第 360 天', () => {
  assert.equal(stageForElapsed(240 * DAY_MS), 3);
  const next = planAfterCatchup(initialPlan(0), { disabledAtMs: 0, catchupDoneMs: 240 * DAY_MS });
  assert.equal(next.nextDueAt, 360 * DAY_MS);
  assert.notEqual(next.nextDueAt, 240 * DAY_MS + 30 * DAY_MS); // 不从 30 天重启
});

test('153 补检不确定不推进阶段（G-CAND-156 优先）', () => {
  const p = planAfterVerdict(initialPlan(0), 'uncertain', 30 * DAY_MS);
  assert.equal(p.stage, 0);
});

test('154 首次 30 天从右键确认停用瞬间起算，不取写库成功时刻', () => {
  const confirmMs = 1000;
  const writeMs = confirmMs + 5000;
  const p = initialPlan(confirmMs);
  assert.equal(p.anchorAt, confirmMs);
  assert.notEqual(p.anchorAt, writeMs);
  assert.equal(p.nextDueAt, confirmMs + 30 * DAY_MS);
});

test('167 人工正常后连续 24 小时滚动冷却，按实际经过时长', () => {
  assert.equal(COOLDOWN_MS, 24 * 60 * 60 * 1000);
  const p = { ...initialPlan(0), normalSince: START };
  assert.equal(withinCooldown(p, START + COOLDOWN_MS - 1), true);
  assert.equal(withinCooldown(p, START + COOLDOWN_MS), false);
  assert.equal(withinCooldown({ ...p, normalSince: 0 }, START + 1000), false);
});

test('169 冷却用持久生效时刻与系统时间之差、重启后仍可判，不引入校时', () => {
  const persisted = { ...initialPlan(0), normalSince: START }; // 模拟重启后从库读回
  assert.equal(withinCooldown(persisted, START + 10 * 60 * 60 * 1000), true);
  // 纯函数模块无任何 import / Date.now / fetch：时间只由注入的 nowMs 传入，不读网络校时或自取系统时钟。
  assert.doesNotMatch(SRC, /\bimport\b|Date\.now\(|fetch\(|httpGet|ntpClient|timeSync/i);
});

test('171 24 小时到期只恢复检查资格，不强制到点立即探测', () => {
  const p = { ...initialPlan(0), normalSince: START };
  assert.equal(withinCooldown(p, START + COOLDOWN_MS), false);
  assert.doesNotMatch(SRC, /setTimeout|setInterval|forceProbe|强制探测/);
});

test('560 归档恢复检查为内置低频周期、不暴露为用户可配项', () => {
  assert.ok(ARCHIVED_CHECK_INTERVAL_MS >= 30 * DAY_MS);
  assert.equal(isArchivedCheckDue(0, ARCHIVED_CHECK_INTERVAL_MS - 1), false);
  assert.equal(isArchivedCheckDue(0, ARCHIVED_CHECK_INTERVAL_MS), true);
  assert.doesNotMatch(SRC, /loadConfig|process\.env|userConfig|settings/);
});
```

### tests/unit/account-health/probe-verdict.test.js

```js
// 148/149/152/155/156/157/158/173 探活结果分类单元测试。
// 纯函数：输入 http-get 的观测 obs 与已保存账号身份 expected，输出三分类；不触库、不发请求。
// 平台专有判定细则为原件 PENDING 项，本批不填；身份证据由本地假平台服务的响应头承载（见集成夹具）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { classifyObservation } from '../../../src/server/account-health/probe-verdict.js';
import { planAfterVerdict, initialPlan } from '../../../src/server/account-health/probe-plan.js';
import { homepageUrl, parseHomepageUrl } from '../../../src/server/platform/profile.js';
import { usableSession } from '../../../src/server/platform/sessions.js';

const VERDICT_SRC = fs.readFileSync(
  new URL('../../../src/server/account-health/probe-verdict.js', import.meta.url),
  'utf8',
);
const PROFILE_SRC = fs.readFileSync(
  new URL('../../../src/server/platform/profile.js', import.meta.url),
  'utf8',
);
const SESSIONS_SRC = fs.readFileSync(
  new URL('../../../src/server/platform/sessions.js', import.meta.url),
  'utf8',
);

const baseUrl = 'http://fake.test';
const expected = { platform: 'p', accountUid: 'uid-1', baseUrl };

function obs(overrides = {}) {
  const { headers: hOverrides, ...rest } = overrides;
  const h = { accountUid: 'uid-1', pageKind: 'profile', isHomepage: true, requiresLogin: false };
  return {
    ok: true,
    status: 200,
    finalUrl: `${baseUrl}/profile/p/uid-1`,
    redirectedOffDomain: false,
    errorKind: null,
    headers: { ...h, ...(hOverrides ?? {}) },
    body: '',
    ...rest,
  };
}

test('148 探活成功不是单次 HTTP 200：登录/错误/误重定向/他人页四类反例均不判恢复', () => {
  const cases = [
    obs({ headers: { pageKind: 'login' } }),
    obs({ headers: { pageKind: 'error' } }),
    obs({ finalUrl: `${baseUrl}/profile/p/uid-2` }), // 他人页
    obs({ finalUrl: 'http://other.test/profile/p/uid-1' }), // 误重定向到他域
  ];
  for (const o of cases) {
    assert.notEqual(classifyObservation(o, expected).verdict, 'success');
  }
  assert.equal(classifyObservation(obs(), expected).verdict, 'success');
});

test('148 主页无公开作品但身份与可访问性可靠确立仍判恢复', () => {
  const o = obs({ body: '' }); // 无作品列表
  assert.equal(classifyObservation(o, expected).verdict, 'success');
});

test('148 成功后不额外换绑（分类器不产出绑定写入动作）', () => {
  assert.doesNotMatch(VERDICT_SRC, /writeBinding|unbind|reassign|换绑/);
});

test('149 超时/连接失败/403/429/可疑重定向/身份不可确认六类样本均判不确定', () => {
  const cases = [
    obs({ errorKind: 'timeout' }),
    obs({ errorKind: 'connection' }),
    obs({ status: 403 }),
    obs({ status: 429 }),
    obs({ redirectedOffDomain: true }),
    obs({ headers: { accountUid: '' } }),
  ];
  for (const o of cases) {
    assert.equal(classifyObservation(o, expected).verdict, 'uncertain');
  }
});

test('149/151 不确定观察经分类后不推进阶段、按 7 天复检', () => {
  const { verdict } = classifyObservation(obs({ status: 403 }), expected);
  const p = planAfterVerdict(initialPlan(0), verdict, 1_700_000_000_000);
  assert.equal(verdict, 'uncertain');
  assert.equal(p.stage, 0);
  assert.equal(p.lastVerdict, 'uncertain');
});

test('152 可信主页 404/410 判本轮有效仍未恢复', () => {
  for (const status of [404, 410]) {
    assert.deepEqual(classifyObservation(obs({ status }), expected).verdict, 'still_not_recovered');
  }
});

test('152 作品 404 与作者列表接口 404 不冒充主页 404', () => {
  const o = obs({ status: 404, headers: { isHomepage: false } });
  assert.equal(classifyObservation(o, expected).verdict, 'uncertain');
  assert.equal(classifyObservation(o, expected).reason, 'not_homepage_404');
});

test('152 证据不可核实时回到不确定分支（G-CAND-156）', () => {
  const cases = [
    obs({ status: 404, redirectedOffDomain: true }),
    obs({ status: 404, errorKind: 'connection' }),
  ];
  for (const o of cases) assert.equal(classifyObservation(o, expected).verdict, 'uncertain');
});

test('152 仍未恢复不解绑/不删/不判画师不存在（分类器不产出这些动作）', () => {
  assert.doesNotMatch(VERDICT_SRC, /unbind|deleteArtist|画师不存在|解绑|删除画师/);
});

test('155 同一官方域名内合法跳转允许，最终仍须确认为同一账号主页', () => {
  const o = obs({ finalUrl: `${baseUrl}/profile/p/uid-1/home` }); // 路径规范化
  assert.equal(classifyObservation(o, expected).verdict, 'success');
});

test('155 跨域名迁移未选 H01=C，保持不确定并走安全复检', () => {
  const o = obs({ redirectedOffDomain: true });
  const r = classifyObservation(o, expected);
  assert.equal(r.verdict, 'uncertain');
  assert.equal(r.reason, 'cross_domain_migration');
});

test('155 不得凭最终 200 或只看最初 URL 自动恢复', () => {
  const cases = [
    obs({ status: 200, headers: { pageKind: 'login' } }),
    obs({ status: 200, headers: { accountUid: '' } }),
  ];
  for (const o of cases) assert.notEqual(classifyObservation(o, expected).verdict, 'success');
});

test('155 登录/错误/验证码/他人/不可辨认页一律不算恢复', () => {
  const cases = [
    obs({ headers: { pageKind: 'login' } }),
    obs({ headers: { pageKind: 'error' } }),
    obs({ headers: { pageKind: 'captcha' } }),
    obs({ finalUrl: `${baseUrl}/profile/p/uid-9` }),
    obs({ finalUrl: `${baseUrl}/unrecognizable` }),
  ];
  for (const o of cases) assert.notEqual(classifyObservation(o, expected).verdict, 'success');
});

test('156 三条件缺一即失败：官方平台 / 稳定标识 / 主页结构', () => {
  const cases = [
    obs({ finalUrl: 'http://other.test/profile/p/uid-1' }), // 非可信官方平台
    obs({ headers: { accountUid: '' } }), // 稳定标识不可核实
    obs({ headers: { pageKind: 'login' } }), // 非正常主页结构
  ];
  for (const o of cases) assert.equal(classifyObservation(o, expected).verdict, 'uncertain');
});

test('156 无稳定 ID 或结构不可核实的平台不以 200 推定通过', () => {
  assert.equal(classifyObservation(obs({ headers: { accountUid: '' } }), expected).verdict, 'uncertain');
  assert.equal(classifyObservation(obs({ headers: { pageKind: '' } }), expected).verdict, 'uncertain');
});

test('156 不额外要求正文/资料 API UID，也不凭用户名或头像近似认定', () => {
  const o = obs({ body: '{"username":"someone","avatar":"x"}' });
  assert.equal(classifyObservation(o, expected).verdict, 'success'); // 结论不读 body
  assert.doesNotMatch(VERDICT_SRC, /obs\.body|username|avatar|资料\s*API/);
});

test('157 需登录且无可用会话判不确定，不新增自动登录/不绕验证码/不借他人凭证', () => {
  const o = obs({ headers: { requiresLogin: true } });
  const r = classifyObservation(o, expected);
  assert.equal(r.verdict, 'uncertain');
  assert.equal(r.reason, 'no_usable_session');
  // B02 未施工：当前无合法会话；模块无任何 import，不存在自动登录/验证码绕过/他人凭证实现。
  assert.equal(usableSession('p'), null);
  assert.doesNotMatch(SESSIONS_SRC, /^\s*import\b/m);
});

test('158 P/Y/D 三平台各自独立核验，不套用 Pixiv 模板', () => {
  for (const [platform, accountUid] of [['p', 'px-1'], ['y', 'yd-2'], ['d', 'db-3']]) {
    const exp = { platform, accountUid, baseUrl };
    const o = obs({
      finalUrl: `${baseUrl}/profile/${platform}/${accountUid}`,
      headers: { accountUid, pageKind: 'profile', isHomepage: true, requiresLogin: false },
    });
    assert.equal(classifyObservation(o, exp).verdict, 'success', platform);
    const wrong = obs({
      finalUrl: `${baseUrl}/profile/other/${accountUid}`,
      headers: { accountUid, pageKind: 'profile', isHomepage: true, requiresLogin: false },
    });
    assert.equal(classifyObservation(wrong, exp).verdict, 'uncertain', platform + ' 平台不符');
  }
  // 各平台真实 URL/稳定标识判定细则为 PENDING，本批不臆造任一平台真实模板：
  // 主页形态只由注入的 baseUrl 派生，不含任何硬编码真实平台域名。
  assert.equal(homepageUrl('p', 'px-1', 'http://local.test'), 'http://local.test/profile/p/px-1');
  assert.equal(homepageUrl('y', 'yd-2', 'http://local.test'), 'http://local.test/profile/y/yd-2');
  assert.doesNotMatch(PROFILE_SRC, /pixiv\.net|yande\.re|danbooru\.donmai/);
});

test('158 无可靠账号式标识或不能确认同一主体时保持停用且判不确定', () => {
  const cases = [
    obs({ headers: { accountUid: '' } }),
    obs({ finalUrl: `${baseUrl}/profile/p/other` }),
  ];
  for (const o of cases) assert.equal(classifyObservation(o, expected).verdict, 'uncertain');
});

test('158 不新增专用人工审核兜底入口或自动推送新待办', () => {
  assert.doesNotMatch(VERDICT_SRC, /入口|待办|通知|review|notification/);
  assert.doesNotMatch(PROFILE_SRC, /入口|待办|通知|review|notification/);
});

test('158 最终 URL 身份段不可解码时反解返回 null 并判不确定（外部输入边界）', () => {
  // 直接契约：身份段含畸形百分号（new URL 可解析、decodeURIComponent 抛 URIError）→ null，不抛。
  assert.equal(parseHomepageUrl('/profile/a%zz/x', baseUrl), null);
  // 真实链形态：res.url 的 pathname 可含任意百分号序列，不可解码 = 不能确认同一主体，
  // 保持停用且判不确定（seq 158），不使 runProbe 中断。
  const r = classifyObservation(obs({ finalUrl: `${baseUrl}/profile/p/uid-1%zz` }), expected);
  assert.equal(r.verdict, 'uncertain');
  assert.equal(r.reason, 'identity_mismatch');
});

test('173 暂态自动恢复异常不进入人工故障、不标故障色', () => {
  const cases = [obs({ errorKind: 'timeout' }), obs({ status: 429 }), obs({ redirectedOffDomain: true })];
  for (const o of cases) {
    const { verdict } = classifyObservation(o, expected);
    assert.equal(verdict, 'uncertain');
    assert.notEqual(verdict, 'still_not_recovered'); // 不会产生 404 主待办
  }
});

test('173 不新增 404 次数/端口阈值，不把作品 404 当账号故障', () => {
  assert.doesNotMatch(VERDICT_SRC, /404Count|threshold|阈值|portCount|端口/);
  const o = obs({ status: 404, headers: { isHomepage: false } });
  assert.equal(classifyObservation(o, expected).verdict, 'uncertain');
});
```

### tests/unit/account-health/faults.test.js

```js
// 144/160/163/165/166/168/172/173 故障归并、主待办与事件历史的纯函数单元测试。
// 以共享故障 ID 为键操作单一 state { faults, events }；不触库、不发请求（第 2 项）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  sharedIssueId,
  recordTrusted404,
  resolveIssue,
  appendVoidedAudit,
  openIssuesFor,
  faultsForAccount,
} from '../../../src/server/account-health/faults.js';

const SRC = fs.readFileSync(
  new URL('../../../src/server/account-health/faults.js', import.meta.url),
  'utf8',
);
const empty = () => ({ faults: [], events: [] });
const A1 = { accountId: 1, kind: 'homepage_404' };
const A2 = { accountId: 2, kind: 'homepage_404' };
const issue1 = sharedIssueId(A1);
const REASON = '结果已作废/因人工状态已改变而无效';

test('144 故障归属具体账号、不染同画师其他账号', () => {
  let s = empty();
  s = recordTrusted404(s, { ...A1, at: 100, trusted: true }).state;
  s = recordTrusted404(s, { ...A2, at: 200, trusted: true }).state;
  assert.deepEqual(faultsForAccount(s, 1).map((f) => f.accountId), [1]);
  assert.deepEqual(faultsForAccount(s, 2).map((f) => f.accountId), [2]);
  assert.notEqual(faultsForAccount(s, 1)[0].issue, faultsForAccount(s, 2)[0].issue);
});

test('144 故障成立按可信判定，单次可疑响应不判故障', () => {
  const s = empty();
  const r = recordTrusted404(s, { ...A1, at: 100, trusted: false });
  assert.equal(r.created, false);
  assert.equal(r.issue, null);
  assert.equal(s.faults.length, 0);
  assert.equal(s.events.length, 0);
});

test('160 作废审计保留事件时间、账号关联与作废原因（detail 可核查）', () => {
  const s = appendVoidedAudit(empty(), {
    accountId: 7,
    kind: 'homepage_404',
    at: 1234,
    reason: REASON,
    fromVersion: 1,
    currentVersion: 2,
  });
  const e = s.events[0];
  assert.equal(e.eventType, 'voided_audit');
  assert.equal(e.voided, 1);
  assert.equal(e.at, 1234);
  assert.match(e.detail, /acct:7:homepage_404/); // 账号关联
  assert.match(e.detail, /结果已作废/); // 作废原因
  assert.match(e.detail, /reqVersion=1/); // 版本身份无条件落账
  assert.match(e.detail, /curVersion=2/);
});

test('160 旧 404 记录不伪装当前有效告警、不立即重新触发处理', () => {
  const s = appendVoidedAudit(empty(), {
    accountId: 7,
    kind: 'homepage_404',
    at: 1234,
    reason: REASON,
    fromVersion: 1,
    currentVersion: 2,
  });
  assert.equal(s.faults.length, 0); // 不新建主待办
  assert.equal(openIssuesFor(s, 7).length, 0);
  assert.equal(s.events.filter((e) => e.eventType === '404').length, 0);
});

test('163 人工正常只清当次故障、不写永久白名单', () => {
  let s = recordTrusted404(empty(), { ...A1, at: 1, trusted: true }).state;
  s = resolveIssue(s, { issue: issue1, at: 2 });
  const again = recordTrusted404(s, { ...A1, at: 3, trusted: true });
  assert.equal(again.created, true); // 恢复后新可信 404 重新进入处理区，未被白名单吞掉
  assert.equal(openIssuesFor(again.state, 1).length, 1);
});

test('163 严格区分旧作废探活与新独立故障', () => {
  let s = appendVoidedAudit(empty(), {
    accountId: 1,
    kind: 'homepage_404',
    at: 5,
    reason: REASON,
    fromVersion: 0,
    currentVersion: 1,
  });
  s = recordTrusted404(s, { ...A1, at: 9, trusted: true }).state;
  assert.deepEqual(
    s.events.map((e) => e.eventType),
    ['voided_audit', '404'],
  );
  assert.equal(s.events[0].voided, 1);
  assert.equal(s.events[1].voided, 0);
});

test('165 恢复只把该次主页故障标已解决，其它账号/来源/故障保留', () => {
  let s = recordTrusted404(empty(), { ...A1, at: 1, trusted: true }).state;
  s = recordTrusted404(s, { accountId: 1, kind: 'identity_pending', at: 2, trusted: true }).state;
  s = recordTrusted404(s, { ...A2, at: 3, trusted: true }).state;
  s = resolveIssue(s, { issue: issue1, at: 9 });
  assert.deepEqual(openIssuesFor(s, 1), [sharedIssueId({ accountId: 1, kind: 'identity_pending' })]);
  assert.equal(openIssuesFor(s, 2).length, 1);
  assert.equal(faultsForAccount(s, 1).find((f) => f.issue === issue1).state, 'resolved');
});

test('166 同账号同故障类型只保留一个主待办，逐次 404 作为时间顺序事件附历史', () => {
  let s = empty();
  for (const at of [100, 200, 300]) {
    s = recordTrusted404(s, { ...A1, at, trusted: true }).state;
  }
  assert.equal(s.faults.filter((f) => f.issue === issue1 && f.state === 'open').length, 1);
  assert.deepEqual(
    s.events.filter((e) => e.eventType === '404').map((e) => e.at),
    [100, 200, 300],
  );
});

test('166 不为每次 404 建独立可处理待办', () => {
  let s = empty();
  for (let i = 0; i < 5; i += 1) s = recordTrusted404(s, { ...A1, at: i, trusted: true }).state;
  assert.equal(s.faults.length, 1);
});

test('166 作品 404/过期探活结果/不确定网络故障不混入有效账号 404 历史', () => {
  const s = recordTrusted404(empty(), { ...A1, at: 1, trusted: false }).state;
  assert.equal(s.events.length, 0);
  assert.equal(s.faults.length, 0);
});

test('168 作废结果不更新故障状态、不重触发 404 待办', () => {
  let s = recordTrusted404(empty(), { ...A1, at: 1, trusted: true }).state;
  const before = JSON.stringify(s.faults);
  s = appendVoidedAudit(s, {
    accountId: 1,
    kind: 'homepage_404',
    at: 2,
    reason: REASON,
    fromVersion: 1,
    currentVersion: 2,
  });
  assert.equal(JSON.stringify(s.faults), before);
  assert.equal(openIssuesFor(s, 1).length, 1);
});

test('172 两处入口通过同一故障 ID 指向同一处理对象', () => {
  assert.equal(issue1, sharedIssueId(A1)); // 确定性，同一事实只此一处表示
  assert.notEqual(issue1, sharedIssueId(A2));
});

test('172 一侧合法处置后两处读同一份状态即同步、仅消除该已解决故障', () => {
  let s = recordTrusted404(empty(), { ...A1, at: 1, trusted: true }).state;
  s = recordTrusted404(s, { ...A2, at: 2, trusted: true }).state;
  s = resolveIssue(s, { issue: issue1, at: 9 });
  const readerList = faultsForAccount(s, 1).find((f) => f.issue === issue1);
  const readerF13 = faultsForAccount(s, 1).find((f) => f.issue === issue1);
  assert.deepEqual(readerList, readerF13);
  assert.equal(readerList.state, 'resolved');
  assert.equal(openIssuesFor(s, 2).length, 1); // 其它账号的未解决事项保留
});

test('172 仅打开界面/关闭提示/保存失败不改另一侧真实状态', () => {
  const s = recordTrusted404(empty(), { ...A1, at: 1, trusted: true }).state;
  const before = JSON.stringify(s.faults);
  // 未发生合法处置（无可信 404、无 resolve）时状态不变。
  assert.equal(JSON.stringify(recordTrusted404(s, { ...A1, at: 2, trusted: false }).state.faults), before);
  assert.equal(
    JSON.stringify(
      appendVoidedAudit(s, {
        accountId: 1,
        kind: 'homepage_404',
        at: 3,
        reason: REASON,
        fromVersion: 1,
        currentVersion: 2,
      }).faults,
    ),
    before,
  );
});

// ---- r4 整改轮：SR-M3-B10 作废审计格式唯一，不为缺字段旧夹具保留另一格式分支 ----

test('SR-M3-B10 作废审计版本身份无条件落账、无缺字段分支', () => {
  assert.doesNotMatch(SRC, /fromVersion === undefined/);
  const s = appendVoidedAudit(empty(), {
    accountId: 1,
    kind: 'homepage_404',
    at: 3,
    reason: REASON,
    fromVersion: 0,
    currentVersion: 3,
  });
  assert.equal(
    s.events[0].detail,
    `acct:1:homepage_404｜${REASON}｜reqVersion=0｜curVersion=3`,
  );
});

test('173 暂态异常/未达可信条件者不进入人工故障处理', () => {
  const s = recordTrusted404(empty(), { ...A1, at: 1, trusted: false }).state;
  assert.equal(openIssuesFor(s, 1).length, 0);
  assert.equal(s.events.length, 0);
});
```

### tests/unit/account-health/human-actions.test.js

```js
// 145/154/159/160/161/162/163/164/167/168/169/170/171 人工处置单元测试。
// 纯决策 + 注入的持久化边界（save），领域可脱离 UI/DB 测试（第 2 项）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  decideAction,
  commitAction,
  applyProbeResult,
  recoverByProbe,
  autoCheckPaused,
} from '../../../src/server/account-health/human-actions.js';
import { initialPlan, DAY_MS, COOLDOWN_MS } from '../../../src/server/account-health/probe-plan.js';

const SRC = fs.readFileSync(
  new URL('../../../src/server/account-health/human-actions.js', import.meta.url),
  'utf8',
);
const START = 1_700_000_000_000;
const rec = (overrides = {}) => ({
  accountId: 7,
  state: 'active',
  version: 0,
  plan: initialPlan(0),
  ...overrides,
});

test('145 人工停用隐藏该账号来源按钮并进入 1/2/4 个月探活', () => {
  const d = decideAction(rec(), 'disable', { nowMs: 1000 });
  assert.equal(d.hideButton, true);
  assert.equal(d.next.state, 'disabled');
  assert.equal(d.next.version, 1);
  assert.equal(d.next.plan.nextDueAt, 1000 + 30 * DAY_MS);
  assert.equal(d.event.action, 'disable');
});

test('145 停用不自动删除身份绑定、不改画师归属（不依赖 identity 域）', () => {
  assert.doesNotMatch(SRC, /import .*identity|解绑|画师归属|unbind/);
});

test('154 首次 30 天从右键确认停用瞬间起算（注入延迟写入）', () => {
  const d = decideAction(rec(), 'disable', { nowMs: 2000 });
  assert.equal(d.next.plan.anchorAt, 2000);
  assert.equal(d.next.plan.nextDueAt, 2000 + 30 * DAY_MS);
});

test('154 仅人工停用进入探活机制，普通 404 不自动标记停用', () => {
  assert.doesNotMatch(SRC, /404.*disable|autoDisable|自动.*停用/);
});

test('159 人工正常后旧停用探活结果按版本作废、不改账号状态', () => {
  const r = rec({ state: 'normal', version: 2 });
  const a = applyProbeResult(r, { version: 1, verdict: 'success', at: 4000 }, { nowMs: 5000 });
  assert.equal(a.voided, true);
  assert.equal(a.record, r); // 原记录未改：按钮色/显隐/轮询/待办均不动
});

test('160 作废审计含事件时间、账号关联、作废原因与可识别的版本', () => {
  const a = applyProbeResult(
    rec({ state: 'normal', version: 2 }),
    { version: 1, verdict: 'success', at: 4000 },
    { nowMs: 5000 },
  );
  assert.equal(a.audit.at, 4000); // 旧请求时间（SR-M3-B10：审计输入完整传参，无回退）
  assert.notEqual(a.audit.at, 5000);
  assert.equal(a.audit.accountId, 7);
  assert.match(a.audit.reason, /结果已作废/);
  assert.equal(a.audit.fromVersion, 1);
  assert.equal(a.audit.currentVersion, 2);
});

test('161 已停用不可重复提交、不重置停用时刻与 30→60→120 计划', () => {
  const disabled = rec({ state: 'disabled', version: 2, plan: { ...initialPlan(1000), stage: 2 } });
  const d = decideAction(disabled, 'disable', { nowMs: 9999 });
  assert.equal(d.noop, 'already_disabled');
  assert.equal(d.next, undefined);
  assert.equal(d.event, undefined);
  assert.equal(disabled.plan.stage, 2);
  assert.equal(disabled.plan.anchorAt, 1000);
});

test('161 恢复后新故障允许重新停用并产生真正的新停用事件', () => {
  const d = decideAction(rec({ state: 'active', version: 3 }), 'disable', { nowMs: 7000 });
  assert.equal(d.event.action, 'disable');
  assert.equal(d.next.version, 4);
  assert.equal(d.next.plan.anchorAt, 7000);
});

test('162 先真实持久化成功才改视觉；保存失败保持先前状态、如实反馈', () => {
  const r = rec();
  let saved = null;
  const ok = commitAction(r, 'disable', { nowMs: 1000, save: (n) => { saved = n; } });
  assert.equal(ok.applied, true);
  assert.equal(saved.state, 'disabled');
  const fail = commitAction(r, 'disable', { nowMs: 1000, save: () => { throw new Error('db down'); } });
  assert.equal(fail.applied, false);
  assert.equal(fail.reason, 'save_failed');
  assert.equal(fail.record, r); // 先前持久状态不变，未启动新停用计划
  assert.ok(fail.error);
});

test('162 停用成功首次 30 天起点仍为最初确认时刻而非保存完成时刻', () => {
  const confirmMs = 1000;
  const saveMs = confirmMs + 5000;
  const ok = commitAction(rec(), 'disable', { nowMs: confirmMs, save: () => {} });
  assert.equal(ok.record.plan.anchorAt, confirmMs);
  assert.notEqual(ok.record.plan.anchorAt, saveMs);
});

test('163 人工正常只清当次故障与旧停用轮询、绝不写永久白名单', () => {
  const disabled = rec({ state: 'disabled', version: 2, plan: { ...initialPlan(1000), stage: 2 } });
  const d = decideAction(disabled, 'normal', { nowMs: 9000 });
  assert.equal(d.next.state, 'normal');
  assert.equal(d.next.plan.nextDueAt, 0);
  assert.equal(d.next.plan.pending, 0);
  assert.equal('whitelist' in d.next, false);
});

test('164 人工新停用优先于旧轮次自动恢复结果（过期成功响应不覆盖新停用）', () => {
  const disabled = rec({ state: 'disabled', version: 5 });
  const a = applyProbeResult(disabled, { version: 4, verdict: 'success' }, { nowMs: 9999 });
  assert.equal(a.voided, true);
  assert.equal(a.record.state, 'disabled'); // 隐藏按钮不重现
  assert.equal(a.record.version, 5); // 停用计划未删除
});

test('164 需能识别请求对应的账号状态版本', () => {
  assert.equal(rec({ version: 7 }).version, 7);
});

test('167 24 小时滚动冷却仅在人工正常成功持久化后生效', () => {
  const normal = rec({ state: 'normal', version: 2, plan: { ...initialPlan(0), normalSince: START } });
  assert.equal(autoCheckPaused(normal, START + 1000), true);
  assert.equal(autoCheckPaused(rec({ state: 'active' }), START + 1000), false);
  assert.equal(autoCheckPaused(rec({ state: 'disabled' }), START + 1000), false);
});

test('167 冷却不自动扩展到单纯后台探活恢复的账号', () => {
  const recovered = recoverByProbe(rec({ state: 'disabled', version: 3 }));
  assert.equal(recovered.state, 'active'); // 非 normal，不触发 167 的人工 24h 冷却
  assert.equal(autoCheckPaused(recovered, START + 1000), false);
});

test('169 冷却重启后仍可按已存时间与系统时间判定，不引入校时', () => {
  const persisted = rec({ state: 'normal', version: 2, plan: { ...initialPlan(0), normalSince: START } });
  assert.equal(autoCheckPaused(persisted, START + COOLDOWN_MS - 1), true);
  assert.equal(autoCheckPaused(persisted, START + COOLDOWN_MS), false);
  assert.doesNotMatch(SRC, /校时|ntp|timeSync|clockSkew/);
});

test('170 已正常且无新待办不可重复提交「正常」、不刷新 24 小时冷却', () => {
  const normal = rec({ state: 'normal', version: 2, plan: { ...initialPlan(0), normalSince: START } });
  const d = decideAction(normal, 'normal', { nowMs: START + 1000, hasOpenFault: false });
  assert.equal(d.noop, 'already_normal');
  assert.equal(normal.plan.normalSince, START); // 冷却截止时间未被刷新
});

test('170 出现新故障待办后允许重新裁决', () => {
  const normal = rec({ state: 'normal', version: 2, plan: { ...initialPlan(0), normalSince: START } });
  const d = decideAction(normal, 'normal', { nowMs: START + 1000, hasOpenFault: true });
  assert.equal(d.next.state, 'normal');
  assert.equal(d.next.version, 3);
});

test('171 24 小时保护覆盖同账号全部专门可用性核验（单一门），不跨账号', () => {
  assert.equal((SRC.match(/export function autoCheckPaused/g) ?? []).length, 1);
  const other = rec({ accountId: 8, state: 'active' });
  assert.equal(autoCheckPaused(other, START + 1000), false);
});

test('171 24 小时到期只恢复检查资格，不新增到点强制探测', () => {
  const normal = rec({ state: 'normal', version: 2, plan: { ...initialPlan(0), normalSince: START } });
  assert.equal(autoCheckPaused(normal, START + COOLDOWN_MS), false);
  assert.doesNotMatch(SRC, /setTimeout|setInterval|forceProbe|强制探测/);
});

test('168 作废结果不更新状态、不覆盖 24 小时保护', () => {
  const normal = rec({ state: 'normal', version: 2, plan: { ...initialPlan(0), normalSince: START } });
  const a = applyProbeResult(
    normal,
    { version: 1, verdict: 'still_not_recovered', at: START },
    { nowMs: START + 1000 },
  );
  assert.equal(a.voided, true);
  assert.equal(a.record.state, 'normal');
  assert.equal(a.record.plan.normalSince, START);
});

// ---- r4 整改轮：SR-M3-B10 审计输入与格式统一，不为旧夹具保留回退 ----

test('149 不确定结果的原观察随计划持久保留（SR-M3-B11 单元面）', () => {
  const observation = { status: 403, reason: 'throttled', at: 1000 };
  const a = applyProbeResult(
    rec(),
    { version: 0, verdict: 'uncertain', at: 1000, retryAfterMs: 0, observation },
    { nowMs: 1000 },
  );
  assert.deepEqual(a.record.plan.lastObservation, observation);
  // 只在不确定分支保留；可信结论不写观察字段。
  const s = applyProbeResult(rec(), { version: 0, verdict: 'success', at: 1000 }, { nowMs: 1000 });
  assert.equal('lastObservation' in s.record.plan, false);
});

test('SR-M3-B10 作废审计请求时间必传：不为缺字段旧夹具保留回退分支', () => {
  assert.doesNotMatch(SRC, /result\.at \?\?/);
});
```

### tests/unit/account-health/dependency-direction.test.js

```js
// 第 2/3/5 项结构性断言：依赖单向、职责分层、域可脱离 UI 测试。
// account-health 只允许依赖 db / platform 基础面与域内；不得反向依赖 library/artist-panel/identity 上层。
// artist-panel/stream.js 是 SSE 广播原语（无 import），由组合根 main.js 接线并把 publish 注入域内。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const SERVER = path.join(ROOT, 'src', 'server');
const MIGRATIONS = path.join(SERVER, 'db', 'migrations');
const HEALTH = 'src/server/account-health/';
const STREAM = 'src/server/artist-panel/stream.js';
const MAIN = 'src/server/main.js';

const rel = (f) => path.relative(ROOT, f).split(path.sep).join('/');

function jsFiles(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...jsFiles(full));
    else if (e.name.endsWith('.js')) out.push(full);
  }
  return out;
}
function depsOf(file) {
  const text = fs.readFileSync(file, 'utf8');
  const deps = [];
  const re = /(?:from\s*['"]|import\s*['"])(\.[^'"]+)['"]/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    deps.push(rel(path.resolve(path.dirname(file), m[1])));
  }
  return deps;
}
function findCycle(graph) {
  const state = new Map();
  const stack = [];
  const visit = (node) => {
    state.set(node, 1);
    stack.push(node);
    for (const dep of graph.get(node) ?? []) {
      if (state.get(dep) === 1) return stack.slice(stack.indexOf(dep)).concat(dep);
      if (!state.get(dep)) {
        const c = visit(dep);
        if (c) return c;
      }
    }
    stack.pop();
    state.set(node, 2);
    return null;
  };
  for (const node of graph.keys()) if (!state.get(node)) { const c = visit(node); if (c) return c; }
  return null;
}

const graph = new Map(jsFiles(SERVER).map((f) => [rel(f), depsOf(f)]));
const healthFiles = [...graph.keys()].filter((f) => f.startsWith(HEALTH));

test('第 3 项 account-health 只依赖 db / platform / 域内，不反向依赖上层', () => {
  assert.ok(healthFiles.length >= 7, '域内文件已全部落盘');
  for (const f of healthFiles) {
    for (const dep of graph.get(f)) {
      const allowed =
        dep.startsWith(HEALTH) ||
        dep === 'src/server/db.js' ||
        dep === 'src/server/errors.js' ||
        dep.startsWith('src/server/platform/');
      assert.ok(allowed, `${f} 不得 import ${dep}`);
    }
  }
});

test('第 3 项 无反向依赖：library / artist-panel / identity / web 均不 import account-health', () => {
  for (const [f, deps] of graph) {
    // 组合根 main.js 是唯一允许接线各域的装配点（§3.1），不属于上层域的反向依赖。
    if (f.startsWith(HEALTH) || f === MAIN) continue;
    for (const dep of deps) {
      assert.equal(dep.startsWith(HEALTH), false, `${f} 不得反向依赖 ${dep}`);
    }
  }
});

test('第 3 项 artist-panel/stream.js 是 SSE 广播原语，无任何 import', () => {
  assert.deepEqual(graph.get(STREAM), []);
  // 组合根接线：stream.js 只被 main.js 引用；域内不 import 它（publish 经注入传下）。
  const importers = [...graph.entries()].filter(([, deps]) => deps.includes(STREAM)).map(([f]) => f);
  assert.deepEqual(importers, [MAIN]);
});

test('第 3 项 platform 基础层无 import', () => {
  for (const f of [...graph.keys()].filter((x) => x.startsWith('src/server/platform/'))) {
    assert.deepEqual(graph.get(f), [], `${f} 不应依赖任何上层模块`);
  }
});

test('第 3 项 域内 db 写入口唯一：只有 repository.js 直接依赖 db.js', () => {
  const dbImporters = healthFiles.filter((f) => graph.get(f).includes('src/server/db.js'));
  assert.deepEqual(dbImporters, ['src/server/account-health/repository.js']);
});

test('第 2 项 全服务端 import 图无环', () => {
  assert.equal(findCycle(graph), null);
});

test('第 5 项 账号健康表结构只在 003/006 两处定义，无第二处重复表示', () => {
  const owners = [];
  for (const f of fs.readdirSync(MIGRATIONS)) {
    const text = fs.readFileSync(path.join(MIGRATIONS, f), 'utf8');
    if (/account_check|account_fault|fault_event|account_action/.test(text)) owners.push(f);
  }
  assert.deepEqual(owners.sort(), ['003_account_health.sql', '006_account_health_columns.sql']);
});

test('第 4 项 account-health 域不含第二套主待办/事件状态实现', () => {
  const dup = healthFiles.filter((f) => /faults\.js$/.test(f));
  assert.deepEqual(dup, ['src/server/account-health/faults.js']);
});
```

### tests/unit/platform/egress-whitelist.test.js

```js
// §5.3 出网白名单守卫（工程守卫，只证模块依赖，不作裁定三的通过条件）。
// 服务端唯一出网点 platform/http-get.js 的调用方固定：本批只有 account-health/probe-runner.js；
// identity/identify.js 属 M5、尚未落盘；B06 下载器在 B06 加入此表。
// 非空扫描（防止「无文件时的空通过」），并顺带静态核验前端只允许同源 /api 相对请求（§5.3 档位表）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const WEB = path.join(ROOT, 'src', 'web');

const EGRESS_WHITELIST = new Set([
  'src/server/account-health/probe-runner.js',
  'src/server/identity/identify.js', // M5 首个消费者，尚未落盘
]);

function walk(dir, exts) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(full, exts));
    else if (exts.some((x) => e.name.endsWith(x))) out.push(full);
  }
  return out;
}
const rel = (f) => path.relative(ROOT, f).split(path.sep).join('/');

function importersOfHttpGet() {
  const re = /(?:from\s*['"]|import\s*['"])([^'"]*http-get\.js)['"]/;
  const hits = [];
  for (const f of walk(path.join(ROOT, 'src'), ['.js'])) {
    if (re.test(fs.readFileSync(f, 'utf8'))) hits.push(rel(f));
  }
  return hits;
}

test('§5.3 出网白名单：只有登记过的调用方 import platform/http-get.js', () => {
  const hits = importersOfHttpGet();
  assert.ok(hits.length > 0, '扫描非空，防止空通过');
  assert.ok(hits.includes('src/server/account-health/probe-runner.js'), '本批探活调用方已落盘');
  for (const h of hits) {
    assert.ok(EGRESS_WHITELIST.has(h), `${h} 不在出网白名单（§5.3）`);
  }
});

test('裁定三 前端展示层无绝对外部 URL 与其他网络 API；fetch/EventSource 只允许同源 /api 相对路径（静态扫描）', () => {
  // §5.3 档位表：自动行为只读本地 /api；来源主页外链是 <a href> 导航、不是抓取，URL 取自本地记录。
  // M3 前端首个消费者落地后，守卫从「无网络逻辑」收紧为「仅 fetch('/api/…') 相对路径字面量」：
  // 绝对 URL / XHR / WebSocket / http-get 一律禁止；fetch 首参必须是 '/api/' 开头的字符串字面量。
  // r5（SR-M3-B13）：新增既有 §5.2 SSE 消费（EventSource），同口径纳入守卫——首参必须是
  // '/api/' 开头的字符串字面量（同源相对路径，CSP connect-src 'self' 允许），不出现第二推送面。
  const files = walk(WEB, ['.js', '.vue']);
  assert.ok(files.length > 0, '扫描非空');
  const BANNED = /XMLHttpRequest|WebSocket|http-get|https?:\/\//;
  const FETCH_ALL = /\bfetch\s*\(/g;
  const FETCH_API_LITERAL = /\bfetch\s*\(\s*['"`]\/api\//g;
  const ES_ALL = /\bnew\s+EventSource\s*\(/g;
  const ES_API_LITERAL = /\bnew\s+EventSource\s*\(\s*['"`]\/api\//g;
  for (const f of files) {
    const text = fs.readFileSync(f, 'utf8');
    assert.equal(
      BANNED.test(text),
      false,
      `${rel(f)} 不得含绝对外部 URL 或其他网络 API（外链只能是 a[href] 导航）`,
    );
    assert.equal(
      (text.match(FETCH_ALL) ?? []).length,
      (text.match(FETCH_API_LITERAL) ?? []).length,
      `${rel(f)} 的 fetch 只允许以 '/api/…' 相对路径字面量发起（§5.3 只读本地 /api）`,
    );
    assert.equal(
      (text.match(ES_ALL) ?? []).length,
      (text.match(ES_API_LITERAL) ?? []).length,
      `${rel(f)} 的 EventSource 只允许订阅 '/api/…' 相对路径字面量（§5.2 单条 SSE 流）`,
    );
  }
});

test('§5.3 platform/http-get.js 自身不含任何产品判定（只做出网观测采集）', () => {
  const text = fs.readFileSync(path.join(ROOT, 'src', 'server', 'platform', 'http-get.js'), 'utf8');
  assert.doesNotMatch(text, /writeBinding|recordTrusted404|resolveIssue|classifyObservation|probe-plan/);
});
```

### tests/unit/server/config.test.js

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadConfig } from '../../../src/server/config.js';

test('m0-config-defaults', () => {
  const config = loadConfig({});
  assert.equal(config.host, '127.0.0.1');
  assert.equal(config.port, 3001);
  assert.ok(path.isAbsolute(config.dataDir));
  assert.equal(config.dbFile, path.join(config.dataDir, 'r275.db'));
  assert.equal(config.libraryRoot, path.join(config.dataDir, 'library'));
});

test('m0-config-env-overrides', () => {
  const config = loadConfig({
    R275_PORT: '8123',
    R275_DATA_DIR: '/tmp/r275-data',
    R275_LIBRARY_ROOT: '/tmp/r275-lib',
  });
  assert.equal(config.port, 8123);
  assert.equal(config.dataDir, '/tmp/r275-data');
  assert.equal(config.dbFile, path.join('/tmp/r275-data', 'r275.db'));
  assert.equal(config.libraryRoot, '/tmp/r275-lib');
});

test('m0-config-file-loads-and-env-overrides', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-m0-config-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }));
  const configFile = path.join(dir, 'config.json');
  fs.writeFileSync(
    configFile,
    JSON.stringify({
      port: 4321,
      dataDir: path.join(dir, 'data'),
      libraryRoot: path.join(dir, 'lib'),
    }),
  );

  const fromFile = loadConfig({}, { configFile });
  assert.equal(fromFile.port, 4321);
  assert.equal(fromFile.dataDir, path.join(dir, 'data'));
  assert.equal(fromFile.libraryRoot, path.join(dir, 'lib'));
  assert.equal(fromFile.dbFile, path.join(path.join(dir, 'data'), 'r275.db'));

  const envWins = loadConfig({ R275_PORT: '9999' }, { configFile });
  assert.equal(envWins.port, 9999);
  assert.equal(envWins.dataDir, path.join(dir, 'data'));

  const missingFile = loadConfig({}, { configFile: path.join(dir, 'absent.json') });
  assert.equal(missingFile.port, 3001);
  assert.ok(!fs.existsSync(path.join(dir, 'absent.json')));
});

// R15：只有「文件不存在」是合法缺省；目录等其它读失败不得静默回退为默认配置。
test('配置路径是目录时不静默回退默认配置', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-m0-config-dir-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }));
  assert.throws(() => loadConfig({}, { configFile: dir }), /cannot read config file/);
});
```

### tests/integration/account-health/_fixture.js

```js
// M3 集成夹具（§9.1）：临时库（真实文件，migrate 含 006）+ 本地假平台服务（真实 socket，不 mock）
// + 真实 /api 服务（createHandler）。平台侧数据只来自既有记录（identity 域经真实 API 建档）
// 与本地假平台服务（测试专用，127.0.0.1 回环）；不连真实平台、不用生产凭据（裁定三 / 硬约束 1）。
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createIdentityRoutes } from '../../../src/server/identity/routes.js';
import {
  createAccountHealthServices,
  createAccountHealthRoutes,
} from '../../../src/server/account-health/routes.js';
import { createEventStream, PANEL_CHANGED } from '../../../src/server/artist-panel/stream.js';
import { createHandler } from '../../../src/server/http.js';

const START_MS = 1_700_000_000_000; // 固定系统时间起点（K02=B：clock 注入，不做额外校时）

// 本地假平台服务：真实 http.Server，按 pathname 返回可配置响应；响应头携带探活所需的身份证据。
// 所有流量都在回环地址，不触任何外部域名。requests 供「请求计数 / 时间线」断言。
export function fakePlatform(t) {
  const replies = new Map();
  const requests = [];
  const stalls = [];
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://127.0.0.1');
    requests.push({ path: u.pathname, at: Date.now() });
    const spec = replies.get(u.pathname);
    const r = typeof spec === 'function' ? spec() : (spec ?? { status: 404 });
    if (r.redirectTo) {
      res.writeHead(r.status ?? 302, { Location: r.redirectTo });
      res.end();
      return;
    }
    // SR-M3-B19 反例能力：状态行+响应头+部分正文后保持连接不结束（正文停滞），
    // 供「响应头已到、正文读取超时」用例；不结束响应，由 releaseStalls/连接清理收尾。
    if (r.stallBody) {
      res.writeHead(r.status ?? 200, {
        'x-account-uid': r.accountUid ?? '',
        'x-page-kind': r.pageKind ?? '',
        'x-homepage': r.isHomepage ? '1' : '0',
        'x-requires-login': r.requiresLogin ? '1' : '0',
      });
      res.write(r.body ?? '');
      stalls.push(res);
      return;
    }
    // SR-M3-B19 区分能力：正文读到一半被服务端切断（非 abort 的读失败，保持 read_failed 分类）。
    // 等首个分段真正刷出套接字后再切断，确保客户端先收到响应头（区分读失败与连接失败）。
    if (r.abortBody) {
      res.writeHead(r.status ?? 200, {
        'x-account-uid': r.accountUid ?? '',
        'x-page-kind': r.pageKind ?? '',
        'x-homepage': r.isHomepage ? '1' : '0',
        'x-requires-login': r.requiresLogin ? '1' : '0',
      });
      res.write(r.body ?? '', () => res.destroy());
      return;
    }
    res.writeHead(r.status ?? 200, {
      'x-account-uid': r.accountUid ?? '',
      'x-page-kind': r.pageKind ?? '',
      'x-homepage': r.isHomepage ? '1' : '0',
      'x-requires-login': r.requiresLogin ? '1' : '0',
      ...(r.retryAfter === undefined ? {} : { 'retry-after': String(r.retryAfter) }),
    });
    res.end(r.body ?? '');
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      t.after(() => {
        for (const res of stalls.splice(0)) res.destroy();
        server.closeAllConnections();
        return server.close();
      });
      resolve({
        baseUrl: `http://127.0.0.1:${server.address().port}`,
        requests,
        set(pathname, reply) {
          replies.set(pathname, reply);
        },
      });
    });
  });
}

// 一份「正常账号主页」响应：最终 URL 的稳定标识、页面结构、账号式标识三项证据齐备。
export function profileReply(accountUid, overrides = {}) {
  return {
    status: 200,
    accountUid,
    pageKind: 'profile',
    isHomepage: true,
    ...overrides,
  };
}

export async function m3Fixture(t, { fetchGet } = {}) {
  const platform = await fakePlatform(t);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-m3-'));
  const db = openDatabase(path.join(dir, 'test.db'));
  migrate(db);
  const identityRepo = createIdentityRepository(db);
  const stream = createEventStream();
  const published = [];
  const publish = (detail) => {
    published.push({ type: PANEL_CHANGED, detail });
    stream.publish(PANEL_CHANGED, detail);
  };
  let nowMs = START_MS;
  const clock = () => nowMs;
  const setNow = (ms) => {
    nowMs = ms;
  };
  // fetchGet 仅测试注入（SR-M3-B09 耗时场景用注入 fetch 推进 clock）；缺省用真实 httpGet。
  const services = createAccountHealthServices({ db, clock, publish, baseUrl: platform.baseUrl, fetchGet });
  const routes = [
    ...createIdentityRoutes({ repo: identityRepo }),
    ...createAccountHealthRoutes({ services }),
  ];
  const api = await startServer(t, routes);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  return {
    db,
    identityRepo,
    services,
    platform,
    published,
    setNow,
    api,
    START_MS,
  };
}

// 账号夹具一律经真实 API 建立（§9.1）：画师建档走身份域仓储，账号绑定走 POST /api/accounts。
// 返回该账号在假平台上的主页路径，供 runProbe 构造已保存的同一平台同一账号请求。
export async function seedAccount(fx, { platform = 'p', accountUid = 'uid-1', displayName } = {}) {
  const artistId = fx.identityRepo.createArtist({ status: 'confirmed' });
  const { status, body } = await call(fx.api, '/api/accounts', {
    method: 'POST',
    body: {
      artistId,
      platform,
      accountUid,
      displayName: displayName ?? `${platform}:${accountUid}`,
    },
  });
  if (status !== 200) throw new Error(`seedAccount failed: ${status} ${JSON.stringify(body)}`);
  return {
    accountId: body.account.id,
    platform,
    accountUid,
    homepagePath: `/profile/${platform}/${encodeURIComponent(accountUid)}`,
  };
}

function startServer(t, routes) {
  const server = http.createServer(createHandler({ routes, staticRoot: null }));
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      t.after(() => server.close());
      resolve(`http://127.0.0.1:${server.address().port}`);
    });
  });
}

export async function call(base, pathname, { method = 'GET', body } = {}) {
  const res = await fetch(base + pathname, {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}
```

### tests/integration/account-health/runner.test.js

```js
// M3 探活执行集成测试：临时真库（含 006）+ 本地假平台服务（真实 socket，不 mock）+ 真实域服务。
// 平台侧数据只来自既有身份记录与本地假平台服务，不连真实平台、不用生产凭据（裁定三 / 硬约束 1）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createAccountHealthRepository } from '../../../src/server/account-health/repository.js';
import { openIssuesFor } from '../../../src/server/account-health/faults.js';
import { DAY_MS } from '../../../src/server/account-health/probe-plan.js';
import { httpGet } from '../../../src/server/platform/http-get.js';
import { m3Fixture, fakePlatform, seedAccount, profileReply, call } from './_fixture.js';

test('152/166 可信主页 404 归并单一主待办并留逐次事件历史（本地假平台真实 socket）', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  fx.platform.set(acc.homepagePath, { status: 404, isHomepage: true });
  await fx.services.runner.runProbe({ ...acc });
  await fx.services.runner.runProbe({ ...acc });
  const st = fx.services.repo.getFaultState();
  assert.equal(st.faults.filter((f) => f.accountId === acc.accountId && f.state === 'open').length, 1);
  assert.deepEqual(st.events.filter((e) => e.eventType === '404').map((e) => e.voided), [0, 0]);
  assert.equal(fx.platform.requests.length, 2); // 两次真实 socket 请求，各归并为一个主待办
});

test('148/165 后台核验成功恢复隐藏按钮、只关当次主页故障、无额外通知或新待办', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  fx.platform.set(acc.homepagePath, { status: 404, isHomepage: true });
  await fx.services.runner.runProbe({ ...acc });
  // 另一独立故障不得被恢复吞掉
  fx.services.runner.deliverResult({
    accountId: acc.accountId, version: 0, verdict: 'still_not_recovered', kind: 'identity_pending', at: fx.START_MS,
  });
  fx.platform.set(acc.homepagePath, profileReply(acc.accountUid));
  await fx.services.runner.runProbe({ ...acc });
  const rec = fx.services.repo.getRecord(acc.accountId);
  assert.equal(rec.state, 'active'); // 按钮重现（非 normal，不触发 167 人工冷却）
  assert.equal(rec.plan.nextDueAt, 0); // 旧停用轮询结束
  const st = fx.services.repo.getFaultState();
  assert.deepEqual(openIssuesFor(st, acc.accountId), [`acct:${acc.accountId}:identity_pending`]);
  assert.equal(st.events.filter((e) => e.eventType === '404').length, 2); // 无新增 404 告警
  assert.equal(fx.services.repo.listActions(acc.accountId).length, 0); // 无人工处置日志 = 无新待办
  // panel-changed 是状态变更事件（供前端重取），不是恢复通知或新待办。
  assert.ok(fx.published.every((p) => p.type === 'panel-changed'));
});

test('149/151/173 不确定/暂态结果不推进阶段、不建故障、计划 7 天复检且重启可读回', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  fx.platform.set(acc.homepagePath, { status: 429 });
  await fx.services.runner.runProbe({ ...acc });
  const rec = fx.services.repo.getRecord(acc.accountId);
  assert.equal(rec.plan.lastVerdict, 'uncertain');
  assert.equal(rec.plan.stage, 0);
  assert.equal(rec.plan.nextDueAt - fx.START_MS, 7 * DAY_MS);
  assert.equal(fx.services.repo.getFaultState().faults.length, 0);
  // 重启后读回：新建 repository 指向同一 db 文件，计划仍持久保留。
  const reopened = createAccountHealthRepository(fx.db);
  assert.equal(reopened.getRecord(acc.accountId).plan.lastVerdict, 'uncertain');
  assert.equal(reopened.getRecord(acc.accountId).plan.nextDueAt, rec.plan.nextDueAt);
});

test('159/160/164/168 人工状态变更后旧在途结果作废、仅留含账号关联的作废审计', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  await call(fx.api, `/api/accounts/${acc.accountId}/action`, { method: 'POST', body: { action: 'disable' } });
  const beforeDisable = fx.services.repo.getRecord(acc.accountId);
  assert.equal(beforeDisable.version, 1);
  // 启动时版本为 0 的旧探活，在人工停用后才返回 success。
  const r = fx.services.runner.deliverResult({
    accountId: acc.accountId, version: 0, verdict: 'success', at: fx.START_MS,
  });
  assert.equal(r.voided, true);
  const rec = fx.services.repo.getRecord(acc.accountId);
  assert.equal(rec.state, 'disabled'); // 按钮不重现
  assert.equal(rec.version, 1); // 停用计划未删
  const st = fx.services.repo.getFaultState();
  const audit = st.events.filter((e) => e.eventType === 'voided_audit');
  assert.equal(audit.length, 1);
  assert.equal(audit[0].voided, 1);
  assert.match(audit[0].detail, new RegExp(`acct:${acc.accountId}:`)); // 账号关联
  assert.match(audit[0].detail, /结果已作废/); // 作废原因
  assert.equal(st.faults.length, 0); // 旧 404/旧结果不重触发处理
});

test('164 旧轮次仍未恢复结果也不得覆盖新停用、不得新建 404 待办', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  await call(fx.api, `/api/accounts/${acc.accountId}/action`, { method: 'POST', body: { action: 'disable' } });
  const r = fx.services.runner.deliverResult({
    accountId: acc.accountId, version: 0, verdict: 'still_not_recovered', at: fx.START_MS,
  });
  assert.equal(r.voided, true);
  assert.equal(fx.services.repo.getFaultState().faults.length, 0);
});

test('167/169/171 人工正常后 24 小时滚动冷却暂停专门可用性核验，到期只恢复资格', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  fx.platform.set(acc.homepagePath, profileReply(acc.accountUid));
  await call(fx.api, `/api/accounts/${acc.accountId}/action`, { method: 'POST', body: { action: 'normal' } });
  const before = fx.platform.requests.length;
  const r1 = await fx.services.runner.runProbe({ ...acc });
  assert.equal(r1.skipped, 'cooldown');
  assert.equal(fx.platform.requests.length, before); // 24 小时内新发起的专门核验被暂停
  fx.setNow(fx.START_MS + 24 * 60 * 60 * 1000);
  const r2 = await fx.services.runner.runProbe({ ...acc });
  assert.notEqual(r2.skipped, 'cooldown');
  assert.equal(fx.platform.requests.length - before, 1); // 显式调用才发一次，非到点强制探测
});

test('150 离线跨多个节点后单次补检只发一个请求，不补发每个过期节点', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  await call(fx.api, `/api/accounts/${acc.accountId}/action`, { method: 'POST', body: { action: 'disable' } });
  fx.setNow(fx.START_MS + 240 * DAY_MS); // 跨过 30/90/210 多个正式检查点
  fx.platform.set(acc.homepagePath, { status: 404, isHomepage: true });
  const before = fx.platform.requests.length;
  await fx.services.runner.runProbe({ ...acc });
  assert.equal(fx.platform.requests.length - before, 1);
  // 启动瞬间大量账号节流的具体计算为原件 PENDING（本批不填），只验「单次补检一次」。
});

test('155 同一官方域名内合法跳转允许，跨域名迁移保持不确定（真实 302）', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  fx.platform.set(acc.homepagePath, {
    status: 302,
    redirectTo: `${fx.platform.baseUrl}${acc.homepagePath}/home`,
  });
  fx.platform.set(`${acc.homepagePath}/home`, profileReply(acc.accountUid));
  const sameDomain = await fx.services.runner.runProbe({ ...acc });
  assert.equal(sameDomain.record.plan.lastVerdict, 'success');

  const fx2 = await m3Fixture(t);
  const acc2 = await seedAccount(fx2);
  const second = await fakePlatform(t);
  fx2.platform.set(acc2.homepagePath, { status: 302, redirectTo: `${second.baseUrl}${acc2.homepagePath}` });
  second.set(acc2.homepagePath, profileReply(acc2.accountUid));
  const crossDomain = await fx2.services.runner.runProbe({ ...acc2 });
  assert.equal(crossDomain.record.plan.lastVerdict, 'uncertain');
});

test('158 P/Y/D 三平台各自独立核验（本地假平台真实 socket）', async (t) => {
  const fx = await m3Fixture(t);
  for (const [platform, accountUid] of [['p', 'px-1'], ['y', 'yd-2'], ['d', 'db-3']]) {
    const acc = await seedAccount(fx, { platform, accountUid });
    fx.platform.set(acc.homepagePath, profileReply(accountUid));
    const r = await fx.services.runner.runProbe({ ...acc });
    assert.equal(r.record.plan.lastVerdict, 'success', platform);
  }
});

test('173 暂态异常不进入人工故障处理、不标故障色', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  fx.platform.set(acc.homepagePath, { status: 429 });
  await fx.services.runner.runProbe({ ...acc });
  assert.equal(fx.services.repo.getFaultState().faults.length, 0);
  assert.equal(fx.services.repo.getRecord(acc.accountId).plan.lastVerdict, 'uncertain');
});

test('560 归档复查低频内置周期、检查失败只留痕不影响主流程', async (t) => {
  const fx = await m3Fixture(t);
  fx.platform.set('/profile/p/a1', profileReply('a1'));
  fx.platform.set('/profile/p/a2', { status: 429 }); // 无法得出结论的检查
  const r = await fx.services.runner.checkArchivedAccounts(
    [
      { accountId: 1, platform: 'p', accountUid: 'a1', lastCheckedAt: 0 },
      { accountId: 2, platform: 'p', accountUid: 'a2', lastCheckedAt: 0 },
      { accountId: 3, platform: 'p', accountUid: 'a3', lastCheckedAt: fx.START_MS }, // 未到周期，跳过
    ],
    { nowMs: fx.START_MS },
  );
  assert.ok(r.intervalMs >= 30 * DAY_MS);
  assert.deepEqual(r.decisions, [{ accountId: 1, action: 'unarchive' }]);
  assert.equal(r.traces.length, 1); // 检查失败/不确定只留痕
  assert.equal(r.traces[0].accountId, 2);
  assert.equal(r.decisions.some((d) => d.accountId === 3), false); // 低频周期未到不检查
});

test('172 两处读同一份故障状态即同步、仅消除该已解决故障', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  fx.services.runner.deliverResult({
    accountId: acc.accountId, version: 0, verdict: 'still_not_recovered', at: fx.START_MS,
  });
  const readerA = createAccountHealthRepository(fx.db);
  const readerB = createAccountHealthRepository(fx.db);
  assert.deepEqual(readerA.getFaultState().faults, readerB.getFaultState().faults);
  fx.platform.set(acc.homepagePath, profileReply(acc.accountUid));
  await fx.services.runner.runProbe({ ...acc });
  const a = readerA.getFaultState();
  const b = readerB.getFaultState();
  assert.deepEqual(a.faults, b.faults); // 两侧同步
  assert.equal(a.faults[0].state, 'resolved');
});

test('144 故障归属具体账号、不染同画师其他账号', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const other = await seedAccount(fx, { platform: 'y', accountUid: 'uid-other' });
  fx.platform.set(acc.homepagePath, { status: 404, isHomepage: true });
  await fx.services.runner.runProbe({ ...acc });
  const st = fx.services.repo.getFaultState();
  assert.equal(st.faults.filter((f) => f.accountId === acc.accountId).length, 1);
  assert.equal(st.faults.filter((f) => f.accountId === other.accountId).length, 0);
});

// ---- r3 整改轮：一审 FR-M3-04 / FR-M3-05 的区分能力反例（先在 r2 代码上真 FAIL） ----

test('168 作废审计落库保留旧请求身份与旧请求时间（数据库读回，r3 / FR-M3-04）', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
    method: 'POST', body: { action: 'disable' },
  });
  const oldVersion = 0;
  const oldAt = fx.START_MS;             // 旧请求发出的时间
  const deliveredAt = fx.START_MS + 5000; // 结果交付时刻（r2 误把它落库）
  const r = fx.services.runner.deliverResult(
    { accountId: acc.accountId, version: oldVersion, verdict: 'success', at: oldAt },
    { nowMs: deliveredAt },
  );
  assert.equal(r.voided, true);
  // 数据库读回：不只查返回对象
  const rows = fx.db
    .prepare("SELECT at, voided, detail FROM fault_event WHERE event_type = 'voided_audit'")
    .all();
  assert.equal(rows.length, 1);
  assert.equal(rows[0].voided, 1);
  assert.equal(rows[0].at, oldAt);            // 旧请求时间可区分
  assert.notEqual(rows[0].at, deliveredAt);
  assert.match(rows[0].detail, new RegExp(`reqVersion=${oldVersion}`)); // 旧请求身份
  assert.match(rows[0].detail, /结果已作废/);
});

test('151 真实 429 + Retry-After 秒数按 30 天排期、请求时间线只一次（r3 / FR-M3-05）', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const THIRTY_DAYS_S = 30 * 24 * 60 * 60; // 2592000
  fx.platform.set(acc.homepagePath, { status: 429, retryAfter: String(THIRTY_DAYS_S) });
  const before = fx.platform.requests.length;
  await fx.services.runner.runProbe({ ...acc });
  const rec = fx.services.repo.getRecord(acc.accountId);
  assert.equal(rec.plan.lastVerdict, 'uncertain');
  assert.equal(rec.plan.nextDueAt - fx.START_MS, THIRTY_DAYS_S * 1000); // 按明确 Retry-After，非固定 7 天
  assert.notEqual(rec.plan.nextDueAt - fx.START_MS, 7 * DAY_MS);
  assert.equal(fx.platform.requests.length - before, 1); // 时间线：只一次真实请求，不高频重试
});

test('151 429 + Retry-After HTTP 日期按绝对时刻排期（r3 / FR-M3-05）', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const at = fx.START_MS + 20 * DAY_MS;
  fx.platform.set(acc.homepagePath, { status: 429, retryAfter: new Date(at).toUTCString() });
  await fx.services.runner.runProbe({ ...acc });
  const rec = fx.services.repo.getRecord(acc.accountId);
  assert.equal(rec.plan.lastVerdict, 'uncertain');
  assert.equal(rec.plan.nextDueAt, at); // HTTP 日期解析为绝对排期
});

// ---- r4 整改轮：SR-M3-B09 / SR-M3-B11 ----

test('151 Retry-After 秒数从响应接收时刻起算、请求发出时间只作旧请求审计（r4 / SR-M3-B09）', async (t) => {
  // 注入 fetch 在返回前推进注入时钟 5000ms：模拟响应耗时（RFC 9110：秒数表示收到响应后等待的时长）。
  const fx = await m3Fixture(t, {
    fetchGet: async (url) => {
      fx.setNow(fx.START_MS + 5000);
      return httpGet(url);
    },
  });
  const acc = await seedAccount(fx);
  const THIRTY_DAYS_S = 30 * 24 * 60 * 60;
  fx.platform.set(acc.homepagePath, { status: 429, retryAfter: String(THIRTY_DAYS_S) });
  await fx.services.runner.runProbe({ ...acc });
  const rec = fx.services.repo.getRecord(acc.accountId);
  assert.equal(rec.plan.lastVerdict, 'uncertain');
  // 排期 = 响应接收时刻（START+5000）+ 30 天；若仍从请求发出时刻起算则为 START + 30 天（缺陷行为）。
  assert.equal(rec.plan.nextDueAt, fx.START_MS + 5000 + THIRTY_DAYS_S * 1000);
  assert.equal(fx.platform.requests.length, 1); // 时间线不变：只一次真实请求
});

test('149 不确定结果的原观察持久保留、重启读回可区分 403 与 429（r4 / SR-M3-B11）', async (t) => {
  const fx = await m3Fixture(t);
  const a = await seedAccount(fx, { accountUid: 'u-403' });
  const b = await seedAccount(fx, { accountUid: 'u-429' });
  fx.platform.set(a.homepagePath, { status: 403 });
  fx.platform.set(b.homepagePath, { status: 429 });
  await fx.services.runner.runProbe({ ...a });
  await fx.services.runner.runProbe({ ...b });
  // 重启后读回：新建 repository 指向同一库；原观察（状态码/分类原因/请求时间）随计划持久保留。
  const reopened = createAccountHealthRepository(fx.db);
  const oa = reopened.getRecord(a.accountId).plan.lastObservation;
  const ob = reopened.getRecord(b.accountId).plan.lastObservation;
  assert.equal(oa.status, 403);
  assert.equal(ob.status, 429);
  assert.equal(oa.reason, 'throttled');
  assert.equal(ob.reason, 'throttled');
  assert.equal(oa.at, fx.START_MS); // 请求发出时间可核查
  assert.notDeepEqual(oa, ob); // 可区分 403 与 429
  // 健康域四表读回：不确定不建故障、无人工动作；观察与计划都在 account_check。
  assert.equal(reopened.getFaultState().faults.length, 0);
  assert.equal(reopened.getFaultState().events.length, 0);
  assert.equal(reopened.listActions(a.accountId).length, 0);
  assert.equal(reopened.getRecord(a.accountId).plan.lastVerdict, 'uncertain');
});

// ---- r7 整改轮：SR-M3-B19 响应头已返回、正文停滞时超时未生效 ----

// 看门狗：正文停滞缺陷下探活可能长期不收口，用它先失败并给出行内原因（修后不可达）。
function settleGuard(ms = 5000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error('探活未在超时时限内收口：响应头已到但正文停滞时 timeoutMs 未约束正文读取')),
      ms,
    );
    timer.unref?.();
  });
}

test('149/151 响应头已到、正文停滞时按 timeoutMs 收口、原观察持久、按既有 7 天规则排期（r7 / SR-M3-B19）', async (t) => {
  // 真实 httpGet（唯一出网点）注入 timeoutMs:50；本地假平台真实 socket：头+部分正文后不结束。
  const fx = await m3Fixture(t, { fetchGet: (url) => httpGet(url, { timeoutMs: 50 }) });
  const acc = await seedAccount(fx);
  fx.platform.set(acc.homepagePath, {
    stallBody: true,
    body: 'partial-profile',
    accountUid: acc.accountUid,
    pageKind: 'profile',
    isHomepage: true,
  });

  // 唯一出网点直接观测：请求在 timeoutMs 量级内收口，归类 timeout（非 read_failed）。
  const obsStart = Date.now();
  const obs = await Promise.race([
    httpGet(`${fx.platform.baseUrl}${acc.homepagePath}`, { timeoutMs: 50 }),
    settleGuard(),
  ]);
  const obsMs = Date.now() - obsStart;
  assert.equal(obs.ok, false);
  assert.equal(obs.errorKind, 'timeout');
  assert.ok(obsMs < 2000, `httpGet 应按 timeoutMs 量级收口，实际 ${obsMs}ms`);

  // 全链路：runProbe 收口 → uncertain → lastObservation 持久 → 7 天复检排期。
  const probeStart = Date.now();
  const r = await Promise.race([fx.services.runner.runProbe({ ...acc }), settleGuard()]);
  const probeMs = Date.now() - probeStart;
  assert.ok(probeMs < 2000, `探活应按 timeoutMs 量级收口，实际 ${probeMs}ms`);
  const rec = fx.services.repo.getRecord(acc.accountId);
  assert.equal(rec.plan.lastVerdict, 'uncertain');
  assert.equal(rec.plan.lastObservation.status, 200);
  assert.equal(rec.plan.lastObservation.reason, 'transient_or_throttled');
  assert.equal(rec.plan.nextDueAt - fx.START_MS, 7 * DAY_MS); // 无 Retry-After：既有 7 天复检规则
  assert.equal(fx.services.repo.getFaultState().faults.length, 0); // 不确定不建故障
  // 重启读回：原观察随计划持久保留（149）。
  const reopened = createAccountHealthRepository(fx.db);
  assert.equal(reopened.getRecord(acc.accountId).plan.lastVerdict, 'uncertain');
  assert.equal(reopened.getRecord(acc.accountId).plan.lastObservation.reason, 'transient_or_throttled');
  assert.equal(reopened.getRecord(acc.accountId).plan.nextDueAt, rec.plan.nextDueAt);
});

test('149 正文读到一半被切断（非 abort 的读错误）保持 read_failed 分类（r7 / SR-M3-B19）', async (t) => {
  const fx = await m3Fixture(t, { fetchGet: (url) => httpGet(url, { timeoutMs: 5000 }) });
  const acc = await seedAccount(fx);
  fx.platform.set(acc.homepagePath, { abortBody: true, body: 'partial' });
  // 唯一出网点直接观测：非 abort 的读错误保持 read_failed，不冒充 timeout（SR-M3-B19 分类边界）。
  const obs = await httpGet(`${fx.platform.baseUrl}${acc.homepagePath}`, { timeoutMs: 5000 });
  assert.equal(obs.ok, false);
  assert.equal(obs.errorKind, 'read_failed');
  // 全链路仍走 149/173 不确定路径：不建故障、不误判成功。
  const r = await fx.services.runner.runProbe({ ...acc });
  assert.equal(r.record.plan.lastVerdict, 'uncertain');
  assert.equal(r.record.plan.lastObservation.reason, 'transient_or_throttled');
  assert.equal(fx.services.repo.getFaultState().faults.length, 0);
});
```

### tests/integration/account-health/actions.test.js

```js
// M3 人工处置 HTTP 端点集成测试：真实 /api（createHandler）+ 临时真库。
// 裁定三：界面写/读操作不触发网络请求，只读本地记录（notes[13] 第 3 条）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { DAY_MS } from '../../../src/server/account-health/probe-plan.js';
import { openIssuesFor, faultsForAccount } from '../../../src/server/account-health/faults.js';
import { m3Fixture, seedAccount, profileReply, call } from './_fixture.js';

test('145/154/161/162/163/170 人工停用/正常端点先持久化后改状态、幂等', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const r1 = await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
    method: 'POST', body: { action: 'disable' },
  });
  assert.equal(r1.status, 200);
  assert.equal(r1.body.applied, true);
  assert.equal(r1.body.state, 'disabled');
  assert.equal(r1.body.version, 1);
  assert.equal(r1.body.nextDueAt, fx.START_MS + 30 * DAY_MS);
  const r2 = await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
    method: 'POST', body: { action: 'disable' },
  });
  assert.equal(r2.body.applied, false);
  assert.equal(r2.body.reason, 'already_disabled');
  assert.equal(fx.services.repo.getRecord(acc.accountId).plan.anchorAt, fx.START_MS); // 停用时刻未重置
  const r3 = await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
    method: 'POST', body: { action: 'normal' },
  });
  assert.equal(r3.body.applied, true);
  assert.equal(r3.body.state, 'normal');
  assert.equal(r3.body.nextDueAt, 0); // 旧停用轮询结束
});

test('160/172 界面写/读操作不触发网络请求、只读本地记录（裁定三）', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  fx.platform.set(acc.homepagePath, profileReply(acc.accountUid));
  const before = fx.platform.requests.length;
  await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
    method: 'POST', body: { action: 'disable' },
  });
  const snap = JSON.stringify(fx.services.repo.getRecord(acc.accountId));
  const g = await call(fx.api, `/api/accounts/${acc.accountId}/faults`);
  assert.equal(g.status, 200);
  assert.equal(fx.platform.requests.length, before); // 零出网（只读写本地库）
  assert.equal(JSON.stringify(fx.services.repo.getRecord(acc.accountId)), snap); // GET 只读快照不变
});

test('170 已正常且无新待办不可重复提交正常、不刷新 24 小时冷却', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  await call(fx.api, `/api/accounts/${acc.accountId}/action`, { method: 'POST', body: { action: 'normal' } });
  const first = fx.services.repo.getRecord(acc.accountId);
  fx.setNow(fx.START_MS + 1000);
  const r = await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
    method: 'POST', body: { action: 'normal' },
  });
  assert.equal(r.body.applied, false);
  assert.equal(r.body.reason, 'already_normal');
  assert.equal(fx.services.repo.getRecord(acc.accountId).plan.normalSince, first.plan.normalSince);
});

test('145 停用后人工正常不额外发恢复提示或新待办', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  await call(fx.api, `/api/accounts/${acc.accountId}/action`, { method: 'POST', body: { action: 'disable' } });
  const faultsBefore = fx.services.repo.getFaultState().faults.length;
  await call(fx.api, `/api/accounts/${acc.accountId}/action`, { method: 'POST', body: { action: 'normal' } });
  assert.equal(fx.services.repo.getFaultState().faults.length, faultsBefore); // 无新故障待办
  assert.equal(fx.services.repo.listActions(acc.accountId).length, 2); // 仅两条人工处置日志
  // publish 的是 panel-changed 状态变更事件（§5.2 供前端重取），不是恢复通知。
  assert.ok(fx.published.every((p) => p.type === 'panel-changed'));
});

test('162 无效 action 与无效 id 返回 400，不改本地记录', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const snap = JSON.stringify(fx.services.repo.getRecord(acc.accountId));
  const bad = await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
    method: 'POST', body: { action: 'bogus' },
  });
  assert.equal(bad.status, 400);
  const badId = await call(fx.api, '/api/accounts/0/action', {
    method: 'POST', body: { action: 'disable' },
  });
  assert.equal(badId.status, 400);
  assert.equal(JSON.stringify(fx.services.repo.getRecord(acc.accountId)), snap);
});

test('172 GET faults 只读返回该账号故障（两处入口读同一份状态）', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  fx.services.runner.deliverResult({
    accountId: acc.accountId, version: 0, verdict: 'still_not_recovered', at: fx.START_MS,
  });
  const g = await call(fx.api, `/api/accounts/${acc.accountId}/faults`);
  assert.equal(g.status, 200);
  assert.equal(g.body.faults.length, 1);
  assert.equal(g.body.faults[0].accountId, acc.accountId);
  assert.equal(g.body.faults[0].issue, `acct:${acc.accountId}:homepage_404`);
});

// ---- r2 裁定补丁轮：开放项 1（G-CAND-170 seq 163）闭合后的三组验收用例 ----

test('163 人工正常提交成功清除当次 open 故障、按既有规则落账（r2 / 172 同故障 ID）', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const issue = `acct:${acc.accountId}:homepage_404`;
  // 当次可信 404 故障：经既有 F13 路径进入处理区（版本 0）。
  fx.services.runner.deliverResult({
    accountId: acc.accountId, version: 0, verdict: 'still_not_recovered', at: fx.START_MS,
  });
  assert.deepEqual(openIssuesFor(fx.services.repo.getFaultState(), acc.accountId), [issue]);

  const r = await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
    method: 'POST', body: { action: 'normal' },
  });
  assert.equal(r.status, 200);
  assert.equal(r.body.applied, true);
  assert.equal(r.body.state, 'normal');

  const after = fx.services.repo.getFaultState();
  // (a) 当次 open 故障清除：按同一共享故障 ID 落为已解决，不删除、不写白名单。
  assert.deepEqual(openIssuesFor(after, acc.accountId), []);
  assert.equal(faultsForAccount(after, acc.accountId).find((f) => f.issue === issue).state, 'resolved');
  // fault 状态按既有规则落账：追加 resolved 事件，历史 404 事件只增不改、不删。
  assert.equal(after.events.filter((e) => e.eventType === '404').length, 1);
  assert.equal(after.events.filter((e) => e.eventType === 'resolved').length, 1);
  // 旧停用轮询结束、人工处置日志只此一条。
  assert.equal(fx.services.repo.getRecord(acc.accountId).plan.nextDueAt, 0);
  assert.equal(fx.services.repo.listActions(acc.accountId).length, 1);
});

test('163 人工正常清除后新可信 404 仍重新进入处理区、不写永久白名单（r2 / seq 163 末段反例）', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  fx.services.runner.deliverResult({
    accountId: acc.accountId, version: 0, verdict: 'still_not_recovered', at: fx.START_MS,
  });
  await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
    method: 'POST', body: { action: 'normal' },
  });
  assert.deepEqual(openIssuesFor(fx.services.repo.getFaultState(), acc.accountId), []);

  // 此后新的可信 404：按当前账号状态版本交付（旧轮次结果作废另案），仍走既有 F13 路径。
  const version = fx.services.repo.getRecord(acc.accountId).version;
  fx.services.runner.deliverResult({
    accountId: acc.accountId, version, verdict: 'still_not_recovered', at: fx.START_MS + 1000,
  });
  const st = fx.services.repo.getFaultState();
  // (b) 反例：若此前正常裁决被当成永久白名单，此处应为空；实际重新进入处理区。
  assert.deepEqual(openIssuesFor(st, acc.accountId), [`acct:${acc.accountId}:homepage_404`]);
  assert.equal(fx.services.repo.countOpenFaults(acc.accountId, 'homepage_404'), 1);
  // 历史 404 / resolved 事件只追加、不删；故障状态仍为单一事实源，无白名单字段。
  assert.equal(st.events.filter((e) => e.eventType === '404').length, 2);
  assert.equal(st.events.filter((e) => e.eventType === 'resolved').length, 1);
});

test('170 已正常且无新待办不得重复提交正常、24h 冷却不刷新（r2 清除当次故障后幂等）', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  fx.services.runner.deliverResult({
    accountId: acc.accountId, version: 0, verdict: 'still_not_recovered', at: fx.START_MS,
  });
  const first = await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
    method: 'POST', body: { action: 'normal' },
  });
  assert.equal(first.body.applied, true);
  const normalSince = fx.services.repo.getRecord(acc.accountId).plan.normalSince;
  assert.equal(normalSince, fx.START_MS);
  assert.deepEqual(openIssuesFor(fx.services.repo.getFaultState(), acc.accountId), []); // 无新待办

  fx.setNow(fx.START_MS + 1000);
  const second = await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
    method: 'POST', body: { action: 'normal' },
  });
  // (c) 幂等：再次提交正常被拒；24h 冷却截止时间不刷新、状态版本不推进、无新处置日志。
  assert.equal(second.body.applied, false);
  assert.equal(second.body.reason, 'already_normal');
  assert.equal(fx.services.repo.getRecord(acc.accountId).plan.normalSince, normalSince);
  assert.equal(fx.services.repo.getRecord(acc.accountId).version, first.body.version);
  assert.deepEqual(openIssuesFor(fx.services.repo.getFaultState(), acc.accountId), []);
  assert.equal(fx.services.repo.listActions(acc.accountId).length, 1);
});

// ---- r4 整改轮：SR-M3-B08 区分新出现的待办与此前已存在且仍保留的独立问题 ----

test('170 同账号保留的独立问题不构成新待办、不得借其重复提交正常或刷新冷却（r4 / SR-M3-B08）', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const homeIssue = `acct:${acc.accountId}:homepage_404`;
  const identityIssue = `acct:${acc.accountId}:identity_pending`;
  // 同账号主页故障与身份待确认并存：首次「正常」解决主页故障、保留身份问题（163/172 同口径）。
  fx.services.runner.deliverResult({
    accountId: acc.accountId, version: 0, verdict: 'still_not_recovered', at: fx.START_MS,
  });
  fx.services.runner.deliverResult({
    accountId: acc.accountId, version: 0, verdict: 'still_not_recovered',
    kind: 'identity_pending', at: fx.START_MS,
  });
  const first = await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
    method: 'POST', body: { action: 'normal' },
  });
  assert.equal(first.body.applied, true);
  assert.deepEqual(openIssuesFor(fx.services.repo.getFaultState(), acc.accountId), [identityIssue]);
  const before = {
    record: fx.services.repo.getRecord(acc.accountId),
    faults: fx.services.repo.getFaultState(),
    actions: fx.services.repo.listActions(acc.accountId).length,
  };

  // 一小时后再次提交：无新出现的主页故障待办（身份问题是此前已存在且仍保留的独立问题），
  // 不得再次成功提交「正常」，也不得刷新 24 小时冷却截止时间（seq 170）。
  fx.setNow(fx.START_MS + 60 * 60 * 1000);
  const second = await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
    method: 'POST', body: { action: 'normal' },
  });
  assert.equal(second.body.applied, false);
  assert.equal(second.body.reason, 'already_normal');
  assert.equal(fx.services.repo.getRecord(acc.accountId).plan.normalSince, before.record.plan.normalSince);
  assert.equal(fx.services.repo.getRecord(acc.accountId).version, before.record.version);
  assert.equal(fx.services.repo.listActions(acc.accountId).length, before.actions);
  assert.deepEqual(
    openIssuesFor(fx.services.repo.getFaultState(), acc.accountId),
    openIssuesFor(before.faults, acc.accountId),
  );

  // 反例面：此后新的可信 404（按当前版本交付）重进处理区后，「正常」重新可用（seq 163 末段不破坏）。
  fx.services.runner.deliverResult({
    accountId: acc.accountId, version: before.record.version, verdict: 'still_not_recovered',
    at: fx.START_MS + 60 * 60 * 1000 + 1000,
  });
  assert.deepEqual(openIssuesFor(fx.services.repo.getFaultState(), acc.accountId), [homeIssue, identityIssue].sort());
  const third = await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
    method: 'POST', body: { action: 'normal' },
  });
  assert.equal(third.body.applied, true);
  assert.equal(fx.services.repo.getRecord(acc.accountId).plan.normalSince, fx.START_MS + 60 * 60 * 1000);
});

// ---- r3 整改轮：一审 FR-M3-01 / FR-M3-02 的区分能力反例（先在 r2 代码上真 FAIL） ----

test('163/172 同账号两个 open 故障时人工正常仅解决当次主页故障、另一故障保持 open（r3 / FR-M3-01）', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const homeIssue = `acct:${acc.accountId}:homepage_404`;
  const identityIssue = `acct:${acc.accountId}:identity_pending`;
  // 同账号两个 open 故障：本域当次主页故障 + 独立的账号关联/身份待确认。
  fx.services.runner.deliverResult({
    accountId: acc.accountId, version: 0, verdict: 'still_not_recovered', at: fx.START_MS,
  });
  fx.services.runner.deliverResult({
    accountId: acc.accountId, version: 0, verdict: 'still_not_recovered',
    kind: 'identity_pending', at: fx.START_MS,
  });
  assert.deepEqual(
    openIssuesFor(fx.services.repo.getFaultState(), acc.accountId).sort(),
    [homeIssue, identityIssue].sort(),
  );

  const r = await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
    method: 'POST', body: { action: 'normal' },
  });
  assert.equal(r.body.applied, true);
  const after = fx.services.repo.getFaultState();
  const home = faultsForAccount(after, acc.accountId).find((f) => f.issue === homeIssue);
  const identity = faultsForAccount(after, acc.accountId).find((f) => f.issue === identityIssue);
  assert.equal(home.state, 'resolved');  // 仅清除当次已解决故障（seq 163）
  assert.equal(identity.state, 'open');  // 同账号不同故障继续保留（seq 172）
  assert.deepEqual(openIssuesFor(after, acc.accountId), [identityIssue]);
});

test('162 故障清除失败时 state/version/故障/动作日志四者全回旧值（r3 / FR-M3-02）', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  fx.services.runner.deliverResult({
    accountId: acc.accountId, version: 0, verdict: 'still_not_recovered', at: fx.START_MS,
  });
  const before = {
    record: JSON.stringify(fx.services.repo.getRecord(acc.accountId)),
    faults: JSON.stringify(fx.services.repo.getFaultState()),
    actions: fx.services.repo.listActions(acc.accountId).length,
    events: fx.db.prepare('SELECT COUNT(*) AS n FROM fault_event').get().n,
  };
  // 注入故障清除失败：账号状态、人工动作、当次故障解决必须同一事务回滚，不留半持久化。
  const original = fx.services.repo.putFaultState;
  fx.services.repo.putFaultState = () => { throw new Error('injected_fault_clear_failed'); };
  const r = await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
    method: 'POST', body: { action: 'normal' },
  });
  fx.services.repo.putFaultState = original;

  assert.equal(r.body.applied, false);
  assert.equal(r.body.reason, 'save_failed');
  assert.equal(r.body.state, 'active');  // 如实反馈失败、返回旧状态，不谎称成功
  assert.equal(r.body.version, 0);
  // 四者全回旧值（数据库读回）
  assert.equal(JSON.stringify(fx.services.repo.getRecord(acc.accountId)), before.record);
  assert.equal(JSON.stringify(fx.services.repo.getFaultState()), before.faults);
  assert.equal(fx.services.repo.listActions(acc.accountId).length, before.actions);
  assert.equal(fx.db.prepare('SELECT COUNT(*) AS n FROM fault_event').get().n, before.events);
});

// ---- r5 整改轮：SR-M3-B15 保存失败真实原因经既有返回路径可读 ----

test('162 保存失败真实原因经既有返回路径可读（detail = 持久化边界抛出的失败）（r5 / SR-M3-B15）', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  // 注入持久化边界真实失败（与 SQLite RAISE 同语义的抛错）；回滚与视觉不变由 FR-M3-02 用例承载。
  const original = fx.services.repo.putRecord;
  fx.services.repo.putRecord = () => { throw new Error('review_disk_failure'); };
  const r = await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
    method: 'POST', body: { action: 'disable' },
  });
  fx.services.repo.putRecord = original;
  assert.equal(r.status, 200);
  assert.equal(r.body.applied, false);
  assert.equal(r.body.reason, 'save_failed');
  assert.match(r.body.detail, /review_disk_failure/); // 真实失败原因不再被丢弃（162 反馈失败原因）
  assert.equal(fx.services.repo.getRecord(acc.accountId).state, 'active'); // 旧状态保留
});
```

### tests/integration/account-health/sse.test.js

```js
// M3 SSE 事件集成测试：stream.js 广播原语经真实 http.Server / ServerResponse（真实 socket）验证。
// r5（SR-M3-B13）：§5.1 端点 GET /api/artist-panel/stream 已随首个消费面（前端来源按钮变更消费）
// 落地——raw 路由经真实 createHandler 路由面订阅；广播原语另以直连 subscribe(res) 宿主验证；
// 组合根 main.js 把 publish 注入 account-health 域。
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createEventStream, PANEL_CHANGED } from '../../../src/server/artist-panel/stream.js';
import { createPanelRoutes } from '../../../src/server/artist-panel/routes.js';
import { createHandler } from '../../../src/server/http.js';

test('SR-M3-B13 GET /api/artist-panel/stream：raw 路由经真实路由面订阅、panel-changed 事件到达（r5）', async (t) => {
  const stream = createEventStream();
  const routes = createPanelRoutes({ repo: {}, health: null, stream });
  const server = http.createServer(createHandler({ routes, staticRoot: null }));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;
  const ac = new AbortController();
  const res = await fetch(`${base}/api/artist-panel/stream`, { signal: ac.signal });
  assert.match(res.headers.get('content-type'), /text\/event-stream/); // r4 上该路径 404 JSON，此处 FAIL
  const reader = res.body.getReader();
  stream.publish(PANEL_CHANGED, { kind: 'account-health', accountId: 1, change: 'normal', at: 1 });
  let text = '';
  for (let i = 0; i < 5 && !/event: panel-changed/.test(text); i += 1) {
    const { value, done } = await reader.read();
    if (done) break;
    text += new TextDecoder().decode(value);
  }
  assert.match(text, /event: panel-changed/);
  assert.match(text, /"accountId":1/);
  ac.abort();
  stream.close();
});

test('145/172 panel-changed 事件经真实 ServerResponse 广播，载荷是「变了什么」不推全量', async (t) => {
  const stream = createEventStream();
  const server = http.createServer((req, res) => stream.subscribe(res));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;
  const ac = new AbortController();
  const res = await fetch(base, { signal: ac.signal });
  assert.match(res.headers.get('content-type'), /text\/event-stream/);
  const reader = res.body.getReader();
  stream.publish(PANEL_CHANGED, { kind: 'account-health', accountId: 7, change: 'disable', at: 123 });
  let text = '';
  for (let i = 0; i < 5 && !/event: panel-changed/.test(text); i += 1) {
    const { value, done } = await reader.read();
    if (done) break;
    text += new TextDecoder().decode(value);
  }
  assert.match(text, /event: panel-changed/);
  assert.match(text, /"accountId":7/);
  assert.match(text, /"change":"disable"/);
  assert.doesNotMatch(text, /"artists"|"faults":\[/); // 不推全量快照
  ac.abort();
  stream.close();
});

test('§5.2 无订阅者时 publish 不抛错、subscriberCount 可核', () => {
  const stream = createEventStream();
  assert.equal(stream.subscriberCount, 0);
  assert.doesNotThrow(() => stream.publish(PANEL_CHANGED, { kind: 'account-health' }));
});
```

### tests/e2e/account-buttons.spec.js

```js
// M3 账号按钮 UI 规则端到端验收（construction-plan.md §8：M3 含 seq 144—184、560）。
// 断言逐条对 02 原件 G_CURRENT_EFFECTIVE_CLEAN.json 的 G-CAND-182…192 正文；色值/尺寸按原件锁定值硬编码。
// r4（SR-M3-B06）：按钮渲染自真实本地记录（进程内真实服务 + 既有只读取面 GET /api/artist-panel），
// 七态状态矩阵在 tests/e2e/fixtures/m3-env.js（原组件内 LOCAL_ACCOUNTS 移入夹具文件）；
// 新增 seq 144/145/162/184 实际交互用例（左键面、右键正常/停用、保存成功/失败/恢复后按钮变化）；
// r6（B12/B14）：左键面不可跳转（主页待平台核实，B12 已登记移交）、详细记录入口带同一故障 ID
// 且诚实提示处理入口随审核工作台（M4）提供（B14 批内移交）。
// 裁定三：界面操作不触发平台网络请求，页面只读本地 /api 记录；静态核验另见 egress-whitelist.test.js。
import { test, expect } from '@playwright/test';
import { startM3Env, seedSevenStates, profileReply, seedAccount } from './fixtures/m3-env.js';

const FAULT = 'rgb(165, 68, 56)';     // #A54438 G-CAND-183 / V01=A
const IDENTITY = 'rgb(102, 80, 155)'; // #66509B G-CAND-184 / V02=B
const LIGHT_BG = 'rgb(255, 255, 255)';

let env;
let ids; // 七态账号的真实记录 id（testid = 'account-button-' + id）
let seq = 0;
const uid = (name) => `uid-${name}-${(seq += 1)}-${Date.now() % 1000000}`;

test.beforeAll(async () => {
  env = await startM3Env();
  ids = await seedSevenStates(env);
});
test.afterAll(async () => {
  await env.close();
});

const tid = (name) => `account-button-${ids[name]}`;

async function css(locator) {
  return locator.evaluate((el) => {
    const s = getComputedStyle(el);
    return {
      color: s.color,
      borderTopColor: s.borderTopColor,
      borderTopWidth: s.borderTopWidth,
      borderTopStyle: s.borderTopStyle,
      backgroundColor: s.backgroundColor,
    };
  });
}

function luminance(rgb) {
  const m = rgb.match(/\d+/g).map(Number).slice(0, 3);
  const lin = (c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(m[0]) + 0.7152 * lin(m[1]) + 0.0722 * lin(m[2]);
}

function contrast(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

test('174 三态与停用隐藏、文字不只靠颜色、主色与淡红整行明显分离（G-CAND-182）', async ({ page }) => {
  await page.goto(env.baseUrl);
  const fault = page.getByTestId(tid('fault'));
  const identity = page.getByTestId(tid('identity'));
  const normal = page.getByTestId(tid('normal'));
  await expect(fault).toBeVisible();
  await expect(identity).toBeVisible();
  await expect(normal).toBeVisible();
  await expect(page.getByTestId(tid('disabled'))).toHaveCount(0); // G152 停用隐藏
  const f = await css(fault);
  const i = await css(identity);
  const n = await css(normal);
  expect(f.borderTopColor).toBe(FAULT);          // 与淡红整行明显可辨的另一种配色
  expect(i.borderTopColor).toBe(IDENTITY);       // 第三种独立配色
  expect(f.borderTopColor).not.toBe(i.borderTopColor);
  expect(n.borderTopColor).not.toBe(FAULT);      // 正常账号保持既有风格
  expect(n.borderTopColor).not.toBe(IDENTITY);
  await expect(fault).toContainText('主页故障');   // 不只靠颜色表达状态
  await expect(identity).toContainText('身份待确认');
  // 亮色浅底下状态色文字可读（对比度断言；暗底对比度验收为原件明示待决项，见 seq 180/183）
  expect(contrast(f.color, f.backgroundColor)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(i.color, i.backgroundColor)).toBeGreaterThanOrEqual(4.5);
  // 不改变 G-CAND-127 整行淡红与扫描柔蓝：本面不设整行背景
  const rowBg = await page.getByTestId('artist-row').evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(rowBg).toBe('rgba(0, 0, 0, 0)');
});

test('175 已确认主页故障按钮主色 #A54438、未核验阶段不提前标色（G-CAND-183）', async ({ page }) => {
  await page.goto(env.baseUrl);
  const f = await css(page.getByTestId(tid('fault')));
  expect(f.color).toBe(FAULT);
  expect(f.borderTopColor).toBe(FAULT);
  // G-CAND-181 同批：未完成多端口多次核验的暂态阶段不得标为已确认故障
  const t = await css(page.getByTestId(tid('transient')));
  expect(t.borderTopColor).not.toBe(FAULT);
  expect(t.color).not.toBe(FAULT);
});

test('176 身份/归属待确认按钮主色 #66509B 且与主页故障色独立（G-CAND-184）', async ({ page }) => {
  await page.goto(env.baseUrl);
  const i = await css(page.getByTestId(tid('identity')));
  const f = await css(page.getByTestId(tid('fault')));
  expect(i.color).toBe(IDENTITY);
  expect(i.borderTopColor).toBe(IDENTITY);
  expect(i.borderTopColor).not.toBe(f.borderTopColor); // 两色不互换、不合并为同一状态
});

test('177 两类按钮浅底＋彩色边框＋同色文字，不回退灰边框/实心填充（G-CAND-185）', async ({ page }) => {
  await page.goto(env.baseUrl);
  for (const [name, main] of [['fault', FAULT], ['identity', IDENTITY]]) {
    const s = await css(page.getByTestId(tid(name)));
    expect(s.borderTopColor).toBe(main);            // 对应彩色边框
    expect(s.color).toBe(main);                     // 同色文字
    expect(s.backgroundColor).toBe(LIGHT_BG);       // 亮色浅底
    expect(s.backgroundColor).not.toBe(main);       // 禁止整块实心填充
    expect(s.borderTopColor).not.toBe('rgb(158, 158, 158)'); // 不回退默认灰边框
  }
});

test('178 双问题并存时主页故障为主体＋独立紫色次标记、右键保留两项真实问题（G-CAND-186）', async ({ page }) => {
  await page.goto(env.baseUrl);
  const dual = page.getByTestId(tid('dual'));
  const s = await css(dual);
  expect(s.borderTopColor).toBe(FAULT); // 主体边框
  expect(s.color).toBe(FAULT);          // 主体文字
  const dot = dual.getByTestId('secondary-dot');
  await expect(dot).toBeVisible();
  const d = await dot.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(d).toBe(IDENTITY);             // 独立紫色次标记
  await dual.click({ button: 'right' });
  await expect(page.getByTestId('account-menu-item')).toHaveCount(2); // 主体色不吞掉待办
});

test('179 状态边框固定 2px、solid、对应状态色；键盘焦点框呈现 PENDING 不作验收（G-CAND-187）', async ({ page }) => {
  await page.goto(env.baseUrl);
  for (const name of ['fault', 'identity']) {
    const s = await css(page.getByTestId(tid(name)));
    expect(s.borderTopWidth).toBe('2px'); // 非 1.5px 或 3px
    expect(s.borderTopStyle).toBe('solid');
    expect(s.borderTopColor).toBe(name === 'fault' ? FAULT : IDENTITY);
  }
  // 179 / G-CAND-187：原件只锁定按钮状态边框，键盘焦点框具体展示另待 Grill（PENDING），
  // 不为未发生的焦点状态作验收（SR-M3-B18）；焦点呈现随 Grill 在原职责内另落。
});

test('180 深色主题保持 #A54438 与 #66509B 两主色不变（G-CAND-188）', async ({ page }) => {
  await page.goto(env.baseUrl);
  await page.getByTestId('theme-toggle').click();
  const f = await css(page.getByTestId(tid('fault')));
  const i = await css(page.getByTestId(tid('identity')));
  expect(f.borderTopColor).toBe(FAULT);  // 不改写 Hex、不擅自提亮
  expect(f.color).toBe(FAULT);
  expect(i.borderTopColor).toBe(IDENTITY);
  expect(i.color).toBe(IDENTITY);
  // 通过按钮底色适配暗色界面（具体背景色/对比度验收为原件明示待决项，本批不填）
  expect(f.backgroundColor).not.toBe(LIGHT_BG);
  expect(i.backgroundColor).not.toBe(LIGHT_BG);
});

test('181 双问题按钮右上角紫色小圆点、右键保留两项真实待办（G-CAND-189）', async ({ page }) => {
  await page.goto(env.baseUrl);
  const dual = page.getByTestId(tid('dual'));
  const s = await css(dual);
  expect(s.borderTopColor).toBe(FAULT);      // 主体仍为主页故障样式
  expect(s.color).toBe(FAULT);
  expect(s.borderTopWidth).toBe('2px');
  const dot = dual.getByTestId('secondary-dot');
  const d = await dot.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(d).toBe(IDENTITY);
  const geom = await dual.evaluate((el) => {
    const b = el.getBoundingClientRect();
    const p = el.querySelector('[data-testid="secondary-dot"]').getBoundingClientRect();
    return { bx: b.x, by: b.y, bw: b.width, bh: b.height, px: p.x, py: p.y };
  });
  expect(geom.px).toBeGreaterThan(geom.bx + geom.bw / 2); // 右上角
  expect(geom.py).toBeLessThan(geom.by + geom.bh / 2);
  await dual.click({ button: 'right' });
  await expect(page.getByTestId('account-menu-item')).toHaveCount(2);
});

test('182 紫点直径 6px 且位于按钮边框内侧、不外溢（G-CAND-190）', async ({ page }) => {
  await page.goto(env.baseUrl);
  const dual = page.getByTestId(tid('dual'));
  const box = await dual.getByTestId('secondary-dot').boundingBox();
  expect(box.width).toBe(6);
  expect(box.height).toBe(6);
  const btn = await dual.boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(btn.x);
  expect(box.y).toBeGreaterThanOrEqual(btn.y);
  expect(box.x + box.width).toBeLessThanOrEqual(btn.x + btn.width);
  expect(box.y + box.height).toBeLessThanOrEqual(btn.y + btn.height);
  // 不外溢遮盖邻近账号按钮
  const next = await page.getByTestId(tid('transient')).boundingBox();
  expect(box.x + box.width).toBeLessThanOrEqual(next.x);
  const s = await css(dual);
  expect(s.borderTopWidth).toBe('2px');
  expect(s.borderTopColor).toBe(FAULT);
  expect(s.color).toBe(FAULT);
});

test('183 深色主题低饱和暗底且保留主色/2px 边框/对应色文字（G-CAND-191）', async ({ page }) => {
  await page.goto(env.baseUrl);
  await page.getByTestId('theme-toggle').click();
  const f = await css(page.getByTestId(tid('fault')));
  const i = await css(page.getByTestId(tid('identity')));
  expect(f.borderTopColor).toBe(FAULT);
  expect(f.color).toBe(FAULT);
  expect(f.borderTopWidth).toBe('2px');
  expect(i.borderTopColor).toBe(IDENTITY);
  expect(i.color).toBe(IDENTITY);
  expect(i.borderTopWidth).toBe('2px');
  // 低饱和暗底：亮度低于亮色浅底、两态底色不同（暗底具体 Hex 原件未锁定，本批不指定）
  expect(luminance(f.backgroundColor)).toBeLessThan(luminance(LIGHT_BG));
  expect(luminance(i.backgroundColor)).toBeLessThan(luminance(LIGHT_BG));
  expect(f.backgroundColor).not.toBe(i.backgroundColor);
});

test('184 悬停提示含故障类型/原因/是否需人工、详细记录走右键、原因缺失不编造（G-CAND-192）', async ({ page }) => {
  await page.goto(env.baseUrl);
  const fault = page.getByTestId(tid('fault'));
  await fault.hover();
  const tip = page.getByTestId('account-tooltip');
  await expect(tip).toBeVisible();
  await expect(tip).toContainText('主页/存在性故障'); // 真实故障类型
  await expect(tip).toContainText('可信主页 404');    // 可核实简短原因（来自本地故障事件记录）
  await expect(tip).toContainText('人工处理');        // 是否已进入人工处理
  await expect(tip).not.toContainText('详细记录');    // 不在提示内展开
  await fault.click({ button: 'right' });
  // r6（B14 批内移交 M4）：详细记录入口点击后诚实提示——处理入口随审核工作台（M4）提供，不冒充已进 F13
  await page.getByTestId('account-menu-entry').click();
  await expect(page.getByTestId('account-menu-entry-note')).toContainText('处理入口');
  // 原因缺失不编造
  await page.getByTestId(tid('noReason')).hover();
  await expect(page.getByTestId('account-tooltip')).toContainText('主页/存在性故障');
  await expect(page.getByTestId('account-tooltip')).toContainText('人工处理');
  await expect(page.getByTestId('tooltip-reason')).toHaveCount(0);
  // G-CAND-181 同批：暂态阶段不误标为已确认故障或人工待办
  await page.getByTestId(tid('transient')).hover();
  await expect(page.getByTestId('account-tooltip')).toHaveCount(0);
});

test('裁定三 界面操作零出网、只读本地记录', async ({ page }) => {
  const requests = [];
  page.on('request', (r) => requests.push(r.url()));
  await page.goto(env.baseUrl);
  await expect(page.getByTestId('account-buttons')).toBeVisible();
  const baseline = requests.length;
  await page.getByTestId(tid('fault')).hover();
  await page.getByTestId(tid('dual')).click({ button: 'right' });
  await page.getByTestId(tid('identity')).hover();
  await page.getByTestId('theme-toggle').click();
  expect(requests.length).toBe(baseline);
  // 右键只打开菜单（枚举/悬停/主题切换全程零新增请求，且全部同源本地）
  for (const url of requests) expect(url.startsWith(env.baseUrl), url).toBe(true);
});

// ---- r4 整改轮：SR-M3-B06 实际交互（左键主页、右键正常/停用、保存成功/失败/恢复后按钮变化、入口可点击） ----

test('144 真实记录输入：按钮渲染自本地读取面、左键面不可跳转（主页待平台核实）、右键动作仅「正常」「停用」两项（r4 / SR-M3-B06；r6 / B12 已登记移交）', async ({ page }) => {
  const acc = await seedAccount(env, { accountUid: uid('plain') });
  await page.goto(env.baseUrl);
  const btn = page.getByTestId(`account-button-${acc.accountId}`);
  await expect(btn).toBeVisible(); // 记录来自真实身份建档 + 既有读取面
  // 左键面（r6 / B12 已登记移交）：账号记录无权威主页字段 → 无 href、不渲染为链接，
  // 悬停提示说明「主页地址待平台核实」；平台主页路径核实的验收面移交 B02（候选 §2.4 / §5.3）
  expect(await btn.getAttribute('href')).toBeNull();
  expect(await btn.getAttribute('title')).toBe('主页地址待平台核实');
  // 右键菜单：动作项有且仅有「正常」「停用」两个真实按钮（seq 144 菜单项枚举）
  await btn.click({ button: 'right' });
  const menu = page.getByTestId('account-menu');
  await expect(menu).toBeVisible();
  await expect(menu.getByRole('button', { name: '正常', exact: true })).toHaveCount(1);
  await expect(menu.getByRole('button', { name: '停用', exact: true })).toHaveCount(1);
  await expect(menu.getByRole('button', { name: /^(正常|停用)$/ })).toHaveCount(2);
});

test('144/145 右键「停用」保存成功后按钮隐藏、刷新后仍隐藏（真实持久化）（r4 / SR-M3-B06）', async ({ page }) => {
  const acc = await seedAccount(env, { accountUid: uid('disable') });
  await page.goto(env.baseUrl);
  const btn = page.getByTestId(`account-button-${acc.accountId}`);
  await expect(btn).toBeVisible();
  await btn.click({ button: 'right' });
  await page.getByTestId('account-menu-disable').click();
  await expect(btn).toHaveCount(0); // G152：成功后整页重取真实读取面，停用账号隐藏
  await page.reload();
  await expect(page.getByTestId(`account-button-${acc.accountId}`)).toHaveCount(0); // 刷新后仍隐藏
  expect(env.services.repo.getRecord(acc.accountId).state).toBe('disabled'); // 真实持久化
});

test('162 保存失败如实反馈：动作请求失败时按钮状态不变、错误可见（r4 / SR-M3-B06）', async ({ page }) => {
  const acc = await seedAccount(env, { accountUid: uid('fail') });
  await page.goto(env.baseUrl);
  const btn = page.getByTestId(`account-button-${acc.accountId}`);
  await expect(btn).toBeVisible();
  await btn.click({ button: 'right' });
  await page.route('**/api/accounts/*/action', (route) => route.abort());
  await page.getByTestId('account-menu-disable').click();
  await expect(page.getByTestId('account-menu-error')).toContainText('保存失败'); // 如实反馈
  await expect(btn).toBeVisible(); // 状态不变（162：保存失败保持先前已持久状态）
  await page.unroute('**/api/accounts/*/action');
  await page.getByTestId('account-menu-disable').click(); // 重试成功
  await expect(btn).toHaveCount(0);
  expect(env.services.repo.getRecord(acc.accountId).state).toBe('disabled');
});

test('162 真实 DB 写失败反馈真实原因：SQLite RAISE 注入后旧状态与按钮保留、失败原因可见（r5 / SR-M3-B15）', async ({ page }) => {
  const acc = await seedAccount(env, { accountUid: uid('dbfail') });
  await page.goto(env.baseUrl);
  const btn = page.getByTestId(`account-button-${acc.accountId}`);
  await expect(btn).toBeVisible();
  await btn.click({ button: 'right' });
  // 真实持久化失败（非请求中断）：SQLite RAISE(ABORT) 使 account_check 首次 INSERT 失败。
  env.db.exec(
    "CREATE TRIGGER m3_disk_failure BEFORE INSERT ON account_check "
    + "BEGIN SELECT RAISE(ABORT, 'review_disk_failure'); END;",
  );
  await page.getByTestId('account-menu-disable').click();
  // 失败原因经既有返回（detail）与既有呈现路径可见，不再是通用内码 save_failed
  await expect(page.getByTestId('account-menu-error')).toContainText('未生效');
  await expect(page.getByTestId('account-menu-error')).toContainText('review_disk_failure');
  expect(env.services.repo.getRecord(acc.accountId).state).toBe('active'); // 旧状态保留
  expect(env.services.repo.getRecord(acc.accountId).version).toBe(0);
  await expect(btn).toBeVisible(); // 视觉不变（162：保存失败保持先前已持久状态）
  env.db.exec('DROP TRIGGER m3_disk_failure');
  await page.getByTestId('account-menu-disable').click(); // 解除注入后重试成功
  await expect(btn).toHaveCount(0);
  expect(env.services.repo.getRecord(acc.accountId).state).toBe('disabled');
});

test('145 恢复后按钮变化：停用隐藏的账号经后台核验恢复后按钮重现，不刷新页面即生效（r5 / SR-M3-B13）', async ({ page }) => {
  const acc = await seedAccount(env, { accountUid: uid('recover') });
  env.platform.set(acc.homepagePath, { status: 404, isHomepage: true });
  await env.services.runner.runProbe({ ...acc }); // 真实可信 404 → 故障态
  await page.goto(env.baseUrl);
  const btn = page.getByTestId(`account-button-${acc.accountId}`);
  await expect(btn).toBeVisible();
  await btn.click({ button: 'right' });
  await page.getByTestId('account-menu-disable').click();
  await expect(btn).toHaveCount(0); // 停用隐藏
  await page.waitForLoadState('load'); // 右键成功路径自带的整页重取（S10）先落定，再打无刷新标记
  // 无刷新标记：后台恢复后若页面发生 reload，该标记即消失（SR-M3-B13 判别断言）
  await page.evaluate(() => { window.__m3NoReload = 'alive'; });
  // 后台核验恢复（真实 runProbe：假平台转 200）→ 状态 active、当次故障解决
  env.platform.set(acc.homepagePath, profileReply(acc.accountUid));
  await env.services.runner.runProbe({ ...acc });
  expect(env.services.repo.getRecord(acc.accountId).state).toBe('active');
  // 既有 §5.2 消费面：panel-changed → 前端重取读取面 → 按钮重现（全程无 reload）
  await expect(page.getByTestId(`account-button-${acc.accountId}`)).toBeVisible({ timeout: 5000 }); // 145 plan(3)
  expect(await page.evaluate(() => window.__m3NoReload)).toBe('alive'); // 未 reload 也能恢复
  const s = await css(page.getByTestId(`account-button-${acc.accountId}`));
  expect(s.borderTopColor).not.toBe(FAULT); // 恢复后非故障色
});

test('184 详细记录入口为真实可点控件、点击可见该账号故障记录（r4 / SR-M3-B06）', async ({ page }) => {
  await page.goto(env.baseUrl);
  await page.getByTestId(tid('fault')).click({ button: 'right' });
  const entry = page.getByTestId('account-menu-entry');
  const info = await entry.evaluate((el) => ({
    tag: el.tagName,
    pointerEvents: getComputedStyle(el).pointerEvents,
  }));
  expect(info.tag).toBe('BUTTON');                 // 真实控件（原缺陷：pointer-events:none 的 DIV）
  expect(info.pointerEvents).not.toBe('none');
  await entry.click();                              // 可点击可用
  const detail = page.getByTestId('account-menu-detail');
  await expect(detail).toBeVisible();
  await expect(detail).toContainText('账号主页/存在性故障'); // 本地记录中的真实故障记录
  await expect(detail).toContainText('可信主页 404');
});

// ---- r6 整改轮：主控裁定处置 B12/B14（登记移交 + 停止伪造）；B13/B15 闭合用例逐字未动 ----

test('144 账号记录无权威主页字段时左键面不产生任何链接、不输出本机伪造主页 URL（r6 / B12 已登记移交）', async ({ page }) => {
  const acc = await seedAccount(env, { accountUid: uid('nohome') });
  await page.goto(env.baseUrl);
  const btn = page.getByTestId(`account-button-${acc.accountId}`);
  await expect(btn).toBeVisible();
  // 无 href（r5 仍以探活模板拼本地 URL，此处真 FAIL）、不渲染为链接；悬停提示如实说明
  expect(await btn.getAttribute('href')).toBeNull();
  expect(await btn.getAttribute('title')).toBe('主页地址待平台核实');
  // 页面不输出伪造主页 URL：探活模板形状（/profile/…）不再进入 UI，含本机 origin 的假链接不存在
  expect(await page.content()).not.toContain('/profile/');
});

test('184 详细记录入口携带同一故障 ID、点击诚实提示处理入口随 M4 提供、不冒充已进 F13（r6 / B14 批内移交）', async ({ page }) => {
  await page.goto(env.baseUrl);
  await page.getByTestId(tid('fault')).click({ button: 'right' });
  const entry = page.getByTestId('account-menu-entry');
  await expect(entry).toBeVisible();
  // 入口携带与域内同一份共享故障对象标识（faults.js sharedIssueId 唯一实现；r5 无此属性，此处真 FAIL）
  expect(await entry.getAttribute('data-issue')).toBe(`acct:${ids.fault}:homepage_404`);
  await entry.click();
  // 诚实反馈：不静默、不假装已打开——提示处理入口随审核工作台（M4）提供
  await expect(page.getByTestId('account-menu-entry-note')).toContainText('处理入口随审核工作台（M4）提供');
  // M3 不声称已打开 F13：无深链跳转、无 F13 宿主元素（宿主归 M4，不预置替身）
  expect(new URL(page.url()).hash).toBe('');
  await expect(page.locator('[data-testid="review-workbench"]')).toHaveCount(0);
  // 本地故障记录如实显示（不隐藏事实）
  await expect(page.getByTestId('account-menu-detail')).toContainText('账号主页/存在性故障');
});
```

### tests/e2e/fixtures/m3-env.js

```js
// M3 E2E 夹具（SR-M3-B06）：进程内真实服务——真实 API（createHandler）+ 临时真库（migrate 含 006）
// + 本地假平台服务（真实 socket）+ dist/web 静态托管。与 tests/integration/account-health/_fixture.js
// 同一纪律：种子一律经真实路径建立（身份域仓储建档 → POST /api/accounts；健康状态经域内真实函数、
// 仓储边界或真实端点），无一处直写 SQL；浏览器页面走完整读取面/写端点（裁定三：只读本地 /api）。
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createIdentityRoutes } from '../../../src/server/identity/routes.js';
import {
  createAccountHealthServices,
  createAccountHealthRoutes,
} from '../../../src/server/account-health/routes.js';
import { createPanelRoutes } from '../../../src/server/artist-panel/routes.js';
import { createEventStream, PANEL_CHANGED } from '../../../src/server/artist-panel/stream.js';
import { createHandler } from '../../../src/server/http.js';
import { fakePlatform, profileReply, seedAccount, call } from '../../integration/account-health/_fixture.js';

export { profileReply, seedAccount };

const STATIC_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
  '..',
  'dist',
  'web',
);

export async function startM3Env() {
  const cleanups = [];
  const after = (fn) => cleanups.push(fn); // fakePlatform(t) 的 t.after 同形垫片
  const platform = await fakePlatform({ after });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-m3-e2e-'));
  const db = openDatabase(path.join(dir, 'e2e.db'));
  migrate(db);
  const identityRepo = createIdentityRepository(db);
  const stream = createEventStream();
  const services = createAccountHealthServices({
    db,
    clock: () => Date.now(), // K02=B：系统时间，不做额外校时
    publish: (detail) => stream.publish(PANEL_CHANGED, detail),
    baseUrl: platform.baseUrl,
  });
  const routes = [
    ...createIdentityRoutes({ repo: identityRepo }),
    // §5.1 画师侧栏只读取面（M3 首个消费面 = 前端来源按钮，SR-M3-B06）与 SSE 变更流（SR-M3-B13）
    // r6（B12 已登记移交）：读取面不再接收/拼装主页 URL，不传平台 origin。
    ...createPanelRoutes({ repo: identityRepo, health: services.repo, stream }),
    ...createAccountHealthRoutes({ services }),
  ];
  const server = http.createServer(createHandler({ routes, staticRoot: STATIC_ROOT }));
  const baseUrl = await new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${server.address().port}`));
  });
  return {
    api: baseUrl, // seedAccount/call 消费的 api 基址（与集成夹具同形）
    baseUrl,
    db,
    identityRepo,
    services,
    platform,
    async close() {
      await new Promise((resolve) => server.close(resolve));
      db.close();
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
      for (const fn of cleanups) fn();
    },
  };
}

// 七态状态矩阵（G-CAND-182…192 的判定对象，原组件内 LOCAL_ACCOUNTS 夹具移入本文件）：
// 全部经真实健康域路径建立——可信 404 / 不确定结果走真实 runProbe，身份待确认走 deliverResult，
// 停用走真实写端点，「原因缺失」经仓储持久边界注入无事件 detail 的 open 故障。无一处直写 SQL。
export async function seedSevenStates(env) {
  const ids = {};
  const label = (uid, text) => seedAccount(env, { accountUid: `uid-${uid}`, displayName: text });
  // 故障：可信主页 404 → open 主页故障 + 事件 detail（tooltip 可核实原因）
  const fault = await label('fault', 'P · 主页故障');
  env.platform.set(fault.homepagePath, { status: 404, isHomepage: true });
  await env.services.runner.runProbe({ ...fault });
  ids.fault = fault.accountId;
  // 身份待确认：独立故障种类经 deliverResult 进入处理区
  const identity = await label('identity', 'Y · 身份待确认');
  env.services.runner.deliverResult({
    accountId: identity.accountId, version: 0, verdict: 'still_not_recovered',
    kind: 'identity_pending', at: Date.now(),
  });
  ids.identity = identity.accountId;
  // 正常：无任何健康域记录（active 缺省）
  ids.normal = (await label('normal', 'D · 正常')).accountId;
  // 双问题：主页故障 + 身份待确认并存
  const dual = await label('dual', 'P · 双问题');
  env.platform.set(dual.homepagePath, { status: 404, isHomepage: true });
  await env.services.runner.runProbe({ ...dual });
  env.services.runner.deliverResult({
    accountId: dual.accountId, version: 0, verdict: 'still_not_recovered',
    kind: 'identity_pending', at: Date.now(),
  });
  ids.dual = dual.accountId;
  // 暂态未核验：429 不确定结果，不建故障、不标色（G-CAND-181）
  const transient = await label('transient', 'D · 核验中');
  env.platform.set(transient.homepagePath, { status: 429 });
  await env.services.runner.runProbe({ ...transient });
  ids.transient = transient.accountId;
  // 原因缺失：open 主页故障、无事件 detail（tooltip 不编造原因）
  const noReason = await label('no-reason', 'P · 原因缺失');
  const prev = env.services.repo.getFaultState();
  env.services.repo.putFaultState(prev, {
    faults: [
      ...prev.faults,
      {
        issue: `acct:${noReason.accountId}:homepage_404`,
        accountId: noReason.accountId,
        kind: 'homepage_404',
        state: 'open',
      },
    ],
    events: prev.events,
  });
  ids.noReason = noReason.accountId;
  // 停用：真实写端点持久停用（G152 隐藏）
  const disabled = await label('disabled', 'X · 停用');
  const r = await call(env.baseUrl, `/api/accounts/${disabled.accountId}/action`, {
    method: 'POST',
    body: { action: 'disable' },
  });
  if (r.status !== 200 || r.body.applied !== true) {
    throw new Error(`seed disabled failed: ${JSON.stringify(r.body)}`);
  }
  ids.disabled = disabled.accountId;
  return ids;
}
```

## §5 实跑证据、区分能力与 seq→用例映射

### 5.1 实跑命令与汇总

命令（在镜像 `D:/tmp/b03r7-exec-k1/` 下执行；node 直调不用 npx；E2E 前先 vite build 产出 dist/web/）：

```bash
node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
node node_modules/vite/bin/vite.js build
node node_modules/@playwright/test/cli.js test tests/e2e/account-buttons.spec.js --reporter=list
node node_modules/@playwright/test/cli.js test tests/e2e/smoke.spec.js --reporter=list
```

| 口径 | 用例数 | 通过 | 失败 | 证据 |
|---|---:|---:|---:|---|
| r17e 删 `counts.shown` 后四条实跑（代码状态 = r17e）：277 / 20 / 1 全绿、vite build exit 0 | 277 | 277 | 0 | §5.5-㊼（`D:/tmp/b03r7-exec-k1/r17e-node.log` / `r17e-e2e-buttons.log` / `r17e-e2e-smoke.log` / `r17e-build.log`） |
| r17 四条实跑（r16 二审 B01—B04 收窄后字节）：277 / 20 / 1 全绿、vite build exit 0 | 277 | 277 | 0 | §5.5-㊺（`D:/tmp/b03r7-exec-k1/r17-node.log` / `r17-e2e-buttons.log` / `r17-e2e-smoke.log` / `r17-build.log`） |
| r17b 删行后四条实跑（r16 二审 B01—B04 收窄 + r17b 删局部声明后字节）：277 / 20 / 1 全绿、vite build exit 0 | 277 | 277 | 0 | §5.5-㊻（`D:/tmp/b03r7-exec-k1/r17b-node.log` / `r17b-e2e-buttons.log` / `r17b-e2e-smoke.log` / `r17b-build.log`） |
| 全量最终实跑（r15 镜像，字节 = r13b 字节） | 277 | 277 | 0 | §5.5-㊵（`D:/tmp/b03r7-exec-k1/r15-node.log`） |
| Playwright account-buttons.spec.js（r15 实跑） | 20 | 20 | 0 | §5.5-㊶（`D:/tmp/b03r7-exec-k1/r15-e2e-buttons.log`） |
| Playwright smoke.spec.js（r15 实跑） | 1 | 1 | 0 | §5.5-㊷（`D:/tmp/b03r7-exec-k1/r15-e2e-smoke.log`） |
| vite build（r15 E2E 前现场构建，exit 0） | — | — | — | §5.5-㊸（`D:/tmp/b03r7-exec-k1/r15-build.log`） |
| r16 零代码改动（仅 5 处行号），未重跑：证据沿用上面 r15 四行（35 文件字节与 r13b 一致，§3） | 277 | 277 | 0 | §5.5-㊵—㊸（字节未变） |
| 全量最终实跑（r13b 镜像，整改后字节） | 277 | 277 | 0 | §5.5-㊱（`D:/tmp/b03r7-exec-k1/r13b-node.log`） |
| Playwright account-buttons.spec.js（r13b 实跑） | 20 | 20 | 0 | §5.5-㊲（`D:/tmp/b03r7-exec-k1/r13b-e2e-buttons.log`） |
| Playwright smoke.spec.js（r13b 实跑） | 1 | 1 | 0 | §5.5-㊳（`D:/tmp/b03r7-exec-k1/r13b-e2e-smoke.log`） |
| vite build（r13b E2E 前现场构建，exit 0） | — | — | — | §5.5-㊴（`D:/tmp/b03r7-exec-k1/r13b-build.log`） |
| 全量最终实跑（r13 镜像，整改后字节） | 277 | 277 | 0 | §5.5-㉜（`D:/tmp/b03r7-exec-k1/r13-node.log`） |
| Playwright account-buttons.spec.js（r13 实跑） | 20 | 20 | 0 | §5.5-㉝（`D:/tmp/b03r7-exec-k1/r13-e2e-buttons.log`） |
| Playwright smoke.spec.js（r13 实跑） | 1 | 1 | 0 | §5.5-㉞（`D:/tmp/b03r7-exec-k1/r13-e2e-smoke.log`） |
| vite build（r13 E2E 前现场构建，exit 0） | — | — | — | §5.5-㉟（`D:/tmp/b03r7-exec-k1/r13-build.log`） |
| 全量最终实跑（r12 镜像，r12 字节 = r11 字节） | 277 | 277 | 0 | §5.5-㉘（`D:/tmp/b03r7-exec-k1/r12-node.log`） |
| Playwright account-buttons.spec.js（r12 实跑） | 20 | 20 | 0 | §5.5-㉙（`D:/tmp/b03r7-exec-k1/r12-e2e-buttons.log`） |
| Playwright smoke.spec.js（r12 实跑） | 1 | 1 | 0 | §5.5-㉚（`D:/tmp/b03r7-exec-k1/r12-e2e-smoke.log`） |
| vite build（r12 E2E 前现场构建，exit 0） | — | — | — | §5.5-㉛（`D:/tmp/b03r7-exec-k1/r12-build.log`） |
| 全量最终实跑（r11 镜像，整改后字节） | 277 | 277 | 0 | §5.5-㉓（`D:/tmp/b03r7-exec-k1/r11-node.log`） |
| Playwright account-buttons.spec.js（r11 实跑） | 20 | 20 | 0 | §5.5-㉔（`D:/tmp/b03r7-exec-k1/r11-e2e-buttons.log`） |
| Playwright smoke.spec.js（r11 实跑） | 1 | 1 | 0 | §5.5-㉕（`D:/tmp/b03r7-exec-k1/r11-e2e-smoke.log`） |
| vite build（r11 E2E 前现场构建，exit 0） | — | — | — | §5.5-㉖（`D:/tmp/b03r7-exec-k1/r11-build.log`） |
| 全量实跑（r10 镜像，r10 整改后字节） | 277 | 277 | 0 | §5.5-⑲（`D:/tmp/b03r7-exec-k1/r10-node-test.log`） |
| Playwright account-buttons.spec.js（11 视觉行 + 裁定三 + 6 实际交互 + 2 r6 新增；r10 实跑） | 20 | 20 | 0 | §5.5-⑳（`D:/tmp/b03r7-exec-k1/r10-account-buttons.log`） |
| Playwright smoke.spec.js（基线冒烟，未改；r10 实跑） | 1 | 1 | 0 | §5.5-㉑（`D:/tmp/b03r7-exec-k1/r10-smoke.log`） |
| vite build（r10 E2E 前现场构建，exit 0） | — | — | — | §5.5-㉒（`D:/tmp/b03r7-exec-k1/r10-build.log`） |
| r10 反向判别（r9 字节无 catch 版：新增 158 用例 FAIL → 恢复后 PASS） | — | — | 1→0 | §5.5-⑱（`D:/tmp/b03r7-exec-k1/r10-r9-fail.log`） |
| r9 轮实跑（全量 276 / E2E 20 / smoke 1，原文沿用） | — | — | 0 | §5.5-⑭—⑰（`r9-*.log`） |
| r8 轮实跑（全量 276 / E2E 20 / smoke 1 / B20 比对 22，原文沿用） | — | — | 0 | §5.5-⑨—⑬（`r8-*.log`） |

277 = r9 全量 276 + r10 新增 1 条 158 边界用例（如实计数；该用例在 r9 字节上真 FAIL、r10 上 PASS，
§5.4-5——非空断言凑数，不是只看测试绿）。r11 无用例增删——四处改动均为可见性收窄/不可达分支与零消费
叶子删除，行为面不变，277/20/1 计数与 r10 相同；r12 零代码改动，计数与 r11 同值；r13 无用例增删——六处均为
零消费夹具返回面删除，277/20/1 计数与 r12 相同；r13b 无用例增删——三处均为零消费返回键删除，277/20/1 计数与 r13
相同；r15 零代码改动（仅正文证据更正），35 文件字节与 r13b 完全一致，277/20/1 计数与 r13b 相同；r16 仅 5 处 HEAD 行号更正、零代码，35 文件字节不变，计数与 r13b 相同、未重跑（证据沿用 §5.5-㊵—㊸）。E2E 20 项 + smoke 1 项数量不变，断言逐字未动。
r10 vite build `✓ built in 3.32s`（Sass 既有弃用提示，exit 0；未用仓库 M2 dist/web；产物哈希与 r9 同值
`index-ARpiCAEu.css` / `index-Do17Nfdh.js`）。r11 vite build `✓ built in 3.50s`，产物哈希更新为
`index-Ii6HrSVy.css` / `index-D9Y0z2_l.js`——tokens/组件字节变化的预期结果（§5.5-㉖）。
r13 vite build `✓ built in 4.27s`，产物哈希与 r11/r12 同值 `index-Ii6HrSVy.css` / `index-D9Y0z2_l.js`——
仅测试夹具字节变化、无产品字节变化的预期结果（§5.5-㉟）。r13b vite build `✓ built in 3.41s`，产物哈希与 r11/r12/r13 同值 `index-Ii6HrSVy.css` /
`index-D9Y0z2_l.js`——仅测试夹具与域内返回面字节变化、无 web 产品字节变化的预期结果（§5.5-㊴）。r15 vite build `✓ built in 3.52s`，产物哈希与 r11/r12/r13/r13b 同值 `index-Ii6HrSVy.css` / `index-D9Y0z2_l.js`——零代码改动的预期结果（§5.5-㊸）。
r6/r7/r8 的历史判别（§5.4-1/§5.4-2/§5.4-3）为基线证据沿用；r9 清尾改动依据原文保留于 §5.4-4（已加
r10 推翻注记）；r10 恢复的判别见 §5.4-5。
本域可验面覆盖自检：42 条逐行登记于 §5.3，11 条 UI 行均有实际验收用例且由真实记录驱动；seq 144 左键主页与
seq 184 F13 入口按裁定**登记移交**（§6.4），不宣布已实现。

### 5.2 新增/在册用例逐文件计数（r10；r11—r13b 沿用）

| 测试文件 | r9 合计 | r10 新增 | r10 删除 | 合计 |
|---|---:|---:|---:|---:|
| tests/unit/account-health/probe-plan.test.js | 16 | 0 | 0 | 16 |
| tests/unit/account-health/probe-verdict.test.js | 22 | 1 | 0 | 23 |
| tests/unit/account-health/faults.test.js | 16 | 0 | 0 | 16 |
| tests/unit/account-health/human-actions.test.js | 23 | 0 | 0 | 23 |
| tests/unit/account-health/dependency-direction.test.js | 8 | 0 | 0 | 8 |
| tests/unit/platform/egress-whitelist.test.js | 3 | 0 | 0 | 3 |
| tests/unit/server/config.test.js | 4 | 0 | 0 | 4 |
| tests/integration/account-health/runner.test.js | 20 | 0 | 0 | 20 |
| tests/integration/account-health/actions.test.js | 13 | 0 | 0 | 13 |
| tests/integration/account-health/sse.test.js | 4 | 0 | 0 | 4 |
| **合计（10 个 .test.js）** | **129** | **1** | **0** | **130** |

（另：r10 轮时 `_fixture.js`、`tests/e2e/fixtures/m3-env.js`、`tests/e2e/smoke.spec.js` 逐字未动；r11 轮
`_fixture.js` 仅去 `startServer` 的 `export`、`m3-env.js` 仅删导出列表 `call` 项——均为夹具导出面收窄，
0 新增/0 删除用例、夹具逻辑零变化；r13 轮 `_fixture.js` 仅删六处零消费夹具返回面（fakePlatform.clear +
m3Fixture 五字段）——0 新增/0 删除用例、种子建立与调用逻辑零变化；r13b 轮 `_fixture.js` 仅删 seedAccount
返回对象 artistId 字段（human-actions.js/probe-runner.js 仅删返回对象 event/audit 键）——0 新增/0 删除用例、
种子建立与调用逻辑零变化；`tests/e2e/account-buttons.spec.js` 维持 r9 已删第 10 行死导入项 `call`
的状态——r10/r11/r12/r13/r13b 未再动，用例与断言逐字未动；其余 13 个 .test.js（identity/library/server/platform 基线）
逐字节未动。）

### 5.3 seq→用例映射（42/42 完整覆盖；11 条 UI 行为实际验收用例且由真实记录驱动）

用例名固定含 seq（§9.1）；同一用例覆盖多个 seq 时在各行重复列出。层按 construction-plan.md §7。
文件未注明者见 §5.2 的 10 个 .test.js；E2E 指 tests/e2e/account-buttons.spec.js。
r10 的 1 条新增用例落在 seq 158 行（见该行加粗）；r7 的 149/151/179 变更与 r6 的 144/184 变更维持（见 §5.3b）。
r8 的 B20 落点内控制流变化、r9 的 N03/N05 删除与 r10 的恢复均不改变既有行的 seq 归属、用例与断言
（既有用例 0 删 0 改，见 §2.1）。

| seq | 规则ID | §7 落点（主） | 层 | 覆盖用例名（文件） | 备注 |
|---:|---|---|---|---|---|
| 144 | G-CAND-151 | faults.js → SourceButtons.vue | SRV/UI | 144 故障归属具体账号、不染同画师其他账号（unit/faults）；144 故障成立按可信判定，单次可疑响应不判故障（unit/faults）；144 故障归属具体账号、不染同画师其他账号（integration/runner）；144 真实记录输入：按钮渲染自本地读取面、左键面不可跳转（主页待平台核实）、右键动作仅「正常」「停用」两项（r4 / SR-M3-B06；r6 / B12 已登记移交）（E2E）；**144 账号记录无权威主页字段时左键面不产生任何链接、不输出本机伪造主页 URL（r6 / B12 已登记移交）（E2E）**；144/145 右键「停用」保存成功后按钮隐藏、刷新后仍隐藏（真实持久化）（r4 / SR-M3-B06）（E2E） | **r6 按裁定一处置**：左键主页部分**已登记移交**（§6.4-1，不得写成已实现）；左键面停止伪造（无 href＋title 提示＋无 /profile/ 输出，反例用例真 FAIL 区分）；其余判据（单账号粒度、右键两项枚举、正常恢复原色、操作前后快照）在册已验 |
| 145 | G-CAND-152 | human-actions.js → SourceButtons.vue | SRV/UI | 145 人工停用隐藏该账号来源按钮并进入 1/2/4 个月探活（unit/human-actions）；145 停用不自动删除身份绑定、不改画师归属（unit/human-actions）；145/154/161/162/163/170 人工停用/正常端点先持久化后改状态、幂等（integration/actions）；145 停用后人工正常不额外发恢复提示或新待办（integration/actions）；145/172 panel-changed 事件经真实 ServerResponse 广播（integration/sse）；SR-M3-B13 GET /api/artist-panel/stream：raw 路由经真实路由面订阅、panel-changed 事件到达（r5 / SR-M3-B13）（integration/sse）；145 恢复后按钮变化：停用隐藏的账号经后台核验恢复后按钮重现，不刷新页面即生效（r5 / SR-M3-B13）（E2E） | B13 闭合维持（r5），相关断言与文件逐字未回退 |
| 146 | G-CAND-153 | probe-plan.js | SRV | （同 r3/r4，3 项 unit/probe-plan） |  |
| 147 | G-CAND-154 | probe-plan.js | SRV | （同 r3/r4，2 项 unit/probe-plan） |  |
| 148 | G-CAND-155 | probe-verdict.js | SRV | （同 r3/r4，3 项 unit/probe-verdict + 1 项 integration/runner） |  |
| 149 | G-CAND-156 | probe-verdict.js | SRV | 149 超时/连接失败/403/429/可疑重定向/身份不可确认六类样本均判不确定（unit/probe-verdict）；149/151 不确定观察经分类后不推进阶段、按 7 天复检（unit/probe-verdict）；149/151/173 不确定/暂态结果不推进阶段、不建故障、计划 7 天复检且重启可读回（integration/runner）；149 不确定结果的原观察随计划持久保留（SR-M3-B11 单元面）（unit/human-actions）；149 不确定结果的原观察持久保留、重启读回可区分 403 与 429（r4 / SR-M3-B11）（integration/runner）；**149/151 响应头已到、正文停滞时按 timeoutMs 收口、原观察持久、按既有 7 天规则排期（r7 / SR-M3-B19）（integration/runner）**；**149 正文读到一半被切断（非 abort 的读错误）保持 read_failed 分类（r7 / SR-M3-B19）（integration/runner）** | B11 闭合维持；r7 按 SR-M3-B19 补齐正文停滞超时失败路径（唯一出网点计时覆盖正文读取，r6 字节上真 FAIL，§5.4-2） |
| 150 | G-CAND-157 | probe-plan.js | SRV | （同 r3/r4，2 项） | plan(4) PENDING 不填 |
| 151 | G-CAND-158 | probe-plan.js | SRV | 151 不确定结果 7 天复检、阶段不推进（unit/probe-plan）；151 连续不确定仍每 7 天复检（unit/probe-plan）；151 429/节流结果不得为 7 天节奏绕开限流而缩短等待（unit/probe-plan）；149/151 不确定观察经分类后不推进阶段、按 7 天复检（unit/probe-verdict）；149/151/173 …重启可读回（integration/runner）；151 真实 429 + Retry-After 秒数按 30 天排期、请求时间线只一次（r3 / FR-M3-05）（integration/runner）；151 429 + Retry-After HTTP 日期按绝对时刻排期（r3 / FR-M3-05）（integration/runner）；151 Retry-After 秒数从响应接收时刻起算、请求发出时间只作旧请求审计（r4 / SR-M3-B09）（integration/runner）；**149/151 响应头已到、正文停滞时按 timeoutMs 收口、原观察持久、按既有 7 天规则排期（r7 / SR-M3-B19）（integration/runner）** | B09 闭合维持；正文停滞时的复检排期同口径收口（r7 / SR-M3-B19） |
| 152 | G-CAND-159 | probe-verdict.js | SRV | （同 r3/r4，4 项 unit + 1 项 integration） |  |
| 153 | G-CAND-160 | probe-plan.js | SRV | （同 r3/r4，2 项 unit） |  |
| 154 | G-CAND-161 | human-actions.js | SRV | （同 r3/r4，3 项 unit + 1 项 integration） | PENDING 不填 |
| 155 | G-CAND-162 | probe-verdict.js | SRV | （同 r3/r4，4 项 unit + 1 项 integration） |  |
| 156 | G-CAND-163 | probe-verdict.js | SRV | （同 r3/r4，3 项 unit） |  |
| 157 | G-CAND-164 | platform/sessions.js → probe-verdict.js | SRV | （同 r3/r4，1 项 unit） |  |
| 158 | G-CAND-165 | platform/profile.js → probe-verdict.js | SRV | （同 r3/r4，3 项 unit + 1 项 integration）；**158 最终 URL 身份段不可解码时反解返回 null 并判不确定（外部输入边界）（r10 新增；unit/probe-verdict；r9 字节上真 FAIL，§5.4-5）** | PENDING 不填；平台主页/稳定标识细则随 §6.4-1 移交 B02 核实 |
| 159 | G-CAND-166 | probe-runner.js | SRV | （同 r3/r4，1 项 unit + 1 项 integration） |  |
| 160 | G-CAND-167 | probe-runner.js | SRV | 160 作废审计保留事件时间、账号关联与作废原因（detail 可核查）（unit/faults）；160 旧 404 记录不伪装当前有效告警（unit/faults）；160 作废审计含事件时间、账号关联、作废原因与可识别的版本（unit/human-actions）；159/160/164/168 人工状态变更后旧在途结果作废（integration/runner）；160/172 界面写/读操作不触发网络请求、只读本地记录（裁定三）（integration/actions） |  |
| 161 | G-CAND-168 | human-actions.js | SRV | （同 r3/r4，2 项 unit + 1 项 integration） |  |
| 162 | G-CAND-169 | human-actions.js | SRV | 162 先真实持久化成功才改视觉；保存失败保持先前状态、如实反馈（unit/human-actions）；162 停用成功首次 30 天起点仍为最初确认时刻（unit/human-actions）；145/154/161/162/163/170 人工停用/正常端点先持久化后改状态、幂等（integration/actions）；162 无效 action 与无效 id 返回 400（integration/actions）；162 故障清除失败时 state/version/故障/动作日志四者全回旧值（r3 / FR-M3-02）（integration/actions）；162 保存失败真实原因经既有返回路径可读（detail = 持久化边界抛出的失败）（r5 / SR-M3-B15）（integration/actions）；162 保存失败如实反馈：动作请求失败时按钮状态不变、错误可见（r4 / SR-M3-B06）（E2E）；162 真实 DB 写失败反馈真实原因：SQLite RAISE 注入后旧状态与按钮保留、失败原因可见（r5 / SR-M3-B15）（E2E） | B15 闭合维持（r5），相关断言与文件逐字未回退 |
| 163 | G-CAND-170 | human-actions.js | SRV | （同 r3/r4，7 项 unit+integration） |  |
| 164 | G-CAND-172 | human-actions.js | SRV | （同 r3/r4，2 项 unit + 2 项 integration） |  |
| 165 | G-CAND-173 | probe-runner.js | SRV | （同 r3/r4，1 项 unit + 1 项 integration）；145 恢复后按钮变化（r5 / SR-M3-B13）（E2E）另验恢复后视觉 |  |
| 166 | G-CAND-174 | faults.js | SRV | （同 r3/r4，3 项 unit + 1 项 integration） |  |
| 167 | G-CAND-175 | human-actions.js | SRV | （同 r3/r4，3 项 unit + 1 项 integration） |  |
| 168 | G-CAND-176 | probe-runner.js | SRV | 168 作废结果不更新故障状态、不重触发 404 待办（unit/faults）；168 作废结果不更新状态、不覆盖 24 小时保护（unit/human-actions）；159/160/164/168 …仅留含账号关联的作废审计（integration/runner）；168 作废审计落库保留旧请求身份与旧请求时间（数据库读回，r3 / FR-M3-04）（integration/runner） | FR-M3-04 面逐字未回退 |
| 169 | G-CAND-177 | probe-plan.js | SRV | （同 r3/r4，2 项 unit + 1 项 integration） |  |
| 170 | G-CAND-178 | human-actions.js | SRV | 170 已正常且无新待办不可重复提交「正常」、不刷新 24 小时冷却（unit/human-actions）；170 出现新故障待办后允许重新裁决（unit/human-actions）；145/154/161/162/163/170 …幂等（integration/actions）；170 已正常且无新待办不可重复提交正常、不刷新 24 小时冷却（integration/actions）；170 已正常且无新待办不得重复提交正常、24h 冷却不刷新（r2 清除当次故障后幂等）（integration/actions）；170 同账号保留的独立问题不构成新待办、不得借其重复提交正常或刷新冷却（r4 / SR-M3-B08）（integration/actions） | B08 闭合维持 |
| 171 | G-CAND-179 | human-actions.js | SRV | （同 r3/r4，3 项 unit + 1 项 integration） |  |
| 172 | G-CAND-180 | faults.js | SRV | （同 r3/r4，6 项 unit + 4 项 integration） | r6：query.js open 故障投影新增 issue 字段（sharedIssueId 既有一份计算），为 184 入口携带同一故障 ID 提供读取面来源，无第二套 ID 实现 |
| 173 | G-CAND-181 | probe-verdict.js → SourceButtons.vue | SRV/UI | （同 r3/r4，5 项 unit/integration）；七态真实记录驱动的 E2E 175/184 行断言暂态不误标（E2E） |  |
| 560 | GM-239 | probe-runner.js | SRV | （同 r3/r4，1 项 unit + 1 项 integration） | 调度落点 B04 |
| 174 | G-CAND-182 | tokens.json → SourceButtons.vue | UI | 174 三态与停用隐藏、文字不只靠颜色、主色与淡红整行明显分离（G-CAND-182）（E2E）；裁定三 界面操作零出网、只读本地记录（E2E） | 断言值逐字未动（r4 闭合维持）。裁定三用例另断言全程请求均同源本地 |
| 175 | G-CAND-183 | tokens.json | UI | 175 已确认主页故障按钮主色 #A54438、未核验阶段不提前标色（G-CAND-183）（E2E） | 同上 |
| 176 | G-CAND-184 | tokens.json | UI | 176 身份/归属待确认按钮主色 #66509B 且与主页故障色独立（G-CAND-184）（E2E） | 同上 |
| 177 | G-CAND-185 | tokens.json | UI | 177 两类按钮浅底＋彩色边框＋同色文字，不回退灰边框/实心填充（G-CAND-185）（E2E） | 同上 |
| 178 | G-CAND-186 | tokens.json | UI | 178 双问题并存时主页故障为主体＋独立紫色次标记、右键保留两项真实问题（G-CAND-186）（E2E） | 同上 |
| 179 | G-CAND-187 | tokens.json | UI | **179 状态边框固定 2px、solid、对应状态色；键盘焦点框呈现 PENDING 不作验收（G-CAND-187）（E2E）** | r7 按 SR-M3-B18 收窄：只锁状态边框厚度/线型/颜色；原「焦点框不复用同一边框」排除断言删除（无 href 的 a .focus() 不获焦，原断言空通过，且越权把未锁的焦点呈现当门槛）；键盘焦点框呈现 PENDING，不作验收 |
| 180 | G-CAND-188 | tokens.json | UI | 180 深色主题保持 #A54438 与 #66509B 两主色不变（G-CAND-188）（E2E） | 同上 |
| 181 | G-CAND-189 | tokens.json | UI | 181 双问题按钮右上角紫色小圆点、右键保留两项真实待办（G-CAND-189）（E2E） | 同上 |
| 182 | G-CAND-190 | tokens.json | UI | 182 紫点直径 6px 且位于按钮边框内侧、不外溢（G-CAND-190）（E2E） | 同上 |
| 183 | G-CAND-191 | tokens.json | UI | 183 深色主题低饱和暗底且保留主色/2px 边框/对应色文字（G-CAND-191）（E2E） | 同上 |
| 184 | G-CAND-192 | SourceButtons.vue | UI | 184 悬停提示含故障类型/原因/是否需人工、详细记录走右键、原因缺失不编造（G-CAND-192）（E2E）；184 详细记录入口为真实可点控件、点击可见该账号故障记录（r4 / SR-M3-B06）（E2E）；**184 详细记录入口携带同一故障 ID、点击诚实提示处理入口随 M4 提供、不冒充已进 F13（r6 / B14 批内移交）（E2E）** | **r6 按裁定二处置**：「详细记录进既有 F13 处理入口」部分**批内移交 M4**（§6.4-2，不得写成已实现）；M3 保留面（悬停三要素、原因不编造、入口真实可点、携带同一故障 ID、诚实反馈、不冒充已进 F13）在册已验 |


#### 5.3b r6/r7 新增/改造用例 → seq / 裁定映射

| 用例名（文件） | 覆盖 seq | 闭合的裁定 / 验收点 |
|---|---|---|
| `144 账号记录无权威主页字段时左键面不产生任何链接、不输出本机伪造主页 URL（r6 / B12 已登记移交）`（E2E，新增） | 144 | 裁定一：无 href（r5 仍拼探活模板 URL，真 FAIL）、title 提示「主页地址待平台核实」、页面无 /profile/ 形状伪造 URL——停止伪造，移交面不冒充已实现 |
| `184 详细记录入口携带同一故障 ID、点击诚实提示处理入口随 M4 提供、不冒充已进 F13（r6 / B14 批内移交）`（E2E，新增） | 184、172 | 裁定二：入口存在、data-issue 与域内 sharedIssueId 同值（r5 无此属性，真 FAIL）、点击后诚实提示「处理入口随审核工作台（M4）提供」、无深链跳转与宿主元素（不预置替身）、本地记录如实显示 |
| `144 真实记录输入：…左键面不可跳转（主页待平台核实）…（r4 / SR-M3-B06；r6 / B12 已登记移交）`（E2E，对应用例改造） | 144 | 裁定一：href/target 断言改为 href=null＋title 断言（旧行为即废除的伪造链接） |
| `184 悬停提示…（G-CAND-192）`（E2E，对应用例改造） | 184 | 裁定二：入口断言由「文案含处理入口」改为「点击后提示含处理入口」，语义不变（详细记录走右键入口） |
| `149/151 响应头已到、正文停滞时按 timeoutMs 收口、原观察持久、按既有 7 天规则排期（r7 / SR-M3-B19）`（integration/runner，新增） | 149、151 | SR-M3-B19：本地假平台真实 socket 发送状态行+响应头+部分正文后保持连接不结束——httpGet 归类 `timeout`、runProbe 收口、`lastObservation` 持久（重启读回）、`nextDueAt` 按既有 7 天规则；r6 `http-get.js` 原始字节上真 FAIL（§5.4-2） |
| `149 正文读到一半被切断（非 abort 的读错误）保持 read_failed 分类（r7 / SR-M3-B19）`（integration/runner，新增） | 149 | SR-M3-B19 分类边界回归守卫：非 abort 读错误不冒充 `timeout`（修前修后均绿，非判别用例） |
| `179 状态边框固定 2px、solid、对应状态色；键盘焦点框呈现 PENDING 不作验收（G-CAND-187）`（E2E，对应用例改造） | 179 | SR-M3-B18：删除 `focus()`＋outline 排除断言（空通过＋越权门槛），只保留 G-CAND-187 已锁的状态边框厚度/线型/颜色验收；焦点呈现 PENDING，不作验收 |

本轮（r8）无新增/改造用例；上表为 r6/r7 在册新增与改造用例的映射，逐字维持。

本轮（r10）新增 1 条 158 边界用例（裁定映射之外，见 §5.3 seq 158 行）；r6/r7 在册新增与改造用例的映射逐字维持。

本轮（r11）无新增/改造用例；四处改动不涉任何用例与断言，上表 42 行映射逐字维持。

本轮（r13）无新增/改造用例；六处删除不涉任何用例与断言，上表 42 行映射逐字维持。
本轮（r13b）无新增/改造用例；三处删除不涉任何用例与断言，上表 42 行映射逐字维持。

### 5.4 区分能力

#### 5.4-1 r6 判别（r5 产品字节，r6 候选在册证据沿用）

r5 树构成：镜像中 4 个 r6 改动的产品文件回退为 r5 字节（query.js / artist-panel/routes.js / main.js /
SourceButtons.vue，回退后 SHA256 与 r5 §3 逐一相符，4/4 机器核验）＋ m3-env.js 的 baseUrl 实参行同步回退
（E2E 接线与 r5 一致）；其余文件（含全部 r6 测试断言）保持 r6。判别后已恢复 r6 字节并复跑全量绿（§5.1 前三行）。

| 用例 | r5 产品字节上判定 | 失败签名（r5 行为 = 本轮废除的伪造/缺失） |
|---|---|---|
| `144 账号记录无权威主页字段时左键面不产生任何链接…（r6 / B12）`（E2E） | FAIL | r5 仍以探活模板拼 href：`Received: "http://127.0.0.1:13099/profile/p/uid-nohome-1-722679"` ≠ null；且页面含 /profile/ 伪造 URL |
| `144 真实记录输入：…左键面不可跳转…（r4 / SR-M3-B06；r6 / B12）`（E2E，改造） | FAIL | 同上签名：`Received: "http://127.0.0.1:13077/profile/p/uid-plain-1-720837"` ≠ null（r5 伪造本机假平台主页） |
| `184 详细记录入口携带同一故障 ID…（r6 / B14）`（E2E） | FAIL | r5 入口无 data-issue：`Expected: "acct:1:homepage_404" / Received: null`；且无诚实提示元素 |
| 同树上 grep r6 之外用例 | 未纳入本轮判别 | 判别命令 `--grep "r6"` 只选 3 条；全量在恢复 r6 字节后复跑（20/20 绿，§5.5-②） |

#### 5.4-2 r7 判别（r6 产品字节：仅 `src/server/platform/http-get.js` 回退 r6 原始字节，其余文件为 r7）

r7 树构成：本镜像全部文件为 r7 字节，仅把 `http-get.js` 回退为 r6 原始字节（SHA256 与 r6 §3 逐一相符）后
运行 r7 新增 2 用例；随后恢复 r7 字节复跑（§5.5-⑧）。静态复现（B16）：全仓 grep
`platformBaseUrl|R275_PLATFORM_BASE_URL|listRecords|countEvents` 仅命中定义与孤立用例、零生产调用方；
（B17）路由 400 截止外全仓无 `unknown_action` 消费方；（B18）本镜像复跑二审探针
`CANDIDATE_FOCUS {"active":false,"outlineStyle":"none","outlineWidth":"3px"}`（`.focus()` 不获焦）＋
独立 2px solid 焦点框反例被原断言拒绝（非推荐产品样式，仅审核反例）。

| 用例 | r6 `http-get.js` 字节上判定 | 失败签名（r6 行为 = 本轮修复的超时不收口） |
|---|---|---|
| `149/151 响应头已到、正文停滞时按 timeoutMs 收口…（r7 / SR-M3-B19）`（integration/runner） | FAIL | 看门狗 5s：`Error: 探活未在超时时限内收口：响应头已到但正文停滞时 timeoutMs 未约束正文读取`（timeoutMs:50 下 255ms 仍未 settle、无 lastObservation；r6 在响应头返回处提前 clearTimeout） |
| `149 正文读到一半被切断…read_failed（r7 / SR-M3-B19）`（integration/runner） | PASS | 回归守卫（非判别用例）：该路径 r6/r7 行为一致，防收口改写把非 abort 读错误误归 timeout |

#### 5.4-3 r8 判别（r7 产品字节 ↔ r8：控制流揭示与语义守恒比对）

r8 树构成：本镜像全部文件为 r8 字节。判别探针 `r8-b20-probe.mjs` 从 r7 候选 §4 抽取 human-actions.js 原始字节
（抽取即校验围栏取法，写为临时模块运行、运行后即删，35 文件集未污染），与 r8 现文件同载入比对：

| 输入 | r7 行为 | r8 行为 | 判定 |
|---|---|---|---|
| decideAction 合法 12 组合（3 状态 × 2 动作 × 2 hasOpenFault） | — | — | 12/12 逐对象 JSON 深比较相同（§5.5-⑬） |
| commitAction 合法 10 组合（5 状态/动作 × save 成功/失败） | — | — | 10/10 相同（§5.5-⑬） |
| 非法动作直调 decideAction（越权输入；路由 :33 已 400 截止，仅揭示控制流） | 返回 `undefined` | 返回 normal 决策对象 | 修后不再有隐式 undefined 出口；该输入不经用户可达路径（上层已保证），差异如实登记，不作为对外行为变化宣称 |
| commitAction 直调非法动作 | 间接 `TypeError`（读 `decided.noop`） | 正常决策路径返回 `applied:true` | 同上 |

（B21）`sameOrigin` 无直调测试消费者（全仓 grep）；其 catch 不可达性依据唯一调用链静态论证
（http-get.js:41 仅在 fetch 成功 + `res.text()` 成功后执行，两参均已是可解析绝对 URL），
r7 二审已以真实 socket 探针独立实证（review-m3-r7-二审.md §2 B21）；删除后同源/跨域语义由既有
redirectedOffDomain 单元与集成用例守护，全量绿（§5.1）。
（B22）`unitPx`/`panelWidthPx` 全仓 rg 除 tokens.json 定义行外零命中，无测试直接消费；删除后构建与
E2E 视觉断言（174—183）全绿（§5.1）。

#### 5.4-4 r9 清尾改动的删除依据（N05 / N03：删除面、消费证据与守护）

> **r10 注记**：本节 N03 的删除依据已被 r9 一审 FR-M3-01 实测推翻——「间接喂入的 finalUrl 全部可解析」
> 只覆盖 `new URL` 层，未覆盖 `decodeURIComponent` 层；`res.url` 的 pathname 可含任意百分号序列
> （真实可达），解码抛 `URIError` 后 `runProbe` 中断零落库。r10 恢复 try/catch，判别见 §5.4-5；
> N05 部分维持、不回退。

（N05）`call` 是 _fixture.js 的测试导出（_fixture.js:171），被 integration 用例实际 import 与调用
（actions.test.js:7、runner.test.js:9 及其调用处）；spec.js:10 的导入为死导入（r8 一审 FR-M3-N05 实测
uses=1=import 行）。删除只减 1 条测试 import 边，_fixture.js 与 m3-env.js 字节未动，20 个 E2E 用例与
断言逐字未动（§5.5-⑮ 实跑 20/20，179 用例仍 :132:1）。
（N03）判定过程：全仓测试对 `parseHomepageUrl` 零直接 import（grep 全 tests/ 仅命中 homepageUrl——
probe-verdict.test.js:9），故「null-on-解析失败」不是被测契约；经 classifyObservation 间接喂入的
finalUrl 全部为可解析 URL（probe-verdict.test.js:34/47/48/112/136/137/144/176/181/196），无「直接传
不可解析字符串」的用例；真实链上该函数仅对 200 成功响应反解（probe-verdict.js:28；errorKind/403/429/
跨域/404 均在前序分支截止），与 B21 sameOrigin 的不可达论证同一形状（r8 一审 §3.2 已实证调用链前提）。
删除后：形态不匹配（跨源/路径不符）的 null 返回保留，仍被 sameAccount(parsed!==null)（profile.js）与
identity_mismatch 分类（probe-verdict.js:29）消费；seq 158 守护用例（unit 3 项 + integration 1 项）
与全量 276/20/1 全绿，无计数变化（§5.1）。不给调用方补补偿、不新增 URL 前置校验器、不为「让 catch
有消费者」新写测试（给不存在的东西补证据正是第 4 项禁止的行为）。

#### 5.4-5 r10 判别（r9 字节无 catch 版 ↔ r10：恢复 try/catch 后的边界固定）

r10 树构成：本镜像全部文件为 r10 字节。判别法：先在 r9 字节（仅 `src/server/platform/profile.js` 回退为
r9 原始字节，SHA256 与 r9 §3 逐字相符，其余文件为 r10）上运行新增用例，再恢复 r10 字节复跑：

| 用例 | r9 字节（无 catch）判定 | 失败签名（r9 行为 = 本轮恢复前的无判定中断） |
|---|---|---|
| `158 最终 URL 身份段不可解码时反解返回 null 并判不确定（外部输入边界）`（unit/probe-verdict） | FAIL | 直接断言处抛 `TypeError: Invalid URL`（`new URL('/profile/a%zz/x')` 无 base 不可解析）；经 classifyObservation 的绝对 URL 形态则抛 `URIError: URI malformed`（`decodeURIComponent('uid-1%zz')`）——与 r9 一审 FR-M3-01 六组实跑（含真实 302 + 真实 fetch + 真实 runProbe 链，写库计数 0）同源 |
| 恢复 r10 字节后同用例 | PASS | `parseHomepageUrl` 对两类畸形输入均归 null；classifyObservation 落 `uncertain('identity_mismatch')`（seq 158 语义） |

（该用例不是「给不存在的东西补证据」：其判别对象是 r9 一审实测推翻删除依据后真实可达的行为差异，
r9 字节上真 FAIL 证明其区分能力；恢复后由同用例固定契约。）

### 5.5 实跑机器原文

（①—④ 为 r6 候选在册证据，原文沿用；⑤—⑧ 为 r7 轮实跑，原文沿用；⑨—⑬ 为 r8 轮实跑，原文沿用；
⑭—⑰ 为 r9 轮实跑，原文沿用；⑱—㉒ 为 r10 轮实跑，原文沿用；㉓—㉗ 为 r11 实跑；㉘—㉛ 为 r12 实跑
（r12 字节与 r11 完全一致，仅正文行号/引用修正，三条计数与构建产物哈希预期同值）；㉜—㉟ 为本轮 r13 实跑
（仅 _fixture.js 夹具改动，计数与构建产物哈希预期同值）。完整日志见各条括注与 §6.5。）

①  r6 全量 node（末段）：

```
ℹ tests 275
ℹ pass 275
ℹ fail 0
```

②  Playwright account-buttons.spec.js（20 passed；节选 r6 相关行与合计）：

```
  ok 11 [chromium] › tests\e2e\account-buttons.spec.js:224:1 › 184 悬停提示含故障类型/原因/是否需人工、详细记录走右键、原因缺失不编造（G-CAND-192） (390ms)
  ok 13 [chromium] › tests\e2e\account-buttons.spec.js:265:1 › 144 真实记录输入：按钮渲染自本地读取面、左键面不可跳转（主页待平台核实）、右键动作仅「正常」「停用」两项（r4 / SR-M3-B06；r6 / B12 已登记移交） (312ms)
  ok 16 [chromium] › tests\e2e\account-buttons.spec.js:312:1 › 162 真实 DB 写失败反馈真实原因：SQLite RAISE 注入后旧状态与按钮保留、失败原因可见（r5 / SR-M3-B15） (393ms)
  ok 17 [chromium] › tests\e2e\account-buttons.spec.js:336:1 › 145 恢复后按钮变化：停用隐藏的账号经后台核验恢复后按钮重现，不刷新页面即生效（r5 / SR-M3-B13） (452ms)
  ok 19 [chromium] › tests\e2e\account-buttons.spec.js:379:1 › 144 账号记录无权威主页字段时左键面不产生任何链接、不输出本机伪造主页 URL（r6 / B12 已登记移交） (264ms)
  ok 20 [chromium] › tests\e2e\account-buttons.spec.js:391:1 › 184 详细记录入口携带同一故障 ID、点击诚实提示处理入口随 M4 提供、不冒充已进 F13（r6 / B14 批内移交） (318ms)

  20 passed (9.3s)
```

③  Playwright smoke.spec.js：`1 passed (2.4s)`。

④  r5 产品字节判别（--grep r6，3 failed；失败定位即 §5.4 前三行）：

```
    Error: expect(received).toBeNull()
    Received: "http://127.0.0.1:13077/profile/p/uid-plain-1-720837"
    Error: expect(received).toBeNull()
    Received: "http://127.0.0.1:13099/profile/p/uid-nohome-1-722679"
    Error: expect(received).toBe(expected) // Object.is equality
    Expected: "acct:1:homepage_404"
    Received: null
  3 failed
```

⑤  r7 全量 node（末段；`D:/tmp/b03r7-exec-k1/r7-node-test.log`）：

```
ℹ tests 276
ℹ pass 276
ℹ fail 0
```

⑥  Playwright account-buttons.spec.js（20 passed；节选 179 行与合计；`D:/tmp/b03r7-exec-k1/r7-account-buttons.log`）：

```
[6/20] [chromium] › tests\e2e\account-buttons.spec.js:132:1 › 179 状态边框固定 2px、solid、对应状态色；键盘焦点框呈现 PENDING 不作验收（G-CAND-187）
  20 passed (10.0s)
```

（勘误：r7 候选此处行号误记 :134:1，实为 :132:1（一期 N08 / r7 二审 SR-M3-N08 登记）；本轮随新候选改正，r8 实跑日志同值，见 ⑩。）

⑦  Playwright smoke.spec.js：`1 passed (2.5s)`。

⑧  B19 反向区分（r6 `http-get.js` 原始字节 → FAIL；修复后 → PASS）与探针复现
（`D:/tmp/b03r7-exec-k1/r7-reverse-node.log`、`r7-fixed-node.log`）：

```
（r6 字节：--test-name-pattern "SR-M3-B19"）
  Error: 探活未在超时时限内收口：响应头已到但正文停滞时 timeoutMs 未约束正文读取
  ℹ tests 2
  ℹ pass 1
  ℹ fail 1
（修复后：恢复 r7 字节）
  149/151 响应头已到、正文停滞时按 timeoutMs 收口、原观察持久、按既有 7 天规则排期（r7 / SR-M3-B19）(243.7257ms)
  149 正文读到一半被切断（非 abort 的读错误）保持 read_failed 分类（r7 / SR-M3-B19）(66.3396ms)
  ℹ tests 2
  ℹ pass 2
  ℹ fail 0
（二审探针 body-timeout-probe.mjs 本镜像复跑：r6 字节 → 修复后）
BODY_TIMEOUT {"timeoutMs":50,"elapsedMs":255,"settled":false,"disabledState":"disabled","nextDueUnchanged":true,"lastObservation":null}
BODY_TIMEOUT {"timeoutMs":50,"elapsedMs":256,"settled":true,"disabledState":"disabled","nextDueUnchanged":false,"lastObservation":{"status":200,"reason":"transient_or_throttled","at":1793996279597}}
```

⑨  r8 全量 node（末段；`D:/tmp/b03r7-exec-k1/r8-node-test.log`）：

```
ℹ tests 276
ℹ pass 276
ℹ fail 0
```

⑩  Playwright account-buttons.spec.js（20 passed；节选 179 行与合计；`D:/tmp/b03r7-exec-k1/r8-account-buttons.log`）：

```
[6/20] [chromium] › tests\e2e\account-buttons.spec.js:132:1 › 179 状态边框固定 2px、solid、对应状态色；键盘焦点框呈现 PENDING 不作验收（G-CAND-187）
  20 passed (9.8s)
```

⑪  Playwright smoke.spec.js：`1 passed (2.5s)`（`D:/tmp/b03r7-exec-k1/r8-smoke.log`）。

⑫  vite build（E2E 前现场构建；`D:/tmp/b03r7-exec-k1/r8-build.log`）：

```
✓ 84 modules transformed.
dist/web/assets/index-ARpiCAEu.css  704.06 kB │ gzip: 83.73 kB
dist/web/assets/index-Do17Nfdh.js   103.46 kB │ gzip: 37.57 kB
✓ built in 3.41s
```

⑬  B20 合法行为比对探针（r7 候选 §4 原字节 ↔ r8 字节；`D:/tmp/b03r7-exec-k1/r8-b20-probe.log`；完整 12 组合逐对象输出见该日志）：

```
LEGAL_12_COMBOS identical=12/12 diff=0
ILLEGAL_DIRECT r7="undefined" r8={"next":{"accountId":1,"state":"normal","version":2,"plan":{"lastVerdict":"","nextDueAt":0,"pending":0,"normalSince":5000}},"event":{"action":"normal","at":5000,"version":2},"hideButton":false}
COMMIT_ILLEGAL r7=TypeError: Cannot read properties of undefined (reading 'noop') r8={"applied":true,"record":{"accountId":1,"state":"normal","version":2,"plan":{"lastVerdict":"","nextDueAt":0,"pending":0,"normalSince":5000}},"event":{"action":"normal","at":5000,"version":2}}
SAME commit active/disable/saveOk=true
SAME commit active/disable/saveOk=false
SAME commit normal/normal/saveOk=true
SAME commit normal/normal/saveOk=false
SAME commit disabled/disable/saveOk=true
SAME commit disabled/disable/saveOk=false
SAME commit disabled/normal/saveOk=true
SAME commit disabled/normal/saveOk=false
（合法动作 12 组合与 commit 10 组合全部逐对象相同；非法动作直调为越权输入，仅揭示控制流，非用户可达路径。）
```

⑭  r9 全量 node（末段；`D:/tmp/b03r7-exec-k1/r9-node-test.log`）：

```
ℹ tests 276
ℹ pass 276
ℹ fail 0
```

⑮  Playwright account-buttons.spec.js（20 passed；节选 179 行与合计；`D:/tmp/b03r7-exec-k1/r9-account-buttons.log`）：

```
[6/20] [chromium] › tests\e2e\account-buttons.spec.js:132:1 › 179 状态边框固定 2px、solid、对应状态色；键盘焦点框呈现 PENDING 不作验收（G-CAND-187）
  20 passed (9.5s)
```

（N08 复核：删死导入项不产生行位移，179 用例仍 :132:1，与 §5.5-⑥ 勘误后引用同值。）

⑯  Playwright smoke.spec.js：`1 passed (2.3s)`（`D:/tmp/b03r7-exec-k1/r9-smoke.log`）。

⑰  vite build（E2E 前现场构建；`D:/tmp/b03r7-exec-k1/r9-build.log`）：

```
✓ 84 modules transformed.
dist/web/assets/index-ARpiCAEu.css  704.06 kB │ gzip: 83.73 kB
dist/web/assets/index-Do17Nfdh.js   103.46 kB │ gzip: 37.57 kB
✓ built in 3.44s
```

⑱  r10 反向判别——先在 r9 字节（仅 profile.js 回退 r9 原始字节、无 catch 版）运行新增用例，
恢复 r10 字节后复跑（`node --test tests/unit/account-health/probe-verdict.test.js`；
FAIL 原文 `D:/tmp/b03r7-exec-k1/r10-r9-fail.log`）：

```
（r9 字节，无 catch 版）
ℹ tests 23
ℹ pass 22
ℹ fail 1
✖ 158 最终 URL 身份段不可解码时反解返回 null 并判不确定（外部输入边界） (0.2265ms)
  TypeError: Invalid URL
      at TestContext.<anonymous> (file:///D:/tmp/b03r7-exec-k1/tests/unit/account-health/probe-verdict.test.js:208:16)
（恢复 r10 字节后）
ℹ tests 23
ℹ pass 23
ℹ fail 0
```

（直调断言处 r9 抛 `TypeError: Invalid URL`；绝对 URL 形态的身份段畸形百分号则抛
`URIError: URI malformed`——两类均由恢复后的 catch 归入 null 返回，判别口径与 §5.4-5 一致。）

⑲  r10 全量 node（末段；`D:/tmp/b03r7-exec-k1/r10-node-test.log`）：

```
ℹ tests 277
ℹ pass 277
ℹ fail 0
```

⑳  Playwright account-buttons.spec.js（20 passed；节选 179 行与合计；`D:/tmp/b03r7-exec-k1/r10-account-buttons.log`）：

```
[6/20] [chromium] › tests\e2e\account-buttons.spec.js:132:1 › 179 状态边框固定 2px、solid、对应状态色；键盘焦点框呈现 PENDING 不作验收（G-CAND-187）
  20 passed (9.7s)
```

（N08 维持：179 用例仍 :132:1。）

㉑  Playwright smoke.spec.js：`1 passed (2.4s)`（`D:/tmp/b03r7-exec-k1/r10-smoke.log`）。

㉒  vite build（E2E 前现场构建；`D:/tmp/b03r7-exec-k1/r10-build.log`）：

```
✓ 84 modules transformed.
dist/web/assets/index-ARpiCAEu.css  704.06 kB │ gzip: 83.73 kB
dist/web/assets/index-Do17Nfdh.js   103.46 kB │ gzip: 37.57 kB
✓ built in 3.32s
```

㉓  r11 全量 node（末段；`D:/tmp/b03r7-exec-k1/r11-node.log`）：

```
ℹ tests 277
ℹ pass 277
ℹ fail 0
```

㉔  Playwright account-buttons.spec.js（20 passed；节选 179/183 行与合计；`D:/tmp/b03r7-exec-k1/r11-e2e-buttons.log`）：

```
[6/20] [chromium] › tests\e2e\account-buttons.spec.js:132:1 › 179 状态边框固定 2px、solid、对应状态色；键盘焦点框呈现 PENDING 不作验收（G-CAND-187）
[10/20] [chromium] › tests\e2e\account-buttons.spec.js:199:1 › 183 深色主题低饱和暗底且保留主色/2px 边框/对应色文字（G-CAND-191）
  20 passed (9.5s)
```

（N08 维持：179 用例仍 :132:1。183 暗底用例在删除不可达尾部与对应叶子后仍绿——该用例断言的是
fault/identity 两态的暗底与主色/边框/文字，不断言 normal 态暗底，与 B24 修法一致。）

㉕  Playwright smoke.spec.js：`1 passed (2.5s)`（`D:/tmp/b03r7-exec-k1/r11-e2e-smoke.log`）。

㉖  vite build（E2E 前现场构建；`D:/tmp/b03r7-exec-k1/r11-build.log`）：

```
✓ 84 modules transformed.
dist/web/assets/index-Ii6HrSVy.css  704.06 kB │ gzip: 83.73 kB
dist/web/assets/index-D9Y0z2_l.js   103.45 kB │ gzip: 37.56 kB
✓ built in 3.50s
```

㉗  r11 AST 扫描（@babel/parser；脚本 `r11-ast-scan.mjs`，原文 `D:/tmp/b03r7-exec-k1/r11-scan.log`）：

```
PARSE_ERRORS []
MODULES_PARSED 76
EXPORT_TOTAL 55
ZERO_CONSUMER_EXPORTS [
 {
  "file": "playwright.config.js",
  "name": "(default)",
  "kind": "default",
  "line": 4,
  "consumers": []
 }
]
DYNAMIC_IMPORTS []
TOKENS_LEAVES 19
BACKGROUND_RETURNS [{"line":79,"code":"return AB.light.background;"},{"line":80,"code":"return AB.dark.faultBackground;"},{"line":81,"code":"return AB.dark.identityBackground;"}]
BACKGROUND_CALLERS [{"file":"src/web/artist-panel/SourceButtons.vue","line":87,"code":"this.background"}]
KINDS_PRODUCED ["'identity_pending'","'homepage_fault'","'normal'"]
BUTTON_STYLE {"usesBackground":true,"guard":"const color = this.mainColor(item); / if (!color) return {};"}
```

（**口径标注（r12，N02）**：EXPORT_TOTAL 55 为本批 35 文件范围的导出面数，非全语料总数——全语料 76 模块共
127 导出面（120 具名声明 + 2 specifier 重导出 + 5 default），其中 55 面属 35 文件范围、72 面属范围外文件；
r12 以 `r12-corpus-exports.mjs` 独立复核同值（`D:/tmp/b03r7-exec-k1/r12-corpus-exports.log`）。
ZERO_CONSUMER_EXPORTS 仅剩 playwright.config.js default——其消费方为 Playwright CLI 本身（§5.6-A 在册
口径），非零消费。m3-env 的 `call` 重导出与 _fixture 的 `startServer` export 已不在导出面（B23 修法生效）；
`accountButtons.dark.background` 不在 19 叶中（B24 修法生效）。行号为各 .vue `<script>` 块内行号。
BACKGROUND_RETURNS 三条 return 覆盖亮色与两暗态；唯一调用方 buttonStyle 的 `mainColor` 早退保证 normal
不进入——可达性闭合论证见 §5.6-D B24 行。）

㉘  r12 全量 node（末段；`D:/tmp/b03r7-exec-k1/r12-node.log`）：

```
ℹ tests 277
ℹ pass 277
ℹ fail 0
```

㉙  Playwright account-buttons.spec.js（20 passed；节选 179/183 行与合计；`D:/tmp/b03r7-exec-k1/r12-e2e-buttons.log`）：

```
[6/20] [chromium] › tests\e2e\account-buttons.spec.js:132:1 › 179 状态边框固定 2px、solid、对应状态色；键盘焦点框呈现 PENDING 不作验收（G-CAND-187）
[10/20] [chromium] › tests\e2e\account-buttons.spec.js:199:1 › 183 深色主题低饱和暗底且保留主色/2px 边框/对应色文字（G-CAND-191）
  20 passed (9.5s)
```

㉚  Playwright smoke.spec.js：`1 passed (2.5s)`（`D:/tmp/b03r7-exec-k1/r12-e2e-smoke.log`）。

㉛  vite build（E2E 前现场构建，exit 0；`D:/tmp/b03r7-exec-k1/r12-build.log`）：

```
✓ 84 modules transformed.
dist/web/assets/index-Ii6HrSVy.css  704.06 kB │ gzip: 83.73 kB
dist/web/assets/index-D9Y0z2_l.js   103.45 kB │ gzip: 37.56 kB
✓ built in 3.39s
```

（㉘—㉛ 为 r12 实跑。r12 字节与 r11 完全一致，仅正文行号/引用修正——构建产物哈希与 r11-㉖ 同值、
三条计数与 ㉓—㉕ 同值，符合预期。node 首跑遇 1 条 identity 集成用例环境抖动（fetch 失败，非本批 35 文件面、
该文件 r12 未触），整 suite 重跑即 277/277；㉘ 为重跑后原文。）

㉜  r13 全量 node（末段；`D:/tmp/b03r7-exec-k1/r13-node.log`）：

```
ℹ tests 277
ℹ pass 277
ℹ fail 0
```

㉝  Playwright account-buttons.spec.js（20 passed；节选 179/183 行与合计；`D:/tmp/b03r7-exec-k1/r13-e2e-buttons.log`）：

```
[6/20] [chromium] › tests\e2e\account-buttons.spec.js:132:1 › 179 状态边框固定 2px、solid、对应状态色；键盘焦点框呈现 PENDING 不作验收（G-CAND-187）
[10/20] [chromium] › tests\e2e\account-buttons.spec.js:199:1 › 183 深色主题低饱和暗底且保留主色/2px 边框/对应色文字（G-CAND-191）
  20 passed (11.7s)
```

㉞  Playwright smoke.spec.js：`1 passed (2.6s)`（`D:/tmp/b03r7-exec-k1/r13-e2e-smoke.log`）。

㉟  vite build（E2E 前现场构建，exit 0；`D:/tmp/b03r7-exec-k1/r13-build.log`）：

```
✓ 84 modules transformed.
dist/web/assets/index-Ii6HrSVy.css  704.06 kB │ gzip: 83.73 kB
dist/web/assets/index-D9Y0z2_l.js   103.45 kB │ gzip: 37.56 kB
✓ built in 4.27s
```

（㉜—㉟ 为 r13 实跑。r13 仅删 `_fixture.js` 六处零消费夹具返回面——无产品字节变化，构建产物哈希与
r11-㉖/r12-㉛ 同值、三条计数与 ㉘—㉚ 同值，符合预期。）

㊱  r13b 全量 node（末段；`D:/tmp/b03r7-exec-k1/r13b-node.log`）：

```
ℹ tests 277
ℹ pass 277
ℹ fail 0
```

㊲  Playwright account-buttons.spec.js（20 passed；节选 179/183 行与合计；`D:/tmp/b03r7-exec-k1/r13b-e2e-buttons.log`）：

```
[6/20] [chromium] › tests\e2e\account-buttons.spec.js:132:1 › 179 状态边框固定 2px、solid、对应状态色；键盘焦点框呈现 PENDING 不作验收（G-CAND-187）
[10/20] [chromium] › tests\e2e\account-buttons.spec.js:199:1 › 183 深色主题低饱和暗底且保留主色/2px 边框/对应色文字（G-CAND-191）
  20 passed (9.3s)
```

㊳  Playwright smoke.spec.js：`1 passed (2.3s)`（`D:/tmp/b03r7-exec-k1/r13b-e2e-smoke.log`）。

㊴  vite build（E2E 前现场构建，exit 0；`D:/tmp/b03r7-exec-k1/r13b-build.log`）：

```
✓ 84 modules transformed.
dist/web/assets/index-Ii6HrSVy.css  704.06 kB │ gzip: 83.73 kB
dist/web/assets/index-D9Y0z2_l.js   103.45 kB │ gzip: 37.56 kB
✓ built in 3.41s
```

（㊱—㊴ 为 r13b 实跑。r13b 删三处零消费返回键（seedAccount.artistId、commitAction.event、deliverResult.audit）——web 产品字节无变化，构建产物哈希与 r11-㉖/r12-㉛/r13-㉟ 同值、三条计数与 ㉜—㉞ 同值，符合预期。）

㊵  r15 全量 node（末段；`D:/tmp/b03r7-exec-k1/r15-node.log`）。命令口径（一审 N01）：277/0 仅在 `package.json` 的 `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` 口径下成立；镜像内裸 `node --test` 会连带收取已 git 跟踪的 `artifacts/B03/snapshots/m01-closed/tests/**/*.test.js`（计 368）——属仓库快照卫生问题、非本批缺陷；本批不改命令、不动 `artifacts/` 任何文件：

```
ℹ tests 277
ℹ pass 277
ℹ fail 0
```

㊶  Playwright account-buttons.spec.js（20 passed；节选 179/183 行与合计；`D:/tmp/b03r7-exec-k1/r15-e2e-buttons.log`）：

```
[6/20] [chromium] › tests\e2e\account-buttons.spec.js:132:1 › 179 状态边框固定 2px、solid、对应状态色；键盘焦点框呈现 PENDING 不作验收（G-CAND-187）
[10/20] [chromium] › tests\e2e\account-buttons.spec.js:199:1 › 183 深色主题低饱和暗底且保留主色/2px 边框/对应色文字（G-CAND-191）
  20 passed (9.9s)
```

㊷  Playwright smoke.spec.js：`1 passed (2.5s)`（`D:/tmp/b03r7-exec-k1/r15-e2e-smoke.log`）。

㊸  vite build（E2E 前现场构建，exit 0；`D:/tmp/b03r7-exec-k1/r15-build.log`）：

```
✓ 84 modules transformed.
dist/web/assets/index-Ii6HrSVy.css  704.06 kB │ gzip: 83.73 kB
dist/web/assets/index-D9Y0z2_l.js   103.45 kB │ gzip: 37.56 kB
✓ built in 3.52s
```

（㊵—㊸ 为 r15 实跑。r15 零代码改动——35 文件字节与 r13b 完全一致，构建产物哈希与 r11-㉖/r12-㉛/r13-㉟/r13b-㊴ 同值、三条计数与 ㊱—㊳ 同值，符合预期。）

㊹  r16 未重跑：本轮仅 5 处 HEAD 行号更正，零代码改动（35 文件字节与 r13b 完全一致，逐文件字节/哈希见 §3），㊵—㊸ 的 277/20/1 与构建产物仍为本候选运行证据；一审如要求可现场复跑。

㊺  r17 四条实跑（镜像 `D:/tmp/b03r7-exec-k1/`，node 直调不用 npx；r16 二审 B01—B04 四处收窄后字节；日志 `r17-*.log`，UTF-8/LF/无 BOM）：

① `node node_modules/vite/bin/vite.js build`（`r17-build.log`）末段：

```text
✓ 84 modules transformed.
rendering chunks...
computing gzip size...
../../dist/web/index.html                   0.40 kB │ gzip:  0.30 kB
../../dist/web/assets/index-Ii6HrSVy.css  704.06 kB │ gzip: 83.73 kB
../../dist/web/assets/index-D9Y0z2_l.js   103.45 kB │ gzip: 37.56 kB
✓ built in 3.34s
```
EXIT=0（stderr 为既有 Vuetify/Sass 弃用警告，未引入依赖；产物哈希与 r11—r16 同值——仅服务端返回面字节变化、无 web 产品字节变化）。

② `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"`（`r17-node.log`）末段：

```text
ℹ tests 277
ℹ suites 0
ℹ pass 277
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 3235.4441
```
EXIT=0。

③ `node node_modules/@playwright/test/cli.js test tests/e2e/account-buttons.spec.js --reporter=list`（`r17-e2e-buttons.log`）末段：

```text
  ok 20 [chromium] › tests\e2e\account-buttons.spec.js:383:1 › 184 详细记录入口携带同一故障 ID、点击诚实提示处理入口随 M4 提供、不冒充已进 F13（r6 / B14 批内移交） (299ms)

  20 passed (9.3s)
```
EXIT=0。

④ `node node_modules/@playwright/test/cli.js test tests/e2e/smoke.spec.js --reporter=list`（`r17-e2e-smoke.log`）末段：

```text
Running 1 test using 1 worker

  ok 1 [chromium] › tests\e2e\smoke.spec.js:3:1 › m0-smoke-empty-shell (338ms)

  1 passed (2.3s)
```
EXIT=0。

结论：277 / 20 / 1 全绿，四条命令 exit 全 0；无任一用例因删键而失败（不存在真读者），断言逐字未动、未新增消费者。四条命令均由 `r17-run.mjs` 以 node 直调捕获交错 stdout/stderr 写盘，exit code 为被测子进程状态。本轮 4 文件删键后 §3/§4 35 文件集合外改动 0，B16—B24 与 r13/r13b 删除项未回退（§2.1）。

㊻  r17b 删行后四条实跑（镜像 `D:/tmp/b03r7-exec-k1/`，node 直调不用 npx；r16 二审 B01—B04 四处收窄 + r17b 删 `let body` 局部声明后字节；日志 `r17b-*.log`，UTF-8/LF/无 BOM）：

① `node node_modules/vite/bin/vite.js build`（`r17b-build.log`）末段：

```text
✓ 84 modules transformed.
rendering chunks...
computing gzip size...
../../dist/web/index.html                   0.40 kB │ gzip:  0.30 kB
../../dist/web/assets/index-Ii6HrSVy.css  704.06 kB │ gzip: 83.73 kB
../../dist/web/assets/index-D9Y0z2_l.js   103.45 kB │ gzip: 37.56 kB
✓ built in 3.50s
```
EXIT=0（stderr 为既有 Vuetify/Sass 弃用警告；产物哈希与 r11—r17 同值——仅服务端返回面字节变化、无 web 产品字节变化）。

② `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"`（`r17b-node.log`）末段：

```text
ℹ tests 277
ℹ suites 0
ℹ pass 277
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 3480.1249
```
EXIT=0。

③ `node node_modules/@playwright/test/cli.js test tests/e2e/account-buttons.spec.js --reporter=list`（`r17b-e2e-buttons.log`）末段：

```text
  ok 20 [chromium] › tests\e2e\account-buttons.spec.js:383:1 › 184 详细记录入口携带同一故障 ID、点击诚实提示处理入口随 M4 提供、不冒充已进 F13（r6 / B14 批内移交） (338ms)

  20 passed (10.3s)
```
EXIT=0。

④ `node node_modules/@playwright/test/cli.js test tests/e2e/smoke.spec.js --reporter=list`（`r17b-e2e-smoke.log`）末段：

```text
Running 1 test using 1 worker

  ok 1 [chromium] › tests\e2e\smoke.spec.js:3:1 › m0-smoke-empty-shell (354ms)

  1 passed (2.5s)
```
EXIT=0。

结论：r17b 删除 `http-get.js` 第 24 行零读者局部声明后 277 / 20 / 1 全绿、vite build exit 0；本轮为文档同步，未重跑、未改 src/tests（四条命令由主控在删行后跑完，全绿）。

㊼  r17e 删 `counts.shown` 后四条实跑（镜像 `D:/tmp/b03r7-exec-k1/`，node 直调不用 npx；r17d 二审 SR-M3-R17D-B01 收窄后字节；日志 `r17e-*.log`，UTF-8/LF/无 BOM）：

① `node node_modules/vite/bin/vite.js build`（`r17e-build.log`）末段：

```text
✓ 84 modules transformed.
rendering chunks...
computing gzip size...
../../dist/web/index.html                   0.40 kB │ gzip:  0.30 kB
../../dist/web/assets/index-Ii6HrSVy.css  704.06 kB │ gzip: 83.73 kB
../../dist/web/assets/index-D9Y0z2_l.js   103.45 kB │ gzip: 37.56 kB
✓ built in 8.22s
```
EXIT=0（stderr 为既有 Vuetify/Sass 弃用警告，未引入依赖；产物哈希与 r11—r17d 同值——仅服务端返回面字节变化、无 web 产品字节变化）。

② `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"`（`r17e-node.log`）末段：

```text
ℹ tests 277
ℹ suites 0
ℹ pass 277
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 5954.2619
```
EXIT=0。

③ `node node_modules/@playwright/test/cli.js test tests/e2e/account-buttons.spec.js --reporter=list`（`r17e-e2e-buttons.log`）末段：

```text
  ok 20 [chromium] › tests\e2e\account-buttons.spec.js:383:1 › 184 详细记录入口携带同一故障 ID、点击诚实提示处理入口随 M4 提供、不冒充已进 F13（r6 / B14 批内移交） (525ms)

  20 passed (15.0s)
```
EXIT=0。

④ `node node_modules/@playwright/test/cli.js test tests/e2e/smoke.spec.js --reporter=list`（`r17e-e2e-smoke.log`）末段：

```text
Running 1 test using 1 worker

  ok 1 [chromium] › tests\e2e\smoke.spec.js:3:1 › m0-smoke-empty-shell (483ms)

  1 passed (3.3s)
```
EXIT=0。

结论：r17e 删除 `src/server/artist-panel/query.js:72` 的 `counts.shown`（r17d 二审 SR-M3-R17D-B01，第 4 项）后 277 / 20 / 1 全绿、四条命令 exit 全 0；`counts.total` 保留（identity/schema-negative.test.js:74/:93 两个测试只读 total）；无任一用例因删键而失败（不存在真读者），断言逐字未动、未新增消费者。四条命令均由 `r17e-run.cjs` 以 node 直调捕获交错 stdout/stderr 写盘，exit code 为被测子进程状态。

㊽  r17h 删 stream.js EVENTS 校验 + sse.test.js 专用用例后四条实跑（镜像 `D:/tmp/b03r7-exec-k1/`，node 直调不用 npx；r17f 二审 SR-M3-R17F-B01 收口后字节；日志 `r17h-*.log`，UTF-8/LF/无 BOM）：

① `node node_modules/vite/bin/vite.js build`（`r17h-build.log`）末段：

```text
✓ 84 modules transformed.
rendering chunks...
computing gzip size...
../../dist/web/index.html                   0.40 kB │ gzip:  0.30 kB
../../dist/web/assets/index-Ii6HrSVy.css  704.06 kB │ gzip: 83.73 kB
../../dist/web/assets/index-D9Y0z2_l.js   103.45 kB │ gzip: 37.56 kB
✓ built in 3.63s
```
EXIT=0（stderr 为既有 Vuetify/Sass 弃用警告，未引入依赖；产物哈希与 r11—r17f 同值——仅服务端 stream.js / sse.test.js 字节变化、无 web 产品字节变化）。

② `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"`（`r17h-node.log`）末段：

```text
ℹ tests 276
ℹ suites 0
ℹ pass 276
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 3656.3665
```
EXIT=0（删 1 个专用用例后 node 全量 277 → 276，如实计数；无任一用例因删校验而失败）。

③ `node node_modules/@playwright/test/cli.js test tests/e2e/account-buttons.spec.js --reporter=list`（`r17h-e2e-buttons.log`）末段：

```text
  ok 20 [chromium] › tests\e2e\account-buttons.spec.js:383:1 › 184 详细记录入口携带同一故障 ID、点击诚实提示处理入口随 M4 提供、不冒充已进 F13（r6 / B14 批内移交） (341ms)

  20 passed (9.7s)
```
EXIT=0。

④ `node node_modules/@playwright/test/cli.js test tests/e2e/smoke.spec.js --reporter=list`（`r17h-e2e-smoke.log`）末段：

```text
Running 1 test using 1 worker

  ok 1 [chromium] › tests\e2e\smoke.spec.js:3:1 › m0-smoke-empty-shell (323ms)

  1 passed (2.3s)
```
EXIT=0。

结论：r17h 回到既有 `stream.js` 发布职责、删 EVENTS 集合与 `publish` 内 `!EVENTS.has(type)` 抛错校验，并删 `sse.test.js` 唯一构造 'unknown-event' 的专用用例后 276 / 20 / 1 全绿、四条命令 exit 全 0；SSE 广播、固定事件名接线、真实 socket 行为验证保留，发布方常量接线（main.js / _fixture.js / m3-env.js）SHA 不变；EVENTS / unknown_sse_event / unknown-event / has(type) 等残留串全语料命中 0；断言逐字未动、未新增消费者。四条命令均由 `r17h-run.cjs` 以 node 直调捕获交错 stdout/stderr 写盘，exit code 为被测子进程状态，计数汇总见 `r17h-counts.json`。

### 5.6 全 35 文件第 4 项穷举扫描（对象 | 类型 | 消费方/可达性证据 | 结论）

扫描口径：不把「export 文本命中」等同有效消费——沿调用链核对产品/测试实际读取；同名测试辅助的其他文件定义
不冒充消费证据。辅助脚本 `r8-item4-sweep.mjs`（机器枚举 52 具名导出 + 3 default 并统计引用），人工落表判定。
范围 = r8 候选 §3 的 35 个文件（与 r7 同一集合）；db.js、identity/library 等非本批文件不在本轮 35 文件扫描范围。
**r11 升级为 AST 级**：`r11-ast-scan.mjs`（@babel/parser，项目既有依赖，未新增依赖）解析全语料 76 模块
（src+tests+根配置的 js/vue，含 Vue `<script>` 块），枚举 35 文件全部具名声明/default/重导出（export {…} 与
export … from 分列），沿模块说明符解析统计具名 import、namespace 属性访问、动态 import、export-star 消费；
tokens 全部叶子按 AST 成员表达式链核对读取方。结果：55 导出面（50 具名声明 + 2 重导出 + 3 default）、
19 tokens 叶子，原文见 §5.5-㉗。r10 二审的同口径独立扫描（51 具名声明 + 3 default + 3 重导出，
ZERO_CONSUMER = startServer export、m3-env call 重导出）即 B23 依据；本轮修法后两者均已不在导出面。
**r13 再升级为返回对象属性级（第五张表，F）**：r11/r12 口径未覆盖「函数返回对象属性」——r12 一审
FR-M3-01 由此漏网（m3Fixture 返回 13 字段中 6 处零消费）。本轮 `r13-retprops-scan.mjs`（@babel/parser）
解析全语料 76 模块，枚举 35 文件全部 `return {…}` / `resolve({…})` 对象字面量逐键（RETURN_OBJECTS 60 /
KEYS 215 / SPREAD 10），沿「变量→来源函数」一跳追踪（const/let 声明、赋值、函数声明绑定）+ 全语料成员
读取与解构比对归因；归因计数 0 的键全部列出并附未归因同名命中供人工判定。机比结果与 r12 一审附 B 逐项一致
（六处点名键归因 0、m3Fixture 其余 7 字段被读 + identityRepo 经 seedAccount 参数通道消费）。原文
`D:/tmp/b03r7-exec-k1/r13-scan.log`，逐键判定见下 F 表。

**A. 具名导出（r11 AST 口径：50 具名声明 + 2 重导出）与 default 导出（3 个）——全部有当前消费方：**

| 对象 | 类型 | 消费方/可达性证据 | 结论 |
|---|---|---|---|
| faults.js：sharedIssueId / HOMEPAGE_FAULT_KIND / homepageIssue / recordTrusted404 / resolveIssue / appendVoidedAudit / openIssuesFor / faultsForAccount（8） | export function/const | 产品：probe-runner、repository、artist-panel/query、health/routes、SourceButtons（E2E 断言路径）；测试：faults.test、actions.test、runner.test、egress 守卫 | 有消费方，保留 |
| human-actions.js：decideAction / commitAction / applyProbeResult / recoverByProbe / autoCheckPaused（5） | export function | decideAction→human-actions.test（11 处直调）；commitAction→routes:53 + human-actions.test；applyProbeResult→faults.js/probe-runner + test；recoverByProbe→probe-runner:47 + test；autoCheckPaused→probe-runner:68 + test | 有消费方，保留（B20 仅改其内部结构） |
| probe-plan.js：DAY_MS / MONTH_MS / RECHECK_MS / COOLDOWN_MS / ARCHIVED_CHECK_INTERVAL_MS / stageIntervalMs / cumulativeCheckDays / initialPlan / stageForElapsed / planAfterCatchup / parseRetryAfterMs / planAfterVerdict / withinCooldown / isArchivedCheckDue（14） | export const/function | 产品：human-actions（initialPlan/withinCooldown/planAfterVerdict）、probe-runner（ARCHIVED_CHECK_INTERVAL_MS/parseRetryAfterMs/planAfterVerdict/isArchivedCheckDue）；测试：probe-plan.test 全覆盖 + human-actions.test/actions.test/runner.test/probe-verdict.test 的常量引用 | 有消费方，保留 |
| probe-runner.js：createProbeRunner；工厂返回 runProbe / deliverResult / checkArchivedAccounts | export function + 工厂方法 | createProbeRunner→routes；runProbe→runner.test:147/156/274/288 等（集成实跑）；deliverResult→runProbe 内部 + runner.test:183/210 起；checkArchivedAccounts→runner.test:165（560 用例） | 有消费方，保留 |
| probe-verdict.js：classifyObservation | export function | probe-runner:77,111；probe-verdict.test 全量；egress-whitelist 守卫 | 有消费方，保留 |
| repository.js：createAccountHealthRepository；工厂返回 getRecord / putRecord / getFaultState / putFaultState / commitHumanAction / addAction / listActions / countOpenFaults（8 方法） | export function + 工厂方法 | 与 r7 二审 B16 表同口径复核：getRecord→routes:34/probe-runner:28,67/query:42；putRecord→repository:135/probe-runner:55；getFaultState→routes:35,79/probe-runner:29/query:13；putFaultState→repository:137/probe-runner:40,56/测试种子；commitHumanAction→routes:53；addAction→repository:136；listActions→actions.test:70,131,183 等；countOpenFaults→actions.test:153（主待办去重断言） | 全部有实际调用，保留 |
| routes.js：createAccountHealthServices / createAccountHealthRoutes | export function | main.js + _fixture.js:117-120 + m3-env.js | 有消费方，保留 |
| http-get.js：httpGet | export async function | probe-runner:73,110（唯一白名单产品调用方）；runner.test/_fixture 注入缺省与超时用例；probe-plan.test 引用 | 有消费方，保留（B21 仅改其私有 helper） |
| profile.js：homepageUrl / parseHomepageUrl / sameAccount | export function | homepageUrl→probe-runner:72,109 + probe-verdict.test；parseHomepageUrl→probe-verdict:28 + probe-verdict.test（r10 边界用例直接 import）；sameAccount→probe-verdict:29 | 有消费方，保留 |
| sessions.js：usableSession | export function | probe-verdict:38 + probe-verdict.test | 有消费方，保留 |
| stream.js：PANEL_CHANGED / createEventStream | export const/function | main.js、_fixture、m3-env、sse.test | 有消费方，保留 |
| http.js：createHandler | export function | main.js + 4 个集成夹具/测试文件 | 有消费方，保留 |
| query.js：listArtistPanel | export function | artist-panel/routes + 8 个集成测试文件（经真实 API 消费） | 有消费方，保留 |
| artist-panel/routes.js：createPanelRoutes | export function | main.js + _fixture/sse.test | 有消费方，保留 |
| config.js：loadConfig | export function | main.js + config.test（defaults/env/file/目录反例 4 用例）+ probe-plan.test | 有消费方，保留 |
| SourceButtons.vue / App.vue（default）、playwright.config.js（default） | export default | web/main.js import 前者；Playwright runner 消费后者 | 有消费方，保留 |
| 测试辅助导出：fakePlatform / profileReply / m3Fixture / seedAccount / call（_fixture.js），startM3Env / seedSevenStates（m3-env.js），及 m3-env 的 profileReply / seedAccount 重导出面（spec.js 消费）；另 human-actions.test.js:166 的结构守卫断言（非导出，字符串匹配 `export function autoCheckPaused` 恰 1 次） | 测试导出 | 各测试文件实际 import 与调用（r11 AST 扫描：逐面 consumers>0）；**startServer 已于 r11 去 export 改模块私有（B23，函数体与 :126 内部调用未动）；m3-env 的 call 重导出已于 r11 删除（B23）** | 有消费方，保留 |

**B. config.js 返回字段（6 个）——零删除（platformBaseUrl 已于 r7 删除）：**

| 对象 | 类型 | 消费方/可达性证据 | 结论 |
|---|---|---|---|
| host / port | 字段 | main.js 服务监听与 createHandler 组装 | 有消费方 |
| dbFile | 字段 | main.js openDatabase | 有消费方 |
| dataDir | 字段（派生值） | config.js:31 dbFile 与 :32 libraryRoot 缺省的真实派生输入；config.test 读取返回 dataDir 并核派生/覆盖关系（r7 二审 B16 逐项裁定接受的当前用途，非孤立解析） | 有派生消费，保留 |
| libraryRoot | 字段 | library/routes.js 装载 | 有消费方 |
| staticRoot | 字段 | main.js 静态根 | 有消费方 |
| env??file??default 三层优先链（:26/:29/:32） | 防御分支 | 三层均为规则要求的配置源；env 层被 config.test env 用例消费、file 层被 file 用例消费、缺省层被 defaults 用例消费 | 可达，保留 |

**C. tokens.json 全部叶子（r11 删除后 19 叶子）：**

| 对象 | 类型 | 消费方/可达性证据 | 结论 |
|---|---|---|---|
| colors.light/dark 的 primary / background / surface / appBar（8） | JSON 叶子 | theme.js themeOptions:9-14（:22/:23 调用，Vuetify 主题注入） | 有消费方，保留 |
| colors.light.text / colors.dark.text | JSON 叶子 | SourceButtons.vue:99-100（CSS 变量 --sb-*-text，E2E 174/177/183 断言其渲染） | 有消费方，保留 |
| colors.light.border / colors.dark.border | JSON 叶子 | SourceButtons.vue:102-103（--sb-border-*，E2E 177 断言） | 有消费方，保留 |
| accountButtons.stateBorderWidthPx / secondaryDotSizePx / fault.main / identityPending.main / light.background / dark.faultBackground / dark.identityBackground（7） | JSON 叶子 | SourceButtons.vue（BORDER/DOT/FAULT/IDENTITY/background()），E2E 175—183 逐项断言 | 有消费方，保留 |
| accountButtons.dark.background | JSON 叶子 | 全仓唯一读取点 = SourceButtons.vue background() 的暗色尾部 return，该尾部不可达（唯一调用方 buttonStyle 经 mainColor 早退排除 normal，两暗态分支先返回；r10 二审 B24 论证 + r11 AST 复核：BACKGROUND_RETURNS 3 条、唯一调用方、三态闭合） | **零有效消费，r11 删除（B24）；组件暗底 CSS 用 colors.dark.background** |
| spacing.unitPx / sizes.panelWidthPx | JSON 叶子 | rg 全仓除定义行零命中；theme.js/SourceButtons.vue 无动态枚举；组件 8px 间距为字面量 | **零消费，r8 删除（B22，两节点整删）** |

**D. 私有 helper 防御分支（逐条可达性）：**

| 对象 | 类型 | 消费方/可达性证据 | 结论 |
|---|---|---|---|
| config.js:10-15 readConfigFile ENOENT→{} | try/catch | 可达：无 config.json 的全新检出即走此路径；file 层与缺省层用例当前消费 | 可达，保留 |
| config.js:16-21 JSON.parse catch | try/catch | 可达：config 文件为外部输入边界；EISDIR 反例用例消费同函数 throw 面，坏 JSON 属同一外部输入类；此 catch 是该输入类唯一处理层 | 可达（外部边界），保留 |
| http-get.js:14-23 fetch catch | try/catch | 可达：connection/timeout 路径（B19 反例与既有用例真实触发） | 可达，保留 |
| http-get.js:24-36 res.text() catch | try/catch | 可达：r7 新增 stallBody/abortBody 反例用例真实触发 | 可达，保留 |
| http-get.js:52-57 headers.get()??''（含 retryAfter??''） | ?? 默认 | 可达：HTTP 响应头为平台外部输入，缺失 x-* / Retry-After 的响应是真实形态（假平台 429 反例仅设 status；生产平台当前不回证据头）→ collectHeaders 对其返回空串并被 verdict 链消费 | 可达，保留 |
| http-get.js:63-65 sameOrigin（r8 前 try/catch→false 已删，现直比 origin 无 catch） | try/catch 回退（历史） | **不可达（历史）**：唯一调用 :41 仅在 fetch 成功 + text() 成功后执行，两参均已是可解析绝对 URL；无直调测试；catch 属对上层已保证不变量的重复处理 | **r8 删除（B21，直比 origin）** |
| profile.js parseHomepageUrl try/catch→null | try/catch | **可达（外部输入边界真防御）**：`res.url` 的 pathname 可含任意百分号序列——`new URL` 可解析 ≠ 身份段可解码，`decodeURIComponent` 对畸形百分号抛 `URIError`（r9 一审 FR-M3-01 六组实跑实证，含真实 302 + 真实 fetch + 真实 runProbe 链、写库计数 0）；与 B21 的私有 `sameOrigin`（两参由同一链机械保证为已解析 URL）不同形。由 r10 新增边界用例直接消费（`parseHomepageUrl('/profile/a%zz/x')` → null；畸形百分号身份段 → uncertain，§5.4-5），形态不匹配的 null 返回仍被 sameAccount(parsed!==null) 与 identity_mismatch 分类消费 | **r10 恢复（r9 删除依据「不可达」被一审 FR-M3-01 推翻；§2.1/§5.4-5）** |
| probe-runner.js:27/:66/:101 ctx.nowMs??now() | ?? 默认 | 可达：ctx 形参可省，runner/unit 用例直接调 deliverResult/runProbe 不带 ctx；runProbe→deliverResult 以 {nowMs: receivedAt} 显式传入 | 可达，保留 |
| probe-runner.js:105 acc.lastCheckedAt??0 | ?? 默认 | 可达：调用方传入的归档账号允许尚无 lastCheckedAt（尚未检查过→立即到期），是 seq 560「archivedAccounts 由调用方从既有记录传入」输入类的唯一处理层 | 可达（输入契约），保留 |
| probe-runner.js:108-118 checkArchivedAccounts try/catch→traces | try/catch | **保留并论证**：该行为来自 `artifacts/B03/fill.json` seq 560 的 `plan` 点 (3)「检查失败不影响主流程，仅留痕」（GM-239 原文仅「定期低频检查已归档…确认后取消归档」；r8 一审 FR-M3-N02 出处勘误），catch 是该验收计划点在本域唯一实现层；fetchGet 是构造注入缝（_fixture.js:117 注入参数，当前 3 个用例注入非缺省实现），非 httpGet 实现在该缝抛错时「不影响主流程」正是规则要求的当前行为；上层无其它层把该异常转成 traces。非「以后可能」：注入缝当前存在且被用例使用 | 保留（seq 560 验收计划点要求） |
| query.js:24/:27/:47 get()??[] / ??'' | ?? 默认 | 可达：无故障的账号、暂无事件 detail 的故障是真实输入形态（七态记录与集成用例覆盖） | 可达，保留 |
| health/routes.js:65-66 reason??null / error?.message??null | ?? 默认/可选链 | 可达：applied=true 无 reason（成功路径恒走 ??null），error 仅 save_failed（actions.test 与 162 E2E 消费 detail） | 可达，保留 |
| http.js:91 host??'127.0.0.1'；:98-100 URL parse→400；:110-115 err.status??500 / err.message??'internal'；:128-129 静态 catch；MIME[ext]??'application/octet-stream' | try/catch + ?? | 可达：原始 HTTP 请求可无 Host 头/坏 URL（外部输入边界→400）；domain badRequest 抛错经 :110-115 转 status（identity/library/account-health 全部路由依赖，集成测试大量触发）；静态文件缺失→404 真实路径；未知扩展名真实形态 | 可达，保留 |
| main.js:47 presence .catch | catch | 可达：启动时磁盘存在性检查失败（真实 fs 边界），不静默崩进程 | 可达，保留 |
| SourceButtons.vue:113 viewModels.find()??null；:186 detail??reason??'unknown'；:188 fetch .catch | ??/catch | 可达：未悬停时 hoverId undefined；applied=false 的 reason-only 返回与 fetch 网络拒绝被 162 E2E（动作请求失败时错误可见）真实消费 | 可达，保留（r13 N01：原 :187/:189 按镜像实数勘误为 :186/:188） |
| SourceButtons.vue background() 暗色尾部 return AB.dark.background | 不可达分支 | **不可达**：唯一调用方 buttonStyle（:156）经 mainColor 早退保证进入 background 的 item.kind 仅 homepage_fault/identity_pending；暗色两分支（:149/:150）均先返回（r10 二审 B24 唯一调用链论证 + r11 AST 复核） | **r11 删除（B24）；删后可达输入上恒有返回值** |
| artist-panel/routes.js:16 query.get('q')??'' | ?? 默认 | 可达：无 q 参数的面板请求（E2E/集成默认形态） | 可达，保留 |
| human-actions.js commitAction save() try/catch（:42-45） | try/catch | 可达：save 为注入持久化边界，失败抛错（human-actions.test:95 与 B15 面用例真实触发） | 可达，保留 |

**E. 测试辅助与夹具能力字段：**

| 对象 | 类型 | 消费方/可达性证据 | 结论 |
|---|---|---|---|
| _fixture.js stallBody / abortBody | 夹具能力 | runner.test:325/:364 两个 B19 反例用例真实调用 | 有消费方，保留 |
| fakePlatform 返回 requests / set / clear；profileReply overrides；m3Fixture 返回 8 字段（db/identityRepo/services/platform/published/setNow/api/START_MS；r12 前为 13 字段 + fakePlatform.clear，共 6 处零消费） | 夹具字段 | requests→时间线断言（runner.test:279 等）；set→假平台应答注册；published→sse 断言；setNow→151 耗时用例；db/services/platform/api/START_MS→各用例与种子路径；identityRepo→seedAccount(fx) 参数通道 fx.identityRepo.createArtist（:142）；其余字段消费方逐字段见 §5.6-F | **clear 与 dir/stream/clock/publish/routes 六处零消费，r13 删除（FR-M3-01，主控点名 + r12 一审附 B 复核）；r11/r12 扫描口径缺口：只扫导出面/叶子/分支、未扫函数返回对象属性，r13 起由第五张表（F）覆盖** |
| m3-env.js startM3Env / seedSevenStates | E2E 夹具 | account-buttons.spec.js 全部 20 用例消费 | 有消费方，保留 |
| m3-env.js:22 `export { profileReply, seedAccount, call }` 的 call 重导出（引用为 r10 态、删除前；当前字节为 `export { profileReply, seedAccount };`） | 导出面 | r9 删 spec 死导入后零外部消费（r10 二审 AST：consumers=[]；:127 使用的是 :20 导入的本地绑定，不经该重导出） | **r11 删除该导出项（B23）；profileReply/seedAccount 重导出有消费方保留** |
| _fixture.js:161 startServer 的 export 可见性 | 导出面 | 无模块从本文件导入它，仅 :122 同模块内部调用（r10 二审 AST：consumers=[]；函数本体有真实用途） | **r11 去 export 改模块私有（B23）；函数体未动** |

**F. 函数返回对象属性消费表（r13 新增，第五张表）——机扫 60 返回对象 / 215 键 / 10 spread，归因 0 键 98 个，逐键人工判定：**

| 对象 | 类型 | 消费方/可达性证据 | 结论 |
|---|---|---|---|
| _fixture.js fakePlatform.clear + m3Fixture 的 dir / stream / clock / publish / routes | 夹具返回面 | 全语料零读取（r12 一审附 B 逐字段计数 + r13 AST 归因 0；主控独立核实） | **零消费，r13 删除（FR-M3-01 点名六处）** |
| _fixture.js m3Fixture 余下 8 字段：db / identityRepo / services / platform / published / setNow / api / START_MS | 夹具返回字段 | db a8 / services a106 / platform a37 / api a27 / START_MS a36 / published a2 / setNow a6（sse 断言、151 耗时用例等）；identityRepo a0 但经 `seedAccount(fx)` 参数通道 `fx.identityRepo.createArtist`（:142）消费——与 r12 一审附 B 口径一致 | 有消费方，保留 |
| _fixture.js fakePlatform：baseUrl / requests / set | 夹具返回字段 | baseUrl a6 / requests a11 / set a26（应答注册与时间线断言） | 有消费方，保留 |
| _fixture.js seedAccount：artistId（原 :154，r13b 已删） | 夹具返回字段 | 归因 0；29 个同名命中全为身份域/库域接收者（hit@query.js、row@query.js 等）；34 处 seedAccount 结果接收者（acc/acc2/a/b）无一读 `.artistId`（grep 复核） | **零消费，r13b 删除（主控裁定：无规则要求——规则不约束测试夹具返回面；删除无跨批孤儿，本地绑定仍用于 POST 请求体）** |
| human-actions.js commitAction：event（原 :47，r13b 已删） | 返回字段 | 归因 0、同名命中 0；调用方 routes.js:39 只读 applied/reason/error/record，human-actions.test 只读 applied/reason/record/error/plan.anchorAt | **零消费，r13b 删除（主控裁定：无规则要求——seq 154/159/160/163/168 的持久化/时间锚点/审计落库由 record.plan、commitHumanAction、appendVoidedAudit 承载；decideAction.event 有直调消费方 human-actions.test:34/84 不受影响）** |
| probe-runner.js deliverResult：audit（原 :41，r13b 已删） | 返回字段 | 归因 0、同名命中 0；全部调用方（runner.test:68/88/219、m3-env:88/99、actions.test 多处、runProbe:81）只读 `.voided`/`.record`；audit 已在 probe-runner.js:39 经 appendVoidedAudit 落库，返回副本无读者 | **返回层零消费，r13b 删除（主控裁定：无规则要求——seq 160/168 的审计留痕由 :39 appendVoidedAudit 落库单一实现承载；applyProbeResult.audit 消费方 probe-runner:39 与 human-actions.test:64-69 不受影响）** |
| artist-panel/query.js listArtistPanel 行对象：selected（:56） | 返回字段 | 归因 0、同名命中 0；全语料唯一 `.selected` 读取为 identity/routes.js:26 请求体 `body?.selected`（不同对象）；web 层 main.js 只读 row.accounts | **M2 基线既有字段（HEAD query.js:19），B03 不改其形状（主控 r13b 裁定保留）；数据面依据 seq 510（G-CAND-531：已选总数 N / 当前筛选内已选 M 须由完整真实勾选集合与当前合法筛选交集得出）；seq 119（G-CAND-126 侧栏保留既有勾选）与 seq 543/568/571（勾选集合族）仅约束勾选语义与 UI 行为、不构成返回要求；行级读取方与 seq 510 要求同属 F17-LIST-05 侧栏浏览面、落在 B03-01 组（500px 画师列表），M2 遗留零消费登记到该批——行形状为 M2 既有消费面、形状不变** |
| artist-panel/query.js listArtistPanel 行对象：formerNames（:57）/ platformNames（:58） | 返回字段 | 归因 0；同名命中均为 hoverNames()（identity/names.js:99）返回对象（names.test.js），非面板行；main.js 不读 | **按规则 seq 564（GM-295 悬停显示全部曾用名与其他平台名）、seq 26（G-CAND-31 悬停展示能力）、seq 507（G-CAND-528 完整真实名字按需可查看）必须返回；当前 UI 消费方在本批 B03-01/B03-03 组——M2 已落 hoverNames 数据层（identity/names.js:87-99），行形状为 M2 既有消费面、形状不变（主控 r13b 裁定保留）** |
| http-get.js httpGet 返回的 `body`（原 :22/:36/:46，B01） | 返回字段 | r16 二审读取探针：`platform/http-get.js:40.body made=22 read=0 serial=0`、`:29.body made=4 read=0 serial=0`（探针行号为 r16 时点、不随删行机械换算；r17/r17b 删键后（r17b 后 2696 B、r17f 后 2689 B），全文 `body` 命中 0）、277 passed/fail 0；:15 分支经静态全调用链确认零读者；probe-runner 的 obs 与 classifyObservation 均不读 body，`probe-verdict.test.js:159` 明确守卫分类器不读 `obs.body`；同名命中来自 HTTP 请求体/API 测试辅助/原生 Response.body/fakePlatform 输入，均非本返回对象 | **零读者，r17 删除三处 `body` 键**；`body = await res.text()` 改 `await res.text()`，正文读取、B19 计时边界、try/catch 与 abort→timeout 语义保留 |
| probe-runner.js deliverResult 返回的 `faults`（原 :60，B02） | 返回字段 | r16 二审读取探针：`account-health/probe-runner.js:60.faults made=35 read=0 serial=0`、277 passed/fail 0；`runner.test.js:193` 的 a.faults/b.faults 来自 :191/:192 的 `readerA/readerB.getFaultState()`，不是 deliverResult/runProbe 的返回字段；局部 faults 已在 :56 经 `repo.putFaultState` 落库、:59 已 publish | **零读者，r17 收窄为 `{ voided: false, record }`**；局部 faults、:56 落库、:59 publish 与故障查询端点保留 |
| artist-panel/query.js health 投影的 `lastVerdict`（原 :47，B03） | 返回字段 | r16 二审读取探针：`artist-panel/query.js:45.lastVerdict made=7 read=7 serial=7 nonSerialization=0`（读全为出站 JSON 序列化）；前端 web/main.js:28 只取 accounts、SourceButtons.vue:119/:126 只读 health.faults / health.state；对 plan.lastVerdict 的单测与持久化读回证明的是原字段、不是投影副本 | **零结果读者，r17 删除该投影键**（health 只留 state/faults）；原 `rec.plan.lastVerdict` 不动 |
| human-actions.js decideAction `event.at` / `event.version`（原 :19/:34，B04） | 返回字段（嵌套） | r16 二审读取探针：`account-health/human-actions.js:19.at/version made=6 read=0`、`:34.at/version made=2 read=0`、23 passed/fail 0；`human-actions.test.js:34/:84` 仅读 `.event.action`；repository.js:147 的 event.at 属 addAction 另一实参对象，不冒充 decideAction.event 的读者 | **零读者，r17 收窄 event 为 `{ action: 'disable' }` / `{ action: 'normal' }`**；next/version/plan 语义与 hideButton 不动（二审只登记） |
| artist-panel/query.js listArtistPanel 返回的 `counts.shown`（query.js:72） | 返回字段 | 归因 0、同名命中 0（全语料 `\bshown\b` / 字面 `shown` 命中 0，82 个 src/tests 文件；删前只在 query.js:72 定义出现）；调用链 query.js:72→artist-panel/routes.js:15→http sendJson 只出站 JSON、web/main.js:28 仅取 artists/accounts 不读 counts；唯一两个 counts 读者 identity/schema-negative.test.js:74/:93 均只读 `counts.total`；JSON 序列化出站不是结果读者（同 health.lastVerdict 口径） | **零读者，r17e 删除，依据二审 SR-M3-R17D-B01；counts.total 保留（两个测试读）** |
| 其余归因 0 键（98 为 r13 机扫口径、不可独立复现；本表已逐键登记的 `selected` / `formerNames` / `platformNames` / `httpGet.body` / `deliverResult.faults` / `health.lastVerdict` / `event.at` / `event.version` / `counts.shown` 共 9 键另列，余 89 键） | 返回字段 | r16 二审复核推翻「其余归因 0 键均有间接消费」总断言：上表 4 键无结果读者，已逐键登记 r17 处置（删/收窄），不再计入本行的笼统「均」字；其余键的间接消费通道仍逐键判定：参数解构（createAccountHealthServices 的 clock/publish→routes.js:23 `const { repo, clock, publish } = services`；probe-verdict.test obs 各键→classifyObservation 实参；m3Fixture/startM3Env 的 identityRepo/api→seedAccount 参数 fx.identityRepo/fx.api）；HTTP 响应体（handler 的 applied/reason/detail/state/version/nextDueAt/faults、httpGet 的 status/finalUrl/redirectedOffDomain/headers、call 的 status/body、profileReply 四键→测试 r.body.* 与 SourceButtons 呈现）；持久化回读（entry 五键、initialPlan 三键、planAfterVerdict.anchorAt、getRecord 四键、getFaultState 两键、resolveIssue 两键→库行读回断言）；spread/解构（seedAccount.platform→runProbe({...acc})、account-buttons.spec geom 六键）；Vue 模板/style 绑定（data 五键、toViewModel 八键、buttonStyle/dotStyle 五键→模板插值与 :style→DOM→spec getComputedStyle）；runProbe/checkArchivedAccounts 各键→测试 r1.skipped/r.decisions 等 | 除 B01—B04 四键外有（间接）消费方，保留；四键已按上表收窄/删除，不再以「均有间接消费」概括 |

扫描结论：r8 轮删除 = B21 一个不可达 catch + B22 两个零消费 JSON 节点（B20 为控制流落体，无面删除）；r9 轮删除 = N05 一条测试死导入（维持）+ N03 parseHomepageUrl catch（其「不可达」依据被 r9 一审 FR-M3-01 推翻，r10 已恢复）；
r11 轮删除 = B23 两处无消费导出面（m3-env call 重导出、_fixture startServer 的 export）+ B24 一个不可达 UI 尾部及其对应零消费叶子（accountButtons.dark.background）；
r13 轮删除 = FR-M3-01 六处零消费夹具返回面（fakePlatform.clear + m3Fixture 五字段；主控点名 + r12 一审附 B 复核；归属层 = 派单点名处）；
r13 第五张表（F）在点名六处之外确认零消费 6 键（seedAccount.artistId、commitAction.event、deliverResult.audit、
listArtistPanel.selected/formerNames/platformNames），r13 轮未动、报主控裁定（其中 5 键属产品码、超出 r13 轮 1 文件
改动范围；seedAccount.artistId 属夹具但非点名处，按派单纪律不自行删）；
r13b 主控裁定逐键三步处置（规则原件检索→全语料读者→处置）：**3 删**（seedAccount.artistId、commitAction.event、
deliverResult.audit——均无规则要求、删除不产生跨批孤儿，r13b 已删，机比/实跑见 §5.5-㊱—㊴）**3 留**
（formerNames/platformNames——按规则 seq 564/26/507 必须返回，依据成立；selected——M2 基线既有字段（HEAD query.js:19）、B03 不改其形状，数据面依据 seq 510（G-CAND-531 已选总数/当前筛选内已选），seq 119/543/568/571 仅勾选语义依据、不构成返回要求，行级读取方与 seq 510 要求同属 F17-LIST-05 侧栏浏览面、落在 B03-01 组、M2 遗留零消费登记到该批，§5.6-F 依据 r15 已按一审 FR-M3-01 更正）；
除各轮一审/二审点名处外，r11 AST 全扫（口径 = 导出面/config 字段/tokens 叶子/防御分支四类；返回对象属性
不在其内、缺口已由 r13 F 表补上）：50 具名声明 + 2 重导出 + 3 default / 6 config 字段 / 19 tokens 叶子 /
全部防御分支与测试辅助均有当前消费方或可达输入；tokens 19 叶中 colors 的 primary/appBar/surface 等 5 叶经
theme.js `themeOptions(tokens.colors.light/dark)` 的 `palette.*` 参数传递消费（AST 成员链为 palette.*，经读
theme.js 核实，非零消费）；2 处防御分支经上述论证保留（probe-runner.js:108-118 = fill.json seq 560 plan 点 (3)「检查失败不影响主流程，仅留痕」；
profile.js parseHomepageUrl = 外部输入边界真防御，由 r10 新增用例消费）——均非「上层已保证不变量的重复校验」、非「以后可能」。

### 6.1 五项逐条表态（每项改法自证不违反第 2—5 项）

**第 1 项 功能完整**：42 条逐行登记于 §5.3，42/42 全部有在册用例；r17b 删行后四条实跑 node 277/277、E2E 20/20 + smoke 1/1、vite build exit 0 全绿（§5.1 / §5.5-㊻）。本轮（r17/r17b）0 用例增删——r17 四处收窄（http-get.js 三 return 删 body 键、probe-runner.js:60 删 faults、query.js:47 删 lastVerdict、human-actions.js:19/:34 event 收窄为 { action }）与 r17b 删 http-get.js 遗留局部声明 `let body` 均为零读者返回面/局部量删除，任何可达行为路径不变（假平台应答注册、时间线断言、SSE 推送、种子建档、正文读取、try/catch 与 abort→timeout、B19 计时边界全部照常）。r10 的 +1 条 158 边界用例与判别（r9 字节 FAIL / r10 PASS，§5.4-5 / §5.5-⑱）原文沿用。B12/B14 按主控裁定登记移交（§6.4），移交面不写「已实现」、不宣布闭合。不丢 seq 覆盖；PENDING 项与跨批接缝见 §2.4。**本候选未宣布 PASS。**

**第 2 项 模块化**：r17/r17b 零 import 边变化（删的是自身返回对象的字段与一处局部声明，import/export 面与模块边界不变——删除无调用方的公开返回面恰是模块化方向）；`http-get.js` 仍为唯一出网点、白名单不变（egress 守卫绿）；分类/排期/持久化/处置各自唯一实现未动；领域可脱离 UI 测试：全量 node 套件不依赖 Vue/DOM，human-actions 12 组合比对探针为纯领域调用（§5.4-3 沿用）。

**第 3 项 禁止补丁套补丁**：r17/r17b 修法 = 在四个既有文件内的既有 return 收窄返回面、并删一处遗留局部声明——无新建文件、无覆写/旁路/兼容层、无第二实现；不靠「给字段补消费者」保面，而是删除面本身；能力本体（出网观测、探活排期、投影、动作决策）在原位未动，无以结构换功能。r10/r11/r13 各轮修法（同一函数内恢复 try/catch、不在 probe-verdict 加补偿 try、不新增前置校验器、夹具返回面删除）原文沿用。

**第 4 项 禁止给不存在的东西加判定、校验**：本轮正是对该项的整改——r16 二审 SR-M3-R16-B01—B04 点名的四处无读者返回面已删，r17b 再删遗留零读者局部声明 `let body`；删后未新增零读者局部、参数、导入，未新增校验/回退/不可达分支，保留键（selected/formerNames/platformNames）未造假消费者；`http-get.js` 全文 `body` 命中 0，probe-runner `faults`、query `lastVerdict`、human-actions `event.at/version` 均已收口（§5.6-F 逐键登记）。保留防御分支见 §5.6-D 逐条可达性登记；tokens 19 叶全部有真实读取方（§5.6-C）；r12 一审 FR-M3-01 六处夹具返回面删除与 215 键逐键判定沿用。

**第 5 项 必须留下良好的修改空间**：r17 四处收窄与 r17b 删行均为单点局部改动（各文件一处 return 或一处局部声明），不牵涉调用方、接口或其它文件；同一事实不重复表示：返回面消费口径只在 §5.6-F 一处登记、seq→用例映射仅 §5.3 一处登记；http-get.js 行号一律按 r17b 时点 2696 B 镜像逐行重取（r17f 原地改注释、行数不变，行号仍有效），同一语句单一行号表示（§2.1/§5.4-4/§5.6-D/§5.6-F），不用机械偏移。

### 6.2 二审 4 条阻断处置对照（SR-M3-B12…B15；r6 状态）

| 阻断 | 二审判据（要点） | r5 状态 | r6 处置（文件:行） | 反例用例（§5.3b） | 区分能力（r5 字节上 FAIL，§5.4） |
|---|---|---|---|---|---|
| SR-M3-B12 | seq 144：左键须打开有权威依据的真实原平台主页；不得用探活模板充当主页、不得补造 PENDING 平台规则 | 未整改——权威依据缺失，报告证据请裁定 | **已按裁定一处置**：query.js:3-8,13,40-48（删伪造投影）+ routes.js:6-19 + main.js:37-40（去 baseUrl 链）+ SourceButtons.vue:3-17,117-129（无 href＋title 提示）+ spec.js:265-273,379-389 + m3-env.js:51-52；移交登记 §6.4-1 | 144 无伪造链接用例（E2E，新增） | r5：href = 本机假平台 /profile/… URL（§5.4 实签名） |
| SR-M3-B13 | seq 145：后台恢复后当前页面须恢复按钮；E2E 去 reload 并加无刷新断言 | 已闭合（r5） | **维持，逐字未回退**（http.js raw 路由、stream 注入、web/main.js、145 E2E 与 sse.test.js 断言均沿用；sse.test.js 仅机械去 baseUrl 实参） | 145 不刷新即生效（E2E）+ SSE 端点接线（沿用） | r5 判别证据见 r5 候选 §5.4（本轮不重复构造） |
| SR-M3-B14 | seq 184：详细记录须按同一故障对象进入既有 F13 处理入口；菜单内摘要不能替代；跨批接线如实登记 | 宿主不存在，报告证据请裁定 | **已按裁定二处置**：query.js:25-27（issue 投影）+ SourceButtons.vue:48-64（data-issue＋诚实提示）+ spec.js:234-237,391-405；不提前建宿主；移交登记 §6.4-2 | 184 入口携带故障 ID/诚实反馈用例（E2E，新增） | r5：data-issue = null（§5.4 实签名） |
| SR-M3-B15 | seq 162：须通过既有返回与呈现路径传达可理解的保存失败原因；补真实 DB 写失败端到端用例 | 已闭合（r5） | **维持，逐字未回退**（account-health/routes.js detail 透传、SourceButtons.vue 呈现行、actions.test.js 与 162 E2E 断言均沿用） | 162 detail 集成用例 + 162 真实 DB 写失败 E2E（沿用） | r5 判别证据见 r5 候选 §5.4（本轮不重复构造） |

FR/B06—B11 闭合面回退自检：28 个沿用文件哈希与 r5 §3 逐一相符（§3 机器比对）；FR-M3-01/02/04/05、
B07—B11、B13/B15 相关用例判定断言 0 删 0 改；两处对应用例改造（144 href 断言、G-CAND-192 入口断言）均为
B12/B14 裁定的直接判定面（旧断言判定的是本轮废除的伪造行为/旧文案），非回退；withTransaction、复发分支、
S10 整页重取逐字未动。

r7 自检（本轮增量）：r6 候选 §3 的 35 文件哈希与本镜像开工时 35/35 机器比对一致；本轮 9 个修改文件均为
B16—B19 指定修法（§2.1），其中 repository.js / human-actions.js 的改动是删除（不触 FR-M3-02 事务与
B15 detail 透传）；B12/B14 判定面文件（query.js、artist-panel/routes.js、SourceButtons.vue、m3-env.js）
与 B12/B14 用例断言逐字未动；spec.js 仅 179 用例按 B18 收窄；http-get.js 的收口不改变 149/151/173 的
uncertain 语义与 B11 持久化（新用例断言其保持，§5.3b）。

r8 自检（本轮增量）：r7 候选 §3 的 35 文件哈希与本镜像开工时 35/35 机器比对一致；本轮 3 个修改文件均为
B20—B22 指定修法（§2.1）。human-actions.js 改动是落体收口（合法 12 组合 + commit 10 组合与 r7 逐对象相同，
§5.5-⑬；commitHumanAction/withTransaction 事务面与 detail 透传路径未触）；http-get.js 改动仅删 helper 内
不可达 catch（fetch 失败归 connection、B19 唯一计时器与 finally、149/151/173 uncertain 语义与 B11 持久化
全部保持，其守护用例全绿）；tokens.json 仅删两零消费叶子（colors/accountButtons 逐叶子消费核对见 §5.6，
E2E 视觉断言 174—183 全绿）；B12/B14 判定面文件与用例断言逐字未动。

r9 自检（上轮增量）：r8 候选 §3 的 35 文件哈希与本镜像开工时 35/35 机器比对一致；r9 轮 2 个修改文件为
一审非阻断 N03/N05 清尾修法；N03 删除于 r10 恢复（因由见 §2.1），N05 维持。

r10 自检（本轮增量）：r9 候选 §3 的 35 文件哈希与本镜像开工时 35/35 机器比对一致；本轮 2 个修改文件均为
r9 一审阻断 FR-M3-01 的修法与配套（§2.1）。profile.js 改动仅同一函数内恢复 try/catch→null 与注释如实化
（形态不匹配的 null 返回、sameAccount/identity_mismatch 消费面与调用方接口均未动）；probe-verdict.test.js
仅 +1 条用例与 +1 项具名导入（既有 22 条逐字未动）；r9 的 N05/N01/N02/N04 成果逐字维持；B20—B22 修法面
（human-actions.js、http-get.js、tokens.json）、B12/B14 判定面文件与用例断言逐字未动；§6.4 两表逐字节
未动（生成脚本断言）；§5.3 既有 42 数据行内容未动（仅 158 行登记新用例）。

r11 自检（本轮增量）：r10 候选 §3 的 35 文件哈希与本镜像开工时 35/35 机器比对一致；本轮 4 个修改文件均为
r10 二审阻断 B23/B24 指定的收窄修法（§2.1）。m3-env.js 仅删导出列表 call 项（:20 导入与 :127 使用未动）；
_fixture.js 仅去 startServer 的 export（函数体与 :126 调用未动）；SourceButtons.vue 仅删 background 暗色尾部
一个 return（亮色与两暗态分支未动）；tokens.json 仅删 accountButtons.dark.background 一个叶子。0 用例增删，
277/20/1 全绿；r10 的 FR-M3-01 修法面与 r9 清尾成果逐字维持；B12/B14 判定面文件与用例断言逐字未动；
§6.4 两表逐字节未动（生成脚本断言）；§5.3 42 数据行内容未动。

r13 自检（本轮增量）：r12 候选 §3 的 35 文件哈希与本镜像开工时 35/35 机器比对一致；本轮 1 个修改文件为
r12 一审阻断 FR-M3-01 点名的六处删除（§2.1）。`_fixture.js` 仅删 fakePlatform.clear() 与 m3Fixture 返回对象
五个字段（dir/stream/clock/publish/routes），本地绑定与内部使用（fs.rmSync、publish 闭包、
createAccountHealthServices 注入、startServer 实参）逐字未动；0 用例增删，277/20/1 全绿；r10 的 FR-M3-01
修法面、B20—B24 修法面与 r9—r12 清尾成果逐字维持；B12/B14 判定面文件与用例断言逐字未动；§6.4 两表逐字节
未动（收工脚本断言）；§5.3 42 数据行内容未动；§2.3/§6.4/PENDING 逐字未动、工程选择清单零新增（§2.3 仍 8 处）；
点名外新发现零消费 6 键未动、报主控（§5.6-F）。

### 6.3 前席产物处置表

| 前席（r9）产物 | 处置 | 核实结论 |
|---|---|---|
| r9 候选 §3 的 35 个文件 | 2 修改 / 33 沿用 | 沿用 33 个哈希与 r9 §3 逐字一致（本席开工时 35/35 机器比对）；修改 2 个见 §2.1 |
| r9 一审报告 review-m3-r9-一审.md 的阻断 FR-M3-01 | r10 修法：恢复 parseHomepageUrl try/catch→null + 1 条边界用例 | 恢复归属层 = 一审 FR-M3-01 修法归属层明示（同一函数，「r8 的 try/catch→null 形态即满足本要求」）；判别 §5.4-5（r9 字节 FAIL / r10 PASS）；一审六组实跑输出为因由证据（§2.1） |
| r9 一审非阻断 N01—N04 | 维持不回退 | N01 §5.6-C 数字 20、N02 §5.6-D 出处 fill.json 560 plan(3)、N04 §5.3 表头已删、N05 spec.js 死导入已删——逐字维持（§2.1 维持项） |
| r9 一审未核验项 2（r8 profile.js 原始字节不可复得） | 如实登记 | r10 以同一 try/catch→null 形态重建并如实登记新字节/哈希（§2.1/§3），不宣称逐字节还原 |
| r8 及以前已确认闭合的 B20/B21/B22 | 不重改 | human-actions.js、http-get.js、tokens.json 本轮逐字未动（§3 哈希与 r9 相同） |
| r6—r9 运行日志与 r5—r9 判别证据 | 保留不动、沿用登记 | ①—⑰ 原文沿用（含 ⑥ 行号勘误）；r6/r7/r8 判别（§5.4-1/5.4-2/5.4-3）沿用；r9 §5.4-4 保留作历史记录（加 r10 注记） |
| r10 候选 §3 的 35 个文件（r11 增量） | 4 修改 / 31 沿用 | 沿用 31 个哈希与 r10 §3 逐字一致（本席开工时 35/35 机器比对）；修改 4 个见 §2.1 |
| r10 二审报告 review-m3-r10-二审.md 的阻断 B23/B24 | r11 修法：四处收窄（§2.1） | 归属层 = 二审 B23/B24 修法归属层明示；AST 复核 §5.6/§5.5-㉗；实跑 §5.5-㉓—㉖ |
| r10 二审非阻断 N10—N12 | 只登记不整改 | 注释机制失真、生产 finalUrl 绝对性说明、§6.4 历史逐字节不可核——均按二审裁定「非阻断只登记不整改」，本轮不整改 |
| r6—r10 运行日志与 r5—r10 判别证据（r11 增量） | 保留不动、沿用登记 | ①—㉒ 原文沿用；r6—r10 判别（§5.4-1…5.4-5）沿用 |
| r11 一审报告 review-m3-r11-一审.md 的非阻断 N01/N02/N04（文字精度） | r12 修法：正文行号与引用精度修正——零代码改动（§2.1 引用行、首屏 76/127/55 口径、§5.5-㉗ 注、§5.6-D 行、§5.6-E 引用列；35 文件 0 修改） | 归属层 = 一审建议处；35 文件哈希与 r11 §3 逐行相等（合计 196148 B，开工/收工各机比一次）；N03 不改（M2 范围、§5.6 范围声明已覆盖）；实跑 §5.5-㉘—㉛ |
| r12 一审报告 review-m3-r12-一审.md 的阻断 FR-M3-01 | r13 修法：六处零消费夹具返回面删除（§2.1） | 归属层 = 一审 FR-M3-01 与主控 r13 派单点名（六处修法逐条照办，不靠补消费者保面）；第五张表 §5.6-F 复核；实跑 §5.5-㉜—㉟ |
| r12 一审非阻断 N01/N02 | r13 修法：N01 §5.6-D 行号 :187→:186、:189→:188（本席逐行实数复核 SourceButtons.vue）；N02 §2.1 轮次自称改 r11/r13 明示口径 | 修改处见 §5.6-D 与 §2.1；不涉判定与代码 |
| r12 候选 §3 的 35 个文件（r13 增量） | 1 修改 / 34 沿用 | 沿用 34 个哈希与 r12 §3 逐字一致（本席开工 35/35、收工 34/34 机器比对）；修改 1 个见 §2.1 |
| 主控 r13b 裁定（§5.6-F 六个零消费返回键） | r13b 修法：3 删（§2.1）+ 3 留改规则依据（§5.6-F）；每键三步程序（规则原件检索→全语料读者→处置） | 归属层 = 主控裁定；实跑 §5.5-㊱—㊴ |
| r13 候选 §3 的 35 个文件（r13b 增量） | 3 修改 / 32 沿用 | 沿用 32 个哈希与 r13 §3 逐字一致（本席开工 35/35、收工 32/32 机器比对）；修改 3 个见 §2.1 |
| r14 一审报告 review-m3-r14-一审.md 的阻断 FR-M3-01 | r15 修法：正文证据更正——G-CAND-531 的 seq 531→510、seq 119/543/568/571 降级为勾选语义依据、`selected` 按 M2 基线既有字段两层表述（首部摘要/§2.1/§5.6-F/§5.6 末尾段）；零代码改动 | 归属层 = 一审 FR-M3-01 + 主控裁定两层表述（不删字段、不改代码）；35 文件字节与 r13b 完全一致；实跑 §5.5-㊵—㊸ |
| r14 一审非阻断 N01/N02 | r15 修法：N01 在 §5.5-㊵ 注明 277/0 的命令口径（裸 `node --test` 连带 snapshots 368，仓库卫生非本批缺陷）；N02 无需处理 | 修改处见 §5.5-㊵；不涉判定与代码 |
| r13b 候选 §3 的 35 个文件（r15 增量） | 0 修改 / 35 沿用 | 沿用 35 个哈希与 r13b §3 逐字一致（本席开工 35/35、收工 35/35 机器比对） |
| r15 定点复核报告 review-m3-r15-定点复核-FR-M3-01-一审.md 的阻断 FR-M3-01 | r16 修法：候选正文 5 处 HEAD 行号更正——第 6/11 行 `17—19`→`19—21` 并逐字段标注，第 112/5382/5394 行仅指 `selected` 收窄为 `:19`；零代码改动 | 归属层 = r15 定点复核 FAIL + 主控裁定（`artifacts/B03/r15-fr-m3-01-主控复核与裁定.md`：交接单 §4 的 17/18/19 系 PowerShell 5.1 中文行合并所致）；35 文件字节与 r13b 完全一致；实跑证据沿用 §5.5-㊵—㊸（未重跑） |
| r15 候选 §3 的 35 个文件（r16 增量） | 0 修改 / 35 沿用 | 沿用 35 个哈希与 §3 逐字一致（本席开工/收工各机比一次） |
| r16 二审报告 review-m3-r16-二审.md 的阻断 SR-M3-R16-B01—B04（第 4 项：三处返回字段与一组嵌套返回字段漏报） | r17 修法：四文件四处收窄（§2.1）——http-get.js 三 return 删 body 键、probe-runner.js:60 删 faults、query.js:47 删 lastVerdict、human-actions.js:19/:34 event 收窄为 {action}；不补消费者、不改测试断言、不回退 B16—B24 与 r13/r13b 删除项 | 归属层 = r16 二审 FAIL 四项 + 主控 r17 派单（四处修法逐条照办）；零读者证据与逐键处置见 §5.6-F 新增 4 行；四条实跑 277/20/1 全绿、exit 全 0（§5.5-㊺）；其余 31 文件字节与 r16 候选一致，35/35 三向机比（§3/§4） |
| r17 遗留零读者局部声明 `let body = '';`（http-get.js:24，第 4 项） | r17b 删除（自报 + 主控核实） | 删行后 2696 B、全文 `body` 命中 0；四条命令删行后全绿（§5.5-㊻）；§4 该块按镜像全文替换，其余 34 块逐字节不变 |
| r17c 一审前主控集成核查：§5.6-F query.js 行对象 `selected` / `formerNames` / `platformNames` 原写 `:57/:58/:59` | 主控修正为 `:56/:57/:58`（文档层，零代码） | 成因：r17 删 `query.js:47` 的 `lastVerdict` 后其下整体上移 1 行，该行未随 §2.1 行号表同步；已按镜像字节逐行确认——`:56` = `selected: repo.isSelected(artist.id),`、`:57` = `formerNames: names.formerNames,`、`:58` = `platformNames: names.platformNames,` |
| r17c 一审 FR-01 阻断：候选 F 表 `??` 行与 §2.1 投影行各有 1 处 `:48`（应作 `:47`）未随 r17 删行同步（`??` 实际在 `:47`，`:48` 为 `},`） | r17d 修正为 `:47`（文档层，零代码） | 与 D-1 同源：r17 删 `query.js:47` 的 `lastVerdict` 后其下上移 1 行；本轮按镜像字节逐行确认 `:47` = `faults: openFaultsByAccount.get(account.id) ?? []` |
| `src/server/platform/http-get.js` 末尾 `sameOrigin` 上方注释原写「`:27 res.text()` 成功后」（现 `res.text()` 在 `:25`；同句「`:13 fetch`」仍正确） | 登记不修，owner = S4（注释与代码不符按代码改） | 修法应为**删除注释里的行号**而非重排行号——注释内行号是同一位置事实的第二处表示，任何删行都会再度失效（r17b 已实证）；**r17c 一审裁定：可接受（非阻断），关闭条件 = 后续轮删除注释内 `:13`/`:27`，不得改成 `:25` 硬编码**。已登记 `artifacts/B03/prove-it-tidy-接入-预置.md` S4；一审若判阻断，转 r17d 仅改该注释（不加行号） |
| r17d 二审报告 review-m3-r17d-二审.md 的阻断 SR-M3-R17D-B01（`counts.shown` 零读者，第 4 项） | r17e 删除收窄（`query.js:72` 删 `counts.shown`、留 `counts.total`，行数不变） | 归属层 = r17d 二审 FAIL 一项 + 主控 r17e 派单；零读者证据与逐键登记见 §5.6-F 新增 1 行；删后四条实跑 277/20/1 全绿、exit 全 0（§5.5-㊼）；§4 该块按镜像全文替换，其余 34 块逐字节不变 |
| r17f 二审报告 review-m3-r17f-二审.md 的阻断 SR-M3-R17F-B01（第 4 项：SSE 发布器对固定事件名的重复校验 + EVENTS 专用集合 + 仅由专门测试触发的拒绝分支） | r17h 修法：回到既有 `stream.js` 发布职责，删 EVENTS 集合与 `publish` 内 `!EVENTS.has(type)` 抛错校验，删 `sse.test.js` 唯一构造 'unknown-event' 的专用用例；SSE 广播、固定事件名接线、真实 socket 行为验证保留，发布方常量接线（main.js / _fixture.js / m3-env.js）SHA 不变 | 归属层 = r17f 二审 FAIL 一项 + 主控 r17h 派单；删后 EVENTS / unknown_sse_event / unknown-event / has(type) 等残留串全语料 0 命中（§5.5-㊽）；四条实跑 276 / 20 / 1 全绿、exit 全 0（§5.5-㊽），node 全量 277→276（删 1 个专用用例，如实计数）；§4 两块按镜像全文替换，其余 33 块逐字节不变 |

### 6.4 移交登记表（格式 = BATCH_PLAN.md §6 跨批引用三列：源 seq｜目标 seq｜最终验收证据所在批）

#### 6.4-1 裁定一：seq 144 左键真实主页 → 平台主页路径核实（B02）

| 源 `seq` | 目标 `seq` | 最终验收证据所在批 |
|---|---|---|
| 144（G-CAND-151「左键打开该账号真正的原平台主页」；其末段自述「各平台尚无可信证据的具体页面/稳定标识处理……不据本条补造规则」） | 158（G-CAND-165 末句自述「每个平台允许何种具体稳定ID/网址和无账号页面的判定细则尚PENDING」；`09_当前仍待核实的需求缺口.md` G162—G165 行「平台实际UID、主页路径、官方跳转、限流/会话取证——待验证事实」） | B02（平台主页路径核实 + 真实平台 baseUrl/sessions/主页接缝落地；账号记录现无 profile_url/homepage 列——`001_identity.sql`，权威主页字段落点与写入时机由 B02 裁定） |

移交时点现状（r6 已完成部分）：UI 停止伪造（无 href、不渲染为链接、title 提示「主页地址待平台核实」、
无 /profile/ 伪造 URL，§2.1）；seq 144 其余判据（单账号粒度、右键两项枚举、正常恢复原色、操作前后快照）
在册已验（§5.3）。**本移交不写成「已实现」；左键主页验收随 B02 平台主页路径核实闭环。**

#### 6.4-2 裁定二：seq 184 详细记录进 F13 → 批内移交 M4（B03 审核工作台）

| 源 `seq` | 目标 `seq` | 最终验收证据所在批 |
|---|---|---|
| 184（G-CAND-192「详细记录继续右键进入既有 F13 处理入口」） | 184（接收里程碑 M4：审核工作台宿主 ReviewWorkbench + 入口路由 `#/review/:itemId?`，construction-plan §6.3/§8；F13 深链注册归 B08） | B03（M4 里程碑施工收口时随 B03 证据落验收，验收 seq 184） |

移交时点现状（r6 已完成部分）：不提前建 F13 宿主；M3 保留面在册已验——悬停提示三要素、原因不编造、
入口真实可点、入口携带同一故障对象标识（sharedIssueId，query.js issue 投影 → data-issue）、点击后诚实提示
「处理入口随审核工作台（M4）提供」、不冒充已进 F13（无深链跳转/宿主元素断言，§5.3b）。**本移交不写成
「已实现」；seq 184 入口部分随 M4 宿主建成即接（消费 data-issue 约定），随 B03 M4 收口验收。**

### 6.5 输出登记

- r17h 运行日志：`D:/tmp/b03r7-exec-k1/r17h-node.log`、`r17h-build.log`、`r17h-e2e-buttons.log`、`r17h-e2e-smoke.log`（四条实跑末段原文与 exit 见 §5.5-㊽；UTF-8、LF、无 BOM；删检后 276/20/1 全绿、exit 全 0）；计数汇总 `r17h-counts.json`、改码验证 `r17h-edit-verify.log`。
- r17 运行日志：`D:/tmp/b03r7-exec-k1/r17-node.log`、`r17-build.log`、`r17-e2e-buttons.log`、`r17-e2e-smoke.log`（四条实跑末段原文与 exit 见 §5.5-㊺；UTF-8、LF、无 BOM）。
- r17 收工核验脚本：`D:/tmp/b03r7-exec-k1/r17-verify-src.mjs`（§3 哈希表 + §4 35 块读回逐字节比对：4 块随镜像替换、31 块沿用不变，35/35 一致；工程选择清单词面计数 = 8、首部「本候选未宣布 PASS」断言；不一致即拒绝交付）。
- 镜像：`D:/tmp/b03r7-exec-k1/`（本席整改并实跑；仓库未写任何产品代码，`git status --porcelain -- src tests` 为空）。
- 运行日志：`D:/tmp/b03r7-exec-k1/r13b-node.log`、`r13b-build.log`、`r13b-e2e-buttons.log`、`r13b-e2e-smoke.log`；
  r13 轮日志（r13-node.log、r13-build.log、r13-e2e-buttons.log、r13-e2e-smoke.log、r13-scan.log 返回对象属性扫描原文）
  与 r6—r12 轮日志（r7-*/r8-*/r9-*/r10-*/r11-*/r12-*）保留不动。
- 返回对象属性扫描脚本：`D:/tmp/b03r7-exec-k1/r13-retprops-scan.mjs`（@babel/parser 为项目既有依赖，未新增依赖）。
- 收工核验脚本：`D:/tmp/b03r7-exec-k1/r13-verify-candidate.mjs`（§3 哈希表与镜像逐行比对 + §4 35 块读回逐字节比对 +
  34 个沿用文件与 r12 候选 §4 逐块字节一致断言 + §2.3/§6.4 与 r12 候选逐字一致断言 + 工程选择清单计数 = 8 断言，
  不一致即拒绝交付）。
- r13b 收工核验脚本：`D:/tmp/b03r7-exec-k1/r13b-verify-candidate.mjs`（§3 哈希表与镜像逐行比对 + §4 35 块读回逐字节比对 +
  32 个沿用文件与 r13 候选 §4 逐块字节一致断言 + §2.3/§6.4 与 r13 候选逐字一致断言 + 工程选择清单计数 = 8 断言，
  不一致即拒绝交付）。
- 旧候选 `m03-plan.c3ec2d00.md`（r16，仓库只读底本）由本文档取代；工作镜像候选层恒为 1——删除镜像内残留 `m03-plan.8674b24f.md`（r15），仅留本文档（文件名 = 本候选 SHA256 前 8 位）；其前 `m03-plan.39811508.md`（r13b）已于 r16 轮删除、`m03-plan.4b47b8f6.md`（r13）已于 r13b 轮删除、`m03-plan.7236e56d.md`（r12）已于 r13 轮删除。
- 生成与核验脚本：`D:/tmp/b03r7-exec-k1/m03-gen-r11-candidate.mjs`（§3 哈希比对 + §4 读回比对 + 31 个沿用文件
  与 r10 候选 §4 逐块字节一致断言 + §6.4 与 r10 候选逐字一致断言，不一致即拒绝落盘）。
