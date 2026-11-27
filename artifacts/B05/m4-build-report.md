# B05 M4 施工报告（19 条 seq：690—707 ＋ 663）

日期：2026-11-17　施工依据：`artifacts/B05/m4-plan.md` v3（62848 B / 440 行 /
`b916d63ce7ccfc7c9697b28a8235582283000b1e32fee8427c4e1976d2d564ea`，动工前实测一致）
义务对照：`D:\tmp\b05-m4-obligations.md`（19 条逐句原文，未改动）

## 0. 结论

- 19 条 seq 全部有可运行证据（`文件:行` ＋ 用例名／命令输出）；未交付子段逐条给 `@B06`。
- gate：`node --test` **1022 tests / 1021 pass / 0 fail / 1 skip**；e2e **326 passed**；
  单文件 `CODE_COUNT=0`（最大改动文件 `WaterfallPage.vue` 19135 B）；四条校验器末行 PASS。
- 方案缺陷登记：**1 处**（§2 缩放态行「切图唯一写点重置为原件默认 `Original`」与原件 `showNextPost` 不符，整改 r1 按 `m4-plan-change-1.md` 升为 v3.1）。落地期结构性收敛 3 处见 §8 1—3；整改 r1 修正 2 处见 §8-7（`m4-build-remediation-r1.md`）；整改 r2 修正 4 处（S-01—S-04，`m4-build-remediation-r2.md`），方案口径按 `m4-plan-change-2.md` 升为 v3.2（§8-8）；整改 r3 收口 S-01 往返代际与 S-04 无动作键延窗（`m4-build-remediation-r3.md`，方案未改）。

## 1. 方案指纹核对

| 项 | 实测 | 判 |
|---|---|---|
| 字节 | 62848 | 一致 |
| 行数 | 440 | 一致 |
| SHA-256 | `b916d63c…d2d564ea` | 一致 |

## 2. 19 条 seq 逐条

