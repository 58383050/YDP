# B05 M3 施工方案（薄规格）v30

日期：2026-11-16　范围 41 条 seq　按用户 2026-11-16 裁定：**只写接口契约、依赖顺序表、文件归属**，不写逐文件字节预算、不写逐测试用例清单。

判据回需求原件：`D:\tmp\b05-m3-obligations.md`（41 条逐句原文，机读自 `ledger/rules.jsonl`）。本文件只回答「放哪个文件、怎么算、怎么验」。

**修订史**：v2 闭合 r1 的 B-01…B-07；v3 闭合 r2 的 N-01…N-12；v4 闭合 r3 的 N-01/N-02；v5 闭合 r4 的 E1—E4；v6 闭合 r5 的 E2/E6；v7 闭合 r6 的 B1/B2/B3；v8 闭合 r7 的 B1（空集合判定）、O-01…O-06；**v9 闭合 r8 的 B1（seq 85 侧栏三组合键在文件归属里无承接方、`hotkeys.js` 的 `'list'` 作用域无调用方、`ArtistPanel.vue` 仅剩 1300 B 未预拆）——新增 `panel-selection.js`（范围/切换/批量写入唯一实现，走既有端点）、`PanelList.vue` 承接键盘与点击分流（7361→≈10 KB）、`ArtistPanel.vue` 只加 ≤400 B 转调；`resolveKey` 作用域收为 `'list'|'pageInput'`（删 `'waterfall'`/`'other'` 空分支，瀑布流不多选由「不注册处理器」结构性满足）**，并吸收 r8 的 O-01（`114/121`）、O-02（删 `canCommit`）、O-03（`isEmptyView` computed 单一谓词）、O-04（Ctrl+A 范围写死为「当前筛选结果全部可选条目」）；**v10 吸收 r9 的五条观察（均不阻断）：O-01 两条转调成功后各 `refresh()` 一次、O-02 删 `selectAll`（Ctrl+A 直接用 `selectableIds`）、O-03 `artistId` 全链统一数值型、O-04 `DEFAULT_BINDINGS` 注明 Shift/Ctrl 点击为固定鼠标语义不参与改键、O-05 依赖表行 10 消费方补 `PanelList.vue`**。**v11 闭合二审 r1 的 B-01…B-05（均判功能缺漏）：B-01 修饰键改在事件产生点取——`ArtistRow.vue` 的 checkbox 由 `@change` 改 `@click`，`select` 载荷带 `shiftKey`/`ctrlKey`，`PanelList` 仍是唯一分流、`panel-selection` 仍是唯一计算/写面；B-02 退出改「先清理后报成功」——`stream.close()` → 连接排空（`server.getConnections()` 轮询，本请求豁免，3 s 上界）→ `server.close()` → 写 `{ok:true}` → `finish` 后退出；排空超时回 `{ok:false, error:'connections_not_drained'}` 且**不退出**；B-03 跳页意图用已有 `seq` 绑定本次提交与清理（旧响应不得提交、不得清新意图，`PageInput.cancel()` 不再写 `seekRequest`）；B-04 取消 `MAX_DIGITS=7` 的「非法」语义，改有界解析＋`overflow` 映射 `Number.MAX_SAFE_INTEGER` 交服务端夹取；B-05 `ArtistPanel`/`SourceManagerModal`/`LogsModal` 三处硬编码亮色改按 `$vuetify.theme.dark` 取 `tokens.colors.{dark,light}`（与 `DashboardPage.vue:76` 同一既有范式），并重算 `ArtistPanel` 余量**。**v12 闭合一审 r11 的 B-1/B-2 与六条观察：B-1 退出排空永不收敛（`stream.js:22` 写 `Connection: keep-alive`，`res.end()` 不关 TCP；`web/main.js:43` 的 EventSource 在退出后自动重连，`getConnections()` 恒 ≥2）→ 新增 `src/web/shell/panel-stream.js` 作 EventSource 唯一持有者，`exit-flow.confirmExit()` 在 POST 前 `close()` 退订，`/api/exit` 路由声明 `raw: true` 自管响应；B-2 `panel-selection.toggleId` 零读者 → 删除，Ctrl 分支用 `!entry.selected`；O-01 前导零改为「跳过前导零后对有效数字计数」；O-02「三处清空」改为「五处调用均经 `clearIntent`」；O-03 `SourceButtons` 的 `--sb-*-light` 三行随模式取值并去 `-light` 命名；O-05 体积统一「≤550 B，留到 ≤650」；O-06「幂等键」改为模块级 `exiting` 布尔；O-07 seq 85 断言补「第二次 Shift 连选的范围起点」**。**v13 闭合一审 r12 的 B-1/B-2 与八条观察：B-1 `inflight()` 无注入路径（`main.js:332` 的 `createHandler(...)` 是内联实参、无变量可闭包）→ `handle` 绑定为变量，`hooks` 增 `getInflight: () => handle.inflight()`，`createRoutes` 调用与 §4.1 表同步；B-2 `SourceButtons` 的 `--sb-*-light` 三行**只改值不改名**（改名会让 `:278/:295/:306/:327` 四处未定义、丢 1px 边框），`dark` 改 computed（`:4`/`:191` 不动）；O-01 空串统一为 `empty`；O-02 §8 体积同步 550/650；O-03 退出失败分支重开 `stream()`；O-04 关流的理由改为「避免重连产生新在途请求」；O-05 排空用绝对截止时间；O-06 注明只保证 API 请求排空；O-07 `web/main.js` 改局部常量；O-08 保留 `--sb-dark-*` 并写明理由**。**v14 闭合一审 r13 的 B-1/B-2 与三条观察：B-1 `§4.1` 的 `lifecycle/routes.js` 行仍只写 `hooks.getServer`（与 §3/注 A 相反）→ 补 `hooks.getInflight`；B-2 失败重开 `stream()` 只恢复连接、不恢复监听（三个监听挂在旧实例上）→ `panel-stream.js` 增「事件名→处理器」登记表，`stream(handlers?)` 首次登记、重建后重放，`close()` 不清登记，`web/main.js` 只登记不持实例；O-01 删 `SourceButtons` 的不可达 list 模式 `theme-toggle` 与 `data().dark`（否则 computed 需加 setter＝给不可达写点加判定），M2 移交的 `test.fixme` 180 深色两主色由顶栏第四项触发、并入 seq 128；O-02 §3 行 0 净减同步为 1.7—1.8 KB；O-03 `stream()` 幂等写成契约并补断言（两次调用只建 1 个 EventSource）**。**v15 闭合一审 r14 的 B-1（删按钮范围写成 `:38—44`，漏 `:37` 的 `<button` 开标签，按字面施工会留孤立开标签、SFC 编译失败 → 改 `:37—44`）与三条观察：O-01 同删 `:291—299` 的 `.source-buttons__theme` 死样式；O-02 `stream(handlers)` 在已有实例时按事件名覆盖登记（幂等）；O-03 `§3` 行 7 消费方改为「登记三个处理器」**。**v16 折入一审 r15 的 O-01（`--sb-border-light` 引用计数由「五处」改为「四处」，原 `:295` 随死规则一并删除），无其它改动；v16 送一审全量 r16**。**v17 闭合一审全量 r16 的 B-1/B-2 与三条观察：B-1 seq 114「显示明确的正在准备状态」无落点 → `PageInput` 增由 `seekRequest !== null` 派生的 `pending` 展示位（不新增状态持有者），§5.2 契约与 §6 断言各补一处；B-2 seq 115「有内容更新」无触发源 → `WaterfallPage` 订阅既有 `onCrawlChanged`、比对 `total` 与本地 `frozenTotal`，仅真实变化置局部 `updateHint`，复用既有状态文本构件、不新建轮询，§2 状态表注明为局部态；O-01 全屏职责与「系统退出/焦点变化」断言补齐；O-02 seq 117 补「轻量反馈」；O-03 `pageCount` 断言加「`applyView` 后」限定**。**v18 闭合一审 r17 的 B-1—B-3：B-1 比对字段 `total` 不在任何载荷（`head()` 只出 `pageCount`/`totalKnown`）→ `snapshot.js` 的 `head()` 增 `total`，§4.2 增该文件归属与两条单测，§3 行 5 同步；B-2 探针若用 `GET /api/waterfall?page=1` 会新建浏览文档并触发淘汰、打掉自己的 `viewId` → 改用 `GET /api/waterfall/page?viewId&version&page=1`（同文档，409＝换代不置提示）；B-3 `updateHint` 无清除写点 → 只在主动刷新成功时置 `false`，跳页/加载更多不清（同一快照 `total` 未变）**。**v19 闭合一审 r18 的 B-1/B-2 并折入三条观察：B-1 探针读的是冻结快照的 `total`（`snapshot.total` 在 `freeze()` 写一次后同一文档内恒定，`total !== frozenTotal` 恒假、提示永不出现，r17 B-1/B-2 在 v18 互相抵消）→ 改为只读实时总量：`view.js` 增 `count({strict})`、`routes.js` 增 `GET /api/waterfall/count`（不建文档、不改快照、不淘汰配额），探针与 `frozenTotal`（`init` 首屏/刷新成功时同刻写入）同走 `count`；B-2 按修法 B 案：不改 `head()`、不改 `routes.test.js:79—82` 键集断言；O-01 seq 115 补「同一冻结期内连续两次探针 `total` 相同」；O-02 `store.js` 行号校正为 `198—201`；O-03 §2 状态表写明比对的是实时总量**。**v20 闭合一审 r19 的 B-1 并折入两条观察：B-1 基线竞态——`frozenTotal` 由另一次 `count()` 请求写入，「与冻结快照同刻相等」不成立（`count` 先到则假提示、后到则吞提示），按 r19 推荐 **A 案**：恢复 `snapshot.js` 的 `head()` 出料 `total` 作基线（与冻结严格同刻、三出口同源），探针保持 `count()` 实时；`routes.test.js:79—82` 键集加 `'total'` 并加 `total === 45` 断言；O-01 `count` 删去无作用的 `strict`（无参、端点无 query）；O-02 「`count === 冻结 total`」空测改为受控用例（冻结后插入发布记录，断言 `count > frozenTotal`）**。**v21 折入一审 r20 的两条观察（增量 PASS 后按 §5 补全量前的收尾）：O-01 订阅时序——`onCrawlChanged` 订阅推迟到 `init()` 成功提交首屏之后（`frozenTotal` 已写入），消除加载期「基线未写先比对」的假提示边角，不用 null 守卫；O-02 §4.2 注明 `total` 随 `head()` 全出口出料、`/api/waterfall/page` 侧不消费，不为 `/page` 单独裁剪形状**。**v22 闭合一审全量 r21 的 B-1/B-2：B-1 「冻结只覆盖成员/顺序/页号映射，即时可视状态不纳入」零落点 → §5.2 增冻结范围声明、§7.1 增两行 `depends`（下载态即时刷新与封面占位→就绪均 `@B06`）、§6 seq 115 增可运行断言（冻结后插入发布＋广播 `crawl-changed`：`count` 变、`items` 引用与顺序不变）；B-2 「`git grep AppBar` 0 命中」不可达（`VAppBar` 组件与注释/夹具共 7 处命中，按字面施工会误删组件或越界改测试）→ 收窄为 `git grep -n "shell/AppBar"` 0 命中且文件不存在，裸词 `AppBar` 明写不算命中、不得为凑数越界改注释/夹具**。**v23 闭合一审增量 r22 的 B-1 并折入 O-01：收尾断言加路径作用域 `-- src tests tools`——裸 `git grep` 会扫进 `artifacts/`（快照副本与历史报告 40 处按路径引用，证据只增不改、不得为凑 0 命中改写），作用域后才是可达断言；O-01 `AppBar` 裸词保留清单补 `platform-accounts.spec.js:26` 注释**。**v24（用户 2026-11-16 裁定，打断在跑的 r23 后落版）：G-CAND-122 拆分——122-a（冻结/刷新契约）保留，122-b（「有内容更新」非阻塞提示及其防假提示子句）**豁免**，理由＝浏览期间新图发布为低频事件、提示机制实现复杂度与风险不成比例；用户需主动刷新才见新图（刷新语义完整保留）。据此整段删除提示机制：§2 提示行、§3 行 5 的 `total`/`count` 出料、§4.2 的 `snapshot.js head() total`／`view.js count()`／`routes.js GET /api/waterfall/count` 三行、§5.2 触发与降噪／`frozenTotal` 来源／`updateHint` 清除规则三段、`WaterfallPage` 的 `onCrawlChanged` 订阅与比对逻辑、§6 seq 115 提示断言；裁决注记同步写入派单判据 `b05-m3-obligations.md` seq 115（原句逐字保留，只追加裁决注记）**。**v25 折入一审增量 r24 的三条观察（r24 `PASS/3`、零阻断）：O-01 §6 行 115 补「刷新三段由 M2 既有用例承接」指针（`routes.test.js:96`／`view.test.js:166`／`waterfall.spec.js:287`）；O-02 §4.2 标题计数 17→14（删三行后未同步）；O-03 收尾断言加 `--untracked`（`git grep` 对未入库 161 个文件不可见，`logs-domain.test.js` 即未入库；不带则「0 命中」只覆盖已跟踪 250 个）**。**v26 闭二审增量 r2 的 M3S2-01（唯一阻断）：`parseDraft` 两阶段化——阶段一整串词法检查（全串、不受位限，拒第 18 位起的 `e`/`.`/空格/字母/Unicode 数字等非法后缀，`11111111111111111e1` 与纯数大数前 17 位不可区分，必须整串扫）→ 阶段二有界数值转换（前 17 个有效位判 `valid`/`overflow`，剩余位只比位数与字典序，不进 Number/BigInt）；「不读第 18 个有效位」断言只约束阶段二；§4.1 注、§5.2 契约、§6 行 117 三处同口径；补粘贴反例断言（`…e1` invalid 零请求、合法 19 位纯数仍落真末页）**。**v27 闭一审增量 r26 的 B-1：阶段一由「触发字符黑名单」改**白名单**——整串每个字符必须是 ASCII `0-9`（U+0030—U+0039），任何其他字符（含清单外标点、制表/换行、零宽不可见、汉字）一律 `invalid`、不做抽取或清洗（黑名单写法让 `第12页`/`1,000` 穿透且与 `000…001`→valid(1) 自相矛盾）；§4.1 注／§5.2／§6 行 117 三处同口径**。**v28 闭一审增量 r27 的 B-1：v27 改写阶段一时把「空串 → `empty`」丢失，`empty` 在唯一契约内无产生规则 → 阶段一补回「空串 → `empty`（可编辑、不可提交）」产生规则（白名单只约束非空串），其余不动**。**v29 闭二审全量 r4 的两条阻断：M3S4-01 改键生效合同未闭合 → 按修法②：`hotkeys.js` 登记为 `current`（当前有效绑定）唯一持有者，`DEFAULT_BINDINGS` 保持默认事实，`initBindings()`（`web/main.js` 创建根实例前一次，GET 既有 `/api/ui-prefs/waterfall_hotkeys`，失败保持默认照常启动）、`saveBindings` 成功回执同一写点整体替换、`resolveKey` 读 `current`、两消费方不持副本，§2 增持有者行、§6 行 85 增三条生效断言（新键立即生效旧键失效／重启恢复／冲突不改配置）；M3S4-02 `scrollResetSeq` 零消费共享键 → 删除（§2 行、store 行两处），滚动重置沿 `enter`/`reveal` 事件＋`shouldResetScroll` 纯谓词在消费点完成，不加序号不加第二监听**。**v30 闭二审增量 r5 的 M3S5-01（启动竞态）：`initBindings()` 由 fire-and-forget 改 **await 完成后再创建可交互根实例**（成功载入或失败保持默认）——启动 GET 迟到返回会覆盖已成功保存的绑定（二审真实端点扣响应探针复现：保存 B 后释放旧 GET，`current` 被拉回 A 而持久层为 B）；同步 §5.5 生效合同与 §6 行 85 增第④条启动竞态断言（扣首次 GET→交互期不可达→释放后保存 B→`current === B` 不回滚）**。

