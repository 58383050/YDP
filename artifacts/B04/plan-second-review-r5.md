**本轮结论：PASS/0，E10 关闭。**

当前会话文件系统权限仅允许读取，未写入 `D:/tmp/b04planSR5-last.md`；以下为完整报告。仓库文件未修改。

**① 结论速览**

| 核查项 | 本轮独立认定 |
|---|---|
| 候选及三份判据源 | 字节数、完整 SHA-256 全部匹配，结束复核未变 |
| E10 | **关闭**：仅选口不再冒充切换生效，入口请求成功不再冒充节点验证 |
| L0—L3及兜底 | 有效证据组合无重叠、无空白 |
| 两条新增反例 | 均明确落 integration，与既有 `evidence/m3-node.txt` 同源 |
| 不得回退项 | 指定抽查项均保留 |
| 覆盖、里程碑、清单、九锚 | 全部通过 |
| 守恒及四支校验器 | 全部通过 |
| 与 r4 相比新发现问题 | 无新增方案阻断或非阻断问题 |

本结论限于施工方案审核，**不构成 B04 批次收口或功能已实现认定**。

候选实测：

```text
91527 B
d336f6ae36159ab5d0ee14bdb35fe34ccb02f44692706700a4921e3938c4431b
```

定位口径说明：

- `splitlines()` 为821行；`split('\n')` 为822段，包含末尾空分段。候选字节、哈希准确。
- 派单中的 `src/server/crawl/http-get.js` 不存在，实际读取的是 `src/server/platform/http-get.js:23`。
- 上轮归档报告实测11359 B，SHA-256 为 `b011e843021c7cb45a19713812f202a795f331e3dd32fdee795d2b7884920b90`；派单记11360 B。已全文读取，此归档描述差异不影响本候选身份。

**② E10 闭合依据与不得回退项**

本轮直接读取 `02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json` index 235／236／237，并核对 `fill.json` 对应 plan。未以整改说明或一审结论代替判据。

原件要求的关键区别仍是：

- 235：可靠节点映射才可展示节点身份，端口号不能充当上游节点。
- 236：切换生效、节点请求验证、访问恢复分别依据真实证据；不能跨端口／节点冒用。
- 237：摘要只展示最后可信结果，缺少路由或节点证据显示未知，独立验证状态不得省略。

**L0—L3互斥与覆盖**

将候选条件按其文字展开，L2／L3的“该请求”承接L1定义的“切换决定后、新口上的首个真实请求观测”：

| 证据组合 | 唯一落点 | 展示边界 |
|---|---|---|
| 无切换决定、无相关请求观测 | 兜底 | 切换结果未知／切换中 |
| 仅有决定／选口，无后续请求观测 | L0 | 未知／切换中；禁止“路由已切换”“新节点请求待验证” |
| 有上述请求观测，结果尚未判定 | L1 | 路由已切换·新节点请求待验证 |
| 该请求成功 | L2 | 代理入口请求成功；无映射时节点验证未知 |
| 该请求失败 | L3 | 失败／访问受限，不冒充恢复 |

同一请求的结果为待判、成功、失败之一，故L1／L2／L3不同时成立；出现请求观测后L0不成立。无相关观测时，由有无决定分别进入L0或兜底。

只读脚本对上述五类证据分别组合“有／无节点映射”，实产：

```text
LOGIC CASES 10
overlapOrGap []
```

这是**候选条件逻辑枚举**，不是尚未施工的 UI 运行测试。

**E10逐条关闭依据**

1. **仅选口不再构成切换生效。**  
   [方案 L613](<D:/program files/tools/codeg-YDP/artifacts/B04/construction-plan.md:613>) 明确禁止L0显示两种完成／待验证文案。L614把本批路由结果证据限定为真实请求观测，明确排除 `switchPort` 返回值。

2. **源码证据范围核实成立。**  
   [port-pool.js:259](<D:/program files/tools/codeg-YDP/src/server/platform/port-pool.js:259>) 只返回备用口选择结果；真实请求在 `run()` 的后续 `fn` 调用发生。内存实跑：

   ```text
   selection={"allowed":true,"next":7912,"alternatesUsed":0}
   429={"allowed":false,"reason":"rate_limit_cooldown_gm196"}
   ```

   `platform/http-get.js:23` 构造的是本机代理入口，没有提供上游节点映射。

3. **入口成功不再构成节点验证。**  
   [方案 L615](<D:/program files/tools/codeg-YDP/artifacts/B04/construction-plan.md:615>) 改为展示“代理入口请求成功”；无节点映射时，节点验证恒为未知，明确禁止“新节点请求已验证”。

4. **L1“待验证”没有被提升为“已验证”。**  
   它仅表达请求结果尚未判定。L610的节点身份门控、L617的无节点名限制继续适用；该分支没有肯定节点身份或验证完成。

5. **两条反例已明确落位。**  
   L620分别规定：

   ```text
   仅选口、无后续请求：
   不出现“路由已切换”“新节点请求待验证”。

   入口请求成功、无节点映射：
   不出现“新节点请求已验证”，节点仍为“当前节点未知”。
   ```

   两条均指定 integration，证据文件均指向 `evidence/m3-node.txt`。

