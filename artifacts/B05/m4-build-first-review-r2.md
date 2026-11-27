M4_BUILD_FIRST_REVIEW_INC: PASS/8

# B05 M4 施工一审 r2（增量）
日期：2026-11-17　审核对象（三件，逐一审）：① 代码整改（对 r1 阻断 F-1／F-2）；② 方案变更单 `artifacts/B05/m4-plan-change-1.md`（8131 B）＋方案现值；③ 报告同步 `m4-build-remediation-r1.md`（13581 B）、`m4-build-report.md`（24588 B）、新增用例 701-a／701-b。
前序：`artifacts/B05/m4-build-first-review-r1.md` 首行 `M4_BUILD_FIRST_REVIEW: FAIL/2`（F-1、F-2）。
**本轮为增量审核：PASS 不构成 M4 收口，不构成功能已实现，也不构成方案 PASS。终局仍须二审全量。**

判据 = 项目最高要求（五项原文）：

1. **功能完整**：本批负责的每条规则都落地，且落地有可运行证据（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律；单文件 ≤20000 B。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

**结论摘要**：F-1／F-2 两条阻断均按冻结原件语义修正，各有实跑用例且能挡住旧实现；方案三处文本与变更单差异集逐字相符，反向还原复算得 v3 原指纹（证明无夹带）；改动集仅三个文件。余 8 条观察均为文档层，不占阻断位。

---

## §1 F-1／F-2 逐条（含原件独立核对）

### 1.1 F-1 切图不得改动缩放态

| 项 | 实读 | 判 |
|---|---|---|
| 切图路径不再写缩放态 | `src/web/waterfall/PreviewDialog.vue:140-148` `step(dir)` 全函数体＝`stepOf`→`next===index` 早退→`this.index=next`→`this.notice=''`→`prefetchNext()`；**无 `scaleOn`／`scaleMode` 写点**（全仓 `grep -n scaleMode` 写点仅 `:125`（`zoom` 的 payload）、`:134`（`rotate`→`FitToPage`）、`:66`（初值）） | 通过 |
| 原件独立核对（不采信整改报告引用） | `sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js:9391-9405` `showNextPost` 全文只写 `showPreviewThumb`（9392-9393）、`imgLoading`（9400）、`store.imageSelectedIndex++`（9401），另有 `searchPosts`／`toggleVideoShow`／`setPostDetail`／`preloadNextImg`；**无 `imgScaleState`／`scaleOn` 任何写入** | 整改方向正确 |
| 原件缩放态真实写点 | `:9475-9478 rotateImg`（`imgScaleState='FitToPage'`＋度数 +90）、`:9493-9497 zoomOutImg`（`scaleOn=false`、`imgRotateDeg=0`、`clearDragEv()`，**不动档位**）；守卫 `:9524-9530 isTriggerEvent`：`scaleOn && imgScaleState !== 'FitToPage'` → false | 与实现三处同构 |
| 守卫语义未改 | `src/web/waterfall/preview-model.js:72-74 canNavigate` 仍为 `!(zoomed && mode !== 'FitToPage')`；`PreviewDialog.vue:176`（键）、`:182`（轮）各调一次 | 通过 |
| FitToPage 放大态切图后可继续导航 | e2e `preview.spec.js:282 '701-a …'`：`:296` 断言 FitToPage 按钮仍 `pt_btn--active`（`PreviewToolbar.vue:22` 的 `mode === currentMode`）、`:297` canvas 仍 `img_scale_scroll`、`:300-301` 滚轮再进一张 | 通过 |
| Original 放大态仍禁换图 | e2e `preview.spec.js:146`（键＋轮各一次，`:157-160`）、`:338-341`（701-b 内回归） | 通过 |

### 1.2 F-2 退出放大必须归零位移