---

## 1. 范围与分组

| 组 | seq | 条数 | 主题 |
|---|---|---:|---|
| G1 顶栏骨架 | 106、108、110、130、456、457、458、459、460、462、991、993、995、1014 | 14 | 单条顶栏、左页面信息＋右七项全序、滚动显隐、窄屏单行、溢出渐隐、滑动吸附、重显回首位、S04 直达 |
| G2 页码 | 111—118、996—1003 | 16 | 页码输入、逻辑分页 40/页、跳页按需读取、越界归末页、原子提交、视图冻结、↑↓翻页、正整数输入、Esc 层级与失焦 |
| G3 主题与全屏 | 107、128、521、992、1012 | 5 | 明暗切换保留、界面语言切换取消、记住上次、首次默认亮色、整页全屏 |
| G4 退出 | 109、994 | 2 | 顶栏第七项＝S12 整应用安全退出，非仅离开页面 |
| G5 快捷键 | 85 | 1 | 侧栏三组合键（含 `PanelList.vue` 承接与 `panel-selection.js` 预拆）、可配置键位与冲突校验、瀑布流不得多选 |
| G6 来源按钮视觉 | 461、463、464 | 3 | 悬停轻高亮、按下再加深一档、不产生持续选中态 |

合计 41。**G6 是画师侧栏增量，不改业务动作**（左键开主页属 `@B12` 移交，见 §7）。

---

## 2. 状态归属（单一来源表，最高要求 5 的机检口径）

| 事实 | **唯一持有者** | 消费方式 | 不得存在的第二处 |
|---|---|---|---|
| 路由（page/taskId/issue） | `src/web/main.js`（`parseHash`）→ `App.vue` 的 `route` prop | 只读下发 | `store.js` 不存路由 |
| 顶栏七项顺序 | `topbar-model.js` 的 `ACTIONS` | 组件 `v-for` 渲染 | `store.js` / `tokens.json` / 服务端均不得再列一份 |
| 主题当前值 | `theme-state.js`（内存 + `ui-prefs` 持久化） | `theme.js` 启动读一次→`applyTheme` 写入 Vuetify；**唯一渲染读出点＝`$vuetify.theme.dark`**，组件 `cssVars` 与 `SourceButtons` 只读该布尔 | `theme.js` 不硬编码 `dark:false` 常量；不得留第二条读取路径（组件不再调 `getTheme()`）；`SourceButtons.vue:127` 的局部 `dark`、`ArtistPanel.vue:188—193`／`SourceManagerModal.vue`／`LogsModal.vue` 的 `C.light` 常量全部删除 |
| 顶栏显隐位 | `store.js` 的 `shell` 段（只有 `topbarHidden` 一个键） | `TopBar` 读 class | 组件内不得另存 `hidden`；**`scrollResetSeq` 已删（v29 闭二审 r4 M3S4-02：零消费共享键），滚动重置沿 `enter`/`reveal` 事件＋`shouldResetScroll` 纯谓词在消费点完成，不加序号、不加第二监听** |
| 当前页 / 页数 / 跳页意图 | `store.js` 的 **既有** `waterfallUi` 段（扩两个键，不新建容器） | `TopBarInfo` **只读**；`PageInput` **只写 `seekRequest`** 并派生 `pending` 文本；`WaterfallPage` **只写 `page`/`pageCount`**（经 `setWaterfallView`） | 各键写入方唯一、互不交叉：`pageCount` 只由 `setWaterfallView` 写；`seekRequest` 由 `PageInput` 写、由 `WaterfallPage` 清（唯一清理函数 `clearIntent`，五处调用均经它：空视图、版本不符、`commit`、失败/超时、`seekTo` 早退）；组件内不得另存同名字段 |

| 七项中「下载」的目标面 | **`@B06`**（本项目尚无下载面） | 依赖登记 | M3 只渲染入口，不建下载页 |
| S12 退出协议 | `src/server/lifecycle/routes.js` + `src/web/shell/exit-flow.js` | 顶栏第七项调用 | 不得由页面切换/面板关闭路径调用 |
| 面板变更 SSE 连接 | `src/web/shell/panel-stream.js`（唯一 EventSource 实例＋唯一处理器登记表） | `web/main.js` 登记三个处理器；`exit-flow` 在 POST 前 `close()`、失败分支 `stream()` 重开 | 不得再 `new EventSource` 第二处；不得在 `exit-flow` 或 `web/main.js` 里另存一份监听 |
| 当前有效键位 | `hotkeys.js` 模块内 `current`（唯一持有，v29 M3S4-01） | `PanelList`/`PageInput` 只经 `resolveKey` 读；`SettingsDialog` 经 `saveBindings` 写；`web/main.js` 启动前 `initBindings()` 载入 | 组件/store 不得另存绑定副本；`DEFAULT_BINDINGS` 是默认事实、不随保存改写；持久键沿用既有 `waterfall_hotkeys`（`prefs.js` 白名单），不新增端点 |
| 色板（具体颜色值） | `tokens.json` | `theme-state.applyTheme` 按模式取用 | `theme-state` 只持有「当前模式」，不另存色值 |

