M4_BUILD_FIRST_REVIEW: FAIL/2

# B05 M4 施工一审 r1（全量首轮）

日期：2026-11-17　审核对象：`src/`、`tests/` 工作区现状（M4 已落码）＋ `artifacts/B05/m4-build-report.md`（23 341 B，仅作声明）
施工依据：`artifacts/B05/m4-plan.md` v3 — 本轮实算 **62 848 B / 440 行 / SHA-256 `b916d63ce7ccfc7c9697b28a8235582283000b1e32fee8427c4e1976d2d564ea`**，与报告 §1 一致。
义务表：`D:\tmp\b05-m4-obligations.md`（19 seq，机检原文），**19/19 逐行判，未抽样**。

判据 = 项目最高要求（五项原文）：

1. **功能完整**：本批负责的每条规则都落地，且落地有可运行证据（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）；单文件 ≤20000 B。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

**阻断汇总（2 条，均在 701 的放大交互面）**

- **F-1**（`PreviewDialog.vue:138-145`）切图把 `scaleMode` 重置为 `Original` 而 `scaleOn` 仍为 true → 在 `FitToPage` 放大态下导航一张后，`canNavigate({zoomed:true, mode:'Original'})` 恒 false，键/轮导航被永久拦下；冻结原件 `showNextPost`（`冻结:9391`—`:9405`）切图**不改**缩放态，不存在该锁死。方案 §2「切图唯一写点重置为原件默认 Original」与原件不符，且实现只重置一半，属方案缺陷未登记＋落地不自洽。
- **F-2**（`PreviewImage.vue:43,49,105-109`）放大态拖动产生的 `offsetX/offsetY` 只在 `load()`（`:75-76`，即切图）归零，`zoom-out` 路径（`PreviewDialog.vue:126-129`）只改 `scaleOn`＋归零角度 → 退出放大后图像保留位移；原件经元素切换（`img_detail_scale`→`img_detail_sample`，`冻结:9573`）天然复位。方案 §5.4 称偏移为「视觉瞬态」，实现不是瞬态。

两条均无任何用例（`preview.spec.js` 的 698/701 用例只走「Original 放大→退出放大」，从不覆盖 `FitToPage` 切图与拖动）。

---

## §1 义务表逐行（19 条）

> 漏句自查：义务表 19 个 `## seq` 段、19 条 `rule:` 原文行（`:6,:11,:16,:21,:26,:31,:36,:41,:46,:51,:56,:61,:66,:71,:76,:81,:86,:91,:96`）逐行对照，**判 19 / 漏 0**。每行判定均打开对应源码行与测试文件核对语义，非按报告转抄。

