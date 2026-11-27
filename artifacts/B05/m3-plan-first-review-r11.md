M3_PLAN_FIRST_REVIEW: FAIL/2（INCREMENTAL：v10 → v11）

- 对象：`artifacts/B05/m3-plan.md` v11 —— **415 行** / 48002 B / SHA256 前 16 位 `0FEC63474D1DF7DA`（`wc -lc` → `415 48002`；`sha256sum | cut -c1-16` → `0fec63474d1df7da`；首行 `# B05 M3 施工方案（薄规格）v11`）。派单写「300 行」，与实读不符；字节数与 SHA 与派单完全一致，故对象无歧义，**行数以实读 415 为准**。
- 上一轮一审：`artifacts/B05/m3-plan-first-review-r10.md`（`PASS/0`，判 v10）；上一轮二审：`artifacts/B05/m3-second-review-r1.md`（`SECOND_REVIEW_FULL: FAIL/5`，判 v10）。
- 本轮范围：只判 B-01…B-05 是否真改净、增量是否完备、是否引入新同源重复/空面、被改断言行是否可跑；对改动触及的义务落点回原件核，不重判 41 条全表。
- 判据 = 项目最高要求（五项，见 §4 原文表态）。

---

## §1 逐项判定

### 1.1 五条阻断是否逐条闭合

#### B-01（seq 85 侧栏修饰键）——机制闭合，但引入一处零读者面（见 §2 B-2）

| 核点 | 实读事实 | 判定 |
|---|---|---|
| 事件产生点改 `@click` | 现存 `ArtistRow.vue:22` 确为 `@change="toggle"`（`:15` 的 `<label class="artist-row__select">` 内，`:16—23`）；§4.2 L132 改 `@click="toggle"` 并注明「原 `@change` 删除」；§5.5 L286 同 | **已改** |
| 载荷带修饰键 | §5.5 L287—289：`toggle(ev) -> $emit('select', { artistId, selected: ev.target.checked, event: ev, shiftKey: ev.shiftKey, ctrlKey: ev.ctrlKey })`，`event` 保留供失败回退 | **已带** |
| `PanelList` 唯一分流 | §5.5 L294—300 `PanelList.onRowSelect(payload)` 是唯一分流点，锚点在本组件唯一持有；§3 L65 消费方写明 `ArtistRow.vue`（事件产生点）／`PanelList.vue`（唯一分流）／`ArtistPanel.vue`（写入转调） | **成立** |
| `panel-selection` 唯一计算/写面 | §4.1 L87 消费者 `PanelList.vue`、`ArtistPanel.vue`、单测；L280 `writeSelection` 逐条 POST 既有端点，不新增批量端点 | **成立** |
| 键盘 Space 仍单项勾选且一次动作一次事件 | 实测（真实 Chrome，`D:/tmp/b05-m3-r11-click.cjs`）：`KEY_SPACE [{"type":"click","target":"cb","shiftKey":false,"ctrlKey":false,"checked":true,"detail":0},{"type":"change",...}]` —— 一次动作只产生 1 个 `click`；处理器只在 `click` 上，故只发 1 次 `select`，且 `ev.target.checked` 已是新值 | **成立** |
| 真实鼠标修饰键可取 | 同一探针：`CLICK_INPUT [{"type":"click","target":"cb","shiftKey":true,"ctrlKey":false,"checked":true,"detail":1},...]` —— `click` 带 `shiftKey`，`change` 不带（二审 r1 的实测结论复现） | **成立** |

结论：B-01 的**事件链缺漏已改净**。副作用核：`<label>` 无 padding（`ArtistRow.vue:155—158` 仅 `inline-flex; align-items:center`），命中区≈复选框本体，label 转发点击丢修饰键的路径实际不存在。

#### B-02（seq 109 退出协议）——**未闭合**

