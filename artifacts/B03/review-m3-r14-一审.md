结论：FAIL

# B03 / M3 候选 r14 一审（只读独立审核）

- 审核对象：`artifacts/B03/candidates/m03-plan.39811508.md`（325945 B，SHA256 `398115083dcdb8d72db13633af9953eb3b3a39c35436d05ff4d7144031fd9e4d`，文件名前缀与自算值一致；候选层 `m03-plan.*` 仅此一个）。
- 审核镜像：`D:/tmp/b03r14-review-01`（`git archive a74f6b3` 全量检出 + `node_modules` 复制 + §4 35 块按字节写入；未复制仓库 `dist/`，镜像内 `node node_modules/vite/bin/vite.js build` 成功，exit 0）。
- 判据：项目最高要求五项（原文见 §0）＋ `AGENTS.md` §5 ＋ `artifacts/B03/rule-table.md`（196 条）＋ `fill.json` notes[13] ＋ 规则原件 `02_现行规则原件_已修正/`（经 `ledger/rules.jsonl` 逐 seq 取原文）。
- **未读任何历史审核镜像**（含 `D:/tmp/b03r12-review-02` 等）；未读 tag `pre-redo-2026-11-03`、旧工程、旧补丁链；结论由本次实跑与原件核对得出。
- 只读声明：仓库 `src/`、`tests/`、`ledger/`、`tools/`、候选文件零改动；开工前与收工后 `git status --porcelain -- src tests` 均为空。

## 0. 判据（五项原文）

1. 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. 模块化：依赖单向，职责分层，领域可脱离 UI 测试。
3. 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

## 1. 阻断

### FR-M3-01（证据层）：`selected` 的规则依据写错 seq、且三条规则并不要求「返回」

- **位置**：候选 `§2.1` 第 3 条保留项（第 108 行）、`§5.6-F` 表 `selected` 行（第 5345 行）、`§5.6` 结论末段（第 5357 行）。
- **现象**：
  1. 三处均写「seq 531（G-CAND-531 已选总数/当前筛选内已选）」。核对 `ledger/rules.jsonl`：**seq 531 = G-CAND-552**（`SETTINGS-ADAPT-Q5=B`，原版网站请求参数/Yande 兼容开关，与画师勾选计数无关）；**G-CAND-531 的 seq 是 510**（`rules.jsonl` 第 510 行、`rule-table.md` 第 129 行「序号 118｜seq 510｜G-CAND-531」）。seq 与规则号配对错误。
  2. 「seq 543/568/571（勾选集合族）」被写成「必须返回」。原件：seq 543 = GM-010「同一已勾选画师发现并可靠绑定新的平台账号后，自动纳入既定抓取范围；勾选仅影响瀑布流展示，不限制后台抓取」；seq 568 = GM-014「画师勾选只确定当前瀑布流显示哪些画师；不决定该画师后台是否抓取作品」；seq 571 = GM-062「用户在 1an 下建立新画师文件夹后软件可发现并收录；初始勾选，身份未确认的保持待识别」。三条都只约束**勾选语义/UI 行为**，不要求 `listArtistPanel` 行对象返回 `selected`；seq 119 = G-CAND-126「关闭后不应跳页或重置筛选/已勾选画师」同样只约束行为。
  3. 因此「按规则必须返回」这句在**所引 seq 口径下**不成立：按 seq 查，531 是无关规则；543/568/571/119 只要求行为。唯一实质支撑是 G-CAND-531（seq 510）的「已选总数 N / 当前筛选内已选 M 必须从真实勾选集合与筛选交集算出」——它要求**数据可得**，但候选未把这条按正确 seq 写出。
