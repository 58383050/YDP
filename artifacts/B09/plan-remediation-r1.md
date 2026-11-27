# B09 施工方案 · 整改 r1 说明

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。四子条：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）。单文件上限 20 KB。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支。
5. **必须留下良好的修改空间**：一个小改动不牵涉太多更改；同一事实不在多处重复表示。

## 0 对象与指纹

- 对象 `artifacts/B09/plan.md`。整改起点＝上一进程 429 中断态：整文件 36995 B / SHA-256 `515f1b9b63dc3e35bd7f86cdac699b5654a3d8c94f1961775eec9ac89a1b9d88`，末行 `PLAN_B09: WIP`（F1 已闭合，F2—F9 未动）。本次自该态续做，未重写已完成部分。
- 整改后末行指纹口径（与 plan.md §8.2 同一复现命令）：计量对象为正文（去末行 `PLAN_B09:` 自指行）。实测 `bytes=40414 lines=442 sha256=926ac6183223e473f78e7f7368abe887b1267e386811b7f1016f068052333711`，与 plan.md 末行 `PLAN_B09: DONE` 逐字段一致。
- 本报告末行 `REMEDIATION_B09_R1:` 口径：计量对象为整文件去掉末行自指行后的内容（自指行的 sha 不可不动点，故不纳入计量；与 plan.md §8.2 同范式、口径显式声明、可复现）。

## 1 逐条整改（F1→F9）

### F1 转载图库 post 误判已核实原创

- 改了什么：`policy.js` 增设「转载图库主机集」（danbooru/konachan 等 booru 族），`isIndexChainUrl` 覆盖三站自身＋该主机集；§2.5 步骤 4/6 判定口径随之收敛；`identityOfCandidate` 移除 danbooru 主机映射（转载主机候选恒 `index_only`、永不进入已核实身份映射，无消费方不设）；§6.1 段7 与 §6.2 段5 断言补「转载主机命中 → `index_only` → 继续查询」用例。「转存/下载成功」从未参与判定：assess 输入只有来源返回的可追踪元数据（`originalUrl`/author），证据缺席（originalUrl 全空、author 为空）落 `index_only`，不判 `verified_original`。
- 落在哪：`artifacts/B09/plan.md:37`、`plan.md:88`、`plan.md:98`、`plan.md:252`、`plan.md:319`、`plan.md:334`。
- 为何满足：反例（Yande md5 命中转载件、post.source=danbooru、author 非空）现在命中转载主机集 → 步骤 4 `index_only` → runner 继续查 IQDB/SauceNAO，与 523 段2、522 段4 一致；`identityOfCandidate` 与索引链语义不再互斥。

### F2 冲突态契约自相矛盾

- 改了什么：取报告整改口径 (a)——删除步骤 7 的 verdict 改判 `'conflict'`：verdict 联合保持四值，步骤 6 加「author 名唯一」条件；步骤 7 冲突时 verified 置 null、conflicts 填全部不同名候选、verdict 落 `index_only`（作者互斥仍不构成已核实原创出处 → 继续查后续来源）；§2.7 状态派生注释明确「冲突态唯一来源＝conflicts[]」；§6.2 段5 断言同步。
- 落在哪：`artifacts/B09/plan.md:80`、`plan.md:90`、`plan.md:92`、`plan.md:135`、`plan.md:334`。
- 为何满足：`verdict 'conflict'` 值不复存在（判定要求 5 的无调用方产出消除）；冲突事实仅由 `conflicts[]` 一处承载（最高要求 5）；verdict 声明、assess 行为、`imageStateOf` 消费三者一致。

### F3 分组键回退与「平台未识别不进组」互斥