| seq | 实现位置 | 可运行证据 | 状态 |
|---|---|---|---|
| **690** 站内大图预览 | `src/web/waterfall/WaterfallCard.vue:11`（封面 click→open）→ `WaterfallMasonry.vue:22` → `WaterfallPage.vue:25,360`；`PreviewDialog.vue:6-42`（VDialog 全屏宿主） | e2e `preview.spec.js::'690 点击封面在软件内部打开大图预览（不离开瀑布流页面）'`（dialog 可见、URL 不变、1/12 序号） | 已实现 |
| **691** 后台取高清替换 | `PreviewImage.vue:42-44`／`:62-66`／`:71-73`（请求资格唯一判定 `isCurrent(token)`：每次 load 领自增代号，切离即永久失效、返回同一张卡不复活，成功/失败/销毁同判）；`:75-99`（`revoke` 唯一回收实现、`release` 复位、`fail(token,reason)` 唯一失败出口、`canDecode` 临时 URL 解码判定）；`:104-129`（取字节→临时 URL→解码通过才发布 `objectUrl`；未发布 URL 在 `finally` 回收）；`hd.js:113-126`（页解析按页身份，缺页＝候选不可用）；`preview/routes.js:29-48`（200 原始字节＋实际 Content-Type） | e2e `'691 后台取到原图后替换预览…'`、`'691 取图失败保持占位并给出如实原因'`、`'691 解码失败保持占位并给出如实原因（HTTP 200 但字节不可解码）'`、`'691 解码失败后切到有效图：恢复显示并清空提示'`、`'691 A→B→A 之后迟到的解码失败不提交（不写提示、不换图）'`、`'691 关闭后迟到的解码失败不污染下一次打开'`、`'691 旧请求失败不改变新图提示（切图后迟到拒绝被丢弃）'`、`'691 关闭后迟到的成功不新建 blob URL'`、`'691 A→B→A 往返：旧代请求的迟到结果被丢弃…'`；集成 `'691 远端取到高清…'`、`'691 目标页缺失不偷换 p0…'` | 已实现（整改 r2 关闭 S-03、整改 r3 关闭 S-01、整改 r5 关闭 S-07）；低清封面本体替换段 `@B06` |
| **692** 按当前顺序导航 | `preview-model.js:52 stepOf`（首尾停住不循环）；`PreviewDialog.vue:138 step` | 单测 `preview-model.test.js::'692 步进严格按序列、首尾停住（不循环、不自动加载）'`；e2e `'692 上一张/下一张严格按当前瀑布流顺序：首尾停住，不循环'` | 已实现 |
| **693** 有限容量自动淘汰 | `src/server/preview/cache.js:7-25`（条目/总字节双限，逐出最久未用） | 集成 `preview-cache.test.js::'693 条目数限额…（LRU，非 FIFO）'`、`'693 字节限额…'` | 已实现 |
| **694** 预取下一张 | `PreviewDialog.vue:183 prefetchNext`（打开/切图登记）；`cache.js:57 prefetch`（同一 get，无独立队列）；`routes.js:50-58` | e2e `'694 打开预览即预取下一张（末张不预取）'`（断言 POST 体 workId=下一张）；集成 `'694 预取＝同一 get 的普通取图…'`、`'694 预取失败不产生可见状态…'` | 已实现 |
| **695** 排除动画类 | `hd.js:16 sniffContentType`／`:38 gifFrameCount`／`:77 webpIsAnimated`／`:91-97 isAnimatable({bytes})`（内容即权威：先按字节定格式再按块结构判，声明/扩展名不覆盖）；`:144`／`:185` 调用点；`routes.js:35`（415 `animatable_excluded`） | 单测 `preview-format.test.js` 四条（ugoira zip／多帧 GIF／WebP ANIM|ANMF／静态放行／`'695 内容权威：声明类型/扩展名与实际字节错配时一律按字节判定'`）；集成 `'695 远端动图…'`、`'695 本地动图同样排除…'` | 已实现（整改 r2 关闭 S-02）；封面/列表侧排除 `@B06` |
| **696** 资源管理器定位 | 属 M1 已交付（`reveal.js:13 absolutePathOf` 本 M 抽为共用构造点，端点行为不变） | 既有 e2e `waterfall.spec.js::'24 卡片定位动作直达既有 reveal 端点…'` 仍 PASS | 不涉及（非本 M 主落点） |
| **697** 单一列数设置 | `waterfall/prefs.js:41-44`（0＝自动，`>=0` 整数）；`SettingsDialog.vue:13-31,73-82,129-160`（唯一控件：选项集逐字取原件 :8751 `allColList`，GET 回填→PUT→`bumpColumnsRevision`）；`shell/store.js:301-307`（无值信号）；`WaterfallPage.vue:132,179`（订阅后重读同一偏好） | 集成 `prefs-restart.test.js::'697 列数单一设置：0＝自动／固定值，重启原样恢复，非法值不落库'`；e2e `waterfall.spec.js::'697 列数单一设置：全档可选、>8 档生效并刷新保持、自动回断点表'`（整改 r4 关闭 S-05） | 已实现 |
| **698** 保留原有键鼠、不加新键 | `PreviewDialog.vue:164-171 passGate`（原件 `debounce(fn,500,true)` 前导语义：每事件重设静默窗口，静默满 500 ms 才重新武装；两通道各持一个计时值 `:69-70`）、`:172-187 onKeyup`（**每个 keyup 先过门再判键**：无动作键只延窗不导航）、`:188-192 onWheel`；`preview-model.js:60 keyIntent`（a/A/d/D 固定别名；f/F 不实现）、`:72 canNavigate`（放大非 FitToPage 不换图）；`shell/hotkeys.js:14-16`、`:136-142` | e2e `'698 固定别名 a/A/d/D 与可改键并存；未登记键不动作'`、`'698 键/轮各持 500 ms 前导门：窗口内连按只走一步'`、`'698/701 放大态（非 FitToPage）不换图；退出放大归零角度'`、`'698 持续输入只放行首发，静默 500 ms 后恢复放行'`、`'698 混合键序列：无动作键同样重设静默窗口…'`；单测 `'698 导航守卫…'`、`'698 键意图…'` | 已实现（整改 r2／r3 关闭 S-04） |
| **699** 下载只作用当前图 | `PreviewDialog.vue:146-150 onDownload`（发载荷＋如实回执，不前进不关闭）；`PreviewToolbar.vue:30-44`（悬停菜单 2/3/4）；`preview-model.js:90 downloadRequest` | e2e `'699 下载只作用于当前所看图片：不前进、不关闭、如实回执'`；单测 `'D019-4 下载时附着：点击瞬间读取实时角度'` | 已实现；下载执行/落盘 `@B06` |
| **700** 关闭回原位、不新增定位 | `WaterfallPage.vue:366 closePreview`（只置 `preview=null`，无 `scrollTo/scrollIntoView/scrollTop` 调用）；`PreviewDialog.vue:110-120`（close 只 emit） | e2e `'700 关闭后回到原浏览位置（不强制回顶、不强制定位最后预览图）'`（关闭前后 scrollY ±2px） | 已实现 |
| **701** 保持原缩放交互 | `preview-model.js:84 scaleStyleOf`（四档同 `scaleImgStyleMap`）；`PreviewDialog.vue:123-135`（zoom/zoom-out/rotate 唯一写点；`:143-146` 切图不改缩放态；`:127-131` 退出放大同点归零角度与位移）；`PreviewToolbar.vue:17-29`（四档按钮＋旋转＋退出放大）；`PreviewImage.vue:46-52`（只读档位渲染）、`:73-77`（位移唯一归零方法，切图 `:81` 同法复位） | 单测 `'701 缩放样四档取值与原件 scaleImgStyleMap 一致'`、`'701 退出放大归零…'`；e2e `'701 四档缩放按原件 scaleImgStyleMap 取值'`（逐档取内联尺寸）、`'701-a FitToPage 放大态切图不改缩放态：键/轮仍可继续导航'`、`'701-b 退出放大归零位移与角度；Original 放大态仍禁止换图'`（整改 r1） | 已实现（整改 r1 关闭 F-1／F-2） |
| **702** 本地原图优先 | `hd.js:131-142`（`readBytes` 直读，不触上游） | 集成 `'702 本地已有原图优先：直接读盘，一次上游都不发'`、`'702 本地读盘失败：如实失败，不改用远端'`；e2e `'691 …（本地已有原图优先）'` | 已实现 |
| **703** 无手动清理入口 | `cache.js` 只导出 `get/prefetch`（无 clear/purge）；`preview/routes.js` 只有 GET hd ＋ POST prefetch | 集成 `'703 无清理入口：模块只暴露 get／prefetch…'` | 已实现 |
| **704** 已取得内容可供下载复用 | `cache.js:29-38`（命中返回同一 `result`，含原始字节，供下游直取） | 集成 `'704 已取得即复用：第二次取图不再触上游，返回同一结果'` | 已实现（复用段）；正式下载落 1an `@B06` |
| **705** 在途请求共享 | `cache.js:40-41`（`inflight` 按 key 共享） | 集成 `'705 在途共享：同一 (workId,pageKey) 并发两次只发一次上游'`、`'705 在途键含页身份…'` | 已实现（共享段）；下载侧复用 `@B06` |
| **706** 关闭不终止在途 | `cache.js`（无取消路径，失败不入缓存）；`PreviewDialog.vue:103-106`（关闭只移除监听） | 集成 `'706 客户端断开不终止在途：丢弃结果仍在后台完成并入缓存'`；e2e `'75 重启不恢复未关闭预览…'` | 已实现；保存到 1an `@B06` |
| **707** 打开时冻结导航序列 | `preview-model.js:40 buildSequence`（浅拷贝）；`WaterfallPage.vue:360-363`（打开时建快照，关闭即失效） | 单测 `'707 序列快照：打开时浅拷贝，后台 items 变化不改当次顺序；重开取最新'` | 已实现 |
| **663** F5 位置恢复不另立策略 | `WaterfallPage.vue:164-172`（沿用 651：服务端按锚点归页＋`scrollIntoView({block:'center'})`）；`src/` 无 `beforeunload`/`scrollRestoration` 写入 | e2e `'663 F5 位置恢复沿用锚点路径（history.scrollRestoration 未被改写）'`（非页首滚动→reload→锚点卡在视口内） | 已实现 |

