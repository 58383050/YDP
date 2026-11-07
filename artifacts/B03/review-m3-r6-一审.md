PASS

# B03 / M3 账号健康域候选整改轮 r6 —— 独立只读一审报告

> 一审结论：**FIRST_REVIEW_PASS**。本结论仅为独立一审通过，不代表整批最终交付 PASS；
> 依 `first-review.md` / `stage-acceptance.md`，只有一审 PASS 且与送二审候选一致时，主控才可另派
> 固定 `gpt-6.1-sol / ultra` 只读二审会话；本席无权宣布最终 PASS、不调用 Codex、不创建子代理、不集成。
> 阻断条目：**0 条**。非阻断登记：FR-M3-N01 … FR-M3-N06（只登记，不整改）。

## 0. 审核身份与候选绑定

| 项 | 值 |
|---|---|
| 审核角色 | WB国际4 hy4一审审核（非 GPT 独立一审；来源执行助手 ID 14；账号/模型 `custom:workbuddy-intl4 / hy4`，Tencent Hunyuan Hy） |
| 审核会话 | 本独立只读一审会话（与作者/主控不同会话）；会话绑定标识 = 本报告路径 + 自建镜像 `D:/tmp/m3-r6-review-a91f3e7c`；无外部会话 ID 可报，不伪造 |
| 被审候选（唯一） | `artifacts/B03/candidates/m03-plan.09a448f5.md` |
| 候选 SHA256（复算） | `2F472EB8E9740DC4D0D66777DCDCE569B2B1EB9B5A2A844406E2A0C3CA7C57AD`（与派单 `2f472eb8…57ad` 一致，大小写归一） |
| 候选字节数（复算） | 241466（与派单一致） |
| 审核范围 | §1（275/275 覆盖声明）、§2.1 改动面、§3 全 35 文件、§4 全 35 代码块、§5 实跑证据、§6.1/6.2/6.3/6.4 全文；B12/B14 重点、B07—B11/B13/B15/FR-M3-01/02/04/05 不回退、28 沿用文件自洽、反向区分能力、四条输出面实跑探针 |
| 判据来源 | `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json`（G-CAND-151/165/192 等）、`ledger/BATCH_PLAN.md` §6（三列格式）、`001_identity.sql`、`sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js`、`artifacts/B03/fill.json` notes[13] 裁定三、`construction-plan.md` §6.3/§8；`06_后发工程决定与裁决/`、`09_需求补全与用户裁决/` 的裁决口径按派单引用，未重问 D001—D018 与 Locked G |
| 只读纪律 | 仓库 `src/`、`tests/`、`ledger/`、`artifacts/`、根配置全程未写；本报告是本席唯一写入仓库的文件 |
| 镜像绝对路径 | `D:/tmp/m3-r6-review-a91f3e7c`（自建，未复用作者留在 `D:/tmp/` 下的任何镜像） |
| 工作脚本/日志目录 | `D:/tmp/m3-r6-review-a91f3e7c-work` |

**审核环境**：本机 Bash 工具实际为 `cmd.exe`（`pwd`/`sha256sum` 不可用）；以 PowerShell + `node`/`python` 直调执行，
按要求绕开 `npx`（本机 `npx.ps1` 被执行策略拦截）。node `v24.21.0`、Python `3.10.3`、git `2.56.0.windows.3`；
系统 Chrome 已安装（`C:\Program Files\Google\Chrome\Application\chrome.exe`），Playwright `channel:'chrome'` 可用。

---

## 1. 阻断条目

**本轮阻断条目：0 条**（编号自 `FR-M3-01` 起，本轮无条目可编）。

派单规定的阻断条目格式为「规则/seq｜现象｜复现命令与实跑输出（截关键行）｜判定依据（原件文件+行号或裁决条目）｜修法归属层」。
本轮逐条复核 B12/B14 与全部不回退项（见 §3.9 / §3.10 / §3.11），未发现任何触发 `FIRST_REVIEW_FAIL` 的真实阻断；
候选自身多处明示「不宣布 PASS」「本移交不写成『已实现』」，未越权宣布闭合。故无阻断条目需登记。

---

## 2. 非阻断登记（只登记，不整改）

- **FR-M3-N01｜`homepageUrl` / `/profile/` 字面在全仓仍有存活出现（探活域），与派单括注的「grep 应为空或仅出现在注释/常量说明中」字面不符，但无输出路径。**
  现象：`src/server/platform/profile.js:13-14` 定义 `homepageUrl()` 返回 `${baseUrl}/profile/<platform>/<uid>`；
  `src/server/account-health/probe-runner.js:5,72,109` import 并调用它作为 `fetchGet(url)` 的**入参**；
  `probe-verdict.js:28` `parseHomepageUrl` 解析最终 URL；测试夹具/单测中另有 `/profile/` 字符串（共 7 个「沿用」文件命中，见 §3.11）。
  判定：这些均为 **M3 之前既有、§3 标「沿用（r6 未改）」的探活契约面**，是探活请求对**本地假平台服务**的输入，
  不是 DOM/SSE/JSON/审计的输出通道；派单同段亦要求「含本地假平台服务」且裁定三要求「平台数据只来自本地假平台服务」，
  删除它们将破坏 seq 158 探活与 275 条测试，属于与第 1 项（功能完整）冲突的过度删除。
  实跑反证：§3.8 四通道探针全部 CLEAN，§3.9 证明读取面零 homepage 投影。
  **影响面**：仅影响「字面 grep」这一审核表述的机械符合度；不影响功能、不产生任何主页 URL 输出、不改变结论。
  登记供主控/二审判断是否需把该括注重述为「读取/UI 输出面应为空」。

