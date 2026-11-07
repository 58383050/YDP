# B03 整改方案二审 r1

独立只读审核，2026-11-05。审核的是未施工方案，不把当前代码尚未整改本身判为方案缺陷。`r3:L` 指 remediation-plan-r3.md 的实际行号；其余路径相对工程根。用户必查清单实际含 13 个 seq，本报告全部核对。

未创建子代理、未启动其他会话，未安装依赖、未启动服务、未访问 .data、未读取旧工程/旧补丁链/禁读 tag。仅在内存 DatabaseSync 数据库执行候选方案原有 SQL、事务片段及当前领域调用探针；唯一文件写入为本报告。采用 stop-that-shit review 工作方式，不声称有机器强制拦截。

## 三对象哈希重算

进入审核前首先按实际字节重算，三份均匹配，未触发对象不一致 BLOCKED。

| 对象 | 字节 | 实际 SHA256 | 行数 |
|---|---:|---|---:|
| artifacts/B03/remediation-plan-r3.md | 92528 | 961105A2D996A48AC92BE19B8E1AABBF849F9E77124398AA290BB41B2F7E3EA9 | 820 |
| artifacts/B03/construction-plan.md | 59964 | F3410B02801A60CC96CBD4D03882CAAA989C99D0C004F51164CD638138D728DD | 763 |
| artifacts/B03/fill.json | 194675 | 3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB | 1397 |

fill.json 实测 rows=196、notes=18。notes[16]/[17] 在文件 1394/1395 行，内容覆盖裁定四至七。**append-only 的历史逐字比较为局部 BLOCKED**：本轮未提供追加前 fill.json 完整字节，当前哈希与 notes 项数不能单独证明此前各字节从未变化；需要追加前对象或可重建的可信差分。本轮不冒充重做过该验证。

一审 r3 报告实测 16489 B，SHA256 `196212428192566308DBCB6079C1FA24645E8E69EF9E4F4338051CE8D94A0E72`，与任务绑定一致。该报告本身不是判据。

## 总裁定：FAIL

发现 6 项施工阻断 S01—S06；S07—S11 为非阻断的命令/记录问题。主要阻断是人工端点的 origin 权限回退、名称复合写入事务遗漏、不可执行的冲突改判断言、G 组命令实际失败、入口事实仍跨测试重复维护、G0 明示的 WAL 删除分支备份不完整。不能直接按这份方案施工。

## 五项最高要求逐条表态表

| 项 | 判定 | 独立依据 |
|---|---|---|
| 1 功能完整 | FAIL | seq 命名集合确为 32/50，但 S01 会改变人工绑定语义，S03 的改判解除断言不成立，S04 的组验收命令根本未加载测试；静态数目不能替代可执行断言。 |
| 2 模块化 | FAIL | R12/R13b 的单向依赖设计合理，领域可直接脱离 HTTP 调用；但 Q10 包含的名称复合动作仍能绕开原子边界，见 S02。 |
| 3 禁补丁套补丁 | PASS（方案方向） | 001 收回身份基线，005/006 删除，002—004 不并入身份域；撤销冲突缓存表、删除重复解析器、后置动作收口均有现有职责承接。没有要求新增兼容链、覆写层或修缮迁移。 |
| 4 禁给不存在的东西加判定校验 | PASS（本轮范围） | 裁定四明确授权存量形态；测试仓储直写不是新产品入口。错误/守卫模块有现实调用方，SAVEPOINT 有候选确认/否认及 PATCH 嵌套调用依据。未把无调用方重建器重新塞回产品。 |
| 5 良好修改空间 | FAIL | 只按已有代码中同一事实需同步修改的位置计量，不以正常 schema/repository/测试三件套判失败。R18 仍让“无封面”测试依赖绑定端点身份，入口集合变更需同步两种验收职责，见 S05。冲突判定键完整半径另有局部 BLOCKED，见结构测量。 |

此表针对方案可施工性；不表示整改后的代码已获任何 PASS。

## 需求符合性抽查表

已直接读取 02 原件的 G-CAND-63、GM_F01 中对应项，并对照 fill.rows 的 plan、rule-table 的 loc。下表每行的规则编号和范围以原件为判据；不把本方案文件名、HTTP 路径、主键形状当成新增功能验收条件。

