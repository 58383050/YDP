# B05 M4 施工整改 r1（一审 F-1／F-2）

日期：2026-11-17　依据：`artifacts/B05/m4-build-first-review-r1.md` 首行 `M4_BUILD_FIRST_REVIEW: FAIL/2`（阻断 F-1、F-2）。
判据 = 项目最高要求五项（AGENTS.md 顶部原文）。本文件只证明「两条阻断怎么解除、三处方案文本怎么对齐、其余未动」，不构成审核 PASS。

## 0. 结论与改动全集

- 结论：F-1（切图重置缩放档 → `canNavigate` 永久拦下导航）与 F-2（退出放大不归零拖动位移）均按冻结原件语义修正；两条阻断各有新增用例，且均做过「改回旧行为即变红」的反向构造。
- 方案同步升为 v3.1（3 处实质条款 ＋ 版本/指纹 2 处元数据），变更单 `artifacts/B05/m4-plan-change-1.md`。

| 文件 | 字节 | 改动 |
|---|---|---|
| `src/web/waterfall/PreviewDialog.vue` | 9660 | `:9` 图像组件 `ref="image"`；`:127-131` `zoom-out` 增位移归零；`:143-146` `step()` 删除 `scaleMode = 'Original'` 并写明原件依据 |
| `src/web/waterfall/PreviewImage.vue` | 5642 | `:73-77` 新增 `resetOffset()`（唯一归零方法）；`:81` `load()` 改调它（切图复位保留） |
| `tests/e2e/waterfall/preview.spec.js` | 15821 | `:282` `701-a`；`:306` `701-b`（只加这两条） |
| `artifacts/B05/m4-plan.md` | 63352 | v3 → v3.1（3 处条款 ＋ 标题/指纹行），见 §3 |
| `artifacts/B05/m4-plan-change-1.md` | 新建 | 方案变更单 |
| `artifacts/B05/m4-build-report.md` | 同步 | §0 缺陷登记、§2 的 701 行、§8 补本次修正 |

`preview-model.js` **未改**：`canNavigate` 签名与实现都不需要动（F-1 的根因是调用方写了不该写的档位，不是守卫判错）。

## 1. F-1：切图不得改动缩放态

### 1.1 原件实读（逐行引用 ＋ 结论）

`sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js`：

```
9391  async function showNextPost() {
9392    if (showPreviewThumb.value) {
9393      showPreviewThumb.value = false;
9394    }
9395    if (store.imageSelectedIndex >= store.imageList.length - 1) {
9396      if (store.requestLoading || store.requestStop)
9397        return;
9398      await searchPosts();
9399    }
9400    imgLoading.value = true;
9401    store.imageSelectedIndex++;
9402    isVideo.value && toggleVideoShow();
9403    await setPostDetail(imageSelected, postDetail);
9404    preloadNextImg();
9405  }
```

结论：`showNextPost` 只写 `showPreviewThumb`／`imgLoading`／`imageSelectedIndex`，**全文无 `imgScaleState` 写入、无 `scaleOn` 写入**——切图既不退出放大，也不改四档档位。位图侧同理：

```
9473  const imgScaleState = Vue2.ref("Original");
9475  function rotateImg() {
9476    imgScaleState.value = "FitToPage";
9477    imgRotateDeg.value += 90;
9478  }
9493  function zoomOutImg() {
9494    scaleOn.value = false;
9495    imgRotateDeg.value = 0;
9496    clearDragEv?.();
9497  }
9524  const isTriggerEvent = Vue2.computed(() => {
...
9529    if (scaleOn.value && imgScaleState.value !== "FitToPage")
9530      return false;
```

结论：档位只有三个真实写点——工具条四档按钮、`rotateImg`（旋转强制 `FitToPage`）、`zoomOutImg`（退出放大，只清 `scaleOn` 与角度，不动档位）。守卫 `isTriggerEvent` 只在「放大且档位≠FitToPage」时拦导航，因此 FitToPage 放大态下**换图天然可行**。

### 1.2 修法

`PreviewDialog.step()` 删除 `this.scaleMode = 'Original'` 一行（改前 `:143`）。切图后 `scaleOn`／`scaleMode` 保持切图前的值，与原件一致：

- FitToPage 放大态切图 → `canNavigate({zoomed:true, mode:'FitToPage'})` 仍为 true，键/轮继续导航；
- Original／FitToWidth／FitToHeight 放大态切图 → 仍被 `canNavigate` 拦下（seq 698 契约不变）。

未采用「切图后置 `scaleOn=false`」：原件切图不退出放大，退出放大只由 `zoomOutImg`（等价路径＝本工程 `zoom-out`）触发；也未新增第三态或新 helper。

### 1.3 代码落点

```
src/web/waterfall/PreviewDialog.vue:143-146
      this.index = next;
      this.notice = '';
      // 切图不改缩放态（原件 showNextPost 不动 imgScaleState）：FitToPage 放大态切图后仍可继续导航，
      // Original 放大态仍按 canNavigate 拦下（seq 698）。
      this.prefetchNext();
```

### 1.4 用例证据

