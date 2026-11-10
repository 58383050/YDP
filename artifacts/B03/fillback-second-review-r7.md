FAIL / 2 项阻断（r6 原点名的两处定位已修正；同类漏改及 CSV 证据冲突仍存在）

## §0 候选哈希核对结果

四项均与送审值一致；审核结束时再次计算，字节未变。

| 文件 | 实算 SHA256 | 字节 | 结果 |
|---|---|---:|---|
| `artifacts/B03/fill.json` | `8ba5d6019b1f0c97126ebc1810a2032a1bf6b4c991711703d3e3d246521d378f` | 260818 | 一致 |
| `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` | `4b072ea2c16cd917f12af0fa73bafc42c141ee25660c3fd14e1ca9d7f08f1f1e` | 228816 | 一致 |
| `artifacts/B03/rule-table.md` | `96bc788c1e4a986a2cfa3e38d1ebfe9aaef35a6793a400b54f6eab3a759d338c` | 430547 | 一致 |
| `artifacts/B03/fillback-196-classification.csv` | `39a0b75794c278b208995f02e1ea8699c28c6ac35b9a84c1b1da7c78d72bd866` | 94526 | 一致 |

独立统计：196 行，已实现 41、待依赖 21、未实现 134。

## §1 r6 唯一阻断的闭合判定

已全文重读 `fillback-second-review-r6.md`，并对照 r11 报告及实际源码。

| 文件:行 | 实际内容 | r11 写法 | 判定 |
|---|---|---|---|
| `src/server/identity/routes.js:24` | selection 路由的 `method: 'POST'` | 不再作为 seq10 的确认 handler | 原错误已移除 |
| `src/server/identity/routes.js:31` | `handler: ({ params }) => confirmCandidate(repo, requireId(params))` | seq10 指向 `:31` | 正确 |
| `src/server/identity/binding.js:169` | `export function confirmCandidate(...)` | seq10 的领域承载入口 | 正确 |
| `src/server/account-health/human-actions.js:10` | `if (record.state === 'disabled') return { noop: 'already_disabled' };` | seq161 指向 `:10` | 正确 |
| `src/server/account-health/human-actions.js:12` | 新停用状态的 `...record` 展开 | 不再作为重复停用拦截点 | 原错误已移除 |
| `src/server/account-health/routes.js:39` | 调用 `commitAction(...)` | seq161 的生产调用方 | 正确 |

归类表 seq10、161 的 `carrier_expect` 分别改为 `confirmCandidate(`、`already_disabled`，均与主定位行对应。

seq161 的 `ev` 指向 `tests/unit/account-health/human-actions.test.js:72`，该行确为“已停用不可重复提交、不重置停用时刻与计划”的测试声明。

最小性另作字节验证：在内存中仅撤销 fill 的三处替换，得到 SHA256：

```text
7209c09a040a2a5da38aad3786e9bb36d5bf5ffcebfc61f938a18057b6a3e558
```

与 r10 候选完全一致。因此 fill 的其他字段，包括 `status/depends/plan/ev/notes`，没有随此次修改改变。

**裁定：两处原点名位置闭合；同类问题未穷尽，见 §2、§8。**

## §2 同类扫描 9 处的逐处判定

“9 处”按报告列举的文件命中位置计数；其中 4 处修改、5 处保留。报告末尾写“其余 4 处保留”属于计数笔误。

| # | 位置 | seq | 独立核验 | 是否漏改 |
|---:|---|---:|---|---|
| 1 | `fill.json:17` | 10 | 确认 handler 已改 `routes.js:31`，入口枚举同步 | 否 |
| 2 | `fill.json:48` | 45 | `identity/routes.js:24–56` 实际仅覆盖前五个端点；DELETE 在 `:59–61`、GET 在 `:64–66` | “七端点”范围表述漏改 |
| 3 | `fill.json:71` | 63 | 同样把 `:24–56` 称为七端点枚举；并非完整路由表 | 同上 |
| 4 | `fill.json:167` | 144 | `account-health/routes.js:24` 实为 `const now = ...`，不是处置端点或 handler | **是，阻断** |
| 5 | `fill.json:293` | 161 | 重复停用拦截已改 `human-actions.js:10` | 否 |
| 6 | 归类表第 3 行 | 10 | `carrier` 与新定位一致，expect 对应调用符号 | 否 |
| 7 | 归类表第 7 行 | 45 | 复制了不完整的“七端点”区间 | 同 #2 |
| 8 | 归类表第 24 行 | 144 | 保留 `account-health/routes.js:24`，expect 甚至以 `Date.now(` 接受时钟函数 | **是，阻断** |
| 9 | 归类表第 41 行 | 161 | `carrier` 与 `already_disabled` 分支一致 | 否 |

