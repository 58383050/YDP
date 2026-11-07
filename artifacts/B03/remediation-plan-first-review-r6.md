# B03 整改方案 r3 一审报告 r6（针对二审 remediation-plan-second-review-r2 的四项：R2-01 / R2-02 / R2-03 / R2-N09）

- 审核身份：非 GPT 独立只读一审，第 6 轮；来源执行助手 ID 18；审核账号/模型 custom:workbuddy-cn2 / glm-5.3-flash（独立审核会话，与作者同模型不同会话）。本轮未创建子代理、未调用 Codex、未修改任何既有文件；唯一写入为本报告。
- 审核会话：本轮独立只读审核会话（WB国内2 GLM 5.3F 一审审核）。
- 依据：项目最高要求五项（AGENTS.md 顶部，优先于其余条款）；`remediation-plan-second-review-r2.md`（39,075 B / `E78758190D1E4877C7A1FC34FECC7CF9A369BD4650BA7E541CE46363AA75CBDF`，本席重算一致）的 R2-01、R2-02、R2-03、R2-N09 及 N09 段验收句；`stage-acceptance.md` 方案准入 P1—P5 与非阻断边界；`first-review.md`。
- 方法声明：以下每项判定均以本席亲手命令输出或亲手读取的行号为准，不采信作者自述；`remediation-plan-r3.md` 887 行全文通读。

## 一、审核对象哈希重算（派单值 vs 本席实测）

| 对象 | 派单值 | 本席实测 | 判定 |
|---|---|---|---|
| `artifacts/B03/remediation-plan-r3.md` | 116,094 B / 7BF83CD4C3BA7CE0C3B3362070ED85875A420016BF7FBF759F6B6E0332F265B9 / 887 行 | 116,094 B / 7BF83CD4C3BA7CE0C3B3362070ED85875A420016BF7FBF759F6B6E0332F265B9 / 887 行 | 一致 |
| `artifacts/B03/construction-plan.md` | 59,964 B / F3410B02801A60CC96CBD4D03882CAAA989C99D0C004F51164CD638138D728DD | 同 | 一致 |
| `artifacts/B03/fill.json` | 194,675 B / 3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB | 同 | 一致 |

## 二、总裁定

**FIRST_REVIEW_PASS**（四项二审问题全部独立收口；一项非阻断登记，见 §十）。

## 三、五项逐条表态（项目最高要求）

| # | 判据 | 表态 | 本席证据 |
|---|---|---|---|
| 1 | 功能完整 | 成立 | 本轮四项整改均有可执行落点与验收面：§6.3②—④（r3:669）直接领域调用回滚断言、§10.1 G0 统一 `$dst` 流程（r3:782—812）、seq 56 三子项（r3:429—431）、N09 存在性验收（r3:766—776）；§9.3 基线本席亲跑 32 seq / 50 用例与方案一致；G4 完整命令亲跑 `tests 5 / pass 5 / exit=0` 与方案声称一致，且方案已把该输出定性为「不是验证证据」（r3:776、815、831） |
| 2 | 模块化 | 成立 | §6.2 表 r3:659—663 为名称域五个复合函数各列一行，r3:665 明写「全部在名称领域内部各自包进同一个 `repo.transaction`，复用 §6.1 唯一 `withTransaction`」；r3:341 同口径并明写「不下放到测试或路由层」；本席内存复现证实：直接领域调用（不经 HTTP、不经外层事务）下故障注入回滚成立，SAVEPOINT 嵌套与 depth 复位正常（§五 T1—T7）。import 图条款（r3:346）未回退 |
| 3 | 禁止补丁套补丁 | 成立 | R2-01 的修法是把既有五个复合写入纳入同一事务原语（复用 R06 唯一实现，自证 r3:190「仅 db.js」），不是新增旁路或第二套事务；R2-02 的修法是统一命名消除错位，不新增包装层；「删除封面」虚构断言按根因删除而非注释屏蔽；未发现本轮引入任何兼容层/覆写 |
| 4 | 禁止给不存在的东西加判定、校验 | 成立 | 「删除封面」运行时断言已删（全文仅存删除指令与负向自证 r3:420/428/436/702/728），seq 56 三子项全部用已有能力或真实 0 命中枚举，无虚构操作；N09 明写 5/5「不是验证证据」，不给未落盘文件加假绿判定；G0 的判断（`$LASTEXITCODE` 与 `Test-Path`）只作用于真实存在的副本 |
| 5 | 必须留下良好的修改空间 | 成立 | 复制目标=校验目标=恢复目标统一为同一 `$dst` 基名（同一事实一处表示，r3:782/808/812）；事务实现全仓单点；名称域五行各自成行、不合并记账；§1.2 半径口径与逐项重算表未回退。已知瑕疵：P 修订对照表的「落点行号」多处错位（§六），属导航性缺陷，不构成本项违反（该表不承载判定事实，行号错位不产生「同一事实两份表示」） |

