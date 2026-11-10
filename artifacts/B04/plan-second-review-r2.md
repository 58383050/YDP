**① 结论速览表**

本轮结论：**FAIL/4**。九条中五条改净，四条仍有阻断。

| 项目 | 独立复核结果 |
|---|---|
| 五份受审文件 | 字节数、完整 SHA-256 均与派单一致；结束时复核未变 |
| E01 | 未改净：缺少可信节点事实来源，并误判白名单能力 |
| E02、E03 | 改净 |
| E04 | 未改净：“全量”覆盖边界及超界降级仍不充分 |
| E05 | 原注册名问题改净，但新增正则不符合精确形态承诺 |
| E06 | 改净 |
| E07 | 预判状态问题改净，但仍以投递顺序替代实际处理义务 |
| E08、E09 | 改净 |
| N10／N11／N12 | 均判非阻断，理由见第⑥部分 |
| 源码跨轮守恒 | **未核成**：缺少基线聚合算法，不能声称零改动 |

受审 [construction-plan.md](<D:/program files/tools/codeg-YDP/artifacts/B04/construction-plan.md>)：

```text
84981 B
ce685ea6d967503311e1afe7bb25ec60382832d865178492eedc9416eacab4cd
```

**② 九条逐条实产**

以下结果来自本轮只读 `python -B -` 内容扫描、直接读取 `02_` JSON，以及 `node --input-type=module -` 内存核验。

**E01：未改净。**

实读 [port-pool.js:323](<D:/program files/tools/codeg-YDP/src/server/platform/port-pool.js:323>) 返回面：

```text
setQualification, setExitMapping, exitSharedWithOtherAccount,
markRateLimited, acquire, switchPort, run
```

没有只读快照。全 `src/` 内容扫描 `setExitMapping(`：

```text
COUNT 1
src/server/platform/port-pool.js:86: function setExitMapping(port, exitKey)
```

唯一命中仍是定义，B04 确须补生产供给方。既有“不登记→不合格”链已独立验证：

```text
exitShared: null
isolation: null
result: { qualified:false, failedItems:["isolation"] }
```

对应源码为 `port-qualification.js:82—92` 和 `port-pool.js:76`。方案现在复用这条链，不必另建资格判定，这部分修正成立。

但 L602/P8 尚未交代**公网出口回显如何提供可信上游节点标识**。现有 `httpGet` 返回 HTTP 响应及正文，没有本地代理节点映射读取链；IP 回显事实不足以证明节点身份。seq 239 同时要求节点与 IP 互异，不能只证明后者。

此外，实读 `egress-whitelist.test.js`：白名单检查的是 **import `http-get.js` 的模块路径**，没有 URL／端点许可检查。L602“若白名单不容该端点，未裁定前暂停”的条件前提不成立。

**E02：改净。**

核对 L161、L627、P1、P11：

```text
GET /dashboard/results?sources=&q=&page=
来源 OR → 文本多词 AND → 筛后集合分页
客户端不本地匹配、不本地切页
页尺寸由 CR 单处定义，响应携带 total/page/pageSize
```

本地匹配的残留只出现在否定句或被否决方案中。直接读取 `02_/G_CURRENT_EFFECTIVE_CLEAN.json` index 366，原文要求“先对现行来源与名称筛选后的真实画师集合”分页，与新链一致。

**E03：改净。**

实际查询链仍为：

```text
ArtistPanel.vue:404 → /api/artist-panel?q=
query.js:69 → searchArtists → identity/names.js → repository SQL
```

方案 L94 已落在该链；L628 明确 `PanelHeader.vue` 无需改动。SM 现仅派生拼音候选，不持有筛选组合逻辑；成果页 AND 留在 RS，未扩入原画师列表。原错落点和第二套匹配权威问题已消除。

**E04：未改净。**

P5/P7/P8 的表格均实数为六格；多音字口径已标 `[选择]`。但实读 L706/L708：

```text
覆盖 CJK 基本区＋扩展 A
组合数超界时仅保留主读音组合
```

354/355 原文没有上述字符区段边界。方案宣称“全量”，明确保证的范围却只列这两个区段，尚未说明其他有标准读音汉字如何覆盖。

P7 又以“名称长度短”作组合有界依据，但没有给出已授权名称长度上限、组合上限及不漏匹配的处理方法。“测试登记该边界”不能代替功能义务。原文没有要求支持全部异读字组合，因此该取舍可以简化；不能一面选择全部组合，一面保留未定义的超界降级。