- 改了什么：取报告推荐口径——已核实候选按「证据派生的稳定身份」归组：platform+uid 可得用 `(platform,uid)`，平台未识别回退 `(originalUrl 主机, author.name)`（「该站该作者」仍是稳定身份）；§6.3 段5 断言改写回义务判据（只禁「证据不足/冲突/失败」归组，未禁「平台未识别」），用例名同步为「524 平台未识别按主机+作者稳定身份进组」。
- 落在哪：`artifacts/B09/plan.md:152`、`plan.md:347`。
- 为何满足：§2.5 `identityOfCandidate`（platform:null 回退说明）与 §2.8 唯一读法一致；「verified 但 platform 未识别」的图有唯一合法落位，unverified 桶定义（三站查完无原创证据）不再被推翻。

### F4 522 段7 负向规则无缺席断言

- 改了什么：段10 散文断言「适配器声明与实现一致、无夸大」改为三条缺席断言：(a) 适配器模块导出面恰为 `{ search }`（node:test 反射断言，多一键即红）；(b) `policy.js` 并发/超时/节流常量存在且被 runner/适配器消费；(c) `rg -n "免费|无限|batch|批量" src/server/reverse-search` 0 命中（与段9 同范式）。
- 落在哪：`artifacts/B09/plan.md:322`。
- 为何满足：反例（适配器新增 `searchAll`/`batch` 导出或宣称「免费无限」）现在三条断言均可判红，负向规则全部可运行。

### F5 525 段2 断言载体错配＋G534 分支缺失

- 改了什么：段5 拆两条断言——服务端「按 (platform,uid) 稳定定位返回 artistId」（载体 integration 不变）＋前端「打开侧栏并滚动定位；被当前筛选过滤时按 G534 不得假称定位（真实提示＋保留列表位置）」（载体补 `tests/e2e/reverse-search/groups.spec.js` 两个用例）。
- 落在哪：`artifacts/B09/plan.md:361`。
- 为何满足：前端断言有可运行 e2e 载体；「命中 artistId 但被筛选过滤」反例有对应断言可拒，G534 义务落地。

### F6 525 段4 负向断言漏 failed 桶

- 改了什么：段7 改为统一负向断言——仅 `groups` 分组行提供「查看画师」入口，`conflict`/`unverified`/`failed` 三个固定分区内按钮一律缺席（含来源未完整查询的 failed 图），用例「525 三固定分区无查看入口」。
- 落在哪：`artifacts/B09/plan.md:363`。
- 为何满足：反例（timeout 图落 failed 桶后仍可提供入口绕过身份确认）现在断言可判红；义务「来源未完整查询的结果保持未核实状态」入负向覆盖。

### F7 526 段2 关闭清理跨域负向无断言

- 改了什么：段7 补「关闭会话后 `artist`/`artist_name`/`account`/`work`/`work_source`/`local_file` 行数与关闭前一致」断言，载体 `tests/integration/reverse-search/persistence.test.js`「526 关闭后他域行数不变」。
- 落在哪：`artifacts/B09/plan.md:378`。
- 为何满足：反例（closeSession/closeImage 误删或级联触碰本域外行）现在有行数守恒断言可拒；义务「不得为清除搜图历史而删除原始图片、正式画师/作品/索引、已创建的合法管理数据」落地。

### F8 「充分核实」操作化未标 `[选择]`

- 改了什么：§7 增列 S-16——核实的操作化＝来源服务返回的可追踪元数据（`originalUrl` 非转载/索引链主机＋author 可归属）即视为完成必要核对；理由＝本批无外站复核通道（S-01）、形状判定可确定性断言；替代＝抓取候选页复核作者，与 S-01 冲突故不取。
- 落在哪：`artifacts/B09/plan.md:413`。
- 为何满足：assess 步骤 6 的形状判据有了 `[选择]` 登记，二审逐条对原件核对时有应答条目，不再越权。

### F9 attempt「终态」未定义、失败来源无重试路径

