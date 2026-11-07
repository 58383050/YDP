# B03 独立代码二审 r1

本席实测 artifacts/B03/candidates/m01-tree.txt 为 **41 行 / 4,132 B / SHA256 275392AAC20305B8A6C1901A7011D16C6266DFB8CEACFB6359690A6B940A5DE7**。逐文件重算字节数和 SHA256，41/41 匹配，差异 0；src/、tests/ 实际 37 文件，加指定根配置 4 文件，漏登 0、过期登记 0。**审核绑定此哈希**及其逐行登记的文件字节，不适用于任何后续内容变更。

审核日期：2026-11-05。角色：独立二审，只读；未创建子代理，未参与整改。

## 1. 候选绑定与范围

| 对象 | 实测字节 | 实测 SHA256 |
|---|---:|---|
| artifacts/B03/candidates/m01-tree.txt | 4,132 | 275392AAC20305B8A6C1901A7011D16C6266DFB8CEACFB6359690A6B940A5DE7 |
| artifacts/B03/remediation-plan-r3.md | 121,540 | 12C17ABE87BE002BB4D6D7753F2038DCB3FEC48559C1E9E2B0008B7B745DD11C |
| artifacts/B03/construction-plan.md | 59,964 | F3410B02801A60CC96CBD4D03882CAAA989C99D0C004F51164CD638138D728DD |
| artifacts/B03/fill.json | 194,675 | 3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB |
| artifacts/B03/code-first-review-r1.md | 23,872 | 67510B34F408ABC0D17D214FBD3F156B0A85A03FA4CF882B4ADC42FCE3037E70 |

以上均与派单一致。开工核验、复现后核验及续接后写报告前核验，清单与全部候选文件保持一致；fill.json 哈希保持一致。

审核覆盖全部 37 个 src/、tests/ 文件（共 3,101 行，含空行），以及 package.json、package-lock.json、vite.config.js、playwright.config.js。锁文件以 JSON 全量解析核对：lockfileVersion=3，96 个 packages 条目，根依赖与 package.json 一致，已登记 resolved 地址均为 npm 官方 registry。没有用一审 PASS 替代代码核查。

本次对象为 M0/M1 代码及 R01—R19 整改。B03 仍有 196 条判定记录；本报告不把阶段审转换成 B03 全批完成。施工方案 §8 将界面锚点和部分展示验收留到 M5，完整收口留到 M6；没有界面时的静态零命中不能证明对应交互已经验收。

判据依次取当前用户指令、AGENTS.md 顶部五项、06 后发工程决定、09 有效裁决、02 原件。方案用于核对改法与承接证据，不能以方案自洽或历史过审豁免最高要求。

## 2. 结论

**FAIL**

确认 **4 项阻断**：R2C-01、R2C-02 是一审漏判的名称域功能缺陷；R2C-03 为一审 NF-01 应升级的结构缺陷；R2C-04 为一审 NF-04 中确有无消费者公开面的部分。

R12、R13a 和 R14 点名的删除项已经落地；事务和依赖图测试能被反向构造打红。但这些成立不能抵消名称规则失败及第 3—5 项约束未满足。

验证边界：本席运行的完整测试进程报告 85/85，但身份测试夹具在内存装载时替换为内存数据库，且原计划的名称过滤未生效；不能记作原始无改装测试命令的执行证据。Vite 通过的是 write=false、configFile=false 的内存构建，原始 CLI build 未执行。详见 §6.3，未将这些差异隐去或转述为原命令全绿。

## 3. 阻断项

### R2C-01 标准名重算读错当前来源事实，回退旧 YWiki 名或低优先级名