| 项 | 实读 | 判 |
|---|---|---|
| `zoom-out` 归零位移 | `PreviewDialog.vue:127-131`：`scaleOn=false` → `resetAngle(this.card)` → `this.$refs.image.resetOffset()`，同一 case 分支、相邻两行 | 通过 |
| 复位写点唯一 | 全仓搜 `offsetX`／`offsetY`：写点只有 `PreviewImage.vue:74-75`（`resetOffset` 内）与 `:107-108`（`onMouseMove` 拖动赋值）；`:43` 初始值、`:49` 渲染读取。**无第二复位入口** | 通过 |
| 调用方两个、均真实 | `PreviewImage.vue:81`（`load()` 切图复位，对应原件换元素即复位）、`PreviewDialog.vue:130`（退出放大）；两处都调同一个 `resetOffset()`，切图不再是唯一归零点 | 通过 |
| 无渲染侧补偿 | `imageStyle`（`PreviewImage.vue:46-52`）只做 `rotate() translate()` 拼接，无「非放大态强制 0」分支；模板无 `v-if` 重置 | 通过 |
| 原件独立核对 | `:9493-9497 zoomOutImg` 归零角度并 `clearDragEv?.()`；拖拽绑定 `:9490 dragElement('.img_scale_scroll','.img_detail_scale')`，退出放大后渲染元素由 `.img_detail_scale` 切回 `.img_detail_sample`（元素重建＝位移自然消失），故原件位移是零长生命期瞬态 | 整改方向正确 |
| 用例 | e2e `preview.spec.js:306 '701-b …'`：`:326` 拖动后含 `translate(80px, 60px)`、`:329` 旋转 90°、`:334-335` `zoom-out` 后同时 `rotate(0deg)` 与 `translate(0px, 0px)` | 通过 |
| 未由父组件读写子内部字段 | 调用面为**方法** `resetOffset()`（`:73-76`），父侧只 `$refs.image.resetOffset()`；父组件无 `$refs.image.offsetX/offsetY` 读写（grep 0 处） | 通过 |

**两条阻断判定：均解除。** 判据是语义＋用例双证，不是整改报告自述。

---

## §2 三处文本与变更单

### 2.1 逐字对照（方案现值实读）

| # | 位置 | 现值原文（截取） | 与变更单 §2 | 与实现／原件 |
|---|---|---|---|---|
| 1 | `m4-plan.md:47` | 「预览打开期间；切图不改变缩放态（原件 `showNextPost` 不改 `imgScaleState`）；退出放大只由 `zoom-out` 触发，并同时归零角度与位移」 | 一致 | 一致（§1.1、§1.2） |
| 2 | `m4-plan.md:205` | 「`indexOfCard(seq, card) -> number          // 按 cardInstanceKey 定位，返回索引；调用方保证卡在快照内，无缺项回退分支」 | 一致（空格填充未动） | 一致（`preview-model.js:44-47` `return seq.findIndex(...)`，无 `-1` 兜底） |
| 3 | `m4-plan.md:238-239` | 「// 不持缩放态、不写角度：样式＝scaleStyleOf(mode)＋angle；放大拖动偏移只在本组件，复位点＝zoom-out」＋「//（与角度归零同一写点），切图复位可保留但不是唯一点」 | 一致（折两行已在变更单说明） | 一致（`PreviewImage.vue:71-76`、`:81`；`PreviewDialog.vue:130`） |
| M1 | `:1` | `# B05 M4 施工方案（薄规格）v3.1` | 一致 | — |
| M2 | `:3` | 指纹行：正文 `63097 B / 442 行`／`8f963f3f…8486ddd`，注 v3 基线 | 一致（新增行，v3 无此行） | 实测相符（§2.2） |

### 2.2 未夹带：反向还原复算（本方独立执行，不采信变更单 §3 的转抄）

```
full bytes 63352 lines 443
body（删去「方案指纹：」行）bytes 63097 lines 442 sha 8f963f3fc60f828675958829d6e9d611d35a597ffa93a0cbb604c29f68486ddd
reversed bytes 62848 lines 440
reversed sha b916d63ce7ccfc7c9697b28a8235582283000b1e32fee8427c4e1976d2d564ea
matches_v3 True
```

做法：读现值 → 删指纹行 → 标题 `v3.1`→`v3` 并去掉随之多出的空行（442→441）→ 三处新句逐字替换回变更单所记原句（第 3 处两行合并回一行，441→440）。得到 **62848 B / 440 行 / `b916d63c…`**，与 v3 终局闸值逐字节相同 ⇒ 除登记的三处条款＋两处元数据外，**方案全文零改动**。

### 2.3 变更单自身的完备性与影响面

