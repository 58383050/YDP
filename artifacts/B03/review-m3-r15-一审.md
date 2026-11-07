结论：FAIL

FIRST_REVIEW_FAIL

- 审核对象：`artifacts/B03/candidates/m03-plan.8674b24f.md`（候选层唯一 `m03-plan.*`，计数 1）
- 候选 SHA256（本席自算）：`8674b24f096ef72d446b1ccd88c7175438b90b0145782a70cc06fadce1f48c17`，332650 B，无 BOM，CRLF 计数 0
- 审核会话：本会话（一审席位，独立于作者会话；环境未提供会话 ID，以本文件与哈希绑定本轮结论）
- 审核方式：只读。新建镜像 `D:/tmp/b03r15-review-03`，脚本、哈希、行号、用例数全部本轮重算
- 结论来源声明：**本轮未读取任何历史审核镜像；结论由本次实跑与原件核对得出**（仅按派单允许读取 r14 一审报告文本；`D:/tmp` 下既有镜像目录只列过目录名，未读其内容、未复用其脚本）
- 仓库只写一处：本报告。`git status --porcelain -- src tests` 开工、收工均为空
- 未核验项：见 §8

---

## 1. 阻断

### FR-M3-01（证据层，残留）：`selected` 的基线行号区间不覆盖 `formerNames` / `platformNames`

- **文件:行**：候选第 6 行、第 11 行（r15 新写正文）；同一写法另见第 112、5382、5394 行（这三处区间仅挂在 `selected` 名下，事实成立）
- **现象**：候选写 `M2 基线既有字段（HEAD query.js:17—19 与 formerNames/platformNames 同批已在）`，把「17—19」与三字段并置；主控派单亦据此理解为「17—19 行确有 selected / formerNames / platformNames」。实测 `git show HEAD:src/server/artist-panel/query.js`：

  ```
  15	    return {
  16	      artistId: artist.id,
  17	      name: repo.currentName(artist.id),
  18	      status: artist.status,
  19	      selected: repo.isSelected(artist.id),
  20	      formerNames: names.formerNames,
  21	      platformNames: names.platformNames,
  22	      accounts,
  ```

  17—19 行只有 `name` / `status` / `selected`；`formerNames` 在第 20 行、`platformNames` 在第 21 行。三字段确在 M2 基线（实质判断成立），但所引区间只覆盖三字段中的一个，另两个字段在候选全文无行号锚点。
- **为什么算错而不是「宽松」**：本轮主题就是「`selected` 的依据更正」；主控读该句后形成的判断（17—19 含三字段）已被实测推翻，说明该引用确实误导了读者。这与 r14 一审 FR-M3-01 指出的「依据写错、写宽」是同一类缺陷，只是从 seq 号换成了行号。
- **违反第几项**：第 1 项「本批规则逐条落地且可验证」的可验证前提（引用须可核）＋ `AGENTS.md` §4「审核对原件」；不涉第 2—5 项（无代码、无新增面、无重复表示）。
- **判据出处**：`git show HEAD:src/server/artist-panel/query.js` 第 15—22 行（上引）；候选 §5.6-F 自述 `selected（:57）/ formerNames（:58）/ platformNames（:59）`（M3 版），与 HEAD 的 19/20/21 相差固定 38 行，可交叉验证。
- **修法边界**：只改正文引用，**零代码、零判定、零用例**。把第 6、11 行的 `HEAD query.js:17—19` 改为 `HEAD query.js:19（selected）/ 20—21（formerNames / platformNames）`（或统一写 `:19—21`）；第 112、5382、5394 行仅挂 `selected`，可保留 `:19`。改后 35 文件字节不变，三条命令无需重跑，只需文字复核。
- **明确不阻断的部分**（同一 FR 的其余要求已真修好，见 §3-A）：seq 531→510 更正成立；543/568/571/119 降级成立；未删字段、未改代码、未造假消费；全文无「seq 531 已选双计数」残留。

---

## 2. 非阻断（只登记，不阻断本轮；N02 建议下轮改表）

