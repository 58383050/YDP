## §1 结论

B05M5_BUILD_REVIEW_SECOND: PASS 3 / FAIL 3

r17 三项阻断均闭合。新增三项阻断为 SQL 重复拼装页对键、失败读面无生产调用方、交付状态多处声明。定向 34/34、全量 1417/1416/0/1、体积 0、四校验器均通过。冻结表无漂移。本轮增量未通过。

## §2 I4 候选冻结

首测逐件 `readFileSync` 取原字节，`createHash('sha256')` 比对冻结表的 64 位完整值。17/17 长度、SHA-256 完全匹配；收尾再做同一比较。

| 文件 | 字节 | 实测 SHA-256 |
|---|---:|---|
| `src/server/similarity/admission.js` | 1616 | `84E130A146E0C29EA3720EB99C47ACACE1A641013383D9F6E0D7A97107F2F93D` |
| `src/server/similarity/cluster.js` | 6501 | `807C48F187414DB315295F0EB574173CAF702B8B98786EBAD616FA2778349481` |
| `src/server/similarity/cluster-store.js` | 3789 | `D830587DCCA2E0545E4EDDB924A7AAD79DE192FEBA14C894D18DF508872F66A2` |
| `src/server/similarity/commit.js` | 1810 | `A5CA704E0E089EB10F605FECD559749D85CD8CADAEB0A5E32C6956A22449D8D9` |
| `src/server/similarity/comparator.js` | 7268 | `FB152E6C6078E47E39188CD4CD6425AF8F1744F1FCCC120C4A663DC1F0617164` |
| `src/server/similarity/drive.js` | 1142 | `6F63ED2DA9B56692A95076EE1DB2108FC39497A1C568A364C66FC52E914A4304` |
| `src/server/similarity/executor.js` | 2033 | `0B93CE509DE25CF0F0EF8EE99C5B356E44E951B6AAB18F9829F2223356F47591` |
| `src/server/similarity/pairing.js` | 3898 | `9C3602FE12C858A265D8934C76BF8362A15846F8FD8D183045B54920B300F3FD` |
| `src/server/similarity/pair-store.js` | 4375 | `9257F579A78F2344FFBFC516E928E78E43B6CF971D3DDE6735C268CC05075844` |
| `src/server/similarity/read.js` | 642 | `AC831A9D797C1BBE343F202364B739D8A3DD162BD73FAE849B196C8A9EB7A495` |
| `src/server/similarity/repository.js` | 2110 | `361EEC6122474CBA89BA30CB3CA5C9D82147A78D70BF4DB47851CED796BE36DF` |
| `src/server/similarity/round-store.js` | 6910 | `6F322394BF17F5E137730DAA5911F0553377EADE1A5921F8C24FC00DA047CB3F` |
| `src/server/similarity/round-view.js` | 929 | `25CE4F3E818238E8525873DBCF59CCAAD9C1CE37B1FDD25B628B8A3F12126C22` |
| `src/server/similarity/runner.js` | 7657 | `5F6A1A88BF725D982222FDBE8858D6E025620BFF08EE3851067925CFCE33B01A` |
| `src/web/waterfall/similarity-api.js` | 1075 | `FE2CC7B0CC84490AB79DA189CBF16FBAD353E84483D6AFD363133ADD27F4D3EB` |
| `src/web/waterfall/similarity-model.js` | 1298 | `23F58AF7946CF65E87B330DECF3D6653932B75CEE1DB84C9CF9C4DBB1870663A` |
| `src/web/waterfall/similarity-session.js` | 19297 | `E9D72EA126826A3467D735EE822C6C9BAD9B5F9A16CB6639035271440DA47F0F` |

收尾在仓根重取 SHA-256 与文件长度，17／17 与开工表逐字符一致。全量门禁副本相同 17 件均匹配。另逐文件比较副本与收尾工作区 `src/`、`tests/`，输出 `{"workspace":658,"gate":658,"diff":[]}`。**I4 通过，无冻结漂移。**

## §3 I1 改动完备性与结构

### R17 三项与模块边界