- **违反**：第 4 项（以不成立的规则依据保留零消费公开面，等于给「无调用方的面」补理由）；同时损害第 1 项「可验证」——按候选给出的 seq 去原件核对会落到无关规则。
- **判据出处**：本轮审单 B 条「规则号写错或规则不要求 = 阻断」；`ledger/rules.jsonl` seq 510/531/543/564/568/571；`artifacts/B03/rule-table.md` 第 129 行（seq 510，B03-01 范围 505—513）；`ledger/SCHEDULE.md:96`（B03-01 含 seq 505—513）。
- **修法边界（只改正文，不改代码）**：
  - 把三处「seq 531（G-CAND-531…）」改为「seq 510（G-CAND-531…）」，并按原件引「已选总数 N 来自完整真实勾选集合、当前筛选内已选 M 为该集合与当前筛选交集」；
  - 把 543/568/571（及 119）从「必须返回」降为「勾选语义背景/不构成返回要求」，不得再并列进「按规则必须返回」清单；
  - 重述后若仅凭 seq 510/119 仍不足以证明「行字段是计数的必要数据源」，则按审单删除 `selected` 并同步 B03-01 的数据来源说明；
  - `formerNames`/`platformNames` 的依据（seq 564 GM-295「悬停画师名显示所有曾用名及其他平台名；重构必须还原」、seq 26 G-CAND-31「保留…现有前端悬停展示能力…悬停仅显示已知其他名称」）成立，不受本条影响；
  - 本轮 3 个代码文件的删除/保留本身不需要改动。

## 2. 非阻断（只登记）

- **N01（证据可复现口径）**：候选「实跑 277/0」只在 `package.json` 的 `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` 口径下成立（本席实跑 277/0）。镜像内直接 `node --test` 会连带发现被 git 跟踪的 `artifacts/B03/snapshots/m01-closed/tests/**/*.test.js`，计 368。建议 §5.5 注明命令口径，避免下轮复跑对不上数。
- **N02（基线可比性）**：r13 候选 `m03-plan.4b47b8f6.md` 已按流程从候选层删除，`r13 §3` 无法直接读回。本席改用 r12 一审报告的独立机比表（35 行 `decl/act/sha=same`）作 32 文件基线，并用「回填被删 token 后字节数恰为 r13 声明值 5768/6695/6917」作字节级佐证；结论为「3 变 / 32 不变」，与候选自述一致，但「与 r13 §3 逐行相等」这一句在本轮无法直接复核，建议下轮保留 r13 §3 快照或在候选内附 r13 的 35 行哈希表。

## 3. 五项逐条结论

1. **功能完整**：本批 42 seq 映射未变（§5.3 42/42），三条命令全绿；但 §5.6-F 的规则依据按所引 seq 不可验证（FR-M3-01）→ **不成立（证据层）**。
2. **模块化**：依赖单向未变（account-health 只 import db/platform；`dependency-direction.test` 8 例通过）；本轮仅删返回键，不涉跨层 → **成立**。
3. **禁止补丁套补丁**：三处删除均为删「返回层副本」，审计/事件仍由 `appendVoidedAudit`、`repo.commitHumanAction`、`record.plan` 单一实现承载；无覆写/旁路/兼容层 → **成立**。
4. **禁止给不存在的东西加判定**：独立重扫未发现**新增**零消费面（详见 §4-D）；三处删除正确；唯一问题是被保留的 `selected` 其依据写错（FR-M3-01），而 `formerNames`/`platformNames` 依据成立 → **部分不成立（同 FR-M3-01）**。
5. **修改空间**：3 文件 3 行删除、候选正文同步，改动面小；同一事实未新增重复表示 → **成立**。

## 4. 证据

### A. 候选完整性

- 字节 325945；SHA256 `398115083dcdb8d72db13633af9953eb3b3a39c35436d05ff4d7144031fd9e4d`；BOM=false；CRLF=0（全 LF）。

### B. §3 表 ↔ §4 块逐字节抽取（35/35，合计 195946 B）

抽取法：定位 `## §4`，按 `### <路径>` 取其后首个围栏行末字节至闭栏行首，写盘后复算 SHA256 与 §3 表逐行比。