| 核点 | 实读事实 | 判定 |
|---|---|---|
| 六步顺序「先完成会失败的清理再报成功」 | §5.4 L255—260：① 防重入 → ② `stream.close()` → ③ 连接排空 → ④ `server.close()` → ⑤ 写 `{ok:true}` + `res.end()` → ⑥ `res.on('finish')` 后 `process.exit(0)`。顺序本身正确 | **成立** |
| `stream.close()` 复用真实 | `src/server/artist-panel/stream.js` 45 行，`:40—43` 实为 `close() { for (const res of clients) res.end(); clients.clear(); }`，与方案引用一致 | **成立** |
| 本请求豁免、有界 3 s、超时 `{ok:false}` 且不退出 | L257 明文 `count <= 1`、50 ms、3 s、`{ok:false, error:'connections_not_drained', pending:n}`、`exiting` 复位、**不退出** | **机械属性成立** |
| `process.exit(0)` 只在 `res.finish` 后 | L260 明文；前端唯一成功判据 L262「只在收到 `{ok:true}` 时进入已退出态」 | **成立** |
| **排空判据能否收敛** | **不能。** 见下方实测 | **不成立** |

实测（真实 Chrome + 真实 EventSource，探针 `D:/tmp/b05-m3-r11-browser.cjs`，按 §5.4 六步原样实现，`close()` 与 `stream.js:40—43` 同形）：

```text
EXIT_VERDICT {"verdict":"timeout","connections":2,"elapsedMs":3000,"subscribers":1}
BROWSER_EXIT_BODY {"ok":false}
```

成因可定位：`stream.js:20—24` 显式写 `Connection: keep-alive`，`res.end()` 只结束响应体、**不关 TCP**（Node 探针 `D:/tmp/b05-m3-r11-probe2.cjs`：`close()` 后 `{"t":50,"connections":1,"subscribers":0}` 持续到 3 s）；`src/web/main.js:43` 启动即 `new EventSource('/api/artist-panel/stream')`，`:53` 只在 `beforeDestroy` 关，退出流程不关它；浏览器随后自动重连（上述输出 `subscribers:1` 即重连后的新订阅）。故 `getConnections()` 恒 ≥2，`count <= 1` 永不成立，3 s 到点回 `{ok:false}`。

对照实测（同一探针改为「先 `es.close()` 再 POST」）：`EXIT_VERDICT {"verdict":"drained","connections":1,"elapsedMs":50,"subscribers":0}` / `BROWSER_EXIT_BODY_AFTER_ES_CLOSE {"ok":true}` —— 说明缺的正是「客户端先退订 / 服务端先关空闲连接」这一步，不是无法实现。

后果：§6 L335 的断言「**有常驻 SSE 订阅时退出不被挂死：先 `stream.close()` 再排空，然后才回 `{ok:true}`**」按其自身顺序不可通过；seq 109「确认后停止本应用前后端」在常态（前端必订 SSE）下永不发生，只能得到 `{ok:false}`。另有一处配套缺口：`/api/exit` 要自管 `res`，必须声明 `raw: true`（`src/server/http.js:114` `if (!route.raw) sendJson(res, 200, value)`，范式 `src/server/artist-panel/routes.js:27`），§4.1 L89 与 §5.4 均未声明，照方案施工会二次写响应。

#### B-03（seq 111/114/116/118 意图隔离）——闭合

| 核点 | 实读事实 | 判定 |
|---|---|---|
| 两个唯一收口足以保证「旧响不提交、不清新意图」 | §5.2 L206—208：`clearIntent(seq) : if (wf.seekRequest?.seq === seq) store.clearSeekRequest()`；`commit(seq, view) : if (wf.seekRequest?.seq !== seq) return; setWaterfallView(...); clearIntent(seq)` | **成立** |
| 推演（同视图 2→3） | 页 2 在途、槽内 seq=2；用户提交页 3 → 槽内 seq=3；页 2 迟到响应调 `commit(2, …)` → `seekRequest.seq(3) !== 2` → 直接 return（不提交、不清槽）；`finally` 归零 `pendingPage` → 重走判定 → 执行当前 seq=3。旧响应无法吞新意图 | **成立** |
| 旧失败不清新意图 | 失败路径 `clearIntent(req.seq)`，seq 不符时不动槽 | **成立** |
| `PageInput.cancel()` 不再写 `seekRequest` | L195「只丢未提交草稿，**不写也不清已提交意图**」；§5.2 L218 同口径，对应 seq 118 | **成立** |
| 在途重入仍由唯一 `pendingPage` 守卫、无第二份队列/时间戳 | L201「直接返回——槽里始终只存最新意图，不清也不另排队」，归零时重走判定；L217 明文「不得新增第二份页码/队列/时间戳」；§4.2 L128 保留原 `pendingPage` | **成立** |
| 版本与 seq 不互替 | L181、L217 明确「`version` 管视图换代、`seq` 管本次意图是否仍是当前」 | **成立** |

