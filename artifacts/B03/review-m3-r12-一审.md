结论：FAIL

# B03 / M3 候选 r12：独立只读一审

**FIRST_REVIEW_FAIL**（绑定：候选 `artifacts/B03/candidates/m03-plan.7236e56d.md`，298695 字节，
SHA256 `7236E56D224078C5C322B3DE4B3F508818E6AF582738EAA473149443C5105409`（本席自算，与文件名后缀一致）；
审核会话：本独立只读一审会话，Codeg 助手「WB国际2 DS 0.11 一审审核」（来源执行助手 ID 5，模型
custom:workbuddy-intl2 / deepseek-v4.1-flash-sg）；环境未下发会话 ID，不伪造。范围：r12 相对 r11 的三条文字
修正（N01/N02/N04）是否落地、35 文件字节一致性、三条命令实跑、第 4 项独立重扫、B16—B24 不回退、候选正文边界。
本席只评不改；仓库内唯一写入为本报告。）

判据 = 项目最高要求（五项原文照抄，缺一不可）：
1. **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

**本轮未读任何历史审核镜像；结论由本次实跑与原件核对得出。** 未读 `D:/tmp/b03r7-exec-k1/`（作者镜像）、
未读 `D:/tmp/b03r11-review-01`（本席上一轮镜像）及其脚本/日志/结论，也未读任何 `D:/tmp/m3-*`、`D:/tmp/b03r*` 既有
工作目录；本席镜像 `D:/tmp/b03r12-review-02` 为**新建空目录**，脚本 `D:/tmp/b03r12-tools/` 全部现写（extract /
item4-scan / textcheck / crosscheck / seqcov / members），行号、哈希、用例数、扫描表均本轮重算。
只读 r11 一审**报告正文**（派单指定的依据）以确认 N01/N02/N04 的原文指向，未复用其结论。

## 1. 绑定、隔离与证据来源

| 项 | 本席核实值 |
|---|---|
| 候选层 `m03-plan.*` 文件数 | **1**（`m03-plan.7236e56d.md`）；同目录其余 `construction-plan.*` / `fill.*` / `rule-table.*` / `m01|m02|m03-tree*` 为既有历史产物，非第二个 `m03-plan.*`，不构成阻断 |
| 候选长度 / SHA256（自算） | `298695` / `7236E56D224078C5C322B3DE4B3F508818E6AF582738EAA473149443C5105409` |
| 候选编码 | 无 BOM（首字节 `23 20 42`）、LF（全文无 CR）、UTF-8 往返一致、5313 行 |
| 本席镜像 | `D:/tmp/b03r12-review-02`（新建，未复用任何既有目录） |
| 树构成 | `git ls-files` 中 `src/` `tests/` + `package.json` `package-lock.json` `vite.config.js` `playwright.config.js` `.gitignore` = **61 个文件** → 再以候选 §4 的 35 块**覆盖写入**（覆盖后逐文件复核 35/35，见 §3 与附 A）；仓库 `dist/` 未复制，E2E 前现场构建 |
| 依赖 | 仓库 `node_modules` 离线整体复制（3477 文件 / 86.4 MB）；未联网、未新增依赖（`@babel/parser` 为既有依赖） |
| 环境 | Node `v24.21.0`；vite 直调 `node node_modules/vite/bin/vite.js build`；Playwright 直调 `node node_modules/@playwright/test/cli.js`（`npx.ps1` 被执行策略拦截，未使用）；系统 Chrome；仓库 HEAD `a74f6b3` |
| 只读边界 | 仓库 `git status --porcelain -- src tests` 开工前与收工前**均空**（附 C）；本席仅在 `D:/tmp` 写脚本/日志/镜像 |
| 提取口径 | 从 §4 每个开栏行末（含换行）到闭栏行首三反引号之前；按 §3 的 35 行顺序逐块抽取，块名集合与 §3 行集合**完全相等**（无缺块、无多余块） |

## 2. r11 三条非阻断的处置复核（r12 主张「零代码改动，只改文字」）

### 2.1 N01 —— 四处行号（本席在镜像字节上逐行实数）

实测依据：`D:/tmp/b03r12-review-02/src/web/artist-panel/SourceButtons.vue`（10550 B，SHA256
`204d025f…d1bd71`，与 §3 第 19 行一致），逐行读出如下（本席实读，非采信候选）：