- **位置**：src/server/identity/names.js:46—54；repository.js:53—57、78—98。
- **现象**：renamePlatformAccount 用名称列表中第一条未证伪的 ywiki 记录作为当前 YWiki 名，未排除 former；Y/D/P 名则只从账号行重建，丢掉 applyArtistNames 已保存但尚无对应账号行的来源名。
- **复现命令**：执行 §6.2 的 PowerShell 整段，观察 E01a、E01b。全程使用 SQLite :memory:。
- **期望**：E01a 修改 P 显示名后，标准名仍为最新 WIKI_NEW；E01b 已登记 Y_NAME 时，修改 P 名仍按 Y>D>P 保持 Y_NAME。
- **实际**：E01a 标准名从 WIKI_NEW 退回 WIKI_OLD；E01b 从 Y_NAME 改为 P_NEW。
- **判据出处**：02/GM_F01.json 的 GM-243（seq 562，list[25]）、GM-005（seq 541，list[4]）；seq 556 的改名重算落点见 rule-table 对应行。原件没有授权改低优先级账号时回退标准名。
- **违反**：最高要求 **1、5**。resolveStandardName 的纯函数优先级正确，但调用方输入已选错；同一来源的“当前名”在两条写入路径上按不同事实重建。
- **必须整改**：在既有名称域与仓储职责内统一当前来源名的读取、历史保留和重算。不能用读取第一条历史别名或增加事后纠偏步骤修补。补本项两个连续操作的回归断言，不能只测纯函数参数优先级。

一审只验证了单次输入及一次改名，未覆盖“更新 YWiki 后再改平台名”与“来源名已登记但账号尚未建立”的组合。现有 85 例全绿不能证明这两项成立。

### R2C-02 既有曾用标准名被平台别名写入覆盖分类，随后从悬停数据消失

- **位置**：repository.js:78—86，尤其 :81—82；names.js:41—45、92—103。
- **现象**：upsertPlatformName 会把既有 former 记录改为 platform。之后该平台再次改名时，renamePlatformAccount 见旧名记录已存在便不再登记 former；hoverNames 只读 former 行及账号当前显示名，漏掉真实曾用标准名。
- **复现命令**：执行 §6.2，观察 E02。先以 Y_OLD 为标准名，Y 账号改为 Y_NEW；P 账号临时改为 Y_OLD，再改为 P_NEW。
- **期望**：最终标准名为 Y_NEW，悬停仍包含曾用标准名 Y_OLD；历史行不能因另一个平台曾采用同名而失去历史身份。
- **实际**：Y 第一次改名后 formerNames=["Y_OLD"]；完成两次 P 改名后 formerNames=[]，platformNames=["P_NEW","Y_NEW"]。Y_OLD 行仍在、检索仍命中，但 kind 已被改成 platform，悬停完全不包含它。
- **判据出处**：02/GM_F01.json 的 GM-295（seq 564，list[27]）、GM-294（seq 563，list[26]）、GM-005（seq 541，list[4]）；rule-table 的 seq 564 plan(1) 与 seq 563 plan(3)。
- **违反**：最高要求 **1、5**。同一个 name 行的互斥 kind 被同时用来表达“曾为标准名”和“平台使用此名”，后一次写入覆盖前一事实。
- **必须整改**：回到现有名称持久化与悬停投影职责修正事实表达和更新语义，保留真实历史。不能在 hoverNames 中硬拼本例字符串，不能另建修复脚本补回历史。补上述三次改名序列的领域回归用例。

该问题即使 M5 尚未建界面也已可判：M1 已交付的 hoverNames/listArtistPanel 数据已经缺项，不是单纯缺 UI 验收。

### R2C-03 账号存在性守卫没有统一，错误码仍多点表示

- **位置**：account-guard.js:4—7 与 binding.js:254—255。补充重复落点：binding.js:20、58、90 的 artist_not_found；names.js:73、84 的 name_not_found。
- **现象**：restoreAccount 仍复制 getAccount + notFound('account_not_found')，没有使用已存在的 requireAccount。errors.js 只统一了 400/404 错误构造，没有统一这些错误码及对应存在性判定。
- **复现命令**：

~~~powershell
rg -n "artist_not_found|account_not_found|name_not_found" "src/server"
~~~

- **期望**：R13b 承诺的账号存在性判定只有 account-guard.js 一个实现点；本次派单要求错误码的权威定义可唯一定位。
- **实际**：account_not_found 两处，artist_not_found 三处，name_not_found 两处；其中 restoreAccount 的两行与现有守卫同语义。
- **违反**：最高要求 **3、5**；R13b 改法第 2 条及“改后存在性判定 1 处”的声明不成立。
- **必须整改**：restoreAccount 复用现有 requireAccount；其余重复错误码/同语义存在性规则在既有职责内收口，不另加错误框架、补丁文件或外层预检。

