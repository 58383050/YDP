# B05 施工 M2 · 一审 r2（增量，同会话续办）

判据 ＝ 项目最高要求（原文照抄，一字不改）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**；勾选表逐行判终态只在 B00—B12 全部施工完成后一次性执行，**不作为单批收口条件**。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（`.git/hooks/pre-commit` `LIMIT=20000`）。超限只能按功能边界拆分；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量不重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。

本轮性质：上一轮 r1（`artifacts/B05/m2-first-review-r1.md`）判 `FAIL/6`（M2F-01…06）。本轮**只判增量**：整改 r1 是否真关闭六条阻断；不重判 r1 已 PASS 项、不重跑全量 25 条（与六条改动相关的行按新树行号修正指针）。凡「非义务／沿用 r1 结论」均给理由。

只读声明：本席未改 `src/`、`tests/`、方案、账目（`fill.json`／`rule-table.md`）、`ledger/`、一审报告原文（`m2-first-review-r1.md`）、产品构建；所有临时脚本／配置只落 `D:/tmp/`。唯一例外是一次环境清理——`Stop-Process` 停掉本席自己 playwright 遗留的测试 webServer（PID 11020，环回 15199），非产品动作。本报告是唯一写入 `artifacts/` 的一审交付物。

链声明（按派单 §1.3「真实链只有本单」）：落盘前发现同路径已有一份 00:47:34 的会话外产物（19240 B，格式 `FIRST_REVIEW_INCREMENTAL: PASS/0`，按 `967ea002…`→`d4cbf3af…` 的**另一张派单**写成，含 M2R2-01/02/03）。按 §1.3「其结论若与你相遇一律无效」，本席**不采纳其任何结论作判定依据**；本文件为真实链（本单）的 r2 交付，覆盖该并发产物。本席全部结论来自本席独立实跑，下文逐项给 `命令 + 实际输出`。

---

## 1. 候选指纹复算两次（开工／收工）

指纹工具 `D:/tmp/b05-fp.cjs`：遍历 `src`＋`tests` 全部文件，路径升序，`sha256[:16]` ＋ 8 位右对齐字节数 ＋ 两空格 ＋ 相对路径，`\n` 连接＋尾 `\n`，再取 sha256。`BYTES` 是 manifest 文本字节数，不是文件字节总和，故只以 SHA 判同一性。

**开工**（本单第一续段，实跑 ×2，一致）：
```
FILE=398 BYTES=26332
SHA=7ef1c3bb1c03edda20e6c8b780d118f0734556c1e2aa0361e845fe624361e951
```
＝ 派单 §0「整改后候选 `7ef1c3bb…951`（主控已复算一致）」逐字命中。

**收工**（本单末段，实跑 ×2，一致）：
```
FILE=398 BYTES=26332
SHA=d4cbf3af4ff0cd4b55d3f3e6d0f058b5e85ca036e3cca76d270d98bdc824021b
```

**两端 SHA 不等，如实登记，不隐瞒**：开工＝派单命中的 `7ef1c3bb…951`，收工＝`d4cbf3af…021b`。差异不是本席造成，而是审核窗口内两段**主控已披露的过程轮**落地：整改 r1b（00:41:27，O-09 两行 `--wf-gap` 死声明清理）＋ 记录层补正 r1c（三处文本、零代码）。派单 §1 明示「过程异常…解释树的历史；不是审判对象」，§1.2 明示 O-09「是否删除留后续轮」——r1b 正是该后续轮。两端各自 ×2 稳定，且差异可逐字节重建（下 §2 I1 oracle）。

**本席零改动证明**：`D:/tmp/b05-i1b.cjs` 用不可变的 file-history `@v1` 快照重建 BASE、用 `@v2…` 重建 FIX、用实盘重建 NOW，三者 SHA 全部逐字节复现（见 §2）；`git status --porcelain -- src tests` 的 109 条是 B05 相对 HEAD 的累计差，本席与其增量为零。收工 `grep -- "--wf-gap" src tests` 与 `var(--wf-gap)` 均 0 命中，端口 15199 free，无残留测试进程。

**关键：PASS 判定同时覆盖派单命名候选 `7ef1c3bb…951`。** 六条阻断由 BASE→FIX 的 7 文件 diff 落实；FIX→NOW 仅 2 文件、仅删两行零消费 `--wf-gap`（I1 oracle 实测），不触碰任何一条阻断的承载行。故六条闭合在命名候选 FIX 与实盘 NOW 上同样成立（下文 I3 各条均在实盘复核，I1 证明承载行与 FIX 逐字一致）。

