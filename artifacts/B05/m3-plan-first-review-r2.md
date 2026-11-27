M3_PLAN_FIRST_REVIEW: FAIL/2

# B05 M3 施工方案 · 一审 r2（复审 v2）

审核对象：`artifacts/B05/m3-plan.md`（v2，286 行，已整体重写）
上一轮：`artifacts/B05/m3-plan-first-review-r1.md`（B-01…B-07 阻断，O-01…O-14 观察）
义务判据：`D:\tmp\b05-m3-obligations.md`（41 条逐句原文，唯一来源）
规则权威：`_intake/extracted/R275_D018/02_现行规则原件_已修正/`（只读）
日期：2026-11-16　判据回原件，不因「已按上轮意见改」而免检。

---

## §1 B-01…B-07 闭合表

| 阻断 | v2 落点 | 判定 | 依据（对原件/对现存代码） |
|---|---|---|---|
| **B-01** 单一来源重复 | §2 L28—38 状态归属表；§4.2 L87—91；§4.3 L96 | **闭合** | 路由→`main.js` 唯一、`store` 不存、`getShell` 不返回；七项→`topbar-model.ACTIONS` 唯一；主题→`theme-state` 唯一，`theme.js` 删 `dark:false`、`SourceButtons` 删局部 `dark`；显隐→`store.shell`；页数→`store.waterfallView`；`AppBar` 删除且 `git grep AppBar=0`。逐项对上 r1 要求。 |
| **B-02** 退出依赖假前提 + 归属矛盾 | §3 L54—55；§4.1 L78—79；§5.4 L171—184 | **闭合** | 删除「B04 既有退出端点」；`src/server/lifecycle/routes.js`（`POST /api/exit`）与 `src/web/shell/exit-flow.js` 均进新建清单；协议写明落盘/停自有进程/失败如实/防重入/不按进程名批杀。r1 的三处矛盾（新/复用/无归属）已消除。 |
| **B-03** 设置面未归属 | §3 L56；§4.1 L80；§4.2 L86 | **闭合** | `SettingsDialog.vue` 进新建清单（11 个之一）；`App.vue` 宿主；职责＝日志入口＋主题＋键位，明写**不含语言切换**；依赖表第 9 项消费方＝顶栏第六项、日志迁移。 |
| **B-04** 下载入口无落点/无依赖 | §2 L35；§6 L224、L226；§7.1 L260 | **闭合** | 七项目标面标 `@B06`；§7.1 登记 `depends`；§6 断言降为「只验相邻与渲染，不验目标页」，并写「不得写成目标页已可验」。 |
| **B-05** PageInput↔WaterfallPage 契约不足 | §2 L34；§3 L50；§5.2 L127—145；§4.2 L90 | **闭合（主体）** | 新增 `store.waterfallView`＋`pendingSeek`；通道契约写明「PageInput 只写 `pendingSeek`→WaterfallPage watch→调 M1 `seekPage`→同一次赋值写回 `page/pageCount/pageCountKnown` 并清 `pendingSeek`」；`shouldResetScroll` 改为 `evt{kind,visible}`。残留契约瑕疵见 **N-04**（不计阻断）。 |
| **B-06** seq 85 可配置键位未覆盖 | §1 L19；§3 L57；§5.5 L189—196；§6 L208 | **闭合** | `DEFAULT_BINDINGS`＋`loadBindings/saveBindings`（`ui-prefs` 白名单）＋`validateBinding`（冲突返回）；`SettingsDialog` 承载键位配置；§6 断言「默认键位可改、冲突被拒」。现有 `waterfall/prefs.js:12` 已有 `WATERFALL_HOTKEYS` 键与值校验，落地有承载。 |
| **B-07** seq 118 Esc 层级未覆盖 | §5.2 L153—154；§6 L221 | **闭合** | 明写「Esc 只消费页码草稿层级、不得 `stopPropagation` 到全局、不劫持 F13/G91/详情/模态关闭优先级、绝不传播为 S12、更高优先级对话框开启时不处理」；失焦另列「丢草稿、不取消已提交、编辑期滚动不造失焦」。 |

