# B03 M0+M1 代码一审报告（m01）

**结论：M01_REVIEW_FAIL（一审 FIRST_REVIEW_FAIL）**

- 三份文本哈希逐项一致，代码树 38 文件 / 90,255 B 与任务书一致（逐文件哈希见附录 A）。
- 33 条中 29 条判「已实现」，1 条判「未实现（移交 M4，正当）」，3 条判「不符」：542、554、58（另 539 的留痕面并入 58 的阻断）。
- 3 项阻断（M01-B01—B03）均属「原文被写窄 / 证据名宽于实现」，改法见各条，不要求重做 M1。
- 全批 196 条在 `fill.json` 中仍为「未实现」，本轮不据此判缺陷（M6 回填）。

## 0. 席位、候选与写入

- 会话：独立只读一审，与作者、主控、二审均非同一会话；未创建子代理，未调用其他模型。派单 nonce `091454b6-7b01-4e8c-8149-8763cf31b879`。
- 唯一写入：本文件。未改候选、`src/`、`tests/`、`ledger/`、`tools/`、`02_`、`evidence/`；`npm run build` 按授权重建了 `dist/web/`（`.gitignore` 内，未入库）。
- 作者的 `m1-test.txt`、`m1-precheck.md`、`m1-deferred.md` 只作线索，**不作本轮结论**；下表所有判定均来自本会话自己读码与自己实跑。

## 1. 候选绑定（本会话自算）

### 1.1 三份文本：与任务书逐项一致

| 文件 | 字节 | SHA-256 |
|---|---:|---|
| `artifacts/B03/construction-plan.md` | 59,636 | `4B5601EDFC35A7298F3D19EB64971962D2EF7CB3D05AED8E42F9EC6E367A785A` |
| `artifacts/B03/fill.json` | 193,005 | `24FF3038312EF3343472CE6AA0584DC1B50C41F05AD11245960FBDAE7A99B903` |
| `artifacts/B03/rule-table.md` | 363,663 | `FD68AC04F3C6BD35E2A98D1F951428CECC117128486E420D1D2B163A8DCD8253` |

`fill.json` 可 `JSON.parse`：`rows` 196 键、`notes` 16 条；`notes[13]` 三条裁定与任务书所述一致。

### 1.2 代码树：文件集与字节一致，树摘要**未复现**

- 文件集：`src/` + `tests/` + `package.json` + `vite.config.js` = **38 个文件 / 90,255 B**，与任务书逐项相同；逐文件 SHA-256 见附录 A。
- 按任务书规定口径（相对路径、`/` 分隔、按路径排序、每行「路径 空格 文件SHA256」、`\n` 连接、摘要取大写）自算：

  `5B4740F5CCB186F6398B803F762E3373872760400CFAA31D0830DEFBD1AD2B4A`

  与任务书 `95A78A0F…F7BE` **不符**。
- 已穷举并全部落空的口径变体（≥40 种）：路径序 ordinal / ordinal-ignorecase / 文化序；哈希大写 / 小写；分隔 1 空格 / 2 空格 / TAB；哈希在前 / 路径在前；`./` 前缀 / 反斜杠 / 绝对路径 / 仅哈希行；`\n` / `\r\n` / 无分隔 / 空行分隔；尾随换行有无；UTF-8 / UTF-8+BOM / UTF-16LE（含 BOM）/ ASCII；JSON 数组化。
- 判断：文件集、文件数、总字节、逐文件哈希均可核，**候选内容可以按附录 A 绑定**；任务书给的树摘要无法用任何常见序列化复现，属派单侧口径/快照问题。可核线索：`binding.js`、`routes.js`、`_fixture.js`、`conflicts.test.js`、`names.test.js` 的 mtime 为 18:35:55—18:36:46，晚于方案/对照表（17:46）与 r8 证据（17:46），疑为整改前快照所算。
- 处置：本报告按附录 A 的 38 文件清单绑定候选并给出结论；**若主控以 `95A78A0F…` 为唯一有效绑定，则本报告的候选与派单候选不是同一份，须重新派单**（不影响下面各条的判据，但结论须重出）。

## 2. 审核依据、范围与方法