## 四、R2-01 / R2-02 / R2-03 / R2-N09 验收表

| 项 | 本席独立证据（行号 / 命令输出） | 判定 |
|---|---|---|
| R2-01（S02 残余：名称域复合写入无事务） | ① 覆盖性：r3:659—663 五行分别对应 `renamePlatformAccount` / `applyArtistNames` / `renameArtist` / `falsifyAlias` / `restoreAlias`，与 `src/server/identity/names.js` 实读（14—89 行）的复合内容逐条吻合（applyArtistNames=多次 upsertPlatformName+setCurrentName；renameArtist=setCurrentName 底层多写；renamePlatformAccount=updateAccount+addName+upsertPlatformName+setCurrentName+读回；falsifyAlias/restoreAlias=setAliasFalsified+addEvent），未合并为「名称域操作」一行；② 单一实现：r3:665「复用 §6.1 唯一 `withTransaction`」+ r3:190 自证（BEGIN/COMMIT/ROLLBACK/SAVEPOINT/withTransaction 仅 db.js）——未引入第二套事务实现；③ 落点在领域：r3:341/665「名称领域内部」「不下放到测试或路由层」，§6.3②—④ 明写「直接领域调用，不经 HTTP、不经 applyAccountChange 外事务」；④ 可观察性：names.test.js（integration）16/33/43/79 行实读恰为 applyArtistNames/falsifyAlias/restoreAlias/renameArtist 四处直接领域调用；§9.2 R06 行（r3:714）含「falsifyAlias/restoreAlias + 事件写失败 → 状态与事件同步回滚」「改名插名失败 → currentName 保持旧值」；⑤ 本席内存复现（§五）：按 §6.1 原样实现 + 名称域内包事务 + 触发器故障注入，14 项断言 ALL_PASS——事件写失败后 `is_falsified` 保持旧值且事件数不变、插名失败后 `currentName` 保持旧值且零残留、SAVEPOINT 嵌套回滚成立、失败后连接与 depth 复位正常 | 已收口 |
| R2-02（S06：备份复制与校验路径不一致） | ① r3:782 明写「复制目标 = 校验目标 = 恢复目标」；② 静态求值（同二审 E-S06 方法，纯字符串，不触碰 `.data/`）：`$parts` 三件 to 分别为 `$dst`、`$dst-wal`、`$dst-shm`，COPY_TARGETS_SAME_BASE=True；node 校验参数即 `$dst`，CHECK_EQUALS_COPY_MAIN=True（二审 E-S06 的 TARGETS_EQUAL=False 错位已消除）；③ 判断非顺序执行：r3:802 `if ($LASTEXITCODE -ne 0) { throw 'G0 副本一致性校验未通过，禁止删除原件' }`、r3:804 `Test-Path` 存在性断言，位于 `Remove-Item`（r3:805）之前；④ 沙箱动态验证（TEMP 目录，不碰 `.data/`）：正例 uv=4 → `G0_CHECK_OK` → 三件副本齐备 → 原件删除（originals_left=False, copies_present=True）；反例 uv=3 → stderr `G0_CHECK_FAIL ok 3`、node exit=1 → PowerShell throw → 原件与 WAL 保留（original_B_still_exists=True）；⑤ r3:808 明写「删除未备份 WAL 的写法已删除」；恢复步骤 r3:812 按 `$dst` 基名反向映射三件原名 | 已收口 |
| R2-03（S05：seq 56「删除封面」断言无对应操作） | ① 全文检索「删除封面」：仅 r3:420/428/436/702/728 五处，均为「删除该断言」的指令或负向自证（`rg -n "删除封面" tests → 0`），无任何保留的运行时删除封面断言；② 三子项各自可执行（r3:429—431）：(1) 静态枚举 0 命中（schema/web 无固定代表作品/封面列与控件，搜索式断言）；(2) 清单式断言落在 routes.test.js，用已有 `GET /api/artists` 列出画师、`PATCH /api/accounts/:id` 改名与归档读回生效，不新增端点；(3) 不新增分类/重点标记/单图收藏（搜索式 0 命中）；③ 无虚构操作：子项 (2) 全部使用现有端点，(1)(3) 为真实 0 命中核验；schema-negative 不再钉任何端点路径（r3:430/432/436），端点存在性由 routes.test.js 单独负责（S05 收口） | 已收口（二审局部 BLOCKED 解除） |
| R2-N09（非阻断，交付条件） | ① 验收句落入 §10.1：二审 r2:71 句与本席实读 r3:766 逐字比对——正文逐字一致，唯一差异是把「执行 R:753 的完整命令」改为「执行完整命令」，因 R:753 是二审对旧候选自身的行号引用（r3 中 G4 命令已移至 763），且 r3:774 明确定义「『完整命令』即 G4 行的四路径命令」，属消除陈旧引用的必要适配，语义与约束无衰减；② 存在性检查命令 r3:771 与二审 r2:76 逐字节一致（`throw 'G4 承接测试未落盘'`）；③ 按文件取证：r3:774「各自用例名/计数出现在 node --test 输出中，不是只看一条总 pass 数」、r3:775 m01-tree 须含两路径+字节+SHA256；④ 「以 5 例为验证证据」类表述已删：r3:776「不得以固定 5 例或任一总用例计数代替上述按文件核验」、r3:815「不作验证证据」、r3:831 同向，全文仅存否定式；⑤ 本席实测：两承接文件 `Test-Path` 均 False 时亲跑完整 G4 命令 → `tests 5 / pass 5 / fail 0 / exit=0`，与方案及二审实测一致，证明方案对该输出的否定定性符合事实 | 已收口（交付条件已落入 §10.1，可执行） |