```
142  mainColor(item) {
143    if (item.kind === 'homepage_fault') return FAULT;
144    if (item.kind === 'identity_pending') return IDENTITY;
145    return null;
146  },
147  background(item) {
148    if (!this.dark) return AB.light.background;
149    if (item.kind === 'homepage_fault') return AB.dark.faultBackground;
150    if (item.kind === 'identity_pending') return AB.dark.identityBackground;
151  },
152  buttonStyle(item) {
153    const color = this.mainColor(item);
154    if (!color) return {};
155    // 浅底 + 对应彩色边框 + 同色文字；暗色主题只换底色，不改主色 Hex。
156    return { border: `${BORDER}px solid ${color}`, color, backgroundColor: this.background(item) };
157  },
```

| N01 点名的四处 | 候选 r12 正文 | 本席实测 | 判定 |
|---|---|---|---|
| `background` 唯一调用点 | `buttonStyle:156`（§2.1 :81、§5.6-D :5170） | `:156` | **相符** |
| `mainColor` 早退区间 | `mainColor:142-146`（§2.1 :82） | `:142-146` | **相符** |
| `buttonStyle` 早退 | `buttonStyle:153-154`（§2.1 :82） | `:153-154`（`:154 if (!color) return {}`） | **相符** |
| 删改范围 | `:147-151`（§2.1 :79） | `:147-151`，暗色两分支在 `:149/:150` | **相符** |

旧值 `:157` / `:142-145` / `:154-155` 现仅出现在首屏变更记录（`:6`/`:7`，描述「由旧值改为新值」）与
`§5.6-D` 的历史论证句中——均为变更叙述，非当前字节断言，**不判偏行**。

**N01 处置结论：四处全部改对，无阻断。**

### 2.2 N02 —— 76/127/55 口径

候选 `:8`（首屏）、`:28`（r11 记录）、`:5055-5057`（§5.5-㉗ 注）三处均写明：
「全语料 76 模块共 127 导出面（120 具名声明 + 2 specifier 重导出 + 5 default），其中 55 面属本批 35 文件范围、
72 面属范围外文件」。本席独立 AST 计数（§5 表 1）：**MODULES 76 / EXPORTS 127 = declaration 120 + default 5 +
specifier 2**，与 120/2/5 的分项**逐项相同**。**N02 处置正确。**

### 2.3 N04 —— §5.6-E 的 r10 态引用

候选 `:5181` 现写「`m3-env.js:22 export { profileReply, seedAccount, call }` 的 call 重导出（**引用为 r10 态、
删除前**；当前字节为 `export { profileReply, seedAccount };`）」；镜像实测 `m3-env.js:22` =
`export { profileReply, seedAccount };`，`:20` 的 `call` 导入绑定保留、`:127` 使用。**N04 处置正确。**

> 注：`:71`（§2.1）仍直接写 `export { profileReply, seedAccount, call };` 删除 `call` 项——该处上下文即
> 「删除 `call` 项」的动作叙述，语义自洽，不判为误导。

## 3. §3/§4 字节一致性与「零代码改动」交叉核对

本席抽取脚本 `D:/tmp/b03r12-tools/extract.mjs` 输出（完整见附 A）：

```text
§3 rows: 35
§4 blocks: 35
...
35 OK   tests/e2e/fixtures/m3-env.js decl=6310 act=6310 sha=same
TOTAL_BYTES 196148
RESULT: 35/35 consistent, bad=0
```

- **35/35 长度与 SHA256 全部一致，合计 196148 B**（与 §3 声明同值）；覆盖写入后再复算 **MIRROR_REVERIFY 35/35**。
- **「与 r11 字节完全一致」的可得证据**：r11 候选已被作者删除，无法逐字节 diff。本席改用 r11 一审报告附 A 的
  35 行长度做交叉核对——**LEN_SAME_AS_R11 35/35**（含 4 个 r11 改动文件 tokens 755 / SourceButtons 10550 /
  _fixture 7061 / m3-env 6310），并与 r11 报告 §2.2 逐字引用的 `147-151` 五行代码块比对：**逐字节相同**。
  结论：r12 相对 r11 **无代码改动**的主张成立（长度维度全覆盖；哈希维度受 r11 候选已删限制，如实登记为未核验项）。