```
OK  src/server/account-health/faults.js                    decl=4480  act=4480  sha=same
OK  src/server/account-health/human-actions.js             decl=5746  act=5746  sha=same
OK  src/server/account-health/probe-plan.js                decl=4752  act=4752  sha=same
OK  src/server/account-health/probe-runner.js              decl=6673  act=6673  sha=same
OK  src/server/account-health/probe-verdict.js             decl=2982  act=2982  sha=same
OK  src/server/account-health/repository.js                decl=6658  act=6658  sha=same
OK  src/server/account-health/routes.js                    decl=4315  act=4315  sha=same
OK  src/server/platform/http-get.js                        decl=2770  act=2770  sha=same
OK  src/server/platform/profile.js                         decl=2796  act=2796  sha=same
OK  src/server/platform/sessions.js                        decl=475   act=475   sha=same
OK  src/server/artist-panel/stream.js                      decl=1803  act=1803  sha=same
OK  src/server/http.js                                     decl=4153  act=4153  sha=same
OK  src/server/db/migrations/006_account_health_columns.sql decl=2347 act=2347  sha=same
OK  src/server/main.js                                     decl=2508  act=2508  sha=same
OK  src/server/artist-panel/query.js                       decl=3692  act=3692  sha=same
OK  src/server/artist-panel/routes.js                      decl=1504  act=1504  sha=same
OK  src/server/config.js                                   decl=1210  act=1210  sha=same
OK  src/web/shell/tokens.json                              decl=755   act=755   sha=same
OK  src/web/artist-panel/SourceButtons.vue                 decl=10550 act=10550 sha=same
OK  src/web/App.vue                                        decl=873   act=873   sha=same
OK  src/web/main.js                                        decl=1305  act=1305  sha=same
OK  playwright.config.js                                   decl=997   act=997   sha=same
OK  tests/unit/account-health/probe-plan.test.js           decl=6326  act=6326  sha=same
OK  tests/unit/account-health/probe-verdict.test.js        decl=10570 act=10570 sha=same
OK  tests/unit/account-health/faults.test.js               decl=7943  act=7943  sha=same
OK  tests/unit/account-health/human-actions.test.js        decl=9338  act=9338  sha=same
OK  tests/unit/account-health/dependency-direction.test.js decl=4742  act=4742  sha=same
OK  tests/unit/platform/egress-whitelist.test.js           decl=4156  act=4156  sha=same
OK  tests/unit/server/config.test.js                       decl=2482  act=2482  sha=same
OK  tests/integration/account-health/_fixture.js           decl=6903  act=6903  sha=same
OK  tests/integration/account-health/runner.test.js        decl=20300 act=20300 sha=same
OK  tests/integration/account-health/actions.test.js       decl=17287 act=17287 sha=same
OK  tests/integration/account-health/sse.test.js           decl=3652  act=3652  sha=same
OK  tests/e2e/account-buttons.spec.js                      decl=22593 act=22593 sha=same
OK  tests/e2e/fixtures/m3-env.js                           decl=6310  act=6310  sha=same
OK 35  BAD 0  TOTAL_BYTES 195946
```

### C. 相对上一轮：恰 3 行变、32 行不变

基线用 r12 一审报告附 A 的独立机比表（35 行 `decl=… act=… sha=same`）；r13 只改 `_fixture.js`（属下列 3 个之一），故「r12 的 32 个未变文件」与「r13 的 32 个未变文件」为同一集合。

```
r12 rows=35
CHANGED src/server/account-health/human-actions.js  r12=5768  now=5746
CHANGED src/server/account-health/probe-runner.js   r12=6695  now=6673
CHANGED tests/integration/account-health/_fixture.js r12=7061 now=6903
same=32  changed=3
```

字节级佐证（回填被删 token 后等于 r13 声明值）：
- `human-actions.js` 5746 + `, event: decided.event`（22 B）= 5768；
- `probe-runner.js` 6673 + `, audit: applied.audit`（22 B）= 6695；
- `_fixture.js` 6903 + `    artistId,\n`（14 B）= 6917。
三者与候选 §2.1/§3 声明的 r13 尺寸逐一相等，且三文件内无第二处增删（逐行读过，见 §4-E）。

### D. 三条命令（镜像内实跑）

```
# package.json 口径：node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
# tests 277
# pass 277
# fail 0
# skipped 0

# node node_modules/@playwright/test/cli.js test tests/e2e/account-buttons.spec.js
Running 20 tests using 1 worker
  20 passed (9.5s)

# node node_modules/@playwright/test/cli.js test tests/e2e/smoke.spec.js
Running 1 test using 1 worker
  1 passed (2.4s)
```

（`node node_modules/vite/bin/vite.js build` 84 modules，`built in 3.40s`，exit 0。）

### E. 三处删除的破坏性核查

