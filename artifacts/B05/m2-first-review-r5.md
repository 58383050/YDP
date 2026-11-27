FIRST_REVIEW_INCREMENTAL: FAIL/1

# B05 施工 M2 · 一审 增量 r5（判整改 r3 对二审三条的闭合）

判据＝项目最高要求五项（原文见派单）。本轮只判二审增量 r2（`m2-second-review-r2.md`，FAIL/3）三条的闭合与本轮整改引入的新问题；不重判 25 条全量、不填 G 行终态、不重审方案变更 r2/r3 的既有审核。

**结论**：M2S2-02、M2S2-03 已闭合。M2S2-01 的「在途」半已真修（可达双击缺陷消失，我自跑探针 `REQS=1 / items=45 / unique=45`），但「已完成」半是**死分支**：比较对象取错，`page <= this.page` 在唯一调用链上恒假；而它注释声称防的「点击早于重渲染」窗口里，目标页是 `pageCount+1`，该条件同样不成立，同一页仍会被第二次提交并重复追加（探针 `items=50 / unique=45`）。按第 4 项计 1 条阻断（M2R5-01）。另有 6 条记录层／余量问题不阻断（§3）。

本席明示边界：该重复追加**对真实点击不可达**（Vue 在微任务内完成重渲染，按钮随即从 DOM 消失，用户点击落在重渲染之后），因此阻断依据是第 4 项（不可达分支／重复校验上层已保证的不变量＋注释失实），不是可达功能缺陷。二审 r2 的原始反例（双击→`items=50`）确已消失。

## §1 增量资格、指纹与改动面

### 1.1 增量资格

- 基线＝同一审核会话的二审增量 r2（FAIL/3），不是施工方记录或一审结论。
- 亲读：`m2-fix-r3.md`、`evidence/m2-fix-r3-{red,green,probe,gate}.txt`、`plan-change-r4.md`、`m2-seq-table.md`、`m2-report.md` §11、`construction-plan.md`（§5.1:227、§7:336、§9:527/:529、§14.2:716—717）、`m2-second-review-r2.md` 全文。
- 逐条打开产品与测试：`WaterfallPage.vue`、`waterfall/routes.js`、`waterfall-model.js`、`CardActions.vue`、`paging.spec.js`、`waterfall.spec.js`、`tag-display.spec.js`、`waterfall-model.test.js`、`m7-negatives.test.js`、`main.js`、`sources/SOURCE_RECORD.json`。
- 本轮接口面无新增返回字段（只删端点、收私函数、拆测试文件）；按用户当前「只判三条」执行增量，本报告不充当全量或收口报告。

### 1.2 指纹

开审与收尾各跑一次 `node D:/tmp/b05-fp.cjs`，两次相同：

~~~text
FILE=398 BYTES=26348
SHA=f0f711597520e616ec40dca1f5cd277f862b1a55b28b874c53f805cbccfd80ab
~~~

与派单 §0 完全一致。BYTES 是该脚本清单的字节数，不是源码体积之和。

### 1.3 改动面

`find src tests -newermt "2026-11-16 02:05"` 得 9 件，mtime 全在 02:50—02:57：

| 文件（相对仓根） | B | mtime（11-16 本地） |
|---|---:|---|
| src/server/waterfall/routes.js | 4271 | 02:50 |
| src/server/main.js | 19923 | 02:50 |
| src/web/waterfall/waterfall-model.js | 4615 | 02:50 |
| src/web/waterfall/WaterfallPage.vue | 11247 | 02:54 |
| tests/e2e/waterfall/tag-display.spec.js | 4515 | 02:50 |
| tests/unit/waterfall/waterfall-model.test.js | 2518 | 02:50 |
| tests/unit/platform/m7-negatives.test.js | 10089 | 02:50 |
| tests/e2e/waterfall/paging.spec.js | 6790 | 02:57（新） |
| tests/e2e/waterfall/waterfall.spec.js | 14284 | 02:57（拆分源） |

无第 10 件；本轮无删除（`tag-cn.js` 与 `tag-cn.test.js` 是 r2 删的）。整改证据 `evidence/m2-fix-r3-gate.txt` 的「改动面」列了 8 件，未列拆分源 `waterfall.spec.js`（见 M2R5-05）。