- **FR-M3-N02｜`config.platformBaseUrl` 字段保留但生产组合根无消费者。**
  现象：`src/server/config.js:33-34` 保留字段，`src/server/main.js` 既未向 `createPanelRoutes` 也未向
  `createAccountHealthServices` 传 `config.platformBaseUrl`；`tests/unit/server/config.test.js:66-67` 仍断言该字段。
  候选 §2.4-8 已登记「字段保留，权威消费面 = B02 接缝的探活/身份 origin 注入，本批不删字段、不改 config 测试（超出裁定授权范围）」。
  **影响面**：字段当前无生产调用方，属登记在案的跨批接缝；不新增判定分支、不产生输出、不影响功能。
  仅提示 B02 收口时需落实该接线；不属本批阻断。

- **FR-M3-N03｜§6.4-1 未逐字复述「冻结脚本无主页构造」这条移交依据。**
  现象：§6.4-1 目标列写明 seq 144 末段「不据本条补造规则」、seq 158 末句「尚PENDING」、`09` 缺口表 G162—G165、
  `001_identity.sql` 无 `profile_url/homepage` 列；「冻结原件」证据写在 §6.3 前席产物处置表（「r5 证据四条 …… 冻结原件」），
  未重复进 §6.4 表格。本席复核冻结脚本全文仅 `// @homepage https://www.nanoka.top`（元数据注释），确无主页 URL 构造，事实为真。
  **影响面**：文档证据归位差异，不改变移交登记的三列格式、目标 seq、验收批或「未做」结论。

- **FR-M3-N04｜首轮 E2E 实跑 20/20 失败，原因是本席镜像搭建缺 `vite build` 前置产物，非产品缺陷。**
  现象与复跑见 §3.6。该失败不是派单所述「动态端口 6000 / fetch failed / bad port」间歇问题（本轮未出现该签名）。
  **影响面**：仅本席审核环境的一次搭建修正；已按候选 §5.1 补建并从 M3 源码重新构建后三条命令全绿。

- **FR-M3-N05｜r5 字节不可得，28 个「沿用」文件无法做 r5→r6 逐字节比对。**
  现象：r5 候选 `m03-plan.3136c3f0.md` 已被本候选取代并删除；派单亦明示「你手上没有 r5 字节」。
  已按派单改用 §2.1 自洽核验（§3.11）：28 个标「未改」的文件零 B12/B14 修复痕迹，7 个标「已改」的文件改动均落在申报行号附近。
  **影响面**：作者「28/35 与 r5 §3 逐字一致」的自述无法由本席独立字节证实；本轮结论基于可核的自洽性与实跑，不依赖该自述。

- **FR-M3-N06｜PENDING 项（seq 150 / 151 部分 / 154 / 155 / 158 / 179 / 180 / 183）在本轮未被写成已决，亦未重问。**
  现象：§2.4-6「PENDING 项 —— 维持（本批不填、不写验收条件）」；§5.3 对 150/154/158 标「PENDING 不填」，
  158 平台主页/稳定标识细则随 §6.4-1 移交 B02 核实；179/180/183 的 §5.3 行仅为 r4 既有在册用例的沿用登记（断言 0 删 0 改）。
  **影响面**：本轮无新增 PENDING 裁定，符合派单 §5 边界。

---

## 3. 复验记录

### 3.1 候选身份复算（先于一切）

```
Get-FileHash -Algorithm SHA256 artifacts/B03/candidates/m03-plan.09a448f5.md
  -> 2F472EB8E9740DC4D0D66777DCDCE569B2B1EB9B5A2A844406E2A0C3CA7C57AD
(Get-Item ...).Length -> 241466
```
候选文件为纯 LF（CRLF 计数 0）、无 BOM（首 3 字节 `35 20 42` = `# B`）、4192 行；§4 范围 173—4445 行内恰 35 个
`### <路径>` 头。哈希/字节与派单完全一致 → 继续审核（未触发停止）。

### 3.2 自建干净镜像

- 目录：`D:/tmp/m3-r6-review-a91f3e7c`（随机后缀 `a91f3e7c`），**未复用** `D:/tmp/` 下作者既有镜像
  （`D:/tmp/m03-mirror/`、`D:/tmp/m03-sr4-03ecc904/` 等仅被识别为作者产物，未作提取源、未读取）。
- 用自建 `extract.py` 从候选 §4 按「开栏行末（含换行）起 → 闭栏行首三个反引号之前」逐字节抽取 35 个块，
  写入镜像对应相对路径；全部 LF、无 BOM。§3 表 35 行由脚本独立解析并与本席独立转录逐行比对：`Section3 transcription match: True`。
- 抽取结果：`ALL 35 BLOCKS MATCH: True`；合计字节 190884（§3 声明 190884）；35/35 大小与 SHA256 全等。

### 3.3 35 个文件逐个哈希比对结果

（下表 SHA256 为本席镜像实算值；每一行的镜像值 = §3 声明值，全 64 位一致；`CRLF/BOM` 均为 `否`。）