- **R17-01 · 闭合。** `round-view.js:5–24` 三个输出由同一 `withClusters` 生成。移走「轮事实携带该轮簇的投影」，按轮、最新轮、完成分页的投影一起失效。两个直接读由 `read.js:8–9` 分别转到轮店和簇店。该门面承载公开查询签名，HTTP 使用三个投影查询，瀑布流使用两个直接查询（`waterfall/routes.js:98,102,122`、`waterfall/view.js:23–24`）。
- **R17-02 · 闭合。** `repository.js:13,41` 唯一导出装配工厂。生产调用方 `wiring/similarity.js:24–62` 取各自端口。测试通过分组店、投影或端口造数据和取证。旧平面工厂与旧平面生产调用均无命中。
- **R17-03 · 闭合。** runner 十个键逐一对应 `runner.js:31–162` 的实际调用。executor 三个键由 `executor.js:11,22,33,38` 使用。两个端口均未混入轮投影或 `listPairFailures`。端口及反向变异实跑见 §4。

| 文件 | 移走其问题时同时失效的输出 |
|---|---|
| `round-store.js` | 移走轮生命周期与轮页集持久化，建轮、运行页集查改、轮头／完成分页查询、完成水位写入均失效。runner 与公开读面各用其轮接口。 |
| `cluster-store.js` | 移走簇持久化，簇列表、成员读回、重叠匹配保号后的替换一起失效。commit 写，投影、读门面、runner 读。 |
| `pair-store.js` | 移走页对事实持久化，按轮／按画师列事实、单对复用、失败查询、完成和失败落账一起失效。runner 读已落账事实，executor 负责复用与写入。失败查询的生产消费缺口另见 §5。 |
| `commit.js` | 移走运行轮的跨店原子提交，在途簇物化与完成时簇替换／轮完成都失效。两者均由 runner 驱动。 |
| `round-view.js` | 移走轮加簇投影，三个轮查询的统一投影一起失效。直接轮头和簇查询由底层店继续回答。 |
| `read.js` | 移走公开读接口，HTTP 的三种轮查询和瀑布流的两个簇读取签名一起失去相似域出口。该门面只转发调用。 |
| `repository.js` | 移走相似持久化装配，三店实例、原子提交、轮次投影和三类端口的构造结果一起失去装配来源。 |
| `executor.js`／`pairing.js` | 移走单对执行，复用、比较、落账与完成事件一起失效。移走无序页对规则，方向规范化、必要对、去重、复用计划一起失效。 |

这些模块之间通过公开函数或注入对象的函数签名调用。库字段只由店侧 SQL 读取并投影，跨店事务使用 `db.js` 的公开函数。范围内无新增 `extends`，executor 监听集合和各店访问器属于实例闭包。文件级查询列为字符串常量。页对的 SQL 键是否仍为第二套实现另见 §5。

**I1 判定。** 三项申报的整改落点均可由当前端口、调用边及反向变异核对。r17 与本轮两张冻结表共有的 7 件中，`repository.js`、`round-view.js`、`pair-store.js` 字节变化，其余 4 件一致。上一轮未提供与当前同口径的全树清单，本轮按派单对三项整改落点判通过。新增实现问题按 §5 判。

## §4 I2 红→绿与 gate

### 已运行的定向组

`$files=@(Get-ChildItem tests/unit/similarity -File | Where-Object Name -Match '^(683|676|688)-.*\.test\.js$' | ForEach-Object FullName); node --test --test-timeout=60000 @files` → 12 文件，34 测试，34 pass，0 fail，exit 0。

反向变异用 Node 的 `registerHooks` 仅在加载模块时替换一处，命令为 `$env:B05_R18_MUTATION='<模式>'; node --import file:///D:/tmp/b05sec18/r18-audit-1795353487957/mutations.mjs --test --test-timeout=60000 tests/unit/similarity/<用例>.test.js`。先校验锚点恰好命中一次。候选文件不改写。