- **N01（口径冲突，正文层）**：候选 §6.1「第 4 项」末句仍写「不为「以后可能」保留无读者字段」，而 r15 处置恰恰是保留零读者的 `selected`（留给 B03-01 的行级读取方）。§6.1 是 r13 轮文字、r15 未同步。建议补一句「`selected` 保留系 M2 基线形状不变、非本批新增，其零消费已登记 §5.6-F」，否则五项自证与该处置自相矛盾。
- **N02（第 4 项边缘，建议改表）**：`src/server/account-health/human-actions.js:19`、`:34` 返回键 `hideButton`（`true`/`false`）**产品零消费**，全语料唯一读取为 `tests/unit/account-health/human-actions.test.js:30`（`assert.equal(d.hideButton, true)`）；按钮实际隐藏机制是 `state === 'disabled'`（`SourceButtons.vue:110` `visibleAccounts` 过滤），故 `hideButton` 与 `state` 属同一事实的第二处表示（第 5 项）且无产品调用方（第 4 项）。§5.6-F 未逐键登记该键（落入「其余归因 0 键 92 个」的「有间接消费通道」桶，但它没有间接通道）。**不阻断**：本批未新增该键、r15 零代码改动、测试读取按本项目既有口径算消费方；请主控裁定是否在后续批次收窄，或在 §5.6-F 补登该键。
- **N03（历史遗留，非 r15 引入）**：§2.3 写「S1—S14 与 r2—r7 候选一致（原文见 r6 候选 §2.3，不复述）」，而 r6 候选早已从候选层删除，14 条 `[选择]` 原文在仓库内已不可复核。本轮 `[选择]` 计数仍为 8（见 §3-D），零新增，故不影响本轮判定。
- **N04（不可直接复核，已交叉佐证）**：「35 文件字节与 r13b 完全一致」无法直接复核（r13b 候选已删）。本席用两条独立证据佐证：① §3 表 35 行字节 + SHA256 与 §4 抽块 35/35 全等（合计 195946 B）；② r14 一审报告内独立机比表 35 行 `decl=act` 全等、`TOTAL_BYTES 195946`。结论可信，建议下轮在候选内附 r13b 的 35 行哈希快照以免再靠外部报告。
- **N05（一致性瑕疵）**：§5.3 的 seq 155 行备注为空，而 §2.4-6 的 PENDING 清单含 155。PENDING 未被写成已决（无越界），仅两处标注不一致。

---

## 3. 逐项核对（A/B/C/D）

### 3-A 上轮 FR-M3-01 是否真修好

**① seq 510 / 531 原文（`ledger/rules.jsonl`，seq 即行序，共 1121 行）**

```
seq 510  id=G-CAND-531  file=G_CURRENT_EFFECTIVE_CLEAN.json  index=510
  choice: A / F17_LIST_05_SHOW_SELECTED_TOTAL_AND_SELECTED_IN_ACTIVE_FILTER
  rule[0]: 【用户明确选择A／F17-LIST-05-Q1】仅新版F17 500px画师列表的已勾选画师数量提示：……
           ／同时明确标注“已选总数 N”和“当前筛选内已选 M”；……
           ／已选总数来自本来已存在的完整真实勾选集合，筛选内已选数来自该集合与当前合法筛选画师集合的交集；
           ／在本示例中总数48、当前筛选内7纯属演示，不得写死或伪造数值。

seq 531  id=G-CAND-552  file=G_CURRENT_EFFECTIVE_CLEAN.json  index=531
  choice: SETTINGS-ADAPT-Q5=B__NETWORK_COMPATIBILITY_OPTIONS_OWNED_BY_FORMAL_NETWORK_SOURCE_ADAPTERS
  topic: SETTINGS-ADAPT-Q5=B：原版网站请求参数及Yande兼容开关不再作为用户设置，统一由正式网络与来源适配模块管理
```

判定：seq 510 确为 `G-CAND-531`（已选总数 / 当前筛选内已选），seq 531 确为 `G-CAND-552`（原网站设置/网络兼容，与勾选无关）。**候选本轮写 510、并把 531 明写为 G-CAND-552，正确。**

