# split20k 一审 r2 报告：整改 r1 后复核（关闭 SPLIT-SR1-E01）

- 派单：主控「一审 r2 派单：拆分整改 r1 后复核（关闭 SPLIT-SR1-E01）」，2026-11-11。
- 会话以 `--mode exec` 启动；本轮**只做只读审核**：未跑 `node node_modules/vite/bin/vite.js build`（会改 `dist/`，派单明禁），未 `git add/commit/checkout`，未新建子代理，未用 `AskUserQuestion`，未以提问收尾。除本报告外未写入任何文件。
- 复核对象（候选，SHA256 / 字节本轮复算，与附录一致）：
  - `artifacts/B03/split20k-plan.md` 10158 B / `6E8843547C2661B44BDDFAE031B5B4E976F5A12B662DDB62E17E8AC775B40630`
  - `artifacts/B03/split20k-report.md` 8442 B / `0E8F8EE0C5D9DCE67F97234762EB4B6601CD5F9F9C6511D7D1153683E1D8431D`
  - `artifacts/B03/split20k-remediation-r1.md` 8051 B / `F511291E10E408097C809EBADC98669014CEECBAA372481B2706385874A9307D`（mtime 2026-11-11 00:53:02）
  - `artifacts/B03/split-first-review-r1.md` 16223 B / `E14C627D048A62288BBDAF322FF76DB85D049804849A8130C67A89E125B3F95C`
  - `artifacts/B03/split-second-review-r1.md` 8341 B / `7A99445F57287F06E4C55829C7A5E8CEF2BC28B538BAE3239222363BFBBFAE08`
  - `dist/web/` 构建产物、`src/`、`tests/` 全量磁盘实况。

判据 = 项目最高要求（五项原文照抄，`AGENTS.md` 顶部）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。勾选表逐行判终态只在 B00—B12 全部施工完成后一次性执行，不作为单批收口条件。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**：`.git/hooks/pre-commit` `LIMIT=20000`，凡 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 超限即拒绝提交。超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

## 结论

**PASS / 0 阻断。** 八项逐条判完，8/8 PASS，`SPLIT-SR1-E01` 判定关闭。

E01 的实质是「`83 passed` 跑在拆前构建上，不能证明前端拆分有效」。本轮不依赖整改方自述，改以**磁盘实况**重建证据链：`dist/web/index.html:8` 指向 `/assets/index-BOIZxSma.js`，该包在盘且 mtime `2026-11-11 00:49:54` 晚于全部 5 个拆分后前端源码（最晚 `ReviewItem.vue` `2026-11-10 23:26:05`），旧包 `index-PMYtpaxe.js` 已不在盘，新包内 `PanelList`/`scrollerRect`/`focusArtist` 逐字节计数 3/2/2 均 >0；`m3-env.js:31`/`:77`、`playwright.config.js:17`、`main.js:221`、`config.js:34` 四条代码事实共同证明 e2e 的静态根就是 `dist/web` 且无独立构建步骤，即 e2e 加载的正是上述那个包。整改 r1 引用的每一个 mtime、字节数、计数、文件清单本轮逐条复算与磁盘一致；`22 / 21` 勘误成立；体积 count=0、`node --test` fail 0、四校验器末行全 PASS；整改期 `src/`、`tests/` 零改动。

无阻断项。三项格式瑕疵与一项编码缺陷、一项附录口径、一项未复跑说明记入「观察项（非阻断）」，均不改变结论。

## 逐项判定