| 项 | 判 | 依据 |
|---|---|---|
| 差异集完备 | 是 | §2 三处＋元数据两项穷举；反向还原证明没有未登记的第四处 |
| 未改动证明可核 | 是 | §3 给可复算口径（剔指纹行→反向替换→比 SHA）；本方按同口径复算得到同一组数字 |
| 影响面如实 | 基本是 | §4 只涉 701、692 顺序语义不变——与实读相符（`stepOf`／`canNavigate`／`resetAngle`／`indexOfCard` 签名与实现均未改）；**未点出方案两处旧表述未同步（O-1／O-2）、报告 e2e 计数未更新（O-6）** |
| 是否构成方案 PASS | 否 | 变更单 §1 自述「不构成方案 PASS」，与流程一致 |

---

## §3 I2 红→绿复跑

### 3.1 `node --test`（全量）

```
ℹ tests 1022
ℹ suites 0
ℹ pass 1021
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ duration_ms 18035.9674
```

与施工基线 1022／1021／0 fail／1 skip **一致**（本轮未加 node 用例，只加 e2e）。

### 3.2 `tests/e2e/waterfall/preview.spec.js`（授权单文件）

```
[16/17] [chromium] › tests\e2e\waterfall\preview.spec.js:282:1 › 701-a FitToPage 放大态切图不改缩放态：键/轮仍可继续导航
[17/17] [chromium] › tests\e2e\waterfall\preview.spec.js:306:1 › 701-b 退出放大归零位移与角度；Original 放大态仍禁止换图
  17 passed (24.2s)
```

文件内 `^test(` 计数 17，与 `17 passed` 相符。

### 3.3 新用例能否挡住旧实现（静态反证，指到依赖行）

| 用例 | 若回退修复，哪一行先红 | 论证 |
|---|---|---|
| **701-a** | `preview.spec.js:296` `expect(preview-scale-FitToPage).toHaveClass(/pt_btn--active/)` | 回退＝`step()` 内加回 `this.scaleMode='Original'`。active 由 `PreviewToolbar.vue:22` `mode === currentMode` 决定，切图后 `currentMode` 变 `'Original'` → class 只剩 `pt_btn` → 必红。即便删掉该断言，`:300-301` 的滚轮也会被 `canNavigate({zoomed:true,mode:'Original'})` 拦下、序号停 2 而期望 3 → 双保险必红 |
| **701-b** | `preview.spec.js:335` `expect(tf).toContain('translate(0px, 0px)')` | 回退＝删掉 `PreviewDialog.vue:130` 的 `resetOffset()` 调用。该用例不切图，`load()` 不被触发（`:55-58` 只在 card 变时调），位移只能由 `zoom-out` 归零；不回零则 transform 为 `rotate(0deg) translate(80px, 60px)`（`:326` 已确证位移值）→ 必红 |

两条断言都指向产品代码具体行，不是「发出请求即算过」。**判：红→绿成立。**

---

## §4 I3 消费端反证

| 项 | 实读 | 判 |
|---|---|---|
| 偏移复位经公开面 | 父→子唯一通道＝`this.$refs.image.resetOffset()`（`PreviewDialog.vue:130`）；子组件不 emit 偏移、父组件不读写 `offsetX/offsetY`（grep 0 处） | 通过（方法属允许面） |
| 698 守卫仍成立 | 键通道 `PreviewDialog.vue:174-178`（intent→`passGate('keyGateAt')`→`canNavigate`），轮通道 `:180-184`（`passGate('wheelGateAt')`→`canNavigate`）；两门各持一值（`:69-70`），`GATE_MS=500`（`:53`）；e2e `:146` 与 `:338-341` 均绿 | 通过 |
| `rotate` 仍置 FitToPage | `PreviewDialog.vue:132-135`：`rotate90(card)` ＋ `this.scaleMode='FitToPage'`；对应原件 `:9475-9478` | 通过 |
| `resetAngle` 唯一归零口 | 全仓调用点仅 `PreviewDialog.vue:129`（`zoom-out`）；关闭路径 `:117-119` 不调 | 通过 |
| 方案 §5.3 文本与实现一致 | 「调用方保证卡在快照内，无缺项回退分支」↔ `preview-model.js:44-47` `findIndex` 直返；**该文本没有反向要求实现新增回退**——`WaterfallPage.vue:362` 的卡来自 `:361 buildSequence(this.items)` 同一次快照，缺项不可达 | 通过 |
| 修复未破坏 707／692 | `step()` 仍走 `stepOf`（`:141-142` 首尾早退）；`buildSequence`／`indexOfCard` 未改；单测全绿（在 1021 pass 内） | 通过 |