**② 543 / 568 / 571 / 119 是否只约束勾选语义与 UI 行为**

```
seq 543  GM-010  「同一已勾选画师发现并可靠绑定新的平台账号后，自动纳入既定抓取范围；勾选仅影响瀑布流展示，不限制后台抓取。」
seq 568  GM-014  「画师勾选只确定当前瀑布流显示哪些画师；不决定该画师后台是否抓取作品。」（choice: 待核对）
seq 571  GM-062  「用户在1an下建立新画师文件夹后软件可发现并收录；初始勾选，身份未确认的保持待识别。」
seq 119  G-CAND-126（F17 UI-04-SIDEBAR-01=B）「……关闭后不应跳页或重置筛选/已勾选画师。……」
```

四条均为勾选语义/侧栏行为约束，**无一条要求 `listArtistPanel` 行对象返回 `selected`**。候选现表述为「仅勾选语义依据、不构成返回要求」。全文 `必须返回` 仅 3 处：第 6 行（复述旧错）、第 5383 行与第 5394 行（均指 `formerNames`/`platformNames` 依 seq 564/26/507）。**无残留「必须返回」挂在 119/543/568/571 上，成立。**

**③ 三字段是否在 M2 基线**

`git show HEAD:src/server/artist-panel/query.js` 第 15—22 行原文见 §1 引。三字段确在基线（19/20/21），M3 版在 57/58/59，键集合与顺序与 M2 完全一致（`artistId/name/status/selected/formerNames/platformNames/accounts/pendingArchive`），**形状未变**。行号引用错误见 §1。

**④ 处置是否为「不删字段、不改代码」，且未造假消费**

- 代码零改动：35 文件字节与 §3 表 35/35 全等、合计 195946 B；`query.js` 3692 B / `8846a59a…`，与 r14 机比表同值。
- 无造假消费：全语料对行对象 `selected` 的读取为 **0**；唯一同名命中 `src/server/identity/routes.js:26` 的 `body?.selected`（POST 请求体，不同对象）。`formerNames`/`platformNames` 的唯一同名命中为 `tests/integration/identity/names.test.js:167/171/172` 的 `hoverNames(repo,a).formerNames|platformNames`（`hoverNames` 返回对象，非面板行）。**未新增任何代码或断言去制造读者。**

**⑤ 全文「seq 531」残留重扫**：含 `531` 的行共 9 处，除 1 处哈希串外全部是本轮更正文字（第 6/11/112/5382/5394/5505 行），语义均为「531 是 G-CAND-552、与勾选无关」。**无「seq 531 已选双计数」类残留。**

### 3-B 第 4 项独立重扫（五张表，自写脚本，@babel/parser 7.29.12，未新增依赖）

镜像内 74 个模块（src+tests）+2 个根配置 = 76 模块解析成功，0 解析失败。

| 表 | 口径 | 本席结果 | 与候选 §5.6 对照 |
|---|---|---|---|
| ① 导出面 | 35 文件全部具名声明 / `export {}` / 重导出 / default + 全语料 import 解析 | **55 个导出面**（52 具名 + 3 default：SourceButtons.vue、App.vue、playwright.config.js），**importers=0 的 0 个** | 一致（候选 50 具名声明 + 2 重导出 + 3 default = 55） |
| ② 不可达 return | 35 文件全部 BlockStatement 内「return/throw 之后仍有语句」 | **0 处**；`SourceButtons.vue:147-151 background()` 三条 return（:148/:149/:150）无尾部不可达 | 一致（B24 删后形态） |
| ③ tokens 叶子 | 19 叶逐叶找 src 读取方 | **19 叶全部 ≥1 读取方**（theme.js `palette.*` 经 `tokens.colors.light/dark`；SourceButtons `C.*`/`AB.*`）；0 零读 | 一致（19 叶） |
| ④ config 字段 | `loadConfig` 返回 6 字段（host/port/dataDir/dbFile/libraryRoot/staticRoot）逐字段找读取方 | **6/6 有读取方**（dataDir 为 `:31`/`:32` 派生输入 + config.test）；无 `platformBaseUrl` | 一致（B 表 6 个） |
| ⑤ 返回对象属性 | 35 文件全部 `return {}` / 箭头对象体 / `resolve({})` 逐键对全语料成员读 + 解构 | **69 个返回对象 / 252 键 / 11 spread**；名字级零读 10 键（全在 `SourceButtons.vue`：6 个 CSS 变量名 `--sb-*`、`label`/`secondary`/`tooltip`/`issues`），逐一核实均由 `<template>` 或 `<style>` 的 `var()` 消费 → **非零消费** | 候选为 60 对象/215 键/10 spread（口径略窄，未含箭头对象体与部分 resolve）；**结论方向一致** |

