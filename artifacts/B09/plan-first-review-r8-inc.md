# B09 施工方案 · 一审增量 r8

性质＝核整改 r8（`artifacts/B09/plan-remediation-r8.md`）是否闭合二审增量 r5 两条阻断 R3-B01／R3-B02。判据回 `artifacts/B09/rule-table.md`、`D:/tmp/b09-obligations.md` 与源码，不引用 r5 结论免检。未通读 r1—r7 历史报告。唯一写入＝本报告。

## 1 被审对象指纹（先核后读）

| 口径 | 要求 | 实测 | 判 |
|---|---|---|---|
| 整文件 | 97910 B / 724 LF / `dd25b094…e3a12` | 97910 B / 724 LF / `dd25b094ae9072b56ec59f28ed042140fd968e5d8f974873900edc33282e3a12` | 合 |
| 正文（去末行及前导 LF） | 97800 B / 723 行 / `f5d90de5…6bed` | 97800 B / `f5d90de5bcf879073ff7ceef8c06eb4a8aadbfb4f0350d14f6528b32c1c36bed` | 合 |
| §8.2 自指口径 | `bytes=97801 lines=723 sha256=6a7a064a…` | 按该命令口径复算＝97801 B / 723 LF / `6a7a064a157a973748e8aac16ccb40e266e573781a66cbbe6dffe0fa742c4b50`，与末行逐字段相等 | 合 |
| 末行 | 唯一、前缀 `PLAN_B09: DONE` | 全文全等出现 1 次；`:716` 的 `PLAN_B09: DONE` 为 §8.2 命令内嵌正则（整改前后均在），非独立标记行 | 合 |
| 卫生 | U+FFFD／BEL／C0／CR＝0 | 全部为 0 | 合 |
| 基线 | `D:/tmp/b09-r5-before.md`＝90449 B / 698 LF / `32d07af5…` | 实测一致 | 合 |

指纹全合，继续审核。

## 2 R3-B01 · 末页落点确认（同平台同作品）——闭合

1. **落点确认已增**：`plan.md:260—266`——matched 充分条件新增「落点确认成立——对 finalUrl 应用该平台同一 WORK_PAGE_FORMS 形态规则解析平台与作品号，须与 originalUrl 解析的平台、作品号双向相等」，作者证据锚点仍按 originalUrl 作品号（`illust.{workId}`）；四项绑定（同一文档 URL、未跨域、落点确认、锚点双字段一致）全成立才 `matched:true`（`plan.md:280`）。
2. **拒核理由归属**：同源落点不成立 → `not_verifiable_work`（`plan.md:274—277`，`not_verifiable_*` 族新增具名成员、非新理由类别，现有理由为何不能承载逐条登记 S-20）；平台不等仅随跨域出现——实测 `src/server/platform/http-get.js:92`（`redirectedOffDomain: !sameOrigin(url, res.url)`）与 `:117—118`（`sameOrigin`＝origin 相等），同源下落点平台恒等于请求平台，故由既有 `redirect_off_domain` 承载（`plan.md:267—273`），不设同源下不可达的第二平台分支。未新建族外第四类理由；verify.js 理由枚举同步续加（`plan.md:284`）。
3. **唯一实现**：`plan.md:260—261` 明示「唯一核验点内实现，policy.js/WORK_PAGE_FORMS 不加第二判据，finalUrl 解析复用同一形态规则」；§4 `policy.js` 职责行（`plan.md:518`）只持有形态＋证据提取规则表、无落点判定；`verify.js` 职责行（`plan.md:513`）落点绑定归 verify.js；全量 diff 无第二判据落点。
4. **反例具名可达**：§6.2 段5（`plan.md:607`）「523 同源末页换作品号不核实」＝请求 pixiv `/artworks/900001`、同源末页 `/artworks/900002`（200、`redirectedOffDomain:false`）、预载数据同时含两作品条目且被核号条目作者与身份一致 → `not_verifiable_work`、不写 `verified`。r5 红例（预载两作品条目＋被核号条目作者一致的陷阱）在 `plan.md:264—265`、S-20 理由列、§6.2 反例文三处明示，现文本可达；新分支先于作者元数据比较（`plan.md:274` 先于 `:278—279`）。§6.3 段5（`plan.md:620`）同步回填落点绑定语义。

## 3 R3-B02 · 身份平台命名空间约束——闭合

