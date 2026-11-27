# B09 施工方案 · 一审全量 r1

判据 = 项目最高要求（五项原文照抄）：

1. **功能完整**：本批负责的每条规则都落地，且落地有可运行证据（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。四子条：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）。单文件上限 20 KB。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不写不可达分支。
5. **必须留下良好的修改空间**：一个小改动不牵涉太多更改；同一事实不在多处重复表示。

## 0 对象与指纹复测（判定要求 6）

- 对象 `artifacts/B09/plan.md` 实测：**36277 B / 429 行 / SHA-256 `0013ffb8f1d42d59235199855da3dbfe1a632c7c8e291071a6303c68c379443c`**，与派单一致。
- 自报口径：§8.2 显式声明计量对象为**正文**（去末行 `PLAN_B09:` 后的内容）。按方案内复现命令实跑输出 `bytes=36168 lines=428 sha256=a2cb6e66b1ceef00840a90f586a9d2dd9cd77fd69de2aa83cd27fd42145b8a62`，与自报**逐字段一致**；整文件（36277 B/429 行）与正文之差恰为末行指纹行自身（109 B / 1 行）。
- **判定：不属「自报与实测不一致」的机械缺陷。** 口径已声明、可复现、末行自身状态自洽。无需整改。次要建议（非阻断）：若要消除「两套数字」的表面差异，可另报整文件哈希作第二行，但现口径已满足可复现要求。

## 1 seq 覆盖与归属（判定要求 1）

- 5 条 seq（522—526）全部判「本批实现」，无 `depends` 指针；与 `ledger/SCHEDULE.md` §B09（A 块 5 条〔seq 522-526〕、B 块无接收验收）核对一致。
- 「复用 B03 既有面」（525）的依赖均给到既有实现并实核存在：`src/web/artist-panel/ArtistPanel.vue:474` `scrollToArtist`、`src/server/identity/repository.js:163` `listAccountsByPlatformUid`、`src/server/library/naming.js:22` `isImageFileName`、`src/server/platform/failure.js:38` `outcomeFromResponse`、`src/server/platform/adapters/yandere.js:33` `createMoebooruClient`（`fetchPosts` :50）、`src/server/db.js:24` `withTransaction`、`src/web/shell/routes.js:7` `parseHash`、`src/web/shell/TopBar.vue:155` `openDashboard`。满足「不能只写批次号」的判据。
- 迁移号 019（S-12）：`artifacts/B05/construction-plan.md:189` 与 `:653` 显式分配「016—018 归 B05；B06 取 ≥019」，B09 顺延取 019 与「号序＝落地序」一致。B06 后续落地须避占 019（其方案届时按硬约束顺延）。
- 对照表 `artifacts/B09/rule-table.md` 记录数 5（G-CAND-543…547），原文列与义务表逐字一致（义务表头 `EXPECTED=5 EXTRACTED=5 MISSING=0`，seq 522 行逐字比对通过）。
- **归属层结论：PASS。**

## 2 义务段覆盖（判定要求 2）

48 个义务段的段号体系为 choice / topic / `rule:` / 各【】条目 / effectiveness（522=12、523=8、524=9、525=10、526=9）。§6.1—§6.5 的段号逐一比对：**无漏段、无错号**；choice/topic/`rule:`/effectiveness 四类元数据段以「—」显式标注、不冒充断言，处理正确。

负向规则的缺席/零调用断言缺口见 F4、F6、F7、F9；可运行断言与载体错配见 F5。

## 3 结构四项（判定要求 3）

- **依赖单向：PASS。** §5 消费面全部指向已收口批次的导出函数；适配器只 import 通道导出（`httpGet`/`httpPostForm`），白名单守卫机制实核（`tests/unit/platform/egress-whitelist.test.js:49` 静态扫描 importers、全量命中须在册），§6.6 登记两行＋「无遗漏、无多余」可断言。
- **单一职责：PASS。** §4 每文件一句话，无「还…还…」复合描述。
- **无新增 `extends`：PASS**（方案声明＋§8.1②，全部工厂函数＋注入）。
- **状态纪律：PASS。** §3.1 新增持有者两处（`RS/REPO` 三表、`RS/RUN.inFlight`）均在案；§3.2 沿用项实核存在（`http-get.js:24` `proxyAgents`）；§3.3 纯函数清单与 §2 各节声明一致。
- 例外：§2.5/§2.7 的冲突态契约自相矛盾与同一事实双表示，见 F2。

