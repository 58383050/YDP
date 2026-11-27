# B05 M4 施工方案（薄规格）v3.2

方案指纹：正文（即删去本行后的全文）`63385 B / 442 行`，SHA-256 `e34f57d3710abb3d9739a7a8f8d94315930414a9049e01ad8919e7af9f09ae44`（v3 基线 62848 B / 440 行 / `b916d63c…d2d564ea`；v3→v3.2 差异见 `m4-plan-change-1.md`、`m4-plan-change-2.md`）。

日期：2026-11-16　范围 19 seq（主落点 690—707 共 18 条 ＋ **seq 663** 为 M1 欠账补做、与 700 同面）
纪律（用户 2026-11-16 裁定）：**只写接口契约、依赖顺序表、文件归属、状态持有者登记**；不写逐文件字节预算、不写逐测试文件清单。方案不重述规则原文，义务判据回 `D:\tmp\b05-m4-obligations.md`（机检 19 seq，逐句原文）与 `artifacts/B05/construction-plan.md` §9。

判据 = 项目最高要求（AGENTS.md 顶部五项原文）：

1. **功能完整**：本批负责的每条规则都落地，且落地有可运行证据（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）；单文件 ≤20000 B。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

---

## 0. 基线（只写增量，继承不重述）

M3 施工已收口（`m3-closeout.md`）：`node --test` 877/876/0/1、e2e 全量 306 passed、单文件 `COUNT=0`、四校验器 PASS。M4 沿用：`dist/web` 构建链、`tests/e2e/fixtures/proof.js`（自动落图）、`tests/e2e/fixtures/waterfall-env.js`（进程内真服务＋临时真库＋经端点播种）、Vue 2.7 + Vuetify 2.7、`platform/http-get.js` 唯一出网点、`shell/store.js` 会话态中枢。

M2 交接给本 M 的**预览主体**（`m2-seq-table.md` 行 36/43/48/57/75 的 `partial`）、**标签展示面**（变更 r2/r3：`tag-cn.js`＋端点＋译文四态）与**详情外链段**（`m2-seq-table.md` 行 2/5/6：作品 ID 点击、标签点击；`fill.json` seq 2/5/6 `status=未实现`、去向 `@B05/M4`）在本 M 兑现——外链落点＝§4.2 `external-links.js`（`tagHref`／`postPageHref`）＋§4.1 `PreviewToolbar`，证据＝§6「seq 2／5／6」行。观察 O-07（seq 128 F13 归属）按 §7.1 承接登记，不在本 M 实现。

---

## 1. 范围与分组

| 组 | seq | 条数 | 主题 |
|---|---|---:|---|
| G1 预览本体与导航 | 690、692、698、700、701、707；**663**（M1 欠账，与 700 同面） | 7 | 站内大图、按当前顺序导航、键鼠保持、关闭回位、缩放交互、导航序列冻结、F5 不另立策略 |
| G2 高清取图与有限缓存 | 691、693、694、695、702、703、704、705、706 | 9 | HD 替换、有限容量自动淘汰、预取下一张、动画类排除、本地原图优先、无手动清理、已取得/在途共享、关闭不终止 |
| G3 既有面保留与展示 | 696、697、699 ＋ B05-R3 展示面 | 3（＋接收项） | 资源管理器定位（M2 已交付，本 M 回归）、单一列数控制、预览下载只下当前张、详情标签区与译文 |

合计 19 条 seq（主落点 18 ＋ 663）。**B05-R1／R2／R3 与 REQ-D019-1 后半、REQ-D019-4 前半在本 M 有生产链**（§6、§7.1 逐条给落点与证据）；REQ-D019-1/4 的下载执行段归 `@B06`。

---

## 2. 状态持有者登记表（最高要求 2「状态纪律」的唯一登记面）

| 事实 | **唯一持有者** | 生命周期 | 失效路径 |
|---|---|---|---|
| HD 预览缓存条目（图像字节＋类型＋来源＋写入时刻） | `src/server/preview/cache.js` 的模块实例内 `entries`（Map，LRU 顺序） | 进程内；**24h 从成功写入起算，重复访问不续期**（B05-R1） | ① TTL 到期读时删除；② 超容量（条目数或总字节任一到顶）逐出最久未用；③ 进程退出即消失（不落表、重启不恢复） |
| 高清在途请求表（同一 work 页只发一次上游） | 同上 `inflight`（Map<key, Promise>） | 请求开始→落定 | `finally` 删除；成功结果同时写 `entries`；失败不缓存（下次重试） |
| 预取任务（下一张） | 同上：预取=以同一 `inflight` 登记的普通取图 | 同上 | 不设独立队列、不累计；重复预取命中在途/已缓存即返回 |
| 预览导航序列（打开时的卡片顺序快照） | `src/web/waterfall/WaterfallPage.vue` 的 `preview.cards`（`items` 的浅拷贝） | 预览打开期间 | 关闭置 `preview=null`；下次打开重新取当次 `items`（seq 707） |
| 预览当前索引 | `src/web/waterfall/PreviewDialog.vue` 的 `index`（初值＝打开项） | 预览打开期间 | 组件销毁即消失 |
| 缩放态（是否进入放大＋四档 FitToPage/FitToWidth/FitToHeight/Original） | **`PreviewDialog.vue` 单点**（`scaleOn`／`scaleMode`）；`PreviewImage.vue` 只读 prop，不持缩放态 | 预览打开期间；切图不改变缩放态（原件 `showNextPost` 不改 `imgScaleState`）；退出放大只由 `zoom-out` 触发，并同时归零角度与位移 | 组件销毁；退出放大只清 `scaleOn` 并归零角度（§5.3、§5.4） |
| 旋转实时角度 | **`preview-model.js` 的 `state.angles`（既有，M2 已登记）** | 会话内，按卡片实例身份 | 重启归零；下载时读取（REQ-D019-4）；**归零唯一写入口＝`resetAngle(card)`（本 M 新增导出，§5.3），调用方＝`PreviewDialog` 退出放大（`zoom-out`）；不新增第二套角度存储，不允许组件自改 transform 冒充归零** |
| 标签中文映射（就绪位＋词典） | `src/web/waterfall/tag-cn.js` 的模块内 `Vue.observable({ready, map})` | 应用启动后不变 | 启动时取一次；失败保持空表（只显原文），不重试、不改写元数据 |
| 服务端标签映射常量 | `src/server/waterfall/routes.js` 装配时一次读入的只读对象 | 进程内只读 | 启动即失败（坏数据不静默） |
| 列数偏好／严格宽松／主题／黑名单／位置锚点／键位 | sqlite `ui_pref`（既有，B05 已登记） | 跨刷新/重启 | 既有读写面，不新增键 |
| 列数变更信号（**无值**，只作重读触发） | `src/web/shell/store.js` 既有会话态 `waterfallUi.columnsRevision`（列数值本身不存会话态） | 会话内 | 不持久化、不清零；保存失败不发信号（§5.6） |
| 预览提示文案（未接入 @B06 / 动画类排除 / 取图失败） | `PreviewDialog.vue` 的 `notice`（局部态；唯一写点＝`PreviewImage` 的 `error(reason)` 映射与下载回执，page 不持有、不传播） | 预览打开期间 | 组件销毁即清空（关闭→重开必为空） |

**不新增**：`store.js` 不增 `preview` 段（施工方案 §6.2 原列「预览导航序列→store」按本表改为组件/宿主持有，理由见 §9 P4：序列与索引各只有一个消费者、生命周期＝预览会话，落 store 会造成同一事实两处表示与三处手写失效）。组件内瞬态（blob URL、loading、提示）不是模块级可变状态，不入本表。**列数变更信号是唯一新增的会话态计数**——它不携带列数值（值仍只在 `ui_pref` 与 `WaterfallPage.columns`），跨组件通知是因为设置面（`TopBar` 下）与瀑布流页无父子关系，不构成第二个列数仓库（§5.6）。外链的两边事实（平台站点／内容回链）是服务端只读出料，不是可变状态，登记在 §5.5。

---

## 3. 依赖顺序表（消费 → 提供方 → 所在 M；前项未通不得进后项）