| seq | 实现位置 | 可运行证据 | 判定 |
|---|---|---|---|
| **663** GM-194 | `src/web/waterfall/WaterfallPage.vue:164-172`（沿用 651 锚点：服务端归页＋`scrollIntoView({block:'center'})`）；全 `src/` 无 `scrollRestoration`／`beforeunload` 字样（实测 grep 0 命中） | e2e `tests/e2e/waterfall/waterfall.spec.js:315 '663 F5 位置恢复沿用锚点路径…'`（先滚到非页首→reload→锚点卡在视口内，`history.scrollRestoration==='auto'` 前后各断言一次） | 已实现 |
| **690** GM-035 | `WaterfallCard.vue:11`（封面 `@click="$emit('open', card)"`）→ `WaterfallMasonry.vue:22` → `WaterfallPage.vue:25,360-363`；`PreviewDialog.vue:6-7`（`v-dialog fullscreen` ＋ `data-testid="preview-dialog"`）；`theme.js:11,16` 已登记 `VDialog` | e2e `preview.spec.js:41 '690 点击封面…'`（`page.url()` 不变、`preview-canvas` 可见、序号 `1/N`） | 已实现 |
| **691** GM-036 | `PreviewImage.vue:73-92`（`fetch` 字节→blob URL；`:81,:87` 两处按 `this.card !== card` 丢弃迟到响应；失败 `$emit('error')` 且不渲染破图）；`preview/hd.js:128-188`；`preview/routes.js:42-47`（200 原始字节＋`Content-Length`＋`Content-Type`） | e2e `preview.spec.js:52 '691 …本地已有原图优先'`（`src` 以 `blob:` 开头、占位 count=0）、`:61 '691 取图失败保持占位并给出如实原因'`（notice 含「高清原图获取失败」、`preview-image` count=0、占位可见）；集成 `hd-fetch.test.js:87 '691 远端取到高清…'` | 已实现 |
| **692** GM-037 | `preview-model.js:52-55 stepOf`（首尾 `Math.max/min` 夹住，不循环、不自动加载）；`PreviewDialog.vue:138-141`（`next === index` 即返回） | 单测 `preview-model.test.js:21 '692 步进严格按序列…'`；e2e `preview.spec.js:69 '692 …首尾停住，不循环'`（首张再向前、末张再向后两次停住） | 已实现 |
| **693** GM-038 | `preview/cache.js:18-25 evict`（条目数或总字节任一到顶，逐 `entries.keys()` 首个＝最久未用）、`:44-47`（写后 `evict()`）；不落表、不写盘、不碰 `local_file` | 集成 `preview-cache.test.js:102 '693 条目数限额…（LRU，非 FIFO）'`、`:120 '693 字节限额…'` | 已实现 |
| **694** GM-039 | `PreviewDialog.vue:102`（mounted 触发）、`:144`（切图触发）、`:183-194 prefetchNext`（末张 `next === index` 即返回，不发请求）；`cache.js:57-61 prefetch`＝同一 `get`，无独立队列；`preview/routes.js:50-58` | e2e `preview.spec.js:96 '694 …（末张不预取）'`（断言 POST 体 `{workId: 下一张, pageKey:null}`，末张 prefetches=0）；集成 `preview-cache.test.js:38 '694 预取＝同一 get…'`、`:48 '…失败不入缓存'` | 已实现（切图后「不产生第二次上游」段由集成覆盖，见 O-K） |
| **695** GM-067 | `hd.js:16-24 sniffContentType`、`:38-64 gifFrameCount`（按 0x2C 块计数）、`:77-86 webpIsAnimated`（ANIM/ANMF）、`:89-95 isAnimatable`（`isZip(bytes)`＋`gifFrameCount>1`，非扩展名单一判定）；`:140`（本地）、`:181-183`（远端）调用；`preview/routes.js:35` → 415 | 单测 `preview-format.test.js:37 '695 动画类排除…'`、`:45 '695 静态图放行…'`、`:52 '695 按内容判定：扩展名/声明类型与实际字节不一致时以字节为准'`；集成 `hd-fetch.test.js:102 '695 远端动图…不再尝试后续候选'`、`:123 '695 本地动图同样排除（按内容，不看扩展名）'` | 已实现（415 边界与「动画类已排除」文案无用例，见 O-D） |
| **696** GM-114 | **M1 已交付，本 M 仅回归**：`waterfall/reveal.js:13-15 absolutePathOf`＋`:17-23 revealByRelPath`；路由 `waterfall/routes.js:69-78`（`view.locateRevealTarget`→`revealByRelPath`，404 如实报）；`view.js:65-67`；`repository.js:139-142`（`revealTarget` 改为 `previewFacts` 派生，行为不变） | 集成 `tests/integration/waterfall/routes.test.js:35 '696 资源管理器定位'`；e2e `waterfall.spec.js:196 '24 卡片定位动作直达既有 reveal 端点…'` | 不涉及（非本 M 主落点）——**归类成立**：现实现位置与在用用例均已给出且仍在跑 |
| **697** GM-116 | `waterfall/prefs.js:41-44`（`0` 合法＝自动，`<0`／非整数 400 不落库）；`SettingsDialog.vue:13-31,129-160`（唯一控件＝`name="wf-columns"` 单选 0—8；`saveColumns` 成功才 `bumpColumnsRevision()`，失败只写文案）；`shell/store.js:301-310`（计数＋`bumpColumnsRevision()`＋`onColumnsChanged(cb)`，回调只带计数、不带列数值）；`WaterfallPage.vue:132`（mounted 订阅）、`:135`（beforeDestroy 退订）、`:179-187 fetchColumns`（`n>=1 ? n : null`） | 集成 `prefs-restart.test.js:56 '697 …0＝自动／固定值，重启原样恢复，非法值不落库'`（含白名单里 `column|layout` 键恰一个）；e2e `waterfall.spec.js:338 '697 …保存后即时生效、刷新保持、自动档回断点表'`（`repeat(3,1fr)`→`repeat(5,1fr)`→reload 仍 5→`0` 回 `repeat(3,1fr)`） | 已实现 |
| **698** GM-117 | `preview-model.js:60-68 keyIntent`（`preview.*` 三项＋固定别名 `a/A→prev`、`d/D→next`；`f/F` 落 `null`）；`:72-74 canNavigate`（`!(zoomed && mode!=='FitToPage')`）；`PreviewDialog.vue:164-176 onKeyup`（Esc→close、`passGate('keyGateAt')`、`canNavigate`）、`:177-181 onWheel`（`passGate('wheelGateAt')`、`canNavigate`）；`:68-69` 两个独立门值、`GATE_MS=500`（`:52`）；`hotkeys.js:14-16`、`:136-142`（作用域由绑定前缀推导） | e2e `preview.spec.js:114 '698 固定别名…未登记键不动作'`（`d`→2、`a`→1、`f/F/q` 不动、Esc 关闭）、`:138 '698 键/轮各持 500 ms 前导门…'`、`:146 '698/701 放大态（非 FitToPage）不换图…'`（键与滚轮各断言一次）；单测 `preview-model.test.js:29`、`:37` | 已实现（放大态切图状态不做一致性维护，见 F-1） |
| **699** GM-125 | `PreviewToolbar.vue:30-44`（悬停菜单 `tiers:[2,3,4]`，无其它项）；`PreviewDialog.vue:146-150 onDownload`（`downloadRequest`＋`$emit('download')`＋本机回执，不 `step`、不 `close`）；`preview-model.js:90-92 downloadRequest` | e2e `preview.spec.js:196 '699 下载只作用于当前所看图片…'`（notice 含「档位 3」、序号前后相等、dialog 仍可见） | 已实现（执行/落盘 `@B06`） |
| **700** GM-127 | `WaterfallPage.vue:366-368 closePreview`（只置 `preview=null`）；`PreviewDialog.vue:116-118`（close 只 `$emit`）；两组件无 `scrollTo`／`scrollIntoView`／`scrollTop`（实测 grep：`PreviewDialog.vue`、`PreviewImage.vue` 0 命中；`WaterfallPage.vue` 3 处均在既有 651／跳页／严格切换路径，不在关闭链） | e2e `preview.spec.js:210 '700 关闭后回到原浏览位置…'`（关闭前先确认 `scrollY>0`，关闭后差值 ≤2px） | 已实现 |
| **701** GM-140 | `preview-model.js:77-86 scaleStyleOf`（四档与原件 `scaleImgStyleMap:9467-9472` 逐值相同）；`PreviewDialog.vue:122-133`（`zoom` 写 `scaleOn/scaleMode`；`zoom-out` 置 false 并 `resetAngle(this.card)`；`rotate` 与原件 `rotateImg:9475-9478` 同：`scaleMode='FitToPage'`＋+90°）；`PreviewImage.vue:46-52`（只读档位）；`:94-109` 拖动 | 单测 `preview-model.test.js:51 '701 缩放样四档…'`、`:58 '701 退出放大归零…'`；e2e `preview.spec.js:171 '701 四档缩放按原件 scaleImgStyleMap 取值'`、`:146`（退出放大后 `rotate(0deg)` 且导航恢复） | **部分**：四档与「退出放大归零／关闭不归零」已实现；放大态切图（F-1）与拖动退出（F-2）两处行为与原件不一致且无证据 |
| **702** GM-162 | `hd.js:131-142`（`relPath != null` 即 `readBytes` 直读，`try/catch` 失败如实返回 `fetch_failed/read_failed`，不改用远端）；读盘路径＝`http/routes.js:70` 注入 `reveal.absolutePathOf`（唯一构造点 `reveal.js:13`） | 集成 `hd-fetch.test.js:59 '702 本地已有原图优先…'`（`srv.hits.length===0`）、`:72 '702 本地读盘失败：如实失败，不改用远端'`；e2e `preview.spec.js:52` | 已实现 |
| **703** GM-195 | `cache.js:63` 只返回 `{get, prefetch}`（无 clear/purge）；`preview/routes.js:25-60` 只有 GET hd ＋ POST prefetch | 集成 `preview-cache.test.js:150 '703 无清理入口…'`（`Object.keys(cache).sort()` 恰为 `['get','prefetch']`） | 已实现 |
| **704** GM-203 | `cache.js:29-38`（命中直接 `Promise.resolve(hit.result)`，即含原始字节的同一结果对象）、`:45`（写入 `result` 本体） | 集成 `preview-cache.test.js:28 '704 已取得即复用…'`（`second === first`、上游 1 次） | 已实现（复用段）；下载落 1an `@B06` |
| **705** GM-204 | `cache.js:40-53`（`inflight` 按 `${workId}#${pageKey ?? ''}` 共享，`finally` 删除） | 集成 `preview-cache.test.js:66 '705 在途共享…'`（并发两次 `calls===1`、两结果同一对象）、`:86`、`:94`（缺省与空串同指单页） | 已实现（共享段）；下载侧接线 `@B06` |
| **706** GM-205 | `cache.js` 无取消路径（无 `AbortController`／`cancel`，失败不入缓存）；`PreviewDialog.vue:104-107 beforeDestroy` 只移除两个监听，不中止在途 `fetch` | 集成 `preview-cache.test.js:155 '706 客户端断开不终止在途…'`（不 await 首个 `get`，随后命中、上游 1 次） | 已实现；保存到 1an `@B06` |
| **707** GM-225 | `preview-model.js:40-42 buildSequence`（`items.slice()`）；`WaterfallPage.vue:360-363`（每次打开重建快照，关闭置 null） | 单测 `preview-model.test.js:79 '707 序列快照…'`（`seq !== items`、`items.push(4)` 后 `seq.length===3`、重开取 4、`indexOfCard` 按实例身份） | 已实现（**方案 §6 另列的 e2e `'707 导航序列冻结'` 不存在**，见 O-A） |