seq144 的实际处置链是：

```text
account-health/routes.js:29  /api/accounts/:id/action
                         :30 handler
                         :39 commitAction(...)
→ human-actions.js:39 commitAction
```

“不同文件不同域”只能说明它不是 seq10 的错误，不能证明该定位自身正确。报告以此保留，遗漏了同类语义检查。

seq45、63 的区间问题列观察项：本次另外读完 `routes.js:21–69`，七个实际端点均未提供所述根目录打开或风险提醒功能，故没有据此推翻两条的缺席结论。

## §3 抽查 8 行

覆盖已实现 4、待依赖 2、未实现 2。测试证据核的是文件、行号与用例声明存在性，本轮未运行 Playwright。

| seq | 状态 | 源码核验结论 | ev 可回查性 | 问题 |
|---:|---|---|---|---|
| 10 | 待依赖 | `routes.js:31→binding.js:169`、`:45→binding.js:84` 均正确；`depends=["B02"]`，URL 依赖明确 | ev 保留 URL 半边未交付及三列登记 | fill 正确；验收 CSV 仍残留旧 `:24`，见 B-1 |
| 144 | 待依赖 | `SourceButtons.vue:76` 为组件定义；`App.vue:9` 实为平台 `AccountPanel`，SourceButtons 在 `:10`；health 路由 `:24` 是时钟函数 | E2E `account-buttons-interaction.spec.js:63` 的用例声明存在；明确主页仍不可跳转 | **两处 loc 错位；depends B02/B12 合法** |
| 11 | 已实现 | `001_identity.sql:2` 为 artist 表定义；符合字段清单核验入口 | `schema-negative.test.js:43` 用例名存在 | 无 |
| 146 | 已实现 | `routes.js:39→human-actions.js:39/:16→initialPlan:40→stageIntervalMs:18` 成立 | `probe-plan.test.js:29` 用例名存在，ev 明写乙生产链 | fill 无本轮问题；CSV 豁免表述冲突，见 B-2 |
| 161 | 已实现 | `human-actions.js:10` 正是重复停用提前返回分支 | `human-actions.test.js:72` 用例名存在 | 原定位问题闭合 |
| 537 | 已实现 | `identity/routes.js:45→binding.js:84` 为实际写绑定入口，人工优先由同一实现处理 | `binding.test.js:22` 用例名存在 | 无 |
| 169 | 未实现 | `probe-plan.js:103` 为冷却判断；runner 的规格链不等于调度接线，状态未冒记完成 | `human-actions.test.js:144` 用例名存在，ev 明确规格层 | 无 depends，符合未实现登记 |
| 560 | 未实现 | `probe-plan.js:13` 为周期常量；`probe-runner.js:100/:116/:122` 只检查并返回决策 | `runner-core.test.js:159` 用例声明存在；ev 明记无调度及落库闭环 | 无 depends，未以局部实现充数 |

抽查 8 行，发现 **1 行 fill 定位不成立（144）**；另发现验收 CSV 的定位和说明未与当前账目同步。

## §4 判定分支 D 抽样 3 行

沿用上轮裁决：不要求机械复制固定分支标签，要求证据能辨认其分支。

| seq | 分支 | ev 与实际依据 | 结果 |
|---:|---|---|---|
| 11 | 甲 | ev 测试名明确“无独立私人备注可写字段、无旁路写入与入口”，loc 指向 schema | 可辨认甲，不因缺固定标签阻断 |
| 146 | 乙 | ev 明写“(乙) 生产链”；实际处置路由调用 `commitAction→decideAction→initialPlan→stageIntervalMs` | 成立 |
| 537 | 乙 | ev 为人工绑定优先仲裁测试；实际入口 `routes.js:45→writeBinding:84` | 可辨认乙，存在生产调用链 |

**未重开 D、待依赖三条件或跨批三列口径。§8 的 CSV 问题是仍写着已被该口径否定的豁免理由，并非修改判据。**

## §5 CSV↔fill 一致性

全量状态核算：

| 项目 | 实算 |
|---|---:|
| CSV 行数／每行列数 | 556／10 |
| B03 已实现 G 行应勾 | 24 |
| 对应实际已勾 G 行 | 24 |
| 多勾／少勾 | 0／0 |
| 已勾后发 | 2 |
| 总勾选 | 26 |

10 行已勾抽样：

