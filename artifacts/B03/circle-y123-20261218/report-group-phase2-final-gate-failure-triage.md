# 第二阶段 L2 失败分诊报告（最终）

> 任务：对 `report-group-phase2-final-full-gate.md` 与 `report-group-phase2-final-build-live.md` 已取得的 Node 3994 例、Playwright 494 例、22 个失败 spec 单 worker 复跑、历史 35 文件 142/142 绿及 S1–S13 实机事实逐项分诊。
> 本单只读产品、共享测试、配置和共享 `dist`；只在指定的 `artifacts/B03/circle-y123-20261218/` 证据目录、最终报告和测试补丁内写入。没有修改产品、共享测试、夹具、配置或共享 `dist`，没有提交、推送、启动生产、跑全量 Node 或全量 E2E。

## 0. 结论先行

**整体不是 PASS。**

- Node 全量：3994 例，3992 绿，1 红，1 skip；红为 `tests/integration/artist-panel/461-verified-home-link.test.mjs:149`，skip 为 `tests/integration/platform/504-gallery-verification.test.mjs:7`（缺 `R275_X_COOKIE_FILE`）。
- Playwright 全量：494 例，450 绿，44 红。
- 22 个失败 spec 单 worker：99 绿，43 红；`waterfall/24-paging.spec.js` 单 worker 恢复，但全量 4 worker 仍红，两个事实都必须保留。
- 历史 44 项对应 35 文件定向复跑：142/142 绿，只是历史材料，不能替代当前全量结论。
- 候选测试补丁：31 个原失败 E2E 用例已在隔离副本定向转绿；`461` Node 单测 7/7 绿；`source-manager.spec.js` 是部分候选，`505` 仍红。仍有 13 个 E2E 用例未转绿，另有 S1–S13 实机失败/缺测。
- 当前阶段可由明确裁决直接更正的测试，已在隔离副本形成仅测试/夹具的 unified diff；真实缺陷、新业务歧义和未裁决项继续保留红态，不以改断言掩盖。

## 1. 基线、隔离与方法

- 全量 Node 证据：`artifacts/B03/circle-y123-20261218/phase2-final-full-gate/node-test-final.log`、`node-test-final-result.json`；耗时 1562.3 s，数据目录为隔离的 `data/node-final`，端口 0。
- 全量 E2E 证据：`phase2-final-full-gate/playwright-e2e.log`；494 例，413.6 s；数据目录 `data/e2e`，端口 15199，Web 根为隔离副本的 `dist/web`。
- 22 spec 单 worker 证据：`phase2-final-full-gate/playwright-failing-specs-workers1-r2.log`；99 绿，43 红，722.2 s。
- 历史 44 项复跑：`phase2-final-full-gate/prior44-recheck.log`；35 文件，142/142 绿，166.4 s。
- 本单定向实验使用隔离副本 `D:\tmp\r275-phase2-final-full-gate-20261219-1926\repo` 及其独立 `R275_DATA_DIR`/截图目录；未接生产、未联网、未复制凭据或真实图片。候选补丁在独立基线副本 `applycheck2` 上执行 `git apply --check`，退出 0。
- 共享树当前已有其他并行改动；将补丁直接应用到共享树会因这些并行差异冲突（已实测），本报告只把补丁作为针对本轮全量基线的候选，不声称可直接覆盖当前共享树。
- 基线漂移按原始门禁报告核对：`report-group-phase2-final-full-gate.md` 第 57–81 行记录门禁期间 `package.json`（1344 B，20:38:59）和 `tests/e2e/fixtures/proof.js`（3091 B，20:39:09）被并行修改；`proof.js` 变更要求 `R275_E2E_SCREENSHOTS`，首次 4-worker E2E 的原始基线在变更前，单 worker 复验跨过该变更。本单只使用独立副本复现/定向运行，不覆盖这些共享文件，也不把该环境差异当成产品失败或测试通过。
- 规则口径：原始 Grill 1120 条与后发裁决、当前有效矩阵 `artifacts/acceptance/effective-acceptance.csv`（2308 条）及 `source-coverage.csv`（1182 来源）用于核对每例的 seq/EA 与阶段；旧 536 行和 19 项只作历史证据。本报告只登记本轮失败和测试候选，不改矩阵、不把历史 PASS 升级为当前 PASS。

## 2. Node 红与 skip

### 2.1 `461/F-01` 无 base origin 的 Pixiv 可信主机边界

- 场景：账号为 `P/12345`，已存 `cross_link` 证据 `https://www.pixiv.net/users/12345`；调用 `verifiedHomepageUrl(account, null)`，即没有运行时平台 origin。
- 预期：旧测试期望 `null`，理由是“没有平台 origin 时不得仅凭路径形态认定主页”。
- 实际：产品返回 `https://www.pixiv.net/users/12345`，Node 断言失败（`node-test-final.log`，`461-verified-home-link.test.mjs:149`）。
- 分类：**旧测试边界与现行产品可信主机规则的冲突**，不是任意 `/users/<uid>` 猜测。
- 规则：原始 seq 3/830/835；`EA-3-01/02`、`EA-830`、`EA-835`；`G-CAND-03` 和 `PF-007`。现行实现位置：`src/server/platform/profile.js:81-106`（`parseHomepageUrl` 只接受可信 Pixiv 主机并解析 UID）与 `src/server/identity/account-homepage.js:8-19`（`cross_link` 必须经同一规则核对）。
- 边界论证：
  - 可信主机：`parseHomepageUrl` 在非 `pixivOnly` 分支仍要求 `isPixivHost(u.hostname)`；非 Pixiv 主机上的 `/users/12345` 和 `/profile/P/12345` 仍返回 `null`。
  - 同 UID：`isAccountHomepage` 用 `sameAccount(parsed, { platform, accountUid })` 比对，其他 UID 仍返回 `null`。
  - 与短链的区别：`pixiv.me` 只是短链线索，必须在可信跳转后解析最终合法 Pixiv 主页与真实 UID；本用例的输入已经是最终 `www.pixiv.net/users/12345`，不是短链，也没有跳过 UID 核对。
  - 无配置环境的真实身份边界：没有运行时 origin 不等于可以接受任意主机；产品仍只认可信 Pixiv 主机 + 同 UID。若用户要求“没有平台配置时一律不产出链接”，那是对产品的更严格收口，应由用户明确裁决，不能由测试擅自放宽。
- 阶段：第 2 阶段（身份主页证据/导航）。
- 已裁定可直接处理的条件：用户已明确支持 Pixiv 可信短链，要求核实最终合法主页和真实 UID；本候选只把“可信 Pixiv 主机 + 同 UID + 无 base origin”从旧期望 `null` 改为可识别，同时保留非 Pixiv 主机、其他 UID、作品回链、无有效平台 origin 的负例。
- 真正待用户裁决的问题：是否把“无 base origin”本身定义为一律不可识别。若不要求，采用测试候选；若要求，改产品而不是放宽测试。
- 证据：`phase2-final-gate-failure-triage/triage-461-final.log`（7 tests / 7 pass / 0 fail）；测试补丁中 `tests/integration/artist-panel/461-verified-home-link.test.mjs` 的 diff。

### 2.2 `504` 凭据 skip

- 场景：用真实 X Cookie 经加密存储和原生 worker 验证账号。
- 预期：`verify(id)` 返回 `{ loginState: 'valid' }`。
- 实际：未执行；`tests/integration/platform/504-gallery-verification.test.mjs:7` 在 `R275_X_COOKIE_FILE` 未设置时 skip。全量 Node 的 `skipped 1` 即此项。
- 分类：凭据门控的缺测，不是 PASS，也不是产品失败。
- 规则：seq 504；`EA-504` 相关平台账号验证义务。
- 阶段：第 2 阶段（平台账号核验/导入）。
- 已裁定可直接处理的条件：本单禁止接触凭据，不能补跑；只能在获授权的测试环境提供专用测试凭据后单独执行。
- 真正待用户裁决的问题：是否提供专用测试凭据，或本轮接受该项缺测并保留到后续平台验收。
- 证据：`node-test-final.log` 的 `504 real X cookie ... # SKIP`；测试源文件第 7 行。

### 2.3 历史 44 项基线核对

历史旧基线是 44 个已知失败，对应 35 个测试文件；本轮 `prior44-recheck.log` 定向复跑得到 142/142 绿。逐项旧文件名、历史分类和本轮结果保留在 `report-group-phase2-final-full-gate.md` §3 及 `phase2-final-full-gate/prior44-test-files.txt`，本报告没有删除、合并或把历史绿态升级为本轮有效 PASS。上述 44 项是历史材料，不重新计入本轮 44 个 E2E 红例；本轮真实失败仍以 §3 的 44 例和 §2 的 Node 1 红/1 skip 为准。

## 3. 44 个 E2E 失败逐例

> 编号沿用全量 E2E 失败清单顺序；每例均给出场景、预期、实际（结果）、分类、规则（含 seq/EA 规则 ID）、实际证据、阶段、可直接处理条件和待裁决问题。`候选绿` 指已在隔离副本定向跑绿，不等于共享测试已修改或整体已 PASS。

### A. 账号按钮（2 例）

#### 1. `tests/e2e/account-buttons-interaction.spec.js:54` — 裁定三 界面操作零出网、只读本地记录

- 场景：悬停故障按钮，右键双问题按钮打开账号菜单，再悬停另一个账号按钮；全程只读本地记录。
- 预期：这些界面操作不新增任何请求，所有请求仍是同源本地 `/api`。
- 实际：悬停 `account-button-2` 超时；已打开的 `.account-menu__item`（“账号关联/归属待确认…”）覆盖了目标按钮。菜单没有外点关闭，也没有在悬停其他账号时收起。
- 分类：**真实 UI 交互缺陷**（菜单生命周期/关闭策略），不是测试断言错误。
- 规则：裁定三；seq 162/184 相关；账号菜单 G-CAND-182—192 的右键交互面。
- 证据：`phase2-final-full-gate/playwright-e2e.log` 第 1 个失败块；`phase2-final-gate-failure-triage/` 无转绿日志。
- 阶段：第 4 阶段（账号按钮 UI/交互）。
- 已裁定可直接处理的条件：右键菜单只能在账号按钮上打开，操作完成或离开时应收起；不能遮挡下一个账号的悬停/点击。
- 真正待用户裁决的问题：菜单关闭策略是“外点关闭”“悬停其他账号关闭”还是“两者都要”；现有规则只规定右键菜单内容，没有明确关闭时机。
- 初步位置：`src/web/artist-panel/SourceButtons.vue:46-62`（菜单模板）、`:216-219`（`openMenu`）、`:325-335`（绝对定位）。