#### B-04（seq 117 大页码）——闭合

| 核点 | 实读事实 | 判定 |
|---|---|---|
| `MAX_DIGITS=7` 的「非法」语义已删 | §4.1 L117 明写删除；全文 `MAX_DIGITS` 仅 L7（修订史）与 L117（负向陈述），无残留规则 | **已删** |
| `valid`/`overflow` 分界与「交服务端夹取」自洽 | §5.2 L184—188：`empty／valid／overflow／invalid`；去前导零 ≤15 位、或 16 位且字典序 ≤ `'9007199254740991'` → `valid(page)`（精确安全整数）；更长 → `overflow`（**合法大页码，不是非法输入**） | **自洽** |
| 有界解析成本 | L117/L185：最多读 17 个字符即停 | **有界** |
| `overflow` 未变成二次请求或前端夹取 | L194 单次 `seekRequest={target:(overflow?Number.MAX_SAFE_INTEGER:page), seq:++n, version:wf.version}`；L190「越界夹取唯一实现在服务端 `paging.js:25—29`」；L400 负向「不把服务端夹取复制到前端」 | **成立** |
| 夹取行号与实现 | 实读 `paging.js:25—29` 为 `resolveTargetPage`（sr1 O-01 指出的 `:31—35` 已改正）；`snapshot.js:70—73` 以 `pageCountConfirmed: true`（`:52`）调用，超界必夹到真末页 | **成立** |
| 输入框不设 `maxlength` | L117 明写（否则变相拒收合法大页） | **成立** |

边界见 §3 O-01。

#### B-05（seq 128/521/992/1012 全局主题）——闭合

| 核点 | 实读事实 | 判定 |
|---|---|---|
| 三处硬编码亮色都有改法且落在 §4.2 | `ArtistPanel.vue` L131（`cssVars` 实读 `:180—198`，`:188—193` 为 `C.light.border/background/surface/text` + `RS.exceptionBackgroundLight/scanningBackgroundLight`）；`SourceManagerModal.vue` L133（实读 `:95—98` 三行 `tokens.colors.light.*`）；`LogsModal.vue` L134（实读 `:46—49` 三行） | **三处齐全** |
| 色值来源存在 | `tokens.json`：`colors.dark` 含 `background/surface/text/border`；`rowState` 含 `exceptionBackgroundDark`／`scanningBackgroundDark`（实读 `#3A2320`／`#22314A`） | **成立** |
| 读取点唯一、无第二读取路径、无 DOM 后置刷样式 | §2 L32「唯一渲染读出点＝`$vuetify.theme.dark`」；§5.3 L232—233「组件一律读 `$vuetify.theme.dark`，再从 `tokens.colors.{dark,light}` 取色……不做 DOM 后置刷样式」；`applyTheme` L231「只写 Vuetify，不直接改任何组件、不查 DOM」 | **成立** |
| 范式真实 | `DashboardPage.vue:76` 实读 `const palette = this.$vuetify.theme.dark ? tokens.colors.dark : tokens.colors.light;` | **成立** |
| `theme-state` 去掉 `getTheme()` 后不留无读者面 | `grep -rn getTheme src/` **0 命中**（`theme-state.js` 尚未创建，无旧调用方）；L236 以「只被测试用的读口即无读者公开面」为由删除，理由与要求 4 一致 | **成立** |
| 余量 | 18700 + ≤650 = ≤19350 < 20000（§8 L413 已重算） | **成立** |

残留见 §3 O-03。

### 1.2 改动完备性：v11 所述改动是否都在，且无冲突旧表述

