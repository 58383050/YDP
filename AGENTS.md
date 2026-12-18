# AGENTS.md｜R275 工程入口

这是 R275 D018 独立开发的本地多站画师与作品浏览器。**当前维护已运行的产品，不是从 B06 开始施工。** 先确定本次任务触及的模块和数据，再选验证入口。只改文档时不要启动服务、碰运行库或触发发布。

## 接手先看（2026-12-17 核对）

- 先跑 `git status --short --branch`、`git log -5 --oneline`，再查目标路径的 `git diff` 和 `git diff --cached`。本仓常有其他任务并行；保留已有改动，写前复核，提交只选自己的路径或片段。不要批量暂存或清理未跟踪文件。
- **验收基线**：`aef7022` 记录终局第二段通过，见 `artifacts/closing-final/stage2-xhigh-review.md`。555 行中 553 已实现、2 不涉及；G-CAND-489 的 160 CSS px 视口浮层越界是放行观察项。`HANDOFF.md` 开头的 12 月 12 日待发布、待复核事项以及 B03 冻结记录是历史快照，不能据此重派。按需查 `PLAYBOOK.md`、`REVIEW.md`、`ledger/BATCH_PLAN.md`、`ledger/SCHEDULE.md` 与对应证据。
- **验收后变化**（核对至 `3fee0a9`，不是固定 HEAD）：已接入 G/R34，调整站点端口与抓取并发、gallery-dl 常驻进程池及封面网络租约，瀑布流先去重再分页（`6a64e67`），分离封面占槽与通知/归属热路径（`ce89b35`），对齐 `2/3/4/5` 与设置即时生效（`636f7ba`），为 `work_version.content_key` 建索引并调整画师面板查询（`3fee0a9`）。**2026-12-17 后发裁决**：(1) 删详情页独立重下按钮，直接下载覆盖原图，「开始下载」提示 1 秒；(2) 卡片右上角仅站点简称、左上角对齐老项目下载状态角标；(3) 合并「查看大图/原始大小」，全站 UI 对齐 `sources/Yande.re 瀑布流浏览-0.39.2.user.js`；(4) 详情页仅保留抓取站点本身标签，画师列表去「其他来源/别名」按钮（悬停直显）并加宽半屏去 `fetchDate`；(5) Y 站完整带分类标签、详情页默认非 `general` 过滤，标签优先级「有分类的类 Yande 在前 → 一手站点在后」；(6) 仪表盘大白话短标签与总览；(7) 详情页封面占位 + `preview`/预加载最高优先级；(8) **不同站点间不互相校验/排斥出口 IP（如 P `7914` 与 Twitter `8020` 互不冲突），仅同站点多端口内隔离**。历史 PASS 不证明当前性能或新改动通过；排查时先比对运行版本、查询路径与实测数据。