| # | 文件 | 字节 | §3 SHA256 = 镜像实算 SHA256 | r6 处置 | 结果 |
|---:|---|---:|---|---|---|
| 1 | src/server/account-health/faults.js | 4480 | 2c6d4e3a3b9d9dfcc5c83306731d12c80b420da6a665efb8ed3098ed8628bd30 | 沿用 | 一致 |
| 2 | src/server/account-health/human-actions.js | 5643 | 1d2b670089b706c890130cd48b82918ae9e913c7566ae007097377bd9f9320de | 沿用 | 一致 |
| 3 | src/server/account-health/probe-plan.js | 4752 | c14b2f4b50c062af2394cf00ccb1a80814760b05259e8dfba0231896e51aafb6 | 沿用 | 一致 |
| 4 | src/server/account-health/probe-runner.js | 6695 | 06d1cc145ccb7e074c89511c494bd1505bb841f1f892e5e18922a411a39a13c6 | 沿用 | 一致 |
| 5 | src/server/account-health/probe-verdict.js | 2982 | 1faacf50feec40aaaa9816339cae82b3755d8de1aa812b3e88fbcf0e4fcf6527 | 沿用 | 一致 |
| 6 | src/server/account-health/repository.js | 7158 | 32a563ff0863d90f304c4f74eec0b75a7649c57e06910b3d9a58471bf257250d | 沿用 | 一致 |
| 7 | src/server/account-health/routes.js | 4315 | 3bf1db90fb314e110123ca9fd14aaf99762034d832e8a5e9f9e8d482fb6a4423 | 沿用 | 一致 |
| 8 | src/server/platform/http-get.js | 2117 | 20620e3d8d02c27822c6f77a6e2180c7da7c10dbc4e8fac9db5e730b987b11a5 | 沿用 | 一致 |
| 9 | src/server/platform/profile.js | 2459 | 040817358611aaef38aac54de6d7a8b849c29b0365540b44d9128efa5fddc7a6 | 沿用 | 一致 |
| 10 | src/server/platform/sessions.js | 475 | 11dbd53897531885ac199cc304b1be38d5cd24320efd7b02ac960686421c5dc4 | 沿用 | 一致 |
| 11 | src/server/artist-panel/stream.js | 1803 | 9d8c6cd43a9be19c13f19b0cc9d666df7ce5f7442482880ef16433c569bd7ea5 | 沿用 | 一致 |
| 12 | src/server/http.js | 4153 | 71b676c685d4d6e36aa1b5589a02bf7333b4dda8b13e3bc07565fb2968d44cf8 | 沿用 | 一致 |
| 13 | src/server/db/migrations/006_account_health_columns.sql | 2347 | 0190b2fa521bd7c9aeef617503402df0f01d55b4032428689704a12878dcdcb3 | 沿用 | 一致 |
| 14 | src/server/main.js | 2623 | 0c80ad2d22ae62b3a3717f3ab3c47420fbcb17a678f517c3c848a8ede1f8cf65 | r6 修改 | 一致 |
| 15 | src/server/artist-panel/query.js | 3692 | 8846a59a5cb369c461dc0a26b990560fd8d8b2d0d98512cdab9315e0d28b6c89 | r6 修改 | 一致 |
| 16 | src/server/artist-panel/routes.js | 1504 | 77159984297eab61d2b2f7c6fbe716691c9b6c596292fd0cf4b41cefa83a5fe2 | r6 修改 | 一致 |
| 17 | src/server/config.js | 1419 | e287394d56d033efa6199135cf78a8edbd216692de252833ba4db0acd5fb5ee8 | 沿用 | 一致 |
| 18 | src/web/shell/tokens.json | 864 | 51f37e2b6dec2594c30f23c5ef1983a2405a0798fc94583f916244c58b579acd | 沿用 | 一致 |
| 19 | src/web/artist-panel/SourceButtons.vue | 10583 | 5ce1c3bf58ed4f4ff6eb977f93ff6be959d3bd6702cef1806349e727e28b0499 | r6 修改 | 一致 |
| 20 | src/web/App.vue | 873 | 2b6240a0c684200d21e7e859bbbf4da79cd8046d8a0d8c6a3582bc7d6a14cb4c | 沿用 | 一致 |
| 21 | src/web/main.js | 1305 | 59ed513e9ede360fe8ee84e5e5dfdf0a6c6168c97a8fd01f3b81827a8656ebef | 沿用 | 一致 |
| 22 | playwright.config.js | 997 | 6f882796550ff722cd0aa583a66314d6f694961c92f76dc621d27d6b2aaac7ad | 沿用 | 一致 |
| 23 | tests/unit/account-health/probe-plan.test.js | 6326 | fa3a3c2b36f1d53c6cf1416f086a43889d85cc20d020f6140d3f6ac5523c6980 | 沿用 | 一致 |
| 24 | tests/unit/account-health/probe-verdict.test.js | 9868 | 721dbf404f53c96e433eb4dd933e8228297f1c7848e8eda9003e3de45149499c | 沿用 | 一致 |
| 25 | tests/unit/account-health/faults.test.js | 7943 | ef6807028e81995b0c7173b64ea4abfc9da5894d8db494135d0b01d34d8db388 | 沿用 | 一致 |
| 26 | tests/unit/account-health/human-actions.test.js | 9338 | 87170b7b8fbf4e7c4393639cd603ec442561a3475b39d331663f38e4f2271c69 | 沿用 | 一致 |
| 27 | tests/unit/account-health/dependency-direction.test.js | 4742 | 3df0e97b3ee5b19b5fc347c9fa6866f74b5becfa09b49e084b50b1efe033bea5 | 沿用 | 一致 |
| 28 | tests/unit/platform/egress-whitelist.test.js | 4156 | 33b60b8be6342cdd6c976521bed52eeb21ce9951fda03d24eb8ccd347e7a8063 | 沿用 | 一致 |
| 29 | tests/unit/server/config.test.js | 2840 | b7728c4cdc69c1ed39b3addc1be2388b9a3fc9653529ee8ed8060ce694a5d309 | 沿用 | 一致 |
| 30 | tests/integration/account-health/_fixture.js | 5763 | 66214c6a19b280945a2202707fd10a1cb2da6ccb51ff405b2c08605995d29930 | 沿用 | 一致 |
| 31 | tests/integration/account-health/runner.test.js | 16565 | d469b069b5649cc9e59a1468a177fe37d7dfcd5208df6cd025879e99de2f7d59 | 沿用 | 一致 |
| 32 | tests/integration/account-health/actions.test.js | 17287 | 6902c29434b29ae4087dff29394c28c2340afd184ce7f27c55e9276981a6548e | 沿用 | 一致 |
| 33 | tests/integration/account-health/sse.test.js | 3652 | f2e2985438398f8c0e8635601464efa3d3b83e0c68017e247b511815b6d3c46f | r6 修改 | 一致 |
| 34 | tests/e2e/account-buttons.spec.js | 22849 | 9eaa46c2ac9701c031f5dc88716389d6a8d5e71766a2e4fb2185c934ff5a2edc | r6 修改 | 一致 |
| 35 | tests/e2e/fixtures/m3-env.js | 6316 | 29009ae351f12bafa1b792fcb98ca195d1f1fff2e988387fe11e28e3e0fe75b8 | r6 修改 | 一致 |

