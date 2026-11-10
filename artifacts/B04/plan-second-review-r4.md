当前文件系统权限仅允许读取，未能写入 `D:/tmp/b04planSR4-last.md`。以下为完整报告；未修改仓库文件。

**① 结论速览**

本轮结论：**FAIL/1**。**B04S-E10 部分改净，但双状态门控仍未改净。**

节点身份与代理入口、出口 IP 已分开，235 的未知态和237 的摘要门控已修正；但 §8.6 L612 仍允许仅凭选口决定显示“路由已切换”，并把关联端口的成功请求提升为“新节点请求已验证”。

| 核查项 | 本轮独立认定 |
|---|---|
| 候选及三份判据源 | 字节数、完整 SHA-256 均匹配，结束复核未变 |
| E10 节点身份门控 | 改净 |
| E10 切换双状态门控 | **未改净** |
| E01 其余、E04、E05、E07 | 抽查无回退 |
| N10／N11／N12 | 指定措辞整改均已落地 |
| 覆盖、里程碑、清单、九锚 | 全部通过 |
| 守恒三件套、四支校验器 | 全部通过 |
| 与 r3 相比新增独立问题 | 无；残留问题继续归入 E10，不重复计数 |

本报告审核施工方案，不构成 B04 批次收口。

**② E10 与不得回退项实产**

已逐字读取上轮二审报告，实测为：

```text
9191 B
970df99ddf29f52fc0b22d29c09711eb472b8599bed34e704440fbf31c1a4291
```

本轮规则核对直接读取 `02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json` 的 index 235／236／237，并逐项核对 `fill.json` 对应 plan；接口核对直接读取当前源码。

| 条目 | 原件要求与候选核对 |
|---|---|
| 235／G-CAND-247 | 原文禁止把“端口号7912误当当前上游节点”。L600、L603、L610—611 已明确端口只是代理入口，`node_ref` 仅来自节点映射证据。无映射显示未知；IP 已验证且新鲜也不得进入已知／最后已知分支。**此部分改净。** |
| 236／G-CAND-248 | 原文要求路由生效有可靠映射／切换结果证据，请求验证须可靠关联到新节点。L612 仍有两处事实提升，详见 E10。**未闭合。** |
| 237／G-CAND-249 | L613 已写明：无映射显示“切换结果未知/切换中”，不得凭计划目的地或端口号显示 C；独立验证列不得省略；早期失败进入倒序展开历史。**此部分改净，但独立验证列仍受236错误门控影响。** |

全文残留扫描结果：

- 未发现继续正向宣称“端口即上游节点”的表述；相关字面均用于禁止或否定。
- P8 已明确节点身份无事实源、本机端口另列。
- §14.1 未要求新增池读取面；§17 未重新引入池快照前提。
- **L612 仍保留“只有切换决定/选口、尚无后续请求 → 路由已切换”的正向分支。**

源码实读及内存实跑：

```text
returnedSurface=setQualification,setExitMapping,exitSharedWithOtherAccount,
markRateLimited,acquire,switchPort,run

unknownIsolation=null
qualification={"qualified":false,"failedItems":["isolation"]}

switchSelectionOnly={"allowed":true,"next":7912,"alternatesUsed":0}
429={"allowed":false,"reason":"rate_limit_cooldown_gm196"}
```

[port-pool.js:259](<D:/program files/tools/codeg-YDP/src/server/platform/port-pool.js:259>) 的 `switchPort` 只选择备用口；真正请求发生在 `run()` 后续调用 `fn` 时。`http-get.js:23` 使用的是本机代理入口 `http://127.0.0.1:${egress.port}`，没有提供上游节点映射。

源码内容扫描结果：

```text
node_ref：0 命中
nodeId|nodeName|upstream：0 命中
setExitMapping(：1 命中，仅定义
```

不因缺少节点事实源本身判阻断；原件允许如实显示未知。

不得回退项核对如下：