- 用例：`tests/e2e/waterfall/preview.spec.js:282` `'701-a FitToPage 放大态切图不改缩放态：键/轮仍可继续导航'`。
- 断言：FitToPage 放大 → `ArrowRight` 序号 1→2 → 档位按钮仍 `.pt_btn--active`（档位未被重置）→ canvas 仍 `.img_scale_scroll`（未退出放大）→ 滚轮再进一张到 3。
- 实跑：`17 passed (24.0s)`（§4）。
- 反向构造：临时恢复 `this.scaleMode = 'Original'` → 701-a **变红**（`expect(locator).toHaveClass(/pt_btn--active/)`，`Received string: "pt_btn"`，`1 failed`）；恢复后复绿。

## 2. F-2：退出放大必须归零位移

### 2.1 原件实读 ＋ 结论

原件放大拖动由 `dragElement(".img_scale_scroll", ".img_detail_scale")`（`:9490`，`clearDragEv = dragElement(...)`）在元素上做位移；退出放大走 `zoomOutImg`（`:9493-9497`）：`scaleOn=false`、角度归零、`clearDragEv?.()` 解绑拖动。同时渲染面在 `scaleOn` 切换时**换元素**（`.img_detail_scale` ↔ `.img_detail_sample`，渲染函数 `!_setup.scaleOn ? _c("img", { staticClass: "img_detail_sample" ...` / `_setup.scaleOn ? _c("img", { staticClass: "img_detail_scale" ...`），元素重建即位移复位——原件不存在「退出放大后图像还带着上一段位移」的状态。

结论：位移在原件的生命周期里是**瞬态**，退出放大必然是它的归零点（角度归零发生在同一函数）。

### 2.2 修法

- `PreviewImage` 新增唯一归零方法 `resetOffset()`，并为宿主提供调用面（方法，不开放内部字段）。
- `PreviewDialog` 的 `zoom-out` 在同一处写点同时做三件事：`scaleOn=false`、`resetAngle(card)`、`this.$refs.image.resetOffset()`——与角度归零同一写点，没有第二条归零入口，也没有在渲染侧做补偿。
- 切图复位保留（对应原件换元素即复位），但改由 `load()` 调同一个 `resetOffset()`，因此**复位写点仍只有一处**（`resetOffset()` 内部）。

### 2.3 代码落点

```
src/web/waterfall/PreviewImage.vue:73-81
    // 位移归零的唯一写点（方案 §5.4「视觉瞬态」）：退出放大（PreviewDialog 的 zoom-out，与角度
    // 归零同一写点）与切图（原件元素切换即复位）都经此；本组件不另开第二条归零入口。
    resetOffset() {
      this.offsetX = 0;
      this.offsetY = 0;
    },
    ...
    async load() {
      this.release();
      this.resetOffset();

src/web/waterfall/PreviewDialog.vue:9      ref="image"
src/web/waterfall/PreviewDialog.vue:127-131
        case 'zoom-out':
          this.scaleOn = false;
          resetAngle(this.card); // 归零唯一调用点（原件 zoomOutImg）
          this.$refs.image.resetOffset(); // 位移同一写点归零（原件 zoomOutImg 的元素复位）
          return;
```

### 2.4 用例证据

- 用例：`tests/e2e/waterfall/preview.spec.js:306` `'701-b 退出放大归零位移与角度；Original 放大态仍禁止换图'`。
- 断言：FitToPage 放大 → 拖动 80/60 px → 内联 `transform` 含 `translate(80px, 60px)` → 旋转 90° → `zoom-out` 后 `rotate(0deg)` 且 `translate(0px, 0px)`、canvas 回 `.img_scale_normal` → 再进 Original 放大按 `ArrowRight` 序号不变（回归 698）。
- 拖动走组件自身 `onMouseDown`／`onMouseMove`／`endDrag` 三个处理器（在图像元素上派发同型 `MouseEvent`；2 px 种子缩略图的真实命中区过小，不改变被测逻辑）。
- 实跑：`17 passed (24.0s)`（§4）。
- 反向构造：临时删掉 `zoom-out` 里的 `resetOffset()` 调用 → 701-b **变红**（`Expected substring: "translate(0px, 0px)"`，`Received string: "rotate(0deg) translate(80px, 60px)"`，`1 failed`）；恢复后复绿，`vite build` 产物 hash 回到整改前那次成功构建的 `index-DP19slvZ.js`（证明恢复是逐字节等价的正式实现）。

## 3. 方案文本同步（3 处）逐条对照

| # | 位置（v3.1 行） | 改前 → 改后 | 依据 |
|---|---|---|---|
| 1 | §2 缩放态行 `:47` | 「预览打开期间；**切图唯一写点**重置为原件默认 `Original`」→「预览打开期间；切图不改变缩放态（原件 `showNextPost` 不改 `imgScaleState`）；退出放大只由 `zoom-out` 触发，并同时归零角度与位移」 | 原件 `:9391-9405` 无 `imgScaleState`／`scaleOn` 写入；`:9493-9496` 是唯一归零点 |
| 2 | §5.3 `:205` | 「按 `cardInstanceKey` 定位；不存在时 0」→「按 `cardInstanceKey` 定位，返回索引；调用方保证卡在快照内，无缺项回退分支」 | `preview-model.js:46-49` 无 `-1` 兜底（O-S4 已删回退） |
| 3 | §5.4 `PreviewImage` 行 `:238-239` | 「放大拖动偏移只在本组件（视觉瞬态）」→「…只在本组件，复位点＝zoom-out ＋（与角度归零同一写点），切图复位可保留但不是唯一点」 | `PreviewImage.vue:73-77` 唯一归零方法，`PreviewDialog.vue:130` 为必要条件 |