**不设 `getShell()`**：一审 r2 N-06 指出无调用方即为无读者公开面（最高要求 4）。各消费方直接读上述持有者。

**分页键的唯一性（r2 N-02／r3 N-02／r6 B2/B3）**：`waterfallUi` 扩 `pageCount:number`（**非空**）与 `seekRequest:{target,seq,version}|null`。既有 `page` 保持唯一已提交页。`WaterfallPage` 的局部 `pendingPage` 保留（M2 的加载中守卫，`loadMore` 共用）。

**`pageCount` 为何非空（r6 B2）**：全仓 `pageCountKnown` 只有一个写点——`src/server/waterfall/snapshot.js:51` 的 `pageCountKnown: true`；`snapshot.js:28` 只是把记录值透传给 `head()`。因此生产路径**不会**产出 `false`，`pageCount:null` 分支不可达。按最高要求 4（不写不可达分支、不为「以后可能」写回退），M3 **不实现「末页未知」态**：`pageCount` 恒为已确证正整数，seq 114/121 的「未知时不估算」由「协议保证已知、从不进入未知态」满足，而非额外加一个恒假判定。若日后协议变更引入未知态，属协议变更另案，不在 M3 预留。

**空集合为何不是「未知态」（r7 B1）**：`pageCountOf(total) = Math.max(1, Math.ceil(total/40))`（`paging.js:7—9`）使空集合的 `pageCount` 也是 1，协议层无法区分「0 项」与「1—40 项」。故「空集合无合法页」不能靠 `pageCount` 推断，须由唯一持有 `items` 的 `WaterfallPage` 判定（§5.2 通道契约首步）。这是原件 seq 114/118 明写的义务段，不是为「以后可能」预留的分支。

---

## 3. 依赖顺序表

顺序即施工顺序，前项未通不得进后项。

| 序 | 依赖项 | 提供方 | 消费方 | 依据 |
|---:|---|---|---|---|
| 0 | `src/server/http/routes.js`（把 `main.js:279—320` 的装配段整体下沉；签名见 §4.1 注 A） | M3 第 0 步 | `main.js` | r2 N-01：`main.js` 19923 B，距 20 KB 仅 77 B。实测该段 2371 B，扣 `createRoutes` 的 import 与调用（约 400—550 B）后**净减约 1.7—1.8 KB**（命令：`sed -n '279,320p' src/server/main.js \| wc -c`） |
| 1 | `topbar-model.js`（`ACTIONS`、溢出、渐隐、吸附、重置判定） | G1 | `TopBarActions.vue`、单测 | seq 458、457、459、460、462 |
| 2 | `TopBar.vue` / `TopBarActions.vue` / `TopBarInfo.vue` | G1 | G2 页码宿主、G3 两枚按钮、G4 退出按钮 | seq 108、110 |
| 3 | `store.js` 在**既有** `waterfallUi` 上扩 `pageCount`/`seekRequest` | G2 | `PageInput`、`WaterfallPage` | seq 111、114 |
| 4 | `page-input-model.js` + `PageInput.vue` | G2 | G5 焦点作用域 | seq 111、116、117、118 |
| 5 | 跳页数据面（`seekPage` 调用、末页确证、原子提交） | G2 ← M1 `seekPage`/`buildView`（已交付） | `PageInput`、`WaterfallPage` | seq 112—115 |
| 6 | `theme-state.js` + `theme.js` 增量 + 四个既有消费方收敛（`SourceButtons.vue`、`ArtistPanel.vue`、`SourceManagerModal.vue`、`LogsModal.vue`） | G3 | G1 第四项、全部面一致性 | seq 107、128、521、992、1012 |
| 7 | 退出链前半：`src/web/shell/panel-stream.js`（EventSource 唯一持有＋处理器登记表，`stream()`/`close()`）＋ `src/server/lifecycle/routes.js`（`POST /api/exit`，`raw: true` 自管响应；清理链消费 `services.stream.close()`、`hooks.getServer`、`hooks.getInflight`；由 `http/routes.js` 消费） | G4 | `web/main.js`（登记三个处理器）、`exit-flow.js`（POST 前 `close()`）、`http/routes.js` | seq 109 |
| 8 | `exit-flow.js`（`confirmExit` 先 `panel-stream.close()` 再 POST）＋ `ExitConfirmDialog.vue` | G4 | G1 第七项 | seq 109 |
| 9 | `SettingsDialog.vue`（**日志入口 + 键位配置**，不含主题） | G1/G5 | 顶栏第六项、日志迁移 | seq 108、458、827、85 |
| 10 | `panel-selection.js`（可选集合/范围/切换/批量写入）＋ `ArtistRow.vue` 薄接线（checkbox `@click` 取 `shiftKey`/`ctrlKey` 进 `select` 载荷）＋ `PanelList.vue` 接线（Ctrl+A、Shift/Ctrl 点击分流、锚点唯一持有） | G5 | `ArtistRow.vue`（事件产生点）、`PanelList.vue`（唯一分流）、`ArtistPanel.vue`（写入转调） | seq 85 |
| 11 | `hotkeys.js`（键位表 + 配置 + 冲突校验） | G5 | `PanelList.vue`（`'list'` 作用域）、`PageInput.vue`（`'pageInput'` 作用域）、`SettingsDialog.vue`（配置面） | seq 85 |
| 12 | `SourceButtons.vue` 视觉增量 | G6 | 无下游 | seq 461、463、464 |

**硬依赖**：G2 全部跳页语义建立在 M1 已交付的 40 张逻辑页与冻结快照之上；不得自建第二套分页游标。

---

## 4. 文件归属

### 4.1 新建（15 个）

| 文件 | 职责（单一） | 消费方 |
|---|---|---|
| `src/web/shell/TopBar.vue` | 单条顶栏容器：左信息区＋右快捷区两槽，只负责布局与显隐位 | `App.vue` |
| `src/web/shell/TopBarActions.vue` | 右侧七项渲染与溢出交互（滚动、渐隐、吸附、重显回首位）；**含整页全屏的进入/退出与 `fullscreenchange`/`fullscreenerror` 反馈** | `TopBar.vue` |
| `src/web/shell/TopBarInfo.vue` | 左信息区：页码状态文字与当前筛选/范围摘要 | `TopBar.vue` |
| `src/web/shell/PageInput.vue` | 页码输入框：草稿态、↑↓/←→、Enter、Esc/失焦 | `TopBar.vue` |
| `src/web/shell/topbar-model.js` | 纯函数：`ACTIONS`、`overflowOf`、`edges`、`snapTarget`、`shouldResetScroll` | 组件与单测 |
| `src/web/shell/page-input-model.js` | 纯函数：草稿解析、正整数校验、提交判定（越界夹取在服务端） | 组件与单测 |
| `src/web/shell/theme-state.js` | 主题唯一持有者：`loadTheme`/`saveTheme`/`applyTheme`；`applyTheme` 是唯一渲染出口（写 Vuetify），不再另存色值 | `theme.js`（启动）、`TopBar`（用户切换） |
| `src/web/shell/hotkeys.js` | 键位表、配置读写、冲突校验、作用域判定；**`current`（当前有效绑定）唯一持有者（v29 M3S4-01）**：`DEFAULT_BINDINGS` 是默认事实、`current` 是生效事实，`loadBindings`/`saveBindings` 成功回执在同一写点整体替换 `current`，`resolveKey` 读 `current` | `PanelList.vue`（经 `resolveKey('list')`）、`PageInput.vue`（经 `resolveKey('pageInput')`）、`SettingsDialog.vue`（`saveBindings`）、`web/main.js`（启动前 `initBindings()` 一次） |
| `src/web/artist-panel/panel-selection.js` | 纯函数＋唯一写入：可选集合、锚点范围、单项切换、批量写入（走既有 `POST /api/artists/{id}/selection`） | `PanelList.vue`、`ArtistPanel.vue`、单测 |
| `src/web/shell/exit-flow.js` | S12 前端：`requestExit`/`confirmExit`/`cancelExit`；`confirmExit` 在 POST 前先关 SSE | `TopBar` |
| `src/web/shell/panel-stream.js` | 面板变更 SSE 的唯一持有者：**持有「事件名→处理器」登记表**；`stream(handlers?)` 首次建唯一 `EventSource` 并登记、已有实例则返回同一实例、`close()` 之后再调用按登记表**重放监听**；`close()` 关闭并置空实例但**不清登记**（重复调用安全，`close()` 后浏览器不再自动重连） | `web/main.js`（登记三个处理器）、`exit-flow.js`（`close()` 与失败后 `stream()`） |
| `src/server/lifecycle/routes.js` | `POST /api/exit`（`raw: true`，响应由本路由自写）：关 SSE → 等在途连接排空 → 停监听 → 报完成（顺序见 §5.4） | `http/routes.js`；消费 `services.stream`（`close()`）、`hooks.getServer`（停监听）、`hooks.getInflight`（排空判定） |
| `src/server/http/routes.js` | 路由装配唯一处：`main.js:279—320` 原样下沉，再加 `...createLifecycleRoutes(services, hooks)`；导出 `createRoutes(services, hooks)`，`hooks` 原样透传 | `main.js` |
| `src/web/shell/ExitConfirmDialog.vue` | 退出确认框（只此一处调用方，故不叫「通用」） | `TopBar` |
| `src/web/shell/SettingsDialog.vue` | 最小设置面：**日志入口 + 键位配置**；主题切换不在此重复（见 §4.1 注）；**不含语言切换** | `TopBar` 第六项 |

> **注 A（r3 N-15／r4 E1：`createRoutes` 签名）**：`src/server/http/routes.js` 导出
> ```
> createRoutes(services, hooks) -> Route[]
> services = {
>   repo, library, health, stream, societies,           // 身份/读取面
>   logJournal, logQuery, logDiagnostics,               // 日志
>   crawlQueue, portObserver, crawlRepo, crawlVersions, // 抓取与仪表盘
>   db, clock, review, ai, platformRepo, platformLogin  // 数据面与审核
> }
> hooks = { getServer: () => server, getInflight: () => handle.inflight() }   // 两个惰性形参
> ```
> 18 个 `services` 字段与 `main.js:279—320` 现有局部变量一一对应。**新增形参只有 `hooks.getServer`／`hooks.getInflight` 两个**（前者为 `/api/exit` 停监听，后者为排空判定），如实计入，不称「不加新依赖」。
> `isManaged`（`main.js:42` 导入）与 `createConnectionState`（`:23` 导入）不依赖装配段局部变量，由 `http/routes.js` **自行 import**，不经 `services` 传入。
> **不设 `getExecutors`**：`src/server/crawl/{scheduler,queue,startup}.js` 现均无 `stop`/`close`/`dispose` 导出，传进退出路由后无可调方法，即为无消费方的公开面（r4 E1）。

