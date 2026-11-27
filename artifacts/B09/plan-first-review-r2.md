# B09 施工方案 · 一审增量 r2

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**（原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4）。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行（见「收口判据」第二段），**不作为单批收口条件**——已实测：在功能未长齐时逐批复判，同一行会被后续批次反复推翻，判据永远补不完。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**四个子条（用户 2026-11-16 定，自即日起适用于新派单与审核；存量代码不豁免——按「存量重审两段制」执行：①登记审＝M3 方案二审 PASS 后启动的只读盘点，产出四清单［深引用/单一职责存疑/extends/未登记全局可变状态］，不阻断在途施工；②整改审＝M3 施工收口后按登记账逐项出整改方案、走两审落码。已 PASS 方案不因判据变更而失格，但存量整改方案须另走两审）**：
   - **依赖接口不依赖实现**：模块间只认导出的函数签名与事件契约；消费方不得深引用对方内部路径、不得读写对方内部字段。判定＝一审核对 import/调用面（不为此新建机检工具，守 2026-11-03「不解析散文」裁定）。
   - **单一职责**：一个模块一句话说得清「它负责什么」；描述里需要「还…还…顺手…」才算完即为屎山信号，须按功能边界拆分。判定＝方案 §4 每文件一句职责列＋一审对照实际内容，不由用户判（用户 2026-11-16 明示不参与质量抽查）。
   - **组合优先于继承**：新代码不得新增 `extends`；复用一律函数注入、事件、组合根装配（如 `createRoutes(deps)`）。
   - **状态纪律**：全局/模块级可变状态只允许方案 §3 **登记在案的持有者**（现存豁免名单：`store.js`、`panel-stream.js`；新增未登记即违规）；新逻辑优先纯函数——输入→输出、不碰外部。判定＝方案状态持有者登记表＋一审核读写方。
   **单文件上限 20 KB**（用户 2026-11-10 定，是本条的机检落地，不是外部限制，**与上述四子条并列、不得因四子条增删而弱化**）：`.git/hooks/pre-commit` `LIMIT=20000`，凡 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 超限即拒绝提交。超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。钩子原话「Split by feature before committing. Do not compress or generate around this limit.」
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

## 0 对象与指纹复测

- 整文件实测：**40523 B / 443 行 / SHA-256 `bfce4e9a4cb09aa0972010834338795924aecd1e0d6ddd53a57a07c214be8619`**，与派单一致。
- 正文口径（方案 §8.2 复现命令实跑）：`bytes=40414 lines=442 sha256=926ac6183223e473f78e7f7368abe887b1267e386811b7f1016f068052333711`，与方案末行 `PLAN_B09: DONE` 自报**逐字段一致**；与整文件之差恰为末行自身（109 B / 1 行）。口径自洽，非缺陷。
- 整改报告 `REMEDIATION_B09_R1: DONE bytes=11387 lines=92 sha256=45cf02ee…` 为整文件去末行口径，与本审无冲突。

## 1 F1—F9 逐条闭合判定

### F1 转载图库 post 误判已核实原创 —— **闭合**

- `plan.md:37-38`：`isIndexChainUrl` 判定域从「三站自身」扩为「三站自身 ∪ policy.js 转载图库主机集（danbooru/konachan 等 booru 族，523 段2『Yande 等二次转载图库』）」；`plan.md:88` assess 步骤 4 同步覆盖转载 post；`plan.md:98` `identityOfCandidate` 映射表删 danbooru、显式声明「转载主机候选恒 index_only、永不进入已核实身份映射」；`plan.md:252` `policy.js` 职责行登记转载主机集；`plan.md:319`（§6.1 段7）与 `plan.md:334`（§6.2 段5）断言与用例（「522 转载主机命中不构成原创确认」「523 转载主机命中继续查询」）落地。
- **派单重点核验**：「转存/下载成功不得当已核实通行证」——`assessSourceResult` 输入仅 `{ source, outcome, candidates }`（来源返回元数据），无任何转存/下载字段参与判定；证据缺席行为三处显式：candidates 空→`insufficient`（步骤 2）、originalUrl 全空→`index_only`（步骤 3）、author 空→`index_only`（步骤 5）。S-16（`plan.md:413`）的核实操作化同样只依赖来源元数据。
- **反例重放**：Yande md5 命中转载件、post.source=danbooru、author 标签名非空 → danbooru 命中转载主机集 → 步骤 4 `index_only` → runner 继续查 IQDB/SauceNAO。与 523 段2「不能仅凭相似度或第一站命中提前结束」、522 段4「不能根据单个图库转载命中就宣称确定原创发布站点」一致。

### F2 冲突态契约自相矛盾 —— **闭合**

- `plan.md:80`：verdict 联合四值固定、注释「冲突不进 verdict」；`plan.md:90-93`：步骤 6 加「author 名唯一」前置，步骤 7 冲突时 `verified` 置 null、`conflicts` 填全部不同名候选、verdict 落 `index_only`（作者互斥仍不构成已核实原创出处 → 继续查，义务原文 523 段2 直接支持该落值，无需 `[选择]`）；`plan.md:135`（§2.7）：「冲突态唯一来源＝conflicts[]，verdict 无 'conflict' 值」；`plan.md:334`（§6.2 段5）断言同步。
- **消费端反证**：`imageStateOf` 第三分支「无 verified/unavailable 且任一段 conflicts 非空 → conflict」且先于第四分支，冲突图落位唯一、conflict 状态可达；verdict 'conflict' 值已消除（无调用方产出），冲突事实仅 `conflicts[]` 一处承载。

