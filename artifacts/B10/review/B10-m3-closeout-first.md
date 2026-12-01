FIRST_REVIEW: FAIL/2

# B10 M3 收口一审（增量取证核对）

- 候选指纹：`FILE=1223 BYTES=87131 SHA=9a196e4840c19fb9402c370fcd0d9c4828ce0bb88608ba3e78ac0c06fe03967b`，与派单一致。
- 审核对象：`artifacts/B10/m3-closeout-build.md` A 节五行，`artifacts/B10/fill.json` 五条新填行。
- 结论：Y1、Y3 各有一条阻断，共 **FAIL/2**；Y2、Y4、Y5 无新增阻断，另记 3 条观察。
- 取证日志：`D:/tmp/b10-m3-closeout-84.tap`、`86.tap`、`502.tap`、`1079.tap`、`1105.tap`、`b10-m3-verify-batch-table.txt`、`b10-m3-closeout-contract.json`。

## Y1 证据可核

### 定向复跑

| seq | 报告所列用例 | 实际复跑 | 末行计数 |
|---|---|---|---|
| 84 | 12 个（integration 6、unit 3、e2e 3） | `node --test --test-concurrency=1 --test-reporter=tap tests/integration/settings/84-*.test.mjs tests/unit/web/84-*.test.mjs` | `# tests 31 / # pass 31 / # fail 0` |
| 86 | 1 个 | `node --test --test-concurrency=1 --test-reporter=tap tests/integration/settings/86-no-reset-all.test.mjs` | `# tests 3 / # pass 3 / # fail 0` |
| 502 | 4 个 | `node --test --test-concurrency=1 --test-reporter=tap tests/unit/web/502-*.test.mjs` | `# tests 4 / # pass 4 / # fail 0` |
| 1079 | 1 个 | `node --test --test-concurrency=1 --test-reporter=tap tests/integration/settings/1079-keep-and-forbidden.test.mjs` | `# tests 4 / # pass 4 / # fail 0` |
| 1105 | 3 个 | `node --test --test-concurrency=1 --test-reporter=tap tests/integration/lifecycle/1105-exit.test.mjs tests/integration/lifecycle/1105-exit-recovery.test.mjs tests/unit/web/1105-exit-confirm.test.mjs` | `# tests 19 / # pass 19 / # fail 0` |

仓内用例存在性另由 `node tools/export-contract.mjs --seqs 84,86,502,1079,1105 --out D:/tmp/b10-m3-closeout-contract.json` 复核，得到 `missing=0`；五行分别命中 12／1／4／1／3 个前缀用例文件。除下述 502 锚点外，84、86、1079、1105 的 `文件:行` 逐项实读，均指向报告所称符号或语句。

### F-01 · 502 的实现锚点写反（REVIEW.md §1.1）

施工报告 `artifacts/B10/m3-closeout-build.md:20` 写：

> `src/web/shell/settings-extension/DataSection.vue:4`（按钮）与 `:5`（唯一挂载 `DataManagementPage`）

实际源码：

```text
$ rg -n 'button|DataManagementPage|</div>' src/web/shell/settings-extension/DataSection.vue
3:    <button ref="entry" type="button" class="extension-button" @click="setDataManagementOpen(true)">打开备份、恢复与图库管理</button>
4:    <DataManagementPage v-if="open" @close="close" @keydown.native.esc.stop.prevent="close" />
5:  </div>
```

`:3` 才是按钮，`:4` 是唯一挂载，`:5` 是容器闭合标签。报告把 `:4`／`:5` 的语义写反，属“指令性错误的实现锚点”，不是可忽略的摘要偏差。502 的四条用例虽然实跑全绿，仍不能把该行判为证据可核。

**Y1 结论：FAIL/1。** 其余四行的引用行与用例名均可核；502 的锚点错误须改为 `DataSection.vue:3`（按钮）与 `:4`（挂载），或删除错误行号。

## Y2 义务匹配

权威原文逐条取自 `ledger/BATCH_PLAN.csv` 指向的原件：