> **注 B（r3 N-01／r4 E1／v13 B-1：装配早于 `server` 与 `handle`）**：`main.js` 中 `http.createServer(...)` 位于装配段之后，故退出路由**不得在装配时拿到 `server` 实值**；且 `createHandler(...)` 的返回值现为内联实参、无变量可闭包，须先绑定：
> ```
> const handle = createHandler({ routes, staticRoot: config.staticRoot });   // 原为内联实参
> const server = http.createServer(handle);
> // 装配段（在二者之前）：createRoutes(services, { getServer: () => server, getInflight: () => handle.inflight() })
> ```
> 两个闭包在装配时只创建不求值，`POST /api/exit` 执行时 `server`／`handle` 均已初始化。这是唯一允许的先后关系；不得为装配提前构造 `server`（会改启动顺序＝后置修补），也不得让 `lifecycle/routes.js` 反向 import `main.js`。

> **注（r2 N-07）**：主题切换只保留顶栏第四项一个入口，`SettingsDialog` 不再放第二个主题开关——原件 seq 108/458 只要求「设置只开合法设置」，未要求设置面内复述主题。
>
> **注（v11 B-04：大页码不是非法输入；v26 两阶段化）**：删除 `MAX_DIGITS=7` 的「超限即非法」语义——原件 seq 117 明写「不得把数值太大但可合法表达的页码自动视为非法」，且这类输入正是 seq 114 要求归真末页的情形。改为**两阶段有界解析**（同一输入边界，v26 闭二审 r2 M3S2-01、v27 闭一审 r26 B-1）：**阶段一整串白名单**——一次性扫全串（不受 17 位限），**每个字符都必须是 ASCII `0-9`，出现任何其他字符（e/E/`+`/`−`/`.`/空白/字母/汉字/Unicode 数字/标点符号/零宽不可见字符）一律 `invalid`，不做任何字符抽取或清洗**（理由：黑名单清单外字符会穿透，且 `11111111111111111e1` 与纯数大数前 17 位相同，必须整串扫）；**阶段二有界数值转换**——先跳过前导零（不参与计数），从首个非零位起最多取 17 个有效位：≤15 位，或 16 位且字典序 ≤ `'9007199254740991'` → `valid`；更多有效位 → `overflow`；剩余有效位只比位数与字典序，不交给 Number/BigInt 无界转换。「解析不读第 18 个有效位」的断言**只约束阶段二**，不约束阶段一。**空串 → `empty`（可编辑、不可提交）；全零 → `invalid`**（页码从 1 起）。`000…001` 判 `valid(1)`，不得因串长落 `empty`/`invalid`（v12 O-01）。`overflow` **不是拒绝**：提交时 `target = Number.MAX_SAFE_INTEGER`（恒大于任何真实末页），由服务端 `paging.js:25—29` 夹取到真末页——不截短成另一页、不在前端算末页、不发第二次请求。输入框**不设 `maxlength`**（那会变相拒收合法大页）。

### 4.2 增量（14 个）

| 文件 | 增量内容 |
|---|---|
| `src/server/main.js` | **减法**：删除 L279—320 装配段（2371 B），改 `const routes = createRoutes(services, { getServer: () => server, getInflight: () => handle.inflight() });` 一行；并把 `createHandler(...)` 的返回值绑定为 `const handle`（`const server = http.createServer(handle)`，原为内联实参，v13 B-1），**净减约 1.7—1.8 KB** |
| `src/web/App.vue` | 挂载 `TopBar`（**删除 `AppBar` 引用与文件**，不并存）；`SettingsDialog`、`ExitConfirmDialog` 宿主 |
| `src/web/shell/store.js` | 加 `shell`（`topbarHidden`）；在**既有** `waterfallUi` 上扩 `pageCount`（初值沿用 `WaterfallPage.vue:69` 的 `0`，**该 0 仅表示「首屏尚未提交」，`applyView` 后恒为正整数**）、`seekRequest`；`setWaterfallView` 签名扩为 `{viewId, version, page, pageCount}`（单写入方）；`clearSeekRequest()` 是 `seekRequest` 的唯一清点（只由 `WaterfallPage.clearIntent` 在「`seq` 仍相符」时调用）；**不存路由、不存主题、不存七项表、不存键位（v29：有效绑定归 `hotkeys.js`）、不新建容器** |
| `src/web/shell/theme.js` | `dark` 初值改由 `theme-state.loadTheme()` 提供；删除 `dark:false` 常量 |
| `src/web/shell/tokens.json` | 新增 `topbar` 组（高度、渐隐宽度、吸附阈值、紧凑图标尺寸、悬停/按下两档背景）。**值属 `[选择]`**：原件 L63/L64/L66 只有站点级样式块，无顶栏七项尺寸；替代方案＝沿用 `layout.appBarHeightPx=48` 与 `waterfall.*` 已登值，不自造新刻度 |
| `src/web/waterfall/WaterfallPage.vue` | 删除局部 `pageCount`/`pageCountKnown`。**`page` 与 `pageCount` 统一由扩展后的 `store.setWaterfallView({viewId,version,page,pageCount})` 写入（唯一写入方）**，`applyView` 不再直接赋值、不再做 `pageCountKnown` 映射（该字段恒 `true`，直接取 `payload.pageCount`）。新增 computed `isEmptyView`，模板 `:22` 改 `page < pageCount`、`:27` 改读 `isEmptyView`。新增 watch `seekRequest.seq`（**非 `immediate`**；入口取 `req`，按空视图→版本→在途三步判，提交/清理统一走 `commit(seq,…)`/`clearIntent(seq)`）；`init()` 成功提交首屏时清一次 `seekRequest`。**局部 `pendingPage` 与其守卫保持不变** |
| `src/web/artist-panel/SourceButtons.vue` | hover／active 两档背景，取值入 `tokens.json`；**`dark` 改为 computed 读 `$vuetify.theme.dark`（`:4` 模板类名、`:191` `background(item)` 两个读点因此无需改）**；`cssVars:135—137` 三行**保留原变量名** `--sb-light-text/--sb-light-surface/--sb-border-light`，只把值改为随模式取 `palette.text/surface/border`——**不改名**，故 `:278/:306/:318/:327` **四处** `var(--sb-border-light)`（原 `:295` 随 `:291—299` 一并删除）与 `:308—309`／`:318—321` 的 tooltip／账号菜单引用全部不动（v13 B-2：改名会让 278/306/318/327 变未定义、丢 1px 边框）；`--sb-dark-bg`／`--sb-dark-text`（`:133—134`）保留，暗色专用块与页面底色有意不同；**删除 `:37—44` 的 list 模式 `theme-toggle` 按钮（含 `:37` 的 `<button` 开标签与 `:44` 的 `</button>`）与 `data().dark`（`:127`）**，并删除 `:291—299` 的 `.source-buttons__theme` 样式规则（唯一使用方即该按钮，v15 O-01）——`mode==='list'` 已无调用方（`ArtistRow.vue:48` 传 `'row'`，`ArtistPanel.vue:16`／`PanelList.vue:44` 传 `ui.panelMode`，而 `store.js:11` 只有 `'search'|'exception'`），保留它就得给 computed 加 setter＝给不可达写点加判定（v14 O-01）；M2 移交的 `test.fixme` 180「深色态保持 `#A54438`/`#66509B`」触发面改由顶栏第四项承担，验法并入 seq 128；**不新增选中态** |
| `src/server/http.js` | 4153 → ≈4260 B：`createHandler` 内加在途计数（入口 +1、`finally` −1），返回的 handler 挂只读 `inflight()`（唯一消费方＝`/api/exit` 的排空判定，v12 B-1） |
| `src/web/main.js` | 3519 → ≈3650 B：`created` 里改 `stream({ 'panel-changed': () => this.refresh(), 'review-changed': () => bumpReviewRevision(), 'crawl-changed': () => bumpCrawlRevision() })`，**只登记处理器、不持实例**（不再 `this.es`）；`beforeDestroy` 调 `panel-stream.close()`（v12 B-1／v13 O-07／v14 B-2）；**创建根实例前 `await hotkeys.initBindings()`（v29 M3S4-01；v30 闭二审 r5 M3S5-01：不得 fire-and-forget——启动 GET 迟到会覆盖已成功保存的绑定；成功载入或失败保持默认后，才创建可交互根实例）** |
| `src/web/artist-panel/PanelList.vue` | 多选接线（seq 85）：根节点 `@keydown` 经 `resolveKey('list', ev)` 处理 Ctrl+A；`@select` 改接 `onRowSelect`，按**载荷里的** `shiftKey`／`ctrlKey` 分流到范围多选／单项切换（载荷由 `ArtistRow` 的 `click` 产生，`change` 无修饰键）；**锚点在本组件内唯一持有**；作用范围＝`entries` 中 `type==='artist'` 的全部行（`entries` 即当前筛选结果，非视口内已渲染行）；向上发 `select`（单项）或 `select-batch({artistIds, selected})`。预估 +2.6 KB（7361 → ≈10 KB） |
| `src/web/artist-panel/ArtistPanel.vue` | **净增 ≤650 B**：`onSelect` 收窄为转调 `panel-selection.writeSelection`（fetch 细节下沉），新增 `onSelectBatch` 同转调；**两者成功后各 `refresh()` 一次**（行勾选由服务端数据驱动，不刷新则勾选态不可见，r9 O-01）；失败回退仍用 `event.target.checked`（单项）与「勾选未保存」提示（批量）；`cssVars:181—198` 的 `C.light`/`RS.*Light` 改按 `$vuetify.theme.dark` 取 `dark` 对（v11 B-05，+≈150 B）（18700 + ≤550 B → ≈19250 B，按 ≤650 B 留缓冲，仍 <20000） |
| `src/web/artist-panel/ArtistRow.vue` | 7302 → ≈7420 B：checkbox 的 `@change="toggle"` 改 `@click="toggle"`，`toggle(ev)` 的 `select` 载荷增加 `shiftKey: ev.shiftKey, ctrlKey: ev.ctrlKey`（仍带 `event` 供失败回退）。**理由**：`change` 是普通 `Event`，无修饰键（二审 r1 实测点击链为 `PointerEvent`→`Event`→`Event`），保留 `@change` 则 Shift/Ctrl 分支永不进入；`click` 由鼠标与键盘 Space 共同触发，一次动作仍只发一次 `select` |
| `src/web/artist-panel/SourceManagerModal.vue` | 11819 → ≈11940 B：`cssVars:94—105` 的 `tokens.colors.light` 改按 `$vuetify.theme.dark` 取（v11 B-05） |
| `src/web/dashboard/LogsModal.vue` | 6979 → ≈7100 B：`cssVars:45—53` 同上（v11 B-05） |