记录层：`m2-fix-r3.md` 03:00、`m2-seq-table.md` 02:58、`m2-report.md` 03:00、四份 `evidence/m2-fix-r3-*.txt` 03:00；方案 `construction-plan.md` 03:02、`plan-change-r4.md` 03:05（主控在整改后改，r4 尚待审——派单已述；本席只核登记内容与代码一致，不代审）。`artifacts/B05/fill.json` 与 `rule-table.md` 停在 11-15 22:06，`sources/SOURCE_RECORD.json` 停在 22:27，既有审核报告零写入。

`dist/web` 为 02:55 构建（晚于 02:54 的 `WaterfallPage.vue` 改动、早于 02:57 的测试拆分），故本轮 e2e 跑的是**含守卫的新包**；若 dist 早于 02:54，双击用例必然以 50 失败，实测 45 通过亦可反证包不旧。

## §2 三条闭合表

位置省略前缀时：Vue/模型在 `src/web/waterfall/`，服务端在 `src/server/waterfall/`，E2E 在 `tests/e2e/waterfall/`。

| 项 | 结论 | 我核到的位置 | 我的实测（命令＋输出） | 说明 |
|---|---|---|---|---|
| **M2S2-01** 重复点击加载更多 | **未闭合（阻断 M2R5-01）** | `WaterfallPage.vue:68`（`pendingPage`）、`:154-176`（`seekTo`）、`:158`（在途）、`:159`（所谓已完成）、`:160`（记账）、`:174`（finally 清）、`:177-179`（唯一调用方 `loadMore`）；`paging.spec.js:7-44` | 仓外探针（真实服务＋Chrome，`channel:'chrome'`，脚本经 stdin，不落仓）：<br>`DBL={"items":45,"unique":45,"page":2,"pageCount":2,"pending":null} REQS=1`<br>`AFTER_COMPLETED={"items":50,"unique":45,"page":2,"pageCount":2,"moreBtn":0} REQS_DELTA=1`<br>`grep -rn "seekTo" src tests` 仅 2 命中（`:154` 定义、`:178` 调用） | 在途守卫真：双击只发 1 次请求、只追加 1 页、无重复键，**二审原反例已消失**。但 `:159` 的 `append && page <= this.page` 在唯一调用链上恒假（`loadMore` 传 `this.page + 1`），是死分支；注释声称防的「点击早于重渲染」场景目标是 `pageCount+1`，该条件也不成立——探针在提交完成后直接调 `vm.loadMore()` 即第二次提交、服务端把第 3 页钳回第 2 页、同一页被追加两次。无 Set 清洗、无第二份页状态、无旁路（这三项清白）。 |
| **M2S2-02** 翻译端点零消费 | **已闭合** | `routes.js:6`（头注释「随 M4」）、`:13-18`（import 无 fs）、`:43-90`（路由表仅 4 项）；`tag-display.spec.js:23-44`；`main.js:310`；`src/server/tag-cn.json`；`sources/SOURCE_RECORD.json:114-121`；方案 `:227/:336/:527/:529` | `grep -rn "tag-cn" src` → 仅 `routes.js:6` 一行注释；`grep -rn "readFileSync\|node:fs\|from 'fs'" src/server/waterfall/` → 0；探针 `TAG_ENDPOINT=404`；词典 `BYTES=388749 SHA256=d67f7126…a4c7 KEYS=11790`（与来源登记逐字节一致） | 路由项、`tagCNMapping`、`readFileSync` 与错误分支整段删除，非旁路；数据文件、来源登记、旧行为复现保留；e2e 的「41 保留原文」已删端点直取，只留页面缺席反证（无 `[ 译 ]`、无 `.img_detail_tag`/`tag-*`、卡内无标签文本）；方案四处均把端点归 M4。残留仅在记录层（M2R5-02/03/04）。 |
| **M2S2-03** 亮度工具非法输入面 | **已闭合** | `waterfall-model.js:47-56`（模块私有 `relativeLuminance`，只解 `#rgb`/`#rrggbb`）、`:61-63`（唯一公开面）；`CardActions.vue:36`、`:60-63`（唯一生产消费者）；`waterfall-model.test.js:23-31` | `MODEL_EXPORTS=["adaptiveForeground","anchorWorkOf","cardInstanceKey","displaySourceRow","pageQuery","sourceIdDisplay","statusBadge","viewQuery"]`（无 `relativeLuminance`）；`FOREGROUND={"light":"#001d35","dark":"#fff","mid":"#fff"}`；`grep -rn relativeLuminance src tests` → 仅 `waterfall-model.js:49`（定义）与 `:62`（内部调用） | 删掉了 rgb()/rgba() 解析、通道长度/有限值校验、0—255 钳制与「无法解析按暗底」回退；单测只剩两支 `assert.equal`＋`assert.notEqual`，不再锁 `'not-a-color'`。仍按 WCAG 相对亮度与阈值 0.5 分支（`#808080`→`#fff` 证明不是固定两色映射）；`adaptiveForeground` 唯一公开面、唯一生产消费者是 `CardActions.vue`。 |

