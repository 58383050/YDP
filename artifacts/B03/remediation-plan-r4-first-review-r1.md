# remediation-plan-r4 一审报告 r1

审核角色：独立一审（与作者不同会话，只读）。审核对象：`artifacts/B03/remediation-plan-r4.md`（方案增补，非代码）。
判据 = 项目最高要求五项（AGENTS.md 顶部原文）+ AGENTS.md §4 + 02 原件。本席未创建子代理、未改任何被审文件；本报告为唯一落盘文件。

## 1. 候选绑定

本席以 PowerShell `Get-FileHash -Algorithm SHA256` + `(Get-Item).Length` 自跑实测，与派单值逐字一致：

| 对象 | 实测字节 | 实测 SHA256 |
|---|---:|---|
| artifacts/B03/remediation-plan-r4.md | 40,316 | 39F36485450E1A97DB2BF89CA8E2E9E0E6FF8010B8C3A904B12FE16D51BF7CEB |
| artifacts/B03/code-second-review-r1.md | 31,737 | DD44B961560402530E16D6E037F1C9D9980ED4E287DEF86B940909A7E2B5F6AB |
| artifacts/B03/remediation-plan-r3.md | 121,540 | 12C17ABE87BE002BB4D6D7753F2038DCB3FEC48559C1E9E2B0008B7B745DD11C |
| artifacts/B03/candidates/m01-tree.txt | 4,132 | 275392AAC20305B8A6C1901A7011D16C6266DFB8CEACFB6359690A6B940A5DE7 |
| artifacts/B03/fill.json（核对未改） | 194,675 | 3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB |
| artifacts/B03/rule-table.md（核对未改） | 363,663 | FD68AC04F3C6BD35E2A98D1F951428CECC117128486E420D1D2B163A8DCD8253 |
| artifacts/B03/construction-plan.md（核对未改） | 59,964 | F3410B02801A60CC96CBD4D03882CAAA989C99D0C004F51164CD638138D728DD |

**审核绑定此哈希**（r4 为 40,316 B / `39F36485…1BF7CEB` / 348 行），不适用于任何后续字节变更。r4/二审/r3/m01-tree/fill.json 均与派单一致，r3 原件未动（证据只增不改成立）。

## 2. 结论

**FIRST_REVIEW_PASS（方案一审 PASS）**

依据：必判项 A—E 全部符合；主控 5 个疑点经本席独立推演与内存仿真复核，均不成立为阻断（逐条证据见 §4）；02 原件核对无写宽；`[选择]` 六处齐备、两处轻量补标建议列非阻断。阻断项 0，非阻断项 5。

关键验证手段（本席自跑，非转抄）：
- 复跑二审 §6.2 复现脚本（`node --input-type=module`，SQLite `:memory:`，不改盘上文件）：E01a `actual=WIKI_OLD`、E01b `actual=P_NEW`、E02 `formerNames=[]`、Y_OLD 行 `kind="platform" source="p"`——与 r4 §1.2 及二审 §6.2 数字逐字一致，阻断现象成立。
- **按 r4 §3.2/§3.3/§3.4 的算法在内存库做仿真实现**（内存内 `ALTER TABLE artist ADD COLUMN source_names` + 建部分唯一索引 + 按 §3.3/§3.4 重写 `ensureName/setSourceNames/setSourceName/currentSourceNames/setCurrentName/applyArtistNames/renamePlatformAccount`，不触碰任何盘上文件），三项全部得到期望值：

```text
E01a-plan  before=WIKI_NEW, actual=WIKI_NEW        （期望 WIKI_NEW）
E01b-plan  actual=Y_NAME                            （期望 Y_NAME）
E02-plan   formerAfterAll=["Y_OLD"]                 （无多余 former 行）
           currentName=Y_NEW, platformNames=["P_NEW","Y_NEW"]
           Y_OLD 行 kind="former" source="y"（未被覆写）
```

## 3. 必判项 A—E