## 3. 本 M 承接项

| 项 | 实现位置 | 证据 |
|---|---|---|
| B05-R1 预览缓存 24h、命中不续期 | `cache.js:29-38,45` | 集成 `'B05-R1 TTL 24h：过期即视为未命中并重取；命中不续期'` |
| B05-R2 跨源回退仅预览且同页 | `hd.js:153-161`（`displaySourceOf`＋`previewFallbackPermitted`） | 集成 `'B05-R2 临时失败＋同页跨源：允许回退并成功'`、`'…但候选不同页：不许可跨页充替身'`、`'永久失败 outcome（来源确认删除）阻断后续候选…'` |
| B05-R3 标签/外链（M2 移交 seq 2/5/6、41/51/1040） | `external-links.js:22/30/39`（三个构造点）；`tag-cn.js:10/15`；`main.js:42-47`（启动装配 `await ensureTags()` 完成取表后才创建可交互根实例）；`PreviewToolbar.vue:47-60` | e2e `tag-display.spec.js` 11 条（原文恒显／未映射只显原文／选文不跳变／挂起取表→交互边界→释放响应的迟到译表／取表失败不永久等待／无纠错词典／展示位只在详情／标签外链／作品 ID／原站链接／无标签导出；整改 r4 关闭 S-06）；单测 `external-links.test.js` 7 条、`tag-cn.test.js` 4 条；集成 `external-links.test.js` 5 条（Y/D/P ＋ 回链为空四类输入） |
| REQ-D019-1 后半 预览旋转 | `preview-model.js:33 resetAngle`（唯一归零写口）；`PreviewDialog.vue:126-131`（`zoom-out` 唯一调用点） | e2e `rotate-download.spec.js::'REQ-D019-1 预览内旋转：封面/预览同源，关闭不归零，退出放大归零'` |
| REQ-D019-4 前半 下载角度附着 | `preview-model.js:90 downloadRequest(card,tier,rotationOf)` | 单测 `'D019-4 下载时附着：点击瞬间读取实时角度（旋转两次＝180°）'` |

