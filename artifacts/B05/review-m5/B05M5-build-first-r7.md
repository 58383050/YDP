# B05 M5 施工 · 一审增量 r7

- 审核对象：`artifacts/B05/review-m5/B05M5-build-first-r6.md`（`FAIL 1`：N-01a／N-01b 未关闭）
  与本轮整改 `artifacts/B05/m5/build/report-r6d.md`。
- 本轮改动面：恢复 `tests/e2e/waterfall/1068-keep-position.spec.js`、新增
  `artifacts/B05/m5/build/run-e2e-1068.ps1`、改 `tests/unit/web/1068-selection-wiring.test.js:2-4` 注释分工。
- 方式：产品仓只读取证；e2e 脚本按派单要求在仓内跑（`vite build` 写 `dist/web`，`dist/` 已在
  `.gitignore:15`，产品 `src/`、`tests/` 零改动）。变异实验全部在仓外副本
  `D:\tmp\r275-b05m5r7a`（`src/`＋`tests/`＋`dist/`＋`package.json`＋`vite.config.js`＋
  `playwright.config.js`＋`artifacts/B05/m5` 夹具，`node_modules` 为目录联接）上做。
- 唯一交付物：本文件。未提交、未改产品源码。

## §1 结论

**B05M5_BUILD_REVIEW: FAIL 2**

- **N-01a 未关闭（阻断）**：页面调用点已真正被钉住（变异必红），但被声称钉住的「事件 → 会话」这一段
  仍无任何红态证据——把 `src/web/main.js:97` 的 SSE 监听改成空函数后，该 e2e 仍 `ok=1`、全量单测仍
  `0 fail`。派单要求的「事件 → 会话 → 页面」三段里只覆盖了后两段，且 spec／单测注释把它写成三段全钉。
- **N-01b 关闭**。
- **N-02 新阻断**：恢复的 e2e 把 `reordered=false` 的完成事实断言为「保住 600」，与本批 1068 义务行
  （`m5-plan.md:40`／`:909`「整轮完成（含 reordered=false）一律刷新重锚／一律走不保位例外」）及
  RUN-02／GM-319 原件相反。这不是测试写法问题：产品实现（`waterfall-model.js:33-34`）就是
  `false → 'keep'`，e2e 是真实链上跑出来的绿。

## §2 两条逐条关闭表

| 编号 | 判定 | 依据（文件:行／命令＋实际输出） |
|---|---|---|
| **N-01a**（阻断）｜1068 的「事件 → 会话 → 页面」装配链须有会变红的证据 | **未关闭** | ① 实跑绿且稳定：`run-e2e-1068.ps1` 连跑两次均 `ok=1 not ok=0`（§4 R1／R2，间隔不超过一次构建，未插入其它操作）。② 页面段可红：仓外副本把 `tests/e2e/waterfall/1068-keep-position.spec.js` 对 `WaterfallPage.vue:288` 的 `if (false && applied && …)` 变异后重建（bundle `index-DLyGhzzO.js`），脚本 `ok=0 not ok=0`、`SCRIPT_EXIT=1`；去掉 15199 webServer 的副本配置直跑得完整红行 `Error: 整轮重排完成必须回顶（GM-319）／Expected: 0／Received: 600／> 82`（§4 M1）。③ **事件段不可红**：副本把 `src/web/main.js:97` 整行替换为 `'waterfall-changed': () => {}` 后重建（bundle `index-CfmAuQwx.js`），同一 spec 仍 `ok=1 not ok=0`（§4 M3）——而 `similarity-session.js:222-229` 的 `start()` 明确「只订约、不代为轮询」，生产里完成事实只能经这一行进入会话，删掉即断。④ **勾选通知段也不可红**：副本删 `src/web/main.js:69` 的 `if (changed) selectionSubscribers();` 后，`node --test` `tests 1082 / pass 1081 / fail 0 / skipped 1`、e2e 仍 `ok=1 not ok=0`（§4 M2）。⑤ 但 `tests/e2e/waterfall/1068-keep-position.spec.js:2-4` 写「把两段接线一起钉住：main.js 的 waterfall-changed → similaritySession.handleWaterfallEvent、页面 subscribeApplied → …」，与 ③ 实测相反；`tests/unit/web/1068-selection-wiring.test.js:4` 同样把「事件→会话→页面」整段记在该 e2e 名下。按最高要求 1「可运行证据」的口径，证据只覆盖 2/3 段却声明 3/3，不能算链已闭合。⑥ 对 ③ 的义务判定：1068-01（RUN-02）要求的是「相关整轮真正结束后统一全流重排且不保护观看/滚动位置；普通非该事件后台更新仍保位」，完成事实的**消费入口**属该义务的前置；故 ③ 是 1068 装配链缺口，阻断。对 ④ 的判定：`勾选变化 → 通知会话` 是 683「补取」的推进机制（`similarity-session.js:206-219`）与 GM-081「手动改勾选回顶」面，RUN-02／GM-300 原文均不直接要求「勾选变化」本身，故**不单独构成 1068-01 义务缺失**，但 `'1068 勾选变化真的影响补取'` 这条用例名在生产链上未获证，记账时不得当作 1068 的补取证据 |
| **N-01b**（阻断，随 N-01a 判）｜`:2-4` 须改成三处分工且不指向已删路径 | **关闭** | 现文为「本文件钉会话函数语义（范围取自活勾选、零订阅不提交、补取每轮恰一次）／纯函数语义见 `tests/unit/web/1068-keep-position.test.js`（`refreshPositionOf` 各态）／页面调用点与「事件→会话→页面」装配见 `tests/e2e/waterfall/1068-keep-position.spec.js`」；两处所指路径 `Test-Path` 均 True，已无「已删 `.spec.js`」的失效指针。三处分工成立。唯第三句对「事件→会话」的覆盖面仍属 N-01a ⑤ 所述失实，随 N-01a 一并关闭，不另计 |

