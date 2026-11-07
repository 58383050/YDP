# B03 代码质量二审 r1

- 审查对象与哈希核对：`artifacts/B03/candidates/m01-tree.txt`，4,127 B，SHA256 `9BDDB0AAD52D6D971DC9F9B985564E16B439060DC1935B71FCCF2B2A852754BA`。先按每行路径执行 `Get-Item` 与 `Get-FileHash -Algorithm SHA256`，**41/41 字节数及哈希一致**；2026-11-04T21:19:46+08:00 再核，仍为 41/41，清单未变。
- 审计时间：2026-11-04T21:08:17+08:00 开始核对，审计结束时间见下方。本报告针对该候选，不覆盖后续整改版本。
- 通读范围：工程配置 4 文件；server 基础及 artist-panel 读模型 5 文件；identity 5 文件；迁移 6 文件；web 9 文件；测试及夹具 12 文件，共 **41 文件全部逐文件读完**。`package-lock.json` 的 1—1663 行亦完整读取。另以 `rg` 在当前 `src/`、`tests/` 内追踪引用；未读旧工程、旧补丁链、禁读 tag 或需求原件。
- 验证方式：静态通读、引用追踪，以及单进程 `DatabaseSync(':memory:')` 探针；探针只加载本候选的迁移与模块。未启动 HTTP 服务、未运行 npm install/test/build、未访问 `.data/`，未修改任何候选文件。测试文件内静态计得 49 个 unit/integration 用例；“49/49 绿、build 通过”仅为任务背景，本审计没有据此声称独立重跑通过。
- 审查口径：代码结构审计，采用用户给定四维及修改文件数阈值；不逐条核对需求。使用 Stop That Shit 的 review 工作方式，不宣称存在机器强制拦截。

## 总裁定：FAIL

四维均存在可定位问题。现有工程已有清楚的文件边界和仓储注入，领域模块也能脱离 HTTP 调用；但这些优点不足以抵消路由业务分派、同一策略多处维护、基线修补迁移、不可达业务形态的测试以及修改耦合。已列六项整改不能直接推出四维 PASS。

## 四维判定表

“证据数”按下方独立问题编号计数，同一问题可以影响多个维度，不按代码行重复累计。

| 维度 | 判定 | 一句话依据 | 证据数 |
|---|---|---|---:|
| 1 模块化 | FAIL | 基本调用方向成立，但 PATCH 业务分派留在 routes，账号映射/序列化跨层分散，领域复合写入没有原子边界，证据策略由可变全局 Set 决定。 | 4：Q01/Q09/Q10/Q11 |
| 2 禁止补丁套补丁 | FAIL | 005/006 补齐同一新基线，人工优先选择、绑定后置处理及名称检索分别存在重复维护点。 | 6：Q03/Q04/Q05/Q07/Q08/Q09 |
| 3 不给不存在的东西加判定/校验 | FAIL | 缺字段与账号存在性重复检查；冲突正例依赖不存在于当前业务入口的历史/导入写法；还有无调用方接口与吞错回退。 | 6：Q02/Q05/Q06/Q12/Q13/Q14 |
| 4 修改空间 | FAIL | 三次只读影响测量中两次达到 3 文件，且代码内确有同一后置处理、搜索及账号投影的同步修改点。 | 9：Q01/Q02/Q03/Q04/Q07/Q08/Q09/Q10/Q15 |

依赖方向的正面核查：`src/server/main.js:8-23` 是组合根，显式创建 db/repo/routes/handler；`identity/routes.js:4-16` 调用领域函数；`identity/repository.js:5-8` 闭包接收 db，业务 SQL 写入集中于该文件；`artist-panel/query.js:3-8` 跨域只读组装。静态 import 图未发现循环，未发现其他产品域直接写 identity 表。内存探针直接调用 binding/names/conflicts，证明其不依赖 HTTP 服务。web 尚为空壳，并未形成完整的 web→api→HTTP 业务链，不能把它写成已集成通过。`src/web/shell/store.js:4-13` 是显式的应用会话状态单例；本报告不把单页应用拥有一个显式 UI store 本身判作缺陷。Q11 指出的是另一种可变隐式策略依赖。