| seq | 方案落点（含 rule-table 行） | 能否落地、可观察面 | 判定 |
|---:|---|---|---|
| 58 | rule-table:19 的冲突只读输出；R04/R11a/b/R19，r3:152–162、254–287、430–442、574–603 | GET 派生输出仍可列画师与客观证据，快照/事件数可证只读；真实异 UID 与合成同 UID 分开有依据。但改判后必为 0 条的承接断言错误，见 S03；多冲突键组装契约未定，不能据此宣称完整结构验收。 | FAIL（断言）；组装半径 BLOCKED |
| 537 | rule-table:133 的唯一仲裁点；R09，r3:230–240 | 删除 resolveBinding 后，以实际 writeBinding 的人工行、自动跳过事件及账号集合验证人工优先，承接成立。 | PASS |
| 538 | rule-table:134 的人工绑定保护；R09/R13a，r3:235、318 | 自动跳过分支不必返回 conflicts：未改变绑定有效集，留痕与快照可观察。但人工 POST 整包透传 origin 会让请求决定人工/自动分支，见 S01。 | FAIL |
| 539 | rule-table:135 的强弱分流；R05/R10，r3:164–174、242–252 | 私有证据集合、真实 writeBinding 路径及四读一致可验证；自动已绑定跳过不新增账号。强弱阈值为已登记工程选择，不当成原件新增阈值。 | PASS，受 S01 边界修复约束 |
| 542 | rule-table:138 的解绑与归属重算；R08，r3:200–228、544–570 | 删除后按有效账号重算、重复解绑不追加记录、本地图片哈希不变均可执行；作品归属展示仍按已登记移交，不冒认本轮完成。 | PASS（本轮身份面） |
| 543 | rule-table:139 的绑定后置/独立集合；R07/R08，r3:188–228 | afterBind 维护目标，rebalanceArtist 维护原画师；自动已确认/自动待识别两向断言保留。scope 与 selection 两集合可独立观测。 | PASS（设计）；事务见 S02 |
| 547 | rule-table:143 的待识别与抓取准入；r3:209–218、530–570、697–699 | 原待识别在非恢复出口剩余>0 时保持；人工确认/裁定七恢复才确认，能直接断言状态和 scope。S01 会使人工端点进入自动分支。 | FAIL（人工入口边界） |
| 548 | rule-table:144 的候选队列；R02/R06，r3:127–137、638–642 | 弱证据只写候选、人工确认写绑定与候选事件，同一外事务可整体回滚。候选幂等/自动跳过不带 conflicts 不违背“未经确认不合并”，不能为凑五个字段命中强加判定。 | PASS |
| 549 | rule-table:145 的否认/独立建档；r3:419、642、710 | 默认否认只改候选；显式独立建档才建画师，外事务覆盖建档/绑定。应以有无新画师及账号归属断言，不把否认路径误计为绑定到已有画师的第三入口。 | PASS |
| 551 | rule-table:147 的同平台多账号；r3:466–480 | 三元组 UNIQUE 保留代理 id，允许同画师同平台不同 UID 并存；管理集合可观测，抓取执行已移交。fill.plan 明示主键形态不作通过条件，本审不据此强制换复合主键。 | PASS |
| 554 | rule-table:150 的恢复识别/确认前不抓；r3:203、217、224、568 | 本轮保护状态与 scope 不放行；完整来源恢复识别由既有 construction-plan 的后续里程碑承接。当前 binding.test:192–201 仅证明门禁，不能冒充完整识别执行证据。 | PASS（本轮承接范围） |
| 557 | rule-table:153 的待确认/人工归档；R08/R12，r3:228、306、530–542 | pending_archive 仍保留绑定并计有效；归档需 confirmed；账号/画师状态 CHECK 与 pendingArchive 读模型可观察。 | PASS |
| 561 | rule-table:157 的恢复全量补扫/保护身份；r3:222、565、570、646、698–699 | 恢复保留账号级 first_full_done=0，再按裁定七确认并入 scope；名称/DPY/下载状态不应被改。B04/B05/B06 执行/标记仍是移交事项，不因删画师级位而取消义务。 | PASS（本轮登记面） |

32 个命名 seq 不等于 M1 的 33 条全部闭环，更不等于 B03 的 196 条完成；construction-plan:579 明列 33 条，fill 仍为 196 条“未实现”，本轮没有更改这些判定。

## 结构三测（文件与位置清单）

### (i) 改“绑定只允许两个人工入口”

完整 UI 位置测量为 **BLOCKED**：现有 web 没有 SearchCandidates.vue/SourceManagerModal.vue 的实现。缺这两处真实调用代码，不能把两个 HTTP 端点等同两个界面锚点。construction-plan:317–324、696 是后续方案，新增文件不计已有修改半径。

已有服务端事实清单如下：

| 已有位置 | 改入口集合时的同步责任 |
|---|---|
| src/server/identity/routes.js:1–3、46–72 | 注册端点，并在文件头重复“两处”的端点列表。 |
| src/server/identity/binding.js:68 | 注释另列“入口①候选确认、入口②来源管理”；若改变入口集合，该描述也需同步。领域真正写入器不应承担 UI 入口清单。 |
| tests/integration/identity/routes.test.js:28–43 → r3:417–420 | 真实绑定入口的专门断言，属于该事实的必要验收。 |
| tests/integration/identity/schema-negative.test.js:65 → r3:421 | 改后仍固定候选 confirm 端点。若撤换候选人工入口，“无封面/身份管理仍在”的测试也要同步。 |