## 最高要求（用户 2026-11-04 定；项目级，优先于本文件其余条款）
任何方案、代码、审核、验收都必须同时满足以下五项，缺一不可：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**（原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4）。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行（见「收口判据」第二段），**不作为单批收口条件**——已实测：在功能未长齐时逐批复判，同一行会被后续批次反复推翻，判据永远补不完。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**四个子条（用户 2026-11-16 定，自即日起适用于新派单与审核；存量代码不豁免——按「存量重审两段制」执行：①登记审＝M3 方案二审 PASS 后启动的只读盘点，产出四清单［深引用/单一职责存疑/extends/未登记全局可变状态］，不阻断在途施工；②整改审＝M3 施工收口后按登记账逐项出整改方案、走两审落码。已 PASS 方案不因判据变更而失格，但存量整改方案须另走两审）**：
   - **依赖接口不依赖实现**：模块间只认导出的函数签名与事件契约；消费方不得深引用对方内部路径、不得读写对方内部字段。判定＝审核席核对 import/调用面（不为此新建机检工具，守 2026-11-03「不解析散文」裁定）。
   - **单一职责**：一个模块的全部输出只归属一个问题——移走该问题则全部输出一起失效（共灭）；需「还…还…顺手…」才算完即为屎山信号，须按功能边界拆分。判定＝**审核席读代码的导出面与全部调用方**，逐个回答「移走这个问题，哪些输出一起失效」（审核席在当轮范围内判；用户 2026-11-20 裁定：主控与机检只报候选信号，不作通过或否决结论）；`tools/export-contract.mjs` 的归属快照只作检索索引，不作判据；不以导出个数、句中有无「还」、动词个数为据，不由用户判。
   - **组合优先于继承**：新代码不得新增 `extends`；复用一律函数注入、事件、组合根装配（如 `createRoutes(deps)`）。
   - **状态纪律**：全局/模块级可变状态只允许**代码内 `@state-holder` 登记在案**的持有者（现存豁免名单：`store.js`、`panel-stream.js`；新增未登记即违规）；新逻辑优先纯函数——输入→输出、不碰外部。判定＝审核席对照 `tools/export-contract.mjs` 快照里的状态持有者清单，核对全部读写方；登记与代码不一致即违规。
   **单文件上限 20 KB**（用户 2026-11-10 定，是本条的机检落地，不是外部限制，**与上述四子条并列、不得因四子条增删而弱化**）：`.git/hooks/pre-commit` `LIMIT=20000`，凡 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 超限即拒绝提交。超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。钩子原话「Split by feature before committing. Do not compress or generate around this limit.」
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

以上五项由 `tools/lib/highest.mjs` 按首尾行抽取。保留原文供既有派单复验；其中存量重审、方案与旧审核席的历史描述不恢复已取消的流程。当前分工见 §5，收口见 §7。

## 1. 从问题定位代码

| 问题 | 从这里开始 |
|---|---|
| 启动、路由与持久化 | `src/server/main.js` 装配服务，`src/server/http/routes.js` 接入请求，`src/server/wiring/` 连接依赖。配置看 `src/server/config.js`；SQLite 看 `src/server/db.js`、`src/server/db-bootstrap.js`、`src/server/db/migrations/`。 |
| 画师、站点、任务卡住 | `src/server/` 下先分清 `artist-panel/` 查询、`identity/` 身份、`platform/` 站点及端口、`crawl/` 调度，再区分 `cover/`、`preview/`、`download/` 各自的队列与资源占用。 |
| 瀑布流和交互 | `src/web/main.js` → `App.vue`，再看 `shell/`、`waterfall/`、`artist-panel/`、`settings/` 和 `src/web/api.js`。分页与去重查 `src/server/waterfall/`；两端共用逻辑查 `src/shared/`，尤其 `download-tiers.js`、`display-prefs.js`、`site-egress.js`。 |
| 站点顺序 | `src/server/platform/source-priority-defaults.js`：图片、标签固定子序列 Y>P>D，名称 Y>D>P，新来源可插位。`src/shared/gallery-booru.js` 维护 G、R34。Gelbooru（G）优先于 Rule34.xxx（R34）；不得恢复 Konachan（K）的建表、抓取、适配器、缩写或账号入口。 |

## 2. 需求与参考边界

以用户当前明确指令为先。需求包 `_intake/R275_D018_package.zip` 和解包目录 `_intake/extracted/R275_D018/` 只读，缺件报告，不补写。目录内按下列顺序查：

