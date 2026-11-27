M3_PLAN_FIRST_REVIEW: FAIL/1 · INCREMENTAL

# B05 M3 施工方案 · 一审 r23（增量：v22 → v23）

- 对象：`artifacts/B05/m3-plan.md` v23 —— 445 行 / 70711 B / SHA-256 前 16 位 `fbd8c84ac051125d`（`sha256sum` 实测，与派单一致）
- 基线：v22 —— 445 行 / 70122 B / `4b9d6f919dce63ff`；上一轮 r22 结论 `FAIL/1`（B-1 作用域缺失、O-01 保留清单不全）
- 判据 = 项目最高要求（五项原文，见 §4 逐条表态）
- 范围：只判 r22 两项（B-1 可达性、是否引入新问题），不重判 v1—v22 已 PASS 的存量
- 只读：本轮未改 `src/`、`tests/`、`ledger/`、方案；报告写完后复验 SHA 仍为 `fbd8c84ac051125d`
- 仓库既有改动非本轮所为：`git status` 中 49 个已跟踪修改（含 `ledger/README.md` 16:32、`ledger/SCHEDULE.md`）与 161 个未跟踪文件均早于本报告（16:42），本轮只新增本报告一个文件

## §1 逐项判定

### 1.1 r22 B-1：收尾断言加路径作用域后是否可达 —— 形式闭合，效力未成立

| 子项 | 判定 | 证据 |
|---|---|---|
| 断言已带路径作用域 | 成立 | `m3-plan.md:150` 写作 `git grep -n "shell/AppBar" -- src tests tools` 0 命中 |
| 作用域后命令确实可达 | 成立 | 现状 `git grep -n "shell/AppBar" -- src tests tools` = 1 命中（`src/web/App.vue:49:import AppBar from './shell/AppBar.vue';`）；加排除 `':!src/web/App.vue'` 模拟删除 = 0 命中、退出码 1 |
| `artifacts/` 被明写不可改写 | 成立 | `:150` 写「证据只增不改」载体（§4.6）、「不得为凑 0 命中改写」；实测 `git grep -c "shell/AppBar" -- artifacts` 求和 = 40 处 / 29 文件，与方案「共 40 处」一致 |
| 与 §4.2 `App.vue` 行同口径 | 成立 | `:129`「挂载 `TopBar`（**删除 `AppBar` 引用与文件**，不并存）」；§8 `:439` 风险行同向 |
| **所选工具能否证成「无残留引用」** | **不成立** | `git grep` 默认只搜已跟踪文件；本仓 `src/tests/tools` 现有未入库文件 161 个（`src` 79 / `tests` 81 / `tools` 1），已跟踪仅 250 个 —— 断言对 39% 的代码树静默漏检。详见 §2 B-1 |

结论：r22 B-1 的「作用域缺失」已修（`artifacts/` 不再污染命中），但同一句断言的**证据效力**不成立，改判为新阻断 B-1。

### 1.2 是否引入新问题 —— 未引入（除 1.1 的效力缺口）

- 改动面最小：v22 → v23 行数不变（445），字节 +589；节图与 v22 完全一致（§1 L11 … §8 L435），§6 41 条 seq 行仍在 `:356—396`（实测 `grep -c '^| [0-9]'` = 41）。
- 无第二实现：删除面只在 §4.3 `:150` 给断言；§4.2 `:129` 只写「删除引用与文件」不重复断言；§8 `:439` 只写影响与迁移，不另立口径。
- 无对不存在之物的判定（B-1 范围之外）：保留清单 7 处实测全部存在 —— `theme.js:6/:9/:13`、`ConnectionBanner.vue:43`、`platform-accounts.spec.js:26`、`logs-domain.test.js:52/:82`；`VAppBar` 仍是 Vuetify 组件，`theme.js:9` import、`:13` 注册。
- r21 B-1 三处落点未回退：§5.2 `:238` 冻结范围、§6 `:366` seq 115 断言、§7.1 `:412—413` 两行 `depends` 均在原位，行号未漂移。
- 修订史 v23 段（`:7` 末）与正文 `:150` 同义，未夸大。

## §2 阻断

**B-1（`m3-plan.md:150`）收尾断言所选工具静默漏检 39% 代码树，不能证成「删除后无残留 `shell/AppBar` 引用」。**

- **事实一（工具语义）**：`git grep` 默认只搜已跟踪文件。本仓 `src/tests/tools` 已跟踪 250 个、未跟踪 161 个（`git status --porcelain --untracked-files=all` 逐目录计数：`src` 79、`tests` 81、`tools` 1）。断言对这 161 个文件完全不可见，其「0 命中」只覆盖 250 个已入库文件。
- **事实二（不是假想，方案自证）**：`:150` 的保留清单点名 `logs-domain.test.js:52/:82`，而该文件正是 161 个未入库文件之一。实测：
  - `grep -n "前端异常：TypeError at AppBar" tests/integration/logs/logs-domain.test.js` → `52:    ['ui', '前端异常：TypeError at AppBar'],`
  - `git grep -n "前端异常：TypeError at AppBar" -- tests` → 无输出、退出码 1
  - `git ls-files --error-unmatch tests/integration/logs/logs-domain.test.js` → `did not match any file(s) known to git`
  即方案一边禁止改这个文件「凑 0 命中」，一边选了一个永远看不到它的工具 —— 该条禁令在所选工具下没有观测对象，与「给不存在的东西加判定」同型。