1. **核对端约束**：前置判定增分支（`plan.md:250—253`）「主机已登记但 identity.platform ≠ 该主机平台 → `not_verifiable_platform`」——不出网即拒核、不成立 matched、不归组（524/525）；uid:* key 只接受与其 key 平台相同的作品页证据。跨平台 ⇒ 拒核成立。前置顺序固定为未登记 → 身份命名空间 → 形态（`plan.md:244—246`），缺席原因不被形态层吞掉。
2. **参照形状与取平台方式**：identity 入参保持 identityOfCandidate 单点输出 `{ platform, name, uid }`（`plan.md:226、229—232`），未拆成无命名空间双字段；消费点直接读 `identity.platform`（与 key 平台段同一单点构造、恒一致），不解析 key 字符串、不读候选 author 字段、无第二映射表（`plan.md:191—193、230—232`）；pixiv 匹配规则注明链接平台已由前置判定保证、此处不重复判（`plan.md:241—242`）。
3. **反例具名可达**：§6.2「523 跨平台身份证据不核实」（`plan.md:607`：twitter 条目 `member_id='123'`/Alice、首个非索引链接 pixiv `/artworks/900001`、pixiv 真实作者恰 `'123'`/`Alice` → `not_verifiable_platform` 拒核、不写 verified）；§6.3「524 跨平台同号同名不进已核实组」（`plan.md:620`）；§6.4「525 跨平台同号绑定不命中」（`plan.md:634`，platform/accountUid 取自 key 自身命名空间段按 `(platform, accountUid)` 双字段查询，`plan.md:440—442`）。三条关联 seq 523/524/525 全具名。
4. **单点一致**：身份构造仍唯一在 identityOfCandidate（`plan.md:187—223`），②路径跨来源不猜绑（`plan.md:203—209`），runner 回查参照＝同一输出（`plan.md:320—322`），view-artist 只消费 key 自身命名空间段、不新建映射表（`plan.md:440—442`）。全量 diff 无第二身份构造、无第二映射表。

## 4 回归面

- `git diff --no-index --numstat`：+54/−28、19 hunk，与整改 r8 声明一致。逐 hunk 归属＝R3-B01 面（260—266、269—277、280、284、607、620、693）＋R3-B02 面（136—138、191—193、219—222、230—232、241—242、244—246、250—254、363—367、440—442、513、607、620、634、694）＋末行 724；无未声明触碰；§1、§3、§5、§6.1、§6.5、§8.1 未动。
- 五个 seq 断言行结构不变：§6.1—6.5 数据行 12/8/9/10/9，基线与现文一致；新增用例名恰为整改声明的四条（523 段5 +2、524 段5 +1、525 段5 +1），基线既有用例名零删除（逐名比对通过）。
- `[选择]` 计数 13＝基线 13；S-01…S-21 编号集合两文件全等。
- 末行唯一；U+FFFD／BEL／C0／CR＝0。

## 5 I1—I4

| 项 | 结论 |
|---|---|
| I1 改动完备性 | 整改 r8 两表逐行落点全部在 diff 中实存（逐一比对通过）；应改未改＝无（§2.4、identityOfCandidate、verify.js、grouping、view-artist、§4 职责、§6 三行、S-20/S-21 全部到位） |
| I2 原反例重走 | R3-B01 同源换作品号 → `plan.md:263—265` 落点确认拦截＋`:274` `not_verifiable_work`；R3-B02 跨平台同号同名 → `plan.md:250—253` 前置判定拦截（不出网）。两例均转绿，挡住行如上 |
| I3 新符号/新读面 | `not_verifiable_work` 仅 verify.js（`:274`）产出，消费走既有 verification 通道（assess 步骤 7 matched:false → index_only，`plan.md:184`；attempt 原样落账 `plan.md:323—324`），理由族各出现点（137/177/235/247/250/283/607/620/693/694）一致、无漏改枚举；新读面 `identity.platform` 唯一消费方 verify.js；view-artist `(platform, accountUid)` 取自 key 命名空间段，无新映射表 |
| I4 落点纪律 | 19 hunk 全部落在整改面＋末行，未触碰未审面 |

## 6 观察清单

- **O-R8-1（非阻断，指向参考文档、非候选方案）**：`plan-remediation-r8.md` §3 称「`[选择]` 标记数（3 处）」，与实测不符——`plan.md` 全文 `[选择]` 13 处（与基线一致），本次改动触及 §7 两行（S-20/S-21）。数字含义不明；候选方案本身回归实测通过，不受影响。建议整改报告记录侧择机更正，不重开审核链。

## 7 五项最高要求逐条表态

1. **功能完整**：两条阻断对应义务段（523 段1/段5、524 段5、525 段5）在唯一核验点内闭合，均有具名可达反例断言与既有拒核通道衔接；未丢 seq 覆盖，未交付项归属不变。成立。
2. **模块化**：落点确认与命名空间约束只在 verify.js 消费 `WORK_PAGE_FORMS` 公开规则与 `identity.platform` 公开输出，不深引用他模块内部；无新增 `extends`、无新增状态持有者（§3 未动）；§4 职责列同步。成立。
3. **禁止补丁套补丁**：未新建文件、未加旁路或兼容层；`not_verifiable_work` 为既有理由族具名成员、平台不等复用既有 `redirect_off_domain`；同一规则仍只有一个权威实现。成立。
4. **禁止给不存在的东西加判定、校验**：两个新分支均有可达输入与具名断言；同源下平台不等不可达故不设第二分支（与 `http-get.js:92/:117—118` 实测语义一致）；匹配端不重复判前置已保证的平台不变量；无「以后可能」回退。成立。
5. **必须留下良好的修改空间**：新增受支持平台仍只动 `WORK_PAGE_FORMS` 一处（落点确认复用同一形态规则）；身份参照/key/命名空间单点表示、无第二映射表；改拒绝理由只需动核验点与 §6 对应用例名。成立。

B09_PLAN_FIRST_REVIEW_R8_INCREMENTAL: PASS/1