#### 2. `tests/e2e/account-buttons-visual.spec.js:201` — 182 紫点直径 6px 且位于按钮边框内侧、不外溢（G-CAND-190）

- 场景：双问题按钮右上角紫色次标记不得溢出按钮，也不得覆盖邻近账号按钮。
- 预期：紫点底边不超过真实相邻账号按钮的顶边。
- 实际：测试把“邻位”当成纵向下一行，实际同一画师的两个账号按钮是横向排列；紫点底边 329 > 测试取到的邻位顶边 213。
- 分类：**测试夹具/几何假设过旧**，不是紫点尺寸或颜色错误。
- 规则：seq 182 / `EA-182` / `G-CAND-190`。
- 证据：全量失败块 2；`phase2-final-gate-failure-triage/triage-acctvisual-final.log` 11/11 绿；`triage-all-candidates-final.log` 中该用例绿。
- 阶段：第 4 阶段（账号按钮 UI，测试修正）。
- 已裁定可直接处理的条件：候选补丁为 182 增加同一画师的真实第二账号，按横/纵任一方向判断不相交；仍保留“6px、边框内侧、不外溢”的断言。
- 真正待用户裁决的问题：无。

### B. 835 识别/绑定（6 例）

#### 3. `tests/e2e/artist-panel/835-identify-search.spec.js:7` — 835 从空库添加 · pid555

- 场景：空库输入 `pid555`，选择“新建画师”并完成添加。
- 预期：旧测试期望 `binding_origin: 'auto'`。
- 实际：产品写 `manual`。
- 分类：**旧测试期望与“用户主动选择新建画师=人工绑定保护”裁决冲突**。
- 规则：seq 835 / `EA-835`；用户 2026-12-19 补充裁决第 2 项（`EA-LAT-ADJ-02`）：显式选择并导入的账号按人工绑定保护。
- 证据：全量失败块 3；`triage-835-final.log` 6/6 绿；`triage-all-candidates-final.log` 中 835 六例绿。
- 阶段：第 2 阶段（身份归属/账号导入）。
- 已裁定可直接处理的条件：把 pid555 的期望改为 `manual`，保留 `account_uid: '9001'`、`artist_id` 新建、`status: confirmed` 等断言。
- 真正待用户裁决的问题：无。

#### 4. `tests/e2e/artist-panel/835-identify-search.spec.js:7` — 835 选择新建画师 · pid555

- 场景：已有目标画师时，输入 `pid555` 并显式选择“新建画师”。
- 预期：旧测试期望 `binding_origin: 'auto'`。
- 实际：`manual`。
- 分类：旧测试期望与“用户主动选择新建画师=人工绑定保护”裁决冲突。
- 规则：seq 835 / `EA-835`；用户 2026-12-19 补充裁决第 2 项（`EA-LAT-ADJ-02`）。
- 证据：全量失败块 4；`triage-835-final.log` 6/6 绿；`triage-all-candidates-final.log` 中 835 六例绿。
- 阶段：第 2 阶段（身份归属/账号导入）。
- 已裁定可直接处理的条件：把 pid555 的期望改为 `manual`，保留账号 UID、目标画师 id、`status: confirmed` 等断言。
- 真正待用户裁决的问题：无。
- 备注：这是同一业务规则在两个入口的独立用例，不能因第 3 例绿就合并销账。

#### 5. `tests/e2e/artist-panel/835-identify-search.spec.js:7` — 835 从空库添加 · yid777

- 场景：输入 `yid777`，结果含两位合作作者；旧测试期望出现 2 个 `candidate-confirm` 单条确认按钮。
- 预期：两个候选各有一个确认按钮。
- 实际：新版合作作品 UI 使用 `candidate-checkbox` 多选和批量导入，没有单条 `candidate-confirm`，测试等待 2 个按钮超时（实际 0）。
- 分类：**旧测试契约与 2026-12-19 合作作品批量导入裁决冲突**。
- 规则：seq 835/640；用户补充裁决第 3 项及 2026-12-19 合作作者批量导入裁决（`EA-LAT-ADJ-03`；台账第 147 行）：第一作者、社团、其余作者按顺位展示，每项复选框，支持单选/多选/Ctrl+A，导入一次处理全部选中项。
- 证据：全量失败块 5；`triage-835-final.log` 6/6 绿。
- 阶段：第 2 阶段。
- 已裁定可直接处理的条件：测试改为检查两个合作作者的 `candidate-checkbox`、顺位/名称与批量导入结果；保留“不会因单条候选而假确认”的负例。
- 真正待用户裁决的问题：无。

#### 6. `tests/e2e/artist-panel/835-identify-search.spec.js:7` — 835 选择新建画师 · yid777

- 场景：已有目标画师时输入 `yid777`，选择新建画师；旧测试尝试 `candidate-target` 下拉。
- 预期：旧测试期望可选择候选目标并出现 2 个确认按钮。
- 实际：新版合作作品 UI 没有该下拉/单条确认路径，`selectOption` 找不到选项，30 s 超时。
- 分类：旧测试契约与 2026-12-19 合作作品批量导入裁决冲突。
- 规则：seq 835/640；`EA-835`；合作作者批量导入裁决（`EA-LAT-ADJ-03`；台账第 147 行）。
- 证据：全量失败块 6；`triage-835-final.log` 6/6 绿。
- 阶段：第 2 阶段（身份归属/账号导入）。
- 已裁定可直接处理的条件：移除 `candidate-target`/单条确认路径，改为合作作者复选框和批量导入断言；保留独立负例。
- 真正待用户裁决的问题：无。
- 备注：保留合作批量导入的独立断言，不把第 5 例的绿当作本例已验。

#### 7. `tests/e2e/artist-panel/835-identify-search.spec.js:72` — 640/835 搜索待识别画师经来源管理首次绑定后默认勾选

- 场景：搜索待识别画师，经来源管理首次绑定，默认勾选该画师。
- 预期：旧测试期望出现 2 个 `candidate-confirm`。
- 实际：新版合作批量 UI 返回 0 个单条确认按钮；应检查 `candidate-checkbox` 与默认勾选状态。
- 分类：旧测试契约过旧。
- 规则：seq 640/835；合作批量导入裁决同上。
- 证据：全量失败块 7；`triage-835-final.log` 6/6 绿。
- 阶段：第 2 阶段。
- 已裁定可直接处理的条件：改为复选框/默认勾选断言，保留“首次绑定不重复建画师、不提前写绑定”的负例。
- 真正待用户裁决的问题：无。

#### 8. `tests/e2e/artist-panel/835-identify-search.spec.js:117` — 835 搜索框识别后关联唯一结果并提交多候选人工确认

- 场景：搜索结果唯一后关联，再提交多候选人工确认。
- 预期：旧测试期望唯一结果写入 `binding_origin: 'auto'`。
- 实际：产品写 `manual`。
- 分类：旧测试期望与人工绑定保护裁决冲突。
- 规则：seq 835 / `EA-835`；人工绑定保护裁决。
- 证据：全量失败块 8；`triage-835-final.log` 6/6 绿。
- 阶段：第 2 阶段。
- 已裁定可直接处理的条件：把唯一结果的人工确认视为 `manual`；保留多候选人工确认、`candidate-associated` 与账号归属断言。
- 真正待用户裁决的问题：无。

### C. 其他来源浮层（7 例）

> 这 7 例在共享测试里仍按旧独立入口 `other-sources-*` 查找，所以原样运行全红。隔离副本里已把入口迁移到当前右键 `manage-*`；迁移后 6/7 绿，只剩几何 1 例红。迁移实验是临时材料，未写入交付补丁，因为尚未全绿。现行 UI 依据是 2026-12-17 后发裁决“画师列表去其他来源/别名按钮，悬停直显，加宽半屏并去 fetchDate”（台账第 185 行）；独立“其他来源”入口已不是现行界面。

#### 9. `tests/e2e/artist-panel/other-sources.spec.js:71` — 465/466/468 入口只在有真实来源时出现；一源一条、同源多账号 Y1/Y2；浮层依入口摆放不脱出视口

- 场景：画师行有 Y 两个账号、D 一个账号；没有其他来源的画师不得出现空入口。
- 预期：单一紧凑入口；一源一条；Y1/Y2 稳定编号；浮层贴入口下方、右缘对齐、不脱出 800px 视口。
- 实际：共享测试查找 `other-sources-a1` 得到 0；现行 UI 只有右键 `manage-a1`，旧独立入口已移除。迁移到 `manage-a1` 后其余语义通过，但打开时入口 `y=156.78, h=36`、浮层 `top=224`，纵向偏移 31.2px（视口 800px）；祖先无 transform/filter/perspective，浮层为 `position: fixed`，说明打开时的 anchor 与当前入口矩形不一致。
- 分类：**旧 UI 契约过旧 + 真实 UI 几何缺陷**（入口名称/位置变化，且迁移后的浮层 anchor 仍与入口不一致），不是数据缺失。
- 规则：seq 465/466/468 / `EA-465-01`、`EA-466-01`、`EA-468-01`；后发裁决“去其他来源/别名按钮、悬停直显、右键管理”。
- 证据：全量失败块 9；`triage-other-sources-final4.log` 6 passed / 1 failed（几何 1 例）。
- 阶段：第 4 阶段（画师面板 UI）。
- 已裁定可直接处理的条件：把入口迁移到 `manage-*` 右键菜单；保留“无真实来源不建空入口、一源一条、同源多账号、浮层不脱出视口”的断言。
- 真正待用户裁决的问题：无；按第 4 阶段真实 UI 几何缺陷修复，不使用旧入口或测试坐标掩盖。
- 初步位置：`src/web/artist-panel/ArtistPanel.vue:423-432`（`toggleOther` 记录 `getBoundingClientRect` 后才 `setPanelPopover`）、`src/web/artist-panel/OtherSourcesPopover.vue:62-74`（`boxStyle` 直接读 anchor）、`:80-81`（`position: fixed`）。

#### 10. `tests/e2e/artist-panel/other-sources.spec.js:111` — 469/470 同入口再点关闭、外点关闭；同一时刻只开一个浮层，切到另一画师不串数据