## 问题清单

路径均相对项目根；每项关键代码摘录不超过 3 行。最小修法只说明责任落点，不提供整改实现。

| 编号 | 维度 | 文件:行 | 证据（关键代码） | 为何违反 | 最小修法 | 是否已在六项整改内 |
|---|---|---|---|---|---|---|
| Q01 | 1、4 | `src/server/identity/routes.js:80-88` | `if (body?.displayName !== undefined) {`<br>`if (body?.status === 'pending_archive') return requestArchive(repo, accountId);`<br>`if (body?.status === 'active') return restoreAccount(repo, accountId);` | 路由决定字段竞争顺序、状态对应动作以及无支持变更的处理；这些决定不能由独立领域调用复用。内存调用 PATCH handler 同时传 displayName 与 archived/confirmArchive，结果只改名，status 仍为 active，证实这不是单纯解包。 | 将账号变更命令的分派和互斥决定收回身份领域，路由仅解析后调用。 | 是，(d) |
| Q02 | 3、4 | `src/server/identity/routes.js:24-30,63,79`；`src/server/identity/binding.js:27-30,74,199-200,208-209,218-219`；`src/server/identity/names.js:31-35` | `requireFields(body, ['artistId', 'platform', 'accountUid']);`<br>`if (!artistId || !platform || !accountUid) throw badRequest('binding_fields_required');`<br>`requireAccount(repo, accountId);` | POST 的三个字段在路由和领域重复判缺；PATCH 先查账号，四个实际动作又各查一遍。实测每个成功 PATCH 共 3 次 getAccount，其中 1 次是前置重复查询，另两次分别是领域读取和返回结果读取。两层判缺的集合及错误码还不完全相同，修改时要同步。 | 保留传输层 body/ID 解析，将字段业务有效性与账号存在性统一由领域负责。 | 是，但 (c) 没区分有效的边界解析与重复业务校验 |
| Q03 | 2、4 | `src/server/identity/binding.js:95-96,109-110,124-131`，相关路径 `:51-64,217-224` | `repo.setArtistStatus(artistId, 'confirmed');`<br>`repo.addFetchScope(artistId);`<br>`if (repo.getArtist(artistId).status === 'confirmed') repo.addFetchScope(artistId);` | 人工改判、人工覆盖自动、新建人工绑定三处复制“确认+纳入范围”；新建人工绑定随后在 131 又重复纳入。131 对自动且已 confirmed 的画师则有实际作用，不能整体删除。注册、确认与恢复另有范围维护点，说明整改必须覆盖真实语义而不是仅压缩行数。 | 在既有领域职责内集中绑定后置处理，并保留人工确认与自动绑定不同的状态语义。 | 部分，(b)；当前并不存在名为 ensureFetchable 的函数 |
| Q04 | 2、4 | `src/server/db/migrations/001_identity.sql:1-26`；`005_identity_columns.sql:1,5-46`；`006_identity_evidence.sql:1-4` | `-- 非键列由具体 seq 的后续迁移追加`<br>`ALTER TABLE binding_candidate ADD COLUMN artist_id INTEGER;`<br>`ALTER TABLE account ADD COLUMN binding_evidence TEXT NOT NULL DEFAULT '[]';` | 001 先建不完整身份表，005 用 15 次 ADD COLUMN 补齐，006 再补 1 列；未见旧数据转换或兼容分支。005:34 还直接以迁移便利为由放弃候选三列 NOT NULL。内存探针确认 artist_id/platform/account_uid 全 null 的候选可入库。就本次独立新工程基线而言，这是用后置迁移修缮基线，不是已发布数据模式的正常演进。代码没有重建表、覆写或注入补丁，不能捏造这类证据。 | 将本次身份域完整结构收回基线并恢复候选非空约束，消除重复状态列时同步清理查询和测试。 | 是，(a)，但 002—004 还需按其独立域职责处理 |
| Q05 | 2、3 | `src/server/identity/binding.js:42-47,78-85`；`tests/integration/identity/binding.test.js:14,43-45` | `const manual = rows.find((row) => row.binding_origin === 'manual');`<br>`if (manual) return { account: manual, origin: 'manual' };`<br>`const manual = rows.find((row) => row.binding_origin === 'manual');` | 人工优先的选择另写了一份 resolveBinding，当前只由测试消费，writeBinding 并不调用它。它不是第二个绑定写入器，但确是第二份需同步的选择策略；测试验证此读函数不能替代验证真实写入分支。 | 删除没有产品消费的重复解析器并让断言落到实际仲裁路径，或让真实调用统一消费同一选择职责。 | 是，(e) |
| Q06 | 3 | `tests/integration/identity/_fixture.js:30-34,53-59`；`src/server/identity/conflicts.js:7-15`；`src/server/identity/binding.js:81-115` | `// 该形态无法由 writeBinding 造出`<br>`const secondAccount = repo.addAccount({`<br>`if (artistIds.length < 2) continue;` | 从空库沿当前组合根可达的业务写入，同 platform+uid 已存在时只跳过、返回或改判原行，不会新增第二画师行；detectConflicts 的非空输出却要求该形态。唯一正例夹具绕过领域写入，理由是“导入/历史数据”，当前候选没有该输入路径。实测人工跨画师改判产生 binding_conflict 事件，detectConflicts 仍返回 []；该函数也未读这些事件。这是业务可达性缺口，不是某个 if 在任意手工 SQL 数据下都不可达。 | 将提醒依据接回当前真实仲裁事实及其测试，不能以未存在的导入/历史流程为夹具免责。 | 否 |
| Q07 | 2、4 | `src/server/identity/binding.js:93-97,108-112,187-194`；`tests/integration/identity/binding.test.js:147-155` | `repo.reassignAccount(manual.id, artistId, 'manual');`<br>`repo.reassignAccount(auto.id, artistId, 'manual');`<br>`repo.setArtistStatus(account.artist_id, remaining > 0 ? 'confirmed' : 'pending_identity');` | 账号离开原画师后的维护散在解绑路径，两个改判分支直接重指账号，只维护目标画师。内存实测：改判后原画师账号数 0、状态 confirmed；解绑最后账号后对应画师则为 pending_identity。这里不以需求判哪种状态正确，而是指出“离开原画师后怎么办”没有同一处理责任，改此策略必须检查三处；现有改判测试只检查原画师账号数。 | 将账号移离原画师后的状态维护收回单一领域操作，必要差异也在该处明确表达。 | 否，(b) 只覆盖目标画师的后置处理 |
| Q08 | 2、4 | `src/server/artist-panel/query.js:27-34`；`src/server/identity/names.js:57-63`；`src/server/identity/repository.js:79-89` | `(row.name ?? '').includes(needle) ||`<br>`row.formerNames.some((name) => name.includes(needle)) ||`<br>`WHERE n.name = ? OR n.name LIKE ? ESCAPE '\'` | 侧栏自己做 JS 名称过滤，身份域另由 SQL 搜索全部有效名称，两份搜索范围和匹配语义需同步。内存建立 y=Y-name/d=D-name、尚无账号的画师后，searchArtists('D-name') 返回 [1]，listArtistPanel({q:'D-name'}) 返回 []。保留指定落点不等于允许另写一套搜索规则。 | 保留侧栏读模型和命名接口，让筛选命中集合复用同一身份搜索职责。 | 否；(f) 是保留接口要求，并未解决重复策略 |
| Q09 | 1、2、4 | `src/server/identity/repository.js:94-143,187-212`；`src/server/identity/binding.js:87-97,108-122` | `bindingEvidence: JSON.stringify(evidence),`<br>`return row ? { ...row, bindingEvidence: JSON.parse(row.bindingEvidence) } : null;`<br>`return { skipped: false, account: manual, created: false };` | 账号投影在 getAccount/listAccounts/listAllAccounts/listAccountsByPlatformUid 四份 SQL 中维护；只有两份含并解码 evidence，幂等人工绑定返回缺少 evidence 的原始查询行，新建/改判返回另一种行形状。账号证据在领域先编码，候选证据却由仓储编码，存储细节跨层不一致。改判还不消费本次 evidence，探针传 new 后读回 old；这只是分支差异事实，不在本审计推定历史证据应被覆盖。 | 将账号行投影及证据编解码集中于仓储的同一映射职责，让领域各分支返回同一账号形状。 | 否，(a) 合表和 (e) 删导出都不会消除它 |
| Q10 | 1、4 | `src/server/identity/binding.js:93-97,115-131,149-163,167-183`；`src/server/identity/names.js:37-52`；`src/server/identity/repository.js:5-8`；对照 `src/server/db.js:31-38` | `repo.addAccount({`<br>`repo.setArtistStatus(artistId, 'confirmed');`<br>`repo.addEvent('binding_confirmed', ...);` | 一个领域动作跨多次自动提交 SQL，却没有原子工作单元；唯一 BEGIN/ROLLBACK 仅用于迁移。内存临时触发器让 identity_event INSERT 报错后，writeBinding 抛错，但账号已存在、画师已 confirmed、事件数为 0。临时触发器只是故障注入，并非声称候选自带该触发器。新增一次证据或状态写入会扩大半完成窗口。 | 由既有仓储提供原子执行边界，让领域的一次复合变更完整提交或回滚。 | 否 |
| Q11 | 1 | `src/server/identity/binding.js:7-10,137` | `export const STRONG_EVIDENCE_KINDS = new Set(['homepage_link', 'cross_link']);`<br>`STRONG_EVIDENCE_KINDS.has(item.kind)` | const 只固定 Set 引用，导入方仍可 add/delete，所有请求共享被改变的强弱证据策略。内存进程中 add('probe_new') 后，相同证据分类由 weak 变 strong。当前没有外部消费此导出，暴露可变策略没有实际调用需要。 | 将证据分类策略封装为模块私有的不可外改规则。 | 否 |
| Q12 | 3 | `src/server/identity/repository.js:164-169,182-184`；`src/server/identity/conflicts.js:33-37`；`src/web/shell/api.js:19-22`；`src/web/shell/routes.js:8-10`；`src/web/shell/theme.js:29-30` | `listFetchScope() {`<br>`export function bindingSnapshot(repo) {`<br>`export const api = {` | 真正无任何候选调用方的公开面有 4 个：listFetchScope、api、openTarget、setDark；api 内含两个未被调用的方法。bindingSnapshot 则有测试调用，但只是测试前后比对助手，被放进产品域。其余测试专用公开面详见下方，不能混称“无调用方”，也不能删掉 (f) 指定接口。 | 移除无现实消费者的可选公开面，将纯测试快照移回测试职责，保留已明确指定的后续接入接口。 | 部分；(e) 仅列了其中 listFetchScope，漏了 web 三个公开面及快照助手 |
| Q13 | 3 | `src/server/config.js:8-19`；`src/server/http.js:49-56`；`tests/unit/server/config.test.js:52-54` | `} catch { return {}; }`<br>`/* fall through to 404 */` | 可选配置缺失与静态文件不存在是真实输入，但 catch 将权限、路径类型等其他读取失败也变成成功默认配置/404。以 configFile='src' 读取目录实测返回默认 port 3001，而不是暴露读取错误。测试只覆盖缺失配置，不能支持所有读失败都等价于缺失。问题是回退过宽，不是要求给未来错误继续加一堆分支。 | 将缺失回退限于真实缺失，其他读取失败交回现有错误通道。 | 否 |
| Q14 | 3 | `src/web/shell/api.js:10-16`；`src/server/http.js:33-39,110-113` | `const data = await res.json().catch(() => null);`<br>`if (!res.ok) {`<br>`return data;` | 当前服务端 API 成功路径总是 sendJson，没有一个成功空响应契约；通用客户端却把解析失败降为 null，并在 res.ok 时成功返回。用进程内 fetch 替身（没有网络）返回 200 且 JSON 解析失败，api.get 实测解析为 null。无消费者的封装已经先替不存在的成功空响应做了吞错回退。 | 让成功响应的 JSON 解析失败保持失败，错误响应处理按现有服务端契约收窄。 | 否 |
| Q15 | 4 | `tests/integration/identity/routes.test.js:28-43,46-75`；`tests/integration/identity/schema-negative.test.js:58-66`；`tests/integration/server/db.test.js:47-48,61-63` | `assert.deepEqual(keys, [`<br>`assert.equal(routes.some((r) => r.method === 'POST' && r.path === '/api/accounts'), true);`<br>`assert.equal(version, 6);` | 绑定入口测试冻结整个路由表，连 selection/conflicts 等非绑定注册也计入；“无封面”测试又硬绑账号创建端点；迁移版号 6 在同一文件四处硬编码。撤下来源管理入口必须改两份测试，后续追加一个迁移还要同步四处同一版号事实。 | 让测试围绕各自行为断言，消除无封面与账号端点的耦合，并使迁移版本预期只有一个维护点。 | 否，六项未包含测试结构的这一层耦合 |