7 个「r6 修改」= #14/15/16/19/33/34/35，与 §2.1 清单一致；其余 28 个「沿用」。

### 3.4 复制清单（仓库内不在这 35 个块内、为「使镜像可运行」而复制的既有文件）

用 `copy_repo.py` 从 `git ls-files` 取权威清单，排除 35 块路径与 `node_modules/`，仅复制 `src/`、`tests/`、根级文件；
逐文件 SHA256 双向比对：`ALL COPIES IDENTICAL: True`，共 **54 个文件**，均未改动：

```
.gitattributes  .gitignore  AGENTS.md  package-lock.json  package.json  vite.config.js
src/server/db.js  src/server/errors.js
src/server/db/migrations/001_identity.sql  002_attribution.sql  003_account_health.sql  004_library.sql  005_library_columns.sql
src/server/identity/account-guard.js  binding.js  conflicts.js  names.js  repository.js  routes.js
src/server/library/naming.js  path-config.js  presence.js  removal.js  renamer.js  repair.js  repository.js  routes.js  scanner.js
src/web/index.html  src/web/shell/AppBar.vue  store.js  theme.js
tests/e2e/smoke.spec.js
tests/integration/identity/_fixture.js  binding.test.js  conflicts.test.js  names.test.js  repository.test.js  routes.test.js  schema-negative.test.js  transaction.test.js
tests/integration/library/_fixture.js  path-config.test.js  presence.test.js  removal.test.js  renamer.test.js  routes.test.js  scanner.test.js
tests/integration/server/db.test.js  http.test.js
tests/unit/identity/import-graph.test.js  names.test.js
tests/unit/library/domain-boundary.test.js  naming.test.js
```

另有两项为使镜像可运行而加入、**非逐文件复制既有文件**的内容，单列并说明（均未改动仓库原件）：

- `node_modules/`：以 `robocopy <repo>\node_modules <mirror>\node_modules /E` 全量复制（退出码 1 = 成功，
  0—7 均为成功），约 86.4 MB；`@playwright/test/cli.js` 复核存在。
- `dist/web/`：派单「必跑测试」三条命令未列构建，但候选 §5.1 明示「E2E 前先 vite build 产出 dist/web/」；
  仓库既有 `dist/web` 是 **M2 基线**构建产物（不含 r6 的 `SourceButtons.vue`），直接复制会测错前端，
  故在镜像内由 **M3 候选源码**执行 `node node_modules/vite/bin/vite.js build`（exit 0，
  `dist/web/index.html`、`assets/index-ARpiCAEu.css`、`assets/index-Do17Nfdh.js`）。
- 本席自有工具（**不是仓库复制品**）：镜像根 `probe-b12.mjs`（B12 四通道探针）；工作目录
  `extract.py`、`copy_repo.py`、`consistency.py`、`rd_apply.py`、`rd_restore.py` 与各 `.txt` 日志。
  这些文件均在 `D:/tmp/` 下，不在仓库内，不影响 35 个块的哈希。

### 3.5 三条必跑测试命令实跑（镜像内、node 直调、绕开 npx）

| # | 命令 | 退出码 | 原始计数 | 与申报 |
|---|---|---:|---|---|
| ① | `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` | 0 | `tests 275 / pass 275 / fail 0 / cancelled 0 / skipped 0 / todo 0`（duration 3460.5ms） | 275/275 ✓ |
| ② | `node node_modules/@playwright/test/cli.js test tests/e2e/account-buttons.spec.js --reporter=line` | 0 | `Running 20 tests using 1 worker` … `20 passed (9.4s)` | 20/20 ✓ |
| ③ | `node node_modules/@playwright/test/cli.js test tests/e2e/smoke.spec.js --reporter=line` | 0 | `Running 1 test using 1 worker` … `1 passed (2.4s)` | 1/1 ✓ |