---

## §2 新发现（v2 引入）

### N-01（阻断）　`src/server/lifecycle/routes.js` 未进组合根，且 `main.js` 只剩 77 B——端点要么未接线、要么破 20 KB

- **方案原文位置**：§3 依赖表 L54「`src/server/lifecycle/routes.js`（`POST /api/exit`）｜G4｜`exit-flow.js`」；§4.1 L79 将其列为新建；§4.2「增量（6 个）」L82—91 **不含 `src/server/main.js`**。
- **事实**：`wc -c src/server/main.js` = **19923 B**（距 20000 B 上限 77 B；与 `artifacts/B05/m2-stage1-closeout.md` §5 一致）。全部路由在 `main.js:279—320` 的 `routes` 数组展开；无自动发现机制。
- **判据**：新增 `POST /api/exit` 必须在 `main.js` 增加 `import { createLifecycleRoutes } from './lifecycle/routes.js';`（约 65 B）与 `...createLifecycleRoutes({ ... }),`（约 40 B），合计已超 77 B。方案既未把 `main.js` 列入增量文件，也未给出拆分方案（把现有路由装配移出组合根）。按 v2 施工，`/api/exit` 不可达；若强行接线，`pre-commit LIMIT=20000` 必拒。违反最高要求 2（单文件上限）与最高要求 1（seq 109 无可运行证据）。
- **要求**：把组合根改动写入 §4.2，并先按功能边界拆分 `main.js`（例如把既有路由装配抽到独立模块），再挂 `createLifecycleRoutes`；或明确 `POST /api/exit` 的替代接线点（不得是 dashboard 专用工厂）。同时给出 `createLifecycleRoutes` 的注入签名（至少 `server`/关闭回调）。

### N-02（阻断）　`waterfallView` 与既有 `waterfallUi.page` 两处表示；`pageCountKnown` 与 `pageCount:null` 语义重复

- **方案原文位置**：§2 L34「页数 / 末页是否已知 / 当前页｜`store.js` 的 `waterfallView` 段（**唯一持有者**）」；§3 L50「`store.js` 新增 `waterfallView` **投影**与 `pendingSeek`」；§4.2 L87「`store.js` 加 `shell` 与 `waterfallView` 两段；不存路由、不存主题、不存七项表」；§5.2 L127—132 `waterfallView = { page, pageCount:number|null, pageCountKnown:boolean, pendingSeek }`。
- **事实**：现存 `src/web/shell/store.js:65—70` `waterfallUi` 已有 `page:1`；`store.js:259—264` `setWaterfallView({viewId,version,page})` 写入 `wf.page`。`src/web/waterfall/WaterfallPage.vue:68` 另有局部 `pendingPage` 作在途守卫。方案只写「加 `waterfallView`」，**未声明移除 `waterfallUi.page`、改写 `setWaterfallView`、或替换 `pendingPage`**。
- **判据**：
  1. 若照字面「加」：`page` 同时存在于 `waterfallUi.page`（由 `setWaterfallView` 写）与 `waterfallView.page`（由 `WaterfallPage` 写），同一事实两处表示——直接违反最高要求 5，也与 §2 自设的「唯一持有者」矛盾；「投影」与「唯一持有者」两种定性本身不自洽。
  2. `pageCount:number|null`（`null`＝未知）与 `pageCountKnown:boolean` 是同一事实的两种编码；`null` 已足以表达未知，布尔为冗余第二表示。
  3. `pendingPage`（在途目标）与 `pendingSeek`（待执行目标）重叠，方案未声明谁取代谁。