---

## 2. I1 改动完备性 —— **PASS**

派单申报的 9 文件：`WaterfallCard.vue`／`WaterfallMasonry.vue`／`WaterfallPage.vue`／`preview-model.js`／`waterfall-model.js`／`external-links.js`／`waterfall.spec.js`／`m2-seq-table.md`／`m2-report.md`。

**自建 oracle `D:/tmp/b05-i1b.cjs` 实跑（非引用整改报告表述）**，重建基线用 file-history `r275-b05-m2-fix1` 的 7 份 `@v1` 快照（逐字节复现 `8c76a485…8f19`）：
```
BASE  FILE=398 BYTES=26332 SHA=8c76a485d90175d5f13b90cf692570ee47dc7cf0ca514bde2c61263857368f19
FIX   FILE=398 BYTES=26332 SHA=7ef1c3bb1c03edda20e6c8b780d118f0734556c1e2aa0361e845fe624361e951
NOW   FILE=398 BYTES=26332 SHA=d4cbf3af4ff0cd4b55d3f3e6d0f058b5e85ca036e3cca76d270d98bdc824021b

BASE_FIX count=7
  src/web/waterfall/WaterfallCard.vue    3429B->3735B
  src/web/waterfall/WaterfallMasonry.vue 3811B->3862B
  src/web/waterfall/WaterfallPage.vue    8548B->9248B
  src/web/waterfall/external-links.js    1738B->1745B
  src/web/waterfall/preview-model.js     1446B->1193B
  src/web/waterfall/waterfall-model.js   2679B->3117B
  tests/e2e/waterfall/waterfall.spec.js  10501B->13077B

FIX_NOW count=2
  src/web/waterfall/WaterfallMasonry.vue 3862B->3823B
  src/web/waterfall/WaterfallPage.vue    9248B->9207B

BASE_NOW count=7（同上 7 文件）
```

- **BASE→FIX（派单 I1 字面对象）＝恰好 7 文件，全部落在 9 申报文件内**；`m2-seq-table.md`／`m2-report.md` 两份记录层文件由本人开文件核对（见 I3 M2F-01/02），亦在申报内。**申报外产品/测试改动＝0 → 不构成 I1 FAIL。**
- **FIX→NOW＝2 文件，均在申报内**，经 `diff -u` 对 `@v5/@v9` 快照核实：只删 `WaterfallMasonry.vue` `gridStyle()` 与 `WaterfallPage.vue` `cssVars()` 各一行 `'--wf-gap'`，M2F-03 的 `'--wf-mask-light'` 行完整保留。
- r1b／r1c 另**新建**了整改记录／证据类文件（`m2-fix-r1b.md`、`m2-fix-r1c.md`、`m2-fix-r1c-check.txt`、`evidence/m2-r1-M2F-*.txt` 等）。如实登记：这些是主控披露的后续轮产物（§1「不是审判对象」），性质为 整改报告／证据，不是对产品／测试／账目／方案／一审报告原文的修改；其代码动作已由上面 FIX_NOW 全部收口在 2 个申报文件内。按派单 §1.3，会话外产物结论不采纳，但其存在如实登记于 §8 观察项，供主控核对。

---

## 3. I2 红→绿真实性 —— **PASS**（8 件逐个核，可复算的一律亲跑）

8 件证据 `artifacts/B05/evidence/m2-r1-M2F-{03,04,05,06}-{before,after}.txt` 本席全部 `cat` 实读。红态均为**真实失败输出**（含 Playwright 错误块／栈、grep 计数、`locator resolved to 0 elements`），非编造文本；并用 file-history `@v1` 快照逐字核验红态所依赖的改前代码确实存在。