---

## §2 gate 独立复跑（不听自报）

| # | 命令 | 实跑末行／关键行 | 判 |
|---|---|---|---|
| 1 | `node --test` | `ℹ tests 1022` / `ℹ pass 1021` / `ℹ fail 0` / `ℹ skipped 1` / `ℹ duration_ms 17384.2964` | **0 fail 成立**，与报告 `1022/1021/0/1` 一致 |
| 2 | 体积（`.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`，`src`＋`tests` 递归，`>20000 B`） | `CODE_FILES=422` / `CODE_COUNT=0`；最大 `waterfall.spec.js 19842`、`repository.js 19819`、`view.test.js 19732`、`counters-settlement.test.js 19506`、`WaterfallPage.vue 19135` | **count=0 成立**；`WaterfallPage.vue 19135 B` 与报告一致 |
| 3 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` | PASS |
| 3 | `node tools/verify-schedule.mjs` | `PASS S5 批次表与项数` / `PASS S6 后发需求对应 — 19 条` / `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` | PASS |
| 3 | `node tools/verify-batch-table.mjs B05` | `统计：未实现 42 / 已实现 53 / 待依赖 10 / （待填） 48` / `PASS BATCH-TABLE B05` | PASS |
| 3 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=951` | PASS |
| 4 | e2e（**未重跑**，按要求回读 spec） | 抽查 8 条报告引用用例，见下表 | 用例真实存在、断言与义务同向 |