| 派单所列改动 | 实读落点 | 是否在 |
|---|---|---|
| §2 主题那一行 | L32（`$vuetify.theme.dark` 唯一读出点 + 三处 `C.light` 删除） | 在 |
| §3 行 6/7/10 | L61（四个既有消费方收敛）、L62（`createLifecycleRoutes` + `stream.close()` + `getServer`）、L65（`ArtistRow.vue` 事件产生点） | 在 |
| §4.1 两处职责与一条注 | L87（`panel-selection` 纯函数＋唯一写入）、L89（`lifecycle/routes.js` 三步清理）、L117（v11 B-04 注） | 在 |
| §4.2 四行（含三行新增）与标题计数 | L131（改）、L132/L133/L134（新增 `ArtistRow`/`SourceManagerModal`/`LogsModal`）；标题 L119「增量（12 个）」与实读 **12** 行一致 | 在 |
| §4.3 一条 | L139（`ArtistRow` 只在事件产生点带修饰键） | 在 |
| §5.2 契约与三条不变量 | L177（`seekRequest`）、L181（version 与 seq 分工）、L194—195（`submit`/`cancel`）、L198—210（通道契约＋两个收口）、L217—218（同视图替换／Esc 失焦） | 在 |
| §5.3 接口 | L228—236（三个函数＋唯一读取点＋不设 `getTheme`） | 在 |
| §5.4 清理清单与响应时序 | L253—265（六步）、L269（响应时序） | 在 |
| §5.5 新增 `ArtistRow`/`PanelList` 契约段 | L285—300 | 在 |
| §6 断言行 | 实改 **8** 行：85／109／111／114／117／118／128／521（派单写「六行」，实数八行） | 在 |
| §7.2 两条负向 | 第 9 条（不以位数上限判非法）、第 10 条（不先报成功后清理） | 在 |
| §8 三行风险 | 第 5 行（`ArtistPanel` 余量重算）、第 6 行（修饰键仍取不到）、第 7 行（退出被 SSE 挂死或假报成功） | 在 |

**旧表述残留检索**（六个关键词）：

| 关键词 | 命中 | 判定 |
|---|---|---|
| `MAX_DIGITS` | L7（修订史）、L117（「删除…语义」负向句） | 无冲突规则残留 |
| `getTheme(` | L236（「不设 getTheme()」负向句） | 无调用残留 |
| `@change` | L7、L132（「由 `@change` 改 `@click`」）、L286（「原 `@change` 删除」） | 均为改法说明，无操作规则残留 |
| `排队` | L201（「不清也不另排队」） | 负向句 |
| `清 seekRequest` | 0 命中（L216 为 `init()` 成功时清一次，属新规则） | 无残留 |
| `先写完整响应体` | 0 命中 | 已删净 |
| `已透传原生 event` | 0 命中（§4.3 L139 已改为「只在事件产生点把修饰键带进 `select` 载荷」） | 已删净 |

规模守恒：§1 分组 14+16+5+2+1+3 = 41；§6 断言 `grep -c '^| [0-9]'` = **41**，编号 85…1014 齐全无增删；§4.1 = **14** 行、§4.2 = **12** 行；§7.1 `depends` 仍 4 行（456/458→`@B06`、109→`@B06`、85→`@B05/M4`、461/463→`@B12`）。

### 1.3 是否引入新的同源重复或空面

| 核点 | 实读事实 | 判定 |
|---|---|---|
| `$vuetify.theme.dark` 成为唯一读出点、`theme-state` 不再自持第二份模式读口 | §2 L32 与 §5.3 L232 同口径；`theme-state` 只持「当前模式」并由 `applyTheme` 写 Vuetify（L231），组件不再读内存模式；无 `getTheme` | **无第二读口** |
| `clearIntent`/`commit` 是否被写成多份 | §5.2 L206—208 各一处定义；L199/L200/L207/L208/L210 五处调用全部经这两个收口 | **单点** |
| `overflow` 是否与 `resolveTargetPage` 形成第二处「末页」定义 | L188 只判「合法但超安全整数」；L190/L400 夹取唯一在服务端；L194 只映射 `Number.MAX_SAFE_INTEGER`，不计算末页 | **不构成第二定义** |
| 退出流程是否新增无消费者的 stop 面或进程登记表 | L264「不新增 `scheduler.stop`/`queue.stop`/`startup.stop`」；L253「本项目没有自建附属进程、也没有进程登记表」；L401 负向第 10 条 | **未新增** |
| `refresh()` 是否仍单点 | `ArtistPanel.vue:113` 是父级注入 prop（既有调用点 `:354`/`:362`/`:406`），v11 未改其归属 | **仍单点** |
| **`panel-selection.toggleId` 是否有调用方** | §5.5 L279 声明 `toggleId(selected, id) -> Set/array`；但 L283 Ctrl+A 用 `selectableIds`、L295 Shift 用 `rangeIds`、L297 Ctrl「读 `entry.selected` 取反 → 发 `select`（单项）」，**全文无一处调用 `toggleId`**；§4.1 L87 的消费方只剩「单测」 | **零读者面，见 §2 B-2** |