| 编号 | r4 落点 | 实测/复核 | 判定 | 证据 |
|---|---|---|---|---|
| A-R2C-01 | §3.2(1)/§3.3/§3.4：`artist.source_names` 单一权威事实；`setSourceNames`(replace)/`setSourceName`(merge)/`currentSourceNames`(唯一读取)；两写入路径统一 `resolveStandardName(currentSourceNames())` | 仿真 E01a/E01b 均得期望值；改法落在既有 `repository.js`/`names.js` 职责内，非绕过层；删除 :46-54 双事实重建属根修 | 符合 | §3.4 步骤 4/5；仿真输出（§2） |
| A-R2C-02 | §3.2(2)/§3.3：`upsertPlatformName`→`ensureName`（命中即原样返回，绝不 UPDATE）；`kind` CHECK 收窄删 `platform`；`source` 仅 INSERT 写 | 仿真 E02：P 临时采用 former 名后该行 `kind="former"` 保持、`formerAfterAll=["Y_OLD"]`；改法直接消除「覆盖分类」根因，非描述现象 | 符合 | r4:126-134；仿真输出（§2） |
| A-R2C-03 | §4：四个 `require*` 并列于既有 `account-guard.js`，9 处→4 处，错误码字面量各 1 | 改前重复点逐一核实：`account_not_found`=guard:6+binding:255；`artist_not_found`=binding:20/58/90；`name_not_found`=names:73/84；`candidate_not_found`=binding:171/191（本席 Grep 复跑一致）；改后静态断言可核「各恰 1、全在 guard」 | 符合 | r4 §4.2 表；本席 Grep `src` `_not_found` = 9 命中 |
| A-R2C-04 | §5：撤 `uiState` export、删 4 个零消费者字段；保留 `panelOpen`+`togglePanel`（AppBar.vue:3/8/12 真实消费者） | 本席 Grep `src/web`：`uiState` src=2/tests=0、4 字段各 src=1/tests=0、`togglePanel` src=4——与 r4 §1.3 一致；§5.2 负向断言禁止假消费者 | 符合 | r4 §5.1-5.3；Grep 输出（togglePanel 4 命中） |
| B-第3项 | §3.2：001 一次成型（禁 005/006/ALTER）；`ensureName` 0 处 UPDATE 既有行；错误码 4 处收口 | 001 表头注释即「一次建全，不再由后续迁移补列」（001_identity.sql:1），二审 R01 同口径；仿真中 former 行经两次平台改名后 `kind` 未变，实证 0 UPDATE；`grep 'platform'` 现状 3 处（repository.js:82/86、001:12）与 r4 自证一致 | 符合 | r4 §3.6；001:1；仿真输出 |
| B-第4项 | §3.3 `currentSourceNames` 缺失/证伪返回 null；§4.2 四守卫返回行均被消费；§5 收窄不留无消费者面 | `resolveStandardName(names.js:7-13)` 既有空参语义即 null 形状，非新回退；`requireArtist/Name/Candidate` 调用方（binding:20/58/90/171/191、names:73/84）均消费返回行；§5.2 明令 tests 0 命中防假消费者 | 符合 | names.js:7-13；r4 §4.4/§5.3 |
| B-第5项 | 三事实各归一处：各来源当前名=`artist.source_names`；平台使用此名=绑定表；曾用标准名=`kind='former'` | `UNIQUE(artist_id,name)`（001:16）本就禁止同名两行，引用 id 不与 `name` 重复表示；kind='platform' 删除后冗余消除；改动半径=8 个既有文件、无新文件（§2 表逐行核实） | 符合 | 001:16；r4 §2/§3.6 |
| C | §6 断言：只验可观察行为与结构 | §6.1 断言 `currentName/formerNames/platformNames/searchArtists`；不写 `source_names` 内部值、不验部分索引存在；§6.2 明文「`[选择]` 不进入任何断言」（r4:301、315）；541 断言修订用可观察判据（三名字检索命中）替代 kind 枚举 | 符合 | r4:301/315/164 |
| D | §6.1 E01a/E01b/E02 覆盖连续操作序列 | 三段均走 `writeBinding→applyArtistNames→applyAccountChange` 连续领域调用（经 binding.js 真实入口），非纯函数参数测试；本席仿真复现三段全部通过，断言与方案改法自洽（E01a 前置 `currentName=WIKI_NEW`、E02 前置 `formerNames=["Y_OLD"]` 均先断言） | 符合 | r4:258-296；仿真输出（§2） |
| E | §7 本轮不处理守界 | NF2-01—NF2-04、seq 552 挂账、identity_event、/api/health、seq 539、用例名——逐项核对改法未涉及：binding.js:83 注释不在改动清单、无新增改名审计事件、无路由 grep 断言、无 R14 承接断言补写；改动全部落在 4 项阻断范围 | 符合 | r4 §7 表；§2 表 |