- 改了什么：§2.6 先定义 attempt 状态机再谈跳过——终态＝assess verdict ∈ {'verified_original','index_only','insufficient'} ＋ `not_queried(reason)` 检查点行（已有即跳过、不重复请求）；非终态＝'unavailable'（timeout/429/连接/风控），resume/重开 run 时重查该来源并 upsert 覆盖（失败来源唯一待重试路径，526 段1/段3）；resetAttempts 仅内容变更命中时整体清空。流程行改为「已有终态 → 跳过；已有 unavailable → 重查（先落新 attempt 再判）」；§2.7 `firstPendingSource` 定义为首个非终态来源；§6.5 段6 补用例「526 失败来源恢复后被重查」。
- 落在哪：`artifacts/B09/plan.md:112`、`plan.md:119`、`plan.md:138`、`plan.md:377`。
- 为何满足：反例（timeout 图关会话重开 → run → 「已有即跳过」读法零请求）现在按状态机读法 `firstPendingSource` 指向该来源、重查并 upsert，526 段1「待重试」与段3「恢复未决待办」有可运行机制；终态集合有定义、迁移唯一入口（runner 落账 upsert）。

## 2 观察项同步（不占 FAIL）

- O1：§2.4 outcome 措辞改为「沿用 failure.outcomeFromResponse 全集（src/server/platform/failure.js 直通），适配器不做第二层映射」（`plan.md:62`）。
- O3：§6.1 段7 已加「实际返回链接与线索由 attempt 落账（§2.9 `saveAttempt`）承载、逐图证据视图由 524 段6 承载」指针（`plan.md:319`）。
- O4：§4.2 PanelHeader 职责补「属标题行操作区、随 seq 506 显隐规则走」（`plan.md:266`）。
- O5：§6.5 段9 拆出「526 run 幂等」用例名（`plan.md:380`）。
- O6：§2.11 定义 run 进行中收到 close 的并发语义——close 先置 `closedAt`，run 下一步落账前检查并中止、不再发新请求（`plan.md:198`）。
- O2/O7：载体文件路径补齐与 `fill.json` 属回填阶段产物，按一审原文不改。

## 3 五项要求逐条表态（第 2—5 项）

- **② 模块化。** 全部改动落在既有文件的既有职责行内，未新建文件、未新增模块级可变状态（§3 登记表不变）；改动的 `assess`/`state`/`grouping` 契约均为纯函数口径；无新增 `extends`；`policy.js` 转载主机集经 `isIndexChainUrl` 单一入口消费，依赖单向不变。
- **③ 禁止补丁套补丁。** 未用覆写、旁路或兼容层：冲突判定修回 `assess.js` 契约本体、分组修回 `grouping.js` key 定义、终态修回 `runner.js` 状态机定义、负向规则修回 §6 断言行——每条业务规则仍只有一个权威实现（顺序/停止/状态/归组/表写入/出网单点清单不变）。
- **④ 禁止给不存在的东西加判定、校验。** 删除了两个无消费方的产出：`verdict 'conflict'` 值与 danbooru 平台映射；补入的 G534 分支、failed 重查、跨域行数守恒均为义务原文要求的落地面，非「以后可能」的预置；S-16 是对既有形状判据的 `[选择]` 登记，不新增运行面。
- **⑤ 必须留下良好的修改空间。** 每条 F 的改动集中在对应契约行与断言行，不牵动文件结构与其他 seq；冲突、状态、身份、终态各收敛为单一表示（verdict 四值、状态派生只读 conflicts[]、分组 key 证据派生、终态集合单点定义在 §2.6）；新增事实（转载主机集）只加一处常量、一个消费入口。

## 4 任务契约自检

本次仅写入 `artifacts/B09/plan.md` 与本报告两个文件；未跑构建/测试/提交；整改按 F1→F9 顺序逐条落盘（每条完成即写盘）。

REMEDIATION_B09_R1: DONE bytes=11387 lines=92 sha256=45cf02ee2fff70c17372ff7bd890bc86b97778158252f7718f59cb8f8729a8d0