**e2e 用例名抽查（报告引用 → 实文件）**

| 报告引用 | 实际位置 | 断言与义务是否相符 |
|---|---|---|
| `690 点击封面…` | `tests/e2e/waterfall/preview.spec.js:41` | 是（URL 不变＋dialog 可见＋序号） |
| `691 后台取到原图后替换预览…` | `preview.spec.js:52` | 是（`blob:` src＋占位消失） |
| `694 打开预览即预取下一张（末张不预取）` | `preview.spec.js:96` | 是（POST 体 workId＝下一张；末张 0 次） |
| `699 下载只作用于当前所看图片…` | `preview.spec.js:196` | 是（序号不变＋不关闭＋回执含档位） |
| `663 F5 位置恢复沿用锚点路径…` | `waterfall.spec.js:315` | 是（非页首→reload→锚点卡在视口内） |
| `697 列数单一设置…` | `waterfall.spec.js:338` | 是（3→5→reload 5→自动回 3；控件同名单选 9 项） |
| `B05-R3/seq 5 标签外链…` | `tag-display.spec.js:99` | 是（实参 `https://yande.re/post?tags=touhou`，站点非 `p.source`） |
| `REQ-D019-1 预览内旋转…` | `rotate-download.spec.js:142` | 是（封面/预览同源、关闭不归零、退出放大归零） |

**自报与实跑差异（单列）**

1. 报告 §0「方案缺陷登记：无」**不成立**：F-1 的根在方案 §2「切图唯一写点重置为原件默认 Original」——该条与冻结原件 `showNextPost`（`冻结:9391`）相反，且施工只重置 `scaleMode` 未重置 `scaleOn`，落地即锁死。属应登记未登记。
2. 报告 §2 的 707 只给单测；方案 §6 明列 `preview.spec.js::'707 导航序列冻结'`，实无该用例（O-A）。
3. 报告 §2 695 引 `T/I/hd-fetch.test.js::'695 排除返回 415'`，实际用例名为「远端动图：判 animatable_excluded…」，且不覆盖 HTTP 415 与客户端文案（O-D）。
4. 其余自报数字（1022/1021/0/1、`CODE_COUNT=0`、四校验器 PASS、方案指纹）与实跑**一致**；e2e 326 未复跑，不作判定依据。

---

## §3 方案契约 §5.3—§5.6