② 的 20 条逐条列出，`[19/20]` 为 r6/B12 新增「账号记录无权威主页字段时左键面不产生任何链接」、
`[20/20]` 为 r6/B14 新增「详细记录入口携带同一故障 ID…」，均 `ok`。
**已知间歇问题未出现**：全部日志中无 `fetch failed`、`bad port` 或端口 6000 相关失败签名，故无需按基线/r6 新增用例区分。

### 3.6 首轮 E2E 失败与复跑（审核环境搭建修正，非产品缺陷，对应 FR-M3-N04）

- 首轮 ② 在未构建 `dist/web` 的镜像上实跑：退出码非 0，`20` 条全部在首条断言失败，
  典型原文（基线用例 `[1/20]` 174、r6 新增 `[19/20]`、`[20/20]` 同样）：

```
  Error: expect(locator).toBeVisible() failed
  Locator: getByTestId('account-button-1')  Expected: visible  Timeout: 5000ms
  Error: element(s) not found
  ...
  [17/20] ... 145 恢复后按钮变化 ... 17) ... Error: expect(locator).toBeVisible() failed
  Locator: getByTestId('account-button-8')  ...  at ...account-buttons.spec.js:342:21
```

  失败命中面：**基线用例与 r6 新增用例同时全失败**，原因是页面无静态资源（`dist/web` 缺失）导致 Vue 应用未挂载，
  不是候选产品代码问题。派单所述「动态端口 6000 / fetch failed / bad port」间歇签名**未出现**。
- 修正：按候选 §5.1 在镜像内由 M3 源码 `vite build`（exit 0）后复跑 ①②③，全部通过（§3.5）。
- 该首轮失败如实登记为 FR-M3-N04；不作为产品阻断、不计入阻断条数。

### 3.7 反向区分能力（两次运行结论，派单 §4 实测）

在自建镜像内，用 `rd_apply.py` 把 `SourceButtons.vue` 与 `query.js` 改为**申报的 r5 形态**：
左键恢复 `:href="item.homepage"`、`query.js` 恢复 `homepageUrl` import 与 homepage 投影、入口 `:data-issue` 缺失。
（r5 字节不可得，故按派单要求做「形态回退」；`homepage` 用 `homepageUrl(..., '')` 产出 `/profile/...` 形状。）

- **运行 A（r5 形态 + 重新 `vite build`）**：`E2E EXIT: 1`，`3 failed / 17 passed (13.0s)`。失败原文：

```
  Error: expect(received).toBeNull()
  Received: "/profile/p/uid-plain-1-641105"
  Error: expect(received).toBeNull()
  Received: "/profile/p/uid-nohome-5-645241"
  Error: expect(received).toBe(expected) // Object.is equality
  Expected: "acct:1:homepage_404"
  Received: null
```

  与作者申报一致：`href` 期望 null 收到 URL ×2、`data-issue` 期望 `acct:1:homepage_404` 收到 null ×1。
  （本席重建为相对路径 `/profile/...`，作者 r5 实跑为带本机 origin 的绝对 URL；两者均使 `toBeNull()`/`toBe()` 真 FAIL，
  区分能力结论相同。）
- **运行 B（恢复 r6 字节）**：`rd_restore.py` 从本席备份恢复两文件并复验全部 35 个文件哈希
  → `ALL 35 FILES MATCH Section 3: True`（恢复后哈希与 §3 全等，**未触发整轮作废**）；
  重新 `vite build`（exit 0）后复跑三条命令：node 275/275、account-buttons `20 passed (9.8s)`、smoke `1 passed (2.4s)`，全绿。

**结论**：新增/改造用例确实具备「在 r5 形态上真 FAIL、在 r6 字节上真 PASS」的反向区分能力。

### 3.8 B12 输出面实跑探针（四通道，自建 `probe-b12.mjs`，真实服务 + 真实 Chromium）

```
GET /api/artist-panel -> 200 2606 bytes, artists= 7
CLEAN JSON read endpoint contains URL-ish text
  account keys: ["id","platform","accountUid","displayName","status","health"]
  sample health: {"state":"active","lastVerdict":"still_not_recovered","faults":[{"issue":"acct:1:homepage_404",...}]}
  fault events: 4 detail sample: 可信主页 404/410，本轮仍未恢复 | ...
CLEAN audit/fault-event details contain URL-ish text
  SSE payload: ": connected\n\nevent: panel-changed\ndata: {\"kind\":\"account-health\",\"accountId\":3,\"change\":\"disable\",\"at\":...}\n\n"
CLEAN SSE payload contains URL-ish text
  <a> elements: [{"href":null,"title":"主页地址待平台核实",...} x5]
CLEAN DOM page.content() contains URL-ish text
CLEAN DOM has any <a href> with URL
B12 OUTPUT-SURFACE PROBE: PASS (zero URL on all 4 channels)
```

四通道 = JSON 字段 / SSE 事件 / 审计记录 / DOM 属性，均无主页 URL；`<a>` 元素 5 个全部 `href:null`，
title 为「主页地址待平台核实」（不暗示具体平台地址）。另有静态证据：`faults.js:234-247` `appendVoidedAudit`
的 detail 只由 `issue + reason + reqVersion/curVersion` 组成，不含 URL。