### 1.4 被改断言的可运行性

| seq | 验法要点 | 能否跑 |
|---:|---|---|
| 85 | 「真实鼠标事件（`click` 带 `shiftKey`/`ctrlKey`），不得 dispatch 合成 `change`」；键盘 Space 单项且一次事件 | **能跑**：`locator.click({modifiers:['Shift']})` 实测得 `shiftKey:true`（§1.1 探针）；Space 实测 1 个 `click` |
| 109 | 「常驻 SSE 下退出不被挂死……回 `{ok:true}`」＋「排空超时回 `{ok:false}` 且进程存活」两向 | **不能跑（第一向）**：按方案顺序实测得 `{"verdict":"timeout","connections":2}` → `{ok:false}`（§1.1 B-02 探针）。第二向可跑 |
| 111 | 同视图 2→3：页 2 迟到响应不提交、不清页 3 意图 | **能跑**：可延迟 fetch 桩＋`commit(2,…)` 观察 `seekRequest` 仍为 seq 3 |
| 114 | 8 位/16 位大页码走同一夹取；空视图不发请求 | **能跑**：`paging.resolveTargetPage` 直调 + 组件空态 |
| 117 | ≥17 位合法大数不判非法、提交 `MAX_SAFE_INTEGER`、不读第 18 字符 | **能跑**：纯函数输入矩阵（边界见 §3 O-01） |
| 118 | Esc/blur 丢草稿、`cancel()` 不写 `seekRequest`、不取消已提交跳转 | **能跑**：组件内提交后 Esc/blur 观察槽不变 |
| 128 | 暗色冷启动与运行时切换两入口，三处弹窗/侧栏背景不再恒 `#FFFFFF` | **能跑**：读 `getComputedStyle` 的 `--ap-bg`/`--sm-bg`/`--lg-bg` |
| 521 | 首次无偏好＝亮色；已有深色不被覆盖；无向导 | **能跑**：清 `ui-prefs` 冷启动 + 预置深色重启 |

---

## §2 阻断

### B-1（对应二审 B-02，未闭合）：退出排空判据在常态下永不收敛，`{ok:true}` 不可达

- **方案位置**：§5.4 L255—260 六步，核心是 L257「轮询 `server.getConnections()`，直到『除本退出请求外无连接』（`count <= 1`），间隔 50 ms、上界 3 s」；对应 §6 L335 的 seq 109 断言。
- **原件义务**：G:705（G116）「确认后停止本应用前后端」「保存失败、进程清理失败或退出协议失败不得假报退出成功」。
- **实测**（真实 Chrome，探针 `D:/tmp/b05-m3-r11-browser.cjs`，六步原样）：

```text
EXIT_VERDICT {"verdict":"timeout","connections":2,"elapsedMs":3000,"subscribers":1}
BROWSER_EXIT_BODY {"ok":false}
```

- **成因**：`stream.js:20—24` 显式 `Connection: keep-alive`，`res.end()` 不关 TCP（Node 侧对照 `{"t":50,"connections":1,"subscribers":0}` 持续 3 s）；`src/web/main.js:43` 启动即订阅、`:53` 只在 `beforeDestroy` 关，退出流程不关；浏览器随后自动重连，`getConnections()` 恒 ≥2。方案只豁免「本请求 1 条连接」，未豁免「SSE 及其重连」「其余 keep-alive 空闲连接」。
- **为何不是「无法实现」**：同一探针先 `es.close()` 再 POST，得到 `{"verdict":"drained","connections":1,"elapsedMs":50}` / `{ok:true}`。缺的是「客户端先退订」或「服务端先关空闲连接」这一步。
- **修法要求**：在唯一退出流程里补齐其一并写进文件归属——(a) `exit-flow.confirmExit()` 在 POST 前关闭 `src/web/main.js:43` 的 EventSource（需把该句柄的关闭纳入 §4.2 的归属，不能由 `lifecycle` 侧反向触达 UI）；或 (b) 服务端 `stream.close()` 后调 `server.closeIdleConnections()` 再进入排空判定（Node ≥18.2，本项目 Node v24 可用）；或 (c) 把排空判据从「socket 计数」换成「在途请求计数」（在 `http.js` 已有 handler 入口处计数），使 SSE 与空闲 keep-alive 都不参与。三选一即可，**不得**把 `{ok:false}` 改判为成功，也不得把上界调大掩盖问题。另需补 `/api/exit` 的 `raw: true` 声明（`http.js:114`），否则响应被写两次。
- **影响的五项**：1（seq 109 功能不成立）。