## 4. 主控 5 个疑点逐条复核

### 疑点 1（E02 是否产生多余 former 行）——不成立（方案已解决）

本席按 r4 §3.4 算法逐步推演 + 内存仿真实证：
- E02 两次 P 改名的旧显示名（P_OLD、Y_OLD）**都已存在于 `listNames`**（applyArtistNames 经 `ensureName` 插入 alias 行；Y_OLD 为 demote 后的 former 行），守卫 `!listNames.some(n=>n.name===oldName)`（r4:152，保留 names.js:41 原语义）使两条路径都不插新 former 行。
- P 临时采用 Y_OLD 时，`ensureName` 按 `(artist_id,name)` 命中既有 former 行**原样返回 id、绝不 UPDATE**，仿真终态 `formerAfterAll=["Y_OLD"]`、Y_OLD 行 `kind="former"`。
- 结论：`formerNames` 恰为 `["Y_OLD"]`，与 §6.1 E02 断言一致。旧显示名不在 listNames 时插入 former 行属 seq 556 plan(2)「历史别名保留」的既定行为，非污染。

### 疑点 2（部分唯一索引与 setCurrentName 两步 UPDATE 顺序）——不成立（实施无阻断，留一处显式化建议）

- r4:134 明文「保留『旧 current → former、目标行 → current、is_falsified=0』语义」，即现行 `repository.js:92→94` 的**先 demote 后 promote** 顺序。
- 本席双向实测：在内存库建 `CREATE UNIQUE INDEX artist_name_one_current ON artist_name(artist_id) WHERE kind='current'` 后，先 promote 再 demote **触发** `UNIQUE constraint failed: artist_name.artist_id`；r4 顺序（先 demote）在 E01a/E01b/E02 全程未触发索引。
- 结论：顺序已被「保留语义」锁定在安全方向，不构成实施阻断；建议编码时显式保持语句顺序（NFR4-02）。

### 疑点 3（收口范围扩大到 candidate_not_found 是否越权）——不是越权，属合理补齐

- 二审 R2C-03「必须整改」原文：「restoreAccount 复用现有 requireAccount；**其余重复错误码/同语义存在性规则在既有职责内收口**，不另加错误框架、补丁文件或外层预检」（code-second-review-r1.md:76）。`candidate_not_found` 的两处（binding.js:171/191）与另三码完全同语义（`get*()+if(!x) throw notFound`）。
- 该收口不新增产品行为、不新增公开面，只消除同类重复；留而不收反而会复现二审对 R13b 的同类判定（r4:186 理由成立，替代方案已给）。
- 结论：授权范围内，非修改半径扩散。

### 疑点 4（source_names 指 former 行的语义是否与 02 一致）——一致

- P 平台临时采用某名时，该名同时是「p 来源当前名」（account.display_name 已同步为该名，r4 §3.4 步骤 2/4）与「曾为标准名」（kind='former'）。`UNIQUE(artist_id,name)`（001:16）本就要求复用同一行，两个独立事实并存于一行且互不覆盖——这正是 R2C-02 的根修目标（现行缺陷是 kind 覆写抹掉其一）。
- `currentSourceNames` 只跳过 `is_falsified`、不排除 former：与 72「证伪退出检索与身份辅助判断」对齐（names.test.js:27 同口径），且未证伪的曾用名仍是该来源的有效名。E02 中 `resolveStandardName({y:'Y_NEW', p:'Y_OLD'})` 取 Y_NEW，GM-005/243 的 Y>D>P、YWiki 第一优先语义不变（本席已核 `02_现行规则原件_已修正/GM_F01.json` list[4]/list[25]/list[26]/list[27]/list[19]/list[13] 原文及 rule-table seq 541/550/556/562/563/564 行）。
- 结论：与 02 原件语义一致，无写宽。

### 疑点 5（改 names.test.js:19-21 既有断言 + 有无漏列失败用例）——属边界内，且影响清单完整