- 仓库侧：35 文件中仅 `src/server/config.js`（1210 B）与 `tests/unit/server/config.test.js`（2482 B）与候选字节相同，
  其余 33 个在仓库 HEAD `a74f6b3` 中**不存在或为 M2 旧形态**（M3 代码仍在作者工作镜像，未集成进仓库）——与
  `AGENTS.md` §5「主控唯一集成者」一致，本席以镜像为唯一运行载体。

## 4. 三条命令实跑（本席镜像，首跑即全绿）

```text
node node_modules/vite/bin/vite.js build
✓ 84 modules transformed.
dist/web/index.html                  0.40 kB │ gzip:   0.30 kB
dist/web/assets/index-Ii6HrSVy.css 704.06 kB │ gzip:  83.73 kB
dist/web/assets/index-D9Y0z2_l.js  103.45 kB │ gzip:  37.56 kB
✓ built in 3.86s          （exit 0；stderr 仅 Vuetify/Sass 既有弃用提示 256 条）
```

```text
node --test
ℹ tests 277
ℹ pass 277
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 3502.9709
```

```text
node node_modules/@playwright/test/cli.js test tests/e2e/account-buttons.spec.js --reporter=list
Running 20 tests using 1 worker
  ok  6 [chromium] › tests\e2e\account-buttons.spec.js:132:1 › 179 状态边框固定 2px、solid、对应状态色；键盘焦点框呈现 PENDING 不作验收（G-CAND-187）
  ok 10 [chromium] › tests\e2e\account-buttons.spec.js:199:1 › 183 深色主题低饱和暗底且保留主色/2px 边框/对应色文字（G-CAND-191）
  20 passed (10.0s)
```

```text
node node_modules/@playwright/test/cli.js test tests/e2e/smoke.spec.js --reporter=list
Running 1 test using 1 worker
  ok 1 [chromium] › tests\e2e\smoke.spec.js:3:1 › m0-smoke-empty-shell (385ms)
  1 passed (2.5s)
```

三条计数：**node 277 pass / 0 fail；account-buttons 20 passed；smoke 1 passed** —— 与候选 §5.5-㉘—㉛ 同值；
构建产物哈希 `index-Ii6HrSVy.css` / `index-D9Y0z2_l.js` 与 §5.5-㉖/㉛ **同值**（独立复现）。
本席首跑即绿，**未复现**候选 §5.5-㉘ 括注的「node 首跑 1 条 identity 集成用例抖动」，故不以其重跑说明为前提。

补充计数核对：§5.2 的 10 个 `.test.js` 单独实跑 **tests 130 / pass 130 / fail 0**，逐文件 `test(` 计数
16/23/16/23/8/3/4/20/13/4 = **130**（与 §5.2 表逐格相同），130 + 基线 147 = 277。

## 5. 第 4 项独立重扫（本席自写 AST 扫描，未复用任何历史脚本）

扫描器：`D:/tmp/b03r12-tools/item4-scan.mjs`（镜像内既有 `@babel/parser`，未新增依赖；Vue 取 `<script>` 块，
行号按整文件偏移换算）。覆盖面：`src` + `tests` 全量 js/vue + 根 `playwright.config.js` / `vite.config.js` = **76 模块**，
`PARSE_ERRORS []`。四类检测器均先自检再用。

### 5.1 表 1 —— 导出面

```text
MODULES 76  EXPORTS 127  {"declaration":120,"default":5,"specifier":2}
ZERO_CONSUMER 3
  ZERO {"file":"tests/integration/identity/_fixture.js","name":"tempDb","kind":"declaration","line":9}
  ZERO {"file":"playwright.config.js","name":"(default)","kind":"default","line":4}   ← Playwright CLI 消费
  ZERO {"file":"vite.config.js","name":"(default)","kind":"default","line":4}          ← vite CLI 消费
```

35 文件范围内零消费导出面：**仅 `playwright.config.js` default（CLI 消费，非孤儿）**；`m3-env.js` 的 `call`
重导出与 `_fixture.js` 的 `startServer` export **均不在导出面**（B23 修法生效）。`tempDb` 在 35 文件外、属 M2
既有字节（r11 已登记 N03），**不是本轮漏报**。→ 表 1 无新发现。