| seq | 原件 | 行为核对 | 结论 |
|---|---|---|---|
| 84 | `G_CURRENT_EFFECTIVE_CLEAN.json:549` | 导出只含已存的 `TRANSFERABLE_KEYS`；未知键进入 `unsupported`，不写入；冲突项须显式 `overwrite`；格式或版本不符整包拒绝；31 条定向用例通过。与原文不相反。 | PASS |
| 86 | `G_CURRENT_EFFECTIVE_CLEAN.json:561` | `createSettingsRoutes` 与 `createTaskRoutes` 的端点表无 reset／restore-default；设置抽屉和扩展设置无整体恢复入口；3 条定向用例通过。 | PASS |
| 502 | `G_CURRENT_EFFECTIVE_CLEAN.json:4566` | 原件有四段：单一入口与四分区、既有备份/导入/迁移业务照旧、进入只读且不新增最终差异预览、沿用既有主题与动效。502 的 e2e 已验证打开零写、恢复仍走原 `/api/backup/restore`、四区可达；未发现相反行为。 | PASS（证据完整性见 W-01） |
| 1079 | `DOMAIN_LOCKED.json:1`（RUN-13） | G91 的侧栏多选、瀑布流不多选，以及 G93/禁扩项的全仓扫描由 4 条用例覆盖；G90／G92 分别由 84／86 同一轮实测。 | PASS |
| 1105 | `S_CURRENT.json:1`（S12） | 确认后才 POST；后端关闭 SSE、排空、停受控浏览器／日备／导入、关监听并在 `finish` 后退进程；19 条定向用例覆盖真实进程结束与不自动拉起。 | PASS |

**W-01（观察，不阻断）**：502 的 A 行只摘录原件第一段，未逐段列出第二至第四段的保留、权限和布局义务。现有 e2e 已覆盖“进入零写”和原恢复接口，未发现相反行为，因此不另判 Y2 FAIL；但若以“全义务段均有证据”作为收口口径，应把该行补成四段证据或明确引用既有业务用例。

## Y3 账目一致

### fill 行本身

`artifacts/B10/fill.json` 现有 19 行，状态分布为：

```text
$ node -e "const f=require('./artifacts/B10/fill.json'); const s={}; for(const v of Object.values(f.rows)) s[v.status]=(s[v.status]||0)+1; console.log(Object.keys(f.rows).length,s)"
19 { '已实现': 15, '待依赖': 4 }
```

五条新填行的 `id` 分别为 `G-CAND-90`、`G-CAND-92`、`G-CAND-523`、`RUN-13`、`S12`，与 `ledger/BATCH_PLAN.csv` 对齐；其 `loc` 与 `ev` 指向的文件、行和用例均存在。84 的 `loc` 是 A 行位置的子集，但四个落点均真实；502 的 `DataSection.vue:4` 是页面挂载行，作为“唯一落点”有效，不能据此把 A 行的按钮锚点错误洗掉。

### F-02 · `rule-table.md` 未随 fill 重新导出，校验器分布与 fill 不一致（REVIEW.md §1.1）

`artifacts/B10/rule-table.md:13`、`:14`、`:15`、`:29`、`:30` 的五条新行仍全部是 `（待填）`。`tools/verify-batch-table.mjs:24` 读取的是 `artifacts/B10/rule-table.md`，不是 `fill.json`，所以：

```text
$ node tools/verify-batch-table.mjs B10
PASS T1 行数 — 表 19 / 计划 19
PASS T2 seq 序列 — 19 条顺序一致
PASS T3 id/原件/条目
PASS T4 原文逐字
PASS T5 状态与证据
PASS T6 fill 键集合 — 19 键全部命中
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：已实现 10 / （待填） 5 / 待依赖 4
PASS BATCH-TABLE B10
```

末行虽然为 `PASS`，但分布是 **10／5／4**，不是派单要求的 **15／0／4**。这不是格式失败，而是账目来源没有同步：`fill.json` 已回填，`rule-table.md` 仍是施工前快照。按 Y3“末行须 PASS 且分布吻合”，该项 FAIL。

**Y3 结论：FAIL/1。** 修复方式应由主控执行既有导出器 `node tools/export-batch-table.mjs B10` 重新生成 `rule-table.md`，再复跑 `verify-batch-table`；不得手改原文列。该写入不属于本审核单允许范围，本轮未执行。

## Y4 纪律