| 契约 | 实读 | 判 |
|---|---|---|
| **§5.3** `canNavigate({zoomed,mode})` 纯函数、无副作用 | `preview-model.js:72-74`：单表达式 `!(zoomed && mode !== 'FitToPage')`，不读模块态、不写任何状态；`PreviewDialog.vue:173,179` 两通道各调一次 | **符合** |
| **§5.3** 其余纯函数 | `buildSequence:40`（slice）、`indexOfCard:46`（findIndex）、`stepOf:52`（纯算术）、`keyIntent:60`、`scaleStyleOf:84`、`downloadRequest:90`、`hdUrlOf:95` 均无外部写 | 符合 |
| **§5.3** `resetAngle` 为唯一归零写口 | `preview-model.js:33-36`；`state.angles` 写点全仓仅 `rotate90:26` 与 `resetAngle:34`；调用方仅 `PreviewDialog.vue:128`（`zoom-out`）；`step`／`close`／`rotate` 均不写 0 | **符合** |
| **§5.4** 两通道前导门各持、前导独发 | `PreviewDialog.vue:68-69`（`keyGateAt`／`wheelGateAt` 两字段）、`:157-163 passGate(field)`（时间戳前导）、`:172`（键）、`:178`（轮）；`GATE_MS=500`（`:52`）对应原件 `冻结:9535`／`:9540`（两处 `debounce(...,500,true)`）；工具条/侧边按钮（`PreviewDialog.vue:34-38`、`PreviewToolbar.vue:24,28-29,38,45`）直接 `dispatch`，不套门，与原件显式按钮路径（`冻结:9685`／`:9688`）一致 | **符合**（`onWheel` 先过门后过守卫，窗口内的无效事件也消耗门；与原件 debounce 包裹整体函数的语义等价，不构成缺陷） |
| **§5.4** 缩放态单点（Dialog 持、Image 只读） | `PreviewDialog.vue:63-65` 持有 `index/scaleOn/scaleMode`；`PreviewImage.vue:35-41` 只有 props，data 无档位；写点全在 Dialog 内（`:122-125`／`:132`／`:143`） | **符合** |
| **§5.4** 提示唯一写点、不上抛 page | `PreviewDialog.vue:66 notice`；唯一写点 `:149`（下载回执）与 `:152-156`（`onImageError`）；`WaterfallPage.vue:53-59` 只传 `cards/start`，无 `notice` prop、无副本 | **符合**（`not_ready` 一档无生产者，实现只有两态——见 O-L，实现更合第 4 项） |
| **§5.5** 三个构造点各一处、站点只来自 `target_domain` | `external-links.js:22-27 tagHref`（`TAG_PATH` 仅 Y/D）、`:30-35 postPageHref`（`POST_PATH` P/Y/D）、`:39-42 sourceWorkHref`（`originUrl` 原样，空串→null）；站点读取点 `:17-19` 唯一，取自行 `siteOrigin`；服务端 `view.js:26`（`{...row, siteOrigin: siteOriginOf(row.source)}`）＋`domain.js:24`（`adapterRegistry.getState(source)?.target_domain ?? null`）；`PreviewToolbar.vue` 全文无 URL 拼接、不读 `origin_url` | **符合** |
| **§5.5** `p.source` 为空不得当作「无站点」 | 集成 `external-links.test.js:33 'Y 行回链为空：站点事实仍在…'`（`originUrl:null` 时 `postPageHref`/`tagHref` 仍成立、`sourceWorkHref` 为 null）、`:43 'D 行回链为空串…'`；四类输入（Y/D × 指 Pixiv／为空）齐 | **符合** |
| **§5.6** 列数信号无值、唯一订阅入口 | `store.js:301-304 bumpColumnsRevision`（不接收列数值参数，自增计数）；`onColumnsChanged:307-310` 为唯一订阅导出，全仓订阅方仅 `WaterfallPage.vue:132`（grep 实测 1 处）；失败路径 `SettingsDialog.vue:151-154,157-159` 只写文案不发信号 | **符合**（回调带的是 revision 计数而非列数值，与 `bumpCrawlRevision:203-206` 同法；「0→自动」的双处映射见 O-H） |
| **§5.6** 消费方重读同一偏好 | `WaterfallPage.vue:179-187 fetchColumns`（GET 同一键→`n>=1 ? n : null`）；e2e `waterfall.spec.js:338` 实测「保存即变列、reload 保持、自动档回断点表」 | **符合** |

---

## §4 结构五条

| 项 | 实读结论 |
|---|---|
| **① 依赖接口不依赖实现** | M4 新增/改动文件的 import 全部落在对方导出面：`http/routes.js:18-26` 只 import 各域工厂；`hd.js:8-10` 只用 `failure.classifyOutcome/outcomeFromResponse/previewFallbackPermitted`、`sort-key.displaySourceOf`、`http-get.httpGet`；`PreviewDialog.vue:45-49`、`PreviewToolbar.vue:65-67`、`PreviewImage.vue:31` 只用 `preview-model`／`external-links`／`tag-cn`／`waterfall-model` 的导出函数。**未发现读写对方内部字段**（`hd.js` 只读 `facts.versions` 行字段，`facts` 由 `repository.previewFacts` 公开面给出）。唯一跨模块函数 `displaySourceOf` 是纯函数，方案 §3 行 2 明文要求，不构成实现依赖。 |
| **② 单一职责** | 新文件 8 个各一句话成立：`preview/hd.js`（取图与候选链）、`preview/cache.js`（容量/在途）、`preview/routes.js`（参数与响应写）、`waterfall/domain.js`（域装配）、`PreviewDialog.vue`（开合/导航/缩放态/提示）、`PreviewImage.vue`（字节渲染与拖动）、`PreviewToolbar.vue`（工具条与三类外链消费）、`tag-cn.js`（译名查表）。`WaterfallPage.vue` 19135 B 新增的两段（预览开合 `:358-371`、列数订阅 `:130-136,179-187`）均为页面壳职责内的接线，无第二领域逻辑；但余量仅 865 B（O-J）。 |
| **③ 组合优先于继承** | 全仓 `extends` 实测 2 处，均为存量、均不在 M4 改动集：`src/server/library/renamer.js:37`（`class UndoFailure extends Error`，B03 存量）、`tests/unit/web/exit-flow.test.js:51`（测试假类 `CountingSource extends FakeEventSource`）。M4 新增/改动文件 **0 处 `extends`**。 |
| **④ 状态纪律** | 新增可变状态逐项对方案 §2 登记表：`preview-model.js:16 state.angles`（登记）、`tag-cn.js:8 state.map`（登记）、`store.js:76 columnsRevision`＋`:299 columnsListeners`（登记）、`preview/cache.js:14-16 entries/inflight/totalBytes`（登记）、`waterfall/routes.js:24 tagCn`（登记为「装配时一次读入的只读对象」）。组件内 `PreviewDialog`（index/scaleOn/scaleMode/notice/toolbarVisible/keyGateAt/wheelGateAt）、`PreviewImage`（objectUrl/offsetX/offsetY/drag）、`SettingsDialog`（draft/columnsDraft）均为实例态，方案 §2 表下注明「组件内瞬态不入本表」。**未登记模块级可变状态：0 项**。 |
| **⑤ 单一权威实现** | 高清取图：客户端地址构造仅 `preview-model.js:95-98 hdUrlOf`（`PreviewImage.vue:78` 消费），服务端取图仅 `hd.js`；二进制出网仅 `httpGet`（白名单已登记 `hd.js`，`egress-whitelist.test.js:34`）。列数：值只在 `ui_pref`＋`WaterfallPage.columns`，跨组件只有无值信号。角度：写点仅 `rotate90`／`resetAngle`。外链：三构造点唯一。文件匹配／路径构造：`previewFacts` 派生 `revealTarget`，`absolutePathOf` 单点。**未发现第二权威实现。** |