| seq | G ID | fill | CSV |
|---:|---|---|---|
| 11 | G-CAND-15 | 已实现 | 已实现/已验收 |
| 12 | G-CAND-16 | 已实现 | 已实现/已验收 |
| 56 | G-CAND-61 | 已实现 | 已实现/已验收 |
| 58 | G-CAND-63 | 已实现 | 已实现/已验收 |
| 67 | G-CAND-73 | 已实现 | 已实现/已验收 |
| 146 | G-CAND-153 | 已实现 | 已实现/已验收 |
| 147 | G-CAND-154 | 已实现 | 已实现/已验收 |
| 154 | G-CAND-161 | 已实现 | 已实现/已验收 |
| 161 | G-CAND-168 | 已实现 | 已实现/已验收 |
| 162 | G-CAND-169 | 已实现 | 已实现/已验收 |

以上 10 行实现位置、实际证据均非空。

反向 5 行抽样：

| seq | G ID | fill | CSV 是否勾满 |
|---:|---|---|---|
| 10 | G-CAND-14 | 待依赖 | 否 |
| 144 | G-CAND-151 | 待依赖 | 否 |
| 158 | G-CAND-165 | 未实现 | 否 |
| 166 | G-CAND-174 | 待依赖 | 否 |
| 169 | G-CAND-177 | 未实现 | 否 |

**状态勾选通过不代表证据文字同步。** 本次实际读到：

- CSV 第 11 行仍写 seq10 的 `identity/routes.js:24/:45`。
- 第 145 行实际证据仍声称“fill.json 对应 seq status=未实现”，当前实际为待依赖。
- 第 147、148 行仍写“调度器为原文显式排除……按原文不做即满足”，与当前 fill 和 §6.1 D 明确冲突。

后两类计入 B-2。

## §6 派生表机械一致性

导出器固定写 `rule-table.md`，因此没有直接执行其磁盘写入路径，也没有备份、覆盖或还原文件。

本次实际执行现有导出器代码，以内存中的 `writeFileSync` 接收输出、`mkdirSync` 空操作，其余读取仍使用真实文件。结果：

```text
EXPORT_MEMORY_EQUAL true bytes 430547
```

即当前导出器生成结果与 `rule-table.md` **逐字节一致**。

另核归类表 196 行的 seq、id、status，与 fill 差异 0；待依赖缺 depends、非待依赖误带 depends、依赖 B03 自身，均为 0。

**机械一致不豁免语义错误：seq144 的错误定位已同步进入派生表。**

## §7 四支机检原始末行

四项均为本席实跑，退出码均 0。

```text
node tools/verify-batch-table.mjs B03
PASS BATCH-TABLE B03

node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

node tools/verify-batch-plan.mjs
PASS V1–V7

node tools/verify-readers.mjs
PASS ZERO-READER keys=519
```

`verify-readers` 实测 ZERO_READER 0、TEST_ONLY 93。TEST_ONLY 是工具列出的信息项，不能写成失败；路径归属如下。行号组合逐一对应原始命中，同路径合并展示。

| 归属 | 文件路径及命中行 |
|---|---|
| B03 既有账号健康代码，非本轮账目改动 | `src/server/account-health/human-actions.js:19/:34`；`probe-plan.js:39/:41/:43/:66/:68/:86/:89/:95/:97`；`probe-runner.js:125`；`repository.js:148/:156`；`routes.js:13` |
| B03 既有画师读取面，非本轮账目改动 | `src/server/artist-panel/query.js:61/:74`；`stream.js:31` |
| M4 | `src/server/attribution/ownership.js:79/:95/:115/:119/:121/:169/:193`；`repository.js:72` |
| B03 既有身份代码，非本轮账目改动 | `src/server/identity/binding.js:160/:163`；`repository.js:41/:156/:212/:231/:368` |
| M4 社团面 | `src/server/identity/societies.js:95/:96/:97` |
| B03 既有库代码，非本轮账目改动 | `src/server/library/naming.js:42`；`removal.js:36`；`renamer.js:379/:380/:381/:383`；`repair.js:45`；`repository.js:90` |
| B02 | `src/server/platform/accounts/login.js:316` |
| B02 | `src/server/platform/adapters/danbooru.js:24/:43`；`pixiv.js:32/:41/:56`；`registry.js:145`；`yandere.js:31/:54/:61` |
| B02 | `src/server/platform/network-health.js:24/:32/:34`；`port-pool.js:244`；`priority.js:92` |
| B02 | `src/server/platform/works/availability.js:60/:61/:62/:63/:64/:65`；`backfill.js:29`；`metadata.js:57`；`versions.js:43` |

没有将既有 B03 代码的 TEST_ONLY 冒称为 B02 并发噪声，也没有据此重开已审代码任务。本轮未跑 `node --test`，无新增测试失败归因。