| 项目 | 独立核查结果 |
|---|---|
| E01 其余 | L604 保留 `setExitMapping(port, exitIP)`，与源码二参数、单键语义一致；L602 明确将 `crawl/port-observer.js` 加入 `EGRESS_WHITELIST`。守卫源码确实检查 import 方。无新池读取面、无第二套资格判定。 |
| E04 | P5 覆盖登记数据源所含全部有标准读音汉字，以实测清单为证据；P7 保留不枚举组合、无上限、无降级的序列匹配及大组合非主读音反例。§8.9 区分无标准读音与数据缺口。 |
| E05 | 精确数字路由＋`Number`、无 `encodeURIComponent`，四条断言齐全；与源码 review 路由同构。 |
| E07 | 保留逐对串行＋完成回执、复用读取配对记录、第二次计算调用为0；§10.4 三段分开判，本体未交付不得凭编排改判。 |
| N10 | 端点表已改为既有事实与观测聚合，不再写池快照接口。 |
| N11 | 已删除两处冲突量级，体量统一回指实测口径。 |
| N12 | 已明确画师行菜单为新建；源码扫描仅在 `SourceButtons.vue:25` 命中 `contextmenu`。 |

方案路由表达式内存实跑：

```text
/dashboard/task/123         → dashboard，taskId=123
/dashboard/task/123/extra   → home
/dashboard/task/123?x=1     → home
/dashboard/task/abc         → home
/dashboard/task/%ZZ         → home，无异常
```

依赖点另核 `BATCH_PLAN.csv`：674／683／686 属 B05，747／748／749 属 B06，与相关登记一致。

**③ 回归与守恒**

四份文件起止两次实测一致：

| 文件 | 字节数 | 完整 SHA-256 |
|---|---:|---|
| construction-plan.md | 90323 | `83a4dfd129ab24c152431abc08d926319b5ab93385841a178c60c9aacb01b182` |
| fill.json | 222563 | `603c7d1c06cdc92d18d05a3aec9b97d66aabdb976ff754a7f1710eb60e5cd151` |
| rule-table.md | 776043 | `5dc3cf6fd1266d810e50d707c915748907fca48370e00330215d6d956620b20d` |
| CSV 工作副本 | 280299 | `a589ce6abdd00e3c3024766cab1fcd5e7e95e639216c175920a3bd527052e1c4` |

使用只读 `python -B -` 解析表格、范围并扫描文件内容，独立计算结果：

```text
fill=315  rule-table=315  §7=315  unique=315
order-equal=True  ids-equal=True  duplicates=[]

M1 30/30   M2 17/17   M3 56/56
M4 86/86   M5 121/121 M6 5/5
overlaps=[]
union=315  equals-fill=True
seq210 owners=[M2]

七子项：271/26/5/4/4/3/2
七子项并集＝fill
```

十项 SUP 与 `SCHEDULE.md` 的 @B04 集合相等、无重复：

```text
SUP-03/04/05/07/08/09/10/12/14/15
```

B04-R1…R6、P1…P11 均齐全。315 条账目仍全部为“未实现”，无状态预支。§9、§10.4、§15 的逐 M 回填口径与 `ledger/README.md:92` 一致。

九锚使用全源码内容扫描，包含 untracked；每项均为**1行、1次出现，且命中文件正确**：

| 字面 | 命中位置 |
|---|---|
| `qualifyPixivPorts(auth.accountUid).then(() => startupRefresh.startRound())` | server/main.js:230 |
| `export const PANEL_CHANGED = 'panel-changed';` | server/artist-panel/stream.js:8 |
| `export const REVIEW_CHANGED = 'review-changed';` | server/artist-panel/stream.js:11 |
| `<SourceButtons v-else :accounts="accounts" :refresh="refresh" />` | web/App.vue:11 |
| `if (h === '/platform') return { page: 'platform' };` | web/shell/routes.js:9 |
| `const TARGETS = {` | web/shell/routes.js:25 |
| `const hits = new Set(searchArtists(repo, needle).map((hit) => hit.artistId));` | server/artist-panel/query.js:69 |
| `new Vue({` | web/main.js:17 |
| `createPanelRoutes({ repo, health: health.repo, stream, societies })` | server/main.js:202 |