按文件为产品 2、既有测试 2；即便忽略注释，也有 routes + 两份既有测试 3 个文件。问题不在数字大，而在无封面断言再次存了一份绑定入口身份，R18 没有解除这个事实耦合。见 S05。

### (ii) 改“同名/同 platform+uid 冲突判定”

现有判定根本不按同名：conflicts.js:7–15 的键为 platform+account_uid，显示名只作证据显示（:23）。真实同名异 UID 不应产生冲突。

| 改动 | 已有位置 | 独立结论 |
|---|---|---|
| 改有效参与条件，例如 archived 是否参与 | r3:260 的 repository.js#EFFECTIVE_ACCOUNT；conflicts.test.js 的对应既有用例 | 产品判定 1 处；测试是验收，不是第二份策略。方向 PASS。常量同时被归零计数消费是明确的共用事实。 |
| 改冲突判定键/分组键 | repository.js 拟建 CTE/GROUP BY（r3:260、576）；conflicts.js 的输出组装（r3:261–262）；conflicts.test.js | **完整半径 BLOCKED**。SQL 说明返回扁平 account 行，又要求删 JS 分组，尚未说明多键输出的分组边界由谁提供。内存执行同形 SQL，两个冲突键返回 4 行；要证明组装层不再重复判定键，需要明确仓储返回的分组契约及两个键同时存在时的结果形状。不能仅凭“只组装”就断言改键只动一个产品位置。 |

此局部 BLOCKED 不要求加通用机制或产品入口；缺的是已有 repository/conflicts 职责之间的具体返回契约。

### (iii) 给 account 表加一普通列

以默认值不迫使旧调用方改动、经仓储可读写为测量边界，不新增 HTTP/UI 语义。

- 001_identity.sql:466–480（方案行）：列的权威定义。
- repository.js:94–152 → R05 的 ACCOUNT_FIELDS/toAccount：同一文件中的参数、INSERT/UPDATE 与统一投影。
- repository.test.js：新增往返断言不计；无已有该新事实的断言要改。

这是正常 schema/repository/验收分层，产品 2 文件，**PASS**。不以“三件套”数量判结构失败。新列若确有额外业务语义，应另按真实消费者计量，本测量不虚构这种语义。

## 问题清单

阻断项的最小修法只说明责任落点，不提供整改实现。