### 第三维逐项统计

**重复校验：2 组；按字段及实际分派分支展开，共 7 对。** 不是“7 个独立守卫函数”，也不把同一次返回结果读取算作校验。

| 对号 | 同一事实 | 上层位置 | 下层位置 | 备注 |
|---|---|---|---|---|
| D01 | artistId 缺失 | routes.js:27/63 | binding.js:74 | 上层检查原值，下层检查 Number 转换后的值；重叠但不等价。 |
| D02 | platform 缺失 | routes.js:27/63 | binding.js:74 | String 转换前后再次判缺。 |
| D03 | accountUid 缺失 | routes.js:27/63 | binding.js:74 | 同上。 |
| D04 | PATCH 改名账号存在 | routes.js:79 → binding.js:29 | names.js:32 | 同一次动作重复读取同一账号。 |
| D05 | PATCH 待归档账号存在 | routes.js:79 → binding.js:29 | binding.js:200 | 同上。 |
| D06 | PATCH 归档账号存在 | routes.js:79 → binding.js:29 | binding.js:209 | 同上。 |
| D07 | PATCH 恢复账号存在 | routes.js:79 → binding.js:29 | binding.js:219 | 同上。 |

以上均为 `src/server/identity/` 内相对文件名。按静态责任点计，是 routes.js:63 和 :79 两处上层重复入口；按下层判定位置计，涉及 binding.js:74/:200/:209/:219 及 names.js:32 五处，requireAccount 的复用实现为 binding.js:29。两种统计口径不可相加。