- 场景：打开 A 的浮层，同入口再点关闭；外点关闭；同一时刻只开一个；切到 B 不带 A 数据。
- 预期：按 469/470 的开关和互斥语义工作。
- 实际：共享测试通过 `other-sources-a1` 点不到入口，30 s 超时；迁移到 `manage-a1` 后该用例绿。
- 分类：旧入口契约过旧；迁移候选绿，但未写入交付补丁。
- 规则：seq 469/470 / `EA-469-01`、`EA-470-01`。
- 证据：全量失败块 10；`triage-other-sources-final4.log` 第 2/7 绿。
- 阶段：第 4 阶段。
- 已裁定可直接处理的条件：按现行 `manage-*` 右键入口迁移；保留同入口/外点/单开/不串画师的断言。
- 真正待用户裁决的问题：无（几何问题归第 9 例统一处理）。

#### 11. `tests/e2e/artist-panel/other-sources.spec.js:142` — 467 限高与内部滚动：上限取视口可用高度，滚到底可见最后一条来源，不牵动侧栏

- 场景：24 个其他来源超过视口；浮层内部滚动，滚到底可见最后一条，侧栏滚动不跟着动。
- 预期：浮层 `maxHeight` 取视口可用高度，内部滚动独立。
- 实际：共享测试找不到旧入口，30 s 超时；迁移后绿。
- 分类：旧入口契约过旧；迁移候选绿。
- 规则：seq 467 / `EA-467-01`。
- 证据：全量失败块 11；`triage-other-sources-final4.log` 第 3/7 绿。
- 阶段：第 4 阶段。
- 已裁定可直接处理的条件：迁移入口，保留“限高、内部滚动、滚到底、侧栏不动”的断言。
- 真正待用户裁决的问题：无。

#### 12. `tests/e2e/artist-panel/other-sources.spec.js:172` — 471 列表滚动时按真实位置重定位；原行离开可视区即关闭（不保留悬空浮层）

- 场景：滚动列表，浮层跟随入口新位置；原行离开可视区时关闭。
- 预期：位置随真实入口更新，离开可视区即关闭。
- 实际：共享测试找不到旧入口，30 s 超时；迁移后绿。
- 分类：旧入口契约过旧；迁移候选绿。
- 规则：seq 471 / `EA-471-01`。
- 证据：全量失败块 12；`triage-other-sources-final4.log` 第 4/7 绿。
- 阶段：第 4 阶段。
- 已裁定可直接处理的条件：迁移入口；保留滚动重定位、离开可视区关闭的断言。
- 真正待用户裁决的问题：无（但第 9 例的打开时 anchor 陈旧问题说明“滚动重定位”这条通过并不能证明“打开时”几何正确）。

#### 13. `tests/e2e/artist-panel/other-sources.spec.js:197` — 500/501 原位刷新：来源增删后按稳定画师身份刷新；最后一个来源消失即关闭且入口消失；筛选排除即关闭

- 场景：通过真实 `panel-changed` 触发全局刷新；来源增删后浮层原位刷新；最后一个来源消失则关闭；筛选排除也关闭。
- 预期：按稳定画师 ID 刷新，不关闭、不串行。
- 实际：共享测试找不到旧入口，30 s 超时；迁移后该用例在补齐真实 `health` 字段后绿。
- 分类：旧入口契约过旧；迁移候选绿。
- 规则：seq 500/501 / `EA-500-01`、`EA-501-01`。
- 证据：全量失败块 13；`triage-other-sources-final4.log` 第 5/7 绿；早先 `triage-other-sources-final3.log` 的 Y3 失败是测试 seam 缺 `health`，不是产品。
- 阶段：第 4 阶段。
- 已裁定可直接处理的条件：迁移入口；seam 账号必须带完整 `health` 字段；保留增删/关闭/筛选断言。
- 真正待用户裁决的问题：无。

#### 14. `tests/e2e/artist-panel/other-sources.spec.js:234` — 501/522 过滤掉锚定画师后浮层随结果集关闭（不经外部点击），不转指相邻行

- 场景：过滤掉浮层锚定画师，结果集变化，浮层应关闭，不能转指相邻行。
- 预期：随结果集关闭，列表滚动位置不变。
- 实际：共享测试找不到旧入口，30 s 超时；迁移后绿。
- 分类：旧入口契约过旧；迁移候选绿。
- 规则：seq 501/522 / `EA-501-01`、`EA-522-01`。
- 证据：全量失败块 14；`triage-other-sources-final4.log` 第 6/7 绿。
- 阶段：第 4 阶段。
- 已裁定可直接处理的条件：迁移入口；保留“不转指相邻行、不滚动”的断言。
- 真正待用户裁决的问题：无。

#### 15. `tests/e2e/artist-panel/other-sources.spec.js:270` — 501/522 排序后浮层随入口重定位；移出可视区即关闭（均不经外部点击）

- 场景：排序后入口位置变化，浮层跟随；入口移出可视区则关闭。
- 预期：不靠外点，按真实入口位置更新/关闭。
- 实际：共享测试找不到旧入口，30 s 超时；迁移后绿。
- 分类：旧入口契约过旧；迁移候选绿。
- 规则：seq 501/522 / `EA-501-01`、`EA-522-01`。
- 证据：全量失败块 15；`triage-other-sources-final4.log` 第 7/7 绿。
- 阶段：第 4 阶段。
- 已裁定可直接处理的条件：迁移入口；保留重定位/移出关闭断言。
- 真正待用户裁决的问题：无（第 9 例的打开瞬间 anchor 问题仍需单独修）。

### D. 画师侧栏外壳（2 例）

#### 16. `tests/e2e/artist-panel/panel-shell.spec.js:36` — 119/1004 半屏覆盖式侧栏：展开不改 #app/顶栏宽度，P1/P2/Y 按稳定顺序，关闭不重置勾选与页面

- 场景：多账号画师按 Y/P/D/P 建档，展开 500px 覆盖式侧栏，检查 P1/P2/Y 稳定顺序、页面宽度、关闭后勾选保留。
- 预期：平台账号按真实记录排序；侧栏不改变 #app/顶栏宽度。
- 实际：测试种子用小写 `p/y/d`，产品按大写平台标识匹配，账号顺序/数量不符合；几何断言未到。
- 分类：**测试种子大小写不匹配**，不是产品布局错误。
- 规则：seq 119/1004 / `EA-119`（1004 为后发补充）。
- 证据：全量失败块 16；`triage-all-candidates-final.log` 中 panel-shell 11 例全绿。
- 阶段：第 4 阶段（侧栏 UI，测试修正）。
- 已裁定可直接处理的条件：种子统一大写 `P/Y/D`；保留半屏宽度、P1/P2/Y 顺序、关闭不重置的断言。
- 真正待用户裁决的问题：无。

#### 17. `tests/e2e/artist-panel/panel-shell.spec.js:280` — 66 平台+稳定账号 UID 精确检索并定位：命中项与记录一致、无副作用（不写绑定/不建画师/不发任务）

- 场景：按平台 + 稳定账号 UID 精确检索，命中真实记录并定位；不得写绑定、建画师或发任务。
- 预期：精确匹配，零副作用。
- 实际：测试种子大小写不匹配，命中数量断言失败。
- 分类：测试种子大小写问题；修正后 11/11 绿。
- 规则：seq 66 / `EA-66`。
- 证据：全量失败块 17；`triage-all-candidates-final.log` 该用例绿。
- 阶段：第 2 阶段（身份检索，UI 验证）。
- 已裁定可直接处理的条件：种子用大写平台；保留“精确命中、无副作用”的负例。
- 真正待用户裁决的问题：无。

### E. 画师行状态（4 例）

#### 18. `tests/e2e/artist-panel/row-state.spec.js:156` — 74 最近一次成功抓取日期固定 YY.MM.DD；无可靠记录显示 --

- 场景：画师行显示最近成功抓取日期；无可靠记录显示 `--`。
- 预期：旧测试仍检查 `fetchDate`。
- 实际：2026-12-17 后发裁决已明确“画师列表去 fetchDate”，现行产品不再渲染该字段。
- 分类：**旧测试断言违反后发裁决**。
- 规则：seq 74；台账第 185 行“加宽半屏并去 fetchDate”；`EA-LAT-M04-05` 第 04-05 项。
- 证据：全量失败块 18；`triage-row-final.log` 9/9 绿；`triage-all-candidates-final.log` 该用例已改为“后发裁决移除画师行抓取日期，不再渲染 fetchDate”。
- 阶段：第 4 阶段（画师行 UI）。
- 已裁定可直接处理的条件：删除 fetchDate 正断言，保留“无 fetchDate、无残留抓取日期文案”的负例；不要改产品回填旧字段。
- 真正待用户裁决的问题：无。

#### 19. `tests/e2e/artist-panel/row-state.spec.js:202` — 507 名称单行省略：超宽尾部省略、完整名经 title/aria 可读，不压掉状态与来源按钮

- 场景：名称超宽时单行省略，完整名仍可读，状态和来源按钮不被挤掉。
- 预期：通过 title/aria 或既有悬停检查完整名。
- 实际：现行产品用 `artist-name-full` 悬停层展示完整名，旧测试只查 title；断言失败。
- 分类：**测试选择器/读取路径过旧**，功能仍在。
- 规则：seq 507 / `EA-507-01`。
- 证据：全量失败块 19；`triage-row-final.log` 9/9 绿。
- 阶段：第 4 阶段（画师行 UI）。
- 已裁定可直接处理的条件：改为悬停 `artist-name-full` 读取完整名；保留“省略、状态/来源按钮不被压掉”的断言。
- 真正待用户裁决的问题：无。

#### 20. `tests/e2e/artist-panel/row-state.spec.js:219` — 508 来源组两档布局：宽度足够与主行同行，真实溢出时整组换到次行（不迁走个别按钮）

- 场景：来源组在宽度足够时与主行同行，真实溢出时整组换行。
- 预期：测试视口应制造真实溢出，而不是在宽视口下期待换行。
- 实际：旧视口不够窄，来源组没有真实溢出，导致断言选错档位。
- 分类：**测试条件错误**，不是布局规则错误。
- 规则：seq 508 / `EA-508-01`。
- 证据：全量失败块 20；`triage-row-final.log` 9/9 绿。
- 阶段：第 4 阶段（画师行 UI）。
- 已裁定可直接处理的条件：把视口缩到 `760x800` 使来源组真实溢出；保留“整组换行、不迁走个别按钮”的断言。
- 真正待用户裁决的问题：无。

#### 21. `tests/e2e/artist-panel/row-state.spec.js:257` — 26 悬停显示已知其他名称：title 列出曾用/其他平台名，当前名与省略文本不被改写