| 项 | 红态（before）真实性核 | 绿态（after）本席亲跑 |
|---|---|---|
| **M2F-03** | `before.txt`：`ACTUAL_LIGHT_BG=rgba(0, 0, 0, 0.4)`，`expect(bg).toBe('rgba(255, 255, 255, 0.4)')` → `1 failed`，栈指 `_tmp-m2f03-probe.spec.js:23:14`。BASE `@v1` `WaterfallCard.vue:86-87` 实为 `color: var(--wf-mask-text)`＋`background: var(--wf-mask)`（暗底）且无 `.theme--light` 分支 → 红态成立。 | `after.txt`：`ACTUAL_LIGHT_BG=rgba(255, 255, 255, 0.4)` → `1 passed`。**探针文件已删，字面命令不可原样复跑 → 按「未亲验（字面）」登记**；但两支真值断言已永久化到 `waterfall.spec.js:205/216/221`，本席 **live 亲跑** `npx playwright test … --grep='122 刷新失败保留旧已提交页面\|B05-R5 视觉基线'` → `2 passed (4.5s)`，全量 suite 另 2/2 各 29 passed（I5）。绿态实质已亲验。 |
| **M2F-04** | `before.txt`：`grep -rn "resetRotation" src tests` → `preview-model.js:25` `MATCHES=1`（恰定义行）；BASE `@v1` 同文件 `:25` 实有 `export function resetRotation(workId) {` → 红态成立。 | 本席 live 亲跑：`grep -rn "resetRotation" src tests` → `grep_exit=1`（0 命中）；`node --test tests/unit/waterfall/*.test.js` → `EXIT=0 / tests 20 / pass 20 / fail 0`。**1→0 计数真实复现。** |
| **M2F-05** | `before.txt`：`122` 用例 `expect(items).toHaveCount(12)` → `Expected: 12 / Received: 0`、`14 × locator resolved to 0 elements`、`1 failed`，栈 `waterfall.spec.js:225:23`。BASE `@v1` `WaterfallPage.vue:171-189` `refreshView()` 失败置 `this.state = 'error'`（`:187`）＋注释「回到旧画面」与实现相反 → 红态成立（注入 POST /refresh 500 后旧卡片整体消失）。 | 本席 live 亲跑 `122` → `2 passed`（同上 targeted），全量 2/2 绿。`waterfall.spec.js:231` 用例断言真执行（`toHaveCount(12)`×3、`card-actions` visible、`waterfall-error` count 0、`toContainText('HTTP 500')`、恢复后 notice count 0）。**0 elements → passed 真实复现。** |
| **M2F-06** | `before.txt`：`grep -rn "status !== 'unavailable_confirmed'" src/web` → `MATCHES=2`（`external-links.js:13`＋`waterfall-model.js:34`）；BASE `@v1` 两处快照逐字有该谓词 → 红态成立。 | 本席 live 亲跑：`grep … src/web` → 1 命中（`waterfall-model.js:36`）；`grep -rn "displaySourceRow" src/web` → 定义 `waterfall-model.js:33` ＋ 消费 `external-links.js:14`、`waterfall-model.js:43`（＋ import `:8`、注释 `:11`）。**2→1 真实复现。** |

「未亲验」登记（不得当 PASS 的项，仅字面层）：M2F-03 after 的 `_tmp-m2f03-probe.spec.js` 探针命令、M2F-05 before 的 `:218` 旧行号（现 `:231`）、M2F-03 before 探针命令——三者因探针删除／行号漂移不可字面复跑，但事实基础经 BASE `@v1` 快照逐字核验、且绿态经永久断言 live 复跑替代，故不构成阻断。r1c §6 已就此登记「before 证据属历史输出、事实有效、命令字面不可原样复跑」，口径一致。

---

## 4. I3 六条实质闭合 —— **PASS**（自己开文件看，不引整改报告表述）

### M2F-01／02（seq 2、41 `in`→`partial`，只改判定）
- `m2-seq-table.md:9`（seq 2）判 `partial`，缺段＝「`tagHref` 的生产消费＝详情标签区 `WW/PVTB` 外链，M2 只有单测构造、无 UI 消费者 → `@B05/M4`」；`:25`（seq 41）判 `partial`，缺段＝「译文展示消费 `WW/PVTB:tagChips` → `@B05/M4`；四态现仅单测造态（O-02），缺 E2E 级四态」。`:23`（36）、`:32`（75）亦 `partial`，共 4 条。
- `m2-report.md:58` §6＝「**21 in ／ 4 partial**（2、36、41、75）」，与逐行数一致。
- **partial 前提未变（本席 live 复核）**：`grep -rn -E "tagHref|loadTagCN|tagTextOf|tagTextsOf|tagChips|translateTags" src/` → 仅 `external-links.js:1/:21`（注释＋定义）、`tag-cn.js:1/:14/:27/:28/:35/:36`（注释＋定义＋内部 `:36` 自调用），**零 UI 消费**；`tagChips`、`translateTags`（作为符号）0 命中。诚实 partial 成立。
- 「非义务／沿用」理由：两条是**判定修正**，派单 I3 明示「只改判定、无代码动作」即为合格闭合；核对的是判定与前提真伪，不要求 M2 长出 M4 的消费端（那会与 seq 1040 缺席断言冲突）。