- `platform` 取值从 CHECK 删除后 names.test.js:21 必然失败，改断言是 schema 收窄的必然结果；只改断言不改用例名，且新断言回到 seq 541 验(3) 的可观察判据（`listNames` 恰 3 行 + `kind='current'` 恰 1 + 三名字 `searchArtists` 命中），rule-table seq 541 行判据未变。
- 本席 Grep 复核**无漏列**：tests 中引用 `'platform'` kind 的仅有 names.test.js:21 一处；`transaction.test.js:22` 的 `r.kind` 用实际值比较（写入值均为 alias/former/current，R06 各用例经回滚不改形状，仿真核过 renamePlatformAccount/applyArtistNames/renameArtist 三条插名失败路径仍抛 `/name_insert_failed/`）；`schema-negative.test.js:111` 仅断言列存在仍成立；`routes.test.js:146-177` 的 getAccount 计数（200 路径 2 次/404 路径 1 次）在新流程下不变（requireAccount 1 次 + 结果读取 1 次）；`repository.test.js:119-136`（556 改名）在新算法下 standardName='新名'、旧名检索命中，零改动成立。

## 5. `[选择]` 清单

已标六处，均「理由 + 替代方案」齐备，不越权：

| 位置 | 内容 | 理由（文档所给） | 替代方案（文档所给） | 判定 |
|---|---|---|---|---|
| §3.2（r4:106-120） | schema 在 001 一次成型 | 零基线新工程、禁后置迁移；001:1 表头即此口径 | (a) 布尔列组 (b) 另建映射表 (c) 四 FK 列 (d) 只改 upsert | 该标；不越权 |
| §3.2(1)（r4:110） | source_names 存 `artist_name.id` 非字符串 | 不与 `artist_name.name` 重复表示同一事实（第 5 项） | 隐含替代=存字符串（已在理由中对比排除） | 该标；不越权 |
| §4.1（r4:186） | 收口范围含 `candidate_not_found` | 第 3 项单一权威；二审整改授权「其余同语义收口」 | 只收派单点名三码 | 该标；不越权 |
| §4.1（r4:187） | 保留文件名 account-guard.js | 避免改 m01-tree 与全部 import 边 | 改名 guards.js | 该标；不越权 |
| §5.1（r4:222-229） | 撤 export + 删 4 字段、保留 panelOpen/togglePanel | 第 4 项；togglePanel 有真实消费者，删则牵动 .vue 且属提前建 M5 | (a) 只删字段 (b) 连 togglePanel 删 (c) 造假消费者 | 该标；不越权 |
| §5.1（r4:228） | 保留 Vue.observable 包装 | panelOpen 仍被 toggle；改纯布尔须连 import 一起动 | 模块内纯布尔 | 该标；不越权 |

该标未标（两处，均轻量、均非阻断）：

| 编号 | 位置 | 内容 | 为何非阻断 |
|---|---|---|---|
| U1 | §3.2(2)/§3.3（r4:111、134） | `source` 列本轮起只在新行 INSERT 时写、绝不 UPDATE（含 `setCurrentName` 去掉 `UPDATE ... source=?`） | 实质是 R2C-02「绝不 UPDATE 既有行」根修的一致延伸，方向比现状更保守；72 的出处留存口径支持；无任何规则或既有用例钉住旧的 source 覆写行为（本席核查 names/transaction/repository/routes 各测试无此断言）。理由与试验引用已随文写出，只缺标签与替代方案形式。建议编码阶段补标。 |
| U2 | §3.3（r4:129、133） | `setSourceNames` 的 REPLACE 语义（缺失键=该来源当前名清空）与 `currentSourceNames`「排除证伪不排除 former」 | REPLACE 与既有 `resolveStandardName(sources)` 的缺席键语义一致（缺席=该来源当前无名），并合于 GM-243「最新画师名」；排除证伪对齐 72。理由与后果已随文写出（r4:129、133），只缺标签与替代方案形式。建议编码阶段补标。 |

另：§0 第 13 行预告 `[选择]` 出现在「§3.2、§3.3、§4.1、§5.1」，实际 §3.3 无标签——文档指针不一致，随 U1/U2 补标一并理顺（记录层）。

## 6. 阻断项