| 编号/级别 | 位置 | 证据（每项不超过 3 行/命令输出） | 违反判据 | 一句话最小修法 |
|---|---|---|---|---|
| S01 阻断 | r3:318–319；现 routes.js:64–70；binding.js:72、82、124–131 | 现 POST 强制 origin='manual'；方案改为“路由只透传 body ?? {}”。<br>内存探针：current POST forced origin=manual status=confirmed。<br>按所述透传：origin=auto status=pending_identity。 | 1；538/547 的人工动作语义回退，来源管理请求可选择内部自动分支。normalizeBindingInput 只规定 artist/platform/uid/displayName，不修复 origin 的信任来源。 | 保留人工端点由服务端指定 manual 的边界，透传范围只涵盖用户可填写字段。 |
| S02 阻断 | r3:634–647、R13b:334–335；Q10 报告:41；names.js:30–53、67–89 | 必须包事务清单没有名称领域复合动作；只把 HTTP 改名藏在 applyAccountChange 外事务内。<br>内存直接调用 renamePlatformAccount，artist_name INSERT 触发 name_failure。<br>异常后 display_name=new 已持久化。 | 1/2；Q10 点名 names.js:37–52，直接领域调用仍半完成，HTTP 外包装不能代替领域原子职责。别名状态+事件等现有复合写入亦未列入。 | 在现有名称领域职责内把可独立调用的复合变更纳入同一仓储事务，并以实际直接调用补失败回滚断言。 |
| S03 阻断 | r3:287、589、702、711；repository.js:150–151；binding.js:78–112 | 同 UID 两画师的合成存量：改判第一行到已占有该键的第二画师，UNIQUE constraint failed。<br>改判到新第三画师：distinct artists=2。<br>reassign 只改归属，不减少重复键行。 | 1；§9.2“改判后该键 0 条”及 R19“1 条→改判解除”不能按所述夹具执行，单加事务不会使其成立。 | 将该存量样本的解除断言落到实际人工解绑流程，改判断言如实验证仍存的冲突，不新增自动合并来迁就测试。 |
| S04 阻断 | r3:743–745 | Node v24.21.0；原 G2：MODULE_NOT_FOUND，tests=2 pass=0 fail=2，exit=1。<br>原 G3：MODULE_NOT_FOUND，tests=2 pass=0 fail=2，exit=1。<br>G4 同样把 tests/unit/identity 目录当位置参数。 | 1；声明的分组验收入口不能运行，目录存在不能证明 Node 会递归发现其中测试。 | 把 G2/G3/G4 改成 Node 24 可执行的文件列表或匹配模式，再依每组范围验证。 |
| S05 阻断 | r3:96、413、417、421；schema-negative.test.js:58–66 | 原封面测试钉 POST /accounts；方案换成钉 POST /binding-candidates/:id/confirm。<br>routes.test 已独立规定该绑定入口。<br>撤换候选入口仍需改两种测试职责。 | 5；不是正常分层三件套，而是绑定入口身份被无封面测试再次维护，方案“解除端点耦合”的结论不成立。 | 去掉无封面测试对绑定端点身份的依赖，并让领域注释只描述写入职责、不重复界面入口集合。 |
| S06 阻断（G0 明示分支） | r3:751–763 | Copy-Item 只复制 r275.db。<br>方案随后允许把存在的 r275.db-wal/r275.db-shm 一并删除。<br>主文件 integrity_check=ok 不能证明尚在 WAL 中的已提交状态也已复制。 | 1；这是方案主动包含的破坏性分支，不是本审虚构新产品 WAL 入口。该分支不构成完整可恢复备份。 | 将 G0 收敛为停止写入后的完整一致备份，再删除原库，删除未备份 WAL 的流程不得保留。 |
| S07 非阻断 | r3:339 的 import 图自证命令 | 原样在 PowerShell 执行 `{names,binding,account-guard,conflicts,routes}.js`。<br>ParserError / MissingArgument。<br>脚本解析失败，尚未进入 rg。 | 自证命令不可执行；不据此否定无环设计本身。 | 用 PowerShell 可接受的显式路径列表表达相同检查。 |
| S08 非阻断 | r3:172、225、658 | JSON 命令仍命中 config.js:16、http.js:34/98，均为必要保留逻辑。<br>bindingEvidence 在 conflicts.js:26 的证据组装也会出现。<br>DELETE FROM artist 正则现命中 repository.js:177 的 DELETE FROM artist_selection。 | 自证范围与预期不符；原样落实全部整改后这些必要引用仍存在，不能为凑“仅仓储/0 命中”删除正确代码。 | 将编解码检查限定到身份实体职责，并把画师删除匹配限定到真正 artist 表语句。 |
| S09 非阻断 | r3:364；conflicts.test.js:40/44/59/61 | R14 预期 bindingSnapshot 只命中定义/导入。<br>保留的只读快照验收还有 4 个调用行。<br>迁移助手到测试夹具不应删除这些调用。 | 自证预期遗漏合法消费者。 | 把快照助手定义、导入及测试调用均列为允许命中。 |
| S10 非阻断，N07 | r3:147、476–477、495 | 方案 SQL 自身 first_full_done 命中 3 行（列、CHECK、scope 注释）。<br>再加 ACCOUNT_FIELDS 与 setAccountFirstFullDone 的 SQL 至少为 5 行。<br>“3 行/2 文件”预期不成立。 | 自证计数失真，不等于删列实现遗漏。 | 修正行数/允许命中的说明，不以固定行数代替账号维度和画师维度的引用核对。 |
| S11 非阻断，N08 | r3:3 | `rg --files src tests` 实测 37。<br>src=25，tests=12。<br>41 是另一种含工程配置的候选清单计数，不是这两目录文件数。 | 审核范围陈述不准确。 | 将两个目录的文件数改为 37，或明确另四份工程配置的范围。 |

S06 的数据状态上限：本轮严格未访问 .data，因此“现库为空、v4、无在途连接”未被独立实测，实际本机 G0 可执行性为 **BLOCKED**；缺执行前的闭库/一致备份证据。上述阻断针对文本允许的未备份 WAL 删除流程，不声称现场已经发生数据损失。字节数、SHA256、只读 integrity_check、人工确认后才删、恢复路径这些既有步骤本身有价值，应该保留。

## 裁定四—七落地表