守恒起止复核一致：

```text
src/**＋tests/**：202 文件
git status --short -- src/ tests/：96 行
' M'=32，'??'=64
最新 mtime：2026-11-10 05:59:35.142025
对应文件：src/web/main.js
```

按本轮指定三件套，守恒通过；未使用跨席位聚合哈希。

**④ 机检**

| 实跑命令 | 末行 |
|---|---|
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B04` | `PASS BATCH-TABLE B04` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=542` |

四项退出码均为0。机检通过不消除 E10 的规则语义冲突。

**⑤ 五项逐条认定**

| 最高要求 | 认定 |
|---|---|
| 功能完整 | **不成立**：236 的证据门控仍与原件冲突，不能形成正确施工与验收断言。 |
| 模块化 | 方案层成立：分层、依赖方向、领域测试与唯一写者保持明确。 |
| 禁止补丁套补丁 | 方案层成立：未新增池读取面、第二套资格判定或跨批本体复制。 |
| 禁止给不存在的东西加判定、校验 | **不成立**：仅选口仍被提升为切换生效，端口关联仍被提升为节点验证。 |
| 必须留下良好的修改空间 | **尚未完全成立**：L612 对同一切换事实保留相反门槛，施工方无法依据单一口径实现；计入同一 E10。 |

**⑥ 问题清单**

**B04S-E10｜未改净：双状态展示仍将选口／端口请求事实提升为切换生效／节点验证事实。**

位置：[construction-plan.md:612](<D:/program files/tools/codeg-YDP/artifacts/B04/construction-plan.md:612>)。

**Why**

第一处，同一行先规定：

> 「路由已切换」＝切换决定之后首个真实请求的观测记录

随后又规定：

> 只有切换决定/选口、尚无后续请求 → 「路由已切换 · 新节点请求待验证」

后一分支直接绕过前一门槛。当前源码 `switchPort` 只有选口结果，没有执行切换，也没有产生后续请求证据。因此这不是可放过的叙述精度问题，而是明确可施工的错误分支。

第二处：

> 「新节点请求已验证」＝该请求真实成功且可关联到该口

原件236要求能可靠关联到**新节点B**。成功请求关联到本机端口，只能证明该入口发生了请求；在没有上游映射时，不能证明请求来自目标节点。末句“不得出现节点名”仅约束名称，不能使“新节点已验证”这一结论成立。

按候选文字推演的两个反例：

| 输入事实 | 候选允许输出 | 应有结果 |
|---|---|---|
| 仅选中7913，无后续请求、无可靠切换结果证据 | 路由已切换 | 切换结果未知／切换中 |
| 经7913请求成功，但无上游节点映射 | 新节点请求已验证 | 如实显示入口请求结果；节点验证未知 |

以上是方案分支推演，未冒充尚未施工的 UI 运行结果。

**How to apply**

在现有 §8.6 观测与展示职责内统一门控：

- 仅有决定／选口时，不得显示路由已经生效。
- 只有可靠路由生效证据、尚无可关联新节点请求时，才允许“路由已切换·新节点请求待验证”。
- 只有端口请求事实、没有节点关联证据时，展示代理入口及请求结果，节点验证保持未知。
- 保留已修正的235未知态、237摘要及独立验证列，并加入上述两个反例断言。

无需新增探测、节点读取链或池公开面。与 r3 相比，节点身份部分已修正；本轮残留继续计为 **E10 一项阻断**，无独立新增阻断或非阻断编号。

**⑦ 本席没验证到的点**

- 未执行尚未施工的 B04 功能、浏览器视觉、性能或真实平台网络验收。
- 未验证未来拼音数据实产覆盖率、序列匹配实现及跨批完成回执。
- 本轮针对整改与指定回归独立复核，未重新逐条人工审核全部315条义务。
- 未判定 B04 批次收口；勾选表最终实现位置、实际证据、状态仍须施工后逐行验收。
- 受只读权限限制，报告未落到指定临时文件；完整报告已在本答复交付。

FINAL: FAIL/1