### F3 分组键回退与「平台未识别不进组」互斥 —— **闭合**

- `plan.md:152-154`（§2.8）：已核实候选按证据派生稳定身份归组——platform+uid 可得用 `(platform,uid)`，平台未识别回退 `(originalUrl 主机, author.name)`，并明写「义务只禁『证据不足/冲突/失败』归组，未禁『平台未识别』」；`plan.md:347`（§6.3 段5）断言改写回义务判据，用例改「524 平台未识别按主机+作者稳定身份进组」；`plan.md:98-99` `identityOfCandidate` 回退说明与 §2.8 一致。
- **反例重放**：originalUrl=`https://blog.example.com/art/123`、author 非空 → 步骤 6 `verified_original` → 分组 key=`(blog.example.com, name)`，唯一落位；unverified 桶定义（三站查完无原创证据）不再被推翻。归组依据为来源服务的可追踪证据，非父文件夹名/相似分/二次转载 tag/猜测名称，合 524 段2。

### F4 522 段7 负向规则无缺席断言 —— **闭合**

- `plan.md:322`（§6.1 段10）：散文断言替换为三条可运行缺席断言——(a) 适配器导出面恰为 `{ search }`（node:test 反射，多一键即红）；(b) `policy.js` 并发/超时/节流常量存在且被 runner/适配器消费；(c) `rg -n "免费|无限|batch|批量" src/server/reverse-search` 0 命中；三个用例名齐备。
- **反例重放**：适配器新增 `searchAll`/`batch` 导出 → (a) 红；注释宣称「免费无限查询」→ (c) 红。负向规则全部可判红。

### F5 525 段2 断言载体错配＋G534 分支缺失 —— **闭合**

- `plan.md:361`（§6.4 段5）：拆为服务端断言（integration `tests/integration/reverse-search/view-artist.test.js`「525 既有画师按稳定身份定位」）＋前端两条 e2e（`tests/e2e/reverse-search/groups.spec.js`「525 侧栏打开并滚动定位」「525 被筛选过滤不假称定位」）；G534「不得假称已经定位」分支（命中 artistId 但被当前筛选过滤 → 真实提示＋保留列表位置）落地。
- **反例重放**：view-artist 命中 artistId=42 但被侧栏搜索词过滤 → e2e 断言可拒「假称定位」。

### F6 525 段4 负向断言漏 failed 桶 —— **闭合**

- `plan.md:363`（§6.4 段7）：统一负向断言——仅 `groups` 分组行提供「查看画师」入口，`conflict`/`unverified`/`failed` 三固定分区内按钮一律缺席（含来源未完整查询的 failed 图），用例「525 三固定分区无查看入口」。
- **反例重放**：timeout 图落 failed 桶 → 按统一断言按钮缺席，「身份确认绕道」反例可拒。

### F7 526 段2 关闭清理跨域负向无断言 —— **闭合**

- `plan.md:378`（§6.5 段7）：补「关闭会话后 `artist`/`artist_name`/`account`/`work`/`work_source`/`local_file` 行数与关闭前一致（closeImage/closeSession 只删本域行，526 段2 跨域负向）」，载体 `persistence.test.js`「526 关闭后他域行数不变」。
- **反例重放**：closeSession/closeImage 误删或级联触碰他域行 → 行数守恒断言红。原始图片文件层由 §6.1 段8（文件 mtime/sha256 不变）＋§6.2 段7（runner 全程零 fs 写调用）覆盖（文件层在关闭动作后无直接断言，见观察 O2-1，非阻断）。

### F8 「充分核实」操作化未标 `[选择]` —— **闭合**

- `plan.md:413`：S-16 完整登记——选择内容（来源服务返回的可追踪元数据：originalUrl 非转载/索引链主机＋author 可归属，即视为完成必要核对）、理由（无外站复核通道 S-01、形状判定可确定性断言、原件未写定该形状判据）、替代方案（抓取候选页复核作者，与 S-01 冲突故不取）。assess 步骤 6 与 S-16 对应一致。

### F9 attempt「终态」未定义、失败来源无重试路径 —— **闭合**