| 序 | 依赖项 | 提供方 | 消费方 | 备注 |
|---:|---|---|---|---|
| 0a | `WF/REPO:previewFacts(workId,pageKey)`＋`WF/DOMAIN` 域装配下沉 | **M4 第 0 步**（M1 仓库增量＋新 `waterfall/domain.js`） | `PV/HD`、`PV/RT`、`WF/RT` | 预览与瀑布流必须共享同一仓库实例：本地文件匹配（naming）与已发布集合只有一个实现，第二处装配即第二套事实 |
| 0b | `platform/http-get.js` 二进制返回（`options.binary`） | **M4 第 0 步**（B02 内容层增量） | `PV/HD` | 现实现 `res.text()`（`http-get.js:57`）会把图像字节按 UTF-8 破坏；唯一出网点不得绕开另起 `fetch` |
| 1 | `platform/failure.js`：`previewFallbackPermitted`／`classifyOutcome` | B02 已交付 | `PV/HD` | B05-R2 的唯一许可判定 |
| 2 | `platform/priority.js#pick('image')` | B02 已交付 | `PV/HD` | 同页多源候选顺序＝展示来源优先，不复制 P>Y>D；展示来源的准入谓词唯一实现＝`waterfall/sort-key.js:9 displaySourceOf`，`hd.js` 不自写 `isValid` |
| 3 | 适配器 `fetchPosts`（Y/D）／`fetchIllustPages`（P） | B02 已交付（**只消费既有导出方法**） | `PV/HD` | 库内未持久化图像 URL；URL 形状知识只在适配器（§5.2） |
| 3a | 平台站点 origin＝`source_adapter.target_domain`（经 `createAdapterRegistry(db).getState(source)` 读，`platform/adapters/registry.js` 既有导出面） | B02 已交付 | `WF/VIEW`（卡片 `siteOrigin` 出料）、`WW/LINK` | 标签页／作品页链接的**唯一站点事实**；`origin_url` 是内容回链（可能是 Pixiv、也可能为空），**不得当站点 origin 用**（§5.5） |
| 4 | `platform/sessions.js#usableSession('P')` | B02 已交付 | `PV/HD` | P 图像需授权会话；无会话即如实失败 |
| 5 | `library`：`listFiles`／`libraryRoot()` | B03 已交付 | `WF/REPO`、`PV/HD` | seq 702 本地优先 |
| 6 | `WF/VIEW` 载荷 `items`（筛后＋排序后） | M1 已交付 | `WW/PVM:buildSequence` | seq 692/707 的顺序来源，前端不重排 |
| 7 | `hotkeys`：`DEFAULT_BINDINGS` 的 `preview.*` 三项 | M3 已交付（本 M 开作用域） | `PreviewDialog` | seq 698 箭头键可改、Esc 关闭 |
| 8 | `SettingsDialog`（M3 设置面） | M3 已交付（本 M 增一档） | seq 697 列数控件 | 复用既有面，不新建设置页；保存成功经既有会话态发无值信号（§5.6） |
| 9 | `tag-cn.json`（仓内数据，已登记 `SOURCE_RECORD`） | M2 已交付 | `GET /api/waterfall/tag-cn`、`WW/TAGCN` | B05-R3 唯一数据源 |
| 10 | 下载执行链（三档自动选档、落盘 `画师/<n>/`、`.rot` 写盘） | **`@B06`（未交付）** | `WW/PVTB` 下载菜单 | seq 699/704/705 执行段、D019-1 断言 8、D019-4 写盘段 → §7.1 |

**排期理由**：0a/0b 是其余全部服务端工作的编译期前提（无 `previewFacts` 无本地优先；无二进制无 HD）；1—5 是 `hd.js` 的注入面；6—9 是前端面的输入；10 不由本批决定，故本批交付「入口＋载荷＋缓存语义」，执行段登记去向。

---

## 4. 文件归属

### 4.1 新建（8 个）

| 文件 | 职责（一句话） | 消费方 |
|---|---|---|
| `src/server/waterfall/domain.js` | waterfall 域装配唯一处：构造 `repository` 与 `view` 并导出只读面（`view`、`repository`），供瀑布流与预览两条路由工厂共用；同时把平台站点事实以 `siteOriginOf(source)` 注入 `view`（§5.5） | `http/routes.js`、`waterfall/routes.js`、`preview/routes.js` |
| `src/server/preview/hd.js` | 高清取图唯一实现：本地原图优先、跨源临时回退许可、按来源解析图像 URL、动画类排除（纯函数 `isAnimatable`） | `preview/cache.js`、单测/集成 |
| `src/server/preview/cache.js` | 有限容量 LRU＋24h TTL＋在途共享的唯一缓存（唯一实现；关闭预览不终止＝无取消路径） | `preview/routes.js`、集成 |
| `src/server/preview/routes.js` | 预览两端点（`GET /api/preview/hd/:workId` raw 字节、`POST /api/preview/prefetch`），只做参数校验与响应写 | `http/routes.js` |
| `src/web/waterfall/PreviewDialog.vue` | 预览宿主：开合、导航序列消费与索引、**缩放态唯一持有者（`scaleOn`＋`scaleMode`）**、键/滚轮意图分派（含放大态导航守卫与两通道前导门）、退出放大归零角度、关闭回位、把 HD 地址/角度/档位下发 | `WaterfallPage.vue` |
| `src/web/waterfall/PreviewImage.vue` | 图像显示：占位→HD 替换、按 `mode`/`zoomed` prop 渲染四档与旋转、放大拖动、加载/失败/排除三态；**不持缩放态、不写角度** | `PreviewDialog.vue` |
| `src/web/waterfall/PreviewToolbar.vue` | 详情工具条：标签区（原文＋译文＋标签外链）、作品 ID 链接、原站链接、缩放/旋转/退出放大/关闭按钮、下载悬停菜单 2/3/4、上一张/下一张按钮；**本文件不拼 URL、不读 `origin_url`**（三类外链分别取自 `external-links.js` 的 `tagHref`／`postPageHref`／`sourceWorkHref`） | `PreviewDialog.vue` |
| `src/web/waterfall/tag-cn.js` | 标签中文映射唯一前端实现：启动取一次、模块内缓存、`translate(tag)` 纯查表 | `PreviewToolbar.vue`、`web/main.js`（预热） |

### 4.2 增量（18 个；全部内容层，回一审）

| 文件 | 增量内容 |
|---|---|
| `src/server/platform/http-get.js` | 新增可选 `options.binary`：为真时读 `arrayBuffer` 并返回 `Uint8Array` 体；**既有调用面零改动**（缺省仍 `text()`，`body:string`）。计时/超时/分类语义不变（超时仍覆盖正文读取） |
| `src/server/waterfall/repository.js` | 新增 `previewFacts(workId, pageKey)`（relPath＋该页版本行＋各来源 status）；`revealTarget` 改为其派生（同一装配，不建第二套匹配） |
| `src/server/waterfall/reveal.js` | 抽出 `absolutePathOf(relPath)`（`libraryRoot`＋relPath 的唯一构造点）；`revealByRelPath` 改为调用它 |
| `src/server/waterfall/view.js` | `sortedCards` 出料时给每条 `sources` 行补 `siteOrigin`（＝注入的 `siteOriginOf(source)`，实现为 `adapterRegistry.getState(source)?.target_domain ?? null`）；展示来源选择谓词与取行逻辑**不改**（`displaySourceOf`／`displaySourceRow` 仍唯一，§5.5） |
| `src/server/waterfall/routes.js` | 签名改为 `createWaterfallRoutes({ domain, reveal })`（不再自建仓库/view/reveal）；新增 `GET /api/waterfall/tag-cn`（装配时读一次 `src/server/tag-cn.json`） |
| `src/server/waterfall/prefs.js` | 列数校验接受 `0`＝「自动（随窗口断点）」（原件 `selectedColumn:"0"` 语义；`1..n` 为固定列数）。其余键不变 |
| `src/server/http/routes.js` | 构建一次 `createWaterfallDomain(...)`（含一次 `createAdapterRegistry(db)`，供域内取平台站点事实）与一次 `createReveal(...)`，分别交给瀑布流与预览路由；`services` 增 `platformClient`（转发给预览路由做单作品 URL 解析）；`GET /api/preview/*` 插在瀑布流行后 |
| `src/server/main.js` | `services` 对象增一行 `platformClient`（既有单点客户端工厂，不新建客户端） |
| `src/web/waterfall/WaterfallCard.vue` | 封面增加 `@click` → `$emit('open', card)`（seq 690 的触发点；不改变右键与动作条行为） |
| `src/web/waterfall/WaterfallMasonry.vue` | 透传 `open` 事件（不改布局/可见性逻辑） |
| `src/web/waterfall/external-links.js` | 三类外链的唯一构造点（§5.5）：`tagHref(card,tag)`＝站点 `siteOrigin`＋`TAG_PATH`（Y `/post?tags=`、D `/posts?tags=`，原件 `:9284`／`:9287`）＋转义后标签；`postPageHref(card)`＝`siteOrigin`＋`POST_PATH`（P `/artworks/`、Y `/post/show/`、D `/posts/`）＋`sourcePid`；`sourceWorkHref` 保持 M2 语义（`origin_url` 内容回链，不改写）。动作面 `openTagPage`／`openPostPage`／`openSourceWork` 同型：href 为 `null` 不动作。**不再从 `origin_url` 取 origin 拼标签页** |
| `src/web/waterfall/WaterfallPage.vue` | 预览宿主接线：`preview`（冻结序列＋起点）、`openPreview/closePreview`、`download(req)`（唯一执行接缝，当前回执 @B06）；关闭不动滚动；**订阅 `onColumnsChanged` → `fetchColumns()` 重读列数偏好**（mounted 订阅、beforeDestroy 退订，§5.6）。**不持提示文案**（§2） |
| `src/web/waterfall/preview-model.js` | 增量纯函数：`buildSequence`、`indexOfCard`、`stepOf`、`keyIntent`、`canNavigate`、`scaleStyleOf`、`downloadRequest`、`hdUrlOf`；**新增写接口 `resetAngle(card)`**（角度归零唯一入口，§5.3）；保留 M2 的 `rotationOf/rotate90` 不动 |
| `src/web/shell/theme.js` | Vuetify 组件登记表增 `VDialog`（`Vue.use(Vuetify, {components})` 白名单；不整包注册） |
| `src/web/shell/hotkeys.js` | `resolveKey` 作用域由「硬编码两值」改为「由 `DEFAULT_BINDINGS` 的动作前缀推导」——`preview` 因此成为第三作用域，无新增分支、无不可达分支 |
| `src/web/shell/SettingsDialog.vue` | 键位表增 `preview.prev/next/close` 三行；新增「列数」一档（打开时 GET 同一键回填；保存 = PUT `waterfall_columns` → 成功发无值信号 `bumpColumnsRevision()`，失败只显示如实文案，§5.6） |
| `src/web/shell/store.js` | 既有会话态对象 `waterfallUi` 增 `columnsRevision` 计数与 `bumpColumnsRevision()`／`onColumnsChanged(cb)`（无值信号，与 `crawlRevision` 同法；不存列数值、不落表，§2／§5.6） |
| `src/web/main.js` | 启动时调 `tag-cn.ensureTags()`（预热，失败静默保持原文；预览打开时不再异步改写文本 → 选文不跳变） |