### 5.2 表 2 —— 函数内不可达语句

```text
UNREACHABLE 0
SELFTEST_HITS [1,1,0,1] (expect [1,1,0,1])
```

检测规则：同块中「必然终止」语句之后的语句；终止性递归覆盖 `return`/`throw`/`break`/`continue`、两分支皆终止的
`if`、块尾终止的 `BlockStatement`/`CatchClause`、`try/catch/finally` 全终止的 `TryStatement`。自检四例
（`if/else` 后置语句、`try/catch` 后置语句、合法早退、`return; return 1;`）判定为 `[1,1,0,1]` 与预期一致
（首版漏 `CatchClause` 已修正后重跑）。B24 的尾部形态属此类，镜像中**已不存在**。→ 表 2 无新发现。

### 5.3 表 3 —— tokens 叶子

```text
TOKENS_LEAVES 19
```

| 叶子组 | 读取方（本席实测） |
|---|---|
| colors.light.primary / appBar；colors.dark.primary / surface / appBar（5，**对象整体读取**） | `theme.js:22/:23` 把 `tokens.colors.light` / `.dark` 整体传入 `themeOptions(palette)`，`:9-14` 逐键读 `palette.primary/background/surface/appBar`（本席读原文核实，非仅凭成员链） |
| colors.light.surface / text / border；colors.dark.background / text / border（6，直接成员链） | `SourceButtons.vue:98-103`（`C.dark.background`、`C.dark.text`、`C.light.text`、`C.light.surface`、`C.light.border`、`C.dark.border`） |
| accountButtons.stateBorderWidthPx / secondaryDotSizePx / fault.main / identityPending.main / light.background / dark.faultBackground / dark.identityBackground（7） | `SourceButtons.vue:75-78`（FAULT/IDENTITY/BORDER/DOT）、`:148/:149/:150`（background 三条 return） |

**19 叶零读取 0**；无 `accountButtons.dark.background`、无 `spacing.*`、无 `sizes.*`。→ 表 3 无新发现。

### 5.4 表 4 —— config.js 字段

```text
CONFIG_KEYS ["host","port","dataDir","dbFile","libraryRoot","staticRoot"]
```

6 字段全部有读取方：`host`/`port`（`main.js` 监听与日志、config.test）、`dataDir`（`config.js` 内派生 `dbFile`/
`libraryRoot`，config.test 断言派生）、`dbFile`（`main.js` openDatabase）、`libraryRoot`（`library/routes.js`）、
`staticRoot`（`main.js`）。**无 `platformBaseUrl`**（B16 未回退）。→ 表 4 无新发现。

### 5.5 补充检测 —— 非导出顶层声明（0）

```text
SINGLE_OCCURRENCE_TOP_DECLS 0
```

（首版把「已导出声明在其本文件出现一次」误判为可疑，改为只统计**非导出**顶层声明后为 0，检测器自检后使用。）

### 5.6 本项新发现（与 §5.6 对照）—— **构成阻断**

按「对象成员」再扫一层（工厂返回对象的方法/字段），发现 6 处**零读取面**，全部落在
`tests/integration/account-health/_fixture.js`（§3 第 30 行，7061 B）：

| # | 位置（镜像实测行） | 对象 | 全语料读取数 | 候选 §5.6-E 的断言 |
|---:|---|---|---:|---|
| 1 | `_fixture.js:83-86` | `fakePlatform()` 返回的 `clear()` | **0**（全 `src`+`tests` 仅 `:83` 定义与 `:84` 自身实现；`clear` 的其它命中是 `stream.js:36 clients.clear()` 与 `clearTimeout`，均非本对象） | 「fakePlatform 返回 requests / set / **clear**；… **clear→sse 重置**」——sse.test 不使用 fakePlatform，该描述不成立 |
| 2 | `_fixture.js:132` | `m3Fixture()` 返回的 `dir` | **0** | 「m3Fixture 返回 13 字段…**其余字段均有用例读取**」——不成立 |
| 3 | `_fixture.js:137` | 同上 `stream` | **0** | 同上 |
| 4 | `_fixture.js:139` | 同上 `clock` | **0** | 同上 |
| 5 | `_fixture.js:141` | 同上 `publish` | **0** | 同上 |
| 6 | `_fixture.js:143` | 同上 `routes` | **0** | 同上 |