这是**不同路径复制实现**，不是声称同一次 PATCH 多查了一次。PATCH 成功读取 2 次、404 读取 1 次的测试可以通过，同时仍存在本缺陷。一审 NF-01 用“两行且现在一致”判非阻断，不能满足“同一业务规则只有一个权威实现”；代码行数不是豁免条件。

### R2C-04 uiState 公开导出没有外部消费者，附带状态仅为未建界面预置

- **位置**：src/web/shell/store.js:3—13。
- **现象**：uiState 公开导出，但 src/、tests/ 没有任何外部导入或读取；只有同文件 togglePanel 使用 panelOpen。filterMode、searchDraft、scroll、overlay 除定义外没有消费者。
- **复现命令**：

~~~powershell
rg -n "\b(uiState|filterMode|searchDraft|overlay)\b|scroll\.panel|scroll\.content" "src" "tests"
~~~

- **期望**：当前无外部消费者的状态保持模块内部；未建界面的状态不先形成公开面。
- **实际**：uiState 只在 store.js 的导出定义和 togglePanel 一行命中；其余字段只有定义。
- **违反**：最高要求 **4**；construction-plan.md §12 的“不为将来可能要用预置”边界。
- **必须整改**：在既有 store.js 内收窄公开面和无消费者状态。消费者与其所需状态应在实际建面时一同落地，不用空壳调用或假测试制造消费者。

本项不要求为收口而现在实现 M5。也不把本轮直接承载领域规则、已有直接领域验收调用的名称函数一并删除；本项针对的是连测试消费者都没有的公开状态。

## 4. 非阻断项

| 编号 | 现象及位置 | 为何非阻断 |
|---|---|---|
| NF2-01 | remediation-plan-r3.md:725 承诺的 R14 删除符号承接断言未写入 schema-negative.test.js。对应一审 NF-02。 | 删除本体可直接核实，src 内相应符号及文件确已不存在；没有因此少一条功能行为断言。不能为了补计划措辞反向添加无调用方产品面。 |
| NF2-02 | 方案 :315 的路由 grep 会合法命中 POST 白名单 displayName；:436 的 deepEqual(keys) grep 会合法命中 repository.test.js:218—220 的四读键集断言。对应一审 NF-03。 | 是取证命令范围写宽。命中不构成 PATCH 分派留在路由或整表路由冻结；本席已按实际语义核对。 |
| NF2-03 | 方案 :341、:659、:669 仍写平台改名包含审计事件、以事件失败验证回滚；names.js:36—57 没有 addEvent，transaction.test.js:43—61 实际注入的是插名失败。 | 02 的 GM-213 及本行可核判据未要求新增平台改名审计事件；事务真实存在，插名失败能够验证显示名与名称整体回滚。因此不能仅按方案承诺强加新的产品规则。但“平台改名事件失败回滚已验证”不能记为完成。 |
| NF2-04 | 方案 :104 要求 binding.js 注释不再枚举界面入口；binding.js:83 仍枚举入口①/②。 | 注释清理未落实，但没有生成第三入口、第二套写入或运行时规则。实际端点及其行为已独立核查；不把这项文字差异扩大为业务阻断。 |

NF2-03 的补充实测：对临时内存库添加阻止 identity_event INSERT 的触发器后，renamePlatformAccount 仍成功将 OLD 改成 NEW，事件数不增加；因此该动作当前没有被测“事件写失败”阶段。此结论与真正的名称事务失效不同，后者的反向构造确会打红，见 §6.3。

不以本报告要求新增未授权的改名审计产品行为；本项只裁定已有实现、方案表述和证据各自真实边界。

## 5. 对一审 NF-01—NF-04 的逐条裁定

| 一审项 | 二审裁定 | 依据 |
|---|---|---|
| NF-01 | **升为阻断，R2C-03** | 两行复制仍是同一规则两处实现；“现在错误码相同、改动小”不符合最高要求第 3、5 项，也不能证明以后无行为分叉。 |
| NF-02 | **维持非阻断，NF2-01** | 被删除产品面本体已消失，缺的是计划列举的负向断言；没有以此掩盖仍存在的实现。 |
| NF-03 | **维持非阻断，NF2-02** | grep 范围过宽，合法命中与被清理对象不同。 |
| NF-04 | **部分升为阻断，R2C-04；其余维持非阻断** | uiState 的公开导出及附带字段没有当前消费者，不能以未来 B05/M5 消费豁免。applyArtistNames、renameArtist、falsifyAlias、restoreAlias 及 listArtistPanel 则是本阶段已交付规则的领域用例/读模型，有当前直接领域验收调用；保留依据是本阶段职责，不是单凭“未来会用”。它们的具体实现仍须通过本次 R2C-01/02，不能借 (f) 保留条款取得功能 PASS。 |