### 4.3 复用与删除

- 复用 `scroll-visibility.js`：顶栏滚动显隐（seq 106/991），补「聚焦/点击/输入/选择期间不收起」与「减少动态效果」两个判定点，不另写滚动监听。
- 复用 `PanelList.vue`（已存在的列表容器，`entries` 就是当前筛选结果）承接 seq 85 的键盘与点击分流；`ArtistRow.vue` 只在事件产生点把修饰键带进 `select` 载荷（§4.2），选择计算与写入仍全在 `panel-selection.js`。
- **删除** `src/web/shell/AppBar.vue`：收尾断言＝删除后 **`git grep --untracked -n "shell/AppBar" -- src tests tools` 0 命中**且该文件不存在（**必须带路径作用域与 `--untracked`**：裸 `git grep` 一会扫进 `artifacts/`（快照副本与历史报告共 40 处按路径引用，而 `artifacts/` 是「证据只增不改」的载体（§4.6），不得为凑 0 命中改写，r22 B-1），二对未入库文件不可见——`src/tests/tools` 未跟踪 161 个（src 79／tests 81／tools 1），`logs-domain.test.js:52/:82` 即未入库文件，不带 `--untracked` 则「0 命中」只覆盖已跟踪的 250 个，r24 O-03）；**裸词 `AppBar` 不算命中**——`VAppBar` 是 Vuetify 组件（`theme.js:9/:13` import 与注册，保留）；`theme.js:6`、`ConnectionBanner.vue:43`、`platform-accounts.spec.js:26` 注释与 `logs-domain.test.js:52/:82` 夹具字符串中的 `AppBar` 与本删除面无关，不得为凑 0 命中改它们（越界改动，r21 B-2／r22 O-01）。（不采用「薄包装」，避免同一事实两处。）

---

## 5. 接口契约

### 5.1 顶栏（G1）

```
topbar-model.js
  ACTIONS: readonly 7 项，顺序固定
    artists → downloads → s04 → theme → fullscreen → settings → exit
  overflowOf(widths:number[], avail:number) -> {overflow:boolean, maxScroll:number}
  edges(scrollLeft:number, maxScroll:number) -> {left:boolean, right:boolean}
  snapTarget(scrollLeft:number, widths:number[], maxScroll:number) -> number
  shouldResetScroll(evt:{kind:'enter'|'reveal'|'render', prevVisible:boolean, visible:boolean}) -> boolean
      // kind==='enter'（路由离开后回到该界面）=> true
      // kind==='reveal' 且 prevVisible===false && visible===true => true
      // kind==='render'（同一界面普通重渲染）恒 false
      // 由调用方在可见性反转时显式传入 prevVisible，不靠模型记状态（r2 N-04）
```

不变量：
- `ACTIONS` 长度恒 7、顺序不可运行时变更；`overflowOf` 为 false 时不得出现渐隐、不得吸附。
- 显隐位：下滚收起 / 上滑立即恢复 / 回顶恢复；**正点击、输入、选择、聚焦按钮期间不收起**；隐藏态不得留不可点遮挡层；动画遵循系统「减少动态效果」（seq 106 全文）。
- 渐隐只提示右快捷区内部溢出，不占第八槽、不覆盖按钮可点区、不吞指针事件、随主题适配（seq 459）。
- 吸附只在**用户结束滑动后**发生，两端可达，不模拟点击、不抖动、不自动滚回（seq 460）。
- 重显/重进入回首个入口（画师）；同界面普通渲染不重置；不跨重启记忆横向位置（seq 462）。
- 窄屏七项单行、极窄仅右区横滚，**不删项、不折「更多」、不用无辨识语义图标伪装**（seq 457）。

### 5.2 页码（G2）

```
// 既有容器上扩两个键，不新建容器（r2 N-02）
store.waterfallUi = {
  viewId, version, page, strict,   // 既有；page＝已提交并正在展示的逻辑页
  pageCount: number,               // 新增；0＝首屏未提交的哨兵值，applyView 后恒为已确证正整数（唯一写点 snapshot.js:51 恒 true）
  seekRequest: { target: number, seq: number, version: number } | null,  // 新增；跳页意图＋发起时视图版本
}
// WaterfallPage 的局部 pendingPage 保留原语义（M2 的加载中守卫，loadMore 也用它）。
// seekRequest（用户意图）≠ pendingPage（在途加载）：两者可同时存在，不合并（r3 N-02）。
// 视图刷新时 viewId 不变、version 变（snapshot.js:42/46）：version 管「视图是否已换代」，seq 管「这次意图是否仍是当前」——两者不互替（v11 B-03）。

page-input-model.js
  parseDraft(text) -> {kind:'empty'|'valid'|'overflow'|'invalid', page?:number}
      // **两阶段，同一边界（v26 闭二审 r2 M3S2-01；v27 阶段一改白名单闭一审 r26 B-1）**：
      // 阶段一 · 整串白名单（一次性、扫全串、不受 17 位限）：**空串 -> empty（可编辑、不可提交）；
      //   非空串整串每个字符都必须是 ASCII 0-9（U+0030—U+0039）；
      //   出现任何其他字符——含 e/E、+、-、.、空格/制表/换行、字母、汉字、Unicode 数字（含全角与阿拉伯-印度数字）、
      //   标点与符号、零宽/不可见字符——一律 invalid。不做任何字符抽取或清洗。**
      //   （G-CAND-124：符号、空格、小数点、正负号、指数记法、Unicode 数字混淆、不可解析的粘贴/拖放文本、
      //    自动填充等都不能借输入绕过校验；`11111111111111111e1` 与合法大数前 17 位相同，必须整串扫；
      //    「第12页」「1,000」等混串整段拒绝、不静默抽取数字。）
      // 阶段二 · 有界数值转换（只对已判纯数字的串）：跳过前导零（不计入位数），从首个非零位起最多取 17 个有效位；
      //   有效位 ≤15，或 16 位且字典序 ≤ '9007199254740991' -> valid(page)
      //   更多有效位 -> overflow（合法大页码，只是超出安全整数可表达范围；**不是非法输入**）
      // 全零 -> invalid；000…001（长前导零＋小值）-> valid(1)；不得因串长落 empty/invalid
      // 「不读第 18 个有效位」的断言只约束阶段二的数值转换/比较，不约束阶段一的整串扫描（v26）；
      // 剩余有效位不得交给 Number/BigInt 无界转换——只比位数与字典序。
// 不设 canCommit：它只是 kind==='valid' 的包装，无独立语义（r8 O-02）。
// 不设 resolveTarget：越界夹取唯一实现在服务端 paging.js:25—29 resolveTargetPage
// （paging.js:1—3 已声明 seq 112/113/114 服务端唯一权威）；客户端再算一次＝同规则第二处表示（r7 O-04）。
// 客户端拿到的是 seek 载荷里已夹取的 page，直接显示，不预判。
page-input.events
  submit(parsed) -> void    // 只写 seekRequest={target:(overflow?Number.MAX_SAFE_INTEGER:page), seq:++n, version:wf.version}；不改 page
  cancel()                  // 只丢未提交草稿，**不写也不清已提交意图**（v11 B-03）
// 展示位（seq 114「显示明确的正在准备状态」，v17 B-1）：PageInput 的 pending 文本由
//   wf.seekRequest !== null 派生（computed，不新增状态），文案「正在准备第 {target} 页」（[选择]：
//   原件只要求「明确的正在准备状态」与「标为待跳转」，未定文案）；seekRequest 清空即同帧消失。
//   等待期输入框草稿与画面页码均不变，二者仍是各自唯一来源。
```

**通道契约（r3 N-02／r4 E2／r5 E2／r6 B1／r7 B1／v11 B-03 闭合）**：`PageInput` 只写 `seekRequest = {target, seq:++n, version:当前 wf.version}`；`WaterfallPage` watch `seekRequest.seq`（**非 `immediate`**）→ 先取 `const req = this.wf.seekRequest`，再按序判：
- **先判空视图**：`this.isEmptyView`（computed，见不变量）为真 → `clearIntent(req.seq)`、提示「当前筛选无结果，无可跳转页」、**不发请求**（seq 114/118：空集合无合法末页，不得造第 0/1 页假目标）。该判定只有 `WaterfallPage` 能作——`items` 只在这里（`WaterfallPage.vue:68`），`pageSize`/页码语义由协议给定，故「第 1 页 0 项」即全集为空，不是推断；
- **再校版本**：`req.version !== this.wf.version` → `clearIntent(req.seq)`、提示「视图已更新，本次跳转已取消」、不请求（seq 115：等待中的旧快照跳页必须失效）；
- `pendingPage !== null`（`loadMore` 在途）：**直接返回**——槽里始终只存最新意图，不清也不另排队；`watch pendingPage` 归零时重走上面两道判定并执行**当前** `seq`（seq 116/111：新有效目标使旧请求失效，排队不累积）；
- 否则 `seekTo(req)`。

**两个唯一收口（不得散落成多处 else 分支）**：
```
clearIntent(seq)  : if (wf.seekRequest?.seq === seq) store.clearSeekRequest()
commit(seq, view) : if (wf.seekRequest?.seq !== seq) return;   // 旧意图的迟到响应：丢弃，不提交、不清槽
                    setWaterfallView({viewId, version, page, pageCount}); clearIntent(seq)
```
越界（`target > pageCount`）由服务端 `resolveTargetPage` 夹取后回传真末页，客户端不预判、等待期间不改数字。成功走 `commit(req.seq, …)` 同一次赋值写回 `page`/`pageCount` 并清本 seq；失败/超时 `clearIntent(req.seq)`、保留原 `page` 与画面、返回原因。`seekTo` 内部因 `this.wf.version !== ownerVersion` 早退（`WaterfallPage.vue:190`）时改调 `clearIntent(req.seq)` 并提示视图已更新——早退既非成功也非失败，不得留着等重放。`loadMore` 只写 `pendingPage`，不写 `seekRequest`。