## 4. 五项表态（逐条自证）

1. **功能完整**：19 条 seq 逐条有 `文件:行` 与可运行证据（§2）；e2e 326／集成 29 条瀑布流＋26 条预览／单测补齐。未交付子段：691 低清封面替换、695 封面与列表侧排除、699/704/705/706 的下载执行与落盘 → `@B06`；无 seq 丢失。
2. **模块化**：
   - 依赖接口不依赖实现：预览链 `routes → cache → hd` 只经构造函数注入（`http/routes.js:55-72`）；`siteOriginOf` 由组合根注入（`waterfall/domain.js:20-27`），`external-links.js` 只消费卡片出料字段；未深引用对方内部路径／字段。
   - 单一职责：`preview/hd.js`（取图与候选链）、`preview/cache.js`（容量/在途）、`preview/routes.js`（参数与响应写）、`waterfall/domain.js`（域装配）各自一句话说得清；`PreviewDialog`（开合/导航/缩放态）、`PreviewImage`（字节渲染）、`PreviewToolbar`（工具条与三构造点消费）三层不交叉。
   - 组合优先：本 M 未新增任何 `extends`，全部为工厂＋注入＋组件组合。
   - 状态纪律：缩放档位唯一持有者 `PreviewDialog.scaleMode`；角度唯一持有者 `preview-model.js:16 state.angles`（唯一写口 `rotate90/resetAngle`）；列数只经 `ui_pref` 与 `WaterfallPage.columns`（信号不带值，`store.js:301`）；`http-get` 无新增模块级可变状态。**单文件 ≤20000 B**：最大改动文件 `WaterfallPage.vue` 19135 B，新增文件最大 `PreviewDialog.vue` 9414 B，`CODE_COUNT=0`。
3. **禁止补丁套补丁**：高清取图、缓存、外链、列数、角度、导航各只有一处权威实现；未加覆写层／兼容分支；`revealTarget` 改为 `previewFacts` 的派生（同一匹配，不建第二套）。
4. **禁止给不存在的东西加判定**：删除 `indexOfCard` 缺项回退（O-S4，调用方保证卡来自同一 items）；`hd.js` 的 `isTemporaryOutcome` 只包既有 `classifyOutcome`，未复制 TEMPORARY 集合；无「以后可能」的清理端点、队列、写盘钩子。
5. **良好修改空间**：站点事实与内容回链分离（`siteOrigin` vs `originUrl`），加来源只需扩 `TAG_PATH/POST_PATH`；列数信号无值，新增偏好消费方只多一个订阅；`http-get` 二进制为可选参数，既有调用面零改动。