| 模式 | 恢复的旧行为或移除的接口 | 用例 | 实跑 pass / fail / exit |
|---|---|---|---|
| projection | 合并投影重新附上两项直转 | 676-round-view-commutual | 2 / 2 / 1 |
| oldExport | 装配模块重新导出旧平面仓库 | 676-repository-surface | 3 / 1 / 1 |
| wide | executor 多注入 `listPairFacts` | 676-repository-surface | 3 / 1 / 1 |
| origin | 封面不可用失败行不传 `pairOrigin` | 683-pair-failure | 3 / 1 / 1 |
| missingReader | 撤掉失败读面键 | 683-list-pair-failures | 0 / 4 / 1 |
| keyDrift | JS 页对分隔符从 `|` 改为 `~` | 683-list-pair-failures | 0 / 4 / 1 |

红态分别击中投影导出集合、平面兼容出口、过宽端口断言、失败落库、缺读面与失败行查回。首次启动 Windows preload 时本地路径形式让测试文件在加载前报错，已换成 `file:///D:/…`，上表只计真正执行断言的复跑。

### 补充反向验证与 gate

- `688-order-change`：把完成判定固定为 false，真重排断言变红，3 pass／1 fail，exit 1。候选 4／0，exit 0。
- `683-pair-key-single-source`：恢复自配对键兜底后，自配对错误命中失败行，2 pass／1 fail，exit 1。候选 3／0，exit 0。
- 体积按钩子后缀扫描 `src/` 与 `tests/`，`CODE_COUNT=0`。四校验器均 exit 0：

```text
node tools/verify-batch-plan.mjs        -> PASS V1–V7
node tools/verify-schedule.mjs          -> PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B05   -> PASS BATCH-TABLE B05
node tools/verify-readers.mjs           -> PASS ZERO-READER keys=1215
```

全量隔离副本的初跑报 `ERR_MODULE_NOT_FOUND`，10 个失败来自复制时全局排除了名为 `dist` 的依赖子目录。已定位到 Vue 的运行时文件。补齐副本中原仓依赖目录后重跑。

补齐依赖后的全量为 1417 tests／1415 pass／1 fail／1 skip，exit 1。唯一失败是 B04 抓取 `task-routes-round.test.js` 的 E09，本地 fetch 报 `bad port`。同副本定向重跑该文件与 `683-entry-drive`、`689-http-sse-contract` 得 8 pass／0 fail，exit 0。重复全量验证中。

最终全量在同一副本运行 `node --test --test-timeout=60000`，exit 0：

```text
ℹ tests 1417
ℹ suites 0
ℹ pass 1416
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 36001.4869
```

定向红→绿及全量 gate 通过。未运行 e2e、npm 测试或构建。

## §5 I3 消费端反证

### 消费接线与失败事实

- `similarity-api.js:4–15` 仍按画师、轮号和完成游标请求公开 HTTP 接口。会话 `similarity-session.js:24–26,138,186` 只用注入的轮事实读取函数。服务器 `wiring/similarity.js:27,33,53,64` 将 read、executor、runner 的接口分开，HTTP 和瀑布流使用 §3 的五个读签名。前端三个冻结文件与开工表一致。
- `executor.js:22,33,37` 把已有 `origin` 放入失败和成功行，`pair-store.js:20–39,88–90` 通过同一写点落到 `similarity_pair`。完成复用与失败查询都读取该表。未发现第二张失败事实表。定向红态去掉封面不可用分支的 `pairOrigin` 后，实际错误为 `Provided value cannot be bound to SQLite parameter 9.`（§4）。
- **R18-01 · FAIL，最高要求 3、5。** `pairing.js:16–24` 组合已规范化的端点，`pair-store.js:79–80` 又在 SQL 中独立拼接同一个文本键。两侧必须同步格式。用同一组输入写入后，仅把 JS 页对分隔符改成 `~`，实际 SQL 读回空数组，库里原失败行仍在。期望单点改动后仍命中该页对。现有 `683-pair-key-single-source` 首条只查本地 JS 函数和兜底写法，漏掉 SQL 表示。
- **R18-02 · FAIL，最高要求 4。** `pair-store.js:70` 通过 `createPairStore` 公开 `listPairFailures`。生产 `rg -n 'listPairFailures' src` 只返回该店的定义与注释，组合根端口和 gates 都无调用。用同一个内存库对照，撤掉该键后生产域的端口和失败落账仍相同，只有直调店侧的用例变红。单测验证了查询能力。唯一生产消费链去向 `@B04` 有登记，生产缺口本身归外批。这里判本轮已公开的店侧键当前无生产读者。

