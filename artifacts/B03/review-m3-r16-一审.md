结论：PASS

FIRST_REVIEW_PASS

## 1. 本轮绑定

| 项 | 值 |
|---|---|
| 审核对象 | `artifacts/B03/candidates/m03-plan.c3ec2d00.md`（候选层 `m03-plan.*` 计数 = 1，实测 `readdirSync` 仅此一份） |
| 候选 SHA256（本席自算 `Get-FileHash -Algorithm SHA256`） | `c3ec2d00b471aedbb12c708ee25f36690502c9ac8f7c0d19b37fe5a8de546509` |
| 候选字节（本席自算 `ReadAllBytes().Length`） | 335221 |
| 编码 | 首三字节 `0x23 0x20 0x42`（`# B`）→ 无 BOM；`LF=5555 / CRLF=0`；`split('\n')` = 5556 行 |
| 仓库基线 | `HEAD=a74f6b3`，分支 `main`；`git status --porcelain -- src tests` 开工为空 |
| 审核会话 | 本会话（WB国际4 DS 0.11 一审审核，来源执行助手 ID 14，`custom:workbuddy-intl4` / `deepseek-v4.1-flash-sg`）；独立于作者会话，环境未提供会话 ID，以本文件 + 候选哈希 + 实测输出绑定本轮结论 |
| 镜像 | `D:/tmp/b03r16-review-01`（本席新建）：`git ls-files -z` 复制 459 个跟踪文件（`COPIED=459 FAIL=0`，未复制仓库 `dist/`，开工 `DIST_EXISTS=False`），§4 的 35 块写入对应路径（LF、无 BOM） |
| 只读纪律 | 未改 `src/`、`tests/`、候选、既有报告；仓库只写本报告一处 |
| 结论来源 | 所有行号、哈希、计数、用例数均为本轮现场实测；未把作者自测或历史 PASS 当本轮结论 |

本轮主题（派单）：r15 定点复核 FR-M3-01 的 5 处 `HEAD query.js` 行号更正是否真落地、是否零代码改动。

## 2. 阻断

**无。**

## 3. r15 定点复核 FR-M3-01 的修复验证（本轮重点，逐条实测）

### 3.1 行号真相（只用 node 取字节，未用 `git show | ForEach-Object`）

```powershell
node -e "const cp=require('child_process');const s=cp.execFileSync('git',['cat-file','blob','HEAD:src/server/artist-panel/query.js'],{encoding:'utf8'});const L=s.split('\n');console.log('TOTAL_LINES='+L.length);for(let i=0;i<Math.min(70,L.length);i++){console.log((i+1)+' | '+L[i]);}"
```

输出（原文，节选 15—22）：

```
TOTAL_LINES=37
15 |     return {
16 |       artistId: artist.id,
17 |       name: repo.currentName(artist.id),
18 |       status: artist.status,
19 |       selected: repo.isSelected(artist.id),
20 |       formerNames: names.formerNames,
21 |       platformNames: names.platformNames,
22 |       accounts,
```

`selected`=**19**、`formerNames`=**20**、`platformNames`=**21**。镜像 M3 版（`D:/tmp/b03r16-review-01/src/server/artist-panel/query.js`，3692 B / 75 行）三字段在 **57/58/59**，恒定差 **+38**：

```
53 |     return {
54 |       artistId: artist.id,
55 |       name: repo.currentName(artist.id),
56 |       status: artist.status,
57 |       selected: repo.isSelected(artist.id),
58 |       formerNames: names.formerNames,
59 |       platformNames: names.platformNames,
```

⇒ 候选 r16 写的 `19—21` 与 `selected:19 / formerNames:20 / platformNames:21` 与实测一致；r15 定点复核的 FAIL 判据成立、r16 更正方向正确。

### 3.2 五处引用逐处核（按内容定位，不按行号猜）

命令：`node -e "...L.forEach((l,i)=>{if(/query\.js:\d/.test(l))...})"`，全文命中 7 行，去掉 1 行「旧错描述」后为 6 处引用：