## 5. 状态纪律核对表（对照方案 §2）

| 状态 | 唯一持有者 | 本 M 读写方 |
|---|---|---|
| 角度 `state.angles` | `src/web/waterfall/preview-model.js:16` | 读：卡片封面（Masonry `angleOf`）、预览图、下载载荷；写：`rotate90`（卡片/工具条）、`resetAngle`（仅 Dialog `zoom-out`） |
| 缩放档位 `scaleMode`/`scaleOn` | `PreviewDialog.vue:63-64` | 读：`PreviewImage`（只读 prop）、`PreviewToolbar`（高亮）；写：仅 Dialog 自身 |
| 提示文案 `notice` | `PreviewDialog.vue:66` | 写：`onDownload`／`onImageError`；读：模板 |
| 列数 | `ui_pref:waterfall_columns` ＋ `WaterfallPage.columns` | 写：`SettingsDialog.saveColumns`（PUT 成功后 `bumpColumnsRevision`）；读：`WaterfallPage.fetchColumns`（信号触发重读） |
| 预览缓存 | `src/server/preview/cache.js`（进程内单实例，`http/routes.js:72` 构造一次） | 读/写：仅 `preview/routes.js` |
| 导航序列 | `WaterfallPage.preview.cards`（打开时快照） | 只读下发 Dialog；重开重建 |

## 6. gate 输出（本机实跑）

```
$ node --test
ℹ tests 1022
ℹ pass 1021
ℹ fail 0
ℹ skipped 1
ℹ duration_ms 17888.1084

$ node node_modules/@playwright/test/cli.js test --output=D:/tmp/e2e-final
  326 passed (1.6m)

$ Get-ChildItem src,tests -Recurse -File | Where-Object { <code exts> -and $_.Length -gt 20000 }
CODE_COUNT=0        # 仅 data JSON 超限：src/server/tag-cn.json(388749) / pinyin-table.json(266981)，非代码扩展名、pre-commit 不拦

$ node tools/verify-batch-plan.mjs     → PASS V1–V7
$ node tools/verify-schedule.mjs       → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-table.mjs B05→ PASS BATCH-TABLE B05
$ node tools/verify-readers.mjs        → PASS ZERO-READER keys=951
```

`npx vite build`：`✓ 622 modules transformed`，`dist/web/assets/index-*.js 399.59 kB`。

## 7. 施工期变更清单（本 M 触碰的文件）

**新增**：`src/server/preview/{hd,cache,routes}.js`、`src/server/waterfall/domain.js`、
`src/web/waterfall/{PreviewDialog,PreviewImage,PreviewToolbar}.vue`、`src/web/waterfall/tag-cn.js`、
`tests/unit/waterfall/{preview-model,tag-cn,external-links}.test.js`、`tests/unit/preview/preview-format.test.js`、
`tests/integration/preview/{preview-cache,hd-fetch}.test.js`、`tests/integration/waterfall/external-links.test.js`、
`artifacts/B05/evidence/hd-url-probe.md`、本报告。

**修改**：`src/server/platform/http-get.js`（可选 `binary` ＋ `contentType` 采集）、
`src/server/waterfall/{reveal,repository,view,routes,prefs}.js`、`src/server/http.js`（`err.payload`）、
`src/server/http/routes.js`（域/取图/缓存装配）、`src/server/main.js`（`platformClient`）、
`src/web/waterfall/{external-links,preview-model,WaterfallCard,WaterfallMasonry,WaterfallPage}.js|vue`、
`src/web/shell/{store,hotkeys,theme,SettingsDialog}`、`src/web/shell/tokens.json`（两个预览色值）、
`src/web/main.js`（`ensureTags` 预热）、测试夹具与既有用例（见 §9）。

## 8. 落地期结构性收敛（非方案缺陷，逐条说明）