> 说明：`SettingsDialog` 的列数控件与 `prefs.js` 的 `0=自动` 是 seq 697「保留既有控制方式、不新增第二套」的唯一落点；控件形态＝「自动／1—N」单选（不新增布局模式）；**不**在瀑布流右下角再造第二个列数控件（那里只有严格/宽松＋黑名单，G115）。保存后如何更新当前布局见 §5.6（无值信号＋重读同一偏好）。`src/server/waterfall/domain.js` 属 §4.1 新建，其装配下沉对路由的影响已并入上表 `waterfall/routes.js`／`http/routes.js` 两行，本表不重复列。

### 4.3 复用与删除（不新建同类实现）

- 复用 `platform/http-get`（唯一出网点，白名单 +1 登记 `src/server/preview/hd.js`）、`platform/failure`（回退许可与故障分类）、`platform/priority`（展示来源）、`platform/sessions`（P 会话）、`crawl/gates#releaseSet`（已发布集合）、`library`（本地文件）、`artist-panel/stream`（本 M 不新增事件）。
- 复用 `waterfall/reveal.js` 的路径构造（新增 `absolutePathOf` 供读字节用，**不**在 `hd.js` 另写 `path.resolve`）。
- 复用 `waterfall/repository.js` 的 `matchLocalFile`（经 `previewFacts` 暴露），**不**在预览域重写文件名匹配。
- 复用 `hotkeys`（箭头/Esc 可改）、`SettingsDialog`（新增一档，不建第二设置页）、`external-links`（`tagHref`／`postPageHref`／`sourceWorkHref`＝三类外链的唯一构造点，`openTagPage`／`openPostPage`／`openSourceWork`＝对应动作面；服务端 `attribution/source-links.js` 属审核面读时派生，不跨域复用、不搬入前端）、`adapter registry`（`getState(source).target_domain`＝平台站点唯一事实，§5.5）。
- 复用 `.img_detail_*`／`.img_scale_*`／`.poa_left_center`／`.poa_right_center`／`.img-detail-toolbar`／`.img_detail_tag` 类名与 `tokens.colors.{light,dark}`（`#212121`／`#fff` 即原值）、`tokens.waterfall.actionButton*`；**不新增视觉体系**（AGENTS §0）。
- 删除：无（M4 不淘汰既有面）。

---

## 5. 接口契约

### 5.1 服务端端点

```
GET /api/preview/hd/:workId?pageKey=p0|…|single-缺省
  200  原始字节；Content-Type = 实际图像类型；Content-Length；Cache-Control: no-store
       （缓存唯一权威是 PV/CACHE，浏览器不得再缓存一份）
  404  {error:'preview_unavailable', reason:'not_found'|'no_source'}   // 无本地也无可用来源
  415  {error:'animatable_excluded'}                                    // ugoira／动态 GIF／动态 WebP（695）
  502  {error:'preview_fetch_failed', outcome:'timeout'|'http_403'|…}   // 上游失败，客户端保持占位并提示
  400  {error:'invalid_work'}                                            // workId 非正整数

POST /api/preview/prefetch  {workId, pageKey?}  -> {ok:true}
  只登记内存预取（不等结果、不改变当前预览）；非法参数同样 400。
  无「清理缓存」端点（703）。

GET /api/waterfall/tag-cn   -> { "<英文标签>": "<中文>", … }   // 只读；装配时读入一次
```

不变量：HD 端点**不写库、不写盘、不触发下载、不改变正式选源**（`priority` 只读）；预取与正常取图走同一条 `cache.get`；同一 `(workId,pageKey)` 同时只发一次上游请求。

### 5.2 取图与缓存

```
// src/server/waterfall/repository.js
previewFacts(workId, pageKey = null) -> {
  workId, pageKey,
  relPath: string|null,                                   // 该页自己的本地文件（naming 匹配唯一实现）
  // 该页版本行＋对应 work_source.status。行键名即 failure.js#samePage 的入参契约：page_key／
  // content_key 直取，hd.js 不做二次映射（同一事实不保留第二种键名）；sourcePid 供适配器单作品重查。
  versions: [{ source, sourcePid, page_key, content_key, status }]
} | null
// revealTarget(workId,pageKey) = previewFacts 派生（{workId,relPath}|null），行为与现状一致

// src/server/preview/hd.js
createHdFetcher({ factsOf, priority, clients, session, readBytes, now })
  fetchPreview({ workId, pageKey }) -> Promise<
      {ok:true, body:Uint8Array, contentType:string, origin:'local'|'remote', source:string|null}
    | {ok:false, reason:'not_found'|'no_source'|'animatable_excluded'|'fetch_failed', outcome?:string}>
isAnimatable({bytes}) -> boolean                          // 纯函数：只按已取得的字节判定（见下）
// 候选顺序：① 本地文件（702 优先）→ ② 展示来源行 → ③ 其他同页行。
//   ② 的唯一取值面＝waterfall/sort-key.js:9 displaySourceOf(facts.versions, priority.pick)
//      （谓词「status !== 'unavailable_confirmed'」只在该处一份；hd.js 不自写 isValid、不复制 P>Y>D）。
// ③ 的准入：上一条失败且 isTemporaryOutcome(outcome) 为真，且
//   previewFallbackPermitted(失败行, 候选行)==true（B05-R2；跨源且同页；两行＝versions 行直传，不映射）。
// isTemporaryOutcome(o) = try { classifyOutcome(o) === 'temporary' } catch { false }
//   ——非白名单/未知 outcome（如 http_404：outcomeFromResponse 会产出 http_<status>）语义固定为
//   「非临时、不回退、不 500」；不复制 TEMPORARY 集合，不改 failure.js 既有语义（B02 已交付，只消费）。
// URL 解析（唯一来源＝适配器协议知识，不拼域名、不猜扩展名）：
//   P  : clients('P').fetchIllustPages(sourcePid, {cookies: session('P')?.cookies, egress:缺省直连})
//        → pages[pageKey 的序号].originUrl（＝urls.original；.zip 即 ugoira）；缺目标页＝该候选不可用（不跨页顶替；缺省单页取第 0 页）
//   Y/D: clients(source).fetchPosts({tags:`id:${sourcePid}`, limit:1}) → works[0].fileUrl
//   解析为空 → 该候选不可用（不构造 URL）；P 无会话 → 该候选不可用（不冒用他账号）
// 字节获取：httpGet(url, {binary:true, headers: P 时 {referer: `${clients('P').origin}/`}})
// 动画类判定（isAnimatable，纯函数；已取得的字节是唯一权威，HTTP 声明与 URL 后缀不覆盖内容）：
//   字节为 zip 容器 → ugoira 动图；GIF 含 >1 图像描述符 → 动态；其余 GIF 静态＝普通
//   WebP 含 ANIM/ANMF 块 → 动态；其余 WebP（VP8/VP8L/VP8X 无动画）＝普通（695 明文）
//   其他字节 → false（错标的声明/扩展名不改判；静态内容配错扩展名也不排除）

// src/server/preview/cache.js
createPreviewCache({ fetchPreview, now, maxEntries = 16, maxBytes = 128 * 1024 * 1024, ttlMs = 24 * 3600 * 1000 })
  get({workId, pageKey}) -> Promise<fetchPreview 结果>   // 命中返回内存体；在途返回同一 Promise；否则发起并登记
  prefetch({workId, pageKey}) -> void                    // = get 后不等待；重复调用不叠加
// 内部：entries（LRU）/ inflight（去重）/ evict（条目数或总字节任一到顶即逐出最久未用）
// TTL：写入时刻 + ttlMs；过期视为未命中并删除；命中不刷新 expiresAt（B05-R1「重复访问不续期」）
// 失败不入缓存；关闭预览不终止＝服务端不暴露取消，客户端断开不影响在途请求完成与入缓存（706）
```