实测方法：对 `runner.test.js` / `actions.test.js` / `sse.test.js` / `account-buttons.spec.js` / `m3-env.js` 全文
提取 `fx.<member>` 与 `env.<member>` 令牌并分组计数，另核 `= fx` 解构赋值（0 处）、`fx.` 在 `_fixture.js` 内部
仅 `:151 fx.identityRepo` 与 `:152 fx.api` 两处。`m3Fixture` 实际被外部读取的字段只有
`db / services / platform / published / setNow / api / START_MS`（7 个）＋ `identityRepo`（经 `seedAccount`
内部消费）；`dir / stream / clock / publish / routes` **无任何读者**（`dir` 仅 `:127-130` 的 `t.after` 用局部
变量，`routes` 仅 `:126` 局部传给 `startServer`）。

## 6. B16—B24 不得回退（逐条在镜像字节上核）

| 编号 | 本席镜像核对 | 裁定 |
|---|---|---|
| B16 | `config.js` 返回恰 6 字段，`platformBaseUrl` 命中 **0**；`repository.js` 无 `listRecords`/`countEvents`（命中 0） | 未回退 |
| B17/B20 | `human-actions.js`：`unknown_action` 命中 **0**、`action === 'normal'` 命中 **0**；动作分派只有 `:8 if (action === 'disable')` 与直落 normal，`:34` **显式 return**，无隐式 undefined 尾 | 未回退 |
| B18 | `account-buttons.spec.js:132-142` 的 179 用例只断言 `borderTopWidth==='2px'`、`borderTopStyle==='solid'`、`borderTopColor` 为对应状态色；全文件 `focus(`/`outline` 命中 **0** | 未回退 |
| B19 | `http-get.js`：计时器在 `fetch` 前建立、`finally` 统一 `clearTimeout`，`res.text()` 在 try 内 → 计时覆盖正文读取；正文 `AbortError`→`timeout`、其余→`read_failed` | 未回退 |
| B21 | `sameOrigin:67-69` = `new URL(a).origin === new URL(b).origin`，**无 try/catch**；唯一调用 `:44` 在 `fetch` + `text()` 成功之后 | 未回退 |
| B22 | `tokens.json` 无 `spacing`/`sizes`/`unitPx`/`panelWidthPx`（命中 0）；`profile.js:23-30` 的 `parseHomepageUrl` **保留 try/catch→null** | 未回退 |
| B23 | `m3-env.js:22` = `export { profileReply, seedAccount };`（无 `call`），`:20` 仍导入 `call` 且 `:127` 真实使用；`_fixture.js:171 function startServer(t, routes) {` **无 export**，`:126` 同模块调用 | 未回退 |
| B24 | `SourceButtons.vue:147-151` 三条 return（`:148` 亮色、`:149`/`:150` 两暗态）、无尾部 return；`tokens.json` 的 `accountButtons.dark` 仅 `faultBackground`/`identityBackground` | 未回退 |

## 7. 候选正文边界

| 检查项 | 本席独立结果 | 判定 |
|---|---|---|
| seq 覆盖 | §5.3 表 **42 数据行 / 42 个唯一 seq**，集合**恰为 144—184 + 560**，缺 0 多 0；42 个 seq 在用例标题中**全部命中**（150 个标题：130 node + 20 E2E） | 完整 |
| PENDING | §2.4-6 列「150、151 部分、154、155、158、179 焦点呈现、180、183」，并写明「本批不填、不写验收条件」；§5.3 的 150/154/158/179 行注明 PENDING；180/183 暗底 Hex 与对比度仍标「原件未锁定，本批不指定」 | 未写成已决 |
| 移交项 | 144→B02（§6.4-1）、184→M4（§6.4-2）两表均为三列格式，均写「本移交不写成「已实现」」；§2.4-2/3 写「不宣布闭合」；§5.3 两行标「已登记移交」 | 未写成已实现 |
| `[选择]` | 全文 `[选择]` 命中 **8 处**（§2 标题、§2.3 标题、§2.3 正文的「r10、r11 均无新增」说明、probe-plan 注释 1 处、profile 注释 2 处、playwright 注释 2 处）——**零新增** | 相符 |
| 自宣 PASS | 全文「结论：PASS」命中 0；两处 PASS 相关句均为「**本候选未宣布 PASS**」；B23/B24 明写「待一审+二审复核，不写已闭合」 | 符合 |
| §6.4 两表 | 源 seq / 目标 seq / 最终验收证据所在批 三列齐备，无新增宿主、无伪造主页 | 符合 |