- `plan.md:112-116`（§2.6）：先于跳过语义定义状态机——**取值**：终态＝assess verdict ∈ {'verified_original','index_only','insufficient'} ＋ `not_queried(reason)` 检查点行；非终态＝'unavailable'（timeout/429/连接/风控）。**迁移**：唯一入口为 runner 落账 upsert；已有终态 → 跳过不重复请求；已有 'unavailable' → 重查（先落新 attempt 再判）并 upsert 覆盖，为失败来源唯一待重试路径；resetAttempts 仅内容变更命中时整体清空。`plan.md:119`（流程行）、`plan.md:138`（`firstPendingSource`＝首个非终态来源）、`plan.md:377`（§6.5 段6 补「526 失败来源恢复后被重查」用例）。
- **一致性**：终态不落列——由 state.js 重放 `assessSourceResult` 从持久化的 outcome/candidates 派生（§2.7「直接调用 RS/ASSESS，不复制判定」），与 §2.10 `rs_attempt.state` 两值枚举（'queried'/'not_queried'）无冲突。
- **反例重放**：timeout 图 → attempt 'unavailable'（非终态）→ 关会话重开 → run → `firstPendingSource` 指向该来源 → 重查并 upsert。526 段1「待重试」与段3「恢复未决待办」有可运行机制。

## 2 结构四子条全量核（本轮按最高要求原文）

- **依赖接口不依赖实现：PASS。** §2 开头「全部具名导出；不读写他域内部字段」；§5 消费面全部指向既有导出函数（`naming.js#isImageFileName`、`yandere.js#createMoebooruClient`、`failure.js#outcomeFromResponse`、`identity/repository.js` 只读定位、`db.js#withTransaction`、`web/api.js`、`parseHash`）；适配器只 import 通道导出（`httpGet`/`httpPostForm`），§6.6 白名单逐行登记且「无遗漏、无多余」可断言；前端仅父子事件契约（PanelHeader 发既有事件 → ArtistPanel 转 hash），不深引用内部。
- **单一职责：PASS。** §4.1/4.2/4.3 每文件一句；`policy.js` 职责行扩为「来源主机白名单、转载图库主机集与超时/节流常量」仍属「冻结策略常量」一句职责，无「还…还…」。
- **组合优先于继承：PASS。** §2 声明＋全文无新增 `extends`，全部工厂函数＋注入。
- **状态纪律：PASS。** §3.1 登记两处（`RS/REPO` 三表、`RS/RUN.inFlight`）；豁免名单 `store.js`/`panel-stream.js` 在 §3.2「不改」；§3.3 纯函数清单与 §2 声明一致；整改未新增模块级可变状态。
- **单文件 20 KB：PASS。** §6.6 gate `count=0`；§4 预拆无超限预判；方案无压缩/代码生成/`--no-verify`/上调阈值类表述；新文件均为小文件。

## 3 I1—I4 逐项表态

- **I1 改动完备性：成立。** F1—F9 每条在方案均有对应改动行（见 §1 各条行号），观察项 O1（`plan.md:62` outcome 直通 failure）、O3（`plan.md:319` attempt 落账指针）、O4（`plan.md:266` PanelHeader 显隐归属）、O5（`plan.md:380` run 幂等用例）、O6（`plan.md:198` close 并发语义）同步落地；O2/O7 按一审原文属回填阶段事项，不整改正确。
- **I2 红→绿复现：成立。** 九条原反例在新文本下全部转绿（各条「反例重放」段）；无一条仅改措辞而不改判定面。
- **I3 消费端反证：成立。** `httpGet` 签名与返回字段不变（B02—B05 调用方零改动）；verdict 保持四值联合，`state.js`/`grouping.js` 消费面不破坏；`identityOfCandidate` 为本批新增接口、删 danbooru 映射无既有消费方受损；egress 白名单既有测试机制不改、只加登记行。
- **I4 增量资格：成立。** 一审 r1 FAIL 后整改重审，链型「一审全量 fail→整改→一审增量」；改动为内容层，回一审正确；候选与派单一致（指纹复测同）。

## 4 义务段覆盖（48 段逐一）

§6.1—§6.5 表格全量复读：522 段1—12、523 段1—8、524 段1—9、525 段1—10、526 段1—9 逐段在表，无「同上」「略」；choice/topic/`rule:`/effectiveness 元数据段显式标「—」不冒充断言；整改只增改断言行、未删段行。判据回原件：F1/F3 的义务引用（523 段2「Yande 等」、524 段2 禁止归组清单）与 `D:/tmp/b09-obligations.md` 原文逐字相符。

## 5 观察项（不占 FAIL，共 3 条）

- O2-1：§6.5 段7 行数守恒断言覆盖 DB 表；用户文件夹内原始图片文件在「关闭会话」动作后无直接断言（现由 §6.1 段8＋§6.2 段7 间接覆盖）。建议施工时在 persistence 测试关闭步骤后再验一次文件 mtime/sha256，非阻断。
- O2-2：§6.1 段10(c) 的 rg 模式在 markdown 表格内以 `\|` 转义呈现；实跑命令须用未转义管道 `免费|无限|batch|批量`，执行时注意。
- O2-3：runner 逐 source 判「已有终态/已有 unavailable」的谓词实现位置未点名（§2.6 定义在、§2.7 `firstPendingSource` 在）；建议实现时终态谓词放 `state.js`（与状态派生同一判定源），避免 runner 私有第二份。

## 6 结论

F1—F9 逐条闭合（每条均给方案:行与反例重放）；结构四子条全量 PASS；I1—I4 成立；48 义务段逐一有落点；指纹自洽；新观察 3 条不阻断。

B09_PLAN_FIRST_REVIEW_R2_INCREMENTAL: PASS/3