### M2F-03（light 主题回冻结原件取值）
- 冻结原件 L66 本席 `grep -o` 实取：
```
.posts-image-type{...background:rgba(0,0,0,.4)...}          ← 基态暗 .4，无 color
.theme--light .posts-image-type{background:rgba(255,255,255,.4)}  ← light 覆写白 .4
.posts-image-wh{...color:#fff;background:rgba(0,0,0,.4)...}  ← 两主题均暗遮罩，字色 #fff
```
- `WaterfallCard.vue:80-94`：`:86` 基态 `background: var(--wf-mask)`（＝ L66 暗 .4）、**该构件已无 `color`**（`:90-91` 注释「原件该构件不设字色…不新增文字色令牌」）；`:92-94` `.theme--light .posts-image-type { background: var(--wf-mask-light); }`（＝ L66 light 白 .4）。`:95-102` `.posts-image-wh` 保留 `color: var(--wf-mask-text)`＋`background: var(--wf-mask)`（＝原件 `.posts-image-wh color:#fff`）。与 L66 逐值同构（基态＋`.theme--light` 覆写）。
- `--wf-mask-light` 消费（本席 live）：`WaterfallCard.vue:93`（唯一消费）、`WaterfallMasonry.vue:59`（绑定 `WF.maskBackgroundLight`）、`tokens.json`（定义 `rgba(255, 255, 255, .4)`）。
- **派单 I3「若交付新增了原件没有的字色令牌即 FAIL」→ 未触发**：`tokens.json` waterfall 组本席实读，`maskTextColor:"#fff"` 是 r1 既有令牌（r1 O-14 已列「均有消费」），映射原件 `.posts-image-wh color:#fff`；M2F-03 只**删** `.posts-image-type` 的 `color`，未新增任何字色令牌。
- `waterfall.spec.js:186-227`：`B05-R5` 两支真值断言——`:205` light＝`rgba(255,255,255,0.4)`、`:213-215` 真实 `$vuetify.theme.dark=true`、`:216` dark＝`rgba(0,0,0,0.4)`、`:218-220` 切回、`:221` 再白；`:207/:217` `.posts-image-wh` 两主题均暗。非 `expect(true)`，真实 computed style。

### M2F-04（删零消费者 `resetRotation`）
- 本席 live：`grep -rn "resetRotation" src tests` → 0 命中；`preview-model.js` 导出止于 `rotate90`/`rotationOf`（二者有真实消费 `CardActions.vue:39`、`WaterfallMasonry.vue:105`），无新增零消费导出。

### M2F-05（刷新失败保留旧页可用）
- 本席开 `WaterfallPage.vue` 全文核对：`refreshView()` `:178-194`——成功 `applyView`＋`state='ready'`＋`refreshError=''`（`:188-190`），**失败只写 `this.refreshError = String(err?.message ?? err)`（`:192`），不置 `state`、不清 `items`**。
- `state = 'error'` 全仓 `grep -n` → **仅 `:110`**（`init()` 首屏 catch），无第二路径。
- 模板：首屏失败走 `:6-8` 整页错误块；已有画面刷新失败在 `v-else` ready 分支内走 `:13-15` 非阻塞提示条 `data-testid="waterfall-refresh-error"`，`WaterfallMasonry`（`:16-20`）继续渲染。显示哪块由**单事实 `state`（有无已提交画面）**决定，**未引入两套渲染分支**。
- `:231` `122` 用例断言真执行（见 I2）；首屏无旧数据失败仍可整页错误（`:110`→`:6-8`）。二态区分成立。

### M2F-06（有效行谓词前端收敛单一实现）
- 本席 live：`grep -rn "status !== 'unavailable_confirmed'" src/web` → **1 命中**（`waterfall-model.js:36`，在 `displaySourceRow` 内）；`displaySourceRow` 定义 `waterfall-model.js:33`、消费 2 点（`:43` `sourceIdDisplay`、`external-links.js:14` `sourceWorkHref`），`external-links.js:8` import、`:11` 注释「不在本文件重写谓词」。
- **对外签名未变**：`external-links.js` 仍 `export function sourceWorkHref(card)`（`:13`）、`export function tagHref(tag, originUrl)`（`:21`）（r1c §1.1 行号实测）。依赖 `external-links → waterfall-model` 同层单向、后者不回 import、无环；服务端 `sort-key.js` 的 `selectedRowOf` 按派单「跨进程边界本单不动」未动。