**无调用方与仅测试调用必须分开：** 以下统计只计候选文件的引用，不把本审计临时探针算作产品调用。

| 分类 | 数量 | 完整名单及定义位置 | 处理判断 |
|---|---:|---|---|
| 完全无调用方的公开符号/仓储成员 | 4 | repository.js:164 listFetchScope；web/shell/api.js:19 api（get/post 两成员）；web/shell/routes.js:8 openTarget；web/shell/theme.js:29 setDark | Q12；其中 listFetchScope 仅是一项仓储集合查询，没有另一个同名领域查询实现。 |
| ES 导出有模块内使用，但无外部产品/测试消费 | 3 | binding.js:7 STRONG_EVIDENCE_KINDS、:9 classifyEvidence；web/shell/store.js:4 uiState | 不是未使用实现；Set 的额外暴露构成 Q11，其余不据 export 关键字单独判错。 |
| ES 导出仅由测试调用，产品调用闭包中无消费者 | 11 | binding.js:42 resolveBinding、:51 registerArtist、:59 confirmArtist、:136 autoAssociate；conflicts.js:34 bindingSnapshot；names.js:14 applyArtistNames、:24 renameArtist、:57 searchArtists、:67 falsifyAlias、:80 restoreAlias；artist-panel/query.js:5 listArtistPanel | 不等于全部应删：重复解析见 Q05，快照助手见 Q12；注册/确认/自动关联是可独立调用的领域动作，不仅凭尚未接 HTTP 判作多余；names 五项与 listArtistPanel 按 (f) 保留。 |
| 仓储成员仅由测试消费 | 4 | repository.js:161 getFetchScope、:167 setArtistFirstFullDone、:182 listSelection、:223 listEvents | 其中画师 first_full_done 的写入只用于测试，不证明存在产品状态消费者；其余查询亦不能一概当成重复业务实现。 |