**E05：改出新缺陷。**

当前源码实况为 `TARGETS={review:…}`，`openTarget` 精确查键；`RowStatus.vue:57` 使用 `task`／`notification`。新方案增加 `task`，注册名问题已改净。

账目依据也成立：

- B03 seq 123／1008：明确待 B04 的 `task` 目标与任务标识。
- B03 seq 121／1006：明确待 B08 的 `notification` 注册与同一处理区；558 另有“深链目标随 B08”登记。

但新正则 `/^\/dashboard\/task\/([^&]+)$/` 的内存实跑结果为：

```text
/dashboard/task/123        matched=true
/dashboard/task/123/extra  matched=true
/dashboard/task/123?x=1    matched=true
/dashboard/task/%ZZ       matched=true，decodeURIComponent 抛 URIError
```

它接受额外路径段及未编码查询尾部，不符合 L88“非精确形态一律回 home”的承诺。非法编码处理也须沿用现有 `parseHash` 的失败返回路径。

**E06：改净。**

全 `src/` 内容扫描：

```text
errorHandler       0
unhandledrejection 0
window.onerror     0
errorCaptured      0
redact / sanitize / 脱敏  均为 0
```

因此当前没有待复用的浏览器异常接线或既有脱敏器。方案已明确新增：

```text
error-report → POST /api/logs/ui → LJ 唯一脱敏器 → log_entry
```

L613/L615 将凭据过滤集中于 LJ；浏览器只提取摘要和位置，不另建脱敏判定。S11 的正向持久化与负向“无独立技术日志页”均有落点。这里认定的是方案链完整，不是已实现。

**E07：未改净。**

直接读取 `02_/GENERAL_LOCKED.json` index 5：

> 封面缓存与相似度匹配逐对进行；旧作品已完成配对可复用。

L694 已撤销无条件预判“未实现”，这部分改净。但 L578/L694 的承担链仍止于：

```text
封面候选处理 → 相似度匹配投递，逐对落队
```

与此同时，封面缓存存储本体和相似检索执行本体仍归 B06/B05，且被声明“不影响本批三段断言的可判性”。

**投递顺序不能独立证明实际缓存与匹配逐对执行；不重投也不能独立证明真实已完成配对被复用。** 当前方案没有给出队列消费、完成反馈和真实配对记录的承载链。单测顺序及投递侧集成断言不能据此判整条已实现。

**E08：改净。**

实读 `ledger/README.md:92—95`，并核对方案 L645、L688、L782、L783：

```text
技术出口两审 PASS → 立即回填本 M seq → 才进下一 M
M6 汇总复核，不集中补做前 M 回填
```

四处执行口径一致；M6 表内“回填”可解释为本 M 五条的回填，不与“前 M 不积压”冲突。

**E09：改净。**

用 `Path.rglob()` 读取包含 untracked 在内的源码内容，逐字面计数：

| 字面摘要 | 全 `src/` 命中 | 命中文件 |
|---|---:|---|
| `qualifyPixivPorts(...).then(...startRound())` | 1 | server/main.js |
| `export const PANEL_CHANGED…` | 1 | artist-panel/stream.js |
| `export const REVIEW_CHANGED…` | 1 | artist-panel/stream.js |
| `<SourceButtons v-else … />` | 1 | web/App.vue |
| `/platform` 精确分支 | 1 | shell/routes.js |
| `const TARGETS = {` | 1 | shell/routes.js |
| `const hits = new Set(searchArtists…` | 1 | artist-panel/query.js |
| `new Vue({` | 1 | web/main.js |
| `createPanelRoutes({ repo,… })` | 1 | server/main.js |

九锚均在正确文件。AppBar 按钮字面另核也是 1 次。

**③ 回归与守恒**

独立解析输出：

```text
fill=315  rule-table=315  §7=315  unique=315
order-equal=True  ids-equal=True
M1 30/30  M2 17/17  M3 56/56
M4 86/86  M5 121/121  M6 5/5
overlaps=[]  union=315  equals-fill=True
```

七子项为 `271/26/5/4/4/3/2`，合计 315。十项 @B04 SUP 集合与 §10.3 逐项相等、无重复；B04-R1…R6、P1…P11 均完整。账目仍为 **315 条未实现**，没有实际状态预支。