### 3.9 B12 / B14 逐条代码核对（不以「测试绿」代替）

**B12（停止伪造平台主页，移交 B02）**
- `src/server/artist-panel/query.js`：全文 75 行，import 仅 `../identity/names.js` 的
  `hoverNames/searchArtists`；**无 homepage 投影、无 `homepageUrl` import、无 `baseUrl` 参数**；
  签名 `listArtistPanel(repo, { q = '', health = null } = {})`，open 故障投影为 `{ issue, kind, detail }`（只含共享标识，无 URL）。
- `src/server/main.js:40`：`createPanelRoutes({ repo, health: health.repo, stream })`；`main.js:27`
  `createAccountHealthServices({ db, clock, publish })`；**全文无 `config.platformBaseUrl`、无 `baseUrl` 注入链、无残留参数**。
- `src/server/artist-panel/routes.js:9`：`createPanelRoutes({ repo, health, stream })`，去 `baseUrl` 参数。
- `src/web/artist-panel/SourceButtons.vue:7-18`：左键 `<a>` 只有 `:key / :title / :data-testid / :class / :style` 与事件，
  **无 `href`、无 `target`、无 `rel`**；`viewModels` 无 `homepage` 字段；`title` 文案「主页地址待平台核实」不暗示具体地址。
- 输出面四通道实跑证明（§3.8）；`tests/e2e/account-buttons.spec.js:272-273,385-388` 断言 `href` 为 null、
  `page.content()` 不含 `/profile/`；`spec.js:388` 实跑通过。
- 移交登记 §6.4-1：表头**三列**「源 `seq`｜目标 `seq`｜最终验收证据所在批」，行 `144 → 158 → B02`，
  目标列写「平台主页路径核实 + 真实平台 baseUrl/sessions/主页接缝落地；`001_identity.sql` 账号记录现无 profile_url/homepage 列」；
  §6.4-1 末句「**本移交不写成『已实现』；左键主页验收随 B02 平台主页路径核实闭环**」；
  全文无「已闭环」（`已实现` 仅出现在否定式「不写成『已实现』」「不宣布已实现」中）。
  四条依据核对：seq 144 原件 `G_CURRENT_EFFECTIVE_CLEAN.json:957` 末段「各平台尚无可信证据……仍待核实，**不据本条补造规则**」✓；
  seq 158 原件 `:1046` 末句「每个平台允许何种具体稳定ID/网址和无账号页面的判定细则**尚PENDING**；纯Grill，无源码变更」✓；
  `001_identity.sql:20-34` account 表**无 homepage / profile_url 列**✓；
  冻结脚本 `sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js:41` 仅 `// @homepage https://www.nanoka.top` 元数据注释、
  **无主页 URL 构造**✓（该条依据落在 §6.3，见 FR-M3-N03）。

**B14（「详细记录」入口移交 M4）**
- 无新建 F13 替身/占位路由/假工作台：全仓 `#/review` 仅出现在 `SourceButtons.vue:56` **注释**与 §6.4-2 文档；
  `App.vue` 无 review 宿主元素；`spec.js:403` 断言 `[data-testid="review-workbench"]` 计数 0、`spec.js:402` 断言 hash 为空。
- `SourceButtons.vue:48-53`：「详细记录」按钮 `:data-issue="menu.faults.map((f) => f.issue).join(' ')"`，
  值来自 `query.js:27` 的 `f.issue` → `repository.js:65` 的 `sharedIssueId({accountId, kind})` → `faults.js:187-197`
  `sharedIssueId/homepageIssue` **唯一实现**；UI 侧未重新拼接 `acct:<id>:...` 字符串。
  `spec.js:397` 断言 `data-issue === acct:${ids.fault}:homepage_404` 实跑通过。
- 提示诚实：`SourceButtons.vue:57` `account-menu-entry-note` = 「处理入口随审核工作台（M4）提供」；
  `spec.js:400` 断言该文案、`spec.js:237` 改造后 G-CAND-192 用例断言「点击后提示含处理入口」，不暗示已可处理。
- 移交登记 §6.4-2：同三列格式，行 `184 → 184（接收里程碑 M4：ReviewWorkbench + #/review/:itemId?，F13 深链归 B08）→ B03`，
  末句「**本移交不写成『已实现』；seq 184 入口部分随 M4 宿主建成即接，随 B03 M4 收口验收**」。
  原件 `G_CURRENT_EFFECTIVE_CLEAN.json:1202` G-CAND-192「详细记录继续右键进入既有F13处理入口」「已Locked左键跳转来源主页」✓。

### 3.10 不回退项逐条代码核对（B13/B15/B07—B11/FR-M3-01/02/04/05）