6. **235／237及全文口径未回退。**  
   节点身份仍以映射证据门控，IP新鲜不进入节点已知分支；237仍保留无映射摘要未知、倒序历史、独立验证列。全文扫描及人工读取P8、§14.1、§15、§17，未发现另行复述并冲突的切换门控。

**因此，E10 关闭。**

不得回退项独立抽查：

| 项目 | 本轮实产 |
|---|---|
| E01其余 | 保留 `setExitMapping(port, exitIP)`；源码为二参数单键赋值。观察调用方明确加入 `EGRESS_WHITELIST`，守卫确实只判 import 方。无新增池读取面或第二套资格判定。 |
| E04 | P5仍要求数据源全部标准读音记录，不人为限区段；P7仍为不枚举组合、无上限、无降级的序列匹配，并保留大组合非主读音断言。 |
| E05 | 精确数字路由＋`Number`、无 `encodeURIComponent`，四条断言齐全。内存核验正常ID命中；额外路径、查询尾、非数字、`%ZZ`均回home，未抛异常。 |
| E07 | 逐对串行＋完成回执、读取配对记录、第二次计算调用为0均保留；§10.4仍分三段判，本体未交付不得凭编排改判。 |
| N10 | 端点表使用既有事实及观测聚合，未恢复池快照前提。 |
| N11 | 拼音体量统一回指实测口径，无两处冲突量级。 |
| N12 | 画师行菜单仍明确新建；源码 `contextmenu` 仅命中 `SourceButtons.vue:25`。 |

另实读原件354／355及1033，未发现此次整改扩大拼音字段授权或改变逐对、复用义务。

**③ 回归与守恒**

四份受锁文件起止核验一致：

| 文件 | 字节数 | SHA-256 |
|---|---:|---|
| construction-plan.md | 91527 | `d336f6ae36159ab5d0ee14bdb35fe34ccb02f44692706700a4921e3938c4431b` |
| fill.json | 222563 | `603c7d1c06cdc92d18d05a3aec9b97d66aabdb976ff754a7f1710eb60e5cd151` |
| rule-table.md | 776043 | `5dc3cf6fd1266d810e50d707c915748907fca48370e00330215d6d956620b20d` |
| CSV工作副本 | 280299 | `a589ce6abdd00e3c3024766cab1fcd5e7e95e639216c175920a3bd527052e1c4` |

使用 `python -B -` 独立解析表格、seq范围及清单：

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

SUP集合与 `SCHEDULE.md` 的 @B04 十项相等、无重复：

```text
SUP-03/04/05/07/08/09/10/12/14/15
```

B04-R1…R6、P1…P11齐全。315条账目仍全部为“未实现”，未预支状态。§9／§10.4／§15的逐M回填口径与 `ledger/README.md:92` 一致。

九锚使用源码内容扫描，包含untracked。以下各项均为**1行、1次出现，命中文件正确**：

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

守恒起止一致：

```text
src/**＋tests/**：202文件
git status --short -- src/ tests/：96行
' M'=32，'??'=64
最新mtime：2026-11-10 05:59:35.142025
对应文件：src/web/main.js
```

按指定三件套，守恒通过；未作跨席位聚合哈希比较。

**④ 机检**

| 实跑命令 | 末行 |
|---|---|
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B04` | `PASS BATCH-TABLE B04` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=542` |

四项退出码均为0。

**⑤ 五项逐条认定**

| 最高要求 | 本轮认定 |
|---|---|
| 功能完整 | **方案层成立**：覆盖守恒、落点与可验门控闭合；原始G行及后发19项仍须施工后按实际证据回填，不据本报告宣告收口。 |
| 模块化 | **方案层成立**：职责分层、依赖方向、领域纯函数测试及唯一写者保持明确。 |
| 禁止补丁套补丁 | **方案层成立**：未新增资格旁路、池读取面或跨批本体复制。 |
| 禁止给不存在的东西加判定、校验 | **方案层成立**：选口、入口请求、节点验证已分开；缺证据保持未知，没有新增事实源要求。 |
| 必须留下良好的修改空间 | **方案层成立**：切换门控集中于§8.6，其他章节引用职责与事实来源，未形成第二套相反判定；九锚及共用常量口径保持。 |

**⑥ 问题清单及与 r4 的差异**

- **B04S-E10：关闭。** 闭合依据见②，未复用上轮结论。
- 新增阻断：0。
- 新增方案非阻断：0。
- 派单行数、源码路径及旧报告字节描述差异已披露，均不属于受审方案的功能或结构缺陷，不另增问题编号。

**⑦ 本席没验证到的点**

- 未执行尚未施工的B04界面、性能、真实网络或恢复验收。
- L0—L3枚举验证的是方案条件；实际观测写入时序、状态转换及页面双列展示，仍须施工后的integration／e2e证据。
- 未验证未来拼音数据实际覆盖率、序列匹配实现及跨批完成回执。
- 本轮为指定整改与回归复核，未重新逐条人工审核全部315条义务。
- 未判定B04批次收口；报告因当前只读权限未落指定临时文件。

FINAL: PASS/0