| 候选行（r16 实际） | 原文要点 | 判定 |
|---|---|---|
| 5（首部 r16 记录） | 「候选 5 处把 `HEAD query.js:17—19` 写成含…；实测三字段在 **19/20/21**」 | 描述旧错，正确 |
| 9（r15 摘要） | `HEAD query.js:19—21：selected（:19）/ formerNames（:20）/ platformNames（:21）` | **逐字段标注，正确** |
| 14（3 留摘要） | 同上句式，逐字段标注 | **正确** |
| 115（§2.1 保留 3 键） | `M2 基线既有字段（HEAD query.js:19）`，仅指 `selected` | **已收窄为 :19，正确** |
| 5388（§5.6-F 行） | `selected（:57）… HEAD query.js:19`（:57 为镜像行号） | **正确** |
| 5400（§5.6 末尾括注） | `selected——M2 基线既有字段（HEAD query.js:19）` | **正确** |

残留 `17—19` 全文仅 3 行（第 3 行状态行、第 5 行 r16 记录、第 5514 行 §6.3 r16 记录），三处均为「旧错→新值」的叙述，**无一处把 17—19 当作现行事实**。r15 定点复核要求的「第 6/11 行改 19—21 并逐字段标注、第 112/5382/5394 行收窄为 :19」五处**全部落地**（r16 因首部新增 3 行，对应为 9/14/115/5388/5400）。

### 3.3 零代码改动

35 文件三向字节全等、合计 195946 B（§4），与 r15 报告独立机比表同值；抽查 r15 报告列出的 5 个哈希（query.js `8846a59a…`/3692、tokens `e0ec7276…`/755、SourceButtons `204d025f…`/10550、_fixture `810de23c…`/6903、m3-env `58fc13e9…`/6310）与本轮 §3 表逐位相同。

## 4. §3 表 / §4 抽块 / 镜像 三向字节表

抽块法：`### <路径>` 后首个围栏行末起、到闭栏 ` ``` ` 行首止，UTF-8 取原始字节（含结尾换行）。脚本 `_rev/extract.mjs` → `_rev/out-extract.txt`。

```
§3 rows = 35
§4 blocks = 35
blocks not in §3 table = 0
§3 rows without block = 0
--- match 35/35 bad=0
TOTAL_TABLE=195946 TOTAL_BLOCK=195946 TOTAL_MIRROR=195946
```

| # | 文件 | 字节 表/块/盘 | SHA256 表/块/盘（前 16） |
|---:|---|---|---|
| 1 | src/server/account-health/faults.js | 4480/4480/4480 | 2c6d4e3a3b9d9dfc ×3 |
| 2 | src/server/account-health/human-actions.js | 5746/5746/5746 | 03da2da754869091 ×3 |
| 3 | src/server/account-health/probe-plan.js | 4752/4752/4752 | c14b2f4b50c062af ×3 |
| 4 | src/server/account-health/probe-runner.js | 6673/6673/6673 | 94829b1fe419b538 ×3 |
| 5 | src/server/account-health/probe-verdict.js | 2982/2982/2982 | 1faacf50feec40aa ×3 |
| 6 | src/server/account-health/repository.js | 6658/6658/6658 | 15eda3ebc24d977a ×3 |
| 7 | src/server/account-health/routes.js | 4315/4315/4315 | 3bf1db90fb314e11 ×3 |
| 8 | src/server/platform/http-get.js | 2770/2770/2770 | 31875afae87fd416 ×3 |
| 9 | src/server/platform/profile.js | 2796/2796/2796 | 6abf2d35f230ff22 ×3 |
| 10 | src/server/platform/sessions.js | 475/475/475 | 11dbd53897531885 ×3 |
| 11 | src/server/artist-panel/stream.js | 1803/1803/1803 | 9d8c6cd43a9be19c ×3 |
| 12 | src/server/http.js | 4153/4153/4153 | 71b676c685d4d6e3 ×3 |
| 13 | src/server/db/migrations/006_account_health_columns.sql | 2347/2347/2347 | 0190b2fa521bd7c9 ×3 |
| 14 | src/server/main.js | 2508/2508/2508 | f7841a7e508970c4 ×3 |
| 15 | src/server/artist-panel/query.js | 3692/3692/3692 | 8846a59a5cb369c4 ×3 |
| 16 | src/server/artist-panel/routes.js | 1504/1504/1504 | 77159984297eab61 ×3 |
| 17 | src/server/config.js | 1210/1210/1210 | f146bf1f8e0c2220 ×3 |
| 18 | src/web/shell/tokens.json | 755/755/755 | e0ec7276a73b31cf ×3 |
| 19 | src/web/artist-panel/SourceButtons.vue | 10550/10550/10550 | 204d025f0bf4260a ×3 |
| 20 | src/web/App.vue | 873/873/873 | 2b6240a0c684200d ×3 |
| 21 | src/web/main.js | 1305/1305/1305 | 59ed513e9ede360f ×3 |
| 22 | playwright.config.js | 997/997/997 | 6f882796550ff722 ×3 |
| 23 | tests/unit/account-health/probe-plan.test.js | 6326/6326/6326 | fa3a3c2b36f1d53c ×3 |
| 24 | tests/unit/account-health/probe-verdict.test.js | 10570/10570/10570 | 190fd27ac85e1641 ×3 |
| 25 | tests/unit/account-health/faults.test.js | 7943/7943/7943 | ef6807028e81995b ×3 |
| 26 | tests/unit/account-health/human-actions.test.js | 9338/9338/9338 | 87170b7b8fbf4e7c ×3 |
| 27 | tests/unit/account-health/dependency-direction.test.js | 4742/4742/4742 | 3df0e97b3ee5b19b ×3 |
| 28 | tests/unit/platform/egress-whitelist.test.js | 4156/4156/4156 | 33b60b8be6342cdd ×3 |
| 29 | tests/unit/server/config.test.js | 2482/2482/2482 | 36c7ad2884c3a259 ×3 |
| 30 | tests/integration/account-health/_fixture.js | 6903/6903/6903 | 810de23ce58c1d66 ×3 |
| 31 | tests/integration/account-health/runner.test.js | 20300/20300/20300 | 19171d07c0e6a865 ×3 |
| 32 | tests/integration/account-health/actions.test.js | 17287/17287/17287 | 6902c29434b29ae4 ×3 |
| 33 | tests/integration/account-health/sse.test.js | 3652/3652/3652 | f2e2985438398f8c ×3 |
| 34 | tests/e2e/account-buttons.spec.js | 22593/22593/22593 | cfa9b8b4cb367160 ×3 |
| 35 | tests/e2e/fixtures/m3-env.js | 6310/6310/6310 | 58fc13e94192a9bd ×3 |
| — | **合计** | **195946 / 195946 / 195946** | 35/35 全等 |

表外块 = 0；§3 有行无块 = 0。

## 5. 四条命令末段原文（镜像内 node 直调，未用 npx）

### 5.1 `node node_modules/vite/bin/vite.js build`

```
rendering chunks...
computing gzip size...
../../dist/web/index.html                  0.40 kB │ gzip:  0.30 kB
../../dist/web/assets/index-Ii6HrSVy.css 704.06 kB │ gzip: 83.73 kB
../../dist/web/assets/index-D9Y0z2_l.js  103.45 kB │ gzip: 37.56 kB
✓ built in 4.64s
EXIT=0
```

（84 modules transformed；产物哈希名 `index-Ii6HrSVy.css` / `index-D9Y0z2_l.js` 与候选 §5.1 声明同值；Sass 既有弃用警告，非本批引入。）

### 5.2 `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"`