**不可达/假设构造：** 确认 1 组，即 Q06 的跨画师重复账号冲突形态及 `_fixture.js:30-59` 为其虚构的“导入/历史”前提；在当前正常业务写入闭包下，detectConflicts 的非空输出不可达。未发现其余可证明永远不可达的分支，不把“本测试没走到”当作不可达。特别是 binding.js:131 的自动 confirmed 路径可以实际到达；resolveBinding 的 auto/null 返回也能由合法仓储状态构成，不能称为逻辑死分支。

**参数与返回值：** 未发现完全不使用的具名参数（0 项）。现有调用点完全不消费返回值的函数/成员有 8 项：binding.js:27 requireAccount；repository.js:55 upsertPlatformName、:65 setCurrentName、:219 addEvent；names.js:14 applyArtistNames、:24 renameArtist、:67 falsifyAlias、:80 restoreAlias。后面四个属于 (f) 保留接口，返回未消费不是删除该动作的理由；其中 names.js:26/:76/:89 为返回值追加的读查询目前没有消费者。repository.js:221 为无人消费的事件 ID 提取值。此项是精确的消费盘点，不把所有“调用者忽略一次命令返回值”的情况算作缺陷。

**DB 已保证却又判空：** 未确认此类无效守卫（0 组）。account.display_name 的 NOT NULL 不排除空字符串，因此 names.js:39/:100 的空显示名过滤有实际意义；candidate 三列当前可 null，更不能说 DB 已保证。repository.js:188-194 的待确认候选预查与 005:44-46 唯一索引并非无效双校验：预查负责返回已有 ID，约束负责拒绝重复插入，效果不同。名字 upsert 的存在性查询同理。HTTP JSON 语法解析、路径 ID 解析与领域业务有效性检查也不是天然重复。