### 内存 SQLite 独立输入

`node D:/tmp/b05sec18/r18-audit-1795353487957/probe.mjs`。迁移空库，写一条画师 7、轮 40 的失败事实 `{workId:1,pageKey:'p0',peerWorkId:2,peerPageKey:null,pairOrigin:'new',reason:'undecodable'}`。用 `workIds:[1,2]`、`necessaryPairs:[该对]` 查询。另各在新库完成一轮后分别删簇两表、轮两表。使用 §4 preload 加载 `keyDrift` 或 `missingReader` 重跑。stdout 摘录：

```text
candidate canonical="1|p0|2|" stored={state:"failed",origin:"new",reason:"undecodable"} result=[{workId:1,pageKey:"p0",peerWorkId:2,peerPageKey:null,reason:"undecodable"}]
keyDrift  canonical="1|p0~2|" stored={state:"failed",origin:"new",reason:"undecodable"} result=[]
missingReader canonical="1|p0|2|" stored={state:"failed",origin:"new",reason:"undecodable"} result="<absent>"
三组 productionLookup=false ports=["executor","read","runner"] runner=10 executor=3
删簇：三投影均 no such table: similarity_cluster，rawCompleted=1
删轮：三投影均 no such table: similarity_round，rawClusters=1
```

### 实际接线的独立对照

`node D:/tmp/b05sec18/r18-audit-1795353487957/wired.mjs` 调真实瀑布流 GET 处理器，用组合根、SQLite 和合成 PNG 封面驱动一轮。用 `missingReader` 反向移除店侧键再跑。两次实际均为 `status=completed completedSeq=1 clusters=1 events=["similarity-started","similarity-group","similarity-complete"] pair={state:"completed",origin:"new"} EXIT=0`。同一次 `verify-readers` 明细为 `TEST_ONLY createPairStore.listPairFailures (src/server/similarity/pair-store.js:70) src=0 tests=9`。

### I3 判定

前端读契约、失败来源字段及单表落账通过。页对键和新增店侧公开读面的反证成立，I3 未通过。

## §6 记录层

- `report-r44b.md` 的本单结论只在第 99 行。将 `report-r44.md:15` 的引用与一审 r34 第 171 行保存的改前输出逐字符比较，实测 `QUOTE=True OLD=80 NEW=80`。第 24 行保留第二条改前引文。改前引文、结论替换记录及扫描命令可以原样保留。
- 三份记录实测 4,903／7,383／8,620 B。`report-r41.md` 实测 13,005 B，SHA-256 `939D1DB6DA13D4DF98FE7D7337955FA311BDEA65E5EE933ED6375EAEEB484901`。扫描的实测命中为 r44 第 15、24 行及 r44b 第 15、41、46、47 行。该计数只是取证记录。
- **R18-03 · FAIL，最高要求 5。** 原始反例和各单结论可辨认，当前交付状态仍有可独立编辑的重复表示。`report-r44.md:31` 另赋值「统一口径（唯一表述）」。`report-r41.md:8` 的机读结论本身也赋值同一施工状态。`receipts.md:34–43` 另登记同一缺口和归属。前后对照表保存历史，r44 第 31 行则单独陈述现行值。用下列命令可复查三个生效表述。当前值一致，仍需同时维护正文声明和账目。
  
```powershell
rg -n '统一口径（唯一表述）|^B05_M5_FIX_G:|^\x60depends=@B04' artifacts/B05/m5/build/report-r44.md artifacts/B05/m5/build/report-r41.md artifacts/B05/evidence/receipts.md
```

```text
artifacts/B05/m5/build/report-r41.md:8:B05_M5_FIX_G: DONE 3 / PARTIAL 1（未交付项＝…归属 `@B04`；店侧函数与真库用例已由 r42-2 落地）
artifacts/B05/evidence/receipts.md:34:`depends=@B04`；去向＝gates 例外资格…
artifacts/B05/m5/build/report-r44.md:31:统一口径（唯一表述）：**…未交付的是生产消费路径／`ports` 键，归属 `@B04`…**
```

stdout 摘录。已删除的两条冲突仍判闭合。记录层的单一表示要求未通过。