### 5.3 前端模型（`preview-model.js` 增量：导航/缩放纯函数＋角度唯一写接口）

```
buildSequence(items) -> Card[]            // 打开时快照（浅拷贝数组，不改写卡片、不重排）
indexOfCard(seq, card) -> number          // 按 cardInstanceKey 定位，返回索引；调用方保证卡在快照内，无缺项回退分支
stepOf(seq, index, dir) -> number         // 'prev'|'next'；首/尾停住（不循环；不自动加载下一页，§9 P5）
keyIntent(event, resolvedAction) -> 'prev'|'next'|'close'|'toggleToolbar'|null
   // resolvedAction 来自 hotkeys.resolveKey('preview', event)（箭头/Esc 可改键）
   // 固定别名（原件 L9546—9553，不参与改键）：a/A → prev，d/D → next
   // 原件 f/F＝收藏，属负向清单（无收藏功能），不实现、不占位
canNavigate({zoomed, mode}) -> boolean    // 原件 :9529 导航守卫的唯一实现：zoomed 且 mode !== 'FitToPage' → false；
                                          // 其余 → true；键与滚轮两个通道共用这一处判定（不各写一遍）
resetAngle(card) -> 0                     // 角度归零的唯一写接口（§2 角度行）：state.angles 整体替换为 {…, [key]: 0}
                                          // 以触发 Vue 2 重渲；调用方＝PreviewDialog 退出放大；此后封面/预览/下载同读 0
scaleStyleOf(mode) -> {maxWidth?,maxHeight?,width?,height?}   // 原件 scaleImgStyleMap 四档同值
downloadRequest(card, tier, angleOf) -> {workId, pageKey, tier, angle}
   // angle 在点击瞬间读取（rotationOf 单一事实）＝「下载时角度附着」；档位只允许 2|3|4
hdUrlOf(card) -> '/api/preview/hd/<workId>?pageKey=<pageKey|空>'
```

### 5.4 组件事件契约

```
WaterfallCard   emits open(card)                      // 封面单击（690）；右键/动作条不变
WaterfallMasonry emits open(card)                     // 透传
WaterfallPage   data.preview = {cards, start} | null  // 关闭即 null（导航序列失效唯一路径）
                <PreviewDialog :cards :start @close @download>   // 无 notice prop（提示只在 dialog 内，§2）
                download(req)                         // 唯一执行接缝：当前仅回执「下载（档位 N）执行未接入（@B06）」
PreviewDialog   props cards/start ; data index/scaleOn/scaleMode/notice
                emits close ; download(req)           // 键/滚轮/Esc/工具条都汇到 dispatch(intent)
                // dispatch：'prev'|'next' 先过 canNavigate({zoomed:scaleOn, mode:scaleMode}) 与**本通道**的 500 ms
                //   前导门（键、轮各一个门，原件 :9535／:9540 各自 debounce）；'zoom'(mode) 写 scaleOn/scaleMode；
                //   'zoom-out' 置 scaleOn=false 并 resetAngle(cards[index])（归零唯一调用点）
                // notice 唯一写点：PreviewImage 的 error(reason) → 'animatable_excluded'／
                // 'preview_fetch_failed'／'not_ready' 映射为如实文案；下载回执（@B06）同样本地写；
                // 组件销毁即清空，不上抛 page（page 侧无第二份）
PreviewImage    props url|null, angle, mode, zoomed ; emits error(reason)
                // 不持缩放态、不写角度：样式＝scaleStyleOf(mode)＋angle；放大拖动偏移只在本组件，复位点＝zoom-out
                //（与角度归零同一写点），切图复位可保留但不是唯一点
PreviewToolbar  props card, translated, index/total ; emits zoom(mode), zoomOut, rotate, close, download(tier), step(dir)
                // 外链不占 prop、本文件不拼 URL：作品 ID → external-links.openPostPage(card)（href＝postPageHref）；
                // 原站链接 → external-links.openSourceWork(card)（href＝sourceWorkHref＝origin_url 内容回链）；
                // 标签 → external-links.openTagPage(card, tag)（href＝tagHref）；href 为 null 时不渲染可点元素
```

不变量：
- **序列冻结**（707）：`preview.cards` 只在打开时写一次；预览期间 `items` 变化（刷新/加载更多/SSE 重取）不改当次顺序；关闭后下次打开取最新 `items`。
- **关闭回位**（700）与 **F5**（663）：关闭预览**不新增任何滚动调用**（不 `scrollTo`、不 `scrollIntoView`、不写 `scrollTop`）；F5 沿用 651 既有锚点路径（`WaterfallPage.vue:150` 的 `el.scrollIntoView({block:'center'})`＋`payload.anchor`），不另立恢复策略；仅禁止**新增** `history.scrollRestoration`／`beforeunload` 写入（现状 `src/` 两字样为 0，施工后仍须为 0）。
- **键鼠保持**（698）：←/→（可改键）＋ a/A/d/D 固定别名、Esc 关闭、滚轮上/下＝前/后、图片单击切换工具条、空白处单击关闭、侧边 `poa_left_center/right_center` 按钮；**不新增按键**（无缩放快捷键、无收藏键）。
- **导航守卫与防抖**（698，原件 `:9529`／`:9535`／`:9540`）：键与轮两个窗口级通道在进入意图分派前过同一守卫 `canNavigate({zoomed:scaleOn, mode:scaleMode})`——放大且档位≠`FitToPage` 即不换图（切回 `FitToPage` 或退出放大后恢复）；两通道**各持一个** 500 ms 前导门：首次事件立即生效，其后每个事件重设静默窗口且不放行，静默满 500 ms 才重新武装（原件 `onWheel`/`onKeyup` 各自 `debounce(...,500,true)`，故不共用一个门）。工具条「上一张/下一张」是显式点击动作（原件放大态工具条不含导航按钮），不套该门。守卫只作用于这两条通道，**不恢复**收藏/视频/标签导出等未实现功能的守卫。
- **缩放**（701）：四档 `Original/FitToPage/FitToWidth/FitToHeight`，档位唯一持有者＝`PreviewDialog.scaleMode`（`PreviewImage` 只读 prop）；进入「放大」后可拖动查看；**退出放大＝`scaleOn=false` ＋ `resetAngle(cards[index])`**（原件 `zoomOutImg` 的归零行为，`:9493`—`:9496`；封面/预览/下载此后同读 0）；**关闭预览只销毁缩放态、不归零角度**（原件只在 `zoomOutImg` 归零，关闭路径不动角度）；滚轮不缩放。
- **下载**（699）：菜单只有 `2/3/4` 三项（无「样品/高清/原文件」）；点击只针对当前卡片、不前进、不关闭；执行与落盘 `@B06`。
- **标签**（B05-R3）：`原文 [ 译文 ]` 的**文本只读**（不可编辑、原文不被译文覆盖）；点击标签＝新标签打开 `<siteOrigin>/post?tags=`（Y）或 `<siteOrigin>/posts?tags=`（D）——站点取展示来源行的 `siteOrigin`（`source_adapter.target_domain`），**与 `p.source` 内容回链无关**；P 无标签列表页分支 → 不渲染，**不改当前筛选、不新增搜索、不改 `prefs`、不离开软件内瀑布流**；无 `siteOrigin` 或无该站分支时不渲染可点元素（不猜 URL）。未映射/取表失败只显原文；启动预热完成后再渲染，故选取文本不产生重渲染跳变；标签类型着色不伪造（库内无标签类型事实，只套 `.img_detail_tag` 基样式）。
- **作品 ID**（seq 2 乙段）：点击＝新标签打开展示来源行的**平台作品页** `<siteOrigin>`＋站别路径（P `/artworks/`、Y `/post/show/`、D `/posts/`）＋`sourcePid`（`postPageHref` 一处），不改 `items`、不改预览会话、不导航当前页。
- **原站链接**（B05-R3）：点击＝新标签打开 `origin_url` 原样（内容回链，Y/D 常指 Pixiv；`sourceWorkHref` 一处），无 `origin_url` 不渲染可点元素。
- **提示**（691／695）：文案只在 `PreviewDialog` 内产生并显示（唯一写点见上），关闭即销毁、重开必为空；无提示时不占位、不留空条。