- 判据：`02_现行规则原件_已修正/` 原件原文（经 `ledger/rules.jsonl` 取 `file + index + record.rule`，并逐条与 02 文件对读，33/33 字符串相等）；`06_`/`09_` 的裁定；`AGENTS.md` §2/§3。
- 范围：`ledger/SCHEDULE.md` B03 的 M0 基座 + M1 的 33 条（seq 11、12、56、58、67、72、537—559、561—564）。M2—M6 未实现不计缺陷。
- 方法：每 seq 走「02 原文 → 方案 §7 落点 → 实现 `文件:行` → 用例名」，另做 6 项横向核查（§4）。实跑 `npm test`、`npm run build`、三支校验器（§7）。

## 3. 33 条逐条判定

判定口径：`已实现`＝实现行为与原文相等（余面已登记移交且登记正当）；`不符`＝实现与原文不等（写窄/写宽/证据不成立）；`未实现`＝无实现，另注 defer 是否正当。
「原文」列只摘关键句（逐字），完整原文回 02。

### 3.1 否定型四条的原文面（11、12、56、67）

| seq | 规则 | 02 原文（关键句） | 实现/核验位置 | 用例 | 判定 |
|---:|---|---|---|---|---|
| 11 | G-CAND-15 | 不新增独立于已有来源标签、已有审核记录的画师私人备注或单件作品私人备注业务能力。 | 无正向实现；`001_identity.sql:2-32`（列枚举） | `tests/integration/identity/schema-negative.test.js:23` | 已实现（结构否定） |
| 12 | G-CAND-16 | 不新增用户自定义画师管理分组；不新增「重点关注画师」人工标记/专门筛选；维持已有画师列表、选择、多选及筛选能力。 | 同上 + `artist-panel/query.js:5-36`、`repository.js:164-173` | `schema-negative.test.js:36` | 已实现（服务端；筛选 UI 面归 M5） |
| 56 | G-CAND-61 | 不新增画师固定代表作品/用户指定画师封面；保留旧画师列表与身份管理… | `001_identity.sql:2-17` | `schema-negative.test.js:58` | 已实现 |
| 67 | G-CAND-73 | 不增加每位已入库画师独立的人工纯文本备注字段；保留已有名字、别名与身份账号、来源证据。 | `001_identity.sql:2-17`、`005:9-15` | `schema-negative.test.js:69` | 已实现（「来源证据」断言字段选错，N04） |

四条均**只做「不存在」的结构/枚举断言**（表名、列名、路由名、仓库键名），未新增任何正向实现，也未据此宣称已实现（`fill.json` 仍为未实现）。符合方案 §7「否定型规则核验其不存在的位置」。

### 3.2 58、72（冲突检测与别名证伪）

| seq | 规则 | 02 原文（关键句） | 实现 | 用例 | 判定 |
|---:|---|---|---|---|---|
| 58 | G-CAND-63 | 新增…同一平台同一稳定账号ID在不同画师记录中同时有效绑定的只读身份冲突提醒，显示两个或更多关联画师及客观归属证据…不同平台同名与同画师同平台合法多账号不算冲突；不自动合并、拆分或改动账号身份；已撤销的跨画师错误关联不得复活。 | `conflicts.js:5-29`、`:32-36` | `conflicts.test.js:7`、`:21`、`:32`、`:42`、`:51` | **不符（B03）**：检测四点成立，但「客观归属证据」在数据面不存在 |
| 72 | G-CAND-78 | …此别名不再参与该画师名称搜索及自动身份辅助判断，但原始来源、错误别名记录及人工证伪操作留存可追溯…撤销…不得因证伪自动删除原始历史、不自动合并或拆分画师、不恢复被撤销的跨画师错误关联… | `names.js:67-90`（证伪/撤销）、`:93-105`；`repository.js:79-90`（检索排除）、`005:11-15` | `names.test.js:26` | 已实现（「自动身份辅助判断」无消费者，N02） |

### 3.3 537—549