**独立重扫结论：未发现候选漏报的零消费面（漏报数 = 0）。** 3 个已知零消费行字段（`selected`/`formerNames`/`platformNames`）与候选 §5.6-F 一致，且候选已登记处置。另发现 1 个**产品零消费、仅测试读取**的键 `hideButton`（见 N02），不构成「漏报零消费面」，按派单「误报/边缘 = 至少非阻断并要求改表」处理。

### 3-C 不得回退（逐项实测）

| 项 | 核对点 | 实测 |
|---|---|---|
| B16 | `config.js` 无 `platformBaseUrl`；`repository.js` 无 `listRecords`/`countEvents` | 两处 grep 均 0 命中 ✔ |
| B17/B20 | `human-actions.js` 无 `unknown_action`；动作枚举唯一；normal 显式 return | 仅 `:8 if (action === 'disable')` 一处分支；`:25`/`:34` 两条显式 return；非法动作唯一判定在 `routes.js:33 invalid_action` ✔ |
| B18 | seq179 用例只断言 2px/solid/状态色 | `spec.js:132-142`：仅 `borderTopWidth==='2px'`、`borderTopStyle==='solid'`、`borderTopColor` 两值；无焦点断言 ✔ |
| B19 | `http-get` 超时覆盖正文读取 | `:9` timer 在 `:27 res.text()` 之外；`:28-38` abort 打断正文 → `errorKind='timeout'` ✔ |
| B21 | `sameOrigin` 无 try/catch | `:67-69` 直比 `new URL(a).origin === new URL(b).origin` ✔ |
| B22 | tokens 无 `spacing.unitPx`/`sizes.panelWidthPx`；`profile.js parseHomepageUrl` 保留 try/catch | tokens 19 叶无该两节点；`profile.js:23-32` try/catch→null 在 ✔ |
| B23 | `m3-env.js` 无 `call` 导出；`_fixture.js startServer` 无 export | `m3-env.js:22 export { profileReply, seedAccount };`；`_fixture.js:161 function startServer(...)`（无 export）✔ |
| B24 | `background()` 三条 return；无 `accountButtons.dark.background` 叶子 | `:148/:149/:150` 三条 return；tokens `accountButtons.dark` 仅 `faultBackground`/`identityBackground` ✔ |
| r13 六删 | `fakePlatform` 无 `clear()`；`m3Fixture` 返回 8 字段 | `_fixture.js:77-83` 返回 `{baseUrl, requests, set}`；`:127-136` 返回 8 字段（db/identityRepo/services/platform/published/setNow/api/START_MS）✔ |
| r13b 三删 | `seedAccount.artistId`、`commitAction.event`、`deliverResult.audit` | `_fixture.js:153-158` 返回 4 键无 artistId；`human-actions.js:41/:45/:47` 返回无 `event`；`probe-runner.js` 作废分支返回 2 键（`voided`/`record`）✔；277 用例全绿，无破坏 |

### 3-D 正文越界