1. **`PreviewImage` 收 `card` 而非 `url`**：前端守卫（`tests/unit/platform/egress-whitelist.test.js`）
   要求 fetch 只能以 `/api/…` 字面量发起；唯一例外改为机检「该文件唯一一次 fetch 的实参必须由
   `hdUrlOf(card)` 构造」。为此把地址构造留在一处（`preview-model.js:95`），组件不接 URL prop，
   Dialog 少一个 computed。行为不变（e2e 691/701/699 全绿）。
2. **删除 `indexOfCard` 缺项回退**（O-S4）：调用链保证传入卡来自同一 `items`，`-1` 不可达；
   保留回退会把「不在快照内」静默换成首张。单测同步改为按卡片身份定位。
3. **`PreviewDialog` 去掉 `hide-overlay`**：R2C-04 死字段扫描把 Vuetify prop `hide-overlay` 命中
   `\boverlay\b`；该 prop 对全屏自带底色无行为意义，移除而非放宽守卫。
4. **两处色值入 tokens**：提示条（`maskTextColor`/`maskBackground` 复用）与暗底按钮
   （`waterfall.previewButtonBackgroundDark` 新增一键）——满足「组件零字面色值」机检，未造第二套视觉体系。
5. **`PreviewDialog` 补 `--pt-radius` 变量**：工具条构件引用了未定义的 `--pt-radius`（圆角回落 0），
   由宿主统一下发同一 `cardRadiusPx`（一处事实）。
6. **`SettingsDialog` 列数标签去掉文档口吻**：「瀑布流列数（自动／固定，唯一列数设置）」→
   「瀑布流列数（自动／固定）」，界面不承载规范说明。
7. **整改 r1（一审 F-1／F-2）**：`step()` 删除 `scaleMode='Original'`——原件 `showNextPost`
   （`:9391-9405`）不改 `imgScaleState`，切图后仍在 FitToPage 放大态，`canNavigate` 不再锁死；
   `PreviewImage.resetOffset()` 成为唯一归零方法，`zoom-out` 与角度归零同一写点调用，切图仍走同一方法
   （原件换元素即复位，不另开第二条归零入口）。方案同步 v3.1（`m4-plan-change-1.md`），
   报告 `m4-build-remediation-r1.md`，用例 `preview.spec.js` 701-a／701-b。
8. **整改 r2（二审 S-01—S-04）**：691 请求生命周期闭合（`isCurrent` 唯一资格判定，成功/失败/销毁同判；
   不 abort，706 语义不变）；695 内容即权威（`isAnimatable({bytes})`，删 URL/MIME 覆盖分支）；
   691 目标页缺失不拿 p0 顶替（`resolveUrl` 删 `?? res.pages[0]`，走既有「候选不可用」）；
   698 前导门恢复原件 debounce 语义（每事件重设静默窗口，静默满 500 ms 重新武装，两通道独立）。
   方案按 `m4-plan-change-2.md` 升 v3.2；报告 `m4-build-remediation-r2.md`；新用例 5 条
   （`preview-format.test.js:67`、`hd-fetch.test.js:310`、`preview.spec.js:345／368／397`）。
9. **整改 r3（二审 r2 的 S-01／S-04 未闭合点）**：691 资格判定由「card 身份」改为**请求代号**——
   `PreviewImage` 每次 load 领 `++reqSeq`，`isCurrent(token)` 单点比对，切离即永久失效（A→B→A 不复活），
   关闭同样自增使在途提交作废；698 的 `onKeyup` 把 `passGate` 提到按键过滤之前，无动作键（q 等）
   只延静默窗口不导航（原件 debounce 包住整个 keyup 回调）。方案未改（§5.4 原文已是事件级语义）。
   报告 `m4-build-remediation-r3.md`；新用例 2 条（`preview.spec.js:219`、`preview-keys.spec.js:223`）；
   `preview.spec.js` 追加后 23944 B 超 20 KB 上限，按功能边界拆出 `preview-keys.spec.js`
   （13201＋11969 B，用例逐字搬运、断言未改）。