```
✔ 配置路径是目录时不静默回退默认配置 (3.3388ms)
ℹ tests 277
ℹ suites 0
ℹ pass 277
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 4418.0813
EXIT=0
```

### 5.3 `node node_modules/@playwright/test/cli.js test tests/e2e/account-buttons.spec.js --reporter=list`

```
  ok 18 [chromium] › tests\e2e\account-buttons.spec.js:352:1 › 184 详细记录入口为真实可点控件、点击可见该账号故障记录（r4 / SR-M3-B06） (595ms)
  ok 19 [chromium] › tests\e2e\account-buttons.spec.js:371:1 › 144 账号记录无权威主页字段时左键面不产生任何链接、不输出本机伪造主页 URL（r6 / B12 已登记移交） (597ms)
  ok 20 [chromium] › tests\e2e\account-buttons.spec.js:383:1 › 184 详细记录入口携带同一故障 ID、点击诚实提示处理入口随 M4 提供、不冒充已进 F13（r6 / B14 批内移交） (466ms)

  20 passed (16.6s)
EXIT=0
```

### 5.4 `node node_modules/@playwright/test/cli.js test tests/e2e/smoke.spec.js --reporter=list`

```

  ok 1 [chromium] › tests\e2e\smoke.spec.js:3:1 › m0-smoke-empty-shell (375ms)

  1 passed (2.5s)
EXIT=0
```

四条计数 = **277 / 20 / 1**，与候选 §5.1 声明一致；r16 声明「未重跑、沿用 §5.5-㊵—㊸」在计数上被本轮独立复跑证实。