计数：1 关闭（N-01b）／1 未关闭（N-01a，阻断）。

## §3 新问题

### N-02（阻断）｜1068 的位置语义与本批义务行相反，本轮 e2e 把相反行为固化成绿条件

**原件**（`DOMAIN_LOCKED.json` RUN-02）：

> 仅相关整轮相似度真正结束后，统一全流重排且不保护观看/滚动位置；若确实重排与检索完成合并为一条通知，
> 否则仅完成通知；普通非该事件后台更新仍保位；部分成功先发布不得宣称检索整轮完成。

> GM-319：整轮真正完成时按相似簇和既定排序对整个画师瀑布流统一重排，明确不保持当前滚动/观看锚点；
> 确实重排才提示已重排，通知规则见GM-320。

原件把「保位」只留给「普通**非该事件**后台更新」；`reordered` 只出现在**通知**分支（「若确实重排…否则仅完成通知」），
没有被授权去改位置分支。

**本批义务行**（两份记录同一句，非审核席自造）：

- `artifacts/B05/m5-plan.md:40`：`1068 | RUN-02（3 段） | … 整轮完成（含 reordered=false）一律刷新重锚`;
- `artifacts/B05/m5-plan.md:909`：`整轮 similarity-complete（含 reordered=false）一律走不保位例外`;
- 二审全量 `artifacts/B05/review-m5/B05M5-build-second-r1.md:41`：`1068 … 仅相关整轮终态全流重排且不保位`；
- 方案一审 `B05M5-part01-first-r2.md` §F-07 已把「`reordered=false` 不刷新」列为缺陷闭合，并写明
  `reordered 只决定唯一通知的文本…不以 reordered 决定是否回顶`。

**实际实现与证据**：

| 位置 | 现状 | 与本批义务 |
|---|---|---|
| `src/web/waterfall/waterfall-model.js:30-34` | `return detail?.reordered === true ? 'top' : 'keep';`，注释把「完成但未重排→保位」记到 GM-051/GM-250、RUN-02 名下 | 原件无此分支，RUN-02 的「保位」限定于「非该事件」 |
| `src/web/waterfall/WaterfallPage.vue:288` | 只有 `applied && refreshPositionOf(detail) === 'top'` 才 `scrollTo(0,0)` | 完成但未换序时不回顶 |
| `tests/e2e/waterfall/1068-keep-position.spec.js:73-78` | 触发 `reordered:false` 后断言 `scrollY === 600`，文案「非重排完成必须保位（GM-051/GM-250、RUN-02）」 | 该断言就是 N-02 的反面；e2e `ok=1` 即证产品真的保位 |
| `tests/unit/waterfall/688-refresh-position.test.js:11-13`、`tests/unit/web/1068-keep-position.test.js:12-14` | 各自断言 `{ reordered:false } → 'keep'`，文件头同样把保位归给 GM-051/250、RUN-02 | 同一事实在两处单测＋一处 e2e 重复表示（最高要求 5 候选信号） |