| # | 判定项 | 结论 | 依据（`文件:行` / `命令 + 实际输出`） |
|---|---|---|---|
| 1 | **E01 真正关闭（主项）** | **PASS** | `dist/web/index.html:8` = `<script type="module" crossorigin src="/assets/index-BOIZxSma.js"></script>`；`dist/web/assets/` 实测仅 `index-BOIZxSma.js` 216922 B、mtime `2026-11-11 00:49:54` 与 `index-DWq6M9_S.css` 728478 B、同 mtime；`index.html` 自身 445 B、mtime `00:49:54`。5 个拆分源码 mtime：`ArtistPanel.vue` `23:13:18`、`PanelList.vue` `23:11:44`、`panel-model.js` `23:11:14`、`ReviewItem.vue` `23:26:05`、`item-model.js` `23:25:40` —— 包 mtime 晚于全部。逐字节计数（UTF-8 解码 + `[regex]::Matches`）：`PanelList`=3、`scrollerRect`=2、`focusArtist`=2（均 >0），`index-PMYtpaxe`=0；`Test-Path dist/web/assets/index-PMYtpaxe.js` → `False`。加载物即拆分后源码产物，旧包已清除，证据链闭合。 |
| 2 | **e2e 加载的是哪个构建** | **PASS** | `tests/e2e/fixtures/m3-env.js:31` `const STATIC_ROOT = path.resolve(`…`dist`,`web`)、`:77` `http.createServer(createHandler({ routes, staticRoot: STATIC_ROOT }))`；`playwright.config.js:17` `command: 'node src/server/main.js'`，`:9` `baseURL: 'http://127.0.0.1:15199'`，`:18` `env: { R275_PORT: '15199' }`；在 `playwright.config.js` 内 grep `build|vite|STATIC_ROOT|dist/web` → **No matches found**（无独立构建步骤）。另一条服务路径同样指向 `dist/web`：`src/server/main.js:221` `createHandler({ routes, staticRoot: config.staticRoot })`，`src/server/config.js:34` `staticRoot: path.join(projectRoot, 'dist', 'web')`。两条路径共用 `dist/web/index.html`，故 e2e 加载的正是判定项 1 核到的 `index-BOIZxSma.js`。可证明，不判 FAIL。 |
| 3 | **整改报告的可运行证据形态**（每条是否「`命令 + 实际输出`」或「`文件:行`」，有无散文充数） | **PASS** | 关键 E01 链逐条成形：§1 L14-22 `$ node node_modules/vite/bin/vite.js build` → `✓ 523 modules transformed.` / `✓ built in 17.00s`；§2 L34-39 `dist/web/index.html` 关键行（文件内容，等价 `文件:行`，本轮与 `index.html:8-9` 核对一致）、L41 `grep -c "index-PMYtpaxe" … → 0`；§4 L54-62 `grep -o "<str>" \| wc -l` → 3/2/2 表；§5 L66-77 `$ npx.cmd playwright test` → 6 条 `ok …` + `83 passed (38.0s)`；§勘误 L99-124 为「文件 + 字节」结构化清单（22/22 本轮逐一按盘核对）。§2/§3 的产物清单与源码 mtime 块是结构化实测数据（未回显命令，但有可核的字节+mtime），§1 有一处对 DEPRECATION WARNING 噪声的括注省略 `（中略：…略）`，L79/L81 为对已给输出的说明文字 —— 三者**均非以散文替代测量**：被省略的是公认警告噪声，其余每个引用值本轮已按磁盘独立复算并一致（判定项 4 / 复跑输出）。故「无散文充数」成立，判 PASS；三处格式瑕疵登记为观察项 O1/O2/O3。 |
| 4 | **一致性**（整改 r1 引用的 mtime、字节数、计数与磁盘实况逐条核） | **PASS** | `index.html` 445 B / `00:49:54` ✓；`index-BOIZxSma.js` 216922 B / `00:49:54` ✓；`index-DWq6M9_S.css` 728478 B / `00:49:54` ✓；源码 `ArtistPanel.vue` 18700 B / `23:13:18` ✓、`PanelList.vue` 7361 B / `23:11:44` ✓、`ReviewItem.vue` 18545 B / `23:26:05` ✓；特征计数 3/2/2 ✓（逐字节复算，非 `Select-String -SimpleMatch` 的假 0）；`index-PMYtpaxe` 计数 0 ✓；§勘误 22 文件字节表 **22/22 精确相符、0 缺失、合计 127929 B**；五份候选 SHA256 与附录逐字一致。逐条无偏差，不判 FAIL。 |
| 5 | **原报告与整改报告并存是否构成「同一事实多处表示」（第 5 项）**；判可接受历史留痕还是必须回改 `split20k-report.md:63` | **PASS** | **结论：属可接受的历史留痕，不必须回改 `split20k-report.md:63`。** 理由三条：(a) `AGENTS.md` §4 重做协议第 6 条明写「**证据只增不改**：每批的证据放 `artifacts/<批次>/`，**不在原文件上追加改写**」——回改既有证据文件反而违反该条与第 3 条（后置修缮基线）；(b) 第 5 项管的是**仍生效的活事实**出现两份会漂移的表示（同一常量/同一实现两处），两个带日期、不同时点的审核记录不是同一事实的两份活表示；(c) 整改 §:85-87 已给出**单一权威指针**：「`split20k-report.md:63` 的『npx playwright test → 83 passed』在当时是用拆前构建…不能证明前端拆分有效」＋「**原报告文字不改，以本整改报告为准**」，读者不会误认哪份为准。附：`:63` 原文为「拆分前同口径 83 passed；17 例 workbench 分布在 list/decide/failure 三 spec 全绿，画师侧栏全量…同步验证 ArtistPanel/PanelList/ReviewItem 重构。」（`:61` 为 `npx playwright test → 83 passed (36.4s)`），已被明确标注取代。若强行「消除重复」而删/改旧报告，同样破坏 `证据只增不改` 的审核链 —— 不可取。**若判必须回改则须指明改哪行改成什么：本项判不必须回改，故不适用。** |
| 6 | **勘误正确性**（22 新增 / plan 表 21 行 / `plan.md:92`「18」笔误；自己数 `??` 并与 plan 表格逐行核对） | **PASS** | 实测 `git status --short --untracked-files=all -- src/ tests/` = **163 行，其中 `??` 131、` M` 32**。raw `??`=131 ≠ 22，原因是 B03 M4/M5/M6 期产物从未提交（`AGENTS.md` §7.2 载明 7 个原文件 HEAD 中不存在），仓内另有约 109 个早于本次拆分的未跟踪文件；故 22 不能按 raw `??` 计数，须按声明路径逐一核对。按整改 §:101-124 的 22 条路径逐条核：**22/22 存在、字节完全相符、状态均为 `??`，0 缺失，合计 127929 B**。plan 表格逐行数：35 条 `\|` 行 = 7 表头 + 7 分隔 + **21 数据行**（§1 2 + §2 5 + §3 2 + §4 5 + §5 4 + §6 1 + §7 2 = 21），与整改 §:94 一致；`split20k-plan.md:45` 的极小单测 `artist-panel-model.test.js` 只在散文出现未入表，故 21 表行 + 1 = 22 实际新增，与 §:93「7+3+5+4+1+2 = 22」、§:97「新增文件总数 = 22（表 21 + 极小单测 1）」一致。`split20k-plan.md:92` 原文「- 新增 18 个文件（含 1 个极小单测）全部 ≤ 20000 B…」与 §表格 21 行、实测 22 个均不符 → **「18」确为笔误，成立**。补充：`split20k-report.md:92` 不存在（该文件仅 89 行）；`split20k-report.md` §二 双列表 L33-44 恰列 22 个新增文件，与整改 §:96 对「二审记录表格 22 个」的解释吻合。**22/21 成立。** |
| 7 | **体积与回归**（复跑并抄实际输出） | **PASS** | `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Length -gt 20000 }` → 无输出行，`size >20000 count = 0`。`node --test` 末 12 行（原样抄录）：`ℹ tests 642` / `ℹ suites 0` / `ℹ pass 641` / `ℹ fail 0` / `ℹ cancelled 0` / `ℹ skipped 1` / `ℹ todo 0` / `ℹ duration_ms 9144.9627`（本轮两次复跑 duration 9119.3605 / 9144.9627，均 fail 0）。四校验器末行：`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B03`、`PASS ZERO-READER keys=582`。 |
| 8 | **整改是否越界**（声称零代码改动） | **PASS** | `Get-ChildItem src,tests -Recurse -File \| Sort LastWriteTime -Descending \| Select -First 6` 最新 6 件全部 ≤ `2026-11-10 23:29:00`（`refresh.test.js` 12836 B `23:29:00`、`refresh-verify.test.js` 4095 B `23:28:09`、`_refresh-helpers.js` 5098 B `23:27:39`、`ReviewItem.vue` 18545 B `23:26:05`、`item-model.js` 3701 B `23:25:40`、`review-workbench-failure.spec.js` 8035 B `23:22:52`）。`src,tests` 中 mtime ≥ `2026-11-11 00:49:00`（整改起点）的文件数 = **0**。整改自身产物 `split20k-remediation-r1.md` 8051 B / `00:53:02` / `F511291E…7D`；`git status --short` 中 `split` 相关只有 5 个 `?? artifacts/B03/split*` 报告/方案文件，无 ` M` 的 `src/`/`tests/` 条目。零代码改动成立。 |