| seq | 规则 | 02 原文（关键句） | 实现 | 用例 | 判定 |
|---:|---|---|---|---|---|
| 537 | GM-001 | 同一画师跨平台身份识别发生冲突时，人工明确绑定优先于程序自动判断。 | `binding.js:42-48`（resolveBinding）、`:86-103` | `binding.test.js:23` | 已实现 |
| 538 | GM-002 | …后续自动识别不得擅自拆开、覆盖或修改该绑定；仅用户本人可以主动更改。 | `binding.js:89-94`、`:112-117` | `binding.test.js:50` | 已实现 |
| 539 | GM-003 | 对尚未绑定的同一画师跨平台账号，有强证据时可自动关联。 | `binding.js:133-143`（autoAssociate）、`:105-129` | `binding.test.js:64` | 已实现（强证据不落库，并入 B03） |
| 540 | GM-004 | 跨平台身份识别：强证据自动关联，证据薄弱则留待人工核对。 | `binding.js:133-143`；`repository.js:176-193` | `binding.test.js:82` | 已实现 |
| 541 | GM-005 | 同一画师命名按来源优先级选择；历史初选Y>P>D，后来明确改为Y>D>P；别名仍保留。 | `names.js:5-21` | `unit/identity/names.test.js:5`；`names.test.js:13` | 已实现 |
| 542 | GM-009 | 错误的人工跨平台画师绑定解除后，将该画师的身份**及归属**恢复正确，不破坏原始图片文件。 | `binding.js:184-192`（只删 account + 改 artist.status） | `binding.test.js:100` | **不符（B01）** |
| 543 | GM-010 | …自动纳入既定抓取范围；勾选仅影响瀑布流展示，不限制后台抓取。 | `binding.js:34-39`、`:120-129`；`repository.js:147-173` | `repository.test.js:19` | 已实现（执行面 B04 已登记） |
| 544 | GM-011 | 新绑定的同一画师平台账号首次抓取全部历史作品。 | `repository.js:26`、`:159-161`；`005:25-27` | `repository.test.js:32` | 已实现（执行面 B04 已登记） |
| 545 | GM-027 | 第一次获取新画师时，全量抓取该画师可访问的历史作品。 | `binding.js:51-56`；`repository.js:147-158` | `repository.test.js:45` | 已实现（登记面；执行 B04/B05 已登记） |
| 546 | GM-065 | 已移除的画师后来重新添加时，作为新收录画师重新建立相关历史和状态。 | `repository.js:12-17` | `repository.test.js:55` | 已实现（用例偏弱，N03；入口 M2 已登记） |
| 547 | GM-073 | 新发现画师文件夹无法可靠确认平台身份时，保留「待识别」，不对该身份直接抓取。 | `binding.js:59-66`、`:105-129` | `repository.test.js:70` | 已实现 |
| 548 | GM-074 | 跨平台身份关联只有弱证据时须人工确认，不能未经确认自动合并。 | `binding.js:133-161`；`005:33-46` | `binding.test.js:128` | 已实现 |
| 549 | GM-075 | 用户明确否认疑似跨平台关联后，由用户决定是否将被否认的平台账号独立建立为新画师。 | `binding.js:164-181` | `binding.test.js:144` | 已实现 |

### 3.4 550—564