不变量：
- 草稿态与已提交页分离：输入不改画面；只有 `WaterfallPage` 提交成功才同时改数字与画面（seq 114、117、118）。
- `pageCount` 恒为已确证正整数（唯一写点 `snapshot.js:51` 恒 `true`）：`page > pageCount` 时由服务端夹取到真末页再提交，等待期间**不改数字**（seq 114）。
- **空集合视图**：`WaterfallPage` 增加 computed `isEmptyView = state==='ready' && page===1 && items.length===0`，**watch 与模板 `:27` 同读这一个 computed**（不在两处各写一次谓词，r8 O-03）；提交即清意图并提示，不落页、不改数字、不请求。这与「末页未知」是两件事——空集合的 `pageCountOf` 得 1（`paging.js:7—9`），页面显示无结果态而非「第 1 页已到末页」（seq 114、118）。
- `seekRequest.version` 的身份成立前提：同一组件生命周期内文档不变、版本单调（`WaterfallPage.vue:94` 的 `init()` 只在 `created` 调一次，`snapshot.js:46` 新文档 `version` 从 1 起）。故 watch **不得 `immediate`**，且 `init()` 成功提交首屏时**清一次 `seekRequest`**——否则旧文档残留的 `version:1` 会与新文档 `version:1` 撞号而被重放（r7 O-05）。
- **同视图意图替换（v11 B-03）**：同一文档内 `version` 不变，故「这次响应还是不是当前意图」只能由 `seq` 判定——`watch` 入口取的 `req.seq` 与提交/清理时的 `wf.seekRequest.seq` 相同才提交、才清槽；不同则丢弃旧响应且**不动槽**。不得用 `version` 代替 `seq`，不得新增第二份页码/队列/时间戳。
- **Esc/失焦只碰草稿（v11 B-03）**：`cancel()` 不写也不清 `seekRequest`，已提交的合法跳转不受 Esc/blur 影响（G125/seq 118）；取消已提交定位本批无入口，不新造。
- 浏览期间新发布不插入、不重排、页码与锚点不变（seq 115 冻结契约，G-CAND-122-a）；主动刷新成功后原子替换；旧快照在途跳页失效。
- **「有内容更新」提示已豁免（用户 2026-11-16 裁定，G-CAND-122-b）**：理由＝浏览期间新图发布为低频事件、提示机制实现复杂度与风险不成比例。浏览中不感知新发布，用户主动刷新后才见新图；刷新语义（GM-048 只读已有数据、原子切换、失败保旧页）完整保留。不得以任何形态复活该提示（轮询、SSE 通道、文案占位均属给不存在的东西加判定，要求 4）。
- **冻结的范围（r21 B-1）**：「冻结」只针对**本次浏览视图的成员列表/顺序/页号到成员映射**——不暂停 GM324/325 的合法抓取、相似度、数据库发布、其他独立浏览文档或服务端后续发布；卡片 `owned`/`present` 角标、封面占位→就绪、任务进度、合法通知等**即时可视状态不属冻结面**，按各自 Locked 刷新（下载态与封面的即时刷新现无执行链，随 `@B06` 验收，见 §7.1；任务进度与通知不在瀑布流——均不得在 M3 造假页或假刷新）。
- 聚焦输入框时：↑/↓ 翻页、←/→ 移光标、Ctrl+A 选文字、Enter 提交；**IME 组合输入期间不翻页**；**键盘自动重复不得造并行请求**（seq 116）。
- **Esc 只消费页码草稿层级**：不得 `stopPropagation` 到全局、不劫持 F13/G91/详情/模态关闭优先级、**绝不传播为 S12 退出**；更高优先级对话框开启时不处理（seq 118）。
- **失焦**：丢弃未提交草稿并恢复真实页；**编辑期滚动不得造成失焦**（顶栏保持可达）（seq 118）。
- 全屏/主题切换不清空筛选、锚点、任务、勾选（seq 107）。

### 5.3 主题与全屏（G3）

```
theme-state.js
  loadTheme() -> 'light'|'dark'    // 无有效记录 => 'light'（seq 521）
  saveTheme(v) -> void             // 只在用户明确切换时写
  applyTheme(v) -> void            // 只写 Vuetify（theme.dark）；不直接改任何组件、不查 DOM
// 渲染读取点唯一：组件一律读 $vuetify.theme.dark，再从 tokens.colors.{dark,light} 取色
//   —— 与 DashboardPage.vue:76 同一既有范式；不新增第二份状态、不做 DOM 后置刷样式。
// 消费方（全部既有）：ArtistPanel.vue、SourceManagerModal.vue、LogsModal.vue、
//   SourceButtons.vue、DashboardPage.vue（S04 四内页）、TopBar（顶栏自身）。
// 不设 getTheme()：组件不再读内存模式，留一个只被测试用的读口即无读者公开面（要求 4）。
```

不变量：不提供界面语言切换入口（seq 107/992）；**不撤销作品标签中文辅助翻译（G-CAND-46/56）**；**不增首次启动选择向导**（seq 521）；全屏只作用于整页浏览区域，与图片详情全屏无关，拒绝/不支持/Esc 退出要如实反馈（seq 107）。

### 5.4 退出（G4）

```
POST /api/exit   // 路由声明 raw: true：响应由本路由自写（范式 artist-panel/routes.js:27）
  请求体为空；响应 {ok:true} 或 {ok:false, error}
  防重入＝模块级 exiting 布尔（不是请求携带的幂等键）；实际清理动作见下方「清理清单」
exit-flow.js
  requestExit() -> void          // 打开确认框，不直接杀进程
  confirmExit() -> Promise<{ok, error?}>   // 先 panel-stream.close() 退订，再 POST
  cancelExit() -> void           // 不动页面、勾选、严格/宽松、任务、锚点
panel-stream.js
  stream(handlers?) -> EventSource  // 首次建唯一实例并按 handlers 登记；已有实例则返回同一实例（不新建）；
                                    // 已有实例且传入 handlers 时**按事件名覆盖登记（幂等）**；
                                    // close() 之后再调用：按登记表重放监听后返回新实例（唯一性仍由本模块保证）
  close() -> void                   // 关闭并置空实例；**不清登记表**（供失败重开后重放）
```

**清理清单（r2 N-05／r3 N-05／v11 B-02／v12 B-1）**：本项目**没有自建附属进程、也没有进程登记表**（唯一 `spawn` 在 `waterfall/reveal.js:16` 的 `explorer`，detached 且不属于本应用；`account-health/probe-plan.js` 是探测计划不是进程）。退出只做这些实际存在的事，且**顺序固定**：

0. **前端先退订**：`confirmExit()` 调 `panel-stream.close()` 关掉 `web/main.js` 的 EventSource——`close()` 后浏览器不再自动重连。作用是**避免重连在排空窗口内产生新的在途请求**（SSE 路由的 handler 在 `subscribe()` 后即返回，本就不计入 `inflight`；不计入不等于可以不关）。失败分支（`{ok:false}`／网络中断）调一次 `stream()` 重开：`panel-stream` 按登记表**重放三个监听**，故推送恢复生效，无需在 `exit-flow` 或 `web/main.js` 再挂一份（v13 O-03／v14 B-2）。
1. **防重入**：`exiting` 已为真 → 直接回 `{ok:false, error:'exit_in_progress'}`，不做第二次清理。
2. **关本应用 SSE**：`services.stream.close()`（`artist-panel/stream.js:40—43` 既有实现，`end()` 全部订阅并清空集合）。这是唯一会长期挂住 `server.close()` 的真实在途连接（`src/web/main.js:43` 启动即订阅）。
3. **等真实在途请求排空**：读 `http.js` 的在途计数 `handle.inflight()`（`createHandler` 入口 +1、`finally` −1，只读口，唯一消费方＝本路由），等到 `=== 1`（仅剩本退出请求自身），间隔 50 ms，截止时间 `deadline = Date.now() + 3000`（绝对时间，不按固定轮数——60×50 ms 实测漂到 3.8 s，v13 O-05）。**不用 `server.getConnections()`**：它把空闲 keep-alive socket 与 SSE 一起计入，实测恒 ≥2，判据永不收敛（一审 r11）。**只覆盖 `/api` handler**：静态资源走 `sendStatic` 的 `createReadStream().pipe()`，handler 返回即 −1，退出时可能被截断（本应用自带 bundle，无数据损失；不把 pipe 纳入计数以免牵动体积，v13 O-06）。超时 → 回 `{ok:false, error:'requests_not_drained', pending:n}`，`exiting` 复位，**服务继续可服务、进程不退出**（不假报成功）。
4. **停监听**：`server.close()`（不再接受新连接）。此后所有会失败的清理都已完成。
5. **报完成**：`res.writeHead(200, {'Content-Type': 'application/json; charset=utf-8', Connection: 'close'})` 写 `{ok:true}` 并 `res.end()`（`raw: true`，本路由自写，不经 `http.js` 的 `sendJson`）。
6. **退进程**：`res.on('finish')` 后 `process.exit(0)`；进程退出由 `finish` 触发，不由响应内容承担。

前端 `exit-flow` 据此：`confirmExit()` 只在收到 `{ok:true}` 时进入「已退出」态；收到 `{ok:false}` 显示 `error` 原文并保持界面可操作；连接中断显示「已失去连接，请检查退出结果」，**不判成功**。取消＝不发请求、不动任何状态。
**状态落盘引既有载体**：抓取任务的可续性由 `src/server/crawl/queue.js:17—20` 的 `recover()`（`running`/`failed_retryable` → `queued`）承担，`ui-prefs` 由既有写入点承担；**不另造 `checkpoint` 格式**（`src/server` 现无 `checkpoint` 符号）。
**不新增 `scheduler.stop`/`queue.stop`/`startup.stop`**——`src/server/crawl/{scheduler,queue,startup}.js` 现均无 `stop`/`close`/`dispose` 导出，为退出而新加一个只被调一次的停面属「无必要公开面」（最高要求 4）。
不按名称/端口匹配任何进程，不操作系统电源；退出成功后不自动拉起。

不变量：**普通页面切换、关闭画师列表/详情/面板、返回其它视图不得调用 S12**（seq 109）；不复活人工重启（S12-A）。

**响应时序（r2 N-12／v11 B-02）**：成功响应 `{ok:true}` 只在「SSE 已关、连接已排空、监听已停」之后写出，故「收到响应体」与「清理已完成」是同一事实，不再存在「先宣告成功、后执行可能失败的清理」。`{ok:false}` 同样在清理失败点立即返回，且**不退出**。客户端不以连接中断改判成功，也不以响应速度快慢推断结果。

### 5.5 快捷键与侧栏多选（G5）