五份文件起止哈希均等于派单值。

源码本轮独立读得 **202 文件**。以下序列化的起止结果一致：

```python
sha256("\n".join(
    相对POSIX路径 + " " + 文件原始字节SHA256
    for 文件 in 按路径排序的src/tests全部文件
).encode())
```

```text
783b934ff6159771aa6552b0fc61ed01e958919d2bfb2528fa86d8d2dab9075b
```

这不等于所给 `90ade807…e4097`。基线没有指定序列化算法，已请求原命令，尚未收到。因此只能认定**本轮扫描结果稳定**，不能认定跨轮零改动，也不据此断言源码被修改。

**④ 机检实产（按派单四个入口）**

| 实跑命令 | 末行 |
|---|---|
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B04` | `PASS BATCH-TABLE B04` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=542` |

四个进程退出码均为 0。机检不覆盖上述语义缺陷。

**⑤ 五项逐条认定**

| 最高要求 | 本轮认定 |
|---|---|
| 功能完整 | **不成立**：E01、E04、E05、E07 尚未闭合 |
| 模块化 | 方案层成立：匹配、日志及数据写者边界已明确；运行实现仍待施工验证 |
| 禁止补丁套补丁 | 方案层成立：未要求复制资格判定、准入或跨批计算本体 |
| 禁止给不存在的东西加判定 | **不成立**：E01 的端点白名单条件不存在；E04 保留无明确依据的超界降级 |
| 必须留下良好的修改空间 | 主体成立：权威、页尺寸及共享文件锚已收敛；N11 为需清理的估算重复 |

本认定针对施工方案，不构成 B04 批次收口。

**⑥ 问题清单与三条观察判级**

本轮四项阻断，沿用原编号，不重复计数：

| 编号 | Why | How to apply |
|---|---|---|
| **B04S-E01** | 可信节点事实来源未定义；调用方白名单被误当作端点许可守卫 | 明确节点标识的真实供给接口、与端口/IP 的绑定及切换验证链；按实际 import 方登记白名单，删除不存在的 URL 裁定分支 |
| **B04S-E04** | “全量”保证范围不足；组合超界降级未定义且可能漏匹配 | 明确覆盖全部受支持中文名称中有标准读音的字；区分“没有标准读音”和“数据未覆盖”；给出符合原文的读音选择算法，去掉未定义降级 |
| **B04S-E05** | 新正则接受额外路径和查询尾部 | 明确任务 ID 的单段编码形态、精确解析及解码失败路径；验正常 ID、额外路径、查询尾部和非法编码 |
| **B04S-E07** | 入队顺序被当作实际缓存、匹配及复用证据 | 补齐实际消费与完成反馈链；若完整运行依赖 B05/B06，按分支 D 如实登记局部交付及最终改判条件，不把投递断言当整条实现 |

三条观察独立判级如下：

- **N10：非阻断。** 实际位于 §5.1 L159，不是派单所称 §8.1。仍应将“池快照”改成明确的数据来源名称；但 L128、§8.6、P8 已明确禁止新增池读取面，不能仅凭这个标签推定方案仍要求调用快照函数。E01 的真实供给缺口已另计。
- **N11：非阻断。** 实际为 **100—300 KB 与 40—60 KB**。这是未参与门槛、分支或文件结构的估算重复，尚不形成两处产品权威；应删除 L803 数值，单纯引用 §14.2。
- **N12：非阻断，但事实表述必须修正。** 内容扫描确认 `ArtistRow.vue` 无 `contextmenu`；唯一命中在 `SourceButtons.vue:25`，属于另一菜单。原文 GM-219 已授权画师行新菜单，§7 将 625 落到 AR、M4 也列为待建交付，因此任务范围没有丢失。应改写为“新建画师行菜单”，不能施工时借用账号菜单的处理器。它不属于已验证的九个字面锚，未据此将 E09 重新判失败。

**⑦ 本席没验证到的点**

- 基线聚合哈希的原始算法尚未取得，跨轮源码零改动未核成。
- 未执行尚未施工的 B04 功能、真实浏览器视觉、性能和真实平台网络验收。
- 未验证尚未落盘的拼音数据文件实际覆盖率。
- 本轮仅增量核对相关原文与九条整改，没有重新逐条人工审核全部 315 条义务。
- 未写受锁文件；报告以本答复输出。

FINAL: FAIL/4