| seq | 规则 | 02 原文（关键句） | 实现 | 用例 | 判定 |
|---:|---|---|---|---|---|
| 550 | GM-090 | 画师搜索支持当前名字、曾用名和模糊匹配，但搜索相似不能直接成为平台身份自动合并的证据。 | `names.js:57-64`；`repository.js:79-90` | `names.test.js:50` | 已实现 |
| 551 | GM-130 | 同一画师可绑定同一平台的多个真实账户，并统一纳入管理和抓取。 | `001_identity.sql:11-17`；`binding.js:120`；`repository.js:93-118` | `repository.test.js:85` | 已实现（抓取任务比对归 B04，已登记） |
| 552 | GM-131 | 同一画师、同一平台的重复相同原图选择较早上传来源并保存其他来源关联；跨平台展示优先级另按P>Y>D。 | 无（`attribution/ownership.js` 未建） | 无 | 未实现（移交 M4，**defer 正当**：原文判据全在作品主记录与来源关联，M1 无观察面） |
| 553 | GM-132 | 同一画师新增同平台账号后首次历史补扫可纳入原DPY旧边界之外的漏抓旧作品。 | `repository.js:159-161`、`005:25-27` | `repository.test.js:98` | 已实现（执行 B04/B05 已登记；用例为结构代理，N05） |
| 554 | GM-168 | 待识别画师来源网站恢复时**可继续识别平台身份**，确认后再启用抓取。 | `binding.js:69-74`（只写事件） | `binding.test.js:162` | **不符（B02）** |
| 555 | GM-170 | 人工画师身份绑定沿用现有操作界面，不新增复杂的平行绑定入口。 | `routes.js:39-101`（端点集） | `routes.test.js:28`、`:46`、`:78` | 已实现（服务端；界面入口枚举归 M5，已登记） |
| 556 | GM-213 | 平台账号ID未变但用户名改变时，完整沿用旧版改名识别与保存逻辑… | `names.js:30-54`；`repository.js:18` | `repository.test.js:114` | 已实现（旧版逻辑缺件已登记） |
| 557 | GM-236 | …提示用户由其决定是否将账户归档；不能直接自动归档。 | `binding.js:195-211` | `repository.test.js:133` | 已实现（F13 提示归 B08，已登记） |
| 558 | GM-237 | …将「账号待确认」状态显示在画师列表对应画师上。 | `artist-panel/query.js:23-24` | `repository.test.js:151` | 已实现（行内显示归 M5，已登记） |
| 559 | GM-238 | 已归档账户可靠恢复正常后自动取消归档、重新参与原画师正常抓取，不重复建身份。 | `binding.js:214-222` | `repository.test.js:163` | 已实现（自动触发归 M3，**未登记**，N02） |
| 561 | GM-240 | 归档账号可靠恢复后自动全量补扫该账号此前遗漏的历史作品，保护已有身份、DPY与下载状态。 | `binding.js:218` | `repository.test.js:178` | 已实现（执行 B04/B06 已登记） |
| 562 | GM-243 | 画师标准名称优先采用YWiki记录的最新画师名，保留历史别名、身份匹配及旧名检索能力。 | `names.js:5-11` | `unit/identity/names.test.js:13` | 已实现（YWiki 数据缺件已登记） |
| 563 | GM-294 | 新旧名字都能找到同一画师，结果显示当前名字，不重复建档 | `names.js:24-27`；`repository.js:65-75` | `names.test.js:75` | 已实现 |
| 564 | GM-295 | 悬停画师名显示所有曾用名及其他平台名；重构必须还原 | `names.js:93-105` | `names.test.js:88` | 已实现（悬停浮层归 M5，已登记） |

汇总：已实现 29 / 不符 3（542、554、58）/ 未实现 1（552，defer 正当）。33 条中 32 条有以 seq 开头的用例，552 无（与移交一致）。

### 3.5 重点项复核

- **541/562 命名优先级**：`resolveStandardName` 为 `ywiki > y > d > p`，与 562「YWiki 最新名第一优先」+ 541「Y>D>P」逐条对齐；541 的反向断言（D 在时不得取 P）在 `unit/identity/names.test.js:5` 成立。**符**。
- **537/538 同平台同 UID 冲突**：`writeBinding` 先取同 `(platform, accountUid)` 行：有人工行时自动路径只留痕不改写、人工路径可改判并记 `binding_conflict`；无人工行时自动路径对已存在行跳过。`resolveBinding` 取人工行优先。**符**（改判不静默、58 的冲突可被 `detectConflicts` 读到）。
- **545—551 账号归档/恢复**：557 只置 `pending_archive`、归档需 `confirmArchive===true`；558 读模型出 `pendingArchive`；559/561 恢复置 `active` 并把账号 `first_full_done` 归零、不动画师级标记与状态。逐条与原文同向。**符**（「自动」触发与执行面分属 M3/B04，见 N02）。
- **557—562 展示面归 M5**：558（RowStatus.vue）、564（ArtistRow.vue）、555（两处入口组件）在 §7 的 UI 落点均未建，`m1-deferred.md` §2 已逐条登记接收批；与任务书「展示面归 M5」一致，不计缺陷。

## 4. 横向核查（6 项）