1. `human-actions.js commitAction`：全语料调用方只有 `routes.js:39` 与 `human-actions.test.js:92/95/105`；`routes.js` 响应体字段为 `applied/reason/detail/state/version/nextDueAt`（第 63—70 行），**从不读 `.event`**；测试只读 `applied/reason/record/error/record.plan.anchorAt`。`decideAction` 仍返回 `event`（第 19/34 行），测试 `:34/:77/:84` 的 `d.event` 直调不受影响。→ 无破坏。
2. `probe-runner.js deliverResult`：作废分支返回 `{ voided: true, record }`（第 41 行）；`applyProbeResult(...).audit` 仍在 `:39` 被 `appendVoidedAudit` 消费，测试 `human-actions.test:64-69` 读 `a.audit`（来自 `applyProbeResult`，非 `deliverResult`）。全部 `deliverResult` 调用点只读 `.voided`/`.record`。→ 无破坏。
3. `_fixture.js seedAccount`：返回 `{ accountId, platform, accountUid, homepagePath }` 四字段（第 153—158 行）；本地 `artistId` 仍用于 `POST /api/accounts` 请求体（第 146 行）；全语料 `seedAccount` 结果接收者无 `.artistId` 读取（`artistId` 命中均为身份域/库域局部变量）。→ 无破坏。

### F. 三处保留的规则依据（去原件逐条核）

| seq | 规则ID | 原件文件 | 原文摘录 | 是否要求返回 |
|---:|---|---|---|---|
| 564 | GM-295 | GM_F01.json（index 28） | 「旧软件已有：悬停画师名显示所有曾用名及其他平台名；重构必须还原」 | **是**（`formerNames`/`platformNames`） |
| 26 | G-CAND-31 | G_CURRENT_EFFECTIVE_CLEAN.json（index 26） | 「保留…历史别名收集、改名记录及现有前端悬停展示能力…悬停仅显示已知其他名称」 | **是**（`formerNames`） |
| 507 | G-CAND-528 | G_CURRENT_EFFECTIVE_CLEAN.json（index 507） | 「完整真实名字按需可查看…原始姓名、稳定画师ID…保持真实值」 | 相关（名称可读，非曾用名字段） |
| 119 | G-CAND-126 | G_CURRENT_EFFECTIVE_CLEAN.json（index 119） | 「关闭后不应跳页或重置筛选/已勾选画师」 | 否（只约束行为） |
| 543 | GM-010 | GM_F01.json（index 7） | 「…勾选仅影响瀑布流展示，不限制后台抓取」 | 否（勾选语义） |
| 568 | GM-014 | GM_F02.json（index 4） | 「画师勾选只确定当前瀑布流显示哪些画师；不决定该画师后台是否抓取作品」 | 否（勾选语义） |
| 571 | GM-062 | GM_F02.json（index 7） | 「…初始勾选，身份未确认的保持待识别」 | 否（勾选语义） |
| **510** | **G-CAND-531** | G_CURRENT_EFFECTIVE_CLEAN.json（index 510） | 「同时明确标注“已选总数 N”和“当前筛选内已选 M”…已选总数来自本来已存在的完整真实勾选集合，筛选内已选数来自该集合与当前合法筛选画师集合的交集」 | **是**（`selected` 的数据来源；候选误写为 seq 531） |
| 531 | G-CAND-552 | G_CURRENT_EFFECTIVE_CLEAN.json（index 531） | 「SETTINGS-ADAPT-Q5=B：原版网站请求参数及Yande兼容开关不再作为用户设置…」 | **无关**（候选误引） |

### G. 第 4 项独立重扫（@babel/parser，镜像内既有依赖，未新增依赖）