## §3 新引入问题

编号只给本轮整改新引入或新暴露的问题；不重列 r1/r2/r3 轮的旧观察，也不因旧项未改而阻断。

### M2R5-01（阻断）· 「已完成」守卫是死分支，且不防它注释声称的场景

- 位置：`src/web/waterfall/WaterfallPage.vue:155-160`（注释＋`if (append && page <= this.page) return;`）。
- 事实一（不可达）：`seekTo` 的唯一调用方是 `loadMore()`（`:177-179`），传参恒为 `this.page + 1`；`append` 为真时 `page <= this.page` 恒假。全仓 `grep seekTo` 仅定义与这一处调用，无第二个调用方能让该条件成立。
- 事实二（不防声称场景）：注释写「末页入口会在提交后消失，但点击可能早于重渲染到达」。该窗口内 `this.page` 已是末页（2），`loadMore` 算出目标 3，`3 <= 2` 仍假 → 照样发起第 3 页；服务端「超界归真正末页」把它钳回第 2 页，同一页第二次追加。
- 亲测（仓外探针，提交完成后直接调 `vm.loadMore()`，非真实点击）：
  ~~~text
  AFTER_COMPLETED={"items":50,"unique":45,"page":2,"pageCount":2,"moreBtn":0} REQS_DELTA=1
  ~~~
  即「同一页只提交一次」在提交完成之后并不由代码保证，只由按钮从 DOM 消失这一时序事实保证。
- 为什么阻断：第 4 项「不对上层已保证的不变量重复校验，不写不可达分支」。这一行既不可达，又比错了对象（完成关系应比 `pageCount`，不是比 `this.page`），还带着一段与实际行为不符的注释；二审 r2 修法边界里的「在途/完成关系」只落实了「在途」半。
- 修法边界（不代写代码）：把条件改成真实事实——`append && this.pageCountKnown && page > this.pageCount` 时直接返回；或删掉这一行并删掉注释里那句声称，明说「末页入口由 `v-if="pageCountKnown && page < pageCount"`（`:22`）保证不出现」。两条都不新增状态、不新增公开面；不要用「追加后 Set 清洗」或第三份页状态补救。

### M2R5-02 · seq 41 单元格内自相矛盾

- 位置：`artifacts/B05/m2-seq-table.md:29`。
- 同一格里先写「M2 交词典数据、**端点**、旧行为复现与缺席反证」（r2 时点措辞），后写「**端点 `GET /api/waterfall/tag-cn` 亦于整改 r3 删除**……随 M4 重建」。同一事实在一格内出现两次相反表示。
- 影响：记录层；表本身是 M2 交付账目，读者可能据前半句认为端点仍在 M2 面。不阻断功能，但应在下一轮把这半句改为「数据文件＋来源登记＋旧行为复现＋缺席反证」。

### M2R5-03 · 交付报告两处端点陈述未被 §11 的取代声明覆盖

- 位置：`artifacts/B05/m2-report.md:99`（§10 的 M2S-01 记录：「M2 保留词典数据、**端点**、旧行为复现与缺席反证」）、`:111`（§10 的 M2S-08 记录：「词典数据与 `GET /api/waterfall/tag-cn` **端点保留**（端点有 e2e 直取，属数据可用性证据）」）。
- `§11:127` 的取代声明只点名「§2 的 routes.js 行与 §3 seq 41 行」，未覆盖 :99/:111；而 :111 的「端点有 e2e 直取」在 r3 后两头都不成立（端点已删、直取已删）。
- 影响：记录层。§11 本身与代码一致，但报告内仍有未被声明取代的过期句子。