**catch/回退：** 确认应整改的过宽/无契约回退 3 处：config.js:12-13、http.js:52-56、web/shell/api.js:10，分别见 Q13/Q14。配置 JSON 语法失败明确抛错（config.js:15-19），迁移失败回滚并重抛（db.js:31-38），HTTP 读取/执行失败统一返回错误（http.js:89-127）均有当前责任，不按“出现 catch”就判过度设计。schema-negative.test.js 对禁止字段的负向断言本身不属于虚构产品实现；本报告只指出其中与另一端点耦合的 :65，不要求删除全部负向测试。

## 修改半径实测

测量方式为只读地追踪当前控制流、数据映射和测试断言，**没有实际改文件**。列出保留有效行为验证所需的最小文件集合；产品文件与测试文件分别计数，然后按用户“≥3 文件即 FAIL”的总数口径裁定。不虚构尚未建立的 M5 组件。

| 测量 | 固定的具体小改动 | 必须改动的具体文件及原因 | 产品/测试/合计 | 判定 |
|---|---|---|---|---|
| (i) 改“绑定只允许两个入口” | 在现有服务端落点中撤下来源管理直接添加端点，仅保留候选确认作为这两条声明路径中的人工绑定路径；这是影响测量用例，不是建议改业务规则。 | `src/server/identity/routes.js:59-72` 撤下 POST /api/accounts；`tests/integration/identity/routes.test.js:32-40,51-57` 改白名单及直接创建用例；`tests/integration/identity/schema-negative.test.js:65` 去掉“无封面测试必须存在该端点”的断言。 | 1 / 2 / **3** | FAIL。产品注册本身集中；失败点是另两份测试冻结同一端点事实，其中一份属于别的关注点。 |
| (ii) 改“同名冲突判定” | 精确采用代码实际判定对象：同 platform+uid 跨画师的冲突，新增“归档账号不参与”这一条件；当前实现并不以显示名相同作为冲突条件。 | `src/server/identity/conflicts.js:7-15` 统一过滤参与者；`tests/integration/identity/conflicts.test.js:7-25` 所在测试文件增加归档参与者的正反例。现有 `_fixture.js:39-60` 已提供两方账号 ID，可直接复用，不必改夹具。 | 1 / 1 / **2** | 此次半径 PASS。判定算法确实集中；Q06 的可达性缺口仍须单独解决，不能由这个 2 文件结果免除。 |
| (iii) 给 identity 域表加字段 | 候选没有名为 identity 的表，明确以 `artist` 为最小代表：增加普通 `label TEXT NOT NULL DEFAULT ''`，能通过既有仓储 create/get/list 读写，不增加新 HTTP/UI 行为。 | `src/server/db/migrations/005_identity_columns.sql:5` 附近增加该身份域列；`src/server/identity/repository.js:12-20` 接收、写入并在两份投影返回；`tests/integration/identity/repository.test.js` 增加 create/get/list 的字段往返断言。默认值避免强迫其他夹具同步改。 | 2 / 1 / **3** | 按给定总文件数阈值 FAIL。单纯只加一列、完全不接任何读写可仅触碰 1 SQL 文件，但不把这种 DDL-only 结果冒充可用字段的修改半径。 |