| 表 | 方法 | 结果 |
|---|---|---|
| ① 导出面 | 解析 76 模块（src+tests+根配置，含 Vue `<script>`），按模块说明符解析具名 import/default | 35 文件 55 个导出面（50 具名 + 2 重导出 + 3 default）；唯一 0 import 消费 = `playwright.config.js` default（Playwright CLI 消费，与 §5.6-A 一致） |
| ② 函数内不可达 return | 遍历全部 BlockStatement，检测 Return/Throw 后仍有语句 | **0 处**（B24 的不可达尾部已删；`background()` 现 3 条 return：:148/:149/:150） |
| ③ tokens 叶子 | 解析 `tokens.json` 全叶，逐个在 `src` 全文核对读取 | **19 叶，全部有读取**（含 `stateBorderWidthPx`/`secondaryDotSizePx`/`dark.faultBackground`/`dark.identityBackground` 各 1 处；`accountButtons.dark.background` 已不存在） |
| ④ config 字段 | `loadConfig` 返回 6 字段在 `src` 的成员读取 | 6/6 有消费（`host`/`port`/`dbFile`/`dataDir`/`libraryRoot`/`staticRoot`）；无 `platformBaseUrl`/`listRecords`/`countEvents` |
| ⑤ 返回对象属性 | 枚举 35 文件全部 `return {…}`/`resolve({…})` 键（206 键），全语料成员读取 + 解构 + Vue 模板比对；对点名键做调用点逐一核对 | **新增零消费面 = 0**；已知零消费 3 键 = `listArtistPanel.selected`、`formerNames`、`platformNames`（全语料仅 `identity/routes.js:26` 的 `body?.selected` 为不同对象；`formerNames/platformNames` 仅 `hoverNames()` 结果被 `names.test.js` 读取）；三处已删键（`commitAction.event`、`deliverResult.audit`、`seedAccount.artistId`）归因 0 确认 |

补充核对：`m3Fixture` 8 字段经 `fx.*` 全部有读取（`fx.platform`/`fx.services`/`fx.db`/`fx.api`/`fx.published`/`fx.setNow`/`fx.START_MS`/`fx.identityRepo`）；`checkArchivedAccounts` 三键由 `runner.test:173-177` 消费。

### H. B16—B24 不回退（镜像内逐条核）

- B16：`config.js`/`account-health/repository.js` 无 `platformBaseUrl`/`listRecords`/`countEvents`（0 命中）。
- B17/B20：`human-actions.js` 无 `unknown_action`、动作判定只有 `action === 'disable'`（第 8 行）一处；normal 走显式 `return`（第 34 行），无落体返回。
- B18：`account-buttons.spec.js:132-142` 只断言 `borderTopWidth=2px`/`borderTopStyle=solid`/`borderTopColor`，焦点框注释为 PENDING，无焦点断言。
- B19：`http-get.js:9` 的 `setTimeout` 在 `:27` `res.text()` 之后才 `finally` 清理，超时覆盖正文读取；`:35` abort 归 `timeout`。
- B21：`http-get.js:67-69` `sameOrigin` 直比 origin，无 try/catch。
- B22：`tokens.json` 无 `spacing`/`sizes` 节点；`profile.js:22-23` `parseHomepageUrl` 保留 try/catch。
- B23：`m3-env.js:22` 仅 `export { profileReply, seedAccount };`（无 `call`）；`_fixture.js:161` `startServer` 无 `export`。
- B24：`SourceButtons.vue:147-151` 三条 return；`tokens.json` 无 `accountButtons.dark.background`。
- r13 六处删除保持：`fakePlatform` 返回面无 `clear()`；`m3Fixture` 返回 8 字段（db/identityRepo/services/platform/published/setNow/api/START_MS）。

### I. 正文越界

- PENDING 未被写成已决：`§5.3` seq 150「plan(4) PENDING 不填」、seq 154「PENDING 不填」、seq 158「PENDING 不填；平台主页/稳定标识细则随 §6.4-1 移交 B02」；seq 179 用例注释「键盘焦点框呈现 PENDING 不作验收」；seq 183 用例注释「暗底具体 Hex 原件未锁定，本批不指定」，断言只比亮度与两态差异。
- 移交项未被写成已实现：`§6.4-1` seq 144→B02 明写「本移交不写成『已实现』」；`§6.4-2` seq 184→M4 同。
- `[选择]` 计数 = **8**（全文正则计数，与 §2.3 自述一致）。
- 未自称 PASS：全文仅两处「本候选未宣布 PASS」，无「结论：PASS」自判。

### J. 仓库状态

```
git status --porcelain -- src tests   # 开工：空；收工：空
```

## 5. 结论

代码面（3 处删除、32 文件不动、实跑 277/20/1、B16—B24 不回退、无新增零消费面）**均成立**；唯一阻断在证据层：`selected` 的规则依据把 G-CAND-531 的 seq 写成 531（实为 510，seq 531 是无关的 G-CAND-552），并把只约束勾选语义的 543/568/571 写成「必须返回」。按本轮审单 B 条判 **FAIL**，修法为正文三处更正（不改代码）；更正后若 seq 510 不足以支撑行字段，再按审单删 `selected`。