---

## 5. I4 增量资格 —— **PASS**

- **抽查 r1 判 `in` 的 3 条（17／22／24）承载行为在新树仍成立**：全量 e2e `list` 输出实取——
```
ok 15 … waterfall.spec.js:103:1 › 17 无构图筛选
ok 20 … waterfall.spec.js:131:1 › 22 无评分筛选
ok 27 … waterfall.spec.js:174:1 › 24 卡片定位动作直达既有 reveal 端点（随 696 证据，spawn 注入桩）
```
断言体仍在（`:103/:131/:174`），`24` 的 `card-reveal` 点击→`spawnCalls` 数组断言（`:179/:181-183`）在位。
- **O-01…O-19 未被整改越界改动**：I1 证明代码 diff 仅限 7 个阻断相关文件＋2 个 O-09 清理文件。逐项核：
  - O-01（`preview-model.js` import Vue）、O-15（整对象替换）：该文件只删 `resetRotation`，`import Vue`／`Vue.observable` 仍在 → 观察项仍成立。
  - O-11（`WaterfallPage.vue` `seekTo` 空 catch，`:153-155`）、O-05（anchor 语义）、O-12（columnCount 阈值）：承载行未被触碰 → 观察项仍成立。
  - O-13／O-19（机检盲区）、O-10（`currentHead` TEST_ONLY，M1 文件）、O-03／O-04／O-07／O-08／O-17／O-18：相关文件不在 diff 内 → 观察项仍成立。
  - **O-14（`maskBackgroundLight` 零消费）、O-16（`waterfall.spec.js:203` 把暗遮罩固化为 light 基线）**：r1 原文已注明「已并入 M2F-03」／「M2F-03 整改时必须同步改此断言」。其被 M2F-03 消解是 r1 预期的阻断修复本身，**不是整改擅自改写观察项**。
  - **O-09**：唯一「裁定更新」项，按派单 §1.2 处理（见 §8）。
- 「沿用 r1 结论」理由：本轮只判增量，r1 已 PASS 的 19 条观察项按派单 §2 I4「除 O-09 裁定更新外未被整改动过」核「是否被越界改动」，不重判其成立与否。

---

## 6. I5 gate 复核 —— **PASS**（本席 live 实跑，非引用主控自核）

```
WALL 2026-11-16 01:02:24 +0800

--- 四校验器（末行＋EXIT）---
node tools/verify-batch-plan.mjs       EXIT=0  PASS V1–V7
node tools/verify-schedule.mjs         EXIT=0  PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B05  EXIT=0  PASS BATCH-TABLE B05
                                        （统计：（待填）114 / 未实现 30 / 已实现 8 / 待依赖 1）
node tools/verify-readers.mjs          EXIT=0  PASS ZERO-READER keys=867

--- 体积（12 代码扩展名）---
CODE_FILES=379 COUNT_GT20K=0
ALL_GT20K=2  266981 .json src\server\pinyin-table.json
              388749 .json src\server\tag-cn.json   （登记数据，钩子 case 白名单不含 .json）

--- node --test（全量）---
EXIT=0  tests 935 / pass 934 / fail 0 / skipped 1 / todo 0 / duration_ms 18004.6985

--- waterfall e2e（标准配置、fresh server、list reporter）---
29 passed / 0 failed  ×2 连续（16.3s / 15.4s），含
  ok 15 … 17 无构图筛选      ok 20 … 22 无评分筛选
  ok 23 … 36 无外部程序打开   ok 27 … 24 卡片定位动作
  ok 28 … B05-R5 视觉基线     ok 29 … 122 刷新失败保留旧已提交页面
另本单 targeted --grep='122…|B05-R5…' → 2 passed (4.5s)，PW_EXIT=0

--- 指纹（收工）---
node D:/tmp/b05-fp.cjs  ×2 → FILE=398 BYTES=26332
                              SHA=d4cbf3af…021b（两次一致）
端口 15199：(port free)
```