### B-2（v11 新引入）：`panel-selection.toggleId` 无调用方

- **方案位置**：§5.5 L279 声明 `toggleId(selected, id) -> Set/array`；同一段 L283/L295/L297 已把三条路径分别指定为 `selectableIds`／`rangeIds`／「读 `entry.selected` 取反」。
- **违反**：最高要求 4「不放无调用方的公开面」。方案自己在 L236 用同一理由删除 `getTheme()`（「留一个只被测试用的读口即无读者公开面」），L283 用同一理由删除 `selectAll`——`toggleId` 是同类残留。
- **事实**：Ctrl+点击只需一个布尔（`selected: !entry.selected`），而 `toggleId` 返回 `Set/array`，形态对不上唯一可能的调用点；§4.1 L87 的消费方只剩「单测」。全文 `toggleId` 仅 L279 一处声明，无任何调用。
- **为何是 v11 引入**：v10 的 §4.2 只写「按 `ev.shiftKey`／`ev.ctrlKey` 分流到范围多选／单项切换」，`toggleId` 尚有被当作实现的空间；v11 新增的 §5.5 契约段把 Ctrl 分支写死为「读 `entry.selected` 取反」，`toggleId` 从此无归属。
- **修法要求**：二选一——删掉 `toggleId`（Ctrl 分支保持单行取反），或把 L297 改为 `toggleId` 的实际调用并相应改签名/返回形态。不得保留一个「以后可能用」的导出。
- **影响的五项**：4（无调用方公开面）；1 不受影响（Ctrl 单项切换行为已在 L297 与 §6 L331 钉住）。

---

## §3 观察

| 编号 | 观察 | 建议 | 是否阻断 |
|---|---|---|---|
| O-01 | **有界解析对长前导零的误判**：L117/L185「最多读 17 个字符即停」，而「去前导零后」的分级是在这 17 个字符上做的。输入 `0000000000000000001`（19 字符，真值 1）只读到 17 个 0，去零后为空串 → 落 `empty`／`invalid`，与「合法十进制正整数」不符。 | 扫描时跳过前导零、只对有效数字计数（有效位 >16 才 `overflow`），或先 `trimStart('0')` 再取前 17 位；补一条「长前导零 + 小数值」的纯函数用例。 | 否。seq 117 的义务是「不得因数值大而拒绝」，此例数值极小；属实现细节，可在施工时按上式收紧。 |
| O-02 | §2 L34 写「§5.2 **三处**清空均在此」，但 §5.2 实际有五处调用 `clearIntent`（L199 空视图、L200 版本不符、L207—208 `commit`、L210 失败/超时、L210 `seekTo` 早退）。「唯一清理点」指 `clearIntent` 这一函数，句中的「三处」是旧计数。 | 改为「五处调用均经 `clearIntent`」或不写数字。 | 否。不影响写入方唯一性，属文档计数。 |
| O-03 | `SourceButtons.vue` 的 `cssVars` 仍无条件读 `C.light.*` 产出 `--sb-light-text/surface`、`--sb-border-light`（`:135—137`），而 `:308—309`／`:318—321` 的 tooltip 与 account-menu 用的正是这三个变量；§4.2 L129 只写「删除局部 `dark`、改读 `$vuetify.theme.dark`」，未说这三行是否随模式取值。 | 与该行一起改成 `palette.text/surface/border`（命名同步去掉 `-light`），或在 §4.2 明写这三行保持亮色并说明理由。 | 否。属 v10 既有形态、非 v11 引入；但 §5.3 L232「组件一律读 `$vuetify.theme.dark`」与这三行字面冲突，施工时须择一。 |
| O-04 | `scroll-visibility.js` 在 §4.3 L138 要增量改（补「聚焦/点击/输入/选择期间不收起」与减动态两个判定点），但未计入 §4.2「增量（12 个）」。 | 保持现写法亦可（二审 r1 O-05 已接受「归属表非全量清单」），但施工出口须把它纳入体积检查。 | 否。已被上一轮明确接受，不重复计。 |
| O-05 | §4.2 L131 与 §8 L413 的体积算术：L131 写「净增 ≤650 B（18700 → ≈19350）」，L413 拆成「≤400 B 转调 + ≈150 B 取色」，合计 550 B。两处上限不矛盾（都 ≤650），但「650」的来源未说明。 | 统一为「≤550 B，取整按 ≤650 B 留缓冲」。 | 否。两种写法都 <20000。 |
| O-06 | §5.4 L246 写「同一请求防重入（**幂等键**）」，但 L255 的实现是模块级 `exiting` 布尔，并非请求携带的键。 | 改为「模块级 `exiting` 标志」或说明键的实际形态。 | 否。行为已由 L255 钉住。 |
| O-07 | §5.5 L299「每次动作结束后 `anchorId = payload.artistId`」：Shift 连选、Ctrl 切换后锚点都前移到本次目标，与部分桌面实现（锚点保持不动）不同。原件只要求「以锚点到目标项连续范围多选」，未规定锚点是否随动。 | 保持现定义即可，但需在 §6 的 85 断言里补一句「连选两次时第二次的范围起点」，否则实现者与验者可能取不同约定。 | 否。属方案已定义的选择，非违约。 |