1. `06_后发工程决定与裁决/` 下的 `R275_后发工程决定.md`、`G557_规则效力裁决.md`。
2. `09_需求补全与用户裁决/` 的 D001—D018，再看 `02_现行规则原件_已修正/`。已 Locked 的 G 与已有裁决不重问；未决缺口不得类推为已锁定。
3. `03` 仅检索；`04` 的验收矩阵用于核对义务与证据，不产生规则。`05/07/08/10` 不是施工指令。原件没规定的选择标 `[选择]`，写理由和替代项。
4. `sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js` 逐字节冻结；新来源先登记 `sources/SOURCE_RECORD.json`。UI 以原件 `prepareStyle`、`ydStyle`、`customStyle` 为基线，不取 `knStyle`。保留 Vue 2 + Vuetify 2.7 Material、原图比例、多列紧凑卡片、约 8px 间距、悬停与右键行为；新增页面复用同类构件，不扩散非原件配色与间距。
5. 2026-12-16 的例外允许**只读参考** `D:\program files\tools\codex-yande-pixiv` 的代码、样式与交互，但不能运行、搬入或以其覆盖业务裁决。其他旧工程、补丁链及归档 tag `pre-redo-2026-11-03` 不读取、不迁入、不运行。

## 3. 本地运行与隔离

- 根目录使用 Node.js ≥24（ESM、`node:sqlite`），新环境用 `npm ci`。Python 依赖由 `requirements-gallery.txt` 固定，按需 `npm run gallery:install`，用 `npm run gallery:check` 确认。静态 JXL 需要带 libjxl 的 FFmpeg（PATH 或 `R275_JXL_DECODER`），见 `docs/jxl-runtime.md`，预检 `npm run preflight:jxl`。
- `npm run build` 用 Vite 将 `src/web` 构建到 `dist/web`，会清空该输出目录。`npm start` 只启动 Node 服务，不构建；`npm run dev` 同时监听构建与服务代码。不要手改构建物或在共用运行目录随意重建。
- 仅绑定 `127.0.0.1`。`R275_PORT`、`R275_DATA_DIR` 优先于根 `config.json` 的 `port`、`dataDir`，默认 `3001` 和 `.data`，库名 `r275.db`。一般测试使用新建的独立数据目录和空闲端口，不能只换端口。不要复制或输出账号、凭据、Cookie、生产数据。
- Playwright 配置使用系统 Chrome、4 workers、`127.0.0.1:15199`，不复用已有服务。**配置只指定服务端口，未单独指定数据目录**。在隔离副本构建后，先在当前 PowerShell 会话设 `$env:R275_DATA_DIR` 指向独立测试目录，再运行 `npm run test:e2e`；确认 `/api/health` 对应的是测试实例。

## 4. 施工与证据

1. 对照 `ledger/` 查规则原文、seq、批次和实际调用方，先确定依赖提供方。规则账逐字引用；本批不能有空状态，只用已实现、待依赖、不符、未实现、不涉及。待依赖专指本批已交付、完整功能仍依赖其他批次，注明 `@Bxx` 和依赖点。
2. 不另写方案、契约声明表或字节预算。代码任务按 **复现用例（红）→ 根因实现（绿）→ 归属快照**。每个相关 seq 至少一个用例，按 `<seq>-<语义>.test.mjs` 命名，记录红态和绿态。修法落回原有职责，不为旧证据行号改产品结构，不新增旁路补丁。预先按职责拆分，禁止压缩或绕过钩子。
3. `node tools/export-contract.mjs --out <本轮新路径.json>` 提取测试前缀、import 边与 `@state-holder` 登记；**必须明确输出路径**，默认指向旧 B05 产物。结合实际读写方核对，快照只做索引；新机检针对结构数据，不解析中文散文。
4. 多章节、多 seq 或多文件任务先落骨架、逐节写盘，连续未落盘推演不超过 5 条 seq。证据在 `artifacts/<批次>/` 下按轮新增，不覆盖历史报告。逐 seq 写实现位置、命令与实际结果、未交付归属；不以派发成功或计划代替证据。

## 5. 分工与派单

以下是本仓执行链约定，不替代当前会话的权限、工具可用性和用户授权。不能使用指定席位时如实注明，不冒充已完成审核、发布或验证。