### 5.5 外链事实与三个构造点（S-01）

两个**只读事实**必须分开，不得互相顶替：

```
siteOrigin      = source_adapter.target_domain（平台站点；经 createAdapterRegistry(db).getState(source) 读，
                  缺失 → null）。该列是「登录/取数 URL 构造的唯一事实源」（009 迁移注释），
                  适配器实例的 origin 同源（main.js:87—97）——本 M 不另建站点表。
contentBacklink = work_source.origin_url（Y/D 为适配器 p.source 原文，可能是 Pixiv 回链、也可能为空；
                  P 由入库时构造为作品页，见 backfill.js:58）。只喂「原站链接」，不改写其语义。
```

三个构造点（唯一实现＝`src/web/waterfall/external-links.js`；工具条/页面/卡片动作面都不拼 URL）：

```
tagHref(card, tag)  = siteOrigin + TAG_PATH[source] + encodeURIComponent(tag)
  TAG_PATH  = { Y: '/post?tags=', D: '/posts?tags=' }            // 原件 :9282—:9289（页面自身站点＋相对路径，Y 分支 :9284／D :9287）
  无 siteOrigin／无该站分支（如 P 无标签列表页）→ null（不渲染可点元素，不猜站点）
postPageHref(card)  = siteOrigin + POST_PATH[source] + sourcePid
  POST_PATH = { P: '/artworks/', Y: '/post/show/', D: '/posts/' }  // 原件 site.api.postView 表 :5744／:5789＋:6480；
                                                                   // P 行与入库 origin_url 形状一致（backfill.js:58）
  无 siteOrigin／无该站分支／无 sourcePid → null
sourceWorkHref(card) = displaySourceRow(card).originUrl            // M2 既有语义不变（内容回链原样）
openTagPage／openPostPage／openSourceWork = 三者各自的唯一动作面（href 为 null 不动作，不弹空窗）
```

反例（S-01 的原始缺陷）：Y 作品 `p.source='https://www.pixiv.net/artworks/999'` 时，标签页必须仍是 `https://yande.re/post?tags=…`，作品 ID 必须仍是 `https://yande.re/post/show/<pid>`；`p.source` 为空时两者照样成立；D 同理落 `https://danbooru.donmai.us`。**不得**再把 `new URL(origin_url).origin` 当站点。验收须走适配器→准入→仓库/视图的真实字段形状（§6 seq 2／5／6 行），不接受把 `originUrl` 人工写成 Y/D 作品页的前端 fixture。测试夹具与组合根同型：经同一 `createAdapterRegistry(db)` 提供 `siteOriginOf`（迁移种子已给 P/Y/D 的 `target_domain`），不为测试另造站点常量。

### 5.6 列数设置更新契约（S-02）

跨组件只有一个接口面：**保存成功 → 无值信号 → 重读同一偏好**；链路两端都在既有职责内。

```
SettingsDialog#saveColumns(value)：
  PUT /api/ui-prefs/waterfall_columns {value}       // 既有端点与校验（prefs.js 接受 0＝自动、1..n＝固定）
  → 成功：bumpColumnsRevision()                     // store.js；不带值，只作触发
  → 失败：message 如实显示，不发信号（不假装已生效）
WaterfallPage：mounted 订阅 onColumnsChanged(() => this.fetchColumns())；beforeDestroy 退订
  fetchColumns()：GET 同一键 → Number → 合法正整数 ? n : null      // 0／缺失＝断点表；唯一读取与映射点
```

唯一性：列数值只有两处——`ui_pref.waterfall_columns`（持久权威）与 `WaterfallPage.columns`（同一实例的渲染值，Masonry 的 `:columns` prop）；信号不带值、不落表、不是第二个列数仓库。同一瀑布流实例内 `:columns` 变化即重排（断点表由 `layout-model#columnCount(null, 视口宽)` 唯一给出），不需要重新初始化页面。

---

## 6. 逐 seq 验收断言（19 条，逐条可运行）

| seq | 断言 | 证据锚（施工落地后须存在） |
|---|---|---|
| 663 | F5 后位置只走既有恢复路径：`history.scrollRestoration==='auto'`（未被改写）、`src/` 无 `beforeunload`/`scrollRestoration` 写入、重载后位置与 651 锚点一致且**不**被强制回顶 | `T/E/waterfall.spec.js::'663 F5 位置恢复'` |
| 690 | 单击封面在软件内打开预览（`data-testid="preview-dialog"` 出现）；`window.open` 未被调用、hash 不变、页面不跳转 | `T/E/preview.spec.js::'690 点击开预览'` |
| 691 | 有本地原图的作品：打开后先占位、随后替换为真实图像（`img.naturalWidth>0`）；无本地且上游失败：保持占位、不渲染破图，且 dialog 内出现如实原因文本；关闭重开后该文本为空（提示不跨会话泄漏） | `T/E/preview.spec.js::'691 高清替换'`；`T/I/hd-fetch.test.js::'691 本地优先替换'` |
| 692 | 上一张/下一张严格按 `items` 当前顺序（筛后＋排序后，多页卡各自成项）；首/尾停住不越界 | `T/E/preview.spec.js::'692 按当前顺序导航'` |
| 693 | 缓存超容量自动逐出最久未用（条目数与总字节双限）；仅进程内存、不落表；与长期封面缓存无关（不写 `local_file`） | `T/I/preview-cache.test.js::'693 缓存上限'` |
| 694 | 打开/切换时对下一张登记预取；随后切到该张不产生第二次上游取图 | `T/I/preview-cache.test.js::'694 预取下一张'`；`T/E/preview.spec.js::'694 预取请求'` |
| 695 | ugoira（`.zip`）、动态 GIF、动态 WebP 判为动图并排除（415）；静态 WebP 按普通图处理；判定按内容不按扩展名；排除时 dialog 内出现「动画类已排除」文案（关闭即清空） | `T/U/preview-format.test.js::'695 动画类排除'`；`T/I/hd-fetch.test.js::'695 排除返回 415'` |
| 696 | 卡片定位动作直达既有 `reveal` 端点、按页身份取该页文件（M2 已交付，本 M 只回归） | `T/I/routes.test.js::'696 资源管理器定位'`；`T/E/waterfall.spec.js::'24 卡片定位…'` |
| 697 | 列数控制在设置面唯一一处（自动/1—N）；**同一瀑布流实例、不重载**：选固定 N → 网格轨道数立即变 N；再选自动 → 立即恢复断点列数；刷新/重启仍按最后一次保存值；全页第二套列数控件 0 命中 | `T/E/waterfall.spec.js::'697 单一列数控制'`；`T/E/waterfall.spec.js::'697 列数即时生效'`；`T/I/prefs-restart.test.js::'697 列数 0 值与固定值'` |
| 698 | ←/→（改键后按新键）＋ a/A/d/D、Esc 关闭、滚轮前后、图片单击切工具条、空白单击关闭、侧边按钮；**放大且档位≠FitToPage 时键与轮均不换图**（切回 FitToPage 或退出放大后恢复）；**键/轮各 500 ms 前导**：首次立即生效、短窗口内重复事件不连跳；**新增按键 0 命中**（无缩放键、无收藏键） | `T/E/preview.spec.js::'698 既有键鼠保留'`；`T/E/preview.spec.js::'698 放大态不导航'`；`T/E/preview.spec.js::'698 键盘前导防抖'`；`T/U/preview-model.test.js::'698 导航守卫'`；`T/U/preview-model.test.js::'698 键意图'` |
| 699 | 下载菜单只有 2/3/4；点任一项不前进、不关闭、不重复开图；回执如实标 `@B06` | `T/E/preview.spec.js::'699 只下当前张'` |
| 700 | 打开→关闭后滚动位置与锚点不变（`scrollY` 前后相等）；不定位最后预览图、不回顶 | `T/E/preview.spec.js::'700 关闭返回位置'` |
| 701 | 四档缩放可用、放大态可拖动；**旋转 → 退出放大：封面与预览的旋转变换均回到 0（单位矩阵；同一 `rotationOf`），随后下载请求 `angle=0`**（同一角度事实）；滚轮不改变缩放 | `T/E/preview.spec.js::'701 缩放交互'`；`T/U/preview-model.test.js::'701 缩放样式'`；`T/U/preview-model.test.js::'701 退出放大归零'` |
| 702 | 本地已有原图时直接使用：上游取图调用次数 0，返回字节与本地文件一致 | `T/I/hd-fetch.test.js::'702 优先本地原图'` |
| 703 | 无手动清理入口：UI 与端点均 0 命中（`/api/preview/*` 无 clear/purge） | `T/I/preview-cache.test.js::'703 无手动清理'` |
| 704 | 已完整取得的原图内容再次取用不触发上游（同一 `get` 即共享读面） | `T/I/preview-cache.test.js::'704 复用已取得内容'` |
| 705 | 在途时再次请求复用同一上游请求（并发两次→上游 1 次） | `T/I/preview-cache.test.js::'705 在途请求复用'` |
| 706 | 客户端断开（关闭预览）不影响在途取图完成并写入缓存；完成后命中不再上游 | `T/I/preview-cache.test.js::'706 关闭不终止'` |
| 707 | 打开后后台更新（`items` 变化）不改当次顺序；关闭重开后使用最新顺序 | `T/E/preview.spec.js::'707 导航序列冻结'`；`T/U/preview-model.test.js::'707 序列快照'` |