## 6. 五项逐条结论（本席独立核，不抄候选 §6.1）

### 6.1 第 1 项 功能完整 —— 成立

- **42 seq 覆盖**：§5.3 表 42 数据行，seq 集合 = `144…184` + `560`，**缺 0 / 多 0 / 重 0**（脚本 `_rev/rules.mjs`）。
- **规则ID 对账**：42 行 `规则ID` 与 `ledger/rules.jsonl` 第 seq 行 `id` **42/42 相同**（144=G-CAND-151 … 184=G-CAND-192、560=GM-239）。
- **在册用例**：全 31 个 `.test.js`/`.spec.js` 共 298 个 `test()` 名，逐 seq 检索「名字含该 seq」，**42/42 命中，缺 0**（`_rev/out-seqcases.txt`）。
- **seq 510 / 531 归属正确**：`rules.jsonl` seq 510 = `G-CAND-531`（已选总数 N / 当前筛选内已选 M，须由完整真实勾选集合与合法筛选交集得出）；seq 531 = `G-CAND-552`（`SETTINGS-ADAPT-Q5=B`，旧站点兼容配置归属，与勾选无关）。候选按 510 立据、把 531 明写为「与勾选无关」，与原件一致。
- **勾选语义依据未被写成返回要求**：seq 543（GM-010）/568（GM-014）/571（GM-062）/119（G-CAND-126）原文均为勾选语义或侧栏行为，无一条要求 `listArtistPanel` 返回 `selected`；候选表述为「仅勾选语义依据、不构成返回要求」，与原件一致。
- **PENDING 未写成已决**：§2.4-6 列 150、151 部分、154、155、158、179 焦点、180、183；原件对应 PENDING 句实测存在（150「节流…另行核实」、151「更长等待如何计算…仍待Grill」、154「保存失败/撤销/重启如何保证一致仍待Grill」、158「判定细则尚PENDING」、179「键盘焦点框…另待Grill」、180「深色主题具体背景色/对比度验收仍为后续待决」、183「暗底具体Hex/视觉验收未锁定」）。§5.3 对应行 150「PENDING 不填」、158「PENDING 不填」、179「键盘焦点框呈现 PENDING 不作验收」，183 用例断言只比亮度与两态底色不同（`spec.js:210-213`）；180/183 的断言只锁已 Locked 的主色/边框/文字色，未把待决项写成已决。
- **移交未写成已实现**：§5.3 seq 144 备注「已登记移交（§6.4-1，不得写成已实现）」、seq 184「批内移交 M4（§6.4-2，不得写成已实现）」；§6.4-1/§6.4-2 三列表齐全，两处末句均写「本移交不写成「已实现」」；§2.4-2/§2.4-3 亦写「不写已实现/不宣布闭合」。
- **用例计数自洽**：§5.2 十文件 16+23+16+23+8+3+4+20+13+4 = **130**，本席逐文件 `^test\(` 计数**逐行相同**；全量 277 = 130 + 其余 13 个基线 `.test.js` 147，实跑 277 全绿。
- **11 条 UI 行**：seq 174—184 共 11 行，均有 E2E 且由真实记录驱动（E2E 20 条实跑全绿）。

### 6.2 第 2 项 模块化 —— 成立

- `src/server/artist-panel/query.js` 全文件 import 仅一行：`import { hoverNames, searchArtists } from '../identity/names.js';`；全文 `account-health` 命中 **false**（不反向依赖上层域）。
- health 域经注入进入：`createAccountHealthServices({ db, clock, publish, baseUrl = '', fetchGet })`（`routes.js:10`）、`createProbeRunner({ repo, clock, publish, baseUrl, fetchGet })`（`:12`），非 import 具体实现。
- 领域可脱离 UI 测试：11 个 `tests/unit/*` 文件 import 中 **vue/vuetify/.vue/@playwright/jsdom = 0**，全文无 `document.`/`window.` 使用；`node --test` 4.42 s 全绿。
- 出网唯一：`http-get.js` 为唯一 `fetch` 出网点（egress 守卫用例在 277 内且绿）。

### 6.3 第 3 项 禁止补丁套补丁 —— 成立