## 4 禁止补丁套补丁（判定要求 4）

- `httpPostForm` 在既有 `http-get.js` 内抽私有 `request` 共用，唯一出网点不破——正确，非补丁套补丁。
- 权威单点清单（§8.1③：顺序/停止/状态/归组/表写入/出网各一处）成立。
- 例外：F1 的索引链口径构成对 523 段2 的第二套事实判定（详见该条）；F2 的冲突事实双表示。

## 5 不存在的判定（判定要求 5）

- 例外一：F2 的 `verdict 'conflict'` 产出后无消费方（`imageStateOf` 只认 `conflicts[]`）。
- 例外二：F1 整改后须复核 `identityOfCandidate` 中 danbooru 主机映射的消费方，无则删除。
- 其余 PASS：S-03 不加设置项、S-11 不做目录选择器、`policy.js` 常量有真实消费方、assess 七步各有对应用例。

## 6 `[选择]` 合规（判定要求 7）

逐条实核通过的代表项：S-09（G479 七项锁定：`ledger/rules.jsonl` seq 108/110；G136 撤销左导航同条确认）；S-10（`src/server/db/migrations/009_platform.sql:82` `UNIQUE (platform, account_uid)`，既有只读定位 `identity/repository.js:163`）；S-12（见 §1）。S-01/S-02/S-04/S-06/S-08/S-13/S-14/S-15 与既有范式、义务原文相容。

缺口：F8——「充分核实」的操作化定义未标 `[选择]`。

## 7 FAIL 清单（阻断，共 9 条）

### F1 转载图库 post 会被误判为已核实原创并提前停止

- **义务段号**：523 段2（区分匹配与原创）＝§6.2 段5；连带 522 段4（出处可信度）＝§6.1 段7。
- **核法**：`isIndexChainUrl` 只盖「三站自身主机」（plan.md:37），assess 步骤 4/6（plan.md:85、86）据此判定；义务原文要求「Yande **等**二次转载图库的 post…不构成已确认原创发布出处…继续依次查询后续来源」。
- **反例**：Yande md5 命中转载件，其 post.source＝`https://danbooru.donmai.us/posts/123`（Yande 转载件常见形态），适配器产出候选 originalUrl=danbooru、author=artist 标签名（非空）→ danbooru 不在索引链 → 步骤 6 判 `verified_original` → runner 停止 IQDB/SauceNAO。与 523 段2「不能仅凭相似度或第一站命中提前结束」及 522 段4「不能根据单个图库转载命中就宣称确定原创发布站点」直接冲突。
- **连带矛盾**：`identityOfCandidate` 主机映射含 danbooru（plan.md:93）——按现逻辑 danbooru 候选可被核实入组，与索引链语义互斥。
- **整改口径**：在冻结 `policy.js` 增设「转载图库主机集」（至少 danbooru.donmai.us/konachan 等 booru 族），`isIndexChainUrl` 或 assess 步骤覆盖之；`assess.test.js` 补「转载 host 命中 → index_only → 继续查询」用例；复核 danbooru 平台映射消费方，无则删（判定要求 5）。

### F2 冲突态契约自相矛盾，且同一事实两处表示

- **义务段号**：方案契约缺陷，波及 524 段2（冲突单列）＝§6.3 段5；判定要求 3/5。
- **核法**：§2.5 联合类型只声明 `'verified_original' | 'index_only' | 'insufficient' | 'unavailable'`（plan.md:77），步骤 7 却「verdict 改判 `'conflict'`」（plan.md:88）；§2.7 `imageStateOf` 判冲突只认「任一段 conflicts 非空」（plan.md:123 附近），从不读 `verdict==='conflict'`。
- **反例**：两候选 author 名互不相同 → assess 返回 `verdict='conflict'`（越出声明联合类型）且 conflicts 非空 → 状态派生走 conflicts 分支。`verdict 'conflict'` 全程无调用方（违反判定要求 5），冲突事实在 verdict 与 `conflicts[]` 两处表示（违反最高要求 5）。
- **整改口径**：二选一并同步 §2.5/§2.7 与用例——(a) 删除步骤 7 的 verdict 改判，冲突仅由 `conflicts[]` 承载、verdict 保持四值联合；(b) 联合类型补 `'conflict'` 并让状态派生唯一消费 verdict、`conflicts[]` 仅作 UI 细节。不得两处同时承载。

### F3 分组键回退与「平台未识别不进组」断言互斥，已核实图无合法落位