- 场景：悬停画师名，显示曾用名/其他平台名；当前名和省略文本不被改写。
- 预期：通过 title 读取已知其他名称。
- 实际：现行产品使用 `artist-name-full` 悬停层，旧测试只查 title。
- 分类：测试选择器过旧；功能仍在。
- 规则：seq 26 / `EA-26`。
- 证据：全量失败块 21；`triage-row-final.log` 9/9 绿。
- 阶段：第 4 阶段（画师行 UI）。
- 已裁定可直接处理的条件：改为悬停 `artist-name-full` 读取其他名称；保留“当前名/省略文本不被改写”的断言。
- 真正待用户裁决的问题：无。

### F. 画师选择/导航（2 例）

#### 22. `tests/e2e/artist-panel/selection.spec.js:137` — 654 solo loads one scoped view without a second refresh

- 场景：清空勾选后点击画师名单独查看，期望只按该画师范围加载一次瀑布流。
- 预期：只出现 `/api/waterfall`（带该画师范围）；不出现第二次全量刷新。
- 实际：额外出现 `/api/artist-panel` 和 `/api/waterfall/refresh`，测试 `calls` 为 `['/api/waterfall', '/api/artist-panel', '/api/waterfall/refresh']`。
- 分类：**真实重复刷新/请求放大**。功能最终可达（40 张作品出现），但违反该用例的单项加载约束，并造成不必要的面板/瀑布流刷新。
- 规则：seq 654 / `EA-654`（手动改变勾选范围时瀑布流从顶部显示）；本用例进一步要求“single scoped view without a second refresh”。
- 证据：`phase2-final-gate-failure-triage/triage-selection.log`（2 failed）；全量失败块 22。
- 阶段：第 2 阶段（选择/查看导航；性能副作用归第 6 阶段）。
- 已裁定可直接处理的条件：单独查看应只提交一次按画师范围的瀑布流加载；勾选保存成功后不需要为了同一操作再次全量刷新。保留“40 张作品、勾选状态正确、失败时保留单独查看”的断言。
- 真正待用户裁决的问题：没有明确业务歧义；需要产品修复或明确“面板刷新是必要的一致性代价”。但后者会与本用例的 existing assertion 冲突，不能由测试自行放宽。
- 初步位置：`src/web/artist-panel/ArtistPanel.vue:396-403`（`saveSelection` 内 `bumpSelectionRevision()` + `this.refresh()`）、`:412-416`（`onSolo` 先 `setViewingArtist` 再保存），以及 `src/web/waterfall/WaterfallPage.vue:152-162`（`selectionRevision`/`scopeKey` 两个 watcher）与 `src/web/waterfall/refresh-channel.js:19`（`/api/waterfall/refresh`）。

#### 23. `tests/e2e/artist-panel/selection.spec.js:155` — 1046 target opens the artist without saving selection

- 场景：直接打开 `#/artist/<id>`，应显示该画师的作品范围，且不写 selection。
- 预期：`/api/waterfall` 的 `artistId` 等于目标 id；不出现 `/selection` 写请求。
- 实际：`parseHash` 不认识 `#/artist/:id`，视为 home；实际请求的 `artistId` 为 `null`。
- 分类：**真实路由/深链缺陷**。`BindingCandidateDialog.vue` 真实产出 `#/artist/${artistId}` 链接，但路由只识别 review/dashboard/misc-search/task 等形态。
- 规则：seq 1046 / `EA-1046`（A04 待确认事项点击进入对应人工关联确认/处理入口）；目标链接是该处理链的一部分。
- 证据：`triage-selection.log`（1046 失败：`expected '1'`，`received null`）；全量失败块 23。
- 阶段：第 2 阶段（身份归属/人工确认导航）。
- 已裁定可直接处理的条件：在 `parseHash` 增加精确 `#/artist/<数字>` 形态，按 `artistId` 打开画师范围且不写 selection；保留“非精确形态不猜测”的 499 规则。
- 真正待用户裁决的问题：无。
- 初步位置：`src/web/shell/routes.js:9-32`（`parseHash` 没有 artist 分支）；`src/web/shell/BindingCandidateDialog.vue:6`（真实产出 `#/artist/:id`）。

### G. 来源管理（2 例）

#### 24. `tests/e2e/artist-panel/source-manager.spec.js:69` — 126(5)/513 添加来源：真实写端点入库、回执不遮挡不滚动；仅“查看画师”定位，不可见如实提示

- 场景：给画师“甲 来源管理”添加一个 D 账号；回执应显示真实主名，且不遮挡/不滚动列表。
- 预期：旧测试期望回执 `已添加 甲 来源管理`。
- 实际：回执为 `已添加 新增来源查看画师`。实际表现为新增 D 账号后标准名按名称优先级（Y>D>P）重算，D 账号的 `新增来源` 成为当前名，旧名转曾用名。
- 分类：**新业务歧义（身份显示/回执语义）**，不是单纯测试笔误；产品“写成功并刷新”本身成立。
- 规则：seq 126/513 / `EA-126`、`EA-513-01`；来源名称优先级见 `src/server/platform/source-priority-defaults.js`（名称 Y>D>P）与 AGENTS §1。
- 证据：`triage-source-manager.log`（1 failed / 1 passed；回执实际字符串）；全量失败块 24；`triage-source-manager-probe.log`。
- 阶段：第 2 阶段（来源管理/身份显示）。
- 已裁定可直接处理的条件：回执必须使用写操作完成后的真实主名，不能使用写前缓存名；不能为了旧测试保留过期名称。保留“不遮挡、不自动滚动、仅查看画师才定位、不可见如实提示”的断言。
- 真正待用户裁决的问题：新增一个更高名称优先级的 D 账号后，是否应立即把画师标准名改为该账号名（旧名转曾用名），还是保留用户当前名、只在悬停/其他名称里展示新账号名。若前者，测试应改为查询写后真实标准名；若后者，产品需调整名称重算规则。当前无明确裁决，不能强改测试。
- 初步位置：`src/web/artist-panel/SourceManagerModal.vue:166-176`（成功后 `refresh()`）、`:239-243`（用刷新后的 `this.artistName` 发 `added`）；名称重算在服务端身份/名称域，不在本单改动。

#### 25. `tests/e2e/artist-panel/source-manager.spec.js:133` — 505 候选摘要与依据展开：只显示基本信息、缺主页写未核实、弱证据空依据如实说明、无候选编号不假确认

- 场景：候选摘要、证据展开、弱证据说明、无候选编号不假确认；确认失败要如实提示。
- 预期：确认失败文案能匹配 `/确认(未生效|失败)/`。
- 实际：测试前两层已修正（证据行冒号后的空白归一化；多候选改走 `candidate-checkbox` 合作批量导入），但确认失败时 UI 直接显示后端错误码 `candidate_not_found`，不匹配中文期望。
- 分类：**真实错误文案问题/新业务歧义**；不是“假成功”，但把内部错误码直接暴露给用户，是否可接受需裁决。
- 规则：seq 505 / `EA-505-01`（候选摘要、依据、无候选编号不假确认、失败如实说明）。
- 证据：`triage-source505-final2.log`（1 failed / 1 passed；`Received string: "candidate_not_found"`）；全量失败块 25。
- 阶段：第 2 阶段（候选/绑定 UI）。
- 已裁定可直接处理的条件：失败不得假成功、不得重试写；测试补丁中的空白归一化和合作批量复选框修正是可直接保留的；把原始错误码替换成可读中文属于新的产品文案决定。
- 真正待用户裁决的问题：确认失败时是显示“确认未生效/失败，请核对候选状态”这类中文，还是允许显示 `candidate_not_found` 作为诊断信息（或两者同时显示）。在裁决前不把测试改成接受原始码。
- 初步位置：`src/web/artist-panel/SearchCandidates.vue:157-171`（`this.error = payload?.error || '确认未生效…'`，后端错误码被直接展示）。

### H. 1098 账号导入/端口（4 例）

#### 26. `tests/e2e/dashboard/1098-danbooru-cookie-import.spec.js:7` — 1098 imports Danbooru cookies from settings and the Danbooru port card

- 场景：从设置页和 Danbooru 端口卡导入 Cookie，走真实本地平台代理。
- 预期：代理把 `/api/platform/*` 转到假平台，导入成功且页面无 console/pageerror。
- 实际：测试代理正则只覆盖 `accounts|login|ports/:id/account`，没有覆盖 `/port-accounts`、`/ports`、`/login` 的完整形态和 query；请求落到本地 404/空，导入链断。
- 分类：**测试夹具代理缺口/环境问题**，不是产品导入逻辑。
- 规则：seq 1098 / `EA-1098`。
- 证据：全量失败块 26；`triage-1098-combined-final.log` 4/4 绿；`triage-all-candidates-final.log` 中 4 例绿。
- 阶段：第 2 阶段（账号导入，测试修正）。
- 已裁定可直接处理的条件：代理改为按 pathname predicate 覆盖 `/port-accounts`、`/ports`、`/login`、`/login/:id`、`/login/:id/reopen`、`/ports/:id/account`，并保留 query string；不改产品导入代码。
- 真正待用户裁决的问题：无。

#### 27. `tests/e2e/dashboard/1098-pixiv-port-login-forbidden.spec.js:6` — 1098 / CLOSING-12: 7911 系统浏览器登录、复制重开、403 后手动重试绑定

- 场景：7911 端口系统浏览器登录、复制重开、403 后手动重试绑定。
- 预期：代理覆盖登录/重开/端口账号路径，UI 显示 403 后手动重试。
- 实际：代理缺少 `/port-accounts`、`/login` 及 query，测试拿不到平台响应。
- 分类：测试夹具代理缺口；不是产品。
- 规则：seq 1098 / `CLOSING-12`；`EA-1098`。
- 证据：全量失败块 27；`triage-1098-combined-final.log` 4/4 绿。
- 阶段：第 2 阶段。
- 已裁定可直接处理的条件：补代理路径和 query；保留“系统浏览器登录、复制重开、403 手动重试、不伪造成功”的断言。
- 真正待用户裁决的问题：无。

#### 28. `tests/e2e/dashboard/1098-port-account-note.spec.js:10` — 1098 saves a note on the account row and reloads it from a restarted service

