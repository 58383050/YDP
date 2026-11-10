# B04 · M1 整改 r3 — 关闭一审 r3 阻断 N1（`MJ:` 裸行号锚点漂移）

一审报告：`artifacts/B04/m1-first-review-r3.md`（FINAL: FAIL/1，阻断 1/2/3 已关闭，唯一 FAIL＝N1）。
判据：`ledger/BATCH_PLAN.md` §6.1 L223—225（跨批可变共享文件不得以裸行号作唯一锚点，须写唯一可 grep 的符号字面）。
本单**零代码改动**：`src/`、`tests/` 未触碰（`main.js` 15497 B，与上轮整改后一致；`git diff --stat -- src/server/main.js` = 41 insertions/2 deletions，本轮未变）。只改 `artifacts/B04/m1-report.md`（19268…20913→21760 B）＋本报告。

FINAL: 1/1 已改

## §1 逐处改法表

| 位置（`m1-report.md:行`） | 现文摘录（改前） | 改为（改后） | 关闭哪条 |
|---|---|---|---|
| `:43`（缩写表末） | `…`CR`=routes `M10`=010_crawl.sql `MJ`=main.js。` | 末尾补「（**共享文件：按 `ledger/BATCH_PLAN.md` §6.1 L223—225 不以裸行号作锚，凡引 main.js 一律给唯一可 grep 的符号字面，`grep -c` 期望 1 命中**）」 | N1（口径声明） |
| `:35`（§1 main.js 行） | 「crawl 域装配（L34—39 import、L200—229 构造与 crawlStartup.register、L239 routes 行插于 createPanelRoutes 后、L268—269 启动链挂登记）。」 | 「crawl 域装配（import 六行 `./crawl/{repository,rounds,scheduler,queue,routes,scope}.js`；构造 `const crawlRepo = createCrawlRepository(db)`／`crawlRounds`／`crawlScheduler`／`crawlQueue`／`crawlStartup`；routes 行 `...createCrawlRoutes({ queue: crawlQueue, isManaged: (artistId) => repo.getFetchScope(artistId) != null })` 插于 `createPanelRoutes` 后；启动链 `.then(() => crawlStartup.register())`）。」 | N1 |
| `:49`（614 实现位置列） | `R:15 \`ensureStartupRound\`＋MJ:268—269 启动链登记（唯一开轮位）` | `R:15 \`ensureStartupRound\`＋MJ \`.then(() => crawlStartup.register())\` 启动链登记（唯一开轮位）` | N1 |
| `:51`（616 实现位置列） | `R:15＋S:83 \`recover\`＋MJ:211—228 \`register\`` | `R:15＋S:83 \`recover\`＋MJ \`crawlStartup.register()\` 方法体（内含 \`crawlScheduler.recover()\`／\`crawlQueue.recover()\`）` | N1 |
| `:60`（625 实现位置列） | `CR:10 \`POST /api/crawl/rescan\`＋MJ:239 装配（右键 UI 半区 M4）` | `CR:10 \`POST /api/crawl/rescan\`＋MJ \`...createCrawlRoutes({ queue: crawlQueue, isManaged: (artistId) => repo.getFetchScope(artistId) != null })\` 装配（右键 UI 半区 M4）` | N1 |
| `:90`（§4-1） | `` `main.js:239→routes.js:23→queue.js:13→repository.js:172` `` | `MJ \`...createCrawlRoutes({ queue: crawlQueue, isManaged: (artistId) => repo.getFetchScope(artistId) != null })\`→routes.js:23→queue.js:13→repository.js:172` | N1 |
| `:101`（§5-4） | 同上（与 `:90` 同句） | 同上（同字面） | N1 |

反向约束遵守情况：未保留任何 `MJ:\d`（见 §2 第 1 条，0 命中）；`routes.js:23`/`queue.js:13`/`repository.js:172` 本批独占文件行号**未动**；§2 判定列、§4 计数（已实现 21 / 未实现 8 / 待依赖 1）、§5 条目**逐字未动**。字数变化 20913→21760 B 全部来自上述七处替换。

## §2 验证输出原文

```
== 1 MJ:[0-9] ==
(无输出, exit 1 → 0 命中)
== 2 createCrawlRoutes literal count ==
4
== 3 crawlStartup.register() count ==
3
== 4 main.js:[0-9] ==
(无输出, exit 1 → 0 命中)
== 5 main.js routes literal ==
240:  ...createCrawlRoutes({ queue: crawlQueue, isManaged: (artistId) => repo.getFetchScope(artistId) != null }),
== 6 main.js crawlStartup.register() ==
269:    ? qualifyPixivPorts(auth.accountUid).then(() => startupRefresh.startRound()).then(() => crawlStartup.register())
270:    : Promise.resolve(startupRefresh.startRound()).then(() => crawlStartup.register());
== 7 main.js register() body ==
212:  register() {
== 8 main.js diff vs HEAD ==
 src/server/main.js | 43 +++++++++++++++++++++++++++++++++++++++++--
 1 file changed, 41 insertions(+), 2 deletions(-)
== 9 status ==
22
```