## 阻断明细

**无（0 条）。** 八项逐条判完，未发现任何违反五项最高要求的阻断项，故本表无「编号 / `文件:行` / 原文摘录 / 违反哪一项 / 怎么改」条目。

## 复跑实测输出（命令 + 实际输出，原样）

```
$ node tools/verify-batch-plan.mjs
PASS V1–V7

$ node tools/verify-schedule.mjs
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

$ node tools/verify-batch-table.mjs B03
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：待依赖 34 / 未实现 82 / 已实现 80
PASS BATCH-TABLE B03

$ node tools/verify-readers.mjs
  TEST_ONLY  buildEntries.rowKey  (src/web/artist-panel/panel-model.js:88)  src=0 tests=3
PASS ZERO-READER keys=582
```

```
$ Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
（无输出行）
### size >20000 count = 0
```

```
$ git status --short --untracked-files=all -- src/ tests/
### git status src/tests lines = 163; ?? = 131; modified = 32
```

```
$ node --test   （Out-String 后取末 12 行，原样）
✔ B07 未知结果文案唯一定义：feedback.js 一处定义，三组件 import 共用、不本地复制 (5.45ms)
✔ 499 三种精确形态解析：列表、按 itemId 深链、按 sharedIssueId 深链 (2.8586ms)
✔ 499 定位器不猜测匹配：非精确形态一律回 home，不按名称/前缀/部分匹配定位 (0.5695ms)
ℹ tests 642
ℹ suites 0
ℹ pass 641
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 9144.9627
```