| 裁定 | 登记与方案 | 独立判定 |
|---|---|---|
| 四：冲突来源包含本地存量/导入灌入 | fill notes[16]；r3:155、257、437、602 | PASS。第二行由测试 repo.addAccount 构造，是用户明确支持的数据状态；没有新增产品导入路由、reconcileConflicts 或其他无调用方公开入口。不能再沿用 Q06 中“产品造不出所以测试必虚构”的旧判断。 |
| 五：写入完成即判定，非打开详情检测 | r3:276–285、580–597；事务表:640/643/645 | 五触发点的设计对应新建、人工覆盖自动、人工改判、解绑、归档。前三个非写入跳过分支不返回 conflicts，与 538/548 不冲突；requestArchive 不改变有效集。新建分支在 afterBind 前判定，但二者在同事务且判据只读 account，不导致半状态响应。S03 的“改判必解除”另行 FAIL；真实实现与两个冲突键的组装契约仍须后审。 |
| 六：归零保留画师/回待识别、两态分开、三出口同规则 | r3:209–228、530–568 | PASS（设计）。解绑/两个改判分支/归档共用 rebalanceArtist；归零不删除画师、移除 scope。artist pending_identity 与 account pending_archive 分离，CHECK 可执行；显示模型有 status 与 pendingArchive 两个字段，具体两标签 UI 尚未施工，不能冒认 UI 已验。 |
| 七：恢复按有效账号数重算，保留账号级重置与补扫 | fill notes[17]；r3:222、548–570、646、699、801 | PASS（设计）。restore 清归档并 setAccountFirstFullDone(id,0)，同一 rebalanceArtist 的 restored 参数使 >0 确认并入 scope；归零分支仍保留。名称/DPY/下载状态不得改的含义未被扩大为“绝不改状态”。正常恢复已把账号改 active，>0 是可达用例；不要为凑恢复后 0 人造失效更新入口，0 分支可在三出口直接覆盖。 |

恢复不单列 conflicts 的 S13 有标 [选择]、理由与替代；裁定五没有列恢复动作，本轮不擅自扩为必须新增第六触发点。冲突不落表仍有 GET 与写入返回两个可观察面；无需已读/历史表。界面同承载与语义区分继续属于已登记的 B08 展示验收。

## 事务与一致性复核

r3:610–627 原事务片段以 WeakMap 按连接记录深度。深度 0 为 BEGIN IMMEDIATE，深度>0 用 SAVEPOINT；confirmCandidate/denyCandidate→writeBinding，以及 applyAccountChange→归档/恢复属于有现实调用方的嵌套。migrate 按 r3:630 删除原内联 BEGIN 后共用该原语，不存在“迁移先 BEGIN 又无条件再 BEGIN”的计划。当前外部手工已开启事务不在产品调用链内，不为它另加探测/回退。

逐条边界：registerArtist/confirmArtist 的状态、scope、事件；writeBinding 的账号写、目标后置、原画师重算、按键判定、事件；候选确认/否认外事务；解绑/归档的写、重算、判定、事件；恢复的 active、账号级完成位、画师重算、事件，均在 §6.2 列入。同步函数返回值在事务提交后才返回调用方，因此冲突结果在事务内计算且提交失败不返回成功。不存在网络/异步 await 跨越该同步边界的现有调用依据。

原片段内存实测（套住当前 binding 调用，仅证明事务原语，不冒充未来领域全部已包好）：

```text
new binding rollback: event_failure
rollback rows={"account":0,"scope":0,"event":0,"status":"pending_identity"}
nested outer rollback: outer_failure
nested rows={"account":0,"scope":0,"event":0,"status":"pending_identity"}
nested commit accounts=1
```

事务本身可执行；S02 是领域使用范围遗漏。§6.3 的故障用例还应实际断言 scope 零残留，原文 r3:651 只列账号/状态/事件/冲突，没有列 scope；当前探针已验证原语会回滚 scope，但最终实现不能用缺少该断言的测试声称覆盖它。确认/否认的外层失败、改判原画师重算失败也不能被一个新建账号用例冒充已实测。

## 迁移与 schema 复核

从 r3:448–505 直接抽出 SQL，在 :memory: 执行，再执行当前 002—004，结果 22 表。另在独立内存库顺序执行当前 001—006，比对身份表：

```text
artist / artist_name / account：无新增或遗漏列，类型/非空/默认值一致
binding_candidate：仅 artist_id/platform/account_uid 由可空变 NOT NULL
artist_fetch_scope：仅移除 first_full_done
society / society_relation / artist_selection：一致
identity_event：at 默认 strftime 表达式仅空白格式差异，函数/参数一致
non-PK indexes：account_platform_uid；binding_candidate_pending_unique
```

005 的身份列及 identity_event、006 的 binding_evidence 全部收入，画师级 first_full_done 为明确删除项，不算漏列；没有额外冲突表/状态。account 的列为 id/artist_id/platform/account_uid/display_name/status/binding_origin/first_full_done/binding_evidence。保留代理主键+三元组 UNIQUE 符合 551 的可观察要求。

约束实测：