- **PENDING 未写成已决**：§2.4-6 列 150、151 部分、154、155、158、179 焦点、180、183；§5.3 对应行备注为「PENDING 不填」（150/154/158）、「键盘焦点框呈现 PENDING 不作验收」（179）；seq 183 用例注释「暗底具体 Hex 原件未锁定，本批不指定」，断言只比亮度与两态底色不同（`spec.js:210-213`）✔
- **移交未写成已实现**：§5.3 seq 144 备注「左键主页部分**已登记移交**（§6.4-1，不得写成已实现）」；seq 184 备注「详细记录进既有 F13 处理入口部分**批内移交 M4**（§6.4-2，不得写成已实现）」；§6.4-1/§6.4-2 三列表齐全，末句均写「本移交不写成「已实现」」✔
- **`[选择]` 计数**：全文 `[选择]` 标记 **8 处**（第 102、226、228 行为标题/说明，第 515、1137、1142、2037、2040 行为代码注释），与 r13b 相同，零新增 ✔
- **未自称 PASS**：首部第 2 行「**本候选未宣布 PASS**」，§6.1 第 1 项末句「**本候选未宣布 PASS。**」；全文无 PASS 结论 ✔

---

## 4. 实跑证据（三条命令末段，镜像 `D:/tmp/b03r15-review-03`，node v24.21.0）

镜像构建方式：`git ls-files` 复制 459 个跟踪文件（未复制仓库 `dist/`，镜像内 `Test-Path dist` 开工为 False）→ §4 抽块写入 35 文件 → `node node_modules/vite/bin/vite.js build`（`✓ 84 modules transformed` / `✓ built in 3.78s`，exit 0，产物 `index-Ii6HrSVy.css` 704061 B / `index-D9Y0z2_l.js` 103612 B，与候选 §5.5-㊸ 声明的两个哈希名同值）。

**① `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"`**

```
ℹ tests 277
ℹ suites 0
ℹ pass 277
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 3779.2842
exit=0
```

**② `node node_modules/@playwright/test/cli.js test tests/e2e/account-buttons.spec.js --reporter=list`**

```
  ok  6 [chromium] › tests\e2e\account-buttons.spec.js:132:1 › 179 状态边框固定 2px、solid、对应状态色；键盘焦点框呈现 PENDING 不作验收（G-CAND-187） (323ms)
  ok 10 [chromium] › tests\e2e\account-buttons.spec.js:199:1 › 183 深色主题低饱和暗底且保留主色/2px 边框/对应色文字（G-CAND-191） (348ms)
  20 passed (10.9s)
exit=0
```

**③ `node node_modules/@playwright/test/cli.js test tests/e2e/smoke.spec.js --reporter=list`**

```
Running 1 test using 1 worker
  ok 1 [chromium] › tests\e2e\smoke.spec.js:3:1 › m0-smoke-empty-shell (439ms)
  1 passed (2.7s)
exit=0
```

三条计数与候选 §5.1/§5.5-㊵—㊸ 一致（277/20/1）。

---

## 5. 35 文件字节比对（§3 表 vs §4 抽块，逐字节）