### M2R5-04 · 来源登记的目的陈述仍称端点读取

- 位置：`sources/SOURCE_RECORD.json:116`：`"purpose": "…供 src/server/waterfall/routes.js 的 GET /api/waterfall/tag-cn 只读取数与 src/web/waterfall/tag-cn.js 单一消费…"`。
- 该端点与 `tag-cn.js` 现均为 M4；登记文件 mtime 停在 11-15 22:27（r2 删 `tag-cn.js` 时已开始过期，r3 删端点后两端都过期）。
- 影响：记录层。数据文件本体、字节、SHA、键数均正确（我实核 `BYTES=388749 / SHA256=d67f7126… / KEYS=11790`）；只是「谁消费」的表述应加「M4 建」。

### M2R5-05 · 整改记录两处不实／不全（记录层）

- `m2-fix-r3.md:12` 称「`src/server/main.js:310`、`tests/unit/platform/m7-negatives.test.js:127` 注释同步为『端点随 M4』」。实核：`m7-negatives.test.js:127` 是 B05 段首行「瀑布流读面——GET /api/waterfall、/page 均只读」，该段（:127-129）与全文件均无「端点随 M4」字样（`tag-cn` 只在 :36/:38 作数据文件豁免）；`main.js:310` 的注释确实已同步。属自述不实（无害，但记录不可当证据用）。
- `evidence/m2-fix-r3-gate.txt` 的「改动面」列 8 件，漏了拆分源 `tests/e2e/waterfall/waterfall.spec.js`（它从 20753 B 降到 14284 B，是本轮实际改动之一）。`find` 实核为 9 件。

### M2R5-06 · `src/server/main.js` 距 20 KB 钩子只剩 77 B

- 实测 `19923 B`（本轮 +17 B，来自注释）。仍在限内（`CODE_COUNT=0`），但下一个 M 的任何一行注释都可能触发钩子。属余量风险，不是违规；建议下次触及该文件时按既有职责边界先看是否该拆。

### M2R5-07 · 整改自证「两条守卫」与实物不符

- `m2-fix-r3.md:51` 与 `m2-report.md:137` 均写「在途关系只有 `pendingPage`＋两条守卫」。实物是两条 `if`，其中一条（`:159`）恒假（M2R5-01）。这不是独立缺陷，是同一事实的重复表示，故不另计阻断；与 M2R5-01 一并修即可。

## §4 I1／I2／I3

### I1 改动完备性（有无暗改）

逐条对照整改单与实物，**全部在**：

| 声明 | 实物 | 判 |
|---|---|---|
| `WaterfallPage.vue:68` 增 `pendingPage` | `:68` 存在，注释「在途分页请求的目标页…非第二份分页状态」 | 在 |
| `:158` 在途返回 / `:159` 已完成返回 / `:160` 记账 / `:174` finally 清 | 四行均在 | 在（`:159` 为死分支，见 M2R5-01） |
| 删端点路由项、`tagCNMapping`、`readFileSync` | `routes.js` 路由表仅 4 项；import 无 fs；全文件无 `tagCNMapping` | 在 |
| `routes.js:6-7` 头注释改「随 M4」 | `:6-7` 原文一致 | 在 |
| `main.js:310` 注释同步 | `:310` 写「标签中文映射端点随 M4」 | 在 |
| `m7-negatives.test.js:127` 注释同步 | **无此文本**（见 M2R5-05） | **不在** |
| `waterfall-model.js` 收私、只解 `#rgb`/`#rrggbb`、删校验/钳制 | `:47-56` 一致；无 `rgb(`/`rgba(` 解析、无 `Number.isFinite`/钳制 | 在 |
| 单测删非法输入断言 | `waterfall-model.test.js:23-31` 仅两支＋`notEqual` | 在 |
| `tag-display.spec.js` 删端点直取、只留缺席反证 | `:23-44` 无 `fetch`、无 `page.evaluate` 取端点 | 在 |
| 拆出 `paging.spec.js`（4 例，名与断言逐字未改） | `:7/:46/:69/:97` 四例；`waterfall.spec.js` 余 20 例；两文件合计 24 例，与拆分前一致（整套 35 例总数未变） | 在 |