因此，一审“阻断 0、五项全部 PASS”不成立；本报告没有复用其结论。

## 6. R01—R19 复核表与独立证据

表中“符合”只表示该整改项所列改法已落实，不自动代表整条 seq 或整个 B03 通过。名称域既有功能缺陷另按 R2C-01/02 阻断，不借整改范围排除。

| 编号 | 落点文件:行 | 实测 | 符合/不符 | 证据 |
|---|---|---|---|---|
| R01 | db/migrations/001_identity.sql:2—56；db.js:43—63 | 001 一次定义身份结构；当前只有 001—004，无 005/006 或 ALTER；001 的 9 表、2 索引与总 22 表可核。002—004 与绑定清单字节一致。 | 符合 | 全文、清单逐文件哈希；db.test.js:21—28、30—53。没有把一审声称的整改前快照当成本席独立测量。 |
| R02 | 001_identity.sql:34—45 | 候选三键 NOT NULL，pending 部分唯一索引在位。 | 符合 | schema-negative.test.js:117—128 分别插 NULL 抛错。 |
| R03 | 001_identity.sql:47；repository.js:192—200；binding.js:44 | scope 只含 artist_id；完成位在 account；两个画师级读写成员已删。 | 符合 | repository.test.js:47—58；src/tests 删除符号 0 命中。 |
| R04 | repository.js:148—175；conflicts.js:5—22 | 冲突由 account 行派生，无冲突持久表和重建入口。 | 符合 | identity_conflict/resolved_at/reconcileConflicts/listOpenConflicts 等 src/tests 0 命中。 |
| R05 | repository.js:7—14、117—145 | 四读共用列清单、映射和证据编解码；领域不编码账号证据。 | 符合 | repository.test.js:208—227；JSON 编解码仅仓储承担。 |
| R06 | db.js:24—41、58；repository.js:23—25；names.js 各复合写入 | 唯一事务原语及嵌套 SAVEPOINT 成立；六个原子性用例可通过、反向拆事务会红。但平台改名事件失败承接未落实。 | **不符（承接差异，非阻断 NF2-03）** | §6.3；transaction.test.js:43—61 实为 NAME_TRIGGER，不是方案 §6.3 的 EVENT_TRIGGER 场景。 |
| R07 | binding.js:27—30、48、59、110、130、144、147 | 后置写入集中 afterBind；addFetchScope 只有这一处领域调用。 | 符合 | rg addFetchScope；binding.test.js:207—222 双向断言。 |
| R08 | binding.js:33—42、109、129、215、242、258 | 三出口归零保留画师、移出 scope；恢复共用重算、重置账号完成位。 | 符合 | repository.test.js:169—205、230—251；内存独立复现 pending/archived/restored，见 §6.1。 |
| R09 | binding.js；binding.test.js:22—49 | resolveBinding 已删；537 检查真实写入与跳过事件。 | 符合 | src/tests 0 命中；唯一账号行、manual、自动画师无账号的断言在位。 |
| R10 | binding.js:12—16 | 策略数组私有冻结，分类函数不导出，未知证据入弱候选。 | 符合 | binding.test.js:225—239；无对外策略对象。 |
| R11a | repository.js:10、148—175；conflicts.js:5—22 | 有效集、冲突阈值和分组在仓储一处；输出仅映射。 | 符合 | GROUP BY platform, account_uid；HAVING COUNT(DISTINCT artist_id)>1；双键样本各返回一组。 |
| R11b | binding.js:115、136、142、150、221、246 | 三个绑定写分支及解绑、归档返回本次键 conflicts；跳过/待归档/恢复按方案边界。 | 符合 | conflicts.test.js:98—151；内存验证 pending 仍参与、archived 退出。 |
| R11c | binding.js:107；binding.test.js:157 | 改判事件为 binding_reassigned，旧 kind 已删。 | 符合 | 旧 kind 0 命中；新 kind 一处写入、一处验收。 |
| R12 | binding.js:266—283；routes.js:54—57 | ACCOUNT_CHANGES 和字段竞争在领域；PATCH 为 requireId + 一行调用；混合变更 400。 | 符合 | 独立调用路由 handler 得 400 ambiguous_account_change；routes.test.js:233—254。 |
| R13a | routes.js:43—51；binding.js:67—81 | 请求字段白名单恰四项，服务端指定 manual；body.origin/evidence 不透传，字段有效性在领域。 | 符合 | 独立向 handler 传 origin:auto、假 evidence，落库 manual、bindingEvidence=[]；缺字段测试在位。 |
| R13b | errors.js:2—11；account-guard.js:4—7；binding.js:254—255 | 无 import 环、错误构造已收口，但恢复仍复制账号存在性判定。 | **不符** | R2C-03；import 图反向构造见 §6.3，图无环不证明规则已去重。 |
| R14 | conflicts.js；web/shell/theme.js:18—27；_fixture.js:31—35 | api.js/routes.js/setDark 已删；产品 bindingSnapshot 已迁测试夹具。 | 符合（点名删除项） | 文件/符号实际不存在；计划负向断言缺失为 NF2-01。uiState 另按 R2C-04 阻断。 |
| R15 | config.js:12—20；http.js:50—55 | 配置只对 ENOENT 缺省；静态只对 ENOENT/ENOTDIR 404，其余抛出。 | 符合 | 全文 catch 路径；config/http 相应用例在完整测试进程中被装载。 |
| R16 | web/shell/api.js（不存在） | 成功 JSON 降级包装已随文件删除；本轮无第二个替代客户端。 | 符合 | web 无 fetch/XHR/http 包装；重建契约仅为后续约束，未声称已测。 |
| R17 | repository.js:103—113；names.js:60—67；query.js:27—34 | 名称包含匹配一份 SQL；排除证伪、ASCII 英文字母大小写不敏感，侧栏消费命中 ID。 | 符合（匹配实现） | 独立 betA、gAmMa、证伪搜索；名称输入/历史管理失败见 R2C-01/02，不因 SQL 正确豁免。 |
| R18 | routes.test.js:40—78、179—215；schema-negative.test.js:78—104；db.test.js:21—28 | 路由定向断言、seq 56 分项及版本目录推导成立；S05 注释清理未落实。 | 符合（行为）；注释差异 NF2-04 | 全文核对，没有冻结整表；无“删除封面”虚构操作。 |
| R19 | _fixture.js:41—100；conflicts.test.js:72—151 | 同名不同 UID 反例与同 UID 合成正例分开；两冲突键、改判撞唯一键、解绑后不复活均有断言。 | 符合 | 真实样本 UID 明示本地标识；合成样本没有冒充真实用户数据。 |