- **事实三（修法已验证）**：`git grep --untracked -n "AppBar" -- src tests tools`（排除 `src/web/App.vue`、`src/web/shell/AppBar.vue`）恰好报出保留清单的全部 7 处：`ConnectionBanner.vue:43`、`theme.js:6`、`theme.js:9`、`theme.js:13`、`platform-accounts.spec.js:26`、`logs-domain.test.js:52`、`logs-domain.test.js:82`。这说明保留清单本就是按「看得见未入库文件」写的，只是命令漏了一个开关（本仓 git 2.56.0 支持 `--untracked`）。
- **影响**：按字面施工，删掉 `App.vue:49` 与文件后断言必然绿；但若某个未入库文件仍引用 `shell/AppBar`，断言照样绿 —— 残留引用要到运行期才炸，或干脆不炸（`<AppBar />` 在 Vue 2 只告警）。这是「可运行证据」失效，不是措辞问题；B04 新增的 `src/server/crawl/*`、`src/web/*` 等 79 个未入库源文件正落在漏检面内。
- **修法（择一，均为一句改动）**：
  - 甲：`git grep --untracked -n "shell/AppBar" -- src tests tools` 0 命中（实测可用，且仍排除 `artifacts/`）；
  - 乙：改用工作树检索 `grep -rn "shell/AppBar" src tests tools` 0 命中 —— 与本工程既有体积检查（`Get-ChildItem src,tests -Recurse`）同走工作树，不依赖提交状态；
  - 丙：保留现命令，但同句明写前置条件「断言前 `git add -A`」并给出验证方式。
  **推荐乙**（不依赖仓库状态、与项目其余机检同口径）；若坚持 `git grep`，用甲。
- **附带**：`artifacts/` 的 40 处仍须留在作用域外（`-- src tests tools` 已满足），不得因本修法改成全仓检索，也不得改写证据凑 0 命中。

## §3 观察

**O-01（`:150` 与 `:129`）断言射程只覆盖 import 路径字符串，未覆盖 `App.vue` 的另两个接触点。** `src/web/App.vue` 共 3 处 `AppBar`：`:3` `<AppBar />`、`:49` `import AppBar from './shell/AppBar.vue';`、`:63` `components` 注册。断言只匹配 `shell/AppBar` 字面，删掉 `:49` 与文件后即绿；此时 `:3`/`:63` 若残留，页面缺顶栏（Vue 2 只告警不报错）。§4.2 `:129` 已明写「删除 `AppBar` 引用与文件」，故不阻断；若要一条更紧的证据，可加 `git grep -n "AppBar" -- src/web/App.vue` 0 命中 —— 实测该文件 `VAppBar` 出现 0 次，裸词在此文件内安全。

**O-02（`:150`）** 「快照副本与历史报告共 40 处」实测 40 处 / 29 个文件（`git grep -c "shell/AppBar" -- artifacts` 求和），数字准确；无需改动。

**O-03（`:7` 修订史）** v23 段只写「加路径作用域」与「补 `platform-accounts.spec.js:26`」，未提及工具漏检问题；B-1 修好后建议同步一句（`--untracked` 或改 `grep -rn`），否则修订史与命令不一致。

## §4 五项逐条表态

1. **功能完整** —— **不成立**。v23 的收尾断言不能作为「删除面无残留」的可运行证据（§2 B-1）。其余不受影响：§6 41 条 seq 完整（`:356—396`），seq 115 的可运行断言在 `:366`，两行 `@B06` `depends` 在 `:412—413`，r21 B-1 的三处落点未回退。
2. **模块化** —— 成立。本轮为方案文本，无代码产出、无新增依赖；`-- src tests tools` 不改分层；20 KB 约束与本次改动无关（无文件产出）。
3. **禁止补丁套补丁** —— 成立。删除面仍是一条权威路径（删文件 + 删引用），`:150` 末句明写「不采用薄包装，避免同一事实两处」，未新增兼容层。
4. **禁止给不存在的东西加判定** —— **基本成立，但 B-1 暴露同型风险**：`:150` 对 `logs-domain.test.js:52/:82` 的禁令在所选工具下没有观测对象（§2 事实二）；清单其余 5 处均有实测命中，不是空判定。
5. **必须留下良好的修改空间** —— 成立。v22 → v23 为单句改写（+589 B / 0 行漂移），未改结构、未重复表示；修 B-1 只需加一个开关或换一条命令，不牵动其它节。