```text
NULL artist_id rejected: NOT NULL constraint failed: binding_candidate.artist_id
NULL platform rejected: NOT NULL constraint failed: binding_candidate.platform
NULL account_uid rejected: NOT NULL constraint failed: binding_candidate.account_uid
pending duplicate rejected: UNIQUE constraint failed: binding_candidate.artist_id, binding_candidate.platform, binding_candidate.account_uid
same key denied allowed=2
artist invalid status rejected: CHECK constraint failed: status IN ('pending_identity','confirmed')
```

新空基线下 NOT NULL 与部分唯一索引兼容，正常 addCandidate 的三键调用不变。方案没有承诺把旧可空候选行直接迁入新结构，而是删开发库重建，所以不存在本轮必须补数据清洗迁移的理由。实际 .data 内容未审见前述 BLOCKED。

002—004 当前字节可作施工冻结值：

| 文件 | 字节 | SHA256 |
|---|---:|---|
| 002_attribution.sql | 543 | A8E88FD562899EBF3F9918AF358B34503D5C1011E975776DA456CE17061963F7 |
| 003_account_health.sql | 397 | AC3D06FEBF0E49DA1450FA22C7B483FB42DC29919AE5E80F6C47484D7E49E598 |
| 004_library.sql | 446 | 5AFE19BC7B080BBCB4E83695A19293996C789CA624F32C858EE199B936816832 |

r3:514 明确逐字不动，SQL 实测也是加载这些原字节；这证明方案保留边界，不代替施工后再次比对。

实际 `rg -n "first_full_done" src/server` 命中当前 binding.js:50，repository.js:116/125/132/139/162/165/168/171，005:26/27/30/31。R03 点名去除画师 scope 的 get/list/set 及 repository.test:50–52/183/190，并改 binding 注释；R01 同时删 005。未发现本轮扫描范围外另有画师级消费者。保留账号 CHECK、统一 ACCOUNT_FIELDS、账号 UPDATE 是必要引用；N07 错在预测命中数，并非这些引用应删。

## §9.2 承接断言逐条复核

| 行/对应 | 可执行性 |
|---|---|
| 693 R01/R02 | 可执行；SQL 已独立实测，22 表、候选 NULL、画师非法状态均可断言。 |
| 694 R03 | 可执行；scope 存在与账号级重置有现实对象，不应保留被删画师级读取。 |
| 695 R05 | 四读同键集、证据数组和幂等返回可执行；不能用键名 rg 次数代替行值验证。 |
| 696 R06 | 触发器故障可执行；需覆盖 scope 与实际领域外事务，S02 尚未承接。 |
| 697 R07 | 两种自动绑定状态路径可执行。 |
| 698 R08 | 三出口归零、保留画师、非恢复待识别保持，以及 559 多账号恢复均可执行；两个人工改判分支都要覆盖原画师。 |
| 699 裁定七 | 归档归零再恢复、账号位归零、scope 不重复可执行；不强造恢复后 0 的不可达写入失败样本。 |
| 700 R10 | 模块不导出策略、probe_new 走弱证据可执行，不必暴露 classifyEvidence 来测试。 |
| 701 R11a | 真实/合成样本与快照只读可执行；多键组装契约仍缺，见结构测量。 |
| 702 R11b | 五写分支响应带本次键结果可执行；“改判后 0 条”在指定合成样本不成立，S03。 |
| 703 R11c | 事件更名后的 1 条断言可执行。 |
| 704 R12 | 混合字段/未知状态/归档未确认错误可执行；是有理由的工程输入契约，不当作 02 新规则。 |
| 705 R13a | 错误码与 getAccount 计数可执行；归档/恢复/改名各成功路径 1 次读取+1 次结果读取，404 一次，路由零次。缺 origin 边界反例，S01。 |
| 706 R13b | 静态 import 无环断言可执行；书面 PowerShell 自证本身不通，S07。 |
| 707 R14 | 删除公开面及产品快照导出可执行；快照仍留测试调用，S09。 |
| 708 R15 | 配置目录抛错、静态父路径为文件返回 404 可执行；后者属 HTTP 测试，本轮未运行。 |
| 709 R17 | 两侧各自断言合法字段/旧名/排除已证伪可执行；无“同集合”强制门槛。 |
| 710 R18 | deny 独立建档反例可执行；两个端点只是服务端承接，不能冒充尚未建成的两个 UI 锚点；无封面测试耦合未解，S05。 |
| 711 R19 | 真样本 0、合成 1 可执行；“→改判解除”不能执行为真，S03。 |

## §9.3/G 组实测输出

§9.3 两条 PowerShell 命令已亲自执行（文件读取明确 UTF-8，seq 排序为字符串序）：

```text
11 12 537 538 539 540 541 542 543 544 545 546 547 548 549 550 551 553
554 555 556 557 558 559 56 561 562 563 564 58 67 72
用例总数：50
去重 seq：32
```