### 6.1 原件规则与结构交叉核查

| 判据 | 本席核查及实测 | 裁定 |
|---|---|---|
| seq 555 / GM-170、裁定一 | routes.js 两条人工绑定端点为候选确认与来源管理；deny 只显式为本次新建画师建档。SearchCandidates.vue、SourceManagerModal.vue 尚未建。 | 服务端入口面符合；**UI 两个锚点未验收**，不能写为界面完整通过。 |
| 裁定三、G526/G133/G4 的当前操作面 | web 当前 7 文件全文无 fetch/XHR/http/外部请求；只有壳和本地切换。施工方案 §5.3 明确空壳零命中不作交互验收。 | 当前壳未触发抓取；**未建界面的打开/编辑/展开行为没有运行证据**。 |
| seq 58 / G-CAND-63，seq 551 / GM-130 | 冲突键为 platform+account_uid；显示名不参与。三元唯一键允许同画师同平台多账号。 | 符合已实现检测面；不冒充 B08 展示验收。 |
| 裁定六、七及 GM-236/238/240 | 内存样本：pending_archive 时有效数 1、冲突 1；归档后有效数 0、冲突 0、画师 pending_identity、scope=null；恢复后有效数 1、confirmed、scope 存在、first_full_done=0。 | 符合本次状态重算面。 |
| 名称检索 / G-CAND-366/367、GM-090/294、G-CAND-78 | AlphaBeta 查 betA 命中；OldGamma 查 gAmMa 命中并返回当前名；已证伪 FalsifiedBeta 不命中。只读查询无绑定写入。 | 匹配与证伪过滤符合；名称事实维护有 R2C-01/02。 |
| 名称优先级 / GM-005/243 | 纯函数次序正确；跨操作重算读入旧名/丢失高优先级来源。 | **不符，R2C-01**。 |
| 曾用名保留与悬停 / GM-294/295 | 真实曾用标准名因平台同名写入改 kind，后续悬停遗漏。 | **不符，R2C-02**。 |