- **要求**：三选一并写死——(a) 把 `page` 从 `waterfallUi` 移入 `waterfallView` 并改写 `setWaterfallView`，删 `waterfallUi.page`；(b) 保留 `waterfallUi.page` 为唯一存储，`waterfallView` 只做只读投影并删「唯一持有者」表述；(c) 其它单一归属。`pageCountKnown` 删除或改为派生（`pageCount !== null`）；`pendingPage` 与 `pendingSeek` 只留一个，并在 §4.2 明写删除/替换。

### N-03（观察）　`MAX_DIGITS=7` 未标 `[选择]`

- **方案原文位置**：§5.2 L137「复用 page-input-model 的 `MAX_DIGITS=7`，避免无界解析」。
- **判据**：seq 117 只要求「合理的长数字安全处理」，具体 7 位是方案选择；`AGENTS.md` §4.4「原件没写的才叫选择：必须标 `[选择]` 并写明理由与替代方案；未标的 `[选择]` 视为越权」。应标 `[选择]` 并给替代（如按服务端 `pageCount` 上限推导、或 6/8 位对比）。
- **要求**：补 `[选择]` 标注与理由/替代；不影响主判定。

### N-04（观察）　`shouldResetScroll` 仍无法判定 `visible:false→true`

- **方案原文位置**：§5.1 L111—113「`shouldResetScroll(evt:{kind:'enter'|'route'|'render', visible:boolean})`……`visible` 由 false→true 时为 true」。
- **判据**：纯函数只拿到当前 `visible`，拿不到前值，无法判断「由 false→true」。`kind:'enter'` 可覆盖路由重进，但「顶栏隐藏→重显」不是路由事件。r1 B-05 第 3 子点未实质闭合（主体通道已闭合，故不重复计阻断）。
- **要求**：加 `prevVisible`，或把 `kind` 扩为 `'reveal'`（由调用方在可见性翻转时显式传入），或拆成「路由重置/重显重置」两个判定。

### N-05（观察）　`/api/exit` 的「已登记身份」与「检查点」无既有承载

- **方案原文位置**：§4.1 L79、§5.4 L172—176、§8 L285。
- **判据**：`src/server` 无进程登记表；唯一 `spawn` 是 `waterfall/reveal.js:16` 的 `explorer`（detached，非自有可管理子进程）；无「检查点」机制（`checkpoint` 仅出现在 `account-health/probe-plan.js:23` 的探针计划语义）。方案写「按已登记身份停自建附属进程」「保存检查点」，但未给承载。**不判越权**——seq 109 明确授权整应用退出，且方案禁止按进程名批杀；属可施工性不足。
- **要求**：明确「无自建附属进程时跳过」，检查点复用现有 DB/任务表写入；若确需进程登记，写入文件归属。

### N-06（观察）　`getShell()` 仍为「若保留」的条件面

- **方案原文位置**：§2 L38「`getShell()` 若保留，只做只读组合」。
- **判据**：方案未给出调用方或返回形状；若无调用方即为无读者公开面（最高要求 4）。建议直接删除或写死调用方与形状。

### N-07（观察）　`SettingsDialog` 的主题切换与顶栏第四项重复入口

- **方案原文位置**：§4.1 L80「`SettingsDialog`……主题切换」；§5.1 L107 顶栏第四项 `theme`。
- **判据**：主题当前值单源（`theme-state`）不构成状态重复，但同一动作出现两个 UI 入口，原件未要求设置面再放主题开关（seq 108 只锁定顶栏第四项）。属可选冗余，建议设置面只放日志＋键位，或明确这是便捷入口。

### N-08（观察）　退出确认框无组件归属

- **方案原文位置**：§4.2 L86「`App.vue`……退出确认框宿主」；§3 L55「`exit-flow.js` + 确认框」。
- **判据**：`exit-flow.js` 是 JS 模块，确认框需 Vue 组件；§4.1 新建 11 个中无确认框组件。可由 `TopBar.vue` 内联，但方案未写。建议在 §4.1 注明承载文件（内联于 `TopBar` 或独立 `ConfirmDialog.vue`）。