```
$ Get-ChildItem dist/web/assets -File
index-BOIZxSma.js 216922 2026-11-11 00:49:54
index-DWq6M9_S.css 728478 2026-11-11 00:49:54
### old bundle present = False
BUNDLE BYTES = 216922 CHARS = 213953
PanelList = 3
scrollerRect = 2
focusArtist = 2
index-PMYtpaxe = 0
ArtistPanel = 3
ReviewItem = 3
### index.html refs
    <script type="module" crossorigin src="/assets/index-BOIZxSma.js"></script>
    <link rel="stylesheet" crossorigin href="/assets/index-DWq6M9_S.css">
### source mtimes
ArtistPanel.vue 18700 2026-11-10 23:13:18
PanelList.vue 7361 2026-11-10 23:11:44
panel-model.js 5122 2026-11-10 23:11:14
ReviewItem.vue 18545 2026-11-10 23:26:05
item-model.js 3701 2026-11-10 23:25:40
### dist/web/index.html mtime
2026-11-11 00:49:54
```

```
$ split20k-plan.md 表格逐行（首列，35 条 | 行 = 7 表头 + 7 分隔 + 21 数据行）
 1: 新文件          2: ---            3: `src/server/attribution/confirm.js`
 4: `src/server/attribution/transfer.js`        5: 新文件      6: ---
 7: `_decide-helpers.js`   8: `decisions-confirm.test.js`   9: `decisions-correct.test.js`
10: `decisions-gate.test.js`                   11: `decisions-undo.test.js`
12: 新文件         13: ---           14: `panel-model.js`      15: `PanelList.vue`
16: 新文件         17: ---           18: `port-pool-helpers.js`
19: `port-pool-eligibility.test.js`  20: `port-pool-switch.test.js`
21: `port-pool-slots.test.js`        22: `port-pool-dispatch.test.js`
23: 新文件         24: ---           25: `fixtures/workbench-seed.js`
26: `review-workbench-list.spec.js`  27: `review-workbench-decide.spec.js`
28: `review-workbench-failure.spec.js`          29: 新文件      30: ---
31: `item-model.js`         32: 新文件      33: ---           34: `_refresh-helpers.js`
35: `refresh-verify.test.js`
### total | lines = 35
```

```
$ 22 条声明路径 × (存在/字节/?? 状态) 逐一核对
### 22 declared paths: OK=22 BAD=0
### declared byte sum = 127929
### declared path count = 22
```

```
$ Get-ChildItem src,tests -Recurse -File | Sort LastWriteTime -Descending | Select -First 6
2026-11-10 23:29:00  12836  ...\tests\integration\platform\refresh.test.js
2026-11-10 23:28:09   4095  ...\tests\integration\platform\refresh-verify.test.js
2026-11-10 23:27:39   5098  ...\tests\integration\platform\_refresh-helpers.js
2026-11-10 23:26:05  18545  ...\src\web\review\ReviewItem.vue
2026-11-10 23:25:40   3701  ...\src\web\review\item-model.js
2026-11-10 23:22:52   8035  ...\tests\e2e\review-workbench-failure.spec.js
### src,tests files with mtime >= 2026-11-11 00:49:00 = 0
```

```
$ Get-FileHash artifacts/B03/split20k-*.md ; split-first-review-r1.md ; split-second-review-r1.md
10158 B  2026-11-10 23:33:28  6E8843547C2661B44BDDFAE031B5B4E976F5A12B662DDB62E17E8AC775B40630  split20k-plan.md
 8442 B  2026-11-10 23:35:05  0E8F8EE0C5D9DCE67F97234762EB4B6601CD5F9F9C6511D7D1153683E1D8431D  split20k-report.md
 8051 B  2026-11-11 00:53:02  F511291E10E408097C809EBADC98669014CEECBAA372481B2706385874A9307D  split20k-remediation-r1.md
16223 B  2026-11-11 00:22:06  E14C627D048A62288BBDAF322FF76DB85D049804849A8130C67A89E125B3F95C  split-first-review-r1.md
 8341 B  2026-11-11 00:48:30  7A99445F57287F06E4C55829C7A5E8CEF2BC28B538BAE3239222363BFBBFAE08  split-second-review-r1.md
```