无（FR4-01 起空缺）。

## 7. 非阻断项

| 编号 | 现象 | 为何非阻断 |
|---|---|---|
| NFR4-01 | §5 的 U1/U2 两处工程决定未带 `[选择]` 标签；§0:13 指针与 §3.3 实际不符 | 记录层文字缺口；实质理由/后果/方向均已随文写出且不进验收断言（r4:301、315）。补标即可，不影响五项成立。 |
| NFR4-02 | r4:134 未显式写出「promote 必须后于 demote」，只写「保留语义」 | 现行实现（repository.js:92→94）已是安全顺序，语义保留即锁定；本席实测反向顺序才触发唯一索引（复现：内存库建 `artist_name_one_current` 后先 promote 后 demote → `UNIQUE constraint failed: artist_name.artist_id`）。建议编码时保持语句顺序并可在编码报告注明。 |
| NFR4-03 | 未覆盖组合的行为变化：`renameArtist` 人工改名后若再发生平台改名，标准名会按 `source_names` 回到 y 快照名；现行实现该组合取 P 名（现行 y 事实只从账号行读，已丢） | 该组合不在 E01a/E01b/E02 与既有用例内；新行为恰是 seq 541/556 plan(2)「按命名优先级重算」的字面要求（y 来源当前名仍在，Y>D>P 取 Y），无规则钉住旧结果。属现行同类缺陷（R2C-01 家族）的顺势修正。建议编码阶段对此组合补一条可观察断言或登记说明，不强制。 |
| NFR4-04 | `applyArtistNames` 的 REPLACE 可能以新快照覆盖某来源当前名，造成与 `account.display_name` 暂态分歧 | GM-130（seq 551）允许同画师同平台多账号，单靠账号行推不出「平台来源名」，两者本就是不同事实（快照聚合 vs 账号显示名）；同类分歧现行已存在（upsertPlatformName 写名称行不动账号行）；抓取快照接入属 M2/B 后续批，本轮不扩半径。 |
| NFR4-05 | §3.5 修订后的 541 断言仍含 `kind==='current'` 恰 1 行，处于「行为/拓扑」边界 | `kind` 是领域公开形状（`listNames` 返回、`hoverNames` 语义依赖），且主判据（三名字 `searchArtists` 命中、总行数 3）已断言；不构成「验存储拓扑」，登记备二审复核口径。 |

## 8. 五项逐条表态（针对 r4 方案设计，按方案施工后成立）

| # | 最高要求 | 表态 | 一句理由 |
|---|---|---|---|
| 1 | 功能完整 | PASS | 4 项阻断各给「文件/怎么算/怎么验」；E01a/E01b/E02 经本席内存仿真全部得到期望值；既有用例影响清单经 Grep 核实完整（仅 names.test.js:21 需改且已列），seq 集合不减。 |
| 2 | 模块化 | PASS | 改动限于 001/repository/names/account-guard/binding/store 既有分层，无新增 import 边；守卫与 `currentSourceNames` 均可内存库脱离 UI 测试（本席仿真即证）。 |
| 3 | 禁止补丁套补丁 | PASS | schema 只在 001 一次成型、无 005/006/ALTER；`ensureName` 0 处 UPDATE 既有行（仿真实证 former 行不被覆写）；错误码 9→4 各 1 处；无覆盖层/旁路/兼容分支。 |
| 4 | 禁止给不存在的东西加判定校验 | PASS | 撤无消费者公开导出、删 4 个零消费者字段并负向断言防假消费者；四守卫返回行均有真实调用方消费；`currentSourceNames` 空值沿用 `resolveStandardName` 既有形状，非新回退。 |
| 5 | 必须留下良好的修改空间 | PASS | 三事实各归一处（source_names / 绑定表 / kind='former'）；新增来源只改键集合、新增实体只加一个并列守卫；改动半径 8 个既有文件、无新文件；`UNIQUE(artist_id,name)` 使 id 引用不重复表示名字事实。 |

**最终结论：FIRST_REVIEW_PASS。** 本报告不等于代码 PASS：r4 方案两审通过后方可派编码席施工；施工改 `src/`/`tests/`/001 为内容层，须按 AGENTS.md §5 重算 m01-tree 重绑定并回一审、二审。