## §8 阻断清单

### B-1：同类承载定位漏改

| 文件:行 | 问题 | 必须怎么改 |
|---|---|---|
| `fill.json:167`，seq144 | `account-health/routes.js:24` 是时钟函数；`App.vue:9` 是 AccountPanel，均不是所声称的处置端点／SourceButtons 挂载 | 分别定位实际 handler／调用点 `routes.js:30/:39`、`App.vue:10` |
| 归类表第 24 行，seq144 | carrier 复制错误；以 `Date.now(` 接受错误业务定位 | 同步真实承载，expect 对应 handler 或 `commitAction`，不能以时钟函数证明处置入口 |
| 验收 CSV 第 11 行，seq10 | 仍将 `identity/routes.js:24` 写入确认／入库链；r11 只修 fill 和分类，权威勾选表残留原错 | 确认入口改为 `:31`，保持与实际源码一致 |
| 验收 CSV 第 145 行，seq144 | 仍有 `routes.js:24`，并以 `SourceButtons.vue:75` 空行、`App.vue:9` 平台面作为局部交付定位 | 使用真实组件和处置链定位；重生成 rule-table |

可复跑定位：

```powershell
rg -n "处置端点|挂载 src/web/App.vue|identity/routes.js:24/:45|routes.js:24" artifacts/B03/fill.json artifacts/B03/fillback-196-classification.csv artifacts/acceptance
rg -n "const now|handler:|commitAction" src/server/account-health/routes.js
rg -n "AccountPanel|SourceButtons" src/web/App.vue
```

本项不要求改产品代码或降低状态，要求账目正确指向其实际承载。

### B-2：权威勾选表残留与当前判定相反的说明

| 文件:行 | 问题 | 必须怎么改 |
|---|---|---|
| 验收 CSV 第 145 行，seq144 | 实际证据写“fill.json 对应 seq status=未实现”，当前 fill 为待依赖 | 写清历史改判与当前状态，或去除失效的当前值断言 |
| 验收 CSV 第 147、148 行，seq146/147 | 实现位置仍写“调度器为原文显式排除……按原文不做即满足” | 按已确定的 D 口径写实际生产承载；删除注记豁免理由，不改变当前已实现状态 |

可复跑定位：

```powershell
rg -n "fill.json 对应 seq status=未实现|调度器为原文显式排除|按原文不做即满足" artifacts/acceptance
rg -n "既不豁免|写作当时的实施状态注记" ledger/BATCH_PLAN.md
```

这不是要求另造一份判定，而是清除权威勾选表里已经失效、且与当前依据相反的判定。CSV 本轮未改不能成为保留错误的理由。

## §9 观察项

1. **七端点枚举区间不完整。** seq45、63 及 seq45 分类载体把 `identity/routes.js:24–56` 称为七端点。完整路由至 `:66`，函数结束在 `:69`。本席补读七个端点未发现被禁止的功能，暂不阻断缺席结论；下轮应修正区间和对应枚举。
2. **整改报告保留数笔误。** 表内 4 改、5 保留，末尾却写“其余 4 处保留”，应更正。
3. **分支标签维持上轮裁决。** 不要求为 37 条 ev 机械复制甲／乙标签；继续接受证据语义与同 seq 回查链。标签不能替代真实承载。
4. **TEST_ONLY 不等于 ZERO_READER。** 本次 93 项已逐路径归属；工具末行 PASS。未以此引入账目之外的整改范围。

## §10 结论边界

本轮只读，未修改文件、安装依赖或运行 Playwright；派生验证没有执行磁盘写入。

五项表态：

1. **功能完整：本轮账目审核未通过。** 196 行覆盖、状态计数及勾选数量一致，但部分实现定位及权威矩阵说明仍不能如实回查。24 个 G 行加 2 个后发已勾，不代表 B03 全批勾满。
2. **模块化：未发现此次账目修改新增违反。** 抽样生产入口与领域函数分层成立；本轮未取得全套运行测试通过证据。
3. **禁止补丁套补丁：未发现此次修改新增违反。** 需要修正现有账目并重生成派生表，无须新增旁路或修改业务实现。
4. **禁止给不存在的东西加判定：仍未满足承载核验要求。** seq144 用时钟函数作为处置入口证据，属于实际承载与判定不符，不能由字面命中放行。
5. **修改空间：仍有冲突表示。** fill、分类和验收 CSV 的失效定位／判定说明未同步清除；应修正权威记录及机械派生，不增加重复标签维护点。

**最终结论：FAIL / 2 项阻断。r6 两处原点名定位已闭合，但同类漏改与验收 CSV 的冲突说明尚未闭合。**