**结论**：1068-01 的已交付证据目前证明的是「完成但未换序 → 保位」，与本批义务行及原件相反。按最高要求 1／3，
这不是「证据不足」而是「证据反证」；恢复的 e2e 若按此语义进 gate，会把错误行为锁死，后续改正必先改红该 spec。

**修法指向**（不指定实现细节）：完成事实（相关整轮真正结束）一律执行不保位刷新，`reordered` 只驱动 B08 通知文本；
同时把 `waterfall-model.js:30-34` 的归属注释、两处单测断言与 spec:78 的文案改到同一权威口径。若认为该口径需改，
须由用户裁决并同步改 `m5-plan.md:40/909` 与 fill 记账，**不得**以「原件没说」为由保留现分支——原件说的是
「普通非该事件后台更新仍保位」，恰是现分支越界处。

## §4 gate 实测

产品仓（Windows PowerShell，UTF-8 控制台）：

| 检查 | 命令 | 实际输出 |
|---|---|---|
| **R1 e2e 首跑** | `powershell -ExecutionPolicy Bypass -File artifacts/B05/m5/build/run-e2e-1068.ps1` | `✓ built in 16.85s`／`=== vite exit: 0 ===`／`Running 1 test using 1 worker`／`ok 1 [chromium] › tests\e2e\waterfall\1068-keep-position.spec.js:34:1 › 1068 非重排完成保位、整轮重排完成回顶（真实装配链，删掉接线即红） (685ms)`／`=== summary: ok=1 not ok=0 ===`（退出码 0） |
| **R2 连跑第二次** | 同上，紧接着 | `✓ built in 16.80s`／`ok 1 … (687ms)`／`=== summary: ok=1 not ok=0 ===`（退出码 0）→ 两次全 `ok=1 / not ok=0`，**稳定** |
| **M0 副本基线** | 副本 `run-e2e-1068.ps1` | `✓ built in 16.25s`／`ok 1 … (633ms)`／`ok=1 not ok=0` |
| **M1 页面死分支** | 副本 `WaterfallPage.vue:288` → `if (false && applied && …)`，脚本重建后跑 | `✓ built in 16.55s`（bundle `index-DLyGhzzO.js`）／`x 1 … (689ms)`／`=== summary: ok=0 not ok=0 ===`／`SCRIPT_EXIT=1`。脚本只认 `ok/not ok` 行，故无断言正文；同副本用无 webServer 的配置直跑（同一变异包）得：`Error: 整轮重排完成必须回顶（GM-319）`／`Expected: 0`／`Received: 600`／`> 82 \| expect(await page.evaluate(() => window.scrollY), '整轮重排完成必须回顶（GM-319）').toBe(0);`／`1 failed`（exit 1） |
| **M2 删勾选通知** | 副本删 `src/web/main.js:69` `if (changed) selectionSubscribers();` → `node --test` ＋ 脚本 | `tests 1082 / pass 1081 / fail 0 / cancelled 0 / skipped 1 / todo 0 / duration_ms 21876.9`（0 fail）；e2e `✓ built 16.67s`（bundle `index-_FCnQNRr.js`）／`ok 1 … (691ms)`／`ok=1 not ok=0` → **全绿，勾选通知无覆盖** |
| **M3 断 SSE→会话** | 副本 `src/web/main.js:97` → `'waterfall-changed': () => {}` → 脚本 | `✓ built in 16.04s`（bundle `index-CfmAuQwx.js`）／`ok 1 … (714ms)`／`ok=1 not ok=0` → **全绿，事件→会话段无覆盖** |
| 本批三用例文件 | `node --test tests/unit/web/1068-selection-wiring.test.js tests/unit/web/1068-keep-position.test.js tests/unit/waterfall/688-refresh-position.test.js` | `tests 9 / pass 9 / fail 0`（含 `1068 勾选变化真的影响补取…`、`1068 非重排完成保位…`） |
| 全量用例 | `node --test` | `tests 1173`／`suites 0`／`pass 1172`／`fail 0`／`cancelled 0`／`skipped 1`／`todo 0`／`duration_ms 24343.691` |
| 单文件体积（钩子扩展名） | `Get-ChildItem src,tests -Recurse -File` ＋ 扩展名过滤 `>20000` | `CODE_COUNT=0` |
| 批次计划 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7`（exit 0） |
| 排期覆盖 | `node tools/verify-schedule.mjs` | `PASS S4 覆盖完整 — 漏 0 条；多 0 条`／`PASS S5 批次表与项数`／`PASS S6 后发需求对应 — 19 条`／`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`（exit 0） |
| 批次对照表 | `node tools/verify-batch-table.mjs B05` | `PASS T5 状态与证据`／`PASS T6 fill 键集合 — 123 键全部命中`／`PASS T7 fill 行对齐 — 已填行 id 全部对齐`／`统计：未实现 41 / 已实现 66 / 待依赖 15 /（待填）30 / 不涉及 1`／`PASS BATCH-TABLE B05`（exit 0） |
| 零读者 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1100`（exit 0） |