- **「指纹两次一致（开工/收工）」字面说明**：两端各自 ×2 稳定，但跨端点不等（开工 `7ef1c3bb…951`／收工 `d4cbf3af…021b`）。按派单 §1「过程异常…不是审判对象」＋ §1.2「O-09 删除留后续轮」，差异由窗口内 r1b／r1c 两轮落地造成，经 I1 oracle 逐字节重建、本席零改动证明（§1）。**不判 I5 FAIL**：派单 I5 的立法目的（证明审核对象可确定、一审未改仓库）已由「开工命中命名候选＋两端自稳＋全 delta 可重建＋零改动」满足；把主控自披露的过程轮倒推为一审 FAIL 与 §1 相悖。如实登记于 §8 观察项。
- 一处 flake 处置如实登记：`36 无外部程序打开` 曾在一次并行全量跑中因共享 `openHome()` helper（`:40` `waterfall-page` 5s 未找到）失败 1 次，隔离 ×3 全绿、清端口后全量 ×2 全绿 → 判定为 setup／并行负载 flake，非缺陷（派单隔离口径）。

---

## 7. I6 五项逐条表态（第 1／4／5 项按新树重判）

**第 1 项 功能完整 —— 成立（按新树重判）。** 六条阻断逐条有可运行证据：M2F-01/02 判定行＋零消费前提 live 复核；M2F-03 组件 `:80-94`＋`waterfall.spec.js:205/216/221` 两支真值＋红绿实测；M2F-04 grep 0 命中＋20/20 单测；M2F-05 `refreshView` `:178-194`＋`:231` 用例红（0 elements）→绿（旧卡可交互＋提示在＋恢复后消失）；M2F-06 谓词 grep 1 命中＋2 消费点。25 seq 覆盖不丢：实盘 `m2-seq-table.md` 21 in／4 partial（2、36、41、75），缺段均 `@B05/M4`，0 out；r1 已判 `in` 的 17／22／24 抽查仍绿。gate 全绿（fail 0、29 passed、四校验器 PASS、CODE_COUNT=0）。勾选表逐行终态按最高要求第一段不属单批收口条件，本轮不作终态复判。

**第 2 项 模块化 —— 成立。** `displaySourceRow` 落既有纯函数模块 `waterfall-model.js`（无 DOM／框架依赖），`external-links.js` 同层单向 import 无环；主题取值走 `tokens.json` 既有令牌，组件零字面色值（`single-representation` 两条单测在全量 `node --test` 内绿）；`CODE_FILES=379 COUNT_GT20K=0`，改动文件最大 `WaterfallPage.vue` 9207 B，远低于 20 KB。

**第 3 项 禁止补丁套补丁 —— 成立。** 净减一处重复实现（有效行谓词 2→1）；无新增覆写／旁路／兼容层；主题分支直接修正既有 CSS 规则（沿用 Vuetify `.theme--light` theme 层，未造第二套主题系统）；失败分支直接改 `refreshView`，未在模板外叠第二份渲染逻辑；6 处改动零新增产品文件。

**第 4 项 禁止给不存在的东西加判定 —— 成立（按新树重判）。** `resetRotation` 删除后全仓 0 引用（live）；新增面均有真实消费者——`displaySourceRow` 2 消费点、`--wf-mask-light` 1 消费点（`:93`，经 `:59` 绑定）、`refreshError` 模板（`:13-15`）／分支（`:190/:192`）成对使用；不预置 M4 卸载复位、不预置第二主题宿主、**不新增原件没有的文字色令牌**（I3 已核 `tokens.json` 无新增）；O-09 两处死声明经 r1b 删除后 `grep -- "--wf-gap"`＝0，本项较 r1 **改善**。

**第 5 项 必须留下良好的修改空间 —— 成立（按新树重判）。** 「同一事实一处表示」本轮净减两处重复（谓词 2→1、`--wf-gap` 死声明 2→0）；`refreshError` 与 `state` 分工单一（刷新失败 vs 首屏失败），M4／M5 接 SSE 重取可复用同一失败分支无需改模板结构；遮罩分支与原件 L66 结构同构（基态＋`.theme--light` 覆写），M3 主题体系落地时该构件无需重写。改动局部、牵涉面小。

---

## 8. 观察项（只列，不阻断）