与 r3:718 一致。这只验证命名统计；未把命名覆盖冒充断言语义覆盖。

G 组命令实测摘录（完整错误的关键路径/错误码如下，未启动监听）：

```text
node --version
v24.21.0

node --test tests/integration/server tests/unit/server
Error: Cannot find module 'D:\program files\tools\codeg-YDP\tests\integration\server'
Error: Cannot find module 'D:\program files\tools\codeg-YDP\tests\unit\server'
code: MODULE_NOT_FOUND
ℹ tests 2 / pass 0 / fail 2
exit_code=1

node --test tests/integration/identity tests/unit/identity
Error: Cannot find module 'D:\program files\tools\codeg-YDP\tests\integration\identity'
Error: Cannot find module 'D:\program files\tools\codeg-YDP\tests\unit\identity'
code: MODULE_NOT_FOUND
ℹ tests 2 / pass 0 / fail 2
exit_code=1

node --test tests/unit/identity
Error: Cannot find module 'D:\program files\tools\codeg-YDP\tests\unit\identity'
ℹ tests 1 / pass 0 / fail 1
exit_code=1

node --test tests/unit/identity/names.test.js
✔ 541 标准名按 Y>D>P 取名，旧顺序 Y>P>D 不再生效
✔ 562 YWiki 最新画师名第一优先，无记录时回退 541 的 Y>D>P
ℹ tests 2 / pass 2 / fail 0
exit_code=0
```

没有运行完整 G1/G4/G5 或 npm test/build：G1 的临时库测试会写文件，G4/部分 G5 测试通过 server.listen 启动服务（routes.test.js:9–16），build 写 dist，均超出“唯一写入报告/不启动服务”的本轮边界。G2/G3 的目录参数失败在装载测试文件前，故实测没有执行其内部服务。以下为逐组推演，不冒称整改后运行：

| 组 | 中间态/判定 |
|---|---|
| G0 | 不执行 .data 操作；备份主文件的常规步骤有意义，但允许删除未备份 WAL 的分支阻断，现场闭库状态为 BLOCKED，见 S06。 |
| G1 | 新 SQL + 当前 002—004 在内存可建 22 表；db.test 四处版本字面量与本组同改合理，schema-negative 现有 4 例不调用删列访问。此组限定命令有可能绿；全量 repository.test 的 545/561 此时仍红，方案已明确推迟 G3，因此不能宣称中间全套绿。 |
| G2 | 原命令实测红：MODULE_NOT_FOUND。修正装载方式后，基座测试是否通过仍需施工实测；r3:743“identity 断言未改写仍绿”并不成立，545/561 正在等 G3，所幸此组范围没有运行它们。 |
| G3 | 原命令实测红；即使修正命令，新 R19/R11b“合成冲突→改判解除”仍红，见 S03。R19 夹具与 R11 同批、R03 旧断言同批改写的顺序本身合理；R06 新 transaction.test 首次到本组运行。 |
| G4 | 未执行含监听的 routes.test；其 tests/unit/identity 参数已用同环境单独证实会 MODULE_NOT_FOUND。即使命令修正，S01 的 manual/auto 边界反例仍应红。R13a 错误码与测试同批改是合理的。 |
| G5 | 未运行，不能预测全绿；S02 的名称原子性遗漏不会被现有两条纯名称优先级 unit 测试检出。web 删除与消费者重建边界合理，S05 的测试事实耦合仍存在。 |

三支只读校验器本轮已运行：

```text
node tools/verify-batch-plan.mjs       → PASS V1–V7
node tools/verify-schedule.mjs         → PASS SCHEDULE（55 项 / 1120 条）
node tools/verify-batch-table.mjs B03  → PASS BATCH-TABLE B03
统计：未实现 196
```

结构账通过不抵消上述功能/事务/命令失败。

## 文字一致性与自证实测（不少于 5 处）

| 核查位置 | 实测/推导结果 | 判定 |
|---|---|---|
| r3 总行数 | 820 | 吻合 |
| r3:3 的文件范围 | 37，非 41 | S11/N08 |
| r3:65–90 的计数 | 22 个拆分后 R 项；>2 六项为 R03/R08/R11a/R13a/R13b/R14 | 内部吻合；不以其自写阈值替代用户本轮口径 |
| r3:693 的表数 | 新 001=9，002=5，003=4，004=4，合计 22 | 内存实测吻合 |
| r3:715–728 | 32 seq/50 用例 | 吻合 |
| r3:6/780 与 fill | notes[16]+[17] 两项，现总数 18 | 当前对象吻合；历史逐字 append-only 缺前像 |
| r3:147 | 原 3 行预测少计，至少 5 行（含方案自己保留的 scope 注释） | S10/N07 |
| r3:339 | PowerShell ParserError，未进入 rg | S07 |
| r3:658 | 保留 config/http 的必要 JSON 编解码必然命中 | S08 |
| r3:225 | unanchored DELETE FROM artist 匹配 artist_selection；新 removeFetchScope 还会增加 artist_fetch_scope 命中 | S08 |
| r3:364 | 快照测试的 4 个调用不应消失 | S09 |
| r3:34、367、809、817 | 仍要求主控同步 web 文件清单，但 construction-plan:106/115/157–162/315 已体现 errors/guard 与 web 删除/重建；这是过时待办，不是缺产品落点 | 非阻断记录残留 |