- 场景：在端口账号行保存备注，重启服务后仍能读回。
- 预期：备注写入真实本地库，重启后读取一致。
- 实际：代理缺少 `/port-accounts`、`/ports` 路径，端口行读不到平台账号。
- 分类：测试夹具代理缺口；不是产品。
- 规则：seq 1098 / `EA-1098`。
- 证据：全量失败块 28；`triage-1098-combined-final.log` 4/4 绿。
- 阶段：第 2 阶段。
- 已裁定可直接处理的条件：补代理路径/query；保留“真实库、重启读回、不丢备注”的断言。
- 真正待用户裁决的问题：无。

#### 29. `tests/e2e/dashboard/1098-port-account-note.spec.js:63` — 1098 7912 updates an unknown UID in place and follows settings unbind without reload

- 场景：7912 未知 UID 原地更新；设置页解绑后无需刷新即跟随。
- 预期：代理覆盖 `/accounts`、`/login`、`/port-accounts`、`/ports`，UI 原地更新/解绑。
- 实际：代理缺少 `/login`、`/port-accounts` 和 query，未知 UID 链断。
- 分类：测试夹具代理缺口；不是产品。
- 规则：seq 1098 / `EA-1098`。
- 证据：全量失败块 29；`triage-1098-combined-final.log` 4/4 绿。
- 阶段：第 2 阶段。
- 已裁定可直接处理的条件：补代理路径/query；保留“原地更新、设置解绑跟随、无需整页刷新”的断言。
- 真正待用户裁决的问题：无。

### I. 抓取成果 KPI（1 例）

#### 30. `tests/e2e/dashboard/results-kpi.spec.js:224` — 452/453/454/455 仅一圈共享外边框、内部 1px 低对比线、外角沿用卡片圆角、外框略明显

- 场景：三张 KPI 卡共用外框、内部 1px 分隔线，外角沿用主题卡片圆角。
- 预期：旧测试硬编码外角 `6px`。
- 实际：现行 `src/web/shell/tokens.json` 的 `layout.radiusPx` 为 `10`，产品使用 10px。
- 分类：**测试常量过旧**，功能正确。
- 规则：seq 452/453/454/455 / `EA-452-01`、`EA-453-01`、`EA-454-01`、`EA-455-01`。
- 证据：全量失败块 30；`triage-all-candidates-final.log` 中 results-kpi 11 例全绿。
- 阶段：第 4 阶段（仪表盘 UI）。
- 已裁定可直接处理的条件：把期望改为 `tokens.layout.radiusPx`（当前 10px），保留“单圈共享外框、内部 1px、外框略明显”的断言；不要改 tokens 迁就旧测试。
- 真正待用户裁决的问题：无。

### J. 审核工作台（2 例）

#### 31. `tests/e2e/review-workbench-failure.spec.js:49` — 485/492 坏响应反馈（UI）：服务端已提交但响应无法解析 → 结果未知需核对，提供刷新核对入口

- 场景：服务端已提交但响应无法解析；UI 必须显示“结果未知、刷新核对”，不得自动重放。
- 预期：保留“结果未知”状态，刷新后可核对到真实结果；不伪造“已解决”。
- 实际：测试种子缺少真实 `source` 证据，新建事项的 UI 状态停在“待核”，旧断言期待“已解决”不成立；坏响应处理本身未证明失败。
- 分类：**测试夹具缺真实证据**，不是产品坏响应逻辑错误。
- 规则：seq 485/492 / `EA-485-01`、`EA-492-01`。
- 证据：全量失败块 31；`triage-review-failure-fixed.log` 1/1 绿；`triage-all-candidates-final.log` 中 review failure 5 例绿。
- 阶段：第 5 阶段（可靠性/反馈）。
- 已裁定可直接处理的条件：给种子补真实 `source` 证据；保留“结果未知、刷新核对、不重放”的断言，不对“已解决”做强断言。
- 真正待用户裁决的问题：无。

#### 32. `tests/e2e/review-workbench-list.spec.js:23` — 493 工作台功能清单：列表/计数/筛选/备注保存/结论即存/撤销/不可撤销真实反馈

- 场景：审核工作台列表、计数、筛选、备注保存、结论即存、撤销等真实反馈。
- 预期：备注保存后读取反馈。
- 实际：测试查 `review-item-feedback`，产品实际 testid 是 `review-note-feedback`。
- 分类：**测试选择器过旧**。
- 规则：seq 493 / `EA-493-01`。
- 证据：全量失败块 32；`triage-review-list-fixed.log` 1/1 绿。
- 阶段：第 5 阶段（审核工作台）。
- 已裁定可直接处理的条件：改为 `review-note-feedback`；保留备注保存、结论、撤销、不可撤销反馈断言。
- 真正待用户裁决的问题：无。

### K. 设置与偏好（3 例）

#### 33. `tests/e2e/settings/515-priority-save.spec.js:3` — 515 draft survives guarded exit, a real failure rolls back all groups, and retry saves once

- 场景：草稿在受保护退出后保留；真实失败回滚所有组；重试只保存一次。
- 预期：可移动的来源组在真实失败时整体回滚。
- 实际：旧测试从 `priority-tag` 组取可移动按钮；现行规则中标签序是图片序的派生值，不能单独移动，导致 `locator.press` 落在不存在的按钮上并超时。
- 分类：**测试前提错误**（把派生标签序当成可独立编辑组）。
- 规则：seq 515 / `EA-515-01`；标签序“先分类图站后一手站，组内沿用图片序”（AGENTS §1）。
- 证据：全量失败块 33；`triage-515-fixed4.log` 1/1 绿。
- 阶段：第 5 阶段（设置稳定性）。
- 已裁定可直接处理的条件：失败触发器改用可移动的 `image` 组；保留“草稿保留、失败回滚、重试一次”的断言；标签序不单独移动。
- 真正待用户裁决的问题：无。

#### 34. `tests/e2e/settings/84-preference-refresh.spec.js:26` — 84 应用后主题、抽屉字段、键位、图库与已打开过的来源优先级就地刷新

- 场景：应用偏好设置包后，主题/抽屉/键位/图库/来源优先级就地刷新。
- 预期：选择包后预览可见，勾选并应用。
- 实际：测试包的 `sourcePriorities` 直接使用当前各维序，未保证标签序与图片序的派生关系；产品校验拒绝该包，`preference-preview` 不出现。
- 分类：**测试夹具包不合派生规则**，不是产品刷新失败。
- 规则：seq 84 / `EA-84`；来源优先级规则（标签先分类图站后一手站，组内沿用图片序）。
- 证据：全量失败块 34；`triage-settings84-fixed.log` 2/2 绿；`triage-all-candidates-final.log` 中 84 共 12 例绿。
- 阶段：第 5 阶段（设置稳定性）。
- 已裁定可直接处理的条件：`_preference-fixture.js` 的 `pack()` 按分类站规则和图片序派生 tag 序；保留“应用后就地刷新、未保存草稿保留”的断言。
- 真正待用户裁决的问题：无。

#### 35. `tests/e2e/settings/84-preference-refresh.spec.js:75` — 84 刷新只触及已应用项：未保存的抽屉字段与来源优先级草稿保留

- 场景：应用偏好包后只刷新已应用项，未保存的抽屉字段和优先级草稿保留。
- 预期：预览可见并应用成功。
- 实际：同第 34 例，测试包标签序不符合派生规则，预览不出现。
- 分类：测试夹具包不合派生规则。
- 规则：seq 84 / `EA-84`；来源优先级“标签先分类图站后一手站，组内沿用图片序”。
- 证据：全量失败块 35；`triage-settings84-fixed.log` 2/2 绿；`triage-all-candidates-final.log` 中 84 共 12 例绿。
- 阶段：第 5 阶段（设置稳定性）。
- 已裁定可直接处理的条件：`_preference-fixture.js` 的 `pack()` 按分类站规则和图片序派生 tag 序；保留“未保存草稿保留”的断言。
- 真正待用户裁决的问题：无。
- 备注：这是独立的“只触及已应用项”用例，不能因第 34 例绿就合并销账。

### L. 瀑布流分页/卡片/预览（9 例）

#### 36. `tests/e2e/waterfall/24-paging.spec.js:359` — 118/119 两页签各自冻结分页：第二页签首次加载不使第一页签分页过期

- 场景：两个页签各自冻结分页；第二页签首次加载不得使第一页签分页过期；第一页签继续“加载更多”应取回 45 张。
- 预期：`/api/waterfall/page` 返回 200，第一页签页码/画面提交为第 2 页。
- 实际：全量 4 worker 下 30 s 超时；`waterfall-load-more` 被 `<html>` 拦截 pointer events，随后元素 detached，重试失败。
- 分类：**并发/时序/环境不稳定候选**；不是确定的产品分页算法错误，但在官方 4 worker 配置下是真实红态。
- 规则：seq 118/119/24 / `EA-118`、`EA-24`。
- 证据：全量 `playwright-e2e.log` 第 36 个失败块（约 1623–1652 行）；单 worker `playwright-failing-specs-workers1-r2.log` 中该 spec 恢复（99 绿 / 43 红，24-paging 不在 43 红名单）。
- 阶段：第 5 阶段（可靠性）；页面 pointer 命中面也涉及第 4 阶段 UI。
- 已裁定可直接处理的条件：保留“全量红、单 worker 绿”两个事实；先做隔离复现，确认是否为测试/浏览器并发、页面 loading 遮罩或真实按钮可点击性；不得用 `retries`、`skip` 或单 worker 结果冒充全量通过。
- 真正待用户裁决的问题：是否接受“4 worker 全量必须绿”的门槛；若接受，需要产品/测试修复而不是归为环境。
- 初步位置：`tests/e2e/waterfall/24-paging.spec.js:359-378`；产品侧先查 `src/web/waterfall/WaterfallPage.vue` 的 loading/overlay 与 `waterfall-load-more` 的 pointer 状态，但本单未做产品修改。

#### 37. `tests/e2e/waterfall/612-artist-shortcuts.spec.js:4` — 612 仅显示本图源画师主页，站名使用实际回链

- 场景：作品详情只显示本图源画师主页，站名使用实际回链。
- 预期：唯一 `preview-artist` 链接指向本图源画师，文案/站名正确。
- 实际：测试额外断言 `.img_detail_tag.tag_type_artist` 总数为 1，实际为 2；页面有多个画师标签（含非本图源展示），该总数断言不是“本图源唯一主页链接”的正确判据。
- 分类：**测试断言过宽**；产品唯一 `preview-artist` 链接正确。
- 规则：seq 612；`EA-1040`（含 seq 612 标签展示）。
- 证据：全量失败块 37；`triage-612-fixed.log` 1/1 绿。
- 阶段：第 4 阶段（瀑布流详情 UI）。
- 已裁定可直接处理的条件：删除错误的“画师标签总数=1”断言，保留 `preview-artist` 唯一、文案、站名、作品回链排除的断言。
- 真正待用户裁决的问题：无。

