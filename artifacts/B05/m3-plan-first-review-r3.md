M3_PLAN_FIRST_REVIEW: FAIL/2

# B05 M3 施工方案 · 一审 r3（复审 v3）

审核对象：`artifacts/B05/m3-plan.md`（v3，309 行）
上一轮：`artifacts/B05/m3-plan-first-review-r2.md`（N-01/N-02 阻断 + N-03…N-12 观察）
更早：`artifacts/B05/m3-plan-first-review-r1.md`（B-01…B-07）
义务判据：`D:\tmp\b05-m3-obligations.md`（41 条逐句原文，唯一来源）
日期：2026-11-16　判据回原件与现存代码，不以方案自洽代替。

---

## §1 N-01／N-02 闭合判定

| 阻断 | v3 落点 | 判定 | 依据（对方案 / 对现存代码） |
|---|---|---|---|
| **N-01** `main.js` 20 KB + 退出路由未接线 | §3 L51（第 0 步）；§4.1 L84（`http/routes.js`）；§4.2 L96（`main.js` 减法） | **未完全闭合** | ① **净减方向成立**：`sed -n '279,320p' src/server/main.js \| wc -c` = **2371 B**；`main.js` 现 19923 B。以 `createRoutes({…deps})`（含 import，约 350—500 B）替换，main.js 可降至约 18 KB，20 KB 余量恢复。② **注入签名仍缺**：§4.1 L84 写的是 `...createLifecycleRoutes({…})`，`{…}` 是省略号；r2 N-01 明确要求「至少 `server`/关闭回调」的签名，v3 未给。③ **存在循环依赖**：`main.js:332` 的 `const server = http.createServer(createHandler({ routes, … }))` 在装配段之后；`createRoutes` 在 `server` 存在之前调用，而 `POST /api/exit` 要 `server.close()`（§5.4 L199）。方案未写惰性 getter（`getServer: () => server`）或两阶段装配，施工方须自行猜。④ `createRoutes(deps)` 的 deps 形状（20+ 字段）未写，「原样下沉」只能靠施工方逐项反推。 |
| **N-02** 分页键两处表示 | §2 L34、L41；§4.2 L98、L101；§5.2 L140—160 | **未完全闭合** | ① **容器合并成立**：删除 `waterfallView` 与 `pageCountKnown`，`pageCount:number\|null`（`null`＝未知）；`page`（已提交页，`setWaterfallView` 唯一写）与 `pendingPage`（在途目标）是不同事实，**不重叠**。② **在途守卫与 watch 冲突**：现存 `WaterfallPage.vue:172` `if (this.pendingPage !== null) return;`。若 watch 处理器复用 `seekTo`，`PageInput` 刚写入的 `pendingPage` 已非空，处理器首行即返回——跳页永不执行；若处理器另写，`loadMore`（`WaterfallPage.vue:196—198`）直接调 `seekTo` 又会写入 `pendingPage` 并触发 watch，形成双执行。方案只说「watch `pendingPage` 执行跳页」，未定义「请求目标」与「在途守卫」的分工，M2 已交付的「同一时刻至多一个在途」没有落点。③ `applyView`（`WaterfallPage.vue:148—149`）现写 `pageCount`/`pageCountKnown`；删 `pageCountKnown` 后，`payload.pageCountKnown === false` 如何映射为 `pageCount:null` 未写。 |

**判定口径**：N-01/N-02 为阻断；N-03…N-12 按本轮任务「不吸收不算阻断但要说清」处理，逐条给判定与依据。

---

## §2 N-03…N-12 吸收表