## 8. 五项逐条表态

1. **功能完整：成立。** 42/42 seq 有在册用例且标题命中；本席实跑 277/20/1 全绿，179 仍 `:132:1`、183 暗底断言
   仍绿；B12/B14 移交面未写成已实现，PENDING 未被写成已决。
2. **模块化：成立。** r12 零 import 边变化；领域（probe-plan/probe-verdict/human-actions/faults）由 `node --test`
   直接跑通、不依赖 Vue/DOM；出网唯一在 `platform/http-get.js`，egress 守卫绿。
3. **禁止补丁套补丁：成立。** r12 无代码改动；r11 的四处收窄均为既有职责内的减法，无新建文件、无覆写/旁路/兼容层、
   无第二实现。
4. **禁止给不存在的东西加判定、校验：不成立（阻断 FR-M3-01）。** 导出面/不可达语句/tokens 叶子/config 字段四张表
   均干净，但对象成员层仍有 **6 处零读取面**（§5.6），且 §5.6-E 把它们逐条写成「有消费方」，与字节不符。
5. **必须留下良好的修改空间：成立。** r12 的四处文字修正为单点改动；同一事实仍只在 §5.3 一处登记 seq→用例映射。

## 9. 阻断（1 条）

### FR-M3-01 —— 35 文件范围内仍有无调用方的夹具公开面，且 §5.6-E 消费方断言不实

- **位置**：`tests/integration/account-health/_fixture.js`（§3 第 30 行，7061 B）
  - `:83-86` `fakePlatform()` 返回的 `clear()`；
  - `:132` `dir`、`:137` `stream`、`:139` `clock`、`:141` `publish`、`:143` `routes`（`m3Fixture()` 返回对象）。
- **现象**：上述 6 项在全语料（`src` + `tests` + 根配置，76 模块）**零读取**——`fx.<member>` / `env.<member>` 令牌
  计数为 0，无解构赋值，`fx.` 在 `_fixture.js` 内部仅命中 `:151 fx.identityRepo` 与 `:152 fx.api`。
  而候选 §5.6-E 写「fakePlatform 返回 requests / set / clear；…**clear→sse 重置**」「m3Fixture 返回 13 字段…
  **其余字段均有用例读取**」，两处断言与字节不符（sse.test 全程不使用 `fakePlatform`）。
- **违反第几项**：**第 4 项**「不放无调用方的公开面」；并连带使第 4 项的验收证据（§5.6）失真（同一事实在
  §5.6-E 被写成「有消费方」）。
- **判据出处**：`AGENTS.md` 顶部「最高要求」第 4 项原文；r10 二审以同一类问题阻断 SR-M3-B23（`m3-env` 的 `call`
  重导出、`_fixture` 的 `startServer` export），本轮同文件同类别仍有 6 处未清；派单「第 4 项必须独立重扫…
  漏报零消费面 = 阻断」。
- **修法边界**：只删返回对象里的这 6 项（`clear()` 与 `dir/stream/clock/publish/routes`），**不得**为保面新增
  用例或新增读取、不得改产品代码、不得动 `fakePlatform`/`m3Fixture` 的其余字段与任何断言；删除后 277/20/1 计数
  必然不变（无读者）。同时把 §5.6-E 两处消费方断言改为如实表述（`clear` 无调用方 / 13 字段中 7 字段被外部读取、
  `identityRepo` 由 `seedAccount` 内部消费）。因 `_fixture.js` 字节变化属内容层，须按 `AGENTS.md` §5 回一审。
- **说明**：该缺陷自 r4/r5 引入、非 r12 新造；但按第 4 项的现行口径与派单要求，本轮不能以「历史沿用」豁免。