## 五、内存复现输出（必核项 A；`node --input-type=module -`，stdin 注入，未写任何文件；`:memory:` 库）

复现体：按 r3:620—638 原样实现 `withTransaction`（WeakMap depth + BEGIN IMMEDIATE/SAVEPOINT/RELEASE/ROLLBACK TO），按 §3.1 最小 schema 建 `artist`/`artist_name`/`identity_event`，名称域函数按 §6.2/§6.3 在领域内部包 `repo.transaction`，故障注入用 `CREATE TRIGGER … RAISE(ABORT)`（临时触发器，用完即 DROP）。控制台中文标签因终端编码显示为问号，PASS/FAIL 标记与汇总不受影响：

```text
PASS | T1 falsifyAlias 成功：is_falsified=1
PASS | T1 事件 1 条
PASS | T2 restoreAlias 成功：is_falsified=0
PASS | T3 falsifyAlias 事件写失败 → 抛错
PASS | T3 is_falsified 保持调用前旧值（同步回滚）
PASS | T3 事件数不变（审计不分裂）
PASS | T4 renameArtist 插名失败 → 抛错
PASS | T4 currentName 保持旧值
PASS | T4 无半写入 former 行（零残留）
PASS | T5 applyArtistNames 插名失败 → 抛错
PASS | T5 画师 3 零残留
PASS | T6 外层失败照常抛出（内层 SAVEPOINT 不吞错）
PASS | T6 内层已 RELEASE 的写随外层 ROLLBACK 一并回滚
PASS | T7 事务失败后连接与 depth 复位正常，后续写成功
ALL_PASS   (exit=0)
```

结论：§6.1 的事务原语 + 名称域内部包事务，足以使 §6.3③（状态与事件同步回滚）与 §6.3④（`currentName` 保持旧值）在**直接领域调用**下可观察，R2-01 的整改设计成立。T6/T7 另证 SAVEPOINT 嵌套与失败后 depth 复位正确，支撑 r3:643「调用方无需感知」的声称。