### N-09（观察）　seq 106 断言仍缺「不改路由/页面/筛选/勾选/位置/后台状态」

- **方案原文位置**：§6 L209。
- **判据**：原件 seq 106（L13）明文「只在用户实际滚动时改变工具栏可见性，不改当前路由、页面/筛选、画师勾选、作品位置、下载抓取等后台状态」。v2 断言补了点击/输入/选择/聚焦、遮挡、减动态、弹窗/详情，但未列该状态清单。非 v2 新丢（r1 亦缺），但仍是覆盖缺口。

### N-10（观察）　seq 85 未列「预览前/后一张、关闭预览」默认键位

- **方案原文位置**：§5.5 L189—196。
- **判据**：原件 seq 85（L7）末段要求这些现有操作的默认键位保持直观并可自定义；v2 的 `resolveKey` 作用域只列 `list/pageInput/waterfall/other`，未点名预览键。建议在 `DEFAULT_BINDINGS` 列出并纳入冲突校验。

### N-11（观察）　主题「唯一持有者」与 `tokens.json` 色板的关系需写明

- **方案原文位置**：§2 L32；§4.2 L89。
- **判据**：`theme-state` 持有「当前模式」，`tokens.json` 持有「两套色板」，属不同事实，**不构成重复**；但 §2 写「主题当前值……唯一持有者」容易被读成色板也归 `theme-state`。建议在 §2 加一句「色板仍由 `tokens.json` 定义，`theme-state` 只持有当前模式」。

### N-12（观察）　`/api/exit` 先响应后关服的时序未写

- **方案原文位置**：§5.4 L172—176。
- **判据**：若处理器先 `server.close()`/退出进程，HTTP 响应可能到不了客户端，`confirmExit()` 的 `{ok}` 不可靠。建议写明「先返回 `{ok:true}`，再异步关停」，或由前端在连接断开时按既定语义处理。

---

## §3 41 条覆盖复核（只列本轮有改动的行）

> 41 条在 v2 §6 中均有行（机检：85、106—118、128、130、456—464、521、991—1003、1012、1014，共 41）。以下只核 v2 改写过的 9 行，判「改写后是否仍对应原件主义务、有无为补观察项而写丢」。

| seq | v2 断言（§6 行） | 判定 | 依据 |
|---|---|---|---|
| 106 | L209：下滚收起、上滑立即恢复、回顶恢复；点击/输入/选择/聚焦按钮期间不收起；隐藏态无不可点遮挡；减少动态效果生效；与弹窗/详情互不干扰 | **对应，缺一项** | 原件 L13 的滚动显隐、交互期不收起、遮挡层、减动态、弹窗/详情均已覆盖；**未列**「不改当前路由、页面/筛选、画师勾选、作品位置、下载抓取等后台状态」（N-09，非本轮新丢）。 |
| 107 | L210：明暗切换与整页全屏可用且不改筛选/锚点/任务/勾选；无语言切换入口；标签中文翻译仍生效；全屏拒绝/Esc 如实反馈 | **对应** | 原件 L19 的主题/全屏、不清状态、无语言入口、标签翻译、全屏失败反馈均覆盖；「不混同图片详情全屏」由 §5.3 L167 承接；「不替换系统/浏览器原生全屏」仍未明写（观察，未列 N 号）。 |
| 116 | L219：聚焦下 ↑/↓ 翻页、←/→ 只移光标；非聚焦方向键不翻页；首页 ↑ 不造第 0 页；IME 组合期间不翻页；按住不重复发请求 | **对应** | 原件 L82—86 五项全覆盖，且补上 IME 与自动重复，未丢主义务。 |
| 117 | L220：非法文本不进有效草稿、不发请求；临时空串允许；0/负数/空串不可提交；超长数字被拒而非无界解析；超大合法页码按 114 处理 | **对应** | 原件 L92 全部覆盖，长数字安全以「超长被拒」落地；具体位数需补 `[选择]`（N-03）。 |
| 118 | L221：Esc 只丢草稿并恢复真实页、不冒泡到全局、不触发 S12、不抢 F13/G91/详情/模态优先级；失焦丢草稿、不取消已提交跳转；编辑期滚动不造失焦；无页时显示无结果不造假页 | **对应** | 原件 L98 的 Esc 层级、失焦、不取消已提交、编辑期滚动、无页态全覆盖；r1 B-07 已闭合。 |
| 457 | L225：窄屏七项单行；极窄仅右区横滚；整条顶栏/正文不横滚；不删项、不折「更多」、图标有可辨识语义 | **对应** | 原件 L143—145 全覆盖，且补上可发现性/不删项/不折更多，未丢主义务。 |
| 459 | L227：有溢出对应边缘渐隐、到尽头消失、无溢出不显示；不占位、不挡点击；随主题；减少动态效果生效 | **对应** | 原件 L163—165 全覆盖，补上主题与减动态；「若加过渡继承 150ms」为条件性，未写不构成丢条。 |
| 460 | L228：滑动结束吸附最近按钮边界、两端可达、不误点击不抖动；新增过渡按 150ms Ease-out 且尊重减动态 | **对应** | 原件 L172—174 全覆盖，补上过渡参数；「用户结束滑动后」由 §5.1 L120 承接。 |
| 521 | L233：首次无偏好＝亮色；已有深色不被覆盖；不增首次启动选择向导；不恢复语言入口 | **对应** | 原件 L217—221 全覆盖，补上「不增向导」；未丢主义务。 |