结构 grep 证据：

~~~powershell
# web 无 server 依赖、无当前请求调用：各为 0 命中
rg -n "src/server|\.\./server|fetch\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon" "src/web"

# 唯一事务原语；repository 仅 import/转发
rg -n "BEGIN|COMMIT|ROLLBACK|SAVEPOINT|withTransaction" "src/server"

# 字段清单、有效集、状态分派各一个定义点
rg -n "const (ACCOUNT_FIELDS|EFFECTIVE_ACCOUNT|ACCOUNT_CHANGES)" "src/server"

# 账号/画师/名称错误码仍重复，不能宣称各一处
rg -n "artist_not_found|account_not_found|name_not_found" "src/server"

# 已删产品面及迁移补列链：0 命中
rg -n "ALTER TABLE|identity_conflict|resolved_at|reconcileConflicts|listOpenConflicts|resolveBinding|setArtistFirstFullDone|listFetchScope|binding_conflict|openTarget|setDark|requireFields" "src" "tests"
~~~

实测定义点：ACCOUNT_FIELDS=repository.js:7，EFFECTIVE_ACCOUNT=repository.js:10，ACCOUNT_CHANGES=binding.js:266；事务控制语句只在 db.js。后置策略 afterBind、重算策略 rebalanceArtist 各一处。未发现依赖环、第二套事务原语或产品侧后置修复迁移。

“无不可达分支、无虚构回退”按现有调用链审查，没有因尚未建的来源适配器、UI 或导入功能补设检验。没有把未来消费者当作已经存在，也没有把 SQLite 约束重复包装成新验证层。整体结构仍因 R2C-03/04 不能 PASS。

### 6.2 R2C-01/02 独立复现命令

在工程根目录用 PowerShell 执行。只读取迁移和被审模块，数据库位于内存，不建立临时产品文件。

~~~powershell
@'
import { DatabaseSync } from 'node:sqlite';
import { migrate } from './src/server/db.js';
import { createIdentityRepository } from './src/server/identity/repository.js';
import { writeBinding, applyAccountChange } from './src/server/identity/binding.js';
import { applyArtistNames, hoverNames, searchArtists } from './src/server/identity/names.js';

function fresh() {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  return { db, repo: createIdentityRepository(db) };
}

{
  const { db, repo } = fresh();
  const a = repo.createArtist();
  const p = writeBinding(repo, {
    artistId: a, platform: 'p', accountUid: 'p-1', displayName: 'P_OLD',
  }).account.id;
  applyArtistNames(repo, a, { ywiki: 'WIKI_OLD', p: 'P_OLD' });
  applyArtistNames(repo, a, { ywiki: 'WIKI_NEW', p: 'P_OLD' });
  const before = repo.currentName(a);
  applyAccountChange(repo, p, { displayName: 'P_NEW' });
  console.log('E01a', JSON.stringify({
    before, expected: 'WIKI_NEW', actual: repo.currentName(a),
  }));
  db.close();
}
{
  const { db, repo } = fresh();
  const a = repo.createArtist();
  const p = writeBinding(repo, {
    artistId: a, platform: 'p', accountUid: 'p-1', displayName: 'P_OLD',
  }).account.id;
  applyArtistNames(repo, a, { y: 'Y_NAME', p: 'P_OLD' });
  applyAccountChange(repo, p, { displayName: 'P_NEW' });
  console.log('E01b', JSON.stringify({
    expected: 'Y_NAME', actual: repo.currentName(a),
  }));
  db.close();
}
{
  const { db, repo } = fresh();
  const a = repo.createArtist();
  const p = writeBinding(repo, {
    artistId: a, platform: 'p', accountUid: 'p-1', displayName: 'P_OLD',
  }).account.id;
  const y = writeBinding(repo, {
    artistId: a, platform: 'y', accountUid: 'y-1', displayName: 'Y_OLD',
  }).account.id;
  applyArtistNames(repo, a, { y: 'Y_OLD', p: 'P_OLD' });
  applyAccountChange(repo, y, { displayName: 'Y_NEW' });
  const formerAfterYRename = hoverNames(repo, a).formerNames;
  applyAccountChange(repo, p, { displayName: 'Y_OLD' });
  applyAccountChange(repo, p, { displayName: 'P_NEW' });
  console.log('E02', JSON.stringify({
    formerAfterYRename,
    expectedFormer: ['Y_OLD'],
    actualHover: hoverNames(repo, a),
    oldSearch: searchArtists(repo, 'Y_OLD'),
    names: repo.listNames(a),
  }));
  db.close();
}
'@ | node --input-type=module
~~~