- **义务段号**：524 段2（仅可靠身份可以归组）＝§6.3 段5、§2.8:141。
- **核法**：§2.8「无平台 uid 时退为 (source, author.name) 归一值」与 §6.3 段5 断言「`platform` 无法识别时不得进入画师组」（plan.md:334）不能同时成立；且「verified 但 platform 未识别」的图无落位——段7 断言「分组只吃已验证项」要求 verified 进组，段5 断言禁止其进组。
- **反例**：候选 originalUrl=`https://blog.example.com/art/123`（不在主机映射，platform:null）、author 非空 → assess 判 `verified_original`、`imageStateOf='verified'`；分组时按 §2.8 归入 (source,name) 组、按 §6.3 段5 应落 unverified 桶——同一图两种落位，且 unverified 桶定义「三站查完无原创证据」被推翻。
- **整改口径**：收敛为唯一读法并补用例。推荐：已核实候选按「证据派生的稳定身份」归组（platform+uid 可得则用之；否则 (originalUrl 主机, author.name)——「该站该作者」仍是稳定身份），并把段5 断言改写回义务判据（义务只禁「证据不足/冲突/失败」归组，未禁「平台未识别」）；或维持段5 断言并把 platform 未识别的 verified 候选显式定义为待人工区。二者取一，禁止并存。

### F4 522 段7 负向规则无缺席断言（散文）

- **义务段号**：522 段7（接入状态不得虚构）＝§6.1 段10（plan.md:309）。
- **核法**：断言「适配器声明与实现一致、无夸大」无任何可复现检查定义——违反「负向规则必须有缺席/零调用断言，不能用散文代替」。
- **反例**：某适配器新增 `searchAll`/`batch` 导出或注释宣称「免费无限查询」时，§6.1 段10 现文本无法判红。
- **整改口径**：改为缺席断言——(a) 适配器模块导出面恰为 `{ search }`（多一键即红，node:test 反射断言）；(b) `policy.js` 并发/超时/节流常量存在且被 runner/适配器消费；(c) 静态扫描 `rg -n "免费|无限|batch|批量" src/server/reverse-search` 0 命中（与 §6.1 段9 同范式）。

### F5 525 段2 断言载体错配，且 G534 不可定位分支无断言

- **义务段号**：525 段2（已存在真实绑定）＝§6.4 段5（plan.md:348）。
- **核法一**：断言含「前端打开侧栏并滚动到该行」，载体却是 integration `tests/integration/reverse-search/view-artist.test.js`（服务端）——前端断言无可运行载体。
- **核法二**：G534（F17-LIST-12，`ledger/rules.jsonl` seq 513）要求「当前搜索或异常筛选使该画师不在合法结果中时，不得假称已经定位…必要时用稳定画师身份重建原可视位置」；方案对「命中 artistId 但被当前筛选过滤」的行为与断言均缺失。
- **反例**：view-artist 命中 artistId=42，但侧栏当前搜索词使其不可见 → `scrollToArtist` 落空 → UI 呈现未定义，无断言可拒。
- **整改口径**：段5 拆两条断言——服务端「按 (platform,uid) 稳定定位返回 artistId」（integration，载体不变）＋前端「打开侧栏并滚动定位；被筛选过滤时按 G534 不得假称定位（真实提示/必要筛选调整、保留列表位置）」（e2e 载体补入 groups.spec.js 或新增用例）。

### F6 525 段4 负向断言漏 failed 桶

- **义务段号**：525 段4（存疑和多候选）＝§6.4 段7（plan.md:350）。
- **核法**：断言只盖 conflict/unverified 两桶；义务原文「来源未完整查询的结果保持未核实状态」对应 failed 桶（§2.8 定义「有来源未查完（限额/超时/连接/风控）」），未入负向断言。
- **反例**：构造一站 timeout 图 → 落 failed 桶 → 方案文本不禁止该桶行提供「查看画师」→ 身份确认绕道可成立而现有断言全绿。
- **整改口径**：段7 补 failed（或改为统一负向断言：「仅 groups 行有入口，三固定分区一律按钮缺席」），用例补对应分支。

### F7 526 段2 关闭清理的跨域负向无断言