改动面实核 9 件（§1.3），全部可归因，**无第 10 件、无范围外改动**；`fill.json`、`rule-table.md`、`sources/frozen/`、既有审核报告 mtime 未变。方案在整改后被主控改（03:02/03:05），属派单已述的 r4 登记，不是施工方暗改。

### I2 红→绿

| 项 | 红 | 绿 |
|---|---|---|
| M2S2-01 | `evidence/m2-fix-r3-red.txt`：`Expected: 45 / Received: 50`，失败在 `toHaveCount(45)`；旁证 `D:/tmp/b05-r3-pw-red/…-118-11-…/error-context.md`（02:54，早于 02:57 拆分，故当时跑的是 `waterfall.spec.js:279`，与红文件行号一致） | 我自跑 `DBL={"items":45,"unique":45,…} REQS=1`；`evidence/m2-fix-r3-green.txt` 同用例 `1 passed`；整套 35 passed |
| M2S2-02 | r2 轮实测 `TAG_ENDPOINT=200 KEYS=11790`（二审 r2 §5.2 原文，代码当时在） | 我自跑 `TAG_ENDPOINT=404`；`grep tag-cn src` 仅注释 1 行 |
| M2S2-03 | r2 轮实测 `{"light":"#001d35","dark":"#fff","invalid":"#fff","invalidLuminance":"NaN"}`（二审 r2 §5.2） | 我自跑 `MODEL_EXPORTS` 无 `relativeLuminance`；`FOREGROUND={"light":"#001d35","dark":"#fff","mid":"#fff"}`；单测两支绿 |

红态边界：`m2-fix-r3-red.txt` 是「同时移除两行守卫」后的红，只能证明这对守卫整体有用，**不能**证明 `:159` 单独有用——而静态上它恒假，移除它整套仍应绿（未改仓验证，故只作推论，不作实测声明）。

### I3 消费端反证

- `pendingPage`：`grep -rn pendingPage src tests` 在 waterfall 面只有 `WaterfallPage.vue:68/:158/:160/:174` 三处读写＋一处声明；同名的 `pendingPages`（抓取域）与 `pendingPageScroll`（仪表盘）是不同事实，不构成第二份分页状态。
- `adaptiveForeground`：生产 import 仅 `CardActions.vue:36`；调用仅 `:60`；`waterfall-model.js:62` 内部用 `relativeLuminance`。无第二消费者、无第二实现。
- 端点：`grep -rn "tag-cn" src` → 1 条注释；`grep -rn "tag-cn\|tagCN" tests` → 只有 `tag-display.spec.js:5/:7` 的 M4 归属注释与 `m7-negatives.test.js:36/:38` 的数据文件豁免（文件级白名单，不是端点调用）。生产与测试都没有活的调用方。

## §5 gate 亲跑原文

全部在本轮亲跑；E2E 一律 `--output=D:/tmp/…`（`test-results/` ACL 异常，未尝试删除该目录）。

### 5.1 `node --test`

~~~text
$ node --test
ℹ tests 936
ℹ suites 0
ℹ pass 935
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 17110.8845
PIPESTATUS=0
~~~

未复现 `sessions.test.js` 的 waitFor timeout。

### 5.2 waterfall E2E

首次直接跑失败，原文：

~~~text
[WebServer] 'node' 不是内部或外部命令，也不是可运行的程序
[WebServer] 或批处理文件。
Error: Process from config.webServer was not able to start. Exit code: 1
PIPESTATUS=1
~~~

`webServer.command` 为 `node src/server/main.js`（`playwright.config.js:17`），子进程 PATH 取不到本机 Node。补 PATH 后原样重跑（只改环境，不改测试/配置）：