本席输出的关键值：

~~~text
E01a before=WIKI_NEW expected=WIKI_NEW actual=WIKI_OLD
E01b expected=Y_NAME actual=P_NEW
E02 formerAfterYRename=["Y_OLD"]
    actualHover={"formerNames":[],"platformNames":["P_NEW","Y_NEW"]}
    Y_OLD 行 kind="platform", source="p"; oldSearch 仍命中同一画师
~~~

### 6.3 测试、构建及反向构造的真实记录

| 执行项 | 本席真实结果/末行 | 证据边界 |
|---|---|---|
| 原始 node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js" | **没有按原始无改装方式执行** | 严格只读要求与其临时文件写入冲突；没有把一审 85/85 当本席原命令结果。 |
| 带内存夹具装载钩子的完整测试进程 | tests 85 / pass 85 / fail 0 / cancelled 0 / skipped 0；duration_ms 664.7433；EXIT 0 | 身份夹具 tempDb 在内存装载时改用 DatabaseSync(':memory:')。原测试文件、产品文件零改动。原本设置的名称过滤没有生效，因此**不是 77 例只读子集**，也不能声称完全未产生临时文件。 |
| 原始 node node_modules/vite/bin/vite.js build | **未执行** | 未执行会写 dist 和临时配置的 CLI。 |
| Vite 内存构建 | ✓ built in 3.26s；末行 IN_MEMORY_BUILD_PASS write=false configFile=false；退出 0 | 直接读取现有 vite.config.js，调用 build，保留插件与产品配置，仅禁用配置文件再装载及产物落盘。证明编译通过，不证明原 CLI 落盘行为。 |
| node tools/verify-batch-plan.mjs | PASS V1–V7 | 本席运行；不读取产品功能语义。 |
| node tools/verify-schedule.mjs | PASS SCHEDULE（55 项 / 1120 条） | 本席运行；不替代 B 块人工完整性核查。 |
| node tools/verify-batch-table.mjs B03 | PASS BATCH-TABLE B03；统计：未实现 196 | 本席运行；逐字规则表与判定结构通过，不等于功能完成。 |
| import-graph 原文件基线 | tests 4 / pass 4 / fail 0 | 原始单文件命令，仅只读扫描源码。 |
| import-graph 内存反向副本 | tests 4 / pass 2 / fail 2 | 为 conflicts.js 的扫描文本加反向 binding import；“图无环”和“binding→conflicts 单向”真实变红。 |
| transaction 内存夹具基线 | tests 6 / pass 6 / fail 0 | 直接装载原六个断言，仅将临时磁盘库替换为内存库。 |
| transaction 内存反向副本 | tests 6 / pass 4 / fail 2；退出 1 | 在 falsifyAlias 内存副本中拆掉 repo.transaction；证伪/撤销证伪的状态回滚断言分别出现 1≠0、0≠1。 |

Vite 内存产物为 assets/index-JT8V-47K.js（97,681 B）、assets/index-oEHSyXTx.css（702,085 B）、index.html（407 B），共 82 个模块完成转换。Sass 弃用提示未阻断编译；没有为这些提示另加整改范围。

本席操作边界披露：完整测试进程的过滤失败，导致会创建临时文件的用例实际执行，越过了当时未得到明确确认的“除报告外不落盘”边界。已在会话中说明并致歉；未据此继续执行 CLI build。测试使用自身临时目录清理机制，未启动 main.js、未访问生产库或 .data，未触碰生产凭据。该操作错误不隐去，也不列作候选产品缺陷。后续只写本报告。