| 项 | 结论 | 依据 |
|---|---|---|
| 否定型四条是否只是「不存在」的结构断言 | 是 | 四条用例只枚举表/列/路由/仓库键名 + 原文要求的既有能力；未新增正向实现。附：枚举按列名正则，不覆盖 `desc/profile/bio` 类同义命名（N10） |
| M0 基座是否提前写入任一 seq 的业务逻辑 | 否 | `config/db/http/main` 无业务判定；`001—004` 只建表与键；`web/` 为顶栏 + 三空槽；`shell/` 只有 UI 态与主题。唯一带规则含义的是 `001_identity.sql:16` 的 `UNIQUE(artist_id,platform,account_uid)`（551 的 `[选择]`），方案 §4 已把「键」划进 M0 产物，**不判越界**，但 M6 回填宜注明该键承载 551 |
| 裁定一（绑定入口只有两处） | 未违反 | 端点集 `routes.test.js:28` 固化为 7 条，写绑定的只有 `POST /api/accounts`（入口②）与 `POST /api/binding-candidates/:id/confirm`（入口①）；`PATCH/DELETE` 是入口②内编辑/解绑；`deny+createIndependentArtist`（549）写绑定但发生在入口①上下文，须 M5 不得另设按钮（N08） |
| 裁定二（冲突与弱关联同界面、语义分清、不自动裁决） | 未违反（服务端） | `conflicts.js` 只读、无写表、无合并/拆分；`bindingSnapshot` 供前后比对。界面语义分离归 B08（已登记） |
| 裁定三（界面不驱动抓取、零出网） | 未违反 | `src/` 全量：SQL 外无出网；`web/shell/api.js:5` 只 `fetch('/api'+path)`；服务端无客户端出网调用（`node:http` 仅建服务）。M1 无定时器、无抓取 |
| INSERT/UPDATE/DELETE 是否只在 `identity/repository.js` 与迁移 | 是 | `src/` 内全部写语句命中 `repository.js`（13/23/47/59/69/71/77/95/135/136/140/143/148/157/160/165/166/185/204/209）与迁移 DDL；`binding.js`/`names.js`/`routes.js`/`query.js` 无 SQL |
| routes 是否只解包/校验/调用 | 是 | `routes.js` 内 `repo.` 直调 0 命中；只做 `requireFields/requireId/requireAccount` 与域函数调用；PATCH 的 `status` 分支是动作映射，无阈值/仲裁 |

## 5. 阻断（M01-B01—B03）

**M01-B01｜542 的「归属」环节缺席，且用例名把原文写窄**

- 原文：「…将该画师的身份**及归属**恢复正确，不破坏原始图片文件。」
- 方案自身判据（`fill.json` rows["542"].plan(1)）：「解除后画师身份与**作品归属**回到正确归属（按剩余绑定重算），不残留旧归属。」
- 实现 `binding.js:184-192`：只 `deleteAccount` + 按剩余账号数改 `artist.status`；全仓无 `work_attribution`/`work_participant` 的数据读写（仅 `schema-negative.test.js:25` 用 `PRAGMA table_info` 枚举列名）。
- 用例 `binding.test.js:100` 名为「解除后按剩余绑定重算身份…」，只断言 artist 状态、文件哈希与幂等——**把「身份及归属」收窄成「身份」**。
- 且 `m1-deferred.md` 未登记该面移交（552 有，542 无）。
- 收口要求（二选一，均须回一审）：(a) 在 M4 归属域建成后补「解除→作品归属重算」并以 seq 542 命名用例取证；(b) 按 552 体例在 `m1-deferred.md` 登记「归属重算移交 M4」，同时把现有用例名/证据改为只覆盖身份面，且 M6 回填不得把 542 记成端到端已通。

**M01-B02｜554 的 `resumeIdentification` 空转，用例名与 M1 证据宽于实现**

- 原文要求「来源网站恢复时**可继续识别平台身份**，确认后再启用抓取」。
- `binding.js:69-74` 的 `resumeIdentification` 只 `addEvent('identification_resumed', …)` 并回读状态：不改变任何状态、不触发识别、`src/` 内无任何调用方（死代码，0 命中）；「重新进入识别」没有发生，却留下一条名为「识别已恢复」的事件。
- 用例 `binding.test.js:162` 名为「来源恢复后重新进入识别…」，实际断言的只有「状态仍是 pending、无抓取集合、confirm 后入集合」——即**只验了原文的后半句**。
- `m1-deferred.md` 未登记 554 的识别面（539 的触发面被登记了，554 没有）。
- 收口要求：删除该空转函数与其事件（识别面归 M5 的 `identify.js` 时再建），或在 M5 重建并在本轮登记移交；用例名收回到「确认前不放开抓取、失败保持待识别」，不得以现名作为 554 的证据。

**M01-B03｜58 的「客观归属证据」无数据来源；539 的「留痕」只剩常量**