**结论**：9 行改写均保留主义务，未发现「为补观察项而写丢」的情况；仅 106 的状态清单与 107 的「不替换原生全屏」为遗留观察。

---

## §4 五项逐条表态

1. **功能完整（FAIL）**：B-01…B-07 七条阻断均已实质闭合（§1），41 条覆盖仍完整（§3）。但 N-01 使 seq 109/994 的 `POST /api/exit` 无接线路径、N-02 使 seq 111/114 的页码事实出现两处表示，均不满足「本批负责的每条规则都落地且有可运行证据」。
2. **模块化（FAIL）**：`main.js` 19923 B 已无 77 B 以上余量，新增服务端退出路由必须改组合根；方案未把 `main.js` 列入增量、未给拆分方案，违反「单文件 ≤20 KB，超限按功能边界拆分」。
3. **禁止补丁套补丁（风险）**：`waterfallView` 与 `waterfallUi.page` 并存（N-02）会形成第二套页码事实；`pendingPage`/`pendingSeek` 重叠同理。需在施工前收敛为单一实现。
4. **禁止给不存在的东西加判定（风险）**：`getShell()` 仍为「若保留」的条件面（N-06）；`/api/exit` 的「已登记身份」「检查点」无既有承载（N-05）。均属方案层未定，不构成已落地的无调用方面，但须在施工前写死。
5. **必须留下良好的修改空间（FAIL）**：页码 `page` 与 `pageCountKnown` 的多重表示（N-02）使一个小改动会牵动 `store.js`/`WaterfallPage.vue`/`setWaterfallView` 多处；`shouldResetScroll` 过渡检测仍缺前值（N-04），后续补正会二次改契约。

**结论：FAIL/2。** 两条新阻断均为 v2 引入：N-01（组合根 20 KB + 未接线）、N-02（页码事实两处表示）。B-01…B-07 已闭合，不重复计。建议整改顺序：先定 `waterfallView` 单一归属（N-02），再补 `main.js` 拆分与 `createLifecycleRoutes` 接线（N-01），随后处理 N-03…N-12 观察项。

---

*本报告只读审核，未修改 `src/`、`tests/`、`ledger/` 或方案文件；未提交、未使用 `--no-verify`。gate 数字未在本轮复跑；`main.js` 体积为 `wc -c` 实测 19923 B，前序数字见 `artifacts/B05/m2-stage1-closeout.md` §5。*