真实命中数与期望值的两处出入（**未改期望值凑数，逐条说明成因**）：

- **第 2 条实测 4（期望 3）**：符号字面按派单 1.1 逐字抄写，未抄错。出现位置＝§1-B（`:35`）＋1.1-E（`:60`）＋1.1-F 两处（`:90`/`:101`）＝**4 行**；`grep -c` 按行计数。期望 3 疑为主控漏计 §1-B 一处——该处字面是派单 1.1-B 明文要求写入的，不能为凑 3 而删。
- **第 6 条实测 2 行（`:269`/`:270`，期望 1）**：启动链为三元表达式，两个分支各自以 `.then(() => crawlStartup.register())` 收尾——同一唯一注册调用位、同一语义（`main.js:268—270` 是唯一启动链），非字面抄错、非第二处注册点。614 锚点的「唯一开轮位」语义不受影响。

其余全部符合期望：`MJ:[0-9]` 0 命中、`main.js:[0-9]` 0 命中、`crawlStartup.register()` 报告内 3 命中（≥2，`:35`/`:49`/`:51`）、main.js 内 routes 字面 1 命中（`:240`）、`register() {` 1 命中（`:212`）、`git status --porcelain -uall -- src/ tests/` 22 行（与派单判据一致，本轮零增减）、main.js 本轮零改动（15497 B，与上轮整改后同值）。第 8 条 playwright 未跑：本单零代码改动，按派单 §2「可选，不改代码则沿用上轮 83 passed」。

## §3 修法形态说明

本单**不是「把 239 改成 240」**。一审 r3 实测：本轮 `main.js` 注释由 2 行变 3 行，全部 `MJ:` 裸行号锚点集体 +1（625 首跳引用 `main.js:239` 漂移为注释行）——裸行号锚点随任何注释增删漂移，改数字只能撑到下一次变动，属 `AGENTS.md` §3 所禁的后置修缮。依据 `ledger/BATCH_PLAN.md` §6.1 L223—225，跨批可变共享文件（`src/server/main.js`、`src/web/App.vue`）的锚点必须是唯一可 grep 的符号字面。改后示例：若 `main.js` 再增删任意行（如再 +5 行注释），`grep -c "createCrawlRoutes({ queue: crawlQueue"` 在 `main.js` 仍为 **1 命中**、`grep -n "register() {"` 仍为 **1 命中**（`:212`）——锚点随符号走、不随行号走；报告内三个符号字面（routes 装配行、`.then(() => crawlStartup.register())`、`crawlStartup.register()` 方法体）都可直接 grep 到唯一/确定性位置。单批独占文件（`crawl/*.js`）行号不受此限，保留原样。

## §4 五项逐条表态

1. **功能完整**：本单零代码改动（`src/`/`tests/` 未触碰），判定计数未变（已实现 21 / 未实现 8 / 待依赖 1），30 行判定列逐字未动；只把共享文件的定位方式由裸行号换成符号字面，不改变任何 seq 的证据本体。
2. **模块化**：未增删文件、未改依赖方向；`main.js` 零改动（diff --stat 与上轮一致），单文件体积机检前提不变（上轮 count=0，本单未新增任何文件）。
3. **禁止补丁套补丁**：改法落回锚点口径本身（符号字面），不是「改数字」式的后置修缮；未新建文件装修旧报告，七处就地逐字替换。
4. **禁止给不存在的东西加判定**：未新增任何判定/校验/导出；三个符号字面在 `main.js` 的实测命中（1/2/1）全部对应真实存在的代码，无虚指。
5. **必须留下良好的修改空间**：625 生产链这一事实只在 §2 行（`:60` 判定列引用同一字面）与 §4-1/§5-4 各出现一次且形式一致（同一符号字面 `...createCrawlRoutes({ queue: crawlQueue, … })`），同一事实未多处异形表示；缩写表一句口径声明统一约束全部 `MJ` 锚点，后续批注 main.js 不再需要联动改报告。

## §5 未做/存疑项

1. §2 第 2 条 `grep -c` 实测 4（期望 3）：成因已述（§1-B 亦含该字面，系派单明文要求）；如主控认定期望 3 的口径必须成立，需裁定 §1-B 是否改用缩略写法——本单未自行取舍，维持逐字执行派单文本。
2. §2 第 6 条 main.js 内 `crawlStartup.register()` 实测 2 行（期望 1）：三元两分支同址调用，成因已述；如需字面唯一，可由后续里程碑在分支外收敛为单次调用（属代码改动，非本单权限）。
3. 其余无。