10. **整改 r5（二审 r6 的 S-07）**：HTTP 200、`res.ok`、Blob 成功之后浏览器解码失败原先无出口
    （`createObjectURL` 立即发布，`img.complete=true` 但 `naturalWidth=0`，占位已移除、提示为空）。
    `PreviewImage.load()` 改为：同一 blob 先建**临时 URL** 交浏览器 `new Image().decode()` 判定，
    通过后才发布为 `objectUrl`；判定失败与 `res.ok===false`／取字节异常共用 `fail(token,reason)` 单一出口，
    未发布的临时 URL 在 `finally` 经唯一 `revoke` 实现回收；不允许解码的字节从不挂到 `<img>`。
    未改 props／事件／`onImageError` 文案映射，未动 `PreviewDialog`；方案契约不变，未出 plan-change。
    报告 `m4-build-remediation-r5.md`；新用例 4 条（`preview.spec.js:69／95／111／138`）。

## 9. 既有用例升级（均为 M4 预期变更，非回归）

| 用例 | 变更 |
|---|---|
| `preview.spec.js`（原缺席族） | 重写为真实预览断言：690/691×2/692/694/698×3/699/700/701/43/48/57/75（43/48/57 由「无预览面」升级为「预览内无多页/轮播/复制」）；整改 r1 补 701-a（FitToPage 放大态切图仍可导航）／701-b（退出放大归零位移，Original 放大态仍禁止换图） |
| `waterfall.spec.js` B05-R5 | 「卡片不发 open、封面不可交互」→「卡片/瀑布流各含 open、封面即入口」；补 663、697 |
| `tag-display.spec.js` | 缺席反证 → 真实标签区四态＋三类外链；保留 51 无纠错词典 |
| `rotate-download.spec.js` | 补预览内旋转/关闭不归零/退出放大归零 |
| `artist-panel/selection.spec.js` '85' | 「预览键未激活」→「预览键只在预览作用域生效」（3 项已登记）＋组合键点击会开预览时先关闭 |
| `shell/topbar.spec.js` '106/991' | 滚动断言前等卡片出齐（M4 启动多一次标签表读取，首屏高度到位前 `scrollTo` 会被钳制） |
| `hotkeys.test.js` | preview 作用域由「无分支」改为「由绑定前缀推导」 |
| `single-representation`／`egress-whitelist`／`m7-negatives`／`schema-negative` | 按本 M 新增面更新：色值入 tokens、`hd.js` 入出网白名单、`/api/preview/*` 入前端出口清单、`hide-overlay` 移除 |

## 10. 观察 16 条逐条判定（二审 r3 §3 去重后仍挂项）

