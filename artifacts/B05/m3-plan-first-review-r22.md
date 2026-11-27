M3_PLAN_FIRST_REVIEW: FAIL/1 · INCREMENTAL

# B05 M3 施工方案 一审 r22（增量：v21 → v22）

- 对象：`artifacts/B05/m3-plan.md`（445 行 / 70122 B / SHA-256 前 16 位 `4b9d6f919dce63ff`，标题「B05 M3 施工方案（薄规格）v22」）
- 上一轮：`artifacts/B05/m3-plan-first-review-r21.md`（全量 `FAIL/2`）
- 本轮范围：只判 r21 的 B-1／B-2 是否改净、是否引入新问题；41 条逐句不重判
- 口径：只判方案；判据回原件与现存代码；修订史 L7 不作挑错对象

## §1 逐项判定

| # | 核对点 | 证据（文件:行／命令输出） | 判定 |
|---:|---|---|---|
| 1 | B-1 三处落点齐全且互相一致 | §5.2 L238 范围声明「冻结只针对成员列表/顺序/页号到成员映射……卡片 `owned`/`present` 角标、封面占位→就绪、任务进度、合法通知等即时可视状态不属冻结面」；§7.1 L412—413 两行 `depends`（下载态即时刷新→`@B06`、封面占位→就绪→`@B06`）；§6 L366 断言「冻结范围只覆盖成员/顺序/页号映射……`count()` 变化、`updateHint` 置位，而 `items` 引用与顺序不变；卡片 `owned` 的即时刷新随 `@B06` 验收（§7.1，M3 不实现）」。三处对「成员/顺序/页号」「下载态/封面→B06」「进度/通知不在瀑布流」表述一致 | 闭合 |
| 2 | B-1 断言可运行：`crawl-changed` 是否既有广播通道 | `src/web/shell/store.js:198—201` `onCrawlChanged`；`src/web/main.js:49` `addEventListener('crawl-changed', () => bumpCrawlRevision())`；服务端 `src/server/main.js:74` `publishCrawl`（挂 `:257` portObserver、`:276` crawlStartup）；e2e 既有「只替换 SSE 传输」范式 `tests/e2e/dashboard/port-live.spec.js:20—42`（假 `EventSource`，应用侧监听与重取走真实代码） | 可运行 |
| 3 | B-1 断言可运行：`count()` 是否真能观测该插入 | `src/server/waterfall/view.js:19—36` `sortedCards` → `src/server/waterfall/repository.js:88—98` `listCards`（每次现查 `listReleased()`，无缓存）；冻结后新增已发布记录的 e2e 范式 `tests/e2e/waterfall/paging.spec.js:308—312`；`tests/e2e/fixtures/waterfall-env.js:77` `artist({ selected = true })` 默认选中，插入即可见 | 可运行 |
| 4 | B-1 断言可运行：`items` 引用与顺序 | e2e 既有 `document.querySelector('.waterfall-page').__vue__` 读组件态（`tests/e2e/waterfall/paging.spec.js:307、320` 读 `vm.items.length`／`vm.wf.version`）；可先存 `vm.items` 引用，事件后比对同一性并断言 DOM 卡序 | 可运行 |
| 5 | B-1 `@B06` 归属与既有登记一致 | 封面：`src/web/waterfall/WaterfallCard.vue:3—4`「封面占位本体归 B06（§18-7）」，`ledger/SCHEDULE.md:148` B06-04「封面缓存生成、清理与占位（seq 740—750）」；下载：`SCHEDULE.md:19` B06＝下载与缓存，先例 §7.1 L407（456/458 下载执行链属 B06） | 一致 |
| 6 | B-1 未假造 M3 无法验的验收 | §6 L366 末句明确「卡片 `owned` 的即时刷新随 `@B06` 验收（§7.1，M3 不实现）」；M3 只验 `count`／`updateHint`／`items` 不变三项 | 成立 |
| 7 | B-2 模式收窄 | §4.3 L150 改为 `git grep -n "shell/AppBar"` **0 命中**＋文件不存在；明写「裸词 `AppBar` 不算命中」、`VAppBar`（`theme.js:9/:13`）保留、`theme.js:6`／`ConnectionBanner.vue:43` 注释与 `logs-domain.test.js:52/:82` 夹具不得为凑数改 | 收窄成立 |
| 8 | B-2 可达性：按路径引用在删除后是否真为 0 | 仓库根 `git grep -n "shell/AppBar" -- .` ＝ **41**：代码 1 处（`src/web/App.vue:49`）＋ **`artifacts/` 40 处**（如 `artifacts/B03/snapshots/m01-closed/src/web/App.vue:16`、`artifacts/B03/_r4_refs.out:80—82`、`artifacts/B03/candidates/m03-plan.8419ba14.md:1996`、`artifacts/B04/construction-plan.md:89`）。删掉 `App.vue:49` 后仍 **40 ≠ 0**；仅 `-- src tests tools` 才是 1→0（从 `src/` 目录跑也是 1→0） | **不可达 → B-1** |
| 9 | B-2 是否仍留「误删 `VAppBar`／越界改夹具」路径 | 裸词排除与保留清单已把这两条结构性堵住；但 0 命中要求未排除 `artifacts/`，仍会把施工方逼向改证据（见 B-1） | 部分闭合（同 B-1） |
| 10 | B-2 与 §4.2 `App.vue` 行同口径 | §4.2 L129「挂载 `TopBar`（**删除 `AppBar` 引用与文件**，不并存）」与 §4.3「`App.vue` 的引用随 §4.2 删除」一致 | 一致 |
| 11 | 增量边界 | 445 行 vs 442：§5.2 ＋1（L238）、§7.1 ＋2（L412—413）；§6 行与 §4.3 行为原地扩写；41 条 seq 行仍在 L356—396；节标题位移与 ＋3 行一致 | 无越界 |
| 12 | 无自相矛盾／第二实现／不可达分支 | L7 的 v22 记述与正文一致；未新增状态持有者、未新增写面、未加不可达分支；三处落点分属「契约／依赖登记／验收断言」，不是同一事实的重复表示 | 无 |