---

## §5 I4 增量资格与未夹带

### 5.1 改动文件全集（独立测量，不用施工自述）

```
$ find src tests -type f -newer artifacts/B05/m4-build-first-review-r1.md
src/web/waterfall/PreviewDialog.vue
src/web/waterfall/PreviewImage.vue
tests/e2e/waterfall/preview.spec.js
```

以 `-newermt "2026-11-17 02:00"` 复核，结果集相同。`src/web/waterfall/preview-model.js` mtime `01:53:53`，早于整改窗口 ⇒ **未改**，与整改报告 §0「`canNavigate` 不需要动」相符。

- 第四个产品文件：**无**。
- 其它 seq 证据被改：**无**（`hd-fetch.test.js`、`preview-cache.test.js`、`preview-format.test.js`、`waterfall.spec.js`、`tag-display.spec.js`、`rotate-download.spec.js`、单测 `preview-model.test.js` 均不在改动集）。
- `ledger/`、`sources/`、`_intake/`、`artifacts/B05/fill.json`、`rule-table.md`、既有 `*-review-*.md` 未改；`artifacts/B05` 下 02:00 后变更集实测仅 5 项：`m4-plan.md`、`m4-plan-change-1.md`、`m4-build-report.md`、`m4-build-remediation-r1.md`、`m4-build-first-review-r1.md`（我方 r1 自身）。

### 5.2 授权面核对

| 授权项 | 实况 | 判 |
|---|---|---|
| 代码只改 F-1／F-2 | `PreviewDialog.vue` 三处（`:9` 加 `ref`、`:127-131` 加复位、`:143-146` 删写点）；`PreviewImage.vue` 两处（`:73-76` 新方法、`:81` 改调）；`preview.spec.js` 只加两条用例（`:280-342`） | 限内 |
| 方案只改三处＋指纹 | 反向还原逐字节证 | 限内 |
| 报告同步范围 | §0 缺陷登记改为 1 处、§2 的 701 行补 701-a／701-b 与整改说明、§8 新增第 7 条 | 限内（另 §9 用例表补一句，同文件同步，可接受） |

### 5.3 结构机检（本轮口径）