gate 全绿**不改变** §1：M2／M3 证明的正是「删掉生产接线，gate 依然全绿」；且 N-02 的相反断言本身就在绿的 e2e 里。

## §5 观察项

- **O-01｜`run-e2e-1068.ps1` 对红态不识别，红跑要空等 4 分钟且不打印失败正文**：脚本只统计 `^\s*ok \d+`／
  `^\s*not ok \d+`，而 Playwright list reporter 的失败行是 `x 1 [chromium] …`（本轮 M1 实测），于是
  `ok=0 / not ok=0`、不打印 `e2e.err.log`，末尾只余 `summary`。建议把 `x`／`✘` 也计入失败并在杀进程前落盘
  失败块；否则将来「红」和「没跑起来」在摘要上同形（退出码仍为 1，故未误放行）。
- **O-02｜r6d 报告的两处口径与实测不一致**：§四写 `node --test` `tests 1082 / pass 1081`，实测裸
  `node --test` 为 `1173 / 1172`；1082 是 `npm test` 的 `tests/unit/**/*.test.js`＋`tests/integration/**/*.test.js`
  口径（本轮在同仓实测亦为 1082）。引用 gate 时必须带命令，不能只写数字。
- **O-03｜r6d §一 的行号偏移**：`reordered:false` 的触发在 spec `:73`、保位断言在 `:78`、回顶断言在
  `:82`；报告把 `:73` 当作断言、`:82` 当作触发。不影响事实，但回填记账时以文件为准。
- **O-04｜同一事实三处重复表示（最高要求 5 候选信号）**：`false → keep` 同时写在
  `688-refresh-position.test.js:11-13`、`1068-keep-position.test.js:12-14` 与 spec `:73-78`；N-02 定稿后
  三处须一次性改到同一口径，避免再出现「一处改、两处留」。
- **O-05｜证据注入绕过 SSE**：spec `:60-64` 经 `#app.__vue__.$similarity.handleWaterfallEvent(...)` 直接调会话，
  与真实「SSE `waterfall-changed` → main.js:97」路径不同形；这是 M3 能全绿的直接原因。若改走真实 SSE
  （fixture 的 `stream` 已可发布），M3 会自然变红，N-01a 与 O-08（沿 r6 的「夹具与生产装配不同形」）可一并消。
- **O-06｜完成事实仍由 spec 直写库列**：spec `:26-30` 用 `UPDATE similarity_round SET reordered = ?` 摆事实；
  虽然写的是 runner 的同一列、读面仍走 `GET /api/waterfall/similarity/round`，但属测试侧直写产品表，
  记账时应注明是「事实摆放」而非生产写者。
- **O-07｜该 spec 的 gate 归属只是隐式的**：`run-e2e-all.ps1` 以 `tests/e2e` 整目录跑，故 1068 spec 会被带上；
  但没有任何 gate 清单/脚本逐条登记它是 M5 出口必跑项。建议在 `m5` 出口记录里点名（本轮按派单要求单跑两次）。
- **O-08｜产品仓本轮只动了 `dist/web`**：`vite build` 由派单指定脚本触发，`dist/` 在 `.gitignore:15`；
  `src/web/main.js` 仍 6939 B、`:69`／`:97` 原样，`WaterfallPage.vue` `:288` 原样，`src/`、`tests/` 未被本轮审核改动。
- **O-09（沿 r6 O-03/O-05）**：`@B06` 未就位期间相似轮不关（`gates.js` 无 `similarityOk` 回执）仍成立；
  1068 的「真正结束」在生产形态下要等 B06，不得把本轮 e2e 的合成完成事实当成 B06 已接通。

B05M5_BUILD_REVIEW: FAIL 2