| 观察 | v3 落点 | 判定 | 依据 |
|---|---|---|---|
| **N-03** `MAX_DIGITS=7` 未标 `[选择]` | §4.1 注 L90 | **吸收** | 明标 `[选择]`，给理由（覆盖现实页数、挡无界解析）与替代（按 `pageCount` 位数动态取上限）。 |
| **N-04** `shouldResetScroll` 无法判 `false→true` | §5.1 L122—126 | **吸收** | 签名加 `prevVisible` 与 `kind:'reveal'`，明写「由调用方在可见性反转时显式传入 prevVisible，不靠模型记状态」。 |
| **N-05** `/api/exit` 的「已登记身份/检查点」无承载 | §5.4 L199 | **部分吸收** | 清理清单与「无进程登记表」已写，检查点改为既有任务状态（✓）；但「`crawlQueue`、`crawlScheduler`、`crawlStartup` 的**既有 stop 面**」**不存在**：`src/server/crawl/scheduler.js` 导出 `ensureTask/claimNext/…`、`queue.js` 导出 `submit/recover/…`、`startup.js` 导出 `register/…`，均无 `stop`/`close`/`dispose`（grep 实测为空）。应改为「无 stop 面则跳过」或新增 stop 面并写入文件归属。 |
| **N-06** `getShell()` 无调用方 | §2 L39 | **吸收** | 明确「不设 `getShell()`」，消费方直读持有者。 |
| **N-07** 设置面主题重复 | §4.1 L86、L88 | **部分吸收** | §4.1 已把 `SettingsDialog` 收敛为「日志 + 键位，不含主题」；但 §3 依赖表 L60 仍写「`SettingsDialog.vue`（日志入口 + 主题 + 键位）」，§8 风险表 L306 仍写「只承载日志入口、主题切换、键位配置」——两处残留主题，需与 §4.1 统一。 |
| **N-08** 退出确认框无组件归属 | §4.1 L85 | **吸收** | 新增 `ConfirmDialog.vue`，消费方 `TopBar`；`App.vue` 宿主见 §4.2 L97。 |
| **N-09** seq 106 缺状态清单 | §6 L232 | **吸收** | 补「显隐不改变：当前路由、页面/筛选、画师勾选、作品位置、下载抓取后台状态（逐项各一条断言）」。 |
| **N-10** seq 85 缺预览键 | §5.5 L212—214 | **吸收（有副作用）** | `DEFAULT_BINDINGS` 增 `preview`（←/→=prev/next、Esc=close），`resolveKey` 增 `'preview'` 作用域。但 M3 无预览面，注释写「供 M4 消费」——形成无当前调用方的公开分支，见 §3 N-13。 |
| **N-11** 主题唯一持有者 vs `tokens.json` 色板 | §2 L37、L32 | **吸收** | 新增「色板（具体颜色值）｜`tokens.json`｜`theme-state.applyTheme` 按模式取用｜`theme-state` 只持有当前模式，不另存色值」，区分清楚。 |
| **N-12** `/api/exit` 先响应后关服 | §5.4 L203 | **吸收** | 明写「先写完整响应体 `{ok:true}` 并 `flush`，再延迟一帧才停服务/退进程；客户端以响应体收到为唯一成功判据，连接中断不等于失败」。 |

---

## §3 新发现

### 正向核查（本轮任务点名项）

- **13 个新建文件均有调用方**：TopBar→App.vue；TopBarActions/TopBarInfo/PageInput→TopBar；topbar-model/page-input-model→组件与单测；theme-state→theme.js/TopBar/SourceButtons；hotkeys→侧栏/PageInput/SettingsDialog；exit-flow→TopBar；lifecycle/routes→http/routes（经 `createRoutes`）；http/routes→main.js；ConfirmDialog→TopBar；SettingsDialog→TopBar。**无孤立文件**。
- **`http/routes.js` 不构成第二组合根**：服务构造（repo/library/health/stream/logs/crawl/platform/waterfall）仍在 `main.js`，新文件只做路由装配；符合「组合根唯一」。但 `createRoutes(deps)` 的 deps 形状未写（见 N-15）。
- **`SettingsDialog` 只留日志+键位与 seq 108 相容**：seq 108 原文（L26—29）只要求「设置入口遵循 G90 非敏感配置进出口、G92 不设一键重置、G114 不保留语言切换」；日志入口与键位配置属非敏感配置，主题由顶栏第四项独立承担，移除设置面主题不违反 seq 108。**相容**。

### N-13（观察）　`hotkeys.js` 的 `preview` 作用域在 M3 无调用方

- **方案原文位置**：§5.5 L212—214「`preview`（供 M4 消费）……本批只登记默认键位与冲突校验，不建预览面（@B05/M4）」。
- **判据**：`resolveKey(scope:'…'|'preview'|…)` 是公开分支，M3 无预览面调用它；`AGENTS.md` 最高要求 4「不放无调用方的公开面……不为『以后可能』写回退」。seq 85 确实要求预览默认键位，但可只作为 `DEFAULT_BINDINGS` 数据登记、暂不开放 `resolveKey` 的 `'preview'` 分支，待 M4 接面时再开。建议二选一：延到 M4，或在方案中显式登记「本批例外＋M4 接入点」。

### N-14（观察）　`ConfirmDialog` 标「通用」但只有一个调用方

- **方案原文位置**：§4.1 L85「通用确认框（退出用）」。
- **判据**：仅 `TopBar` 一处使用，称「通用」属过度抽象；可直接命名 `ExitConfirmDialog` 或内联于 `TopBar`。不影响功能，建议收窄命名。

### N-15（观察）　`createRoutes(deps)` 的 deps 形状未写