## 10. 非阻断（只登记，不混入阻断计数）

- **N01（文字精度）**：§5.6-D 行 `SourceButtons.vue:113 …；:187 detail??reason??'unknown'；:189 fetch .catch` 中，
  `detail ?? result.reason ?? 'unknown'` 实测在 **`:186`**，`.catch(` 在 **`:188`**（`:189` 是其函数体首行）。
  与 r11 一轮同类：删除 `:152` 那一行后 `:153` 之后的引用整体上移 1，r12 只修了被点名的四处，此两处残留。
  该行其余引用（`:113`、§5.6-C 的 `:99-100`/`:102-103`、§5.6-D 的 probe-runner `:27/:66/:101/:105/:108-118`、
  query `:24/:27/:48`、health/routes `:65-66`、http.js `:91/:98-100/:110-115/:128-129`、main `:47`、
  artist-panel/routes `:16`）本席逐处实测**均正确**。建议下轮一并改为 `:186`/`:188`。
- **N02（轮次标签）**：§2.1 标题「改动面清单（文件:行；**r11 相对 r10 候选的改动**）」与其正文「**本轮（r11）**
  四处改动…」仍以「本轮」指 r11，而文档是 r12 且首屏声明「本轮零代码改动」。语义可由上下文还原（首屏与 §2.1
  小标题已注明 r11），故仅登记；建议改为「r11 轮（历史记录）」。

## 11. 未核验项与限制（如实登记）

1. **r11 候选原字节不可得**（作者已删除、且本席不读其镜像）：无法做 r11↔r12 逐字节 diff。本席以
   「r11 报告附 A 的 35 行长度 35/35 相同 + r11 报告 §2.2 逐字引用的 `147-151` 代码块逐字节相同」作为最强可得证据，
   不宣称等同完整字节 diff。
2. **作者镜像 `D:/tmp/b03r7-exec-k1` 未读取**：其日志（§5.5 各条括注文件）只以本席实跑复核，未核文件是否存在；
   本报告全部运行数字来自本席镜像。
3. **候选 §5.5-㉘ 括注的「node 首跑 1 条 identity 集成用例抖动」未复现**（本席首跑即 277/277），不构成缺陷，
   仅记录环境差异。
4. §5.6-D 的若干防御分支（如 `probe-runner.js:105 acc.lastCheckedAt ?? 0`）本席做了静态可达性核对，未逐一构造
   运行时反例；这些面本轮逐字未动。

## 附 A. 35 块抽取与哈希比对（`D:/tmp/b03r12-tools/extract.mjs`，输出摘录）

```text
§3 rows: 35
§4 blocks: 35
 1 OK   src/server/account-health/faults.js decl=4480 act=4480 sha=same
 2 OK   src/server/account-health/human-actions.js decl=5768 act=5768 sha=same
 3 OK   src/server/account-health/probe-plan.js decl=4752 act=4752 sha=same
 4 OK   src/server/account-health/probe-runner.js decl=6695 act=6695 sha=same
 5 OK   src/server/account-health/probe-verdict.js decl=2982 act=2982 sha=same
 6 OK   src/server/account-health/repository.js decl=6658 act=6658 sha=same
 7 OK   src/server/account-health/routes.js decl=4315 act=4315 sha=same
 8 OK   src/server/platform/http-get.js decl=2770 act=2770 sha=same
 9 OK   src/server/platform/profile.js decl=2796 act=2796 sha=same
10 OK   src/server/platform/sessions.js decl=475 act=475 sha=same
11 OK   src/server/artist-panel/stream.js decl=1803 act=1803 sha=same
12 OK   src/server/http.js decl=4153 act=4153 sha=same
13 OK   src/server/db/migrations/006_account_health_columns.sql decl=2347 act=2347 sha=same
14 OK   src/server/main.js decl=2508 act=2508 sha=same
15 OK   src/server/artist-panel/query.js decl=3692 act=3692 sha=same
16 OK   src/server/artist-panel/routes.js decl=1504 act=1504 sha=same
17 OK   src/server/config.js decl=1210 act=1210 sha=same
18 OK   src/web/shell/tokens.json decl=755 act=755 sha=same
19 OK   src/web/artist-panel/SourceButtons.vue decl=10550 act=10550 sha=same
20 OK   src/web/App.vue decl=873 act=873 sha=same
21 OK   src/web/main.js decl=1305 act=1305 sha=same
22 OK   playwright.config.js decl=997 act=997 sha=same
23 OK   tests/unit/account-health/probe-plan.test.js decl=6326 act=6326 sha=same
24 OK   tests/unit/account-health/probe-verdict.test.js decl=10570 act=10570 sha=same
25 OK   tests/unit/account-health/faults.test.js decl=7943 act=7943 sha=same
26 OK   tests/unit/account-health/human-actions.test.js decl=9338 act=9338 sha=same
27 OK   tests/unit/account-health/dependency-direction.test.js decl=4742 act=4742 sha=same
28 OK   tests/unit/platform/egress-whitelist.test.js decl=4156 act=4156 sha=same
29 OK   tests/unit/server/config.test.js decl=2482 act=2482 sha=same
30 OK   tests/integration/account-health/_fixture.js decl=7061 act=7061 sha=same
31 OK   tests/integration/account-health/runner.test.js decl=20300 act=20300 sha=same
32 OK   tests/integration/account-health/actions.test.js decl=17287 act=17287 sha=same
33 OK   tests/integration/account-health/sse.test.js decl=3652 act=3652 sha=same
34 OK   tests/e2e/account-buttons.spec.js decl=22593 act=22593 sha=same
35 OK   tests/e2e/fixtures/m3-env.js decl=6310 act=6310 sha=same
TOTAL_BYTES 196148
RESULT: 35/35 consistent, bad=0
```