## 六、行号抽查表（必核项 G；P 修订对照表「落点行号」列，共抽 13 处）

| 引用 | 实际内容 | 判定 |
|---|---|---|
| P01→L0410 | L410 = R17「验收口径（P12）」段首 | 错位（P01 内容实际在 L424—427） |
| P01→L0417 | L417 = R18 标题 | 节级锚定，可接受 |
| P02→L0152 | L152 = R03「测试影响」行 | 错位（R04 内容在 L161—163） |
| P03→L0599 | L599 = §5.1「不触发」行 | 错位（§5.3 在 L610—614） |
| P03→L0430 | L430 = R18 子项(2) | 错位（R19 夹具在 L446—450） |
| P05→L0063 | L63 = §1.2.1 标题 | 准确 |
| P06→L0736 | L736 = §9.3 基线 seq 行 | 错位（G 表在 L757—764） |
| P09→L0320 | L320 = 空行 | 错位（P09 内容在 L326） |
| P10→L0326 | L326 = R13a「测试影响」（即 P09 的内容） | 错位（R13b 在 L336—343） |
| P11→L0289 | L289 = R11b「删除/新增符号」 | 错位（R11c 在 L300） |
| P14→L0222 | L222 = R08 代码块 `afterBind(restored)` 行 | 准确 |
| P16→L0421 | L421 = R18「落点」行 | 准确 |
| P21→L0817 | L817 = G 组实测输出 ```text 围栏 | 错位（§11.3 在 L882—887） |

小结：13 处中 9 处错位、3 处准确、1 处节级可接受。定性：P 表行号系统性陈旧（疑似按修订前草稿行号填写后未同步）。**非阻断**——该表不承载任何判定事实，各 P 项的文字描述自足且 R 项定位明确；错位不改变任何判定的可核事实，按记录层性质处理。据此登记为 FR-N01（§十）。另核：r3 对**代码文件**的行号引用抽查无误——`names.test.js:16/33/43/79` 实读恰为四处直接领域调用（指 tests/integration/identity/ 侧；unit 侧同名文件仅 21 行、不含复合函数调用，按上下文指称无歧义）。

## 七、回归抽查表（必核项 E；上轮 PASS 项，抽 11 项）

| 项 | r3 现状证据 | 判定 |
|---|---|---|
| S01/N10 | r3:324 四业务字段白名单 + `evidence` 请求体丢弃 + 不读 `body.origin` + 不透传整包；r3:326 反例断言 `origin:'auto'` 仍落 `manual` 且画师 `confirmed`；r3:327 自证三条 | 未改坏 |
| S03 | 不新增自动合并：r3:293（边界）、450、600、720、729 一致 | 未改坏 |
| S04 | G2/G3/G4 显式文件列表 r3:761—763；本席亲跑 G4 命令 5/5/exit=0，与 r3:828 一致 | 未改坏 |
| S07 | r3:346 路径逐一列全、明写 PowerShell 不展开花括号 | 未改坏 |
| S08 | r3:231 `DELETE FROM artist\b|deleteArtist` 限定词保留；r3:178/676 config/http JSON 不计入 | 未改坏 |
| S09 | r3:371 bindingSnapshot 允许命中清单（夹具定义 + conflicts.test.js 4 处调用） | 未改坏 |
| S10 | r3:153 first_full_done「不以固定行数作通过条件」+ 13 行/3 文件实测背景保留 | 未改坏 |
| S11 | r3:3 「37 个文件（src 25 + tests 12）」口径保留 | 未改坏 |
| B1 | 分组形状契约：r3:100（测量(ii) 契约）、266（改法第 1 条）、719（R11a 承接断言「两键不互相吞并」）三处一致 | 未改坏 |
| B2 | r3:104—106 / 424：UI 两文件本批未建、不声称已对齐、只以 HTTP 端点 + 裁定一为据 | 未改坏 |
| 裁定四—七 | fill.json 本席解析：18 条 notes，notes[16]（0 基）逐字登记裁定四/五/六在案；r3:7 登记口径、R08（r3:218—228 裁定六归零回待识别 + 裁定七恢复按有效账号数重算）、§4.2（r3:581）、S14（r3:868）同口径 | 未改坏 |

## 八、§9.3 实测（必核项 F）

```
命令 1（seq 集合去重）：32 个 —— 11 12 56 58 67 72 537…564（与 r3:736 基线集合全等）
命令 2（用例总数 ^test\(）：50
```

与 r3:733「50 个用例、32 个 seq」一致，净覆盖基线可执行。

## 九、本席跑过的命令与结果（PASS 情形必列）

1. PowerShell 对三对象 + 二审 r2 报告重算字节数/SHA256 → 全部与派单及在案值一致（§一）。
2. `[System.IO.File]::ReadAllLines` 读 r3 全文 887 行 + 标题结构枚举 → 全文通读完成。
3. §9.3 两条命令（在工程根）→ 32 seq / 50 用例（§八）。
4. `node --test tests/integration/identity/routes.test.js tests/unit/identity/names.test.js tests/integration/identity/transaction.test.js tests/unit/identity/import-graph.test.js` → tests 5 / pass 5 / fail 0 / exit=0（两承接文件缺失时，与 r3:828 声称一致；未创建任何文件）。
5. `node --input-type=module -`（stdin）内存复现 §6.1 事务 + falsifyAlias/renameArtist/applyArtistNames 回滚 → ALL_PASS 14 断言（§五）。
6. G0 段纯路径静态求值 → COPY_TARGETS_SAME_BASE=True、CHECK_EQUALS_COPY_MAIN=True（§四 R2-02 行）。
7. G0 段 TEMP 沙箱动态验证（正例 uv=4 / 反例 uv=3）→ 校验过才删、校验败 throw 且原件保留（§四 R2-02 行）；沙箱已清理。
8. 行号抽查打印（L63/152/222/289/320/326/410/417/421/430/599/736/817/884）与 `tests/unit/identity/names.test.js`、`tests/integration/identity/names.test.js`、`src/server/identity/names.js` 实读。
9. `Test-Path` 两承接文件 → 均 False（与 r3:776「尚未落盘」声称一致）。
10. fill.json 解析：notes 共 18 条，notes[16]（0 基）含裁定四/五/六逐字登记。

## 十、非阻断登记（随报告移交主控）

- **FR-N01（非阻断，建议与下次候选修订一并处理）**：P 修订对照表「落点行号」列系统性错位（§六：13 处中 9 处错位），疑似按修订前草稿行号填写。修法：按现行 r3 行号重算该列（纯记录层改动，不改任何判定事实与结论）。不构成本轮 PASS 的条件。
- **验证上限（如实登记，非折扣项）**：本席未重放 857→887 行的逐字节增量 diff（857 行版本不在盘上、不在 git）；本轮以派单哈希绑定候选 + 887 行全文通读 + 四项问题区域逐一验证为据，未发现派单范围外无法解释的内容变化。该上限与二审 r2:93 的说明同级，不妨碍本轮实质判定。
- **未核验项（留施工层）**：G0 未在 `.data/` 真执行（只读边界；方案亦声明本轮未执行），停写/备份/校验/恢复的现场证据按 §10.1 在施工时留档；`npm test`/`npm run build`/三支校验器属 §10.2 施工后验证，本轮不适用。

## 十一、判定

- R2-01 / R2-02 / R2-03：**已收口**（本席独立取证，含内存复现与沙箱动态验证）。
- R2-N09：**已收口**（验收句落入 §10.1 且可执行；「5 例非证据」已明文化）。
- 上轮 PASS 项回归抽查 11 项：**全部未改坏**。
- **FIRST_REVIEW_PASS**。候选与派单哈希绑定一致；只有主控确认候选一致后才可提交二审；本席无权宣布最终交付 PASS。

---

（以下一行由本席在正文定稿后计算并追加；哈希与字节数均指**本行之前的全部正文**，主控可用「全文减去末行」复算。）

报告正文（不含本行）字节数 17,839 B；SHA256：`D9820FAEFDB325BD24879A95153ED50A97F586B852EA001C779D617C27039A45`。判定：**FIRST_REVIEW_PASS**。