- **方案原文位置**：§4.1 L84「导出 `createRoutes(deps)`」；§4.2 L96「改 `const routes = createRoutes({ …deps });`」。
- **判据**：原装配段消费 20+ 个依赖（`db/repo/library/health/stream/societies/logJournal/logQuery/logDiagnostics/crawlQueue/crawlRepo/crawlVersions/portObserver/isManaged/clock/review/ai/platformRepo/platformLogin/connection` 及派生值 `library.repo`/`library.pathConfig.root`/`crawlVersions.listByWork`/`health.repo`）。「原样下沉」可机械推导，但方案未列形状，施工方须逐项反推；建议在 §5 增 `createRoutes(deps)` 契约块。属 N-01 的可施工性补强。

### N-16（观察）　`canCommit(kind, pendingPage)` 只拦「同一目标」，不拦「不同目标并发」

- **方案原文位置**：§5.2 L154「`canCommit(kind, pendingPage)`」；L156「`submit(page)` 只写 `pendingPage`」。
- **判据**：若在途目标为 5、用户再提交 6，`canCommit` 因目标不同而返回 true，`pendingPage` 被覆盖；seq 116 要求「键盘自动重复按住不得制造失控的并行服务器请求、无界预取」。建议改为「`pendingPage !== null` 即拒绝任何新提交」，或明确单槽覆盖语义并保证旧请求结果按 `version` 丢弃。

### N-17（观察）　`SettingsDialog` 主题残留（N-07 的未清部分）

- **方案原文位置**：§3 L60「`SettingsDialog.vue`（日志入口 + 主题 + 键位）」；§8 L306「只承载日志入口、主题切换、键位配置」。
- **判据**：与 §4.1 L86/L88「主题切换不在此重复」冲突。施工方若按 §3/§8 建，会形成第二个主题入口（状态仍单源，但 UI 重复）。须统一为「日志 + 键位」。

### N-18（观察）　`main.js` 净减后的字节预算未写死

- **方案原文位置**：§4.2 L96「净减约 1.5 KB」。
- **判据**：装配段实测 2371 B；替换为 `createRoutes({…deps})` + import 后，main.js 预计约 18 KB，20 KB 余量恢复。方向成立，但「约 1.5 KB」是估算；建议在施工方案写明「改后 `wc -c main.js` 必须 ≤20000」作为技术出口，避免 `createRoutes(deps)` 写胖后再次触顶。

---

## §4 五项逐条表态

1. **功能完整（FAIL）**：N-01 未闭合（`createLifecycleRoutes` 注入签名缺失、`server` 在 `routes` 后创建的循环依赖），N-02 未闭合（`pendingPage` 兼作请求目标与在途守卫，与 `seekTo` 守卫冲突，M2 在途行为无落点）。seq 109/994 与 111/114/996/999 仍无可运行路径，不满足「每条规则落地且有可运行证据」。
2. **模块化（部分成立）**：`http/routes.js` 下沉方向正确，装配段 2371 B 可让 `main.js` 回到 20 KB 以下；但注入签名与 `createRoutes(deps)` 形状未写，循环依赖未解，尚不足以让施工方「不靠猜」。
3. **禁止补丁套补丁（风险）**：`pendingPage` 单键承担两个语义，若施工方为绕开守卫再加一个 `inFlight` 键，即形成第二套在途表示；应在方案层先拆清「请求目标 / 在途守卫」。
4. **禁止给不存在的东西加判定（风险）**：`crawlQueue`/`crawlScheduler`/`crawlStartup` 的「既有 stop 面」不存在（N-05 部分吸收）；`hotkeys.js` 的 `preview` 分支在 M3 无调用方（N-13）。前者须改「无 stop 面则跳过」或新增并归属，后者须延到 M4 或登记例外。
5. **必须留下良好的修改空间（FAIL）**：N-02 的守卫/watch 耦合会让施工方在 `seekTo`、watch、`loadMore` 三处反复改；N-01 的注入/时序需一次设计决定，否则会以「先接线再补」的方式二次返工。不满足「一个小改动不能牵涉太多更改」。

**结论：FAIL/2。** N-01、N-02 均只完成主体、未闭合关键接口：N-01 缺 `createLifecycleRoutes` 注入签名与 `server`/`routes` 时序，N-02 缺 `pendingPage` 的请求/守卫分工与 `pageCountKnown→null` 映射。N-03…N-12 中 N-03/N-04/N-06/N-08/N-09/N-10/N-11/N-12 吸收；N-05、N-07 部分吸收（不阻断，须在施工前修正）。建议整改顺序：先拆清 N-02 的 `pendingPage` 语义与 `seekTo` 守卫，再补 N-01 的 `createRoutes(deps)`/`createLifecycleRoutes({getServer})` 与两阶段装配，随后清 N-05/N-07/N-13…N-18 观察项。

---

*本报告只读审核，未修改 `src/`、`tests/`、`ledger/` 或方案文件；未提交、未使用 `--no-verify`。字节数为 `sed`/`wc -c` 实测；未复跑 gate。*