交叉核对（`D:/tmp/b03r12-tools/crosscheck.mjs`）：

```text
cand rows 35  r11 rows 35
LEN_SAME_AS_R11 35/35
TOTAL 196148
REPO_EQUALS_CANDIDATE 2/35     （其余 33 个在 HEAD a74f6b3 中不存在或为 M2 旧形态）
MIRROR_REVERIFY 35/35
```

## 附 B. 第 4 项四张表原始输出（摘录）

```text
PARSE_ERRORS []
MODULES 76  EXPORTS 127  {"declaration":120,"default":5,"specifier":2}
ZERO_CONSUMER 3
  ZERO {"file":"tests/integration/identity/_fixture.js","name":"tempDb","kind":"declaration","line":9,"cli":false}
  ZERO {"file":"playwright.config.js","name":"(default)","kind":"default","line":4,"cli":true}
  ZERO {"file":"vite.config.js","name":"(default)","kind":"default","line":4,"cli":true}
UNREACHABLE 0
SELFTEST_HITS [1,1,0,1] (expect [1,1,0,1])
TOKENS_LEAVES 19        （19 叶逐叶读取方见 §5.3；ZERO_READ 0）
CONFIG_KEYS ["host","port","dataDir","dbFile","libraryRoot","staticRoot"]   （6/6 有读取方）
SINGLE_OCCURRENCE_TOP_DECLS 0
```

对象成员补充扫描（`D:/tmp/b03r12-tools/members.mjs`，摘录）：

```text
== m3Fixture 返回字段 ==（fx./env. 令牌，排除定义文件）
  db 10   services 120   platform 41   published 2   setNow 6   api 27   START_MS 36
  dir 0   identityRepo 0（经 seedAccount:151 内部消费）  stream 0   clock 0   publish 0   routes 0
== fakePlatform 返回 ==
  requests 17   set 38   baseUrl 65   clear 0
== repository 工厂方法 ==
  getRecord 46  putRecord 4  getFaultState 36  putFaultState 6  commitHumanAction 1
  addAction 0（由 commitHumanAction 内部调用）  listActions 9  countOpenFaults 1
== probe runner 返回 ==
  runProbe 32  deliverResult 21  checkArchivedAccounts 1
```

## 附 C. 只读收尾

```text
git status --porcelain -- src tests
（空输出，开工前与收工前各一次）
```

仓库内唯一新增写入为本报告；未改候选、`src`、`tests`、`ledger`、`tools`、git 索引；未新建候选；未连接生产、
未使用真实账号凭据；平台数据仅来自镜像内本地假平台服务（127.0.0.1）。本席只做一审，是否二审由主控决定。