---

## §4 五项逐条表态

**1. 功能完整——不成立。** B-1 使 seq 109 的「确认后停止本应用前后端」在常态下不可达：按其自身六步实测得 `{ok:false, connections_not_drained}`，且 §6 L335 的第一向断言无法通过。其余四条（85/111/114/117/118/128/521 的验法）均可落成运行证据；41 行断言与 41 条 seq 无增删。本报告只判方案可施工性，不构成 M3 功能已实现。

**2. 模块化——成立。** 14 个新建、12 个增量按 UI 构件／纯模型／HTTP 边界分拆；`panel-selection` 为纯函数＋唯一 I/O，`page-input-model`／`topbar-model` 可脱离 UI 单测；体积上限逐个核：`ArtistPanel` ≤19350、`PanelList` ≈9961、`ArtistRow` ≈7420、`SourceManagerModal` ≈11940、`LogsModal` ≈7100、`main.js` 净减约 1.8—1.9 KB，全部 <20000；未见压缩或生成绕限的安排。

**3. 禁止补丁套补丁——成立。** 选中写回仍只有 `POST /api/artists/{id}/selection`（`ArtistPanel.vue:399` 现有唯一实现、`identity/routes.js:25` 唯一路由），v11 明写「不新增批量端点」；夹取仍只有 `paging.js:25—29`，`overflow` 只做输入映射不做第二套末页；主题仍只有 `theme-state` 持模式、`tokens` 持色值、`$vuetify.theme.dark` 单点读出；退出未新增 stop 面或进程登记表（L264/L401）。

**4. 禁止给不存在的东西加判定——不成立。** `toggleId` 零读者（B-2），且与方案自己删除 `getTheme`／`selectAll` 的判据同源。其余面核过：`clearSeekRequest` 单调用方、`commit`/`clearIntent` 单定义、`resolveKey` 两作用域各有具名调用方、`createLifecycleRoutes` 的 `getServer` 有真实停监听消费、`parseDraft` 的 `overflow` 是可达输入（17 位以上）而非恒假分支。

**5. 必须留下良好的修改空间——成立。** B-03 把「本次意图是否仍是当前」收束到既有 `seq`，五处清理共用两个收口，不再需要为任一分支单独打补丁；B-04 把大页码归到服务端既有夹取，前端不新增第二套页码规则；B-05 把三处亮色收敛到既有 `$vuetify.theme.dark` 范式，不新增主题体系。B-1 的修法同样应落在「退订/关空闲连接/换判据」三者之一的单点，不需要新增队列或兼容层。

---

**M3_PLAN_FIRST_REVIEW: FAIL/2**。B-01／B-03／B-04／B-05 已闭合；B-02 未闭合（B-1），另新引入一处零读者导出（B-2）。修法边界见 §2，不代写产品代码。方案通过仅构成「可交施工」，不等于 M3 功能交付或终局记账完成。