- 原文：「…只读身份冲突提醒，**显示两个或更多关联画师及客观归属证据**…」
- `conflicts.js:20-25` 的 `evidence` 是冲突行本身（`accountId/artistId/displayName/origin`）——这是「哪一侧声称了什么」，不是「客观归属证据」；`origin='manual'` 恰恰是主观声明。
- 根因：`binding.js:78-130` 接收 `evidence` 参数却**从不持久化**；`account` 表无证据列（`005:17-27`），强证据（`homepage_link`）在自动落库时即被丢弃，只留 `identity_event.detail='strong_evidence'` 常量。
- 用例 `conflicts.test.js:14-18` 以 `evidence.length===2` + `displayName` 作证据断言，**把「冲突行数」当成「证据」**，等于把 02 的判据换成工程现状。
- 连带：539 plan(2)「强证据命中后自动落库并留痕」的「留痕」在现实现里不可复核（拿不到当时证据）。
- 收口要求：在身份域为绑定保留可追溯的证据（落 `account` 或 `identity_event.detail` 的结构化 JSON，写入点是 `writeBinding`），使 `detectConflicts` 能返回原文所指的客观证据；用例改为断言证据内容存在且指向来源；若判定该证据面归 B08，则须在 B08 交接里写明「证据字段由谁写入」，不能留空。

## 6. 建议（只登记，不构成本轮阻断）

- **M01-N01**：方案 §8 M1 行（`:579`）写「537—559（33 条）」并把 `identity/societies.js` 列为产物，与 §7 的 552 落点（`attribution/ownership.js`，M4）及社团四条的批归属冲突；`m1-deferred.md` §6.4 已自报。M6 回填前改方案文字（含删 societies），属内容层，须回一审。
- **M01-N02**：未登记的移交面：554（识别流程→M5）、559（「可靠恢复」的自动触发→M3 探活）、72 的「不参与自动身份辅助判断」（消费方→M5 的识别）。与已登记的 539 同体例补进 `m1-deferred.md`，否则 M6 容易记成端到端已通。
- **M01-N03**：546 的用例只调 `repo.createArtist()` 断言「新行不带旧数据」，未覆盖「重新添加」入口（`library/removal|scanner`，M2）。证据名相对实现偏宽，建议在 `m1-deferred.md` 明写该条在 M1 只有数据模型面。
- **M01-N04**：67 的用例把 `identity_event.detail`（自由文本审计列）当作原文「来源证据」字段断言；72 的来源留存字段是 `artist_name.source`。建议改指 `source`，避免把自由文本列说成证据字段。
- **M01-N05**：553 的用例以「`artist/account/artist_fetch_scope` 无 dpy/boundary 列」作「补扫不受 DPY 边界截断」的**代理断言**，范围本身未证（执行在 B04/B05，已登记）。建议证据里注明「结构代理，非范围证明」。
- **M01-N06**：`tests/integration/identity/_fixture.js:34-55` 的 `conflictFixture` 直调 `repo.addAccount` 造冲突行，绕开 `writeBinding`，与方案 §9.1「夹具一律经真实 API 建立」不符（注释已解释形态不可由写路径产生）。建议在方案 §9.1 登记这一唯一例外，或把冲突样本改为「导入态」夹具并注明来源。
- **M01-N07**：`unbindAccount` 在无剩余绑定时把画师置回 `pending_identity`，是 02 未写的状态迁移，未标 `[选择]`；建议标 `[选择]` 并给替代方案（保持 confirmed、由 547 的重识别另行触发）。
- **M01-N08**：`registerArtist` 固定 `status='confirmed'`（`binding.js:51-56`），而方案 §3.3 为口径登记的第一个跨域调用是「`library/scanner.js` → `identity/repository.js#ensureArtistFromFolder`」——该函数并不存在，现有对应物是 `binding.js#registerArtist`。按 547，「无法可靠确认身份」应先 `pending_identity`。M2 接线前须给 `registerArtist` 加 `status` 入参（或改由 `confirmArtist` 推进），并把 §3.3 的函数名改成实际符号，否则扫描会把未识别画师直接置为已确认。
- **M01-N09**：归档账号仍留在画师级 `artist_fetch_scope`（`binding.js:214-222` 不清集合）。557/560/561 隐含「归档期不常规抓取、只低频探活」，该过滤当前无人实现。建议在 B04 接缝登记「抓取侧按 `account.status` 过滤」。
- **M01-N10**：否定型用例的证据面依赖列名正则（`note|remark|memo|comment`、`group|focus|star|watch|favorite|follow`、`cover|representative|featured`），`desc/profile/bio/labels` 一类同义命名不会被命中。建议证据里写明「按命名枚举，非全量语义否定」，或在迁移层加一条「无自由文本列」的显式清单。
- **M01-N11**：`routes.js:91-95` 的 `DELETE /api/accounts/:id` 对不存在账号返回 `200 {removed:false}`，与同域其它动作的 404 口径不一致（02 未规定）。建议统一并在证据里写明取舍。
- **M01-N12**：`evidence/m1-precheck.md` §1 的处置建议称 `routes.js:44/50-51/87/106` 直调 `repo`，与当前文件不符（`routes.js` 内 `repo.` 0 命中）。证据文本失真，建议更正或删除该建议行。
- **M01-N13**：树摘要口径见 §1.2——建议主控固定算法（脚本入 `tools/`）并把 `playwright.config.js`、`package-lock.json` 纳入或单列哈希；现口径下构建/E2E 配置无法绑定。