| 项 | 代码实据 | 结论 |
|---|---|---|
| B13 后台恢复后已打开页面刷新、E2E 不用 reload 掩盖 | `web/main.js:17-29` `EventSource('/api/artist-panel/stream')` → `panel-changed` → `refresh()` 重取；`http.js:112-114` raw 路由；`stream.js:26-30` publish；`sse.test.js:12-34` 端点接线断言逐字在；`spec.js:336-358` 恢复用例用 `window.__m3NoReload = 'alive'` 标记并 `expect(...).toBe('alive')`（:355），该用例内**无 `page.reload()`**（全文件 `page.reload()` 仅 :291 的另一用例） | 未回退 |
| B15 保存失败传递真实原因 | `account-health/routes.js:63-69` 返回 `detail: result.error?.message ?? null`；`SourceButtons.vue:187` `未生效（${result.detail ?? result.reason ?? 'unknown'}）`；`spec.js:312-333` SQLite `RAISE(ABORT,'review_disk_failure')` 端到端断言错误含 `review_disk_failure` | 未回退 |
| B07 颜色/样式单一来源 | `SourceButtons.vue:71-78` 仅从 `tokens.json` 取 `AB/C/FAULT/IDENTITY/BORDER/DOT`；`tokens.json` 为唯一色值出处；组件代码无字面色值（仅注释 `#A54438/#66509B`）；E2E 的 `rgb()` 是断言期望值，非产品来源 | 未回退 |
| B08 `hasOpenFault` 用 `includes(targetIssue)` | `account-health/routes.js:38` `targetIssue = homepageIssue(accountId)`、`:43` `hasOpenFault: openIssues.includes(targetIssue)`、`:49` `openIssues.includes(targetIssue)`；`actions.test.js` 在册「同账号保留的独立问题不构成新待办」用例沿用 | 未回退 |
| B09 探测等待从 `receivedAt` 起算，`sentAt` 仅审计 | `probe-runner.js:66` `sentAt`、`:76` `const receivedAt = now()`、`:78` `parseRetryAfterMs(..., receivedAt)`、`:81-92` `deliverResult({... at: sentAt, retryAfterMs ...}, { nowMs: receivedAt })` | 未回退 |
| B10 作废审计保留旧请求身份与版本，无回退分支、无 `result.at ?? nowMs` 兜底 | `human-actions.js:55-70` `applyProbeResult` 版本不符即返回 `audit:{at: result.at, fromVersion, currentVersion}`，无缺字段分支；`faults.js:234-247` `appendVoidedAudit` 由 `audit.at` 落 `event.at`、`identity = ｜reqVersion=…｜curVersion=…`；`probe-runner.js:39-41` 单一落库路径；全仓无 `?? nowMs` 兜底 | 未回退 |
| B11 uncertain 持久化 `lastObservation{status,reason,at}`，403/429 可区分 | `probe-runner.js:89` `observation: { status: obs.status, reason, at: sentAt }`；`human-actions.js:77-79` `next.plan = {...next.plan, lastObservation: result.observation}`；`probe-verdict.js:13-14` 403/429 → `uncertain('throttled')` 且 status 随 observation 落库；`runner.test.js` 在册「重启读回可区分 403 与 429」用例沿用 | 未回退 |
| FR-M3-01 人工正常仅解决当次主页故障（seq 163/172） | `account-health/routes.js:45-55` 仅 `resolveIssue(faultState, { issue: targetIssue, ... })`；`faults.js:224-230` `resolveIssue` 只改同 issue 的 open→resolved；`actions.test.js:243` 在册用例「163/172 同账号两个 open 故障时人工正常仅解决当次主页故障、另一故障保持 open（r3 / FR-M3-01）」 | 未回退 |
| FR-M3-02 清除失败部分持久化、三写入同一 `withTransaction`、复用全仓唯一实现 | `db.js:24` `export function withTransaction(db, fn)` 为**唯一定义**；`repository.js:145-151` `commitHumanAction` 在同一 `withTransaction(db, …)` 内 `putRecord` + `addAction` + `putFaultState`（嵌套 SAVEPOINT）；`identity/repository.js:24`、`library/repository.js:13` 均只 import 复用 | 未回退 |
| FR-M3-04 作废审计旧请求身份与时间（seq 168） | 同 B10；`repository.js:128-136` 落 `event.at = e.at`、`detail` 含 `reqVersion/curVersion`；`runner.test.js` 在册「168 作废审计落库保留旧请求身份与旧请求时间」沿用 | 未回退 |
| FR-M3-05 Retry-After 取 `max(retryAfter, 7d)`（seq 151） | `probe-plan.js:84-87` `planAfterVerdict` uncertain 分支 `nextDueAt: nowMs + Math.max(retryAfterMs, RECHECK_MS)`，`RECHECK_MS = 7*DAY_MS`（:7） | 未回退 |

### 3.11 沿用文件一致性（28 个）与改动面自洽

- `consistency.py` 用无歧义 r6 修复标记（`已登记移交 / 批内移交 / 主页地址待平台核实 / 处理入口随审核工作台 /
  account-menu-entry-note / data-issue / 审核工作台（M4） / SR-M3-B12 / SR-M3-B14`）扫描 35 文件：
  **命中仅出现在 7 个 §2.1 标「r6 修改」的文件**（main.js、query.js、artist-panel/routes.js、SourceButtons.vue、
  account-buttons.spec.js、m3-env.js；`sse.test.js` 仅机械去实参、无文案标记），
  `UNCHANGED-FILE VIOLATIONS: NONE`。
- 7 个已改文件的改动与 §2.1 申报行号对齐：`sse.test.js:14` `createPanelRoutes({ repo: {}, health: null, stream })` 无 `baseUrl: ''`；
  `m3-env.js:52` `createPanelRoutes({ repo: identityRepo, health: services.repo, stream })`；`spec.js:265-273/379-389/234-237/391-405`
  与本席读取的用例行号一致；`query.js:3-8,25-27,40-48`、`main.js:37-40`、`SourceButtons.vue:3-17,48-64,117-129` 均为申报区域内的
  B12/B14 改动，未见申报区域外的夹带改动。