#### 38. `tests/e2e/waterfall/622-cover-failure-placeholder.spec.js:13` — 622 / 749 失败占位区仍打开作品详情

- 场景：封面加载失败，卡内出现失败占位/重试；点击封面区域仍能打开作品详情。
- 预期：失败占位可见，点击后打开预览。
- 实际：测试 route 只匹配不带 query 的 cover URL；产品请求带 `?variant=thumb`，失败没有被注入，占位不出现。
- 分类：**测试路由匹配缺口**，不是产品占位逻辑。
- 规则：seq 622/749 / `EA-622`、`EA-749`。
- 证据：全量失败块 38；`triage-622-fixed.log` 3/3 绿。
- 阶段：第 4 阶段（瀑布流封面 UI）。
- 已裁定可直接处理的条件：cover route 改为 pathname predicate，覆盖 `?variant=thumb`；保留“失败占位、重试、仍可打开详情”的断言。
- 真正待用户裁决的问题：无。

#### 39. `tests/e2e/waterfall/622-cover-failure-placeholder.spec.js:24` — 622 封面失败在卡内提示，经点击重试原位补齐

- 场景：封面失败后在卡内提示，点击重试原位补齐。
- 预期：失败提示可见，重试后同一卡片位置补齐。
- 实际：同第 38 例，cover route 没有匹配 `?variant=thumb`，失败未注入。
- 分类：测试路由匹配缺口。
- 规则：seq 622/749 / `EA-622`、`EA-749`。
- 证据：全量失败块 39；`triage-622-fixed.log` 3/3 绿。
- 阶段：第 4 阶段（瀑布流封面 UI）。
- 已裁定可直接处理的条件：cover route 改为 pathname predicate，覆盖 `?variant=thumb`；保留“失败提示、点击重试、原位补齐”的断言。
- 真正待用户裁决的问题：无。
- 备注：这是独立的“点击重试”用例。

#### 40. `tests/e2e/waterfall/622-cover-failure-placeholder.spec.js:24` — 622 封面失败在卡内提示，经cover-ready原位补齐

- 场景：封面失败后在卡内提示；收到 `cover-ready` 后原位补齐。
- 预期：失败提示可见，cover-ready 后同卡片补齐。
- 实际：同第 38 例，cover route 没有匹配 `?variant=thumb`，失败未注入。
- 分类：测试路由匹配缺口。
- 规则：seq 622/749 / `EA-622`、`EA-749`。
- 证据：全量失败块 40；`triage-622-fixed.log` 3/3 绿。
- 阶段：第 4 阶段（瀑布流封面 UI）。
- 已裁定可直接处理的条件：cover route 改为 pathname predicate，覆盖 `?variant=thumb`；保留“失败提示、cover-ready、原位补齐”的断言。
- 真正待用户裁决的问题：无。
- 备注：这是独立的“cover-ready”用例。

#### 41. `tests/e2e/waterfall/cluster.spec.js:19` — 677/682 R-16 簇默认展开且连续，封面右上只显示本组数量

- 场景：相似簇默认展开、成员连续，封面角标显示本组数量。
- 预期：旧 R-16 测试期望“数量角标在右上角”。
- 实际：产品把右上角留给来源简称（2026-12-17 后发裁决“卡片右上角仅站点简称”），数量角标在右下角（`top:auto; bottom:0; right:0`）。
- 分类：**旧规则位置被后发裁决覆盖**，不是数量/簇行为错误。
- 规则：seq 677/682 / `EA-677`、`EA-682`；后发裁决见台账第 185 行和 AGENTS §2“卡片右上仅站点简称”。
- 证据：全量失败块 41；`triage-all-candidates-final.log` 中 cluster 1/1 绿。
- 阶段：第 4 阶段（瀑布流卡片 UI）。
- 已裁定可直接处理的条件：测试改查数量角标 `bottom:0/right:0`，同时断言来源简称 `card-source` 在 `top:0/right:0`；保留“簇默认展开、成员连续、只显示本组数量”的断言。不要恢复旧“右上数量”以覆盖新裁决。
- 真正待用户裁决的问题：无。

#### 42. `tests/e2e/waterfall/preview.spec.js:61` — 691 取图失败保持占位并给出如实原因（不渲染破图、不伪造成功）

- 场景：HD 原图取图失败；保留低清封面或空占位，给出失败原因，不渲染破图。
- 预期：旧测试只接受 `preview-placeholder`。
- 实际：产品失败后保留低清 `preview-cover`（有封面时），没有 `preview-placeholder`；低清封面不是破图，失败文案正确。
- 分类：**测试对占位形态的假设过窄**。
- 规则：seq 691 / `EA-691`。
- 证据：全量失败块 42；`triage-preview-fixed.log` 2/2 绿；`triage-all-candidates-final.log` 中 preview 多例绿。
- 阶段：第 4 阶段（瀑布流预览 UI）。
- 已裁定可直接处理的条件：允许 `preview-cover` 或 `preview-placeholder` 二者之一可见；仍然断言 `preview-image` 数量为 0、失败文案如实、没有伪造成功。
- 真正待用户裁决的问题：无。

#### 43. `tests/e2e/waterfall/preview.spec.js:70` — 691 解码失败保持占位并给出如实原因（HTTP 200 但字节不可解码）

- 场景：HTTP 200 但字节不可解码；保留占位/低清封面，失败文案如实，临时 blob URL 回收。
- 预期：占位可见，blob created=1/revoked=1。
- 实际：同第 42 例，产品保留 `preview-cover`，旧测试只找 `preview-placeholder`。
- 分类：测试占位形态假设过窄。
- 规则：seq 691 / `EA-691`。
- 证据：全量失败块 43；`triage-preview-fixed.log` 2/2 绿；`triage-all-candidates-final.log` 中预览相关用例绿。
- 阶段：第 4 阶段（瀑布流预览 UI）。
- 已裁定可直接处理的条件：允许 `preview-cover` 或 `preview-placeholder` 二者之一可见；保留“失败文案如实、blob 回收”的断言。
- 真正待用户裁决的问题：无。
- 备注：保留 blob created=1/revoked=1 的断言。

#### 44. `tests/e2e/waterfall/rotate-download.spec.js:146` — REQ-D019-1 预览内旋转：封面/预览同源，关闭不归零，退出放大归零

- 场景：预览内旋转，封面/预览同源；关闭不归零；退出放大归零。
- 预期：从放大状态退出时，缩放回到基准并归零旋转。
- 实际：旧测试在未进入放大状态时直接点 `preview-zoom-out`；该按钮在基准态不可用/不存在，30 s 超时。
- 分类：**测试操作前提错误**。
- 规则：REQ-D019-1。
- 证据：全量失败块 44；`triage-all-candidates-final.log` 中 rotate-download 5 例全绿。
- 阶段：第 4 阶段（瀑布流预览 UI）。
- 已裁定可直接处理的条件：先点 `preview-scale-Original` 进入放大，再点 `preview-zoom-out` 退出；保留“旋转同源、关闭不归零、退出放大归零”的断言。
- 真正待用户裁决的问题：无。

## 4. 44 例汇总与阶段归属

| 分类 | 例数 | 用例 |
|---|---:|---|
| 旧测试/夹具已明确可更正，候选绿 | 31 | 2、3–8、16–17、18–21、26–29、30、31–32、33–35、37、38–40、41、42–43、44 |
| 真实产品缺陷/行为差异 | 4 | 1（菜单关闭）、9（浮层打开时 anchor 陈旧）、22（重复刷新）、23（`#/artist/:id` 深链） |
| 待用户裁决 | 2 | 24（名称/回执）、25（错误文案） |
| 旧入口迁移实验 6/7 绿，未入交付补丁 | 6 | 10–15（9 的几何红已单列在真实缺陷，不重复计数） |
| 并发/时序不稳定，全量红、单 worker 绿 | 1 | 36（24-paging） |
| 合计 | 44 | — |

> 说明：第 9 例所在的 7 个 other-sources 用例在共享测试中全红；隔离迁移后 6/7 绿（10–15），只有第 9 例几何红。因此“31 个候选绿”不包含 other-sources 的任何一例；迁移实验的 6 个绿也没有写入交付补丁，不能当成共享测试已修。第 1 例同时存在真实菜单遮挡和“关闭时机”业务裁决，按真实缺陷计入 4 类；待裁决表另列其关闭策略，不重复计数。第 9 例没有业务裁决，仅为第 4 阶段真实几何缺陷。

### 4.1 阶段归属（功能责任，不按测试文件机械分层）

| 阶段 | 本单相关失败/事实 | 说明 |
|---|---|---|
| 第 2 阶段：身份归属/账号导入 | 461 Node 红；3–8（835）；17（66 身份检索）；22（654 选择/查看）；23（1046 人工确认深链）；24–25（来源管理/候选）；26–29（1098 账号导入/端口）；S4（pending 74 不消减） | 这些是本轮第二阶段必须闭合或明确裁决的身份/导入/绑定链。22 的重复刷新先按第 2 阶段导航修，性能副作用归第 6 阶段复核。 |
| 第 3 阶段：下载 | S5（下载完成数 8 不变；ID 7 尝试 1829→1916；持续 `download_size_rejected_1551x1080`） | 用户已裁定取消下载分辨率硬门槛；当前仍拒绝 1551×1080，是第三阶段真实红态，不能算第二阶段阻挡。 |
| 第 4 阶段：UI | 1（账号菜单）；2（紫点测试）；9–15（other-sources）；16（侧栏顺序测试）；18–21（row-state）；30（KPI 圆角）；37–44（瀑布流卡片/预览/旋转） | 其中 2/16/18–21/30/37–44 是已明确可更正的测试；1/9 是真实 UI 缺陷。 |
| 第 5 阶段：可靠性 | 31–32（审核反馈/选择器）；33–35（设置草稿/偏好包）；36（分页并发） | 审核/设置候选绿；分页全量红、单 worker 绿，按可靠性独立红态保留。 |
| 第 6 阶段：运行性能 | S1、S2、S3、S6、S7、S8、S9、S10、S11、S12、S13；22 的请求放大副作用 | 启动/首屏/抓取/重扫/封面/Y 队列/端口利用率/CPU/HTTP 等，按既有实机事实继续第 6 阶段，不在本单重启生产。 |