- **未改 `src/`、`tests/`：属实。** `node D:/tmp/b05-fp.cjs` 当前输出仍为派单指纹 `FILE=1223 BYTES=87131 SHA=9a196e...3967b`。`git status --short -- src tests` 有 73 条 B10 M1—M3 的未提交改动，但这些文件的最新 mtime 为 `2026-11-28 20:05:16`，早于本单报告时间 `2026-11-29 00:14:09`；报告首尾指纹一致，未发现本单施工写入。
- **W-02（观察，不阻断）：越界写归属快照。** 报告 `artifacts/B10/m3-closeout-build.md:125` 自报 `export-contract` 默认路径写入 `artifacts/B05/m5/build/contract-snapshot.json`；`git status` 显示该文件为 `M`，mtime 为 `2026-11-29 00:13:44`，早于报告落盘。`git diff` 显示它把 B05 的 `seqNeed` 覆写为 B10 的 19 项，不是只追加。
  - 判 **WARNING**，不判 FAIL：它是工具生成的所有权索引，不是产品代码、测试或业务契约；本次 `src/`／`tests/` 指纹未变，且未改变当前 `fill.json` 的判定。按 `REVIEW.md` §1 的五类 FAIL，不构成产品、跨层契约、结构、补丁或运行缺陷；但确实违反“只允许写报告”的本单纪律，并覆写了既有 B05 证据文件，应由主控恢复到原路径或改写到临时路径，不能把该覆写当作证据。
  - 报告 `:8` 的“本单只新增本报告”与 `:125` 的自报越界写存在文字不一致；这也是上述 WARNING 的一部分。

## Y5 最高要求 2—5

### 2 模块化

- **依赖接口不依赖实现：PASS。** 本单相关的 `createPreferencePackage({db,prefs,priority})`、`createSettingsRoutes({priority,db,prefs})`、`createLifecycleRoutes(services,hooks)` 都是注入式工厂；UI 通过 HTTP 端点或组件导出面消费，未发现新增私有字段读取。`DataSection` 到 `DataManagementPage` 是组合根式的组件装配，不是业务规则复制。
- **单一职责：PASS。** 偏好包只承担“可迁移偏好的导入导出”；设置路由只装配来源优先级与偏好包；退出路由只承担退出协议；数据管理页只组合四类管理业务。移走偏好包问题，偏好包的导出、预览、应用一起失效；移走退出问题，退出路由、状态和确认流程一起失效。
- **组合优先于继承：PASS。** 对本轮相关文件执行 `rg -n '\bextends\b'`，输出 `NO_EXTENDS`。
- **状态纪律：有存量观察 W-03。** `src/server/lifecycle/routes.js:24` 有 `@state-holder exit-lock` 登记；`src/web/shell/exit-flow.js:7` 的 `Vue.observable` 没有代码内 `@state-holder`，临时归属快照的 `stateHolders` 也不含它。它已在 `ledger/legacy-audit.md:132` 登记，并在 `ledger/legacy-remediation-plan.md:158` §2.2 作为既有白名单列出；本单没有改动该文件。因此不把既有项重复计为本轮新增 FAIL，但按最高要求 2 的字面“代码内登记”仍是残留缺口，记为 **W-03（legacy）**，不能作为未来新增模块的豁免先例。
- **单文件上限：PASS。** 本轮引用文件均小于 20 KB；最大 `src/web/shell/SettingsDrawer.vue` 为 18,653 B。报告 B3 的 `CODE_COUNT=0` 与本次文件实测一致。

### 3 禁止补丁套补丁

本单没有新增产品代码或测试文件；未发现同一规则的第二实现、覆写链或兼容层。偏好包、退出协议和数据管理入口各只有一个权威落点。F-01 是报告锚点错误，不是代码新增了旁路。

### 4 禁止给不存在的东西加判定、校验

本轮相关端点均有生产调用方：偏好包路由经 `createRoutes` 装配，退出路由经组合根装配，数据管理入口有按钮和唯一挂载点。未发现无调用方的公开面、不可达分支或为本轮凑证据新增的校验。502 的错误行号属于报告文字，不是新增产品面。

### 5 必须留下良好的修改空间

代码面 PASS：本单未改源码，未把同一业务事实复制到新模块。账目面受 **F-02** 影响：`fill.json` 与 `rule-table.md` 现在是同一批状态的两份不同表示，必须通过重新导出收敛，不能手改其中一份。该问题与 F-02 同根因，不另立第三条阻断。

## 结论

- **F-01（Y1）**：502 报告锚点写反，`DataSection.vue:4` 是挂载而非按钮，`:5` 是闭合标签；须改为 `:3`／`:4` 后重新取证。
- **F-02（Y3）**：`fill.json` 为 15／4／0，但 `rule-table.md` 仍为 10／5／4，`verify-batch-table` 的 PASS 只证明格式；须重新导出规则表并复跑分布。
- **W-01**：502 义务段只摘第一段，保留义务的全段证据不足（行为未发现相反）。
- **W-02**：`export-contract` 默认路径覆写 B05 快照，属越界写；判 WARNING，须恢复或改用临时路径。
- **W-03**：`exit-flow.js:7` 的既有模块级状态未写代码内 `@state-holder`，属已登记 legacy 观察，不重复计本轮新增 FAIL。

B10_M3_CLOSEOUT_FIRST: PASS 3 / FAIL 2