- 产品码全文检索 `兼容 / fallback / legacy / deprecated / override / TODO / FIXME / 暂时 / 临时 / 兜底 / hack`（19 个产品文件）**命中 0**，无兼容层/旁路痕迹。
- 唯一实现面实测：`sharedIssueId` 定义 1 处（`faults.js:6`），消费点全部经该函数；`appendVoidedAudit` 定义 1 处（`faults.js:53`），产品调用仅 `probe-runner.js:39`；`parseHomepageUrl` 定义 1 处（`profile.js:22`），反解调用仅 `probe-verdict.js:28`；动作合法枚举唯一判定 `routes.js:33`（`action !== 'disable' && action !== 'normal'`），`human-actions.js` 内无第二处动作枚举；`normal` 语义唯一在 `human-actions.js:25`。
- r16 为纯正文轮：无新建文件、无覆写、无迁移修缮。

### 6.4 第 4 项 禁止给不存在的东西加判定/校验 —— 成立（自写脚本重扫五张表）

本席脚本：`_rev/scan.mjs`（@babel/parser 7.29.12，项目既有依赖）、`_rev/zerokeys.mjs`、`_rev/retprops35.mjs`。解析 74 个模块（71 js + 3 vue `<script>`），**parseFail=0**。

| 表 | 本席口径与结果 | 与候选对照 |
|---|---|---|
| ① 导出面 | 全语料 125 面（src+tests）+ 根配置 2 default（`playwright.config.js`、`vite.config.js`）= **127**；35 文件 = **55 面（50 具名声明 + 2 specifier + 3 default）**；`consumers=0` 的导出面全语料仅 **1 个**：`tests/integration/identity/_fixture.js:9 tempDb`（**不在 35 文件内**，候选第 45 行已按 r12 N03 登记「不改，归 M2/B02」） | 一致（候选 55 / 127 可复现） |
| ② 不可达 return | 全部 `BlockStatement` 内「return/throw 之后仍有语句」= **0 处** | 一致（`background()` 三条 return `:148/:149/:150` 无尾部） |
| ③ tokens 叶子 | **19 叶**，逐叶找读取方：**19/19 ≥1 读取方**，零读 0 | 一致 |
| ④ config 字段 | `loadConfig` 返回 **6 字段**（host/port/dataDir/dbFile/libraryRoot/staticRoot），6/6 有读取方；`platformBaseUrl` 命中 **false** | 一致 |
| ⑤ 返回对象属性 | 35 文件 **68 对象 / 249 键 / 11 spread**（本席口径含箭头对象体，比候选 60/215/10 更宽）；名字级零读键 17 个，**逐一落位后无一位于 35 文件的产品面**：`candidate/denied`（identity/binding.js）、`folders/files/checked/cleanups/exhausted/moved/expectedSize/operations`（library/*）、`accent`（theme.js）、6 个 `--sb-*`（SourceButtons.vue，由 `<style>` 的 `var(--sb-*)` 消费，`:203—:272` 共 10 处） | **结论方向一致，漏报 = 0** |

**已知三项保留字段**：`selected`（`query.js:57`）/`formerNames`（`:58`）/`platformNames`（`:59`）——本席实测行对象零读取，候选 §5.6-F 已逐键登记保留理由（`selected` 为 M2 基线形状 + seq 510 数据面；`formerNames/platformNames` 依 seq 564/26/507），**已登记，非漏报**。

**`hideButton`**（`human-actions.js:19/:34`）：产品零消费，全语料唯一读取为 `tests/unit/account-health/human-actions.test.js:30`；按钮真正隐藏靠 `state !== 'disabled'`（`SourceButtons.vue:110`）。候选 §5.6-F **未登记该键**（全文仅 4 处命中，均在代码块/测试/日志里）——属既有产品零消费键（r15 N02 同项），本批未新增、零代码改动，**登记为非阻断 N02**。

**未发现候选漏报的零消费面（漏报数 = 0）。**

### 6.5 第 5 项 必须留下良好的修改空间 —— 成立

- r16 为 5 处正文行号 + 记录行，零代码：35 文件字节不变、无调用方牵动，改动面最小。
- 同一事实单点表示：`sharedIssueId` 只在 `faults.js:6` 计算（`faults.test.js:152` 有「同一事实只此一处表示」断言）；`normal` 语义只在 `human-actions.js`；动作枚举只在 `routes.js:33`；seq→用例映射只登记于 §5.3 一处。
- 唯一重复表示残留 = `hideButton` 与 `state !== 'disabled'`（N02，既有，本批不动，M5 收窄）。

## 7. 不得回退项逐项实测（照 HANDOFF §9）

| 项 | 核对点 | 实测（镜像字节） | 结论 |
|---|---|---|---|
| B16 | `config.js` 无 `platformBaseUrl`；`repository.js` 无 `listRecords`/`countEvents` | `platformBaseUrl` 命中 false；config 6 字段；repository 导出仅 `createAccountHealthRepository`（8 方法，无 listRecords/countEvents） | 未回退 |
| B17/B20 | `human-actions.js` 无 `unknown_action`、无第二处 `state === 'normal'` 枚举、normal 显式 return | `unknown_action` 0 命中；`decideAction` 仅 `:8` 一处动作分支；`state === 'normal'` 在 `:25`（noop）与 `:95`（`autoCheckPaused` 冷却门，不同职责）；`:34` 显式 return | 未回退 |
| B18 | seq179 用例只断言 2px + solid + 状态色 | `spec.js:132-142`：仅 `borderTopWidth==='2px'`、`borderTopStyle==='solid'`、`borderTopColor` 两值；无 focus 断言 | 未回退 |
| B19 | `http-get` 超时覆盖响应体读取 | `:9` timer 建于 `:9`，`clearTimeout` 仅在 `:49-51 finally`；`:26-38` 包住 `res.text()`，abort 打断正文 → `timeout` | 未回退 |
| B21 | `sameOrigin` 无 try/catch | `:67-69` 直比 `new URL(a).origin === new URL(b).origin` | 未回退 |
| B22 | tokens 无 `spacing.unitPx`/`sizes.panelWidthPx`；`profile.js parseHomepageUrl` 保留 try/catch | tokens 19 叶无该两节点；`profile.js:22-33` try/catch→null 在位 | 未回退 |
| B23 | `m3-env.js` 无 `call` 导出；`_fixture.js startServer` 无 export | `m3-env.js:22 export { profileReply, seedAccount };`（`call` 在 `:20` 导入、`:127` 真实使用）；`_fixture.js:161 function startServer(...)` 无 export | 未回退 |
| B24 | `background()` 3 条 return；tokens 无 `accountButtons.dark.background` | `:148/:149/:150` 三条；tokens `accountButtons.dark` 仅 `faultBackground`/`identityBackground` | 未回退 |
| r13 六删 | `fakePlatform().clear` + `m3Fixture` 五字段保持删除 | `fakePlatform` 返回 `{baseUrl, requests, set}`；`m3Fixture` 返回 8 字段（db/identityRepo/services/platform/published/setNow/api/START_MS） | 未回退 |
| r13b 三删 | `commitAction.event`、`deliverResult.audit`、`seedAccount.artistId` 保持删除且无破坏 | `human-actions.js:47` 返回 `{applied, record}`；`probe-runner` 作废分支返回 2 键；`seedAccount` 返回 4 键（无 artistId，本地 `artistId` 仍用于 POST 体 `:146`）；277 用例全绿 | 未回退 |

## 8. 其它正文校验

- **`[选择]` 计数 = 8**（第 105/229/231 行为标题与说明，第 518/1140/1145/2040/2043 行为代码注释），与 r13b—r15 同值，**零新增**。
- **首部状态行**：第 3 行「…送一审。**本候选未宣布 PASS**。」；§6.1 第 1 项末句亦写「**本候选未宣布 PASS。**」；全文无 PASS 结论自称。
- **候选层唯一**：`artifacts/B03/candidates/` 下 `m03-plan.*` = 1（`m03-plan.c3ec2d00.md`）。
- **§5.1 诚实性**：第 4674 行明写「r16 零代码改动（仅 5 处行号），未重跑：证据沿用上面 r15 四行」；§5.5-㊹ 同口径。**未把未跑的实跑写成已跑**——本席复跑结果与其声明一致。
- **§5.6-D 行号**：`SourceButtons.vue:186`（`result.detail ?? result.reason ?? 'unknown'`）、`:188`（`.catch`）与镜像实数相符。

## 9. 非阻断登记（只登记，不阻断本轮）

- **N01（沿 r15，未闭合）**：§6.1 第 4 项末句「不为「以后可能」保留无读者字段」（第 5431 行）与 `selected` 保留处置（§5.6-F）口径冲突。建议补一句「`selected` 保留系 M2 基线形状不变、非本批新增，其零消费已登记 §5.6-F」。不影响可验证性。
- **N02（沿 r15，未闭合）**：`hideButton` 产品零消费（唯一读取 `human-actions.test.js:30`），§5.6-F 未逐键登记；建议 M5 收窄或在 §5.6-F 补登。本批零代码改动、未新增该键。
- **N03（沿 r15，未闭合 + 本轮新增同族表述）**：§2.3 引「r6 候选 §2.3」而 r6 候选已删，14 条 `[选择]` 原文不可复核（`[选择]` 计数仍 8，未受影响）。**同族新表述**：第 5 行与第 5514 行用「第 6/11 行」「第 112/5382/5394 行」指代 r15 候选的行号，而 r15 候选已删；该组数字可由在册的 `review-m3-r15-定点复核-FR-M3-01-一审.md` §5 逐行佐证，故可核，但建议下轮写成「r15 候选第 6/11 行（本文第 9/14 行）」以免读者按本文行号误读。
- **N05（沿 r15，未闭合）**：§5.3 的 seq 155 备注为空，而 §2.4-6 的 PENDING 清单含「155 部分」（原件「纯Grill未实现」+ 跨域迁移机制未选）；两处标注不一致，PENDING 未被写成已决。
- **N06（本轮观察）**：§5.3 的 seq 180、183 备注为「同上」，未显式标 PENDING，而 §2.4-6 列二者为 PENDING。用例断言只锁已 Locked 项（主色 Hex、2px 边框、对应色文字；暗底只比亮度与两态差异），未越权；仅备注可读性问题。
- **N07（本轮观察）**：§2.1 第 203 行「§5.6-C 标题「r8 删除后 20 叶子」维持」为 r10 轮历史段原文，当前 §5.6-C 标题已是「r11 删除后 19 叶子」。历史段内自洽，不影响判定。
- **N08（本轮观察）**：候选 §5.6 第五张表口径为 60 对象/215 键/10 spread（未含箭头对象体），本席更宽口径为 68/249/11；两者在 35 文件内均无零消费漏报，差异仅为口径，**不构成数字错误**。

## 10. 未核验项

1. 「35 文件与 r13b 候选逐字节一致」无法直接复核（r13b 候选已从候选层删除）；本轮以 §3 表 + §4 抽块 + 镜像三方全等（195946 B）+ r15 报告独立机比同值（5 个抽样哈希）交叉佐证。
2. §2.3 的 S1—S14 `[选择]` 原文指向已删除的 r6 候选，无法逐条复核理由与替代方案；只核了「计数 = 8、零新增」。
3. 候选 §5.6-F「归因 0 键 98 个」的精确数字未复现（需与作者同口径追踪变量来源）；本席改以「零读键逐个落位」替代，结论为漏报 0。
4. 作者镜像 `D:/tmp/b03r7-exec-k1/` 及其日志未读取（不属本轮只读范围）；四条命令由本席在自建镜像独立复跑。
5. 视觉观感（颜色对比度、暗底可读性）未做人工目视判定，只核了 E2E 断言值与实跑通过；HANDOFF §7 要求的 `artifacts/B03/screenshots/` 截图仍未产出，属 M3 收口待办，不属本候选内容。

## 11. 结论

r15 定点复核的阻断 FR-M3-01 **已被真修**：5 处 `HEAD query.js` 行号与字节实测（19/20/21）一致，逐字段标注到位，`selected` 三处收窄为 `:19`；35 文件零代码改动（195946 B / 35-35 三向全等）；四条命令独立复跑 277/20/1 全绿、exit 0；不得回退 11 项逐条未回退；第 4 项五张表自写脚本重扫，35 文件内零消费面漏报 = 0；`[选择]` = 8、状态行未宣布 PASS。

五项并列判据 1—5 全部成立，本轮无阻断。非阻断 N01—N08 只登记，不影响本轮判定。

## 12. 只读与工作树

- 开工：`git status --porcelain -- src tests` 输出为空（EXIT=0），`HEAD=a74f6b3`。
- 收工：`git status --porcelain -- src tests` 输出为空（EXIT=0），`HEAD=a74f6b3`。
- 本席未修改 `src/`、`tests/`、候选文件、既有报告；除本报告外未写仓库任何文件；所有脚本、镜像、日志均在 `D:/tmp/b03r16-review-01/`。
- 本席未创建子代理、未调用 Codex、未改方案/测试/生产数据；不宣布最终交付 PASS，二审权在主控所指派席位。