---

## §5 施工方自述的 3 处「收口动作」

| # | 动作 | 判定 | 依据 |
|---|---|---|---|
| 1 | `PreviewImage` 改收 `card`、自带 `hdUrlOf` | **必要，未复制取图逻辑** | `PreviewImage.vue:31,78` 只调用 `preview-model.hdUrlOf`（唯一地址构造点），组件内无第二份 URL 拼接；`egress-whitelist.test.js:76-98` 的机检因此可成立（该文件唯一一次 `fetch` 的实参必须由 `hdUrlOf` 构造）。行为面 e2e 691/701/699 通过。判「必要」。 |
| 2 | 删除 `indexOfCard` 缺项回退 | **必要，但方案正文未同步** | 调用方仅 `WaterfallPage.vue:362`，传入卡来自同一次 `buildSequence(this.items)`（`:361`），身份必在；全仓无第二调用方。删后无不可达分支残留（`findIndex` 自然返回值），导出仍有真实调用方（非零读者）。**但方案 §5.3（`m4-plan.md:203`）仍写「不存在时 0」**，代码返回 `-1`（O-F）；若 `start=-1` 可达，`card` 为 `undefined` 会在 `hdUrlOf` 抛错——现调用链不可达，故不阻断，需回写方案文本或以断言固化。 |
| 3 | 去 `hide-overlay`、两色值入 `tokens`、补 `--pt-radius` | **必要，未造新视觉语言** | 新色值 `tokens.json` `waterfall.previewButtonBackgroundDark = rgba(186, 104, 200, 0.7)` 与冻结原件 `.theme--dark .img_detail_btn_color .v-btn{background-color:#ba68c8b3!important}`（自定义样式 `:66`，`b3`＝0.7）逐值相同；浅色走既有 `colors.light.{accent,primary}`＝`#c2e7ff`／`#1a73e8`，同原件浅色规则（`.theme--light .img_detail_btn_color .v-btn{background-color:#c2e7ff;color:#1a73e8}`）；`--pt-radius`＝`tokens.waterfall.cardRadiusPx`（4px）与原件 `.virtual-waterfall` 4px 同源。未引入新配色体系或新间距刻度。判「必要」。 |

---

## §6 观察 16 条（`m4-plan-second-review-r3.md` §3 仍挂项）