```
panel-selection.js                      // seq 85 的唯一实现点；纯函数 + 唯一写入
  selectableIds(entries) -> number[]    // entries 中 type==='artist' 的 artistId（**数值型，与 panel-model 的 row.artistId 同型**），
                                        // 按列表顺序；不含 society 行（r9 O-03：不做 String/数值混用）
  rangeIds(ids, anchorId, targetId) -> number[]
      // 闭区间；anchorId 不在 ids 内时退化为 [targetId]（不猜锚点）
  writeSelection(artistIds, selected) -> Promise<{ok:boolean, failed:number[]}>
      // 逐条 POST 既有 /api/artists/{id}/selection（不新增批量端点：既有端点已是唯一写面）
      // 顺序执行、单项失败不中断其余；全部成功才 ok:true，失败项 id 如实回传
// 不设 selectAll：Ctrl+A 直接调 selectableIds(entries)，恒等包装无独立语义（r9 O-02）。
// 不设 toggleId：Ctrl 分支只需 `selected: !entry.selected` 一个布尔，返回集合的形态对不上唯一调用点（v12 B-2）。

ArtistRow.vue（事件产生点，v11 B-01 唯一改动）
  checkbox: @click="toggle"                                  // 原 @change 删除
  toggle(ev) -> $emit('select', {
      artistId, selected: ev.target.checked, event: ev,       // event 供失败回退原样使用
      shiftKey: ev.shiftKey, ctrlKey: ev.ctrlKey })           // 鼠标修饰键只在此可取
  // 为什么是 click 不是 change：change 是普通 Event（无 shiftKey/ctrlKey），
  // 实测点击链为 PointerEvent→Event→Event；click 同时由鼠标与键盘 Space 触发，
  // 一次动作仍只发一次 select，键盘自然勾选不变。

PanelList.onRowSelect(payload)          // 唯一分流；anchorId 在本组件内唯一持有
  payload.shiftKey        -> 选区 = rangeIds(selectableIds(entries), anchorId, payload.artistId)
                             → 发 select-batch({artistIds:选区, selected:true})
  payload.ctrlKey         -> 目标项切换（读 entry.selected 取反）→ 发 select（单项）
  两者皆 false（含键盘 Space）-> 单项原行为
  每次动作结束后 anchorId = payload.artistId
  // 瀑布流区域不注册该处理器（§7.2-5）

hotkeys.js
  DEFAULT_BINDINGS: 默认键位表（Windows 通行习惯），至少含
      list: Ctrl+A / Shift+Click / Ctrl+Click
      pageInput: ArrowUp|ArrowDown=prev|next, ArrowLeft|ArrowRight=caret, Ctrl+A=selectText, Enter=submit
      preview: ArrowLeft|ArrowRight=prev|next, Escape=close
      // 预览项本批只作 DEFAULT_BINDINGS 数据登记（seq 85 要求默认键位），
      // 不开放 resolveKey 的 'preview' 分支——M3 无预览面，开了就是无调用方分支（r3 N-13）；M4 接面时再加
      // Shift+Click / Ctrl+Click 在此只为「默认键位表完整」登记，是**固定鼠标语义、不参与改键**；
      // 改键只作用于键盘项（list 的 Ctrl+A、pageInput 各项）（r9 O-04）
  // **current：当前有效绑定，本模块唯一持有（v29 闭二审 r4 M3S4-01，修法②）**
  //   初值 = DEFAULT_BINDINGS；`initBindings()`（= loadBindings()）在 `web/main.js` **创建根实例前 await 完成**
  //   （成功载入或失败保持默认；**不得 fire-and-forget**——启动 GET 迟到返回会覆盖保存后已生效的
  //   `current`，造成有效配置与持久配置分叉，v30 闭二审 r5 M3S5-01）：
  //   GET 既有 `/api/ui-prefs/waterfall_hotkeys`（`waterfall/prefs.js:12—21` 白名单已登记、
  //   `task-routes.js:46—64` 已有读写面，不新增端点）→ 有合法记录则整体替换 `current`；
  //   无记录/请求失败 → 保持 DEFAULT_BINDINGS 并照常启动（不阻塞、不静默改写）。
  loadBindings() -> Promise<{ok, source:'stored'|'default'}>
      // 读取并整体替换 `current`（唯一写点之一）；持久键 `waterfall_hotkeys`，经 ui-prefs 白名单
  saveBindings(v) -> Promise<{ok, conflict?:string}>
      // validateBinding 通过 → PUT 同一端点 → **成功回执后同一写点更新 `current`**；冲突/失败 → `current` 不变，
      // 返回 `{ok:false, conflict}`（保存失败不改有效配置，r4 修法要求）
  resolveKey(scope:'list'|'pageInput', event) -> {action, handled}
      // **读 `current`（解析时显式取模块内唯一有效绑定）**；只有两个作用域，各有一个具名调用方：
      // 'list' → PanelList.vue 根 keydown；'pageInput' → PageInput.vue 输入框 keydown
      // （r8 O-05：取消 'waterfall'/'other' 空作用域）
      // 两个消费方**只经 resolveKey 消费，不持绑定副本**；组件/store 不得另存绑定表
      // 瀑布流「三种组合键不产生多选/批量下载」由「该区域无任何 list 处理器」结构性满足，不需要解析分支
  validateBinding(action, key, current) -> {ok:boolean, conflict?:string}
      // current 形参 = 本模块 `current`（默认表不参与冲突比较的目标集，DEFAULT_BINDINGS 保持默认事实）
```

**生效合同（v29／v30）**：启动时**先 `await initBindings()` 完成**（成功或失败保持默认）**再创建可交互根实例**，故设置保存不可能早于未完成的首次加载；此后 `saveBindings` 成功同一写点更新 `current` → `resolveKey` 读 `current` → 两个消费端立即按新键响应、旧键不再触发；重启后 `initBindings` 恢复已存绑定；冲突/失败不改有效配置。§6 断言：①PUT 成功后同帧模拟两个作用域事件，新键 `handled:true`、旧键 `handled:false`；②重启（重新 `initBindings`）后新键仍生效；③冲突保存返回 `ok:false` 后 `current` 与保存前逐键相等；④**启动竞态（v30 M3S5-01）：扣住首次 GET 响应不放，在该 GET 完成前无法进入可保存设置的交互期（根实例未创建）；释放/失败后正常启动，随后保存 B 并确认 `current === B`，迟到的首次加载不得回滚 B**。

不变量：**允许用户自定义已有操作的应用内快捷键，冲突校验后生效**（seq 85 明文「后发新增」）；瀑布流区域不注册任何多选处理器，故三种组合键在该区域无效（不靠判定拦截）；`pageInput` 内 Ctrl+A 只选页码文字；侧栏 Ctrl+A 覆盖**当前筛选结果的全部可选条目**（`PanelList` 的 `entries`，不是视口内已渲染行）；Shift/Ctrl 的修饰键**必须取自 checkbox 的真实 `click` 事件**（`change` 无修饰键），一次动作只发一次 `select`；批量写回逐条走既有端点，不造第二个写面。

### 5.6 来源按钮视觉（G6）

`SourceButtons.vue` 两档背景：`hover` 轻微、`active` 再深一档；故障/待确认专用色优先不被覆盖；离开/松开恢复真实状态；**不写任何 selected 字段或样式**；不改尺寸/位置/边框宽度；沿用 G263 主题变量。

---

## 6. 逐 seq 验收断言