## §2 阻断

### B-1（§4.3 L150）`git grep -n "shell/AppBar"` 的「0 命中」在仓库根仍不可达：`artifacts/` 尚有 40 处

**事实**：v22 §4.3 写「收尾断言＝删除后 `git grep -n "shell/AppBar"` **0 命中**（无任何代码按路径引用该文件；`App.vue` 的引用随 §4.2 删除）且该文件不存在」。实测（只读，仓库根）：`git grep -n "shell/AppBar" -- .` 共 **41 行**——代码只有 `src/web/App.vue:49`，其余 **40 行全在 `artifacts/`**：`artifacts/B03/snapshots/m01-closed/src/web/App.vue:16`（快照副本）、`artifacts/B03/_r4_refs.out:80—82`、`artifacts/B03/candidates/{m01-tree,m01-tree.pre-remediation,m02-tree}.txt`、`artifacts/B03/candidates/m03-plan.8419ba14.md:1996`、`artifacts/B03/code-first-review-r1.md:60`、`artifacts/B04/construction-plan.md:89`、`artifacts/B04/fill.json` 等。删掉 `src/web/App.vue:49` 后仍余 40 行。

**判据**：最高要求 1（证据必须可运行）。`artifacts/` 是「证据只增不改」的载体（`AGENTS.md` §4.6），不得为凑 0 命中改写；故按字面执行，这条断言**永远不可能通过**——施工方只能改证据（越界且违规）或宣告收尾失败。r21 B-2 要修的是「断言不可达」，v22 只换了模式串、没加路径作用域，同一失效模式仍在，只是从 7 处裸词换成了 40 处路径引用。

**修法**：给命令加代码路径作用域——`git grep -n "shell/AppBar" -- src tests`（或 `-- src`）**0 命中**，并保留 `test ! -e src/web/shell/AppBar.vue`；§4.3 同句补一句「`artifacts/` 中的历史证据不参与该断言、不得改动」。若坚持全仓断言，则须改写成排除证据目录的形式（`git grep -n "shell/AppBar" -- . ':!artifacts'`），并在方案里写明该排除理由。

## §3 观察

### O-01（§4.3 L150）「不得为凑 0 命中改」的清单少列一处裸词命中（非阻断）

- **事实**：v22 正文列出 `theme.js:6`／`theme.js:9/:13`／`ConnectionBanner.vue:43`／`logs-domain.test.js:52/:82` 共 6 处；另有 `tests/e2e/platform-accounts.spec.js:26` 的注释「无新增导航项（1099 (4)）：AppBar 保持既有单按钮，不含登录入口」含裸词 `AppBar`，未被列入保留清单（该处同样与删除面无关）。
- **影响**：不影响新断言（裸词不算命中），也不构成误导；只是「不得为凑 0 命中改」的保留清单不完整。
- **建议**：补上该处（或把列举写成「等」），使保留清单完整；不必改动该测试注释。

## §4 五项逐条表态

1. **功能完整：不成立。** r21 的 B-1（seq 115 即时态范围句）已闭合：三处落点齐全且一致，断言可运行（`crawl-changed` 为既有通道、`count()` 现查可观测、`items` 同一性可经既有 `__vue__` 范式断言），`@B06` 归属与 `WaterfallCard.vue:3—4`／`SCHEDULE.md` B06-04 一致，未假造 M3 验收。r21 的 B-2 未改净：新断言在仓库根仍有 40 处 `artifacts/` 命中，0 命中不可达（本报告 B-1）。
2. **模块化：成立。** 本轮只 ＋3 行（§5.2 ＋1、§7.1 ＋2），未新增文件、未新增状态持有者、未新增写面；§6 与 §4.3 为原地扩写；对 20 KB 无影响。
3. **禁止补丁套补丁：成立。** 三处落点分属契约（§5.2）、依赖登记（§7.1）、验收断言（§6），无第二实现；`count()` 仍是唯一探针，`updateHint` 仍是唯一提示态，`@B06` 只登记不实现。
4. **禁止给不存在的东西加判定：成立。** 未新增测试专用公开面；`items` 同一性用既有 e2e 的 `__vue__` 读法（`paging.spec.js:307、320` 已是现行范式），不是为本条新造钩子；无不可达分支。
5. **必须留下良好的修改空间：成立。** B-1 的修法只是给收尾命令加路径作用域（`-- src tests`）并保留文件不存在检查，不动 `artifacts/`、不动业务代码；范围与改动面均最小。