## 5. S1–S13 既有实机事实（不重新启动生产）

> 来源：`report-group-phase2-final-build-live.md` 第 8 节及 `phase2-final-live/` 原始快照。以下只复述既有事实和阶段归属，不把缺测写成 PASS。

| 项 | 既有事实 | 本单判定 | 阶段 |
|---|---|---|---|
| S1 启动 | 真实快捷方式链成功，HTTP 200 `10.5027 s`；精确人工双击到 HTTP 200/首屏未插桩 | 链路成功，绝对时延未达“几秒”，不能 PASS | 第 6 阶段 |
| S2 首屏阅读 | T5 ready/首卡 `25.923/30.730 s`；T15 后 `14.166/18.987 s`；初始探针 60 s 等待失败 | 用户“几秒正常阅读”未达，失败候选 | 第 6 阶段 |
| S3 抓取吞吐 | `crawl_task.done=488` 四轮不变，三窗口增量 0，最后 done 约 46 h 前 | 真实吞吐异常候选 | 第 6 阶段 |
| S4 绑定待确认 | `binding_candidate.pending=74` 四轮不变，T0→T10→T15 无消减 | 第 2 阶段身份功能必须本轮闭合的红态 | 第 2 阶段 |
| S5 下载 | 完成数 8 不变；ID 7 尝试 `1829→1916`，running/failed 交替，持续 size rejected | 第 3 阶段真实红态；用户已取消尺寸硬门槛，当前行为与裁决冲突 | 第 3 阶段 |
| S6 重扫/建表/封面 | rescan queued 有流转但 done 仍 1；D/Y/S/G profile 有推进；cover 到 T15 仅 +10 | 部分推进，未验收 | 第 6 阶段 |
| S7 Y 队列 | T15 排队 57，T10→T15 零发起；8377 idle、三备用口 pending | 调度异常候选 | 第 6 阶段 |
| S8 利用率/瓶颈 | G 32.1%、R34 57.3%、D Ajax 37.9%、D 图 12.8%、P Ajax 49.6%、ART 61.5%、BILI 32%、TWITTER 83%、SKEB 9.5%、TUMBLR 0.7%、Y/S 0%；多处积压与空窗并存 | 待分诊的真实异常面 | 第 6 阶段 |
| S9 P 图片 | 三窗口均无 P image 观测，dashboard 也不单列 P image | 缺测，不得判通过/无请求 | 第 6 阶段 |
| S10 错误分诊 | SKEB 19–37 个 4xx/窗口；ARTSTATION 1–4；P 少量 4xx/网络错误；TUMBLR 429；R34 偶发网络错误 | 网络/端点与产品原因待分诊 | 第 6 阶段 |
| S11 CPU/Python | Node 主线程 94.5/99.1/95.1%；Python 13→47→39→49，频繁创建退出 | 真实高负载候选 | 第 6 阶段 |
| S12 HTTP | health 冷样本最高 3057 ms；waterfall 约 2.2 s；artist-panel 4.55–4.70 s；notifications 1.84 s；ports 最大 3.25 s | 性能异常候选 | 第 6 阶段 |
| S13 测量口径 | T0 迟到 53 s；人工双击、P image、S dashboard 聚合、门禁 I/O 隔离、逐段 SQL/序列化耗时均缺测 | 测量缺口，不得据此宣称全量 PASS | 第 6 阶段 |

**阶段 2 必须本轮闭合的实机项**：S4（pending 74 不消减）。其余 S1/S2/S3/S5/S6–S13 按上表归属第 3/6 阶段；S13 是测量缺口，不能用后续“功能可达”替代。

## 6. 第二阶段需要整改的范围

### 6.1 必须本轮闭合（第 2 阶段）

1. **461/F-01 边界**：采用候选测试（可信 Pixiv 主机 + 同 UID + 无 base origin 可识别），或由用户明确“无 base origin 一律不识别”后改产品。两者只能选一个，不能测试/产品双标准。
2. **835 六例**：pid555 改为 `manual`；yid777 迁移到合作作品复选框/批量导入；保留人工绑定保护、默认勾选、多候选人工确认、不提前写绑定等负例。
3. **1098 四例**：只修测试代理路径/query，证明 Danbooru Cookie 导入、Pixiv 登录/403 手动重试、端口账号备注持久化、7912 未知 UID 原地更新/解绑跟随；不要改产品导入逻辑。
4. **66 身份检索**：测试种子大写 `P/Y/D`；保留精确匹配、零副作用。
5. **1046 深链**：在 `parseHash` 增加精确 `#/artist/<数字>`，按 artistId 打开范围且不写 selection。
6. **654 单独查看**：消除重复 `/api/artist-panel` 和 `/api/waterfall/refresh`；至少保证一次按画师范围的瀑布流加载，勾选状态仍正确。
7. **S4**：`binding_candidate.pending=74` 四轮不消减是第二阶段身份功能红态；必须在第 2 阶段证明待确认消减机制真实推进，不能留给第 6 阶段。
8. **来源管理 24/25**：先由用户裁决名称重算/回执语义和错误文案；裁决后只改测试或只改产品的一侧，保留负例。

### 6.2 后续阶段独立红态（不得用本单改层级掩盖）

- 第 3 阶段：S5 尺寸拒绝/单图停止；用户已取消尺寸硬门槛，当前 `download_size_rejected_1551x1080` 是真实红态。
- 第 4 阶段：1（账号菜单关闭）、9（other-sources 浮层打开时 anchor 陈旧）；其余 2/10–21/30/37–44 的测试候选只解决旧断言，不等于 UI 最终验收。
- 第 5 阶段：31–35 的反馈/设置候选绿只证明测试契约对齐；36 的 4 worker 红态必须保留，不能以单 worker 99 绿替代。
- 第 6 阶段：S1/S2/S3/S6/S7/S8/S9/S10/S11/S12/S13 及 654 的请求放大副作用，按实机性能/调度/测量缺口独立推进。

### 6.3 验证建议

- 第 2 阶段整改后先跑 `461` 单文件（Node 7 例）、`835` 六例、`1098` 四例、`66`、`1046` 相关选择/深链、`source-manager` 两例；全部用隔离数据/端口/构建。
- 第 4 阶段再跑 `other-sources` 7 例（先修 anchor）、账号菜单、row-state、results-kpi、612/622/cluster/preview/rotate；不要在第 2 阶段用这些 UI 绿态替代身份验收。
- 第 5 阶段跑 review/settings/24-paging；分页必须在官方 4 worker 下复现并转绿，单 worker 绿只作定位材料。
- 全量 L2/L3 仍按项目验证入口执行；本单没有执行全量、没有构建、没有启动生产。

## 7. 测试补丁候选

- 路径：`artifacts/B03/circle-y123-20261218/phase2-final-gate-failure-triage-tests.patch`
- 大小/行尾：40,146 B；UTF-8；LF（已从 PowerShell 生成的 CRLF 转回 LF）。
- 内容：19 个测试/夹具文件，189 insertions / 96 deletions；只含 `tests/e2e/**` 与 `tests/integration/artist-panel/461-verified-home-link.test.mjs`，没有产品、配置或共享 `dist`。
- 应用基线：本轮全量副本 `D:\tmp\r275-phase2-final-full-gate-20261219-1926\applycheck2`；`git apply --check` 退出 0，日志见 `phase2-final-gate-failure-triage/patch-apply-check.log`。
- 共享树说明：共享树有并行改动，同一补丁直接 `git apply --check` 会出现上下文冲突（已实测）；这是基线差异，不是补丁业务内容错误。启用前应在对应阶段基线副本重新核对 `git apply --check`，不要覆盖并行成果。
- 绿态证据：`triage-all-candidates-final.log` 101 passed（17 个 E2E 文件，覆盖 31 个原失败 E2E 用例）；`triage-461-final.log` 7 tests / 7 pass / 0 fail。
- **部分候选，不得冒称绿**：补丁中的 `source-manager.spec.js` 只修正了证据行空白归一化和合作批量复选框入口；`505` 仍因 `candidate_not_found` 原始错误码红（`triage-source505-final2.log` 1 failed / 1 passed）。`126(5)/513` 也未包含在补丁里。
- `other-sources.spec.js` 的 6/7 迁移实验没有写入补丁；第 9 例几何红仍是真实 UI 缺陷。

| 文件 | 变更目的 | 定向结果 |
|---|---|---|
| `tests/e2e/account-buttons-visual.spec.js` | 182 增加同画师真实邻位，横/纵任一方向不重叠 | 11/11 绿 |
| `tests/e2e/artist-panel/835-identify-search.spec.js` | pid555 `manual`；yid777 合作批量复选框/导入；候选目标流程 | 6/6 绿 |
| `tests/e2e/artist-panel/panel-shell.spec.js` | 平台种子大写 `P/Y/D` | 11/11 绿 |
| `tests/e2e/artist-panel/row-state.spec.js` | 去 fetchDate；悬停 `artist-name-full`；508 视口 760×800；名称/其他名称读取 | 9/9 绿 |
| `tests/e2e/artist-panel/source-manager.spec.js` | 证据行空白归一化；合作批量 `candidate-checkbox` | **部分：1 passed / 1 failed** |
| `tests/e2e/dashboard/1098-danbooru-cookie-import.spec.js` | 代理补 `/port-accounts`、`/ports`、`/login`、query | 4/4 绿（与其他 1098 合计） |
| `tests/e2e/dashboard/1098-pixiv-port-login-forbidden.spec.js` | 代理补登录/重开/端口账号/query | 4/4 绿 |
| `tests/e2e/dashboard/1098-port-account-note.spec.js` | 代理补 `/port-accounts`、`/ports`、`/login`、query（两例） | 4/4 绿 |
| `tests/e2e/dashboard/results-kpi.spec.js` | 外角 6px → `tokens.layout.radiusPx` 10px | 11/11 绿 |
| `tests/e2e/review-workbench-failure.spec.js` | 坏响应种子补真实 `source` 证据，保留“结果未知/刷新核对” | 5/5 绿 |
| `tests/e2e/review-workbench-list.spec.js` | 反馈 testid `review-item-feedback` → `review-note-feedback` | 8/8 绿 |
| `tests/e2e/settings/515-priority-save.spec.js` | 标签序不可单独移动，失败触发器改 image | 1/1 绿 |
| `tests/e2e/settings/_preference-fixture.js` | 偏好包按分类站规则和图片序派生 tag 序 | 84 共 12/12 绿 |
| `tests/e2e/waterfall/612-artist-shortcuts.spec.js` | 删除错误的画师标签总数断言，保留唯一 `preview-artist` | 1/1 绿 |
| `tests/e2e/waterfall/622-cover-failure-placeholder.spec.js` | cover route 改 pathname predicate，覆盖 `?variant=thumb` | 3/3 绿 |
| `tests/e2e/waterfall/cluster.spec.js` | 来源简称右上、簇数量右下；保留簇展开/连续 | 1/1 绿 |
| `tests/e2e/waterfall/preview.spec.js` | 失败后允许 `preview-cover` 或 `preview-placeholder` | 预览相关全绿 |
| `tests/e2e/waterfall/rotate-download.spec.js` | 先 `preview-scale-Original` 再 `preview-zoom-out` | 5/5 绿 |
| `tests/integration/artist-panel/461-verified-home-link.test.mjs` | 无 base origin 时可信 Pixiv 主机 + 同 UID 可识别；非 Pixiv 仍 null | 7/7 绿 |

