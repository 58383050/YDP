# B09 施工方案 · 整改 r3 说明

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。四子条：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）。单文件上限 20 KB。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支。
5. **必须留下良好的修改空间**：一个小改动不牵涉太多更改；同一事实不在多处重复表示。

## 0 对象与指纹

- 对象 `artifacts/B09/plan.md`。整改起点＝一审增量 r3 送审候选（整文件 57455 B / SHA-256 `ddc8718d…c8dd`）。整改后整文件实测以本报告末行 bytes/lines 为准；正文（去末行 `PLAN_B09:` 自指行）＝59153 B / 536 行 / SHA-256 `6a9a4758f397088b81b3ea85fd5899cec21b7ca2493a3f9899631b83024c03f6`，与 plan.md §8.2 官方命令输出逐字段一致。
- 本报告末行口径：bytes/lines＝**整文件实测**（迭代自洽）；sha256＝整文件去掉末行自指行（末行 sha 无不动点，无法把整文件哈希写进整文件自身；口径显式声明、可复现——与 plan.md §8.2 同范式）。

## 1 逐条整改

以下 `plan.md:N` 均指整改后行号（整文件 537 行）。

### F02-R yande 候选契约对齐真实提供方形状

- 改了什么：删除 `source` 透传增量——§2.4 明写「不透传 source——work.originUrl（yandere.js:64）已承载原始 post.source，同一事实不两处表示」（`plan.md:73-74`）；映射改为 `indexUrl=`https://yande.re/post/show/{work.sourcePid}``（站内 post 页线索，既有字段构造、无提供方增量）＋`originalUrl=work.originUrl`（原始 post.source，`plan.md:75-76`）；`artistTags` 增量保留（冻结原件 :9113 实证）；§4.2 增量行收敛为只登记 `artistTags` 一个字段并注明 source 不新增（`plan.md:341`）；§4.1/§5 行同步（`plan.md:312` 区、`plan.md:372`）；§6.1 段7 补「522 候选 indexUrl 为 yande post 页链接」断言（`plan.md:407`）。
- 为什么满足：反例重放——post.source=danbooru、有 artist 标签时，候选 `indexUrl=yande.re/post/show/{sourcePid}`（站内线索有来源）与 `originalUrl=danbooru…`（原始出处，交 §2.2 判转载）两值不再相同；post.source 单点承载于既有 `originUrl`，第三后果（冗余改动既有面）消除；522 段4「各站线索」与 524 段6 站内线索在候选契约中有可断言来源。

### F11-R Retry-After 传递契约落地

- 改了什么：适配器 `search` 返回增显式字段 `retryAfterMs: number|null`——outcome='http_429' 时自响应头 Retry-After 直通换算（秒→毫秒，缺席/非数字为 null），其余 outcome 恒 null；yande 经 Moebooru 客户端（提供方契约不含响应头）恒 null、退避走 minInterval；不解析站点语义、不改写通道值（`plan.md:64-67`）；`RS/RUN` 持有者行补 blockedUntil 值源＝该来源上次响应的 retryAfterMs（`plan.md:299`）；§6.1 段10 补 (g) 断言——假站 429＋`Retry-After: 120` → `retryAfterMs=120000` → 该来源 blockedUntil 窗口内零请求（`plan.md:410`）。
- 为什么满足：取值路径全程落在已登记接口上（响应头→通道返回 headers→适配器换算 retryAfterMs→checkpoint/runner→blockedUntil），runner 不绕适配器读头；二审 F11 整改边界明列的「限额传递」子项交付，S-04 的 Retry-After 分支可运行。

## 2 观察项同步（3 条）

- O1：checkpoint 写入时点定为「一次写入完整 queried checkpoint（outcome+candidates+verification；无 target 时 verification=null 属合法值）」，行写入即完整、无「先落查询再补核对」的第二段 upsert；中断语义明确——未写入＝无行该来源重查，已写入＝行语义完备（`plan.md:164-168`）。
- O2：S-14 reason 枚举同步为 `stopped_after_verified | input_out_of_bounds`（与 §2.9 一致，`plan.md:502`）。
- O3：pending 分支补依赖注记——yande 无输入边界、恒产 queried 行；若未来 yande 增输入边界须同步状态分支，不预置不可达分支（`plan.md:179-181`）。

## 3 五项要求逐条表态（第 2—5 项）

- **② 模块化。** 两处改动均落在既有契约行内：F02-R 净删除一个透传字段（提供方增量面缩小）；F11-R 在已登记的适配器返回形状上加一个字段，消费链（runner blockedUntil）在 §3.1 已登记持有者内；无新增文件、无 extends。
- **③ 禁止补丁套补丁。** post.source 单点回归既有 `originUrl`（消除本轮新增的重复表示）；Retry-After 单通道传递（适配器换算一次），runner 无第二取值路径。
- **④ 禁止给不存在的东西加判定、校验。** 删除无增量必要的 `source` 透传；`retryAfterMs` 有真实消费方（S-04 分支＋段10 (g) 断言）；yande retryAfterMs=null 是提供方契约不含响应头的如实描述，非虚构限额；O3 按建议不预置分支。
- **⑤ 必须留下良好的修改空间。** indexUrl 构造式集中在 §2.4 一处映射行；Retry-After 字段单点定义、blockedUntil 单点消费；改动不牵动 assess/state/grouping 契约。

## 4 任务契约自检

本次仅写入 `artifacts/B09/plan.md` 与本报告两个文件；按 F02-R → F11-R → 观察 3 条顺序逐条落盘；未跑构建/测试/提交。

REMEDIATION_B09_R3: DONE bytes=6114 lines=47 sha256=40338e9391111d11fd93eaf471eab495367cc248cbc12bec015ded784feb0da7