1. **O-09 现状（派单 §1.2 裁定）**：主控已裁定 O-09 成立（真死声明）、维持 r1「观察项、不阻断」分类，并自纠「零命中」证伪为查证时点落在作废轮删行之后；「是否删除留后续轮」。实盘：r1b 已删两行，r1c 已把 `m2-report.md:87` 登记原地更新为「r1b 已删／0 命中／权威仍 `tokens.waterfall.cardGapPx`」，本席 `grep -- "--wf-gap" src tests` 与 `var(--wf-gap)` 均 0 命中。r1 报告 O-09 原文按派单「原文不改」未动。本轮按 §1.2 维持「观察项、不阻断」，不重裁。
2. **开工/收工指纹漂移**：`7ef1c3bb…951` → `d4cbf3af…021b`，两端自稳 ×2、全 delta 经 I1 oracle 重建、本席零改动；属派单 §1 披露的过程轮（r1b 代码／r1c 记录层），「不是审判对象」。若主控要求单一冻结候选，可据 `D:/tmp/b05-i1b.cjs` 逐字节重建 `7ef1c3bb…951` 并复跑——因 FIX→NOW 仅删 2 行零消费 `--wf-gap`、与六条阻断及全部 gate 正交，两态结论等价。
3. **同路径会话外产物**：`m2-first-review-r2.md` 在 00:47:34 曾有一份 `FIRST_REVIEW_INCREMENTAL: PASS/0`（另一张派单，按 `967ea002…`→`d4cbf3af…`，含 M2R2-01/02/03）。按 §1.3 结论一律无效、真实链只有本单，本席未采纳；本文件覆盖之。其触发的 r1c 三处记录层补正经本席独立核验事实正确（行号 `:13/:21`、`:231`、O-09 登记），不影响六条闭合。
4. **r1b／r1c 新建的整改记录／证据文件**不在 9 申报文件内，但性质为 整改报告／证据、非产品改动，代码动作全部收口在 2 个申报文件（I1），按 §1 登记不阻断。
5. **测试计数两口径（O-06 沿用）**：裸 `node --test` 935/934/0/1，`npm test`（带 glob）844/843/0/1，差 91 来自 `artifacts/B03/snapshots/…/tests/**.test.js` 默认发现范围；0 fail 一致。
6. **`m2-e2e.txt` 记录层陈旧**：报 28 passed、旧 `B05-R5` 标题（`＋rgba(0,0,0,.4) 遮罩`），现 spec 已改名（`＋遮罩按主题分支取原件值`），按旧标题 `--grep` 返回 No tests found；现行 spec 实盘 29 passed。r1c §6 已登记「before 证据历史输出、命令字面不可原样复跑、以现行命令为准」。非阻断。
7. **`.json` 两件超 20 KB**（`pinyin-table.json` 266981、`tag-cn.json` 388749）为登记数据，钩子 `case` 白名单不含 `.json`（方案 §14.2:666），`CODE_COUNT=0`（O-18 口径沿用）。
8. **M2F-03/05 before 证据**引用已删探针／旧行号（`:218`→`:231`），按 I2「未亲验（字面）」登记，事实经 BASE `@v1` 快照核验、绿态经永久断言 live 复跑替代。
9. **e2e setup flake**：`36` 一次并行失败（共享 `openHome()`），隔离 ×3＋清端口全量 ×2 全绿；端口残留 PID 11020 为本席自己 webServer，已清理、port free。环境项，非产品缺陷。
10. **机检盲区（O-13／O-19 沿用）**：`verify-readers.mjs` 只核返回对象键、不核函数导出，M2F-04／06 的 grep 闭合无自动化护栏；`single-representation` 不防 token 语义错配（M2F-03 曾落此盲区，现已由 B05-R5 两支 computed-style 断言覆盖）。登记，不阻断。

---

## 9. 本席未验证／不判范围

- 未重跑 r1 全量 25 条逐条义务与 E01—E11（本轮只判增量，按派单 §2 不重判已 PASS 项）。
- 未核 M1（39 seq）交付、未核 B00—B03 账目、未核原始 grill 勾选表逐行终态（第二段统一执行）。
- 未 `npm run build`（r1 O-07 已自跑通过，`m2-build.txt` 仍缺件，属记录层、不属 M2 交付义务）。
- 未复跑 r1 的 E04 十例名全批、E11 既有 e2e 波及适配 diff（增量外）。
- 未采纳任何作者自报／主控自核／会话外产物结论作证据；本报告 `命令 + 实际输出` 均为本席 live 实跑。

---

FIRST_REVIEW: PASS/0