~~~text
$ export PATH="/c/Program Files/nodejs:$PATH"
$ node node_modules/@playwright/test/cli.js test tests/e2e/waterfall --output=D:/tmp/b05-r5-pw
  ok  4 [chromium] › tests\e2e\waterfall\paging.spec.js:7:1 › 118/119 首屏 40 张＋加载更多取回 45 张（最终页数由服务端快照出料） (5.7s)
  ok 17 [chromium] › tests\e2e\waterfall\paging.spec.js:46:1 › 121 跳页失败保留旧页并给出原因（与刷新失败同一提示位） (2.2s)
  ok 22 [chromium] › tests\e2e\waterfall\paging.spec.js:69:1 › 664 长图跨屏仍渲染：滚动进图内时卡片元素存在且尺寸>0 (2.2s)
  ok 28 [chromium] › tests\e2e\waterfall\paging.spec.js:97:1 › 24 多页卡片定位：p1 卡定位到 p1 自己的文件（不取同作品 p0） (686ms)
  35 passed (16.8s)
PIPESTATUS=0
~~~

首次失败是环境事实，**不作通过理由**；重跑无改配置、无跳用例。

### 5.3 四支校验器

~~~text
$ node tools/verify-batch-plan.mjs
PASS V1–V7

$ node tools/verify-schedule.mjs
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

$ node tools/verify-batch-table.mjs B05
统计：（待填） 114 / 未实现 30 / 已实现 8 / 待依赖 1
PASS BATCH-TABLE B05

$ node tools/verify-readers.mjs
  TEST_ONLY  createErrorReport.flush  (src/web/shell/error-report.js:48)  src=0 tests=5
PASS ZERO-READER keys=863
~~~

`verify-readers` 的 `TEST_ONLY` 行是既有观察（非 B05、非本轮），只如实转述；四支末行均 PASS、exit=0。

### 5.4 指纹与体积

~~~text
$ node D:/tmp/b05-fp.cjs
FILE=398 BYTES=26348
SHA=f0f711597520e616ec40dca1f5cd277f862b1a55b28b874c53f805cbccfd80ab

$ Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
src\server\pinyin-table.json 266981
src\server\tag-cn.json       388749
ALL_COUNT=2  CODE_COUNT=0
MAX_CODE=19923 src\server\main.js | 19819 src\server\crawl\repository.js | 19525 tests\integration\waterfall\view.test.js
~~~

### 5.5 仓外探针（真实服务＋Chrome；stdin 执行，不落仓）

~~~text
DBL={"items":45,"unique":45,"page":2,"pageCount":2,"pending":null} REQS=1
AFTER_COMPLETED={"items":50,"unique":45,"page":2,"pageCount":2,"moreBtn":0} REQS_DELTA=1
TAG_ENDPOINT=404

MODEL_EXPORTS=["adaptiveForeground","anchorWorkOf","cardInstanceKey","displaySourceRow","pageQuery","sourceIdDisplay","statusBadge","viewQuery"]
FOREGROUND={"light":"#001d35","dark":"#fff","mid":"#fff"}
DICT BYTES=388749 SHA256=d67f7126b3197c3579c7503ad0899bbd4356283601302957fda1c25bd916a4c7 KEYS=11790
~~~

探针要点：`seedWaterfall(env,{count:45})`；`page.route('**/api/waterfall/page?*')` 延迟 400ms 并计数；`dblclick` 后读 `items/unique/page/pageCount/pendingPage`；随后在**提交完成之后**直接调 `document.querySelector('.waterfall-page').__vue__.loadMore()` 再读一次。第二次调用不是真实点击，仅用于检验 `:159` 是否真能挡住「完成后再次提交」。

## §6 断言质量

### 6.1 本轮四条 paging 用例