| seq | 断言 |
|---|---|
| 85 | 侧栏 Ctrl+A 选中**当前筛选结果的全部可选条目**（`PanelList` 的 `entries` 中 `type==='artist'` 全部行，不限于视口内已渲染行）；**Shift+点击以锚点连选闭区间、Ctrl+点击单项切换/取消，验法必须用真实鼠标事件（`click` 带 `shiftKey`/`ctrlKey`），不得 dispatch 合成 `change`**；**连选两次时第二次的起点＝第一次的目标行（锚点随每次动作前移）**；键盘 Space 仍是单项勾选且只发一次事件；三项均经 `panel-selection.writeSelection` 逐条回写既有 `POST /api/artists/{id}/selection`，失败项如实提示「勾选未保存」且不改持久态；默认键位可改、冲突被拒；**改键生效合同（v29／v30）：启动先 `await initBindings()` 再创建可交互根实例（扣住首次 GET 时不得进入可保存设置的交互期）；保存成功后两个消费端（`PanelList` keydown、`PageInput` keydown）立即按新键响应、旧键不再触发（同帧双作用域事件断言）；重启后 `initBindings()` 恢复已存绑定；冲突/保存失败不改有效配置（`current` 逐键不变）；启动竞态断言＝扣住首次 GET、释放后保存 B，`current === B`、迟到加载不回滚**；**瀑布流内三种组合键均不产生多选/批量下载（该区域未注册任何 list 处理器）**；**预览键只在 `DEFAULT_BINDINGS` 登记（M3 未激活，激活随 `@M4`）** |
| 106 | 下滚收起、上滑立即恢复、回顶恢复；**点击/输入/选择/聚焦按钮期间不收起**；隐藏态无不可点遮挡；减少动态效果生效；与弹窗/详情互不干扰；**显隐不改变：当前路由、页面/筛选、画师勾选、作品位置、下载抓取后台状态**（逐项各一条断言） |
| 107 | 明暗切换与整页全屏可用且不改筛选/锚点/任务/勾选；无语言切换入口；标签中文翻译仍生效；全屏拒绝/Esc 如实反馈；**系统主动退出（Esc/浏览器 UI）与窗口焦点变化后，按钮态与实际 `document.fullscreenElement` 一致** |
| 108 | 右侧恰 7 项且顺序＝画师→下载→S04→主题→全屏→设置→退出；严格/宽松仍在右下角原控件；设置面遵循 G90/G92 |
| 109 | 第七项一次点击进确认；确认后退出且不自动拉起；取消不动任何状态；不按进程名批量杀；重复点击不重入（第二次得 `exit_in_progress`）；**页面切换/关面板不触发 S12**；**有常驻 SSE 时：前端 `confirmExit` 先关 EventSource（`readyState→2`、无重连请求），服务端 `stream.close()`，在途计数降到 1 后回 `{ok:true}`，收到后进程退出**；**有长在途请求时排空超时回 `{ok:false, error:'requests_not_drained'}` 且进程存活、界面可继续操作**；**退出失败后 `stream()` 重开按登记表重放监听：触发一次 `panel-changed` 后界面 `refresh()` 生效**；**连续两次 `stream()` 只构造 1 个 `EventSource`（构造计数=1）**；**抓取任务经 `queue.recover()` 可续（下载任务检查点 `@B06`）** |
| 110 | 单条顶栏；左信息区含页码控件空间；右 7 项集中；无左主导航 |
| 111 | 页码可输入并提交跳转；不改筛选/源顺序；不串画师；不降格为只读标签；**「加载更多」在途时提交跳页不被丢弃（排空后执行当前意图，不静默返回）**；**同视图连发页 2→页 3：页 2 的迟到响应不提交、不清页 3 意图，最终落页 3** |
| 112 | 逻辑页＝当前筛选后稳定序列连续 40 段；被筛除项不占页号 |
| 113 | 每页固定 40，无容量设置入口，末页不足照常显示；**`applyView` 后 `pageCount` 恒为已确证正整数（协议保证；首屏提交前为 `0` 哨兵）**，加载更多入口按 `page < pageCount` 判断 |
| 114 | 未加载页自动读取并跳转；page>last 时由服务端夹取落真末页（`pageCount` 恒已知，无未知分支）；**8 位、16 位安全整数级大页码走同一条夹取，不因位数被判非法**；提交等待期间**草稿数字不被改写**，**输入框旁显示「正在准备第 N 页」（由 `seekRequest` 派生，槽清空即同帧消失）**，成功后数字与画面同帧更新；**`isEmptyView` 为真时提交不发请求、不清已提交页、提示无可跳转页**，页面显示无结果态而非「第 1 页已到末页」 |
| 115 | 浏览期间新发布不插入/不重排、页码与锚点不变（冻结契约 G-CAND-122-a）；主动刷新成功后原子替换；在途旧跳页失效；**冻结范围只覆盖成员/顺序/页号映射（§5.2）：可运行断言＝冻结后插入一条已发布记录，`items` 引用与顺序不变、页码与锚点不变；卡片 `owned` 的即时刷新随 `@B06` 验收（§7.1，M3 不实现）**；**「有内容更新」提示已豁免（用户 2026-11-16 裁定，G-CAND-122-b，理由＝低频事件；验收矩阵终局勾选时该子句判「不涉及」，裁决指针见 §5.2）**；**「主动刷新原子替换／失败保旧页／刷新换代旧跳页失效」三段 M3 不改该路径，由 M2 既有用例承接（`tests/integration/waterfall/routes.test.js:96`、`view.test.js:166`、`tests/e2e/waterfall/waterfall.spec.js:287`，r24 O-01）** |
| 116 | 聚焦下 ↑/↓ 翻页、←/→ 只移光标；非聚焦方向键不翻页；首页 ↑ 不造第 0 页；**IME 组合期间不翻页**；**按住不重复发请求** |
| 117 | 非法文本不进有效草稿、不发请求、**有轻量提示且 `page`/画面不变**；临时空串允许；**两阶段解析（§5.2 契约，v26/v27）：阶段一整串白名单——每个字符必须是 ASCII `0-9`，其他任何字符（含 `e`/`.`/空格/汉字/`1,000`/「第12页」等混串与粘贴）一律 `invalid`、零请求、整段拒绝不抽取数字；阶段二有界数值转换——前 17 个有效位判 `valid`/`overflow`**，`overflow` 提交 `Number.MAX_SAFE_INTEGER` 交服务端落真末页，不弹「格式非法」；**`000…001`（长前导零）判 `valid(1)`**；「解析不读第 18 个有效位」只限数值转换，不豁免阶段一整串扫描（二审 r2 M3S2-01＋一审 r26 B-1） |
| 118 | Esc 只丢草稿并恢复真实页、**不冒泡到全局、不触发 S12、不抢 F13/G91/详情/模态优先级**；失焦丢草稿、不取消已提交跳转（`cancel()` 不写 `seekRequest`）；**编辑期滚动不造失焦**；无页时显示无结果不造假页 |
| 128 | 重启恢复上次手动主题、不被系统深浅覆盖；顶栏/500px 侧栏/来源管理弹窗/日志弹窗/仪表盘同主题；**暗色冷启动与运行时切换两种入口都验：三处弹窗/侧栏的背景与前景由 `$vuetify.theme.dark` 取值变化，不再恒为 `#FFFFFF`**；**深色态下账号按钮两主色 `#A54438`/`#66509B` 保持（承接 M2 移交的 `test.fixme` 180，触发面＝顶栏第四项）**；不触发业务变化 |
| 130 | S04 顶栏直达可点，0 任务也可进；点击不触发抓取；四内页签仍在内容区 |
| 456 | 下载与 S04 相邻且中间无其他项（**下载目标面 `depends → @B06`**：只验相邻与渲染，不验目标页） |
| 457 | 窄屏七项单行；极窄仅右区横滚；整条顶栏/正文不横滚；**不删项、不折「更多」、图标有可辨识语义** |
| 458 | 七项左→右全序；点击各自只做原合法动作（下载项按 §7 依赖口径）；S04 四页签不上顶栏 |
| 459 | 有溢出对应边缘渐隐、到尽头消失、无溢出不显示；不占位、不挡点击；随主题；减少动态效果生效 |
| 460 | 滑动结束吸附最近按钮边界、两端可达、不误点击不抖动；新增过渡按 150ms Ease-out 且尊重减动态 |
| 461 | 正常来源按钮悬停轻高亮；故障/待确认专用状态不被覆盖；不改尺寸/位置/边框；悬停不打开主页（**开主页 `@B12`**） |
| 462 | 重新进入顶栏界面回首个入口；同界面普通渲染不重置；不跨重启记位置；渐隐按恢复后实际位置重判 |
| 463 | 按住背景比悬停再深一档；布局不位移；松开恢复；不自动确认/切换 |
| 464 | 来源按钮无持续选中态；故障红/紫状态照常保留；行勾选按各自 Locked |
| 521 | 首次无偏好＝亮色；已有深色不被覆盖；**暗色恢复后侧栏/来源管理/日志弹窗同色，不残留亮色块**；**不增首次启动选择向导**；不恢复语言入口 |
| 991 | 同 106（ref G-CAND-113） |
| 992 | 同 107（ref G-CAND-114） |
| 993 | 六项直达仍有效；第七项由 130/458 补足（ref G-CAND-115） |
| 994 | 同 109（ref G-CAND-116） |
| 995 | 左信息＋右集中结构成立（ref G-CAND-117） |
| 996 | 同 111（ref G-CAND-118） |
| 997 | 同 112（ref G-CAND-119） |
| 998 | 同 113（ref G-CAND-120） |
| 999 | 同 114（ref G-CAND-121） |
| 1000 | 同 115（ref G-CAND-122） |
| 1001 | 同 116（ref G-CAND-123） |
| 1002 | 同 117（ref G-CAND-124） |
| 1003 | 同 118（ref G-CAND-125） |
| 1012 | 同 128（ref G-CAND-135） |
| 1014 | 同 130（ref G-CAND-137） |

索引行实为 **15 行**（991—1003 共 13 ＋ 1012 ＋ 1014），判据回 `decision_ref`，不单独造断言。

---

## 7. 依赖归属与不做清单

### 7.1 `depends` 登记（不阻断 M3 收口）

| seq | 缺段 | 去向 |
|---|---|---|
| 456、458 | 「下载」目标面（现项目无下载页；下载执行链属 B06） | `@B06` |
| 109 | 下载任务检查点落盘（本项目无下载域，不假报已保存） | `@B06` |
| 85 | 预览前/后一张、关闭预览的默认键位仅登记在 `DEFAULT_BINDINGS`，未激活（无预览面） | `@B05/M4` |
| 461、463 | 来源按钮左键打开真实主页（现 `SourceButtons.vue:10—11` 明示不渲染链接，B12 移交） | `@B12` |
| 115 | **下载状态即时刷新**（浏览期内卡片 `owned`/`present` 角标随后台写入/核验变化——现无下载执行链，`scanner.js`/GM-252 写点不在 M3 触达面） | `@B06` |
| 115 | **封面占位→就绪**（`WaterfallCard.vue:3—4` 已明写归 B06 §18-7） | `@B06` |

M3 只验「入口渲染正确、点击不误动作、目标未建时如实提示」，**不得写成目标页已可验**。

**M2 移交的测试承接**：`tests/e2e/account-buttons-visual.spec.js:162—167` 的 `test.fixme` 180（深色态保持 `#A54438`/`#66509B`）原触发面 `theme-toggle` 随 list 模式退役，M3 把触发面改到顶栏第四项并恢复该用例，验收并入 seq 128；这是 M2 已登记给 M3 的承接项，不新增 G 行、不另立 depends。

### 7.2 不做（负向边界）

1. 不复活左主导航、3px 热区、252px 浮层（G136）。
2. 不加第八项、不把 S04 四内页签搬上顶栏（G267/G283—285）。
3. 不提供每页容量设置、不随窗口改页容量（seq 113）。
4. 不新增界面语言切换入口（seq 107）。
5. 不给瀑布流加多选/批量下载（seq 85）。
6. 不给来源按钮加持续选中态（seq 464）。
7. 不在下游重复校验 M1/M2 已保证的不变量（最高要求 4）：只校验用户输入与外部协议边界。
8. 不建第二套滚动监听、分页游标、主题存储、七项表（见 §2）。
9. 不以位数上限把合法大页码判为非法（seq 117）；不把服务端夹取复制到前端。
10. 不在退出流程里先报成功再清理，不为退出新增 executor／进程登记表／无调用方 stop 面（要求 4）。
11. 不用 `server.getConnections()` 之类的 socket 计数当排空判据（空闲 keep-alive 与 SSE 都会计入），也不用「调大上界」掩盖不收敛。

---

## 8. 已知风险

| 风险 | 处理 |
|---|---|
| `AppBar` 删除影响 B04 已交付的日志/S04 入口 | 两个入口在 `TopBar` 重建且顺序按 §5.1；e2e 现存断言随之迁移，不保留双份 |
| 设置面范围膨胀 | 只承载日志入口与键位配置（主题在顶栏第四项，不重复）；其余设置项不属 M3 |
| `tokens.json` 新增值无原件依据 | 已标 `[选择]`（§4.2），沿用已登值，不自造刻度 |
| S12 退出端点误杀外部进程 | 只按已登记身份清理；失败如实返回；单测覆盖「失败不假报成功」 |
| `ArtistPanel.vue` 余量约 650 B（18700 B） | seq 85 只加 ≤400 B 转调，B-05 只加 ≈150 B 取色分支（合计 ≤550 B，按 ≤650 B 留缓冲，≈19250—19350 B）；范围/切换/写入全在 `panel-selection.js`（新建），键盘与点击分流在 `PanelList.vue`、修饰键在 `ArtistRow.vue`；施工出口必跑 size 检查 count=0 |
| 修饰键仍取不到（事件类型换成 `change`） | `ArtistRow.vue` 用 `@click`；施工出口必须有「真实鼠标 `click` 带 `shiftKey`/`ctrlKey`」的 e2e（不得 dispatch 合成 `change`），否则 seq 85 记为未交付 |
| 退出被常驻 SSE 挂死或假报成功 | 前端 `confirmExit` 先 `panel-stream.close()` 退订（防自动重连）；服务端 `stream.close()`；排空判据用 `handle.inflight()`（不数 socket）；路由 `raw: true` 自写响应；两条 e2e：常驻 SSE 下退出成功、长在途请求下超时回 `ok:false` 且进程存活 |