(i) 的完整界面入口半径另为 **BLOCKED**：`src/web/App.vue:5-11` 只有空内容槽、面板宿主、模态宿主，缺少两个绑定入口及其 UI 调用代码，无法测量不存在的界面。上表的 3 文件是当前服务端约束落点的可证下界，不能把两个 HTTP 端点与两个界面锚点画等号；尤其 routes.js:54-57 → binding.js:173-182 的“否认后独立建档”也能写绑定，但代码不足以判断它未来位于哪个界面入口。此局部 BLOCKED 不改变已有明确 FAIL 的综合结论。

(iii) 若字段还须由现有账号 POST 接收并在账号查询返回，则除了 SQL/repository，还要触及 routes.js:63-68 与 binding.js:72/115-123；仅产品就至少 4 文件。当前 account 的四份 SELECT 和两个 evidence 解码位置又形成文件内部的同步点（Q09）。这是比“正常分层需要 schema/repository/测试三类产物”更实质的修改耦合。

阈值解释：上表严格执行用户的总文件数条件；一个数据库字段涉及 schema、仓储、测试三文件，本身不能证明三者应合并成一个文件。整改不得为了压数字破坏职责分层。即使六项整改全部完成，按这个字面阈值，正常字段往返改动也不能预先承诺 PASS。

## 对六项整改清单的独立复核