P 对照表部分 L 行号指向章节标题或前一空行，能由节名找到正文，不单独作施工阻断。末行 r3:820 的“K1 追加一项”只指 notes[16] 的三条裁定，r3:780 已另列 notes[17]；不据此重新要求写成三条或删除裁定七。

## 对一审 r3 PASS 的独立复核

同意：候选实际字节一致；32 seq/50 统计成立；R03 的 binding.js:50 注释确是一个已有同步位置；R01 合并范围、R02 非空约束、R04 不落冲突表、真实/合成样本分开、R07/R08 的统一方向、R09 删除虚假解析器、R10 私有策略、R12 分派回领域、R13b 单向依赖、R17 两侧不强制同集合等方向合理。裁定四允许测试直写存量形态，不应再因没有产品导入 UI 误判为造入口。N07/N08 单独均不阻断。

不同意以下整体“已修/PASS”判断：

- 一审:29/30 的功能与模块化成立，遗漏 R13a 对 origin 的信任边界回退，以及 Q10 点名名称动作的独立领域原子性。
- 一审:55、98–105 以文件路径存在支持 G 组可执行，未实际验证 Node 目录参数；G2/G3 亲跑立即失败，G4 有同类参数。
- 一审:62/78 只核对五触发点与措辞自洽，没有验证合成重复账号的“改判解除”断言；UNIQUE 与 reassign 行为已经给出反证。
- 一审:57 对 G0“备份足够”的判断没有覆盖方案自己允许的 WAL 分支，主文件可读与备份状态完整不是同一件事。
- 一审:33 的修改空间成立，未发现 R18 把封面测试对账号添加的耦合改成对候选确认的耦合；六项“构成说明”不自动证明每个未来小改动只动权威位置。
- 一审:31“各项自证 0 命中设计成立”不成立：PowerShell 花括号命令不能解析，表名前缀匹配、合法 HTTP/config JSON、快照调用均是确定的残留，不是尚未施工导致的暂时命中。

一审报告:12 的 r3 哈希展示另多了一个字符（`...B24F...`），其:21 候选绑定为正确 `...B2F...`，实际报告及三对象已独立重算；此展示勘误不改变本轮对象绑定，也不作为 FAIL 的依据。

## N07/N08 判定

**N07 属实，不单独阻断。** CHECK 行与 UPDATE 体必须保留；方案自己在 scope SQL 注释还留了该词，使其预测至少 5 行。错的是自证命中范围/计数，不能据此要求删正确约束，也不能冒认发现真实删列遗漏。登记为 S10。

**N08 属实，不单独阻断。** src/tests 是 37 文件，旧 41 文件候选清单另含工程配置；登记为 S11。未见该数字本身导致遗漏某条 seq 或漏读某个必需职责的证据。本报告不是因为这两个文字问题否决方案。

## 结论段：能不能直接拿去施工

**不能。DECISION: FAIL。** 必须先收口 S01—S06 的具体方案缺口：人工端点的可信 origin、名称领域原子边界、合成存量冲突的真实可执行断言、G 组测试装载命令、入口事实的重复维护、G0 完整一致备份流程。不得靠新增自动合并、产品导入入口、兼容迁移或额外包装文件迁就这些问题。

S07—S11 只登记为非阻断命令/文字问题；N07/N08 不被升级为功能缺陷。完整 UI 修改半径、冲突改键后的组装契约、fill 历史 append-only 与现场 G0 状态的局部 BLOCKED，分别已说明缺什么；不把这些未知写成已验 PASS。修订候选按项目既定一审后再二审流程复核，本报告不授权也未执行施工。

## 报告自身

报告字节数（UTF-8，无 BOM）：35395 B。

为避免文件包含自身实际 SHA256 的循环定义，下面是明确的规范化散列：仅把 `SHA256-NORMALIZED:` 后的 64 位值置为 64 个 ASCII 0，其余字节不动再计算。**最终文件实际 SHA256 在交付消息末尾给出**，不能把规范化值冒充实际文件哈希。

SHA256-NORMALIZED: F49D7E9B91844267FD27833BBEEFFB354FDC1CE143C6F07D1E984AA0F1E67D29