逐字按整改单口径写入；第 3 处按原文件同段续行风格折为两行（缩进沿用该代码块）。另按「改完在方案文首的指纹行同步更新」在文首新增指纹行并把标题升为 v3.1（v3 原本无此行）——登记在变更单 §2「元数据同步项」，与三处条款分列。

范围说明（**未改，仅登记**）：同一行的「重置／生命周期」格仍写「组件销毁；退出放大只清 `scaleOn` 并归零角度（§5.3、§5.4）」，§5.4 不变量也仍写「退出放大＝`scaleOn=false` ＋ `resetAngle(cards[index])`」，两处都未提位移。整改单只允许改三处、不得顺手改其它段，故本席未动；位移复位点已在第 1 处新句与第 3 处（§5.4 `:238-239`）写清。若判定需把这两处旧表述一并补「与位移」，属下一单的文本口径，建议改法＝在两处「归零角度」后加「与位移」，其余不动。

复算值：v3.1 全文 **63352 B / 443 行**；正文（删去文首指纹行）**63097 B / 442 行 / SHA-256 `8f963f3f…8486ddd`**；把三处新句与标题/指纹行反向替换后与 v3（`b916d63c…d2d564ea`）**逐字节相同**，证明其余段落零改动（变更单 §3）。

## 4. gate 实跑（四条命令末行原样）

```
$ node --test
ℹ tests 1022
ℹ pass 1021
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1

$ node node_modules/@playwright/test/cli.js test tests/e2e/waterfall/preview.spec.js --output=D:/tmp/m4fix-e2e --reporter=line
  17 passed (24.0s)

$ PowerShell: Get-ChildItem src,tests -Recurse -File | ? { $ext -contains $_.Extension.ToLower() -and $_.Length -gt 20000 }
CODE_COUNT=0

$ node tools/verify-batch-plan.mjs        -> PASS V1–V7
$ node tools/verify-schedule.mjs          -> PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-table.mjs B05   -> PASS BATCH-TABLE B05
$ node tools/verify-readers.mjs           -> PASS ZERO-READER keys=951
```

施工基线为 1022／1021 pass／0 fail／1 skip，本轮保持一致（只加 e2e，未加 node 用例）。

## 5. 未夹带证明

本轮相对「施工完成态」的改动文件全集（`find src tests -newer artifacts/B05/m4-build-report.md`）：

```
src/web/waterfall/PreviewDialog.vue
src/web/waterfall/PreviewImage.vue
tests/e2e/waterfall/preview.spec.js
```

——即整改单授权的三个文件；`src/web/waterfall/preview-model.js` 时间戳早于施工报告，未改。`artifacts/` 侧只写 `m4-plan.md`、`m4-plan-change-1.md`（新建）、`m4-build-report.md`、本文件；`_intake/`、`sources/`、`ledger/`、`artifacts/B05/fill.json`、`artifacts/B05/rule-table.md` 与既有 `*-review-*.md` 均未动（`git status` 中这些路径无新增条目）。未提交、未跑 `preview.spec.js` 之外的全量 e2e、未连生产实例。

## 6. 五项逐条表态

1. **功能完整**：F-1／F-2 各有新增用例并实跑通过（`701-a`、`701-b`，§4 `17 passed`），且都做过反向构造（改回旧行为即变红）；701 条款与原件 `:9391-9405`／`:9493-9497` 对齐，其余 18 条 seq 的实现与证据未动、不受影响。
2. **模块化**：改动只落授权三文件；依赖仍是 props 单向（Toolbar→Dialog→Image），`PreviewImage` 只多一个复位方法供宿主调用，未开放内部字段；无新增 `extends`；未新增模块级可变状态（位移仍在组件 `data`，其持有者已在方案 §2 登记）；三文件 9660 B／5642 B／15821 B，均 <20000 B。
3. **禁止补丁套补丁**：F-1 是**删掉**一句与原件不符的写点（不是加兼容层）；角度与位移归零仍只有 `zoom-out` 一处写点、`resetOffset()` 一个方法，无覆写、无旁路、无后置修缮。
4. **禁止给不存在的东西加判定**：未加分支/回退/第三态；`resetOffset()` 有两个真实调用方；`indexOfCard` 仍无 `-1` 兜底；未为「以后可能」预留任何参数或开关。
5. **必须留下良好的修改空间**：缩放档只在 `scaleMode`、位移只在 `offsetX/offsetY` 且只有一个归零方法；后续「退出放大要复位什么」只改 `zoom-out` 一处，方案 §2／§5.4 两处文本已与实现同义，不再有两套说法。