- 一个初判误报：`probe-plan.test.js:42` 的 `B12` 是**批次 B12**（`PF-027/028 归 B12`，seq 146 在册用例），
  非 `SR-M3-B12`，排除后零违规。
- 9 个同时存在于仓库 M2 基线的候选文件（`playwright.config.js`、query.js、config.js、http.js、main.js、App.vue、
  web/main.js、tokens.json、config.test.js）与 M2 基线哈希**全部不同**（M3 前序轮次引入，属预期），
  故「与 M2 基线比对」不能替代 r5→r6 比对；按派单改用 §2.1 自洽核验，见 FR-M3-N05。
- 7 个「沿用」文件仍含 `homepageUrl` / `/profile/` / `baseUrl` 字样（probe-runner.js 9、profile.js 10、
  probe-verdict.js 3、account-health/routes.js 3、probe-verdict.test.js 26、_fixture.js 4、runner.test.js 4 处），
  全为探活**输入**契约的既有内容，非 B12/B14 修复痕迹，见 FR-M3-N01。

### 3.12 移交登记格式与判据回原件

`ledger/BATCH_PLAN.md:216` 原文：「登记格式固定三列：**源 `seq`｜目标 `seq`｜最终验收证据所在批**（判「已收口」时应指向该批
`artifacts/<批次>/` 的具体文件）」。§6.4-1 / §6.4-2 表头与该三列逐字一致；两表均处于「未收口/移交」状态，
故不要求指向具体证据文件；均未写「已实现」「已闭环」。PENDING 项维持、未写成已决（FR-M3-N06）。

### 3.13 仓库洁净度（审核结束时）

```
> git status --porcelain -- src tests
（空）

> git status --porcelain
?? artifacts/B03/candidates/fill-r2-change-report.md
?? artifacts/B03/candidates/fill.68F7FF54.json
?? artifacts/B03/candidates/m03-plan.09a448f5.md
?? tmp_q.py
```

审核**开始前**基线即为同样 4 个既有 untracked 文件；`src tests` 全程为空，未新增/修改任何仓库产品代码。
本席唯一写入仓库的文件为本报告 `artifacts/B03/review-m3-r6-一审.md`（在 `artifacts/` 下，不在 `src tests` 内）。

### 3.14 未核验项（如实登记）

1. r5 候选字节已删除，**28 个「沿用」文件与 r5 §3 的逐字一致性**无法由本席独立字节证实（FR-M3-N05）；
   本轮结论不依赖作者该自述。
2. 作者镜像 `D:/tmp/m03-mirror/` 与其日志 `m03-r6-*.log`、`m03-gen-r6-candidate.mjs` 未读取、未复用（按派单要求），
   故候选 §5.5 内嵌日志与作者磁盘日志的一致性未交叉核验；本席以自建镜像实跑为唯一运行证据。
3. `06_后发工程决定与裁决/`、`09_需求补全与用户裁决/` 全文未逐字重读（按派单「禁重问」与 02 原件权威顺序，
   本轮判据落在 02 原件 + BATCH_PLAN §6 + 001_identity.sql + 冻结脚本 + 裁定三，均实际读取）；
   若主控认为需补证裁决条目原文，可由二审补核，不影响本轮可核事实。

---

## 4. 五项逐条表态（项目最高要求，缺一不可）

1. **功能完整：满足。** 42 条 seq 在 §5.3 逐行登记、275/275 + 20/20 + 1/1 三条命令全绿，
   B12/B14 按裁定登记移交且 M3 保留面有实际验收用例与反向区分实证（§3.7），PENDING 项不填、不写验收条件；不丢 seq 覆盖。
2. **模块化：满足。** `artist-panel` 只读面仅经组合根注入 `health` 仓储、不反向 import 身份/健康域；
   r6 删除一条 import 边（query.js 不再 import platform/profile.js），8 项静态依赖守卫与 egress 守卫在 275 条内全绿；
   领域纯函数（faults/probe-plan/probe-verdict/human-actions）可脱离 UI 测试。
3. **禁止补丁套补丁：满足。** 伪造链接在唯一产出点（读取面投影）删除，而非 UI 层遮盖或 URL 置空；
   未建 F13 替身页、占位路由、第二套主页实现或兼容回退；故障对象标识只经 `faults.js sharedIssueId` 一份计算；
   003/006 迁移未改、无后置迁移修缮。
4. **禁止给不存在的东西加判定、校验：满足。** 删除的是无权威依据的 homepage 投影与无调用方的 `baseUrl` 注入链；
   新增面（title 提示、issue 投影、data-issue、entry-note）均有真实调用方；不预置 `#/review` 路由/宿主/替身元素；
   组件不重复校验读取面形状；`config.platformBaseUrl` 字段保留已登记 B02 接缝（FR-M3-N02），不新增判定分支。
5. **必须留下良好的修改空间：满足。** 主页恢复为真时只需 query.js 恢复投影一处 + B02 落权威字段，UI 面不再改；
   F13 接入时 M4 只消费 `data-issue` 唯一约定、M3 侧仅改一行提示文案；「主页地址是否存在」只由账号记录决定、
   「故障对象标识」只由 sharedIssueId 计算、「处理入口随 M4 提供」只由 entry-note 承载，同一事实不重复表示。

功能完整与第 2—5 项并列成立；审核 PASS 需五项同时成立 —— 本轮五项均成立，故判 **FIRST_REVIEW_PASS**（阻断 0 条）。