| 编号 | 判定 | 落点 |
|---|---|---|
| O-2 POST 预取未标选择 | 可接受 | 预取＝`cache.js:57-61` 同一 `get`，无独立队列/累计；`preview/routes.js:50-58` 只登记。文档层。 |
| O-3 替代方案未逐项明列 | 可接受 | 文档层；实现未增分支（§9 P1—P13 已有取舍与自证）。 |
| O-5 readBytes 提供方 | 已按方案落实 | `http/routes.js:69-70`：`readBytes: (relPath) => fs.readFileSync(reveal.absolutePathOf(relPath))`；路径唯一在 `reveal.js:13-15`，未另写文件匹配。 |
| O-6 HD／cache 构造点 | 已按方案落实 | `http/routes.js:64-72` 每进程各构造一次；测试夹具同型（`_waterfall-fixture.js:34-35` 用同一 `createAdapterRegistry`＋`createWaterfallDomain`）。 |
| O-7 WaterfallPage 体积 | 已按方案落实（余量薄） | 19135 B < 20000 B，余 865 B；新增内容为预览开合与列数订阅两段接线，未压缩。后续 M5 再叠须先按功能拆（O-J）。 |
| O-11 移动端浮动标签位置 | 仍挂／可接受 | `PreviewToolbar.vue:182-193` 沿用 `.img-detail-tags`（bottom 12px）；原件 `detail-buttons-bottom` 切换开关（自定义样式 `:66`）属未建设置项，本 M 不引入，不构成缺漏；无移动位置断言。 |
| O-12 远端 HD 成功证据 | 已如实登记（Y/P 环境不可达） | `artifacts/B05/evidence/hd-url-probe.md`：D 端到端 200（`file_url`→`image/jpeg` 310 625 B）；Y 连接超时、P 无凭据不可认证探测。实现未加回退，解析链由本机桩集成覆盖。属环境限制下的如实降级，不阻断；网络恢复后按同命令复验。 |
| O-15 单页 pageKey 归一 | 已按方案落实 | HTTP 边界 `preview/routes.js:13-17`（空串/缺省→null）；仓库入口 `repository.js:106-107`；缓存键 `workId#`（`cache.js:28`）不产生第二份；集成 `preview-cache.test.js:94`。 |
| O-18 VDialog 滚动锁 | 已按方案落实 | e2e `preview.spec.js:210` 实测关闭前后 scrollY 差值 ≤2px；`persistent` 保留、`hide-overlay` 移除，未新增关闭定位策略。 |
| O-19／O-S1 F5 采样点 | 已按方案落实 | e2e `waterfall.spec.js:315`：先滚到非页首（非页首由同族 700 用例同型做法承接）→reload→锚点卡在视口内→`scrollRestoration` 两次断言 `'auto'`；未改 651 策略。本工程仅 grid 布局，「独立旧版布局对照」无第二布局可对照，不另立策略。 |
| O-r2-4 error(reason) 取得 | 已按方案落实（415 段无用例） | `PreviewImage.vue:79-91` 用 `fetch` 读状态与字节：415→`animatable_excluded`，其余非 2xx→`preview_fetch_failed`；`PreviewDialog.vue:152-156` 映射文案。不凭破图事件猜原因。 |
| O-S4 indexOfCard 缺项回退 | 已按方案落实（代码侧）／方案文本未同步 | 回退已删（§5-2）；调用链保证卡在快照内。`m4-plan.md:203`「不存在时 0」需回写（O-F）。 |
| O-I2-01 dispatch 与门范围 | 已按方案落实 | 只有 `onKeyup`／`onWheel` 过 `passGate`＋`canNavigate`；工具条与侧边按钮直接 `dispatch`，与原件显式按钮路径一致。 |
| O-I2-02 siteOriginOf 与 view 形参 | 已按方案落实 | `domain.js:12,20-27` 新形参 `adapterRegistry` → 注入 `siteOriginOf`；`view.js:12,26` 逐行补 `siteOrigin`；`_waterfall-fixture.js:34-35` 同型接线，不另造站点常量。 |
| O-I2-03 P 路径引用精度 | 可接受（文档层） | 值正确 `/artworks/`（`external-links.js:14`）；集成 `external-links.test.js:53` 实测。引用行号属文档。 |
| O-I2-04 Dialog 监听/计时器销毁 | 已按方案落实 | `PreviewDialog.vue:99-107`：mounted 装 `keyup`/`wheel`，beforeDestroy 逐个移除；两门为时间戳字段（`:68-69`），无待清理 timer，无跨会话共享。 |

本轮另发现 12 条非阻断观察（不计入上述 16 条）：**O-A** 707 缺 e2e（方案 §6 明列）；**O-B** 691 迟到响应丢弃仅代码读、组件销毁后迟到响应会新建 blob URL 不 revoke；**O-C** 690 未断言 `window.open` 未被调用；**O-D** 695 的 415 边界与「动画类已排除」文案无用例；**O-E** `createHdFetcher` 未接方案 §5.2 的 `now` 形参（`hd.js:111`，无消费者）；**O-F** `indexOfCard` 返回 `-1` vs 方案「0」；**O-G** P 站标签仍渲染可点 `<button>`（`PreviewToolbar.vue:49-60`），与原件 `toTagsPage`（`冻结:9282-9289` 仅 Y/D 分支）同型，与方案 §5.4/§5.5「不渲染可点元素」措辞不一——实现合原件，文本需收敛；**O-H** 「0→自动」映射在 `SettingsDialog.vue:129-138` 与 `WaterfallPage.vue:179-187` 各一处（用途不同：回填 vs 渲染，未成第二仓库）；**O-I** `WaterfallPage.vue:371 download() {}` 空接缝，载荷被丢弃（方案 §5.4 已登记，`@B06` 接线时收敛）；**O-J** 体积余量 `WaterfallPage.vue` 865 B、`repository.js` 181 B；**O-K** 694 e2e 只证「发出预取」，未证「切到该张不再取图」（由集成覆盖）；**O-L** 方案 §5.4 列三档提示（含 `not_ready`），实现只两态且缺的那态无生产者（实现更合第 4 项）。

---

## §7 五项逐条表态

**1. 功能完整 — 不成立（1 条 seq 部分交付）**　19 条 seq 中 18 条有可运行证据并逐行核对语义相符；`701` 判**部分**：四档样式（`preview-model.js:77-86` 对 `冻结:9467-9472` 逐值）与「退出放大归零／关闭不归零」（`PreviewDialog.vue:126-132`、单测 `preview-model.test.js:58`、e2e `preview.spec.js:146`）成立，但放大态切图状态不自洽（`PreviewDialog.vue:143` 只重置 `scaleMode`、不重置 `scaleOn`，致 `preview-model.js:72-74` 守卫锁死后续导航）与拖动位移不随退出放大复位（`PreviewImage.vue:49` 渲染 `translate`，仅 `:75-76` 切图时归零）两处与 `冻结:9391-9405`／`:9493-9497`＋`:9573` 不一致，且无用例。另 `696` 按「不涉及」归类成立（现实现 `reveal.js:13-23`／`waterfall/routes.js:69-78`，在用用例 `routes.test.js:35`、`waterfall.spec.js:196`）。未交付子段归属齐（699/704/705/706 执行落盘、691 封面本体、695 封面列表侧 → `@B06`；seq 128 → `@B08`）。