## 8. 五项最高要求逐项评价

### 8.1 功能完整

**不成立。** Node 仍有 1 红 1 skip；E2E 仍有 44 红，其中 13 例未转绿；S1–S13 有失败候选和缺测。31 个候选绿只覆盖“旧测试/夹具”部分，不能替代 44 例全绿和第二阶段 S4 的实机闭合。

### 8.2 模块化

**本单不能判 PASS；发现真实耦合信号，需要整改时按功能边界核对。**

- `ArtistPanel.saveSelection` 同时触发面板刷新和 `selectionRevision`，`WaterfallPage` 又分别监听 `selectionRevision`/`scopeKey`，同一 solo 操作产生两条刷新链（654）。这是跨模块状态耦合的直接证据，不是单纯测试问题。
- `BindingCandidateDialog` 产出 `#/artist/:id`，`routes.js` 却不解析该形态（1046）。这是消费方与接口契约不一致。
- `SourceButtons` 的菜单模板、定位和关闭状态都在同一组件内，但没有外点/悬停关闭；`OtherSourcesPopover` 的 anchor 在菜单打开前记录、菜单改变布局后不重算（1/9）。这是 UI 状态与布局生命周期的耦合信号。
- `SearchCandidates` 直接把后端 `error` 字段暴露给用户（25），缺少错误码到用户文案的单一映射。
- 本轮没有改产品，不能把全量门禁的结构 PASS/`export-contract` 快照当成新的结构裁决；修复上述问题时必须由 Group 按导出面、全部消费方、`@state-holder` 和 20KB 独立复核。

### 8.3 禁止补丁套补丁

**测试补丁本身没有产品兼容层；但真实缺陷必须根因修复。**

- 测试补丁只替换过期断言/夹具，没有覆写产品、没有旁路、没有新增兼容层。
- 461 的候选不是“给不存在的东西加校验”，而是让测试与现行“可信 Pixiv 主机 + 同 UID”规则一致；非 Pixiv 主机、其他 UID、作品回链等负例仍保留。
- 1/9/22/23 不能靠再写一个 UI 特判或测试放宽来盖住；必须分别修菜单生命周期、anchor 重算、solo 刷新链、精确路由。
- 24/25 在用户裁决前不写“兼容文案”或“双标准”。若裁决为保留当前名/允许原始码，只改测试一侧；若裁决为中文文案/名称保留，只改产品一侧。

### 8.4 禁止给不存在的东西加判定、校验

**测试候选没有新增无调用方的公开面；产品侧存在需要避免的过度校验风险。**

- 182 的邻位、835 的合作复选框、1098 的代理路径、612 的唯一链接、622 的 query 覆盖都是真实调用面，不是为“以后可能”写回退。
- 461 不应为了旧测试新增“没有 base origin 就一律拒绝”的额外校验，除非用户明确要求；当前候选保留真实主机/UID 判定。
- 25 不应为错误码新增一张“所有后端错误码”的大映射；只对真实会展示的确认失败路径做单一文案映射，或由用户接受原始码。
- 第 9 例的 anchor 修复应使用真实入口矩形和同一浮层定位规则，不新增第二套坐标/兼容层。

### 8.5 必须留下良好的修改空间

**尚未成立。**

- 测试补丁 19 文件、189/96 行，覆盖 31 个用例，规模可控；所有测试文件均未超过 20KB（最大约 18.2 KiB 的 `preview.spec.js`）。
- 但 44 个失败分布在 22 个 spec，且多处依赖精确几何、CSS 值、testid 和本地假代理；这说明测试与 UI 细节耦合较深，后续小改动容易牵动多例。修复时应优先收敛到“真实入口/真实契约”断言，避免再复制一套 fixture 或坐标。
- 真实缺陷 1/9/22/23 的修复点都较局部；但 22 同时涉及 `ArtistPanel` 与 `WaterfallPage` 两个模块，必须按单一刷新链修，不能再用一个补丁叠一个补丁。
- 24/25 的裁决应先定“谁是唯一事实源”（名称/错误文案），避免同一事实在服务端、组件、测试三处重复表示。

## 9. 真正待用户裁决的问题

1. **461 无 base origin**：采用“可信 Pixiv 主机 + 同 UID 可识别”的候选测试，还是要求“没有平台配置一律不识别”的产品更严格边界？建议前者；若后者，需改产品并保留负例。
2. **24 名称/回执**：新增更高名称优先级的 D 账号后，画师标准名是否立即改为该账号名（旧名转曾用名），还是保留用户当前名？这决定回执应显示“新增来源”还是“甲 来源管理”。
3. **25 确认失败文案**：`candidate_not_found` 这类后端错误码是否允许直接显示，还是必须映射为中文“确认未生效/失败，请核对候选状态”？裁决前不把测试改成接受原始码。
4. **1 账号菜单关闭策略**：外点关闭、悬停其他账号关闭，还是两者都要？现有规则只规定右键菜单内容，没有明确关闭时机。
5. **36 分页并发门槛**：官方 4 worker 全量必须绿，还是接受单 worker 绿？项目默认 4 worker，建议必须绿；若接受单 worker，需用户明确改变验收口径。
6. **504 测试凭据**：是否为该项提供专用测试凭据；本单按禁止接触凭据处理，保留 skip。

> 461/24/25/1/36/504 都不是“测试名不好看”之类的小事：它们分别涉及身份边界、名称显示、错误文案、菜单可用性、全量稳定性和凭据缺测。没有裁决时继续红态/缺测登记，不擅自改产品。

## 10. 证据索引

| 证据 | 用途 |
|---|---|
| `phase2-final-full-gate/node-test-final.log` / `node-test-final-result.json` | Node 全量 3994 例、3992 绿、1 红、1 skip；461 断言原文 |
| `phase2-final-full-gate/playwright-e2e.log` | E2E 全量 494 例、450 绿、44 红；各失败块 |
| `phase2-final-full-gate/playwright-failing-specs-workers1-r2.log` | 22 spec 单 worker 99 绿 / 43 红；24-paging 恢复事实 |
| `phase2-final-full-gate/prior44-recheck.log` | 历史 44 项 35 文件 142/142 绿（仅历史材料） |
| `phase2-final-full-gate/20kb-code-inventory.csv`、`over-20kb-final.csv` | 20KB 门禁；无超限 |
| `phase2-final-gate-failure-triage/triage-all-candidates-final.log` | 101 E2E 候选绿（覆盖 31 个原失败用例） |
| `phase2-final-gate-failure-triage/triage-461-final.log` | 461 Node 7/7 绿 |
| `phase2-final-gate-failure-triage/triage-row-final.log` | row-state 9/9 绿 |
| `phase2-final-gate-failure-triage/triage-835-final.log` | 835 6/6 绿 |
| `phase2-final-gate-failure-triage/triage-acctvisual-final.log` | account-buttons-visual 11/11 绿 |
| `phase2-final-gate-failure-triage/triage-1098-combined-final.log` | 1098 4/4 绿 |
| `phase2-final-gate-failure-triage/triage-settings84-fixed.log` | 84 2/2 绿（全 spec 12/12） |
| `phase2-final-gate-failure-triage/triage-515-fixed4.log` | 515 1/1 绿 |
| `phase2-final-gate-failure-triage/triage-review-failure-fixed.log` | review failure 1/1 绿 |
| `phase2-final-gate-failure-triage/triage-review-list-fixed.log` | review list 1/1 绿 |
| `phase2-final-gate-failure-triage/triage-612-fixed.log` | 612 1/1 绿 |
| `phase2-final-gate-failure-triage/triage-622-fixed.log` | 622 3/3 绿 |
| `phase2-final-gate-failure-triage/triage-preview-fixed.log` | preview 2/2 绿 |
| `phase2-final-gate-failure-triage/triage-selection.log` | 654/1046 2 红，真实问题 |
| `phase2-final-gate-failure-triage/triage-source-manager.log` | 126/505 2 红，名称/错误文案事实 |
| `phase2-final-gate-failure-triage/triage-source505-final2.log` | 505 部分修复后仍红：`candidate_not_found` |
| `phase2-final-gate-failure-triage/triage-other-sources-final4.log` | 迁移后 6/7 绿，几何 1 红 |
| `phase2-final-gate-failure-triage/triage-other-geom.log` | 浮层 anchor 实测：入口 y=156.78，浮层 top=224 |
| `phase2-final-gate-failure-triage/patch-apply-check.log` | 候选补丁在基线副本 `git apply --check` 退出 0 |
| `phase2-final-gate-failure-triage/patch-stat.txt` | 19 文件，189 insertions / 96 deletions |
| `report-group-phase2-final-full-gate.md` | Node/E2E/结构/历史基线原始报告 |
| `report-group-phase2-final-build-live.md`、`phase2-final-live/**` | S1–S13 实机事实与四轮快照 |

## 11. 最终状态

- 本轮结论：**不是 PASS**；第二阶段不能收口，L2 不能宣称通过。
- 已交付：本报告、证据目录、仅测试/夹具的 unified diff 候选；未提交、未推送、未启动生产、未跑全量 Node/E2E。
- 下一步：主控按已授权范围推进第 2 阶段真实缺陷（22/23）和 S4；第 4 阶段真实 UI 缺陷（1/9）独立整改；461、24、25 的业务边界/文案及 1 的菜单策略、36 的并发门槛、504 的凭据缺测按用户裁决处理。第 3 阶段 S5、后续第 5/6 阶段事实独立保留红态，不用本单测试绿替代。