| 项 | 复核 | 独立证据与范围判断 |
|---|---|---|
| (a) 合并六个迁移、候选恢复 NOT NULL、删画师首次全量列 | 不充分 | 身份基线被 005/006 补齐、候选非空退化均成立（Q04）；artist_fetch_scope.first_full_done 确只在测试中读取/设置（repository.js:162-168；repository.test.js:50-52,183-190），还与 account.first_full_done 并存。必须同步处理引用与测试，不能只删列。另一方面，002/003/004 分别新建归属、账号健康、图库表，不是同一身份表连续修补；其 13 表加 001 中 society/society_relation 两表目前无业务读写者，由 db.test.js:8-31/54 冻结表名。代码结构能够证明它们是空的预建域结构，不能凭“有六个编号”认定六者都是身份补丁；若删 002—004，需明确保留或推迟这 13 表的职责，而不是不加区分搬进“身份域完整表”。 |
| (b) 131 冗余、四处 ensureFetchable 复制 | 不充分 | 95-96、109-110、125-126 是三份相同的确认+纳入处理；131 在人工新建分支重复，但自动+confirmed 分支需要它（Q03）。字面删除 131 会删掉后者，且没有解决 Q07 的原画师维护。当前没有 ensureFetchable 符号，不能把背景概念当作现存函数引用。 |
| (c) requireFields/requireAccount 与下层重复 | 不充分 | Q02 确认 2 组、展开 7 对；`requireAccount` 的实际导出位于 binding.js:27，binding.js:79 是 manual 查找局部变量。http.js:98 只做 JSON 语法解析，没有这三个字段的同义校验，因此重复主要是 routes 与领域，不是通用 HTTP server 已经验证。body 对象形态、路径 ID 解析仍属于真实边界责任，不能连带全删。 |
| (d) PATCH if 链分派 | 成立 | routes.js:80-88 确定业务优先顺序及状态动作，内存多字段调用证实吞掉 status 变更（Q01）。整改应回领域职责，单纯把 if 改成映射表仍未解决层次问题。 |
| (e) 四个“无调用方导出” | 不充分 | 四者均没有产品调用方；但 resolveBinding 在 binding.test.js:43、listSelection 在 schema-negative.test.js:50/52、setArtistFirstFullDone 在 repository.test.js:51/183 有真实测试调用，不能称“完全无调用方”。只有 listFetchScope 完全无调用。resolveBinding 有重复选择策略，画师全量标记有重复数据概念；listFetchScope 是唯一的该集合查询，getFetchScope 是单画师查询，不构成两个同义业务实现。清单另漏 bindingSnapshot 与 web 三个无消费公开面（Q12）。 |
| (f) 保留 query 与 names 五函数 | 成立 | query.js:5 以及 names.js:14/24/57/67/80 当前均有测试调用；resolveStandardName（:5）和 hoverNames（:93）还有模块内/跨域产品调用。五个预定接口应保留，不以暂未从 M5 接入判为冗余；但 query.js 的第二套搜索判定仍需改成复用（Q08），保留函数不等于冻结其重复内部实现。 |

六项之外须处理的新增问题：Q06 冲突业务可达性与虚构导入夹具；Q07 原画师维护分叉；Q08 两套名称检索；Q09 账号行映射及证据编解码；Q10 复合写入原子性；Q11 导出的可变策略；Q12 未列入的公开面/测试助手；Q13/Q14 吞错回退；Q15 测试断言的跨关注点耦合。前四维表和问题表已给出各自的行号，不以“建议重构”代替整改目标。

## 结论段

**当前候选不满足这四条；仅完成原六项整改仍不足以达到要求。** 整改还应覆盖上列清单外问题，并按本报告明确的语义收窄 (a)/(b)/(c)/(e)，保留 (f) 指定落点。对 005/006 的明确裁定是：在本次新工程候选中，它们属于基线补全修缮；不能以正常增量迁移为本次结构开脱。002—004 属不同域的预建表，不能用相同理由一并定性。

能否在整改后 PASS 必须基于新候选再次判断：除代码责任收口，还须验证真实冲突路径、失败回滚、检索一致性和分支返回形状；当前未落地界面的完整修改半径仍缺 UI 代码。若继续把所有测试文件也计入“≥3 文件即 FAIL”，schema+repository+往返测试这种必要的三文件变动仍会触线，本报告不会用未来承诺或合并职责规避该判据。

审计结束：2026-11-04T21:25:13+08:00。

报告自身字节数（完整 UTF-8 文件，无 BOM）：0000030057 B。

报告自身 SHA256 采用可复核的自校验口径：仅将下一行 `SHA256-NORMALIZED:` 后的 64 位十六进制值替换为 64 个 ASCII `0`，其余字节原样不动后计算 SHA256。完整文件的原始 SHA256 在交付消息中另给；将原始哈希回写文件会再次改变被哈希字节，不能冒称本行是包含自身的原始文件哈希。

SHA256-NORMALIZED: 6992C5E24ABAABF18FA89F701C27B696958F403CE5D05632C6F4CEF94E55FDF3