**2. 模块化 — 成立**　依赖接口：新增文件 import 全落导出面（`http/routes.js:18-26`、`hd.js:8-10`、`PreviewDialog.vue:45-49`），无深引用内部路径/字段。单一职责：8 个新文件各一句话成立（§4②）。组合优先：M4 改动集 `extends` 计数 0（全仓仅 2 处存量）。状态纪律：新增模块级可变状态 5 项全部在方案 §2 登记表内，未登记 0 项。单文件 ≤20000 B：实测 `CODE_COUNT=0`，最大改动文件 `WaterfallPage.vue` 19135 B。

**3. 禁止补丁套补丁 — 成立**　同一规则单一实现：HD＝`preview/hd.js`；容量/TTL/在途＝`preview/cache.js`；导航序列/步进/守卫/缩放样式/下载载荷/高清地址＝`preview-model.js`；角度写入＝`rotate90`＋`resetAngle`；列数＝`ui_pref`＋`WaterfallPage.columns`＋无值信号；外链＝`external-links.js` 三构造点；站点事实＝`source_adapter.target_domain`（`domain.js:24`）；路径＝`reveal.absolutePathOf`；本地文件匹配＝`repository.previewFacts`（`revealTarget` 改派生而非新增，`repository.js:139-142`）。未发现覆写层、兼容 shim 或旁路；`http-get` 的 `binary` 为可选参数，缺省路径零改动（`http-get.js:41,73-74`）。

**4. 禁止给不存在的东西加判定、校验 — 成立（1 处遗留空接缝）**　`cache.js:63` 只导出 `get/prefetch`（无清理入口）；`preview/routes.js` 无 purge 路由；预取复用同一 `get`（无独立队列）；`hd.js:98-104 isTemporaryOutcome` 只包既有 `classifyOutcome`，未复制 `TEMPORARY` 集合；动画判定只在确有字节时进行（`:140,181`）；URL 解析为空即候选不可用（`:163-166`），不造回退分支；外链无站点事实即 `null`（`external-links.js:25-26,33-34,41`）；`indexOfCard` 缺项回退已删。遗留：`WaterfallPage.vue:371 download() {}` 空接缝（O-I，方案 §5.4 已登记，不阻断）。

**5. 必须留下良好的修改空间 — 成立（两处余量提示）**　容量/TTL 只在 `cache.js:18-25,31-36`；四档只在 `scaleStyleOf`，档位只在 `PreviewDialog.vue:63-65`；键位只在 `hotkeys.js:14-16`＋`keyIntent`；守卫只在 `canNavigate`；外链站点/路径只在 `external-links.js:13-14`＋`domain.js:24`；列数映射在 `fetchColumns`、触发只一条无值信号；角度只在 `state.angles`。改动面与方案 §10 一致。余量提示：`WaterfallPage.vue` 余 865 B、`src/server/waterfall/repository.js` 19819 B（余 181 B）——M5 再叠前须按功能预拆（O-J）。

---

## §8 指纹实算与收尾自检

| 项 | 实算 |
|---|---|
| `artifacts/B05/m4-plan.md` 字节 | 62 848 |
| 行数 | 440 |
| SHA-256 | `b916d63ce7ccfc7c9697b28a8235582283000b1e32fee8427c4e1976d2d564ea` |
| 与报告 §1 声明 | 三项全一致 |

**本轮执行的只读命令（全部在允许面内）**
`sha256sum artifacts/B05/m4-plan.md`、`wc -c/-l`、`node --test`、`node tools/verify-batch-plan.mjs`、`node tools/verify-schedule.mjs`、`node tools/verify-batch-table.mjs B05`、`node tools/verify-readers.mjs`、`Get-ChildItem` 体积统计、`git status`／`git diff --stat`、`grep`／`sed` 读源码与测试、`find -newermt` 定 M4 改动集（51 个文件）。**未跑 Playwright 全量**（e2e 结论以报告用例名回读 spec 原文核对）。

**自检声明**
- **未改任何产品/测试文件**：本轮只读 `src/`、`tests/`、`ledger/`、`artifacts/`；唯一写入为本文件。`git status` 中 `src/`／`tests/` 的改动均为施工方已有状态（M2/M3/M4 尚未提交），本轮未新增、未回滚、未格式化。
- 未改被审方案与义务表；`m4-plan.md` 未被触碰（指纹与报告一致可证）。
- 未提交、未连生产、未使用任何凭据。
- 观察项 O-A—O-L 均不占阻断位、不折算轮次。

**结论**：`FAIL/2`。整改面＝F-1／F-2 两处功能修正，加上三处文本同步（方案 §2「切图重置为原件默认 Original」条款、方案 §5.3 `indexOfCard` 返回值、报告 §0「方案缺陷登记：无」），并补 701「FitToPage 放大态切图后仍可导航」与「拖动后退放大复位」两条用例；其余 18 条 seq 与结构四条不动。

M4_BUILD_FIRST_REVIEW: FAIL/2