> 证据锚以本表为准：695 的判定实现在服务端 `PV/HD:isAnimatable`，故单测锚为 `preview-format.test.js`（施工方案 §7 行 695 写的 `preview-model.test.js` 是前端导航/缩放模型的单测，两者不重叠、互不替代）。

**接收项与后发行（同批验收）**

| 项 | 断言 | 证据锚 |
|---|---|---|
| B05-R1（seq 101） | 24h 从成功写入起算；命中不续期；过期视为未命中并重新取图；容量与有效期共同限制 | `T/I/preview-cache.test.js::'B05-R1 24h 不续期'` |
| B05-R2（seq 598） | 主源临时失败＋同页他源 → 许可并改用他源；**不同页**候选不许可（反例）；不改正式下载选源（`priority` 无写） | `T/I/hd-fetch.test.js::'B05-R2 跨源回退仅预览'` |
| B05-R3（seq 41/51/1040） | 详情标签区可见、`原文 [ 译文 ]`、原站链接可点（＝内容回链 `origin_url` 原样）、**点击标签 → 平台站点标签列表页（站点取 `siteOrigin`，不看 `p.source`）**、**点击作品 ID → 平台作品页（`siteOrigin`＋站别路径＋作品 ID）**；四态：真实标签输入／译出／取表失败只显原文／选文不跳变；无标题简介管理面、无纠错词典 | `T/E/tag-display.spec.js::'B05-R3 标签展示面'`；`T/U/waterfall/tag-cn.test.js` |
| seq 2／5／6（M2 移交段） | 三类外链只在 `external-links.js` 构造、站点一律取行 `siteOrigin`：**Y 与 D 各覆盖 `p.source` 指向 Pixiv、为空两类输入**，`window.open` 实参分别为 `https://yande.re/post?tags=<tag>`／`https://danbooru.donmai.us/posts?tags=<tag>`（标签）与 `https://yande.re/post/show/<pid>`／`https://danbooru.donmai.us/posts/<pid>`（作品 ID）——核对实参站点 origin＝插件登记站点，**不是** `p.source` 的 origin；原站链接实参＝`origin_url` 原样（为空则不渲染）；**P 标签 0 命中、不猜 URL**；当前页 URL/筛选/`items` 不变；不新增搜索模块（0 命中） | `T/I/waterfall/external-links.test.js::'2 站点取插件登记事实'`（适配器→准入→仓库/视图真实字段形状）；`T/U/waterfall/external-links.test.js::'2 三个构造点'`；`T/E/tag-display.spec.js::'2 详情外链'` |
| REQ-D019-4（前半） | 旋转只改显示；下载请求在点击瞬间读取实时角度（旋转两次后请求角 180°，且此前无任何 `.rot` 写入） | `T/U/preview-model.test.js::'D019-4 下载时附着'` |
| REQ-D019-1（断言 7 后半） | 预览工具条旋转按钮点击实时旋转（卡片与预览同源角度） | `T/E/rotate-download.spec.js::'D019-1 预览旋转'` |

**M2 缺席断言的升级（预期变更，非回归）**：`preview.spec.js` 的 43/48/57/75 现以「点击无任何预览面」为证，本 M 后预览存在，须改为「无独立多页模式（预览恒单图）／无自动轮播（静置不前进）／无图像复制（0 命中）／重启不恢复未关闭预览（真实开→重载→无预览）」。升级后语义不变，断言更强。

---

## 7. 依赖归属与不做清单

### 7.1 `depends` 登记（不阻断 M4 收口）

| seq／项 | 缺段 | 去向 |
|---|---|---|
| 704、705 | 「点击正式下载」的消费者（下载执行链）；本批交付的是同一 `get` 的复用语义与在途去重 | `@B06`（目标 seq 708—739） |
| 706 | 「已点击正式下载时共享任务完成并保存到 1an」；本批交付「关闭预览不终止获取」段 | `@B06` |
| 699 | 下载执行、三档自动选档、落盘 `画师/<n>/` | `@B06`（REQ-D019-1 断言 8、断言 9） |
| REQ-D019-4 | `.rot` 写盘与产出按角度旋转 | `@B06`（目标 seq 89） |
| 691 | 低清占位本体＝封面图缓存（本期占位为卡片同款块） | `@B06`（740—750） |
| 695 | 动画类在**封面/列表显示面**的排除（本期只有预览面） | `@B06`（封面管线） |
| **seq 128** | **F13 提醒宿主（主题一致子句的呈现面）** | **`@B08`**（回填一审 r1/r2 裁定；本批不实现，仅承接指针） |
| **seq 663** | **无（M1 欠账补做，与 700 同面交付）** | **本 M**（本文 §6 行 663；主落点仍计 M1，不重复计入 M4 的 18 条） |

M4 只验「入口渲染正确、点击不误动作、目标未建时如实提示」，不得写成目标页已可验。

### 7.2 不做（负向边界）

1. 不建 `/api/waterfall/hd-cache/:workId`（B06 消费者专属；本期唯一缓存在 `/api/preview/hd` 链内）。
2. 不落 HD 缓存表、不写 DB、不写盘（703/§2）。
3. 不提供缓存清理入口（703）。
4. 不做自动轮播、多页连续浏览、预览内图像复制（43/48/57）。
5. 不新增预览按键与缩放快捷键；不实现收藏 `f/F`（负向清单，无收藏功能）。
6. 不拆多套布局、不建第二个列数控件（GM-116/697）。
7. 预览内不自动加载下一页（§9 P5）。
8. 不重写文件匹配、路径构造、URL 拼接（分别复用 `WF/REPO`／`reveal.absolutePathOf`／适配器；三类外链只在 `external-links.js` 构造，站点取 `source_adapter.target_domain`）。
9. 不在前端复制 P>Y>D、故障分类、页尺寸等既有权威判定。
10. 不修改 B02 的 `priority`／`failure` 判定分支与 `port-pool` 语义（只消费）。
11. 不为「B06 以后可能要」预置共享路由、角度写盘钩子或下载队列。
12. 不新增第二套列数值、角度值或站点事实：列数只在 `ui_pref.waterfall_columns`＋`WaterfallPage.columns`（跨组件只发无值信号，§5.6）；角度只在 `preview-model.angles`（归零只经 `resetAngle`）；站点只在 `source_adapter.target_domain`（不拿 `origin_url` 的 origin 顶替）。

---

## 8. 已知风险

| 风险 | 处理 |
|---|---|
| `http-get` 增二进制模式影响既有出网调用方（B02/B04） | 缺省路径零改动（仍 `text()`），只加可选参数；回归既有 `platform/*` 与白名单用例 |
| 库内无图像 URL 事实，需按单作品重查适配器 | 仅用适配器既有方法；解析为空即失败（不拼 URL）。施工时对真实来源各验一次（Y/D/P），结果落 `evidence/hd-url-probe.md`；不支持则如实降级为「无法获取高清」 |
| P 图像需会话＋Referer，可能 403 | 403 属临时失败：同页他源许可则回退（B05-R2），否则如实 502；不冒用其他账号 |
| 预览图像字节走直连、不经端口池 | `[选择]` P2；池语义属 B02 API 流量，本期不扩张；若后续要求走池，另案评估 |
| 内存占用（大图 × 条目） | 条目数与总字节双限（16 条 / 128 MiB 先到为准），超限逐出最久未用 |
| 4 条 M2 缺席用例需升级（43/48/57/75） | 属预期变更（M2 已登记「预览体随 M4」），升级后断言更强，不记回归 |
| `VDialog` 未登记导致预览渲染为裸元素 | `theme.js` 组件白名单增 `VDialog`；e2e 断言 dialog 实际可见（非裸 div） |
| `main.js` / `http/routes.js` 体积 | 当前 17579 B／余量充足；预拆按功能边界（不改阈值、不压缩） |
| `createWaterfallRoutes` 签名变更影响 M1/M2 用例 | 4 个调用点机械改造（`http/routes.js`＋3 个测试夹具），行为不变，gate 全量复跑 |