- **义务段号**：526 段2（已决定结果不留长期完整历史）＝§6.5 段5/段7（plan.md:363、365）。
- **核法**：义务负向「不得为清除搜图历史而删除原始图片、正式画师/作品/索引、已创建的合法管理数据或既有其他功能需要的记录」在关闭动作后无断言——段7 只盖 `crawl_*`/`local_file`，artist/artist_name/account/work/work_source 未覆盖；§2.9「closeImage 只删本域行」仅为注释，无用例。
- **反例**：closeSession/closeImage 误删或级联触碰本域外行时，§6.5 现有断言全部仍绿。
- **整改口径**：`persistence.test.js` 增「关闭会话后 artist/artist_name/account/work/work_source/local_file 行数与关闭前一致」。

### F8 「充分核实」的操作化未标 `[选择]`

- **义务段号**：判定要求 7；波及 523 段1（「实际完成必要核对」）＝§6.2 段1/段4。
- **核法**：assess 步骤 6 把「originalUrl 非索引链＋author 非空」直接判 `verified_original`（「取首条，确定性」）——这是对「足够可靠且可核实…实际完成必要核对」的工程操作化定义，原件未写定该形状判据，§7 S-01…S-15 无此条。未标即视为越权。
- **反例**：二审逐条对原件核对时问「凭什么服务返回的形状即视为核实完成」，方案无 `[选择]` 条目应答。
- **整改口径**：§7 增列 S-16：核实的操作化＝来源服务返回的可追踪元数据（originalUrl 非转载/索引链＋author 可归属）即视为完成必要核对；理由＝本批无外站复核通道（S-01）、形状判定可确定性断言；替代＝抓取候选页复核作者——与 S-01 冲突故不取。

### F9 attempt「终态」未定义，失败来源无重试路径

- **义务段号**：526 段1（被限流/网络失败**待重试**）＋段3（恢复未决待办和未完任务）＝§2.6:108、§2.7:127、§2.11:182-185。
- **核法**：§2.6「该来源已有终态 attempt → 跳过（检查点语义，不重复请求）」未定义终态集合；§2.11 无任何 retry 端点。若 unavailable（timeout/429/connection）按「已有即跳过」处理，失败来源永不重试，「待重试」无可运行机制——失败图唯一出路是内容变更 resetAttempts。
- **反例**：构造 timeout 图 → 关会话重开 → run → 按「已有即跳过」读法 `firstPendingSource=null`、零请求 → 526 段1/段3 的可继续性落空，现有断言全绿。
- **整改口径**：定义 attempt 终态集合并固化到 `firstPendingSource`/`state.js` 与用例——推荐：`verified_original`/`index_only`/`insufficient`/`not_queried` 为终态，`unavailable` 非终态（resume 重查并 upsert）；并在 §6 补「失败来源恢复后被重查」用例。

## 8 观察项（不占 FAIL，共 7 条）

- O1：§2.4 outcome 枚举措辞 `'http_4xx'/'http_5xx'` 与 `failure.js` 实产具体码（`http_429`/`http_403`/`http_401`/`requires_login`，`src/server/platform/failure.js:38-45`）不一致；实现应直通 `outcomeFromResponse`（单一分类），§2.4 形状措辞改为「沿用 failure.outcomeFromResponse 全集」，避免适配器再做第二层映射。
- O2：§6.2—§6.5 多行载体只有用例名、无文件路径；回填 `fill.json` 时补齐，不影响本判定。
- O3：522 段4「保存实际返回的作品链接、各站线索…」主要由 attempt 落账＋524 段6 承载；建议 §6.1 段7 加指针，防二审漏读。
- O4：PanelHeader 新增「杂图搜图」按钮与 seq 506（标题行随列表滚动显隐）的相容行为未写明（新按钮是否属操作区、随显隐规则走）。
- O5：526 段9 的「幂等」（`runner.start` 返回 `started:false`、`saveAttempt` upsert）未点名对应用例；建议 §6.5 段9 拆出「run 幂等」用例名。
- O6：run 进行中 close 会话的并发语义未定义（§2.11 的 409 只覆盖「已关闭再 run」）。
- O7：`artifacts/B09/` 尚无 `fill.json`（rule-table 表头声明其为判定列来源）；属回填阶段产物，不阻断本审。

## 9 结论

逐项判定：①seq 覆盖/归属 PASS；②义务段映射完整但存在 F4/F5/F6/F7/F9 五处断言缺口；③结构四项 PASS 但 F2 破坏契约一致与单一表示；④单实现 PASS 但 F1 构成第二套事实判定；⑤F2 产出无调用方；⑥指纹口径自洽，非缺陷；⑦F8 未标 `[选择]`；⑧观察项 7 条不占 FAIL。

B09_PLAN_FIRST_REVIEW_R1: FAIL/9