| 编号 | 判定 | 落点／说明 |
|---|---|---|
| O-2 POST 预取未标选择 | 可接受 | 预取＝`cache.prefetch` 的同一 `get`（`cache.js:57`），无独立队列/累计；选择已由方案 §5.2 语义固定，不改产品。 |
| O-3 替代方案未逐项明列 | 可接受 | 文档层；实现未增分支。 |
| O-5 readBytes 提供方 | 已按方案落实 | 组合根注入：`http/routes.js:64-70`：`readBytes: (relPath) => fs.readFileSync(reveal.absolutePathOf(relPath))`（:70）；路径构造唯一在 `reveal.js:13`，未另写文件匹配。 |
| O-6 HD／cache 构造点 | 已按方案落实 | `http/routes.js:64,72` 每进程各构造一次，跨请求共享；测试夹具同型（`waterfall-env.js:85-93`），不按请求新建。 |
| O-7 WaterfallPage 体积 | 已按方案落实 | 19135 B（<20000，余量 865 B）；新增内容按「预览开合/列数订阅」两段功能接线，无压缩。 |
| O-11 移动端浮动标签位置 | 可接受 | 标签区沿用 `img-detail-tags` 构件（`PreviewToolbar.vue:182-193`，bottom 12px），未新造移动位置策略；e2e 断言可见与文本。 |
| O-12 远端 HD 成功证据 | 已按方案落实（如实登记） | D 实测端到端成功（`evidence/hd-url-probe.md`：JSON 200 → `file_url` → 图像 200 `image/jpeg` 310625 B）；Y 连接超时、P 需授权且本机不可达——如实降级（临时失败/候选不可用），解析链由本机 HTTP 桩集成测试覆盖；未改实现、未加回退。 |
| O-15 单页 pageKey 归一 | 已按方案落实 | HTTP 边界 `preview/routes.js:13-17`（空串→null）与仓库入口 `repository.js:106-107`（`''`→null）各归一自己的入参；对外只有一种单页身份，缓存键 `workId#` 不产生第二份；集成用例 `'所有格：pageKey 缺省与空串同指单页卡…'`。 |
| O-18 VDialog 滚动锁 | 已按方案落实 | e2e 700 实测关闭前后 `scrollY` ±2px；未新增关闭定位策略；`persistent` 保留、`hide-overlay` 移除（§8-3）。 |
| O-19／O-S1 F5 采样点 | 已按方案落实 | e2e 663：先滚到非页首（>0）、reload 后断言锚点卡在视口内、`history.scrollRestoration==='auto'`；未改 651 策略。 |
| O-r2-4 error(reason) 取得 | 已按方案落实 | `PreviewImage.vue:79-90` 用 `fetch` 读字节，415 → `animatable_excluded`，其余非 2xx → `preview_fetch_failed`；`PreviewDialog.vue:152-156` 映射文案；不靠破图事件猜原因。 |
| O-S4 indexOfCard 缺项回退 | 已按方案落实 | 回退已删除（§8-2）；调用链保证卡在快照内，不另加不变量校验。 |
| O-I2-01 泛称 dispatch 与门范围 | 已按方案落实 | 只有键（`onKeyup`）与滚轮（`onWheel`）过 `passGate`＋`canNavigate`；工具条/侧边按钮直接 `dispatch`（不套门），与原件显式按钮路径一致。 |
| O-I2-02 siteOriginOf 与 view 新形参 | 已按方案落实 | `domain.js:20-27` 注入 `siteOriginOf`；`view.js:12,26` 逐行补 `siteOrigin`；`_waterfall-fixture.js` 改用 `createWaterfallDomain`（不另造站点常量）。 |
| O-I2-03 P 路径引用精度 | 可接受 | 路径值正确（`/artworks/`）；引用行号精度属文档，不改代码。 |
| O-I2-04 Dialog 监听/计时器销毁 | 已按方案落实 | `PreviewDialog.vue:100-106` mounted 装、beforeDestroy 拆（keyup/wheel）；两门为时间戳（`keyGateAt`/`wheelGateAt`），无待清理 timer；无跨会话共享。 |

## 11. 未交付段与去向

| 段 | 去向 | 说明 |
|---|---|---|
| 691 低清封面→高清替换的「正式原图落盘复用」外的封面本体段 | `@B06` | 本 M 只做预览面替换；封面缓存体系属下载/封面批。 |
| 695 封面/列表侧动画资源排除 | `@B06` | 预览端点已 415 排除；列表/封面取图链在下载批。 |
| 699 下载执行（选档→生成→落盘） | `@B06` | 本 M 交付载荷（`{workId,pageKey,tier,angle}`）与回执纪律。 |
| 704/705 下载复用预览已取内容／在途请求 | `@B06` | 缓存已返回同一 `result` 与共享 `inflight`，下载侧接线在 B06。 |
| 706 下载任务完成后保存到 1an | `@B06` | 缓存不因关闭中止（已证），落盘属下载批。 |
| B05-R3 的译文编辑/纠错词典 | 不实现（seq 51 负向） | 只读表；无写入口。 |

## 12. 风险与遗留

1. **e2e 截图产物**：`tests/e2e/fixtures/proof.js` 每跑一次重写 `artifacts/B03/screenshots/**`（既有机制），
   本次全量 e2e 后 `git status` 会显示大量图片改动——属证据产物刷新，不含逻辑变更。
2. **网络环境**：Y／P 本机不可达（`evidence/hd-url-probe.md`），远端成功证据由 D 实测＋本机 HTTP 桩覆盖；
   环境恢复后可按同一探测命令复验，无需改代码。
3. **全量 `node --test` 偶发**：本轮共 5 次全量，4 次 `0 fail`、1 次 1 条未落名的失败（随后 3 连跑 0 fail）；
   未观察到与 M4 改动相关的稳定失败。建议入库前再跑一次全量 gate。
4. 观察项 O-2/O-3/O-11/O-I2-03 仍为「可接受」类文档/展示细节，未新增产品分支。