```
$ grep -n "STATIC_ROOT|staticRoot" tests/e2e/fixtures/m3-env.js
31:const STATIC_ROOT = path.resolve(
77:  const server = http.createServer(createHandler({ routes, staticRoot: STATIC_ROOT }));
$ grep -n "webServer|command|baseURL|R275_PORT" playwright.config.js
9:    baseURL: 'http://127.0.0.1:15199',
16:  webServer: {
17:    command: 'node src/server/main.js',
18:    env: { R275_PORT: '15199' },
$ grep -n "build|vite|STATIC_ROOT|dist/web" playwright.config.js
No matches found
$ grep -n "staticRoot|build" src/server/config.js
34:    staticRoot: path.join(projectRoot, 'dist', 'web'),
$ grep -n "staticRoot|createHandler" src/server/main.js
5:import { createHandler } from './http.js';
221:const server = http.createServer(createHandler({ routes, staticRoot: config.staticRoot }));
```

## 观察项（非阻断，登记不改判）

- **O1** `split20k-remediation-r1.md:17` 有一处 `（中略：vuetify sass DEPRECATION WARNING 既有噪声，约 195 条重复警告，略）`，非逐字输出。被省略的是公认警告噪声，`✓ 523 modules transformed.` 与 `✓ built in 17.00s` 及产物 mtime 均在，且本轮按盘复核一致；不属散文充数，不改变第 3 项判定。
- **O2** `split20k-remediation-r1.md:28-32`（产物清单）与 `:45-50`（源码 mtime）为结构化数据块但**未回显命令**。二者是「字节 + mtime」的可核实测值，非散文；本轮逐条按盘复算一致（第 4 项）。建议后续报告补 `$ Get-ChildItem …` 命令行，使形态严格贴合「`命令 + 实际输出`」，但不构成阻断。
- **O3** `split20k-remediation-r1.md:79`/`:81` 为对已给输出的说明文字与结论句，不承载独立事实，不作证据使用；`83 passed (38.0s)` 本轮**未独立复跑 Playwright**（会写 `test-results/` 并起服务，超出只读审核范围，且派单未要求）。E01 关闭不依赖该行：判定项 1/2 已由磁盘事实（包 mtime 晚于源码、index.html 指向、旧包清除、特征计数 >0、静态根 = `dist/web` 且无构建步骤）证明 e2e 所加载 bundle 的身份与内容。此处如实登记「未执行」，不写成通过，也不因此停下提问。
- **O4** `artifacts/B03/split-second-review-r1.md`（8341 B，`7A99445F…E08`）为 **GBK↔UTF-8 双重编码损坏**：第 1 行可读，第 3 行起为 `褰撳墠鏂囦欢绯荤粺…` 类乱码，人不可直接审读。本轮据其可解码片段（第 1 行、约第 46 行「非阻断勘误：『新增 18 个文件』实际位于 `split20k-plan.md:92`，表列为 22 个；一审引用的 `split20k-report.md:92` 不存在」）及磁盘实况完成复核；该「表列 22」与 plan 表 21 行的口径差已由整改 §:96 说明（指 `split20k-report.md` §二 双列表 22 项）。属候选文档编码缺陷，非本次拆分代码问题，建议后续重落盘为 UTF-8，不阻断本轮。
- **O5** 附录的聚合 rollup 哈希 `bf305894…9ffb` 本轮按「按路径排序后拼接字节再 SHA256」复算得 `f2e699780ed532db7ed1adb977d9d7b280a64f3b624ea1be900b8ee8f3a21268`（221 文件 / 1365329 B），与附录不一致。该 rollup 的拼接口径派单未定义，且整改 r1 未引用任何 rollup，故**不构成候选偏差**，仅登记「口径未复现」；五份候选单文件 SHA256 与附录逐字一致。
- **O6** 复跑与附录一致性：`node --test` fail 0、size count=0、四校验器末行 PASS、`git status --short` 105 行、`??`-only 字节合计 855333、全 163 行字节合计 1041908 等均与本会话前序实测/附录一致；未出现「复跑结果与附录不一致」的情形，无需触发阻断。

---

本报告只读复核完毕，未改动 `src/`、`tests/`、`ledger/`、`dist/`、`artifacts/`（除本文件），未 `git add/commit`。末行按派单固定格式。

FINAL: PASS/0