- `extends`：M4 改动集 0 处（全仓仍为存量 2 处：`src/server/library/renamer.js:37`、`tests/unit/web/exit-flow.test.js:51`）。
- 未登记模块级可变状态：0 项。新增只有实例方法 `resetOffset`（无新状态字段；`offsetX/offsetY/drag` 均在本组件 `data`，方案 §2 已登记为组件局部瞬态）。
- 单文件体积：`CODE_FILES=422` / **`CODE_COUNT=0`**；前六：`waterfall.spec.js 19842`、`repository.js 19819`、`view.test.js 19732`、`counters-settlement.test.js 19506`、`WaterfallPage.vue 19135`、`renamer.js 19133`。本轮三文件 9660／5642／15821 B，与整改报告一致。
- 四校验器：`PASS V1–V7`；`PASS S6 后发需求对应 — 19 条` / `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`统计：未实现 42 / 已实现 53 / 待依赖 10 / （待填） 48` + `PASS BATCH-TABLE B05`；`TEST_ONLY createErrorReport.flush (src/web/shell/error-report.js:48) src=0 tests=5` + `PASS ZERO-READER keys=951`。全部 PASS。

---

## §6 观察（8 条；并标 r1 的 O-A—O-L 本轮是否被顺手改动）

| 编号 | 内容 | 本轮是否被改 | 判 |
|---|---|---|---|
| **O-1** | 方案 §5.4 不变量 `:251` 仍写「退出放大＝`scaleOn=false` ＋ `resetAngle(cards[index])`」，未含位移复位；与同文件 `:47` 范围列（已含「与位移」）、`:238-239`（复位点＝zoom-out）**三处说法不一致** | 未改（整改单 §3 已登记「未改，仅登记」并给下一单改法） | **须在二审全量前收敛**（方案内部矛盾会被全量审核判条款不自洽）。不阻断本轮：属文档层，且已如实登记、范围受授权限制 |
| **O-2** | 方案 §2 `:47` 生命周期列「退出放大只清 `scaleOn` 并归零角度（§5.3、§5.4）」同样未含位移 | 未改 | 同上，一并收敛 |
| **O-3** | 方案 §6 `:325` 仍列 `T/E/preview.spec.js::'707 导航序列冻结'`，实无该用例（`grep 707 tests/e2e/waterfall/*.js` 0 命中）；707 有单测 `preview-model.test.js '707 序列快照'`（r1 的 O-A 沿用） | 未改 | 观察；建议改为单测引用或补一条 e2e |
| **O-4** | 方案 §5.4 `:237` 仍写 `PreviewImage props url|null, angle, mode, zoomed`，实现已收 `card`（r1 收口动作 1 的文书遗留），且同行注释已改为「复位点＝zoom-out」——props 列表与注释不同步 | 未改（未授权） | 观察；下一单文本口径一并修 |
| **O-5** | 施工报告 `:3` 与 §1 指纹表仍以 v3（62848／440／`b916d63c`）为「一致」，方案现值 v3.1。§0 已指向变更单可追溯，但「一致」在当前时点不成立 | §0 改了、§1 未改 | 观察（报告表述） |
| **O-6** | 施工报告 §0「e2e **326** passed」为施工时点值；新增两条后总数为 328，报告未更新。本轮只复跑 `preview.spec.js`（17 passed），全量 e2e 未跑，不能据报告声称 328 全绿 | 未改 | 观察；全量 e2e 留二审或 M4 出口技术闸 |
| **O-7** | 方案 §6 用例名与实际用例名多处不符（`'690 点击开预览'` vs `'690 点击封面在软件内部打开大图预览（不离开瀑布流页面）'`；`'701 缩放交互'` vs `'701 四档缩放按原件 scaleImgStyleMap 取值'`；`'698 既有键鼠保留'` vs `'698 固定别名 a/A/d/D 与可改键并存…'`） | 未改 | 观察（既有文书漂移；判证据看实际 spec） |
| **O-8** | 701-b 以合成 `MouseEvent` 在图像元素上派发驱动拖动（2 px 种子命中区过小），覆盖的仍是组件自身 `onMouseDown`／`onMouseMove`／`endDrag`，未绕过产品逻辑；但未覆盖「拖动过程中滚轮/键导航」组合 | 新增 | 观察（可接受近似；组合交互无义务要求） |

**r1 的 O-A—O-L 逐项复核**：O-A（707 缺 e2e）仍缺；O-B（迟到响应／blob）代码未动；O-C（690 未断言 `window.open`）未动；O-D（695 的 415 与文案无用例）未动；O-E（`hd.js` 的 `now`）未动（`grep now src/server/preview/hd.js` 0 命中）；O-F（`indexOfCard` `-1` vs 方案 0）**已由方案文本第 2 处关闭**；O-G（P 站标签）未动；O-H（0→自动双处映射）未动；O-I（`WaterfallPage.vue:371 download() {}`）未动；O-J（体积余量）未变；O-K（694 e2e 只证发出预取）未动；O-L（方案三档提示 vs 实现两态）未动。**无「被改且属未授权面」的情形。**

---

## §7 五项逐条表态

**1. 功能完整 — 本轮成立（仅就 F-1／F-2 增量）**　F-1：`PreviewDialog.vue:140-148` 无缩放态写点，`preview-model.js:72-74` 守卫未改，e2e `preview.spec.js:282` 覆盖「FitToPage 放大态切图后键＋轮仍可导航」，`:146`／`:338-341` 覆盖「Original 放大态仍禁换图」。F-2：`PreviewImage.vue:73-76` 唯一归零方法，`:81` 与 `PreviewDialog.vue:130` 两处调用，e2e `:306` 覆盖「退出放大同时归零角度与位移」。其余 18 条 seq 的实现与证据未被触碰（§5.1），701 由 r1 的「部分」回到「已实现」。**本表态不代替终局勾选**（终态随第二段统一执行）。

**2. 模块化 — 成立**　改动限授权三文件；`PreviewImage` 只多一个实例方法，父组件经 `$refs` 调方法、不读写内部字段；依赖仍 props 单向（Toolbar→Dialog→Image）；`extends` 0 新增；未登记模块级可变状态 0 项；三文件 9660／5642／15821 B，全仓 `CODE_COUNT=0`。

**3. 禁止补丁套补丁 — 成立**　F-1 是**删除**一句与原件相反的写点，不是加兼容层或刷新逻辑；F-2 给既有位移事实补上原件本就存在的归零点（原件靠元素重建，本工程靠同一方法），归零实现只有 `resetOffset()` 一处、调用点两处且各有原件依据；`canNavigate`／`stepOf`／`indexOfCard`／`resetAngle` 全未改，无第二权威实现、无旁路。

**4. 禁止给不存在的东西加判定、校验 — 成立**　未新增分支／回退／第三态；`resetOffset()` 有两个真实调用方；未给 `zoom-out` 加 `$refs` 空判（Image 恒渲染，加判即属给不存在情形造分支）；`indexOfCard` 仍无 `-1` 兜底，方案文本反向对齐实现而非相反。

**5. 必须留下良好的修改空间 — 成立（1 处待收敛）**　「退出放大要复位什么」现集中在 `PreviewDialog.vue:127-131` 一个 case 内（档位不动、角度归零、位移归零三行相邻），改一处即可；「位移怎么归零」只在 `PreviewImage.vue:73-76`。**但方案侧同一事实仍有三处表述、其中两处（`:47` 生命周期列、`:251` 不变量）是旧口径**（O-1／O-2），属「同一事实多处表示」的文书残留，须在二审全量前收敛。

---

## §8 指纹实算与收尾自检

| 项 | 实算 |
|---|---|
| `artifacts/B05/m4-plan.md` 全文 | 63 352 B ／ 443 行 ／ SHA-256 `458c8c0600f4bb89747c315fad5a2c1a6df79102e40d3bfb23ed8187ccd8da00`（与用户给定值一致） |
| 正文（删「方案指纹：」行） | 63 097 B ／ 442 行 ／ SHA-256 `8f963f3fc60f828675958829d6e9d611d35a597ffa93a0cbb604c29f68486ddd`（与变更单 §1 一致） |
| 反向还原到 v3 | 62 848 B ／ 440 行 ／ `b916d63ce7ccfc7c9697b28a8235582283000b1e32fee8427c4e1976d2d564ea`（matches_v3 = True） |
| 变更单／整改报告 | 8 131 B ／ 13 581 B（与审核对象给定值一致） |
| 施工报告 | 24 588 B（施工时 23 341 B，+1 247 B＝§0／§2／§8／§9 同步） |

**本轮执行的命令（全部在授权面内）**：`sha256sum`／`wc`／`python`（反向还原与指纹复算）、`node --test`、`node tools/verify-batch-plan.mjs`、`node tools/verify-schedule.mjs`、`node tools/verify-batch-table.mjs B05`、`node tools/verify-readers.mjs`、`node node_modules/@playwright/test/cli.js test tests/e2e/waterfall/preview.spec.js`（单文件，授权）、`Get-ChildItem` 体积统计、`git status`／`git ls-files`、`grep`／`sed`／`Read` 读源码与原件。

**自检声明**
- 唯一写入：本文件。**未改** `src/`、`tests/`、`ledger/`、`artifacts/B05/m4-plan.md`、`m4-plan-change-1.md`、`m4-build-report.md`、`m4-build-remediation-r1.md` 及任何其它报告；未提交、未连生产、未使用凭据。
- **授权 e2e 的固有副作用已如实登记**：`tests/e2e/fixtures/proof.js:25` 自动写截图到 `artifacts/B03/screenshots/<spec 名>/`，本轮跑 `preview.spec.js` 后该目录新增 17 组截图（含 `01-701-a-…`／`01-701-b-…`）；`.data/r275.db`、`.data/platform-facts.jsonl` 因测试服务器读写而变动。三者均为夹具／运行时产物，非手工编辑，未触碰受审文本。
- 未跑全量 Playwright（授权仅单文件）；未据施工报告的 `326` 推断全量绿。
- 观察 8 条不折算轮次、不占阻断位。

**结论**：`PASS/8`。F-1／F-2 已解除且有用例挡旧实现；方案三处文本与变更单逐字相符、反向还原证明无夹带；改动集严格限于三个文件。8 条观察均为文档层，其中 O-1／O-2（方案两处旧口径未含位移）与 O-3（方案 §6 列不存在的 707 e2e）**必须在二审全量前收敛**，否则全量审核会以条款不自洽／证据引用落空扣分。

M4_BUILD_FIRST_REVIEW_INC: PASS/8