## 7. 实跑（本会话，末行）

```
$ npm test
ℹ tests 47  ℹ pass 47  ℹ fail 0  ℹ duration_ms 1818.3286

$ npm run build
✓ built in 7.51s   (EXIT=0)
# 说明：首次用管道捕获时 PowerShell 把 sass 弃用告警计入 Exit Code 1；不重定向复跑 EXIT=0，产物已生成

$ node tools/verify-batch-plan.mjs
PASS V1–V7

$ node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条）

$ node tools/verify-batch-table.mjs B03
统计：未实现 196
PASS BATCH-TABLE B03
```

作者 `m1-test.txt` 记 47 用例全绿，与本会话实跑一致；该一致性只说明用例可复跑，不代替逐条判定。

## 8. 未核验项与限制

- 未做功能/性能/恢复验收；未跑 Playwright（`test:e2e`）、未起服务、未开浏览器；E2E 只有 `tests/e2e/smoke.spec.js` 的静态存在性，未执行。
- `playwright.config.js`、`package-lock.json`、`dist/` 不在 38 文件树摘要内，本轮未绑定其字节。
- 只审 M0 基座与 M1 的 33 条；M2—M6 的 163 条未逐条核，`fill.json` 196 条「未实现」未按缺陷计。
- 方案 §2—§6、§9—§15 只核与 M1 相关的行（§2.5、§3.3、§5.3、§5.5、§7、§8、§9.1、§13.1）；其余段落未重开。
- 542 的「归属」按方案 plan(1) 的「作品归属」读；若主控裁定该词仅指「账号归属」，M01-B01 降为建议（须书面裁定，不由审核推定）。

## 9. 声明

本报告为只读一审，唯一写入 `artifacts/B03/plan-first-review-m01.md`；未修改候选、`src/`、`tests/`、`ledger/`、`tools/`、`02_`、`evidence/`；未联网、未读 tag `pre-redo-2026-11-03` 与旧工程。所有「规则是什么」的表述均回 `02_现行规则原件_已修正/`（33/33 与 `ledger/rules.jsonl` 逐字相等）。**本报告不含功能验收与性能验收**；结论只适用于 §1.1 的三份文本与附录 A 的 38 个文件，候选字节再变即失效。

---

## 附录 A｜38 文件逐文件 SHA-256（本会话自算，路径序）