- **席位分工（2026-12-17 更新）**：
  - **代码初步定位 = `group/group`**（只读现状查证与精确代码定位；涉及 UI/原件对齐的调研必须完整提取目标组件的参数、属性、类名及外层样式/主题规则，不得只摘局部模板片段）；**深度定位、归因、改代码与局部定向自测 = `codex/gpt-6.3-astra`**（`effort=medium`，`sandbox_mode=danger-full-access`，**不做全仓回归与最终门禁**）；**检验与核查 = 主控**（全仓回归测试、校验器/体积扫描、`npm run build` 与最终门禁由主控派发 `group/group` 执行，全绿后直接提交推送）。
  - **孙代理力工机制（用户 2026-12-16 定；2026-12-17 增补现状查证与禁用 spawn_agent）**：执行席（`astra`）及孙代理一律放开沙箱（`sandbox_mode=danger-full-access`），给予完全权限。**用户提出新需求或修改要求后，先派发 `group/group` 进行只读现状查证与精确代码定位；若主控未先派发初步定位，则由 `astra` 自行通过 `codex.exe exec -c model=group/group` 派发 `group/group` 完成只读初步定位后再改代码**。**严禁 `astra` 使用 Codex 内置 `spawn_agent` 派发 `gpt-6.3-astra` 子代理（会倍增消耗 Codex 额度）；所有子代理一律只能通过 `codex.exe exec -c model=group/group` 派发 `group/group`**。全仓回归测试、校验器/体积扫描、`npm run build` 与最终门禁一律由**主控直接派发 `group/group` 执行**，全绿后直接提交推送。
  - （已废除旧版 `codex/gpt-6.2-sol effort=xhigh` 独立审核席；日常开发与整改由 `astra` 编码自测 + 主控派发 `group/group` 最终门禁直接闭环。）
  - 主控负责派单、跟踪、分诊（`REVIEW.md` §4.4/§4.5）、账目维护和收口登记，运行取证由执行席与审核席承担；主控不跑测试、不改代码。**主控派发后台任务时不设置 `NotificationTimeoutSeconds` 超时检查，只接收任务结束通知**；**禁止执行席（`astra`）或任何 Codex 子任务在内部搞 sleep/watch 定时轮询观测**（改完自测、孙代理全仓回归通过后直接提交推送结束，实机 `T+0/T+5m/T+10m/T+15m` 对比由主控负责）。

- 派单头用 `node tools/check-dispatch.mjs --emit <新派单路径>` 生成，追加任务后 `node tools/check-dispatch.mjs <派单路径>` 须返回 `OK`（11 行）；范围与改法词按 `--strict` 复核。不要简写五项。编码和整改报告逐项自证未违反第 2—5 项。审核单明确“仅允许写指定报告，其余目录只读；独立验证，输出落获准目录，不提交”。参见 `PLAYBOOK.md` §3.6—§3.8。
- 需要独立审核时按 `REVIEW.md` 执行。同一任务续接同一审核会话；r1 全量，r2 起核既有 FAIL、当前差异和直接消费方。记录候选指纹、类别、文件行号、实测或确切路径；新增 FAIL 须关联本轮，风格或未证实风险属 WARNING。先查同类问题；同根因连续 3 轮未闭合按 §4.1 熔断，误报按 §4.4/§4.5 分诊。
- 以上发布约定仅用于获准的交付，文档、调查与审核单不自动触发提交、推送或重启。授权发布也不得夹带其他任务的更改。

## 6. 可重复验证（PowerShell，仓库根目录）

按改动选定向测试。`npm test` 只匹配 `tests/unit`、`tests/integration` 下的 `*.test.js`，**漏掉 `*.test.mjs` 和工具测试**。全量 Node 回归用下列串行命令，浏览器验证另跑。报告列明失败、跳过和未跑项。

```powershell
node --test --test-concurrency=1
```

改动前后检查原件与四条结构门禁。B03 为示例，按实际涉及的每批重复批次表校验。各命令分别检查退出码和末行，不以最后一条的成功覆盖前面的失败。