内存副本的反向验证可复放如下；所有替换仅在当前 Node 进程中，不改磁盘源码。

~~~powershell
# 依赖图：读取 conflicts.js 时只向内存文本注入反向 import
@'
import fs from 'node:fs';
import path from 'node:path';
const read = fs.readFileSync;
fs.readFileSync = function (p, ...args) {
  let value = read.call(this, p, ...args);
  if (path.resolve(String(p)) === path.resolve('src/server/identity/conflicts.js')) {
    value = "import { writeBinding } from './binding.js';\n" + value;
  }
  return value;
};
await import('./tests/unit/identity/import-graph.test.js');
'@ | node --input-type=module

# 事务：反向副本令 falsifyAlias/restoreAlias 的回滚断言变红
@'
import { registerHooks } from 'node:module';
registerHooks({
  load(url, context, next) {
    const result = next(url, context);
    if (url.endsWith('/tests/integration/identity/_fixture.js')) {
      result.source = "import { DatabaseSync } from 'node:sqlite';\n"
        + String(result.source).replace(
          /export function tempDb\(t\) \{[\s\S]*?\n\}\n\n(?=export function identityFixture)/,
          "export function tempDb(t) { const db = new DatabaseSync(':memory:'); migrate(db); t.after(() => db.close()); return db; }\n\n",
        );
    }
    if (url.endsWith('/src/server/identity/names.js')) {
      result.source = String(result.source).replace(
        'export function falsifyAlias(repo, nameId) {',
        'export function falsifyAlias(repo, nameId) { repo.transaction = (fn) => fn();',
      );
    }
    return result;
  },
});
await import('./tests/integration/identity/transaction.test.js');
'@ | node --input-type=module
~~~

两类测试均不是恒真。反向副本没有被写入被审文件，测试后全部候选字节仍与清单一致。

### 6.4 seq 覆盖与未完成面的边界

同口径静态扫描的 seq 集合为 32 个，与整改方案 §9.3 的基线集合相同：

~~~text
11 12 56 58 67 72 537 538 539 540 541 542 543 544 545 546 547 548 549 550 551 553 554 555 556 557 558 559 561 562 563 564
~~~

tests 内静态顶层 test( 为 86 个，其中 1 个为 E2E 壳测试，不在 unit/integration 命令中。用例名集合不减少，只能证明登记没有消失，不能证明断言含义、名称跨操作行为、33 条 M1 或 196 条 B03 功能全部完成。seq 552 不在该集合；一审已将其归属差异登记为挂账，本席没有将其写为已实现。

UI 两锚点、完整交互、B03-R1、SUP 及后续里程碑仍应按既有登记取得各自证据；没有据尚未建的界面虚构反例，也没有以移交登记替代当前已交付名称域的正确性要求。

## 7. 五项逐条表态

| # | 最高要求 | 表态 | 理由 |
|---|---|---|---|
| 1 | **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖。 | **FAIL** | seq 名称集合未减少，但 GM-005/243、GM-294/295 的跨操作行为已复现失败；原始测试/CLI 命令证据也未完整取得，不能以静态 32 个编号或既有全绿结论替代。 |
| 2 | **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。 | **PASS** | 当前 web 不 import server；身份模块图无环、路由薄壳；领域可直接用内存库测试，反向依赖构造能打红。 |
| 3 | **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。 | **FAIL** | 基线和事务已收口，但账号存在性守卫仍有复制实现，违反单一权威实现；两行代码也不豁免。 |
| 4 | **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。 | **FAIL** | uiState 仍有无外部消费者的公开导出和仅定义的界面状态，未来 M5/B05 不能作为当前消费者。 |
| 5 | **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。 | **FAIL** | 当前来源名读取事实在命名路径间不一致，历史身份被互斥 kind 覆盖；错误码及存在性规则仍需多点同步。 |

**最终结论：FAIL。** 未修改 fill.json、方案、清单、被审代码或测试；本席唯一新建交付文件为本报告。候选内容变更后必须按项目规定重新绑定并回一审，不能沿用本报告中的局部符合项作为新候选 PASS。