抽块法：从 §4 各 `### <路径>` 后的围栏行末起、到闭栏行首的 ``` 之前，按 UTF-8 取原始字节（LF、无 BOM）。结果 **35/35 一致，合计 195946 B**（脚本 `_rev/extract.mjs`，输出 `_rev/out-extract.txt`）。摘录：

```
OK  # 1 src/server/account-health/faults.js bytes=4480/4480 sha=2c6d4e3a3b9d9dfc/2c6d4e3a3b9d9dfc
OK  # 2 src/server/account-health/human-actions.js bytes=5746/5746 sha=03da2da754869091/03da2da754869091
OK  # 4 src/server/account-health/probe-runner.js bytes=6673/6673 sha=94829b1fe419b538/94829b1fe419b538
OK  #15 src/server/artist-panel/query.js bytes=3692/3692 sha=8846a59a5cb369c4/8846a59a5cb369c4
OK  #18 src/web/shell/tokens.json bytes=755/755 sha=e0ec7276a73b31cf/e0ec7276a73b31cf
OK  #19 src/web/artist-panel/SourceButtons.vue bytes=10550/10550 sha=204d025f0bf4260a/204d025f0bf4260a
OK  #30 tests/integration/account-health/_fixture.js bytes=6903/6903 sha=810de23ce58c1d66/810de23ce58c1d66
OK  #35 tests/e2e/fixtures/m3-env.js bytes=6310/6310 sha=58fc13e94192a9bd/58fc13e94192a9bd
--- match 35/35 bad=0 totalBlockBytes=195946
blocks not in §3 table = 0
```

（全 35 行明细见 `_rev/out-extract.txt`；`§3 rows = 35`，无表外块。）

---

## 6. 五项逐条结论

1. **功能完整**：42 seq 逐行登记于 §5.3（144—184 共 41 行 + 560 共 42 行），11 条 UI 行均有真实记录驱动的 E2E；实跑 277/20/1 全绿。**成立**（唯一缺陷是本报告 §1 的证据行号，属可验证性，不改变规则落地结论）。
2. **模块化**：依赖单向未变（`query.js` 只 import `identity/names.js`，health 经注入参数 `health` 进入，不 import 上层域）；`http-get.js` 仍唯一出网点（egress 守卫绿）；领域可脱离 UI 测试（`node --test` 不含 Vue/DOM，3.78s 全绿）。**成立**。
3. **禁止补丁套补丁**：本轮零代码改动，不存在新补丁；既有唯一实现面复核无第二实现（动作合法枚举唯一在 `routes.js:33`；`normal` 语义唯一在 `human-actions.js`；`parseHomepageUrl` 唯一反解点；`appendVoidedAudit` 唯一审计落库）。**成立**。
4. **禁止给不存在的东西加判定/校验**：本轮无新增判定；独立重扫五张表，**未发现漏报的零消费面**（0 处）；三处 r13b 删除维持、无孤儿；`hideButton` 为既有产品零消费键（仅测试读取），登记 N02，非本批新增。**成立（带 N02 登记）**。
5. **必须留下良好的修改空间**：r15 仅正文，零代码；`selected` 保留为 M2 既有行形状，删除会牵动 M2 已收口面，保留的改动成本最低。**成立**（§6.1 第 4 项文字与该处置口径冲突，见 N01）。

按五项并列判据：1、3、4、5 成立，2 成立；阻断项属证据引用错误（第 1 项的可验证前提），故本轮判 **FAIL**，修法为纯正文行号更正，不需改代码、不需重跑三条命令。

---

## 7. 本席自建产物（镜像内，供复核，未入库）

- `D:/tmp/b03r15-review-03/_rev/extract.mjs` → `out-extract.txt`（§4 抽块 + 35/35 比对）
- `_rev/scan.mjs` → `out-scan.txt`（导出面 / 返回对象键）
- `_rev/retprops.mjs` → `out-retprops.txt`（返回对象属性消费表，69 对象/252 键/11 spread）
- `_rev/t234.mjs` → `out-t234.txt`（不可达 return / tokens 19 叶 / config 6 字段）
- `_rev/rules.mjs` → `out-rules.txt`（`rules.jsonl` 指定 seq 原文）
- `_rev/out-test.txt`、`out-e2e-account.txt`、`out-e2e-smoke.txt`、`out-build.txt`（三条命令与构建原文）
- `_rev/files35.txt`（§3 表 35 路径）

以上脚本均为本轮新写，未读取、未复用任何历史镜像脚本与结论。

## 8. 未核验项

1. 「35 文件与 r13b 候选逐字节一致」无法直接复核（r13b 候选已从候选层删除）；已用 §3 表 + §4 抽块 + r14 一审独立字节表三方交叉，结论可信但非直接证据（N04）。
2. §2.3 的 S1—S14 `[选择]` 原文指向已删除的 r6 候选，无法逐条复核其理由与替代方案（N03）；本轮只核了「计数仍 8、零新增」。
3. 候选 §5.6-F 的「归因 0 键 98 个」为本席口径（名字级）无法复现的数字（对象级归因需与作者同口径追踪变量来源）；本席改以「零读键逐个核实」替代，结论为无漏报，但 98 这个数字本身未复现。
4. 运行日志文件 `D:/tmp/b03r7-exec-k1/r15-*.log` 未读取（作者镜像，不属本轮只读范围）；三条命令由本席在自建镜像实跑复现，计数一致。