---

## 9. `[选择]`（原件未写的取舍；每项自证第 2—5 项）

| # | 事项 | 取舍 | 理由 | 不违反 2—5 的自证 |
|---|---|---|---|---|
| P1 | 高清网络取图的 URL 来源 | 按 `(source, sourcePid, pageKey)` 用适配器既有方法单作品重查（Y/D `fetchPosts` 取 `fileUrl`；P `fetchIllustPages` 取 `urls.original`）；解析为空即失败 | 库内只有 `origin_url`（内容回链；P 行即作品页），没有图像 URL；URL 形状知识只在适配器，拼接会造第二个权威 | 2：只消费导出方法；3：不建第二套 URL 构造；4：无回退补丁；5：URL 知识单点 |
| P2 | P 的出网凭据与出口 | `usableSession('P')` 的 cookie＋`Referer=clients('P').origin`，直连（不走端口池） | 会话是唯一既有授权读取面；池是 B02 的 API 流量语义，无规则要求图像字节走池 | 3：不复制会话/池判定；4：不做无会话时的假回退 |
| P3 | 预览缓存形态与容量 | 进程内 LRU；16 条 / 128 MiB 先到为准；24h 自写入起算、命中不续期 | GM-038/195 只锁「有限容量自动淘汰」；与长期封面缓存区分（不落盘、不落表） | 2：单一持有者（cache.js）；5：容量/淘汰只一处 |
| P4 | 导航序列与索引的持有者 | 序列＝`WaterfallPage.preview.cards`（打开时快照），索引＝`PreviewDialog.index`；**不写 `store.js`** | 生命周期＝预览会话、各只有一个消费者；写 store 会与 `items` 形成同一事实两处表示并要求三处手写失效 | 2：登记在案（§2）；5：同一事实一处 |
| P5 | 序列边界行为 | 首/尾停住，不循环、不自动加载下一页 | 707 要求当次顺序冻结；自动加载会把「导航」变成隐式取数并改变已冻结序列 | 3：不引入第二套分页；4：不做未要求的加载 |
| P6 | 缩放默认与退出 | 默认 `Original`；进入放大可拖动；退出放大经 `resetAngle(card)` 归零（角度唯一写接口，§5.3） | 沿冻结原件 `imgScaleState`/`zoomOutImg` 行为（701 保留既有交互） | 2：角度只由 `angles` 持有、归零只经导出的 `resetAngle`；5：归零改动只落一个导出与一个调用点 |
| P7 | 标签类型着色 | 只套 `.img_detail_tag` 基样式，不套 `tag_type_*` | 库内 `tags_json` 无标签类型事实；套色即伪造未取得的数据 | 4：不给不存在的事实造判定 |
| P8 | 列数控件位置与「自动」取值 | 设置面单选（自动/1—N）；`waterfall_columns=0` 表示自动（沿原件 `selectedColumn:"0"`）；保存成功只发**无值信号**、由瀑布流重读同一偏好（§5.6） | 697 要求保留既有控制方式、改后布局随之变化且不新增第二套；设置面与瀑布流页无父子关系，跨组件只能经既有会话态通知 | 2：信号落在已登记的 `store.js` 持有者、列数值只在一处；3：单一控件单一路径（PUT→信号→重读）；4：失败不发信号、不造成功态；5：改列数只动 `fetchColumns` 一处映射 |
| P9 | 预览低清占位 | 卡片同款占位块（尺寸按视口，不伪造比例）；封面图缓存归 `@B06` | 封面管线未建；占位不承担「图像内容」声明 | 4：不为占位造伪图/伪比例 |
| P10 | 下载菜单 2/3/4 的批次边界 | 本 M 建入口与请求载荷（`downloadRequest`），执行/选档/落盘 `@B06` | 699 要求该处有下载入口且点击不前进；D019-1 定义其形态 | 3：不建第二套执行链；4：入口有真实义务（699） |
| P11 | 动画类判定口径 | 按内容字节嗅探（GIF 多帧、WebP ANIM/ANMF、`.zip`），不按扩展名 | 695 明确「静态 WebP 按普通图片」——扩展名无法区分 | 5：判定单点（`isAnimatable`） |
| P12 | M2 缺席用例处理 | 升级为真实断言（保留负向语义） | 预览体归本 M，缺席断言已失去证据力 | 3：不保留双份断言；5：用例与实现同步 |
| P13 | 外链的站点事实与站别路径 | 站点一律取 `source_adapter.target_domain`（随卡片行出 `siteOrigin`）；`TAG_PATH`／`POST_PATH` 只在 `external-links.js` 一处；查询值走 `encodeURIComponent`（标签可能含空格/`/`）；`origin_url` 只作内容回链（原站链接），不当站点 | 原件 `toTagsPage`／`toPidPage` 用页面自身站点（标签 `:9284`／`:9287`，作品页 `:9290`—`:9293`），本工程是本地宿主，须显式给出站点 origin；`p.source` 是画师内容回链（常指 Pixiv，也可能为空），拿它的 origin 拼标签页会打到错站，表现为把 Pixiv 当 Y/D 站点 | 2：站点只读插件登记事实、路径与动作各一处、工具条零 URL 拼接；3：不建第二套站点/路径；4：无站点事实或 P 无标签页 → `null` 不渲染，不猜；5：改站点/路径只动一处 |

---

## 10. 五项逐条表态

| 项 | 表态 | 依据 |
|---|---|---|
| 1. 功能完整 | **满足（交付 19 条 seq ＋ 接收项 B05-R1/R2/R3（含 M2 移交 seq 2/5/6 的详情外链段）＋ D019-1/4 前半）** | §6 逐条给断言与证据锚；外链三类闭环（§5.5：站点事实由插件登记出料，Y/D `p.source` 指向 Pixiv／为空四类输入有断言）；697 有「保存→即时变列→自动恢复→刷新保持」契约（§5.6）；698 有放大态守卫与键/轮 500 ms 前导（§5.4）；701 有归零写接口与调用方（§5.3）；§7.1 未交付段逐条有 `@B06`/`@B08` 归属；663 与 700 同面交付、主落点仍计 M1 |
| 2. 模块化 | **满足** | 新域 `preview/` 三文件单向链 `routes→cache→hd`；`hd` 只依赖注入面；`WF/DOMAIN` 装配唯一处（站点事实以 `siteOriginOf` 注入）；零 `extends`；状态持有者全部登记（§2，含缩放态单点、`angles` 的 `resetAngle` 写接口、列数无值信号）；每文件一句话职责（§4.1）；超限按功能边界拆，不压缩 |
| 3. 禁止补丁套补丁 | **满足** | 每规则单一实现点：HD＝`PV/HD`、缓存/淘汰/共享＝`PV/CACHE`、导航冻结＝`WW/PVM`、导航守卫＝`canNavigate`、角度归零＝`resetAngle`、标签译名＝`WW/TAGCN`、本地文件匹配＝`WF/REPO`、路径构造＝`reveal.absolutePathOf`、三类外链＝`external-links.js`、站点事实＝`source_adapter.target_domain`、下载载荷＝`downloadRequest`；`revealTarget` 改为 `previewFacts` 派生（收敛而非新增）；不为兼容旧形状留 shim |
| 4. 禁止给不存在的东西加判定、校验 | **满足** | 不建 `hd-cache` 路由、不建缓存表、不建清理入口；预取复用同一 `get`（无独立队列）；成功载荷不做缺省修补；动画类只在确有字节时判；URL 解析为空即失败（不造回退分支）；导航守卫只挡真实可达的放大非 FitToPage 两通道（原件 `:9529` 的两个消费点），不恢复收藏/视频等未实现功能的守卫；外链无站点事实即 `null`，不造兜底站点或本地相对路径 |
| 5. 必须留下良好的修改空间 | **满足** | 缓存容量/TTL 只在 `cache.js` 一处；四档缩放只在 `scaleStyleOf`、档位只在 `PreviewDialog`；键位只在 `DEFAULT_BINDINGS`＋`keyIntent`，导航守卫只在 `canNavigate`；三类外链站点/路径只在 `external-links.js`＋`target_domain`；列数映射只在 `fetchColumns`、触发只一条无值信号；角度只在 `angles`；视觉只在 `tokens.*` 与既有类名；改动面＝`http-get` 一个可选参数、`repository` 一个读函数、`view` 一个出料字段、`routes` 一个端点、`store` 一个计数器 |