| 用例 | 真正断言 | 能击穿什么 | 盲区 |
|---|---|---|---|
| `paging.spec.js:7` 118/119（r3 重写，随后搬入） | 首屏响应 `page=1/pageCount=2`；40 个占位；按钮可见；**dblclick** 后 45 张、`pageRequests===1`、`unique===45`、末页按钮 0 | 重复发起（第二次请求）、重复追加（50/重复键）、`pageCount` 缺失（0）、末页入口不消失 | **不覆盖「完成关系」**：按钮在提交后已从 DOM 消失，用例无法在完成后再提交；删掉 `:159` 这套仍绿（静态推论） |
| `paging.spec.js:46` 121（原样搬入） | 注入 500 → 提示含 `HTTP 500`、40 张保留、无整页错误块；撤注入重试 → 45、提示消失 | 失败覆盖旧页、双错误状态机、恢复不清提示 | 不点旧卡证明可交互（二审 r2 用探针补过）；本轮未改 |
| `paging.spec.js:69` 664（原样搬入） | 800x16000 长图；滚到 2500 后容器 `height>2500`、`y<0`、`bottom>0`、内卡 1 个、封面宽高>0 | 视口内长图被裁掉、只剩空占位 | 只验这一张长图，不验其他屏外卡 |
| `paging.spec.js:97` 24 多页（原样搬入） | p0/p1 两条不同 `relPath`；点 p1 比较**完整 spawn 参数**等于 p1，再点 p0 等于 p0 | 取同作品 p0 回退、参数拼错 | 不覆盖「该页文件缺失→404 不回退」（二审 r2 用探针补过） |

### 6.2 「只搬不改」的核法

无拆分前逐字副本可 diff，故用四条独立证据：① 四个用例名与 r2 §6 表、`m2-fix-r3-red.txt` 中的名称逐字一致；② `waterfall.spec.js` 20 例 + `paging.spec.js` 4 例 = 24 例，整套仍 35 例（preview 4 + rotate 3 + blacklist 1 + tag 3 + 24），无增减；③ 文件字节 14284 + 6790 = 21074，与拆分前 20753 差 +321 B，量级与新组头 3 行（`paging.spec.js:1-3`）相符；④ 红态文件的行号（`waterfall.spec.js:302-307`）与搬入后 `paging.spec.js:31-39` 的语句序列一一对应。未发现重复用例或丢失用例；两处「24」是不同义务（单页 spawn / 多页 pageKey），拆分前就并存，不是新造重复。

### 6.3 其余改动用例

- `tag-display.spec.js:23`「41 保留原文」：删端点直取后只剩缺席反证（无 `[` 形态、无 `.img_detail_tag`/`tag-*`、卡内无 `touhou`/`hakurei_reimu`）。能证明「页面不展示标签」，**不能**证明「端点不存在」——没有 404 断言；若将来有人把路由加回来，本用例不会红。这是「纯缺席反证」的固有边界，符合二审要求，不另计问题。
- `waterfall-model.test.js:23`：两支 `assert.equal`＋`assert.notEqual`，能击穿固定单色与反向映射；不再锁非法输入（合同已删，正确）。不能击穿「按两个字面值硬编码」（非本义务要求）。
- `m2-fix-r3-red.txt` 只证明「两行守卫整体」有用，不证明 `:159` 单独有用——见 §4 I2。

## §7 自检

- **三条全覆盖**：§2 恰 3 行（M2S2-01 未闭合／02 闭合／03 闭合），无遗漏；不重判 25 行全量，不填 G 行终态。
- **只读**：除本报告外零写入。`find src tests -newermt "2026-11-16 03:05"` = 0；`fill.json`/`rule-table.md`/`sources/frozen/`/既有审核报告未动；指纹开审与收尾两次一致。
- **未为造红态改产品代码**：红态引既有 `evidence/m2-fix-r3-red.txt` 与 02:54 的 `D:/tmp/b05-r3-pw-red` 运行目录；新证据全部来自仓外 stdin 探针，不落仓。
- **gate 全亲跑**：`node --test`、waterfall e2e、四校验器、指纹、体积检查均本轮实跑；e2e 首次因 webServer 取不到 `node` 失败，补 PATH 后重跑 35 passed，已如实记录，未用施工方数字替代。
- **副作用声明**：e2e 的 `fixtures/proof.js` 固有写出 35 张截图到 `artifacts/B03/screenshots/`（03:07，含覆盖 `paging/` 4 张）；`--output` 指向 `D:/tmp/b05-r5-pw`；`dist/web` 未由本席重建（02:55 为施工方构建，晚于产品改动、早于测试拆分）。这些是运行指定 gate 的固有产物，不是人工改产品/审核记录。
- **未以记录层充阻断**：M2R5-02—07 均不阻断；唯一阻断 M2R5-01 的依据是第 4 项，且已明示其对真实点击不可达、二审原反例已消失。
- **落点**：`artifacts/B05/m2-first-review-r5.md`（派单指定；r4 已占用未覆盖）。