```
package.json A50B8A67A181628902F545510CEFF10DF8EDEEA9669E60279A0B0A84D001B7E7
src/server/artist-panel/query.js 6E3C149059C2DA1B30D6C134587A2A3D1D46DE7BE4BF9E7486213EDC9084B6C0
src/server/config.js 56C9FBB1CD34B94E2BC6D4ECF8AD8CBC1E254648AECE8BDDDC0E556A4D9CF86E
src/server/db.js A83C03FB92A7D766B66EF8DB89FFC4E5C66047E5B6002E5AC6D774BBCAB8C0AF
src/server/db/migrations/001_identity.sql D4050C9E43CE713A22F9BFDB6E9725229BD365F28E4CCF56C12C03742C70D919
src/server/db/migrations/002_attribution.sql A8E88FD562899EBF3F9918AF358B34503D5C1011E975776DA456CE17061963F7
src/server/db/migrations/003_account_health.sql AC3D06FEBF0E49DA1450FA22C7B483FB42DC29919AE5E80F6C47484D7E49E598
src/server/db/migrations/004_library.sql 5AFE19BC7B080BBCB4E83695A19293996C789CA624F32C858EE199B936816832
src/server/db/migrations/005_identity_columns.sql B506EBCF9475286EE118B1B334387FC4A0A2838CD6EE68D138E83F60AA17F031
src/server/http.js 2DDF266F26257C37CA9AAFAB2DF5B81B62B5A1CB949FCE8ECE3C2335DF41A771
src/server/identity/binding.js 7E4CA7E96B6890000BD8DFB799C25CEE8DF1EB066FBF94FA58070B6DFEA1CA45
src/server/identity/conflicts.js 7C84946DB21587AF36760F0720F042B8524693C2953A48EE19D3A5783F569B29
src/server/identity/names.js B79345EA07FC7F84DE4C7418AA6D4E90B4629EB0CD8AFDEE14C26DBD9B7E13F0
src/server/identity/repository.js 5B9ACC406DFA798A7B97F9B13394AEF30579397DBEEA29F7D10A00833F985FA5
src/server/identity/routes.js 7C32AD1603EA04279D63F6415E2D67604F765586B34CBF3C90C0DAD42951E8C1
src/server/main.js B5D1A2DA7E05E2AC0FADF5B687540372C1A20A995419F6B04BAF9FEAF6235ECB
src/web/App.vue A567C4AF5699E6A529057B5802CA1F1EE96B1B09DF37EE6E4560D66B2898FD89
src/web/index.html 561377EA9EE5297A1A428311282D7B7C1C9A381D5CFAFD29BE47D7C8DFA1335E
src/web/main.js FC951CD55AB60C1B0E782FE5FCE52F2D4CA6809BC5E21EDD97BAB38E4CEC3928
src/web/shell/AppBar.vue 93ED7E191EB160F367327A0E728FDF762EF9EACD85C68B0AF3ED8A927FD18F74
src/web/shell/api.js 7E042794387603927760C31081609D433FCB018F1A80C984A0D196445DE05DE7
src/web/shell/routes.js DCA010E13BC5C88D42AC5D816D710B01F28598C73B31F01E46C493F489E518C2
src/web/shell/store.js 2CDBD417081DB5FAF86CC4AB5B24A873C9CFB20299221422FECF8A6320559130
src/web/shell/theme.js DE44803F1182358416A3C212C209A20B16CA9387F0031160E0917834F2BC0D5D
src/web/shell/tokens.json 8455E8B7D542657848FE7AF05AEBDAAE460A50520E15A80C719A319910D9D409
tests/e2e/smoke.spec.js DCEBD4C6B69A5FB011E8E392389F36E71AC208E284E734E2164B319635B97819
tests/integration/identity/_fixture.js B8C9E7437094DD5CE6F7DCF9A6F91D67408B57FAA1A74F8FF94481FD83A8B01C
tests/integration/identity/binding.test.js 54CE0F893440386F183717C9100583A919A3963B6577D77AC4D5EC399936A7EA
tests/integration/identity/conflicts.test.js 9BCA62A32F2B339DB958942720FE3FEF2C58C20E627223F645E20018440179DF
tests/integration/identity/names.test.js 7C500528273B1F897DB7965C3FA53ED8301050CE14D414531F2174C1E9F80928
tests/integration/identity/repository.test.js 0C4550323FD636DD1C33BF0D2705A81B0DED1870C36C26E7220FAB5535557C7C
tests/integration/identity/routes.test.js 008CC587BEDE72E4C5886F720D174FEA95F65820FE5A8BB61246A9B7CFFF36A8
tests/integration/identity/schema-negative.test.js E52BF6A1DC77BB6833E47790C19EADC3D6A7EB45A845CFD63480401F101E2380
tests/integration/server/db.test.js 0A2F6DE2EABF2EBB70ADE042D12773AA71D4E69D363964FD520321BEC804BF34
tests/integration/server/http.test.js ADD08FAF06F4194C89D8EDA4C7DF276784284985FFB31A5D8E922B1B6E3E8EE4
tests/unit/identity/names.test.js 08FC3BCBB74FEA88361D683B5E87E3C56A8AC0586F32D0A506D60E8BA59419A1
tests/unit/server/config.test.js 0034BD853F43F7D30CF7DBD1E831E73B5FA7FEFC9D55D051842C6B73BD846623
vite.config.js 23A0BE3CAE25DB50424AFE0020B85C4FEC92542A3F0740BFFF56670A6F628BB0
```

（38 行 / 90,255 B；按任务书口径重算的树摘要为 `5B4740F5CCB186F6398B803F762E3373872760400CFAA31D0830DEFBD1AD2B4A`，与任务书 `95A78A0F…F7BE` 不符，见 §1.2。）