```powershell
python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip
node tools/verify-batch-plan.mjs
node tools/verify-schedule.mjs
node tools/verify-batch-table.mjs B03
node tools/verify-readers.mjs
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Extension -match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$' -and $_.Length -gt 20000 }
git diff --check
```

每 M 出口和提交前，代码体积扫描必须无输出，另核所有待提交代码。四条校验器只保证对应结构，不证明运行、性能或恢复正确。

## 7. 收口与实机核查

- **批次**：每条已交付 seq 有可运行证据，Node 0 fail、代码超限 0、四校验器 PASS；其余逐项指向依赖批次或欠账去向。不要求单批勾满终局矩阵。回填与施工同轮，按 `ledger/BATCH_PLAN.md` §6.1 判义务段；主控更新 `fill.json` 后用 `node tools/export-batch-table.mjs <批次>` 同步 `rule-table.md`，核对分布，不另派回填审。
- **终局**：原 1120 条记录不含后发 SUP-01…15、REQ-D019-1…4。19 条归属和勾选见 `ledger/SCHEDULE.md` §6。功能完整以 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` 为准，536+19 行逐行核实现位置、证据和已实现／未实现／不涉及。先扫缺口，再人工核义务段切分，最后独立审核。已完成的基线见开头，不因单次维护重复整轮验收。
- **实机问题**：在获准范围内直接核对运行进程、HTTP、控制台及只读生产库，不只靠模拟猜测。不得改写运行库。代码发布后的实机流程由主控负责，不能把历史基线或测试副本当成本轮实测。

- **改动后真实场景核验常规路径（用户 2026-12-15 定；2026-12-16 增补 T+0 初始读取、3+1 与全维度检查；2026-12-17 增补与全仓回归并行）**：每次代码改动后，只要 `npm run build` 完成即可立即退出旧进程并重启新进程，与 `group/group` 全仓回归及四条校验器并行执行（全绿后再提交推送）；**启动后立即做一次 `T+0` 初始基线读取**，随后在 **5 分钟**（`T+5m`）做第 1 轮全维度对比核查，之后间隔 **5 分钟**做第 2 轮（`T+10m`）与第 3 轮（`T+15m`）。**检测内容**：`/api/health`、`artist_profile_sync` / `artist_profile` / `artist_profile_error`（多站建表）、`binding_candidate`（待确认消减）、`crawl_task`（各状态与 `done` 吞吐）、`download_task`、`.data/cover` 封面数、**逐端口状态（全站点每口运行态/在途/排队/5m 成功/429/错误/耗时，并对照固定材料 `docs/site-rate-limits.md` 核算每个端口真实限流利用率与满速瓶颈；只要排队任务还有很多、网络没问题而没有满速，即视为存在调度问题）**，以及**全站点封面抓取与网络调度、非设计性互相阻塞、Node 主线程与 Python 子进程 CPU 占用**。**`group/group`「3+1」`prove-it` 分析规范**：第 2 轮（`T+10m`）核查后按「3+1」只读 `prove-it` 流程派发 `group/group`（**3 路排查与第 4 路批判评估均须附上固定材料 `docs/site-rate-limits.md`，必须逐站点逐端口评估真实限流利用率与瓶颈**；并行 3 个独立实证排查，**前 3 路未全部完成前收到单路完成通知时静默接收、不向用户发言；3 个全部完成后再统一派发第 4 个 `group/group` 做批判性评估与问题裁决**；**只输出客观现状、代码位置与硬证据，严禁输出根因推断或整改方案；主控转交给 `astra` 的派单也只包含客观事实与代码位置，不附带根因推断**，由 `astra` 独立定位归因与改法并可质疑结论）；若第 3 轮（`T+15m`）情况与第 2 轮相比无变化则不用管，若发生变化则立即再派发新一轮 `group/group` 分析。