---

## 11. 修订史

- v1（2026-11-16）：首版薄规格。含 19 seq 范围、状态持有者登记、依赖顺序、文件归属、接口契约、逐 seq 断言、两行承接（seq 128→`@B08`、seq 663→本 M）、12 项 `[选择]`、五项表态。
- **v2（2026-11-16，整改 r1，对象＝`m4-plan-first-review-r1.md` 的 F-1／F-2／F-3＋O-1）**：
  - **F-1**（§5.2 三处）：① 展示来源行改由 `waterfall/sort-key.js:9 displaySourceOf(facts.versions, priority.pick)` 唯一取值，`hd.js` 不自写 `isValid`、不复制 P>Y>D；② `versions` 行键名改 `page_key`／`content_key`（即 `failure.js#samePage` 入参契约，直传不映射），`sourcePid` 保留；③ 未知 outcome 由 `isTemporaryOutcome` 固定在 `hd.js` 调用点：`unknown_outcome → 非临时、不回退、不 500`，不复制 `TEMPORARY` 集合、不改 `failure.js`（B02 已交付，只消费）。
  - **F-2**（M2 移交段）：§0 承接行补 `m2-seq-table.md` 行 2/5/6 与 `fill.json` seq 2/5/6；§4.2 增 `external-links.js` 增量行（`tagHref(card, tag)`：Y `/post?tags=`、D `/posts?tags=`（原件 `:9283`／`:9287`），P 无该分支即不渲染；`openTagPage` 与 `openSourceWork` 同一动作面；作品 ID 复用 `sourceWorkHref`）；§4.1 `PreviewToolbar` 职责补「作品 ID 链接＋标签外链」，并写明本文件不拼 URL；§5.4 把「只读渲染」限定为「标签文本只读，点击走外链，不改筛选/不新增搜索」并补「作品 ID」不变量；§6 B05-R3 补两条点击断言＋新增「seq 2／5／6」保修行，含 P 不渲染与「不猜 URL」。
  - **F-3**（取 B 案）：提示改为 `PreviewDialog.vue` 的 `notice` 局部态（唯一写点＝`PreviewImage` 的 `error` 映射与下载回执）；§2 持有者行改写、§4.2 `WaterfallPage` 行删 `previewNotice`；§5.4 删 page 的 `notice` prop、补 dialog 写点与销毁语义；§6 691/695 断言改为 dialog 内文本出现＋关闭清空。**不两处各持一份**。
  - **O-1**：§5.4 滚动不变量改为「关闭预览不新增任何滚动调用；F5 沿用 651 既有 `scrollIntoView({block:'center'})`（`WaterfallPage.vue:150`）与 `payload.anchor`；仅禁止**新增** `history.scrollRestoration`／`beforeunload` 写入」，删除对既有 651 路径的否定表述。
  - 连带：O-4（§4.2 计数 14→16、删 `domain.js` 重复行并改为表下注记）、O-16（`linkHref` 单值 prop 随 F-2 删除，外链由 `external-links` 派生）、新增 `[选择]` P13（标签外链绝对化与转义）。其余观察（O-2／O-3／O-5—O-15／O-17—O-21）不在本轮修改，留施工期或后续轮次按观察处置，不扩范围。
  - **五项复表态（只对 v2 增量）**：① 功能完整——F-2 让 M2 判 `partial` 的义务段在本 M 有实体与可运行断言，F-3 让 691/695 的提示有唯一写点，F-1 让 B05-R2 按字面可施工；② 模块化——展示来源、故障分类、URL 构造全部回指既有单一实现，提示状态只有一个持有者（`PreviewDialog` 局部），page 不再持副本，新增文件无 `extends`、无超限；③ 禁止补丁套补丁——没有第二套谓词／第二套 URL 拼接／第二份提示状态，`failure.js` 零改动只消费；④ 禁止给不存在的东西加判定——`isTemporaryOutcome` 的 catch 对应真实可达输入（`outcomeFromResponse` 会产出 `http_<status>` 等非白名单值），P 标签不渲染而非造 URL，O-1 删的是对既有 651 路径的错误否定；⑤ 修改空间——标签 URL、提示文案、滚动策略各只有一处，增量仍只动既有单点文件。
- **v3（2026-11-16，整改 r2，对象＝`m4-plan-second-review-r1.md` 的 S-01／S-02／S-03／S-04）**：只修四个阻断，F-1 已闭合三处（`sort-key.js` 谓词、`page_key`／`content_key`、outcome try/catch）一字未动。
  - **S-01**（外链站点事实）：新增 §5.5 把「平台站点＋原站作品页」与「内容回链」拆成两个只读事实——`siteOrigin`＝`source_adapter.target_domain`（随卡片行出料，`view.js` 补字段、`domain.js` 注入 `siteOriginOf`），`contentBacklink`＝`origin_url`；`tagHref` 改用 `siteOrigin`＋`TAG_PATH`（Y `/post?tags=`、D `/posts?tags=`），新增 `postPageHref`（P `/artworks/`、Y `/post/show/`、D `/posts/`）承担作品 ID 链接，`sourceWorkHref` 保持内容回链语义。§4.2／§6（seq 2／5／6、B05-R3）／§9 P13 同步；验收覆盖 Y/D 的 `p.source` 指向 Pixiv、为空四类输入并核对实参站点。**不追溯 M2 PASS**。
  - **S-02**（697 列数更新契约）：新增 §5.6——保存成功 → `bumpColumnsRevision()`（`store.js`，**无值信号**）→ `WaterfallPage` 订阅后经既有 `fetchColumns()` 重读同一偏好；列数值仍只在 `ui_pref`＋`WaterfallPage.columns`，不新建设置页、不建第二个列数仓库。§2 增「列数变更信号」行、§4.2 增 `store.js` 行并改 `SettingsDialog`／`WaterfallPage` 行、§3 行 8 备注、§6 697 断言、§9 P8 同步。
  - **S-03**（698 放大态导航守卫＋键盘防抖）：§5.3 增 `canNavigate({zoomed,mode})`（原件 `:9529` 唯一实现），§5.4 把键／轮两通道的前导门（原件 `:9535`／`:9540` 各 500 ms）与守卫纳入 `dispatch`；档位唯一持有者改为 `PreviewDialog.scaleMode`（`PreviewImage` 只读 prop），守卫因此有生产读取契约。§2 缩放态行、§4.1 两个组件职责、§6 698 断言（正反例）同步；不新增按键、不恢复收藏/视频守卫。
  - **S-04**（701 角度归零写接口）：`preview-model.js` 增 `resetAngle(card)`（唯一归零写入口，整体替换 `angles`），调用方＝`PreviewDialog` 退出放大（`zoom-out`）；封面/预览/下载继续同读 `rotationOf`。§2 角度行、§4.2 增量行、§5.3／§5.4 不变量、§6 701 断言（旋转→退出放大→两面 0 且下载 `angle=0`）、§9 P6 同步；不用第二套组件角度、不访问私有字段。
  - **差异集纪律**：只改上述段（§0 一句落点、§2 三行＋表下注、§3 两行、§4.1 四行、§4.2 七行＋计数 16→18、§5.3／§5.4／新增 §5.5—§5.6、§6 五行、§7.2 第 8／12 条、§9 P1／P6／P8／P13、§10 五行、本行）；F-1 三处、S-01 外的缓存/取图/下载段未动。整改说明与逐项自证见 `m4-plan-remediation-r2.md`。
  - **五项复表态（只对 v3 增量）**：① 功能完整——四个阻断各有可运行断言锚（§6 697/698/701 与 seq 2／5／6 行），站点/列数/守卫/归零均落在真实生产链；② 模块化——站点取插件登记事实、缩放态单点、角度归零经导出写接口、列数信号无值，均为接口依赖；③ 禁止补丁套补丁——不建第二套站点表、第二个列数仓库、第二套组件角度；④ 禁止给不存在的东西加判定——守卫只挡真实可达的放大态两通道，外链无站点事实即 `null`，失败不发列数信号；⑤ 修改空间——站点/路径、列数映射、档位、角度各一处。
  - 正文（本 v3 条目追加前，即删去本节全部行后的全文）字节／行数／指纹：`59101 B／432 行`，SHA-256 `89bba6f2…`（本条目自身不计；含本条目的全文指纹以 `m4-plan-remediation-r2.md` §1 指纹表／§7 实测输出为准）。
