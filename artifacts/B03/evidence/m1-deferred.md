# B03 / M1 遗留面登记

本文件只登记 M1（33 条）里**未在本里程碑落成可运行证据**的部分：逐条写 seq 与原因，供 M5 / M2 / M4 / B04 / B08 接收。
不改变任何规则判定；`fill.json` 的 status/ev 回填归 M6，本文件不替代。

## 1. 归属他里程碑的整条

| seq | 规则 | 主落点 | 移交 | 原因 |
|---:|---|---|---|---|
| 552 | GM-131 | `src/server/attribution/ownership.js` | M4（归属与审核） | 本条判据全部落在「作品原图主记录与来源关联」，身份域没有可观察面；M1 范围明令不写 attribution 域。方案 §8 把 552 计入 M1，与 §7 该行主落点（ownership.js，M4 产物）冲突，按 §7 与「M2—M6 一行不写」的硬约束移交。 |

## 2. 同一 seq 的 UI 展示面（服务端已落并有证据）

| seq | 已落部分 | 遗留 | 接收 |
|---:|---|---|---|
| 555 | 服务端入口枚举：绑定入口只有 `POST /api/accounts`（入口②）与 `POST /api/binding-candidates/:id/confirm`（入口①），无平行绑定端点（`tests/integration/identity/routes.test.js` 三例） | 界面入口枚举与 `binding-entry.spec.js` E2E：`SearchCandidates.vue` / `SourceManagerModal.vue` 尚未建面 | M5（方案 §8 已登记 `tests/e2e/artist-panel/binding-entry.spec.js`） |
| 558 | 画师行读模型带 `pendingArchive` 与账号 `status='pending_archive'`（`listArtistPanel`） | `RowStatus.vue` 行内「账号待确认」显示、与画师名同行 | M5 |
| 564 | `hoverNames()` 从别名表与绑定表取曾用名/其他平台名，空值不占位 | `ArtistRow.vue` 悬停浮层 | M5 |
| 58 | 只读检测四点（同 ID 多画师提醒、两类反例、快照不变、撤销不复活） | plan(5)(6) 的界面语义分离与「A03 注销归档入口不得冒充 A04 关联入口」的界面枚举；F13 侧栏展示 | M5 / B08 |

## 3. 同一 seq 的抓取/文件执行面（身份侧标记已落）

| seq | 已落部分 | 遗留 | 接收 |
|---:|---|---|---|
| 543 | 绑定成功即写 `artist_fetch_scope`，勾选集合独立且取消勾选不影响抓取集合 | 抓取调度实际执行 | B04（ev 已登记 543→640/B05） |
| 544 | 账号维度 `first_full_done` 标记，互不覆盖 | 首轮全量→增量执行、中断续跑 | B04 |
| 545 | `registerArtist` 收录即登记 `artist_fetch_scope.first_full_done=0` | 全量抓取执行与 DPY 边界 | B04 / B05 |
| 553 | 新增同平台账号各自 `first_full_done=0`；身份表无 DPY/边界列可截断 | 补扫执行与准入去重 | B04 / B05（553→752、553→755） |
| 561 | 恢复后账号 `first_full_done` 归零；画师状态与画师级标记不变 | 补扫执行、下载状态保护 | B04 / B06（561→738、561→752） |
| 551 | 同画师同平台多账号并存、读模型遍历全部账号、唯一键挡重复绑定 | plan(3) 的「账号集合数量与抓取任务数量比对」——抓取任务由 B04 建立，身份域无任务表可比 | B04 |
| 557 | 永久注销只置 `pending_archive` 并留事件，不自动归档 | 「待办提示」在 F13 的呈现 | B08 |
| 546 | 重新添加生成新画师记录，旧 id 的别名与账号不被复活 | plan(1) 移除时管理项与关联状态清除（seq 570）、plan(3) 旧文件夹重新扫描识别（seq 571） | M2（library/removal、scanner） |

## 4. 缺件与包外数据源（只落可核部分）

| seq | 可核部分 | 不可核部分 | 依据 |
|---:|---|---|---|
| 556 | 账号 ID 判定同一账号、改名不改绑定、显示名按 541 重算、旧名转历史别名 | 「完整沿用旧版改名识别与保存逻辑」的旧版行为 | `fill.json` notes[8](1)：包内无旧项目 |
| 562 | YWiki 名第一优先、缺失回退 541 的 Y>D>P | YWiki 数据本身 | notes[8](2)：包外数据源，包内无快照 |
| 564 | 悬停数据来源与空值处理 | 旧软件悬停的实际呈现 | notes[8](1) |

## 5. 与交付清单的差异（需主控裁决）

1. `src/server/identity/societies.js` **未建**：M1 的 33 条没有任何一条落点指向社团（472/474/476/477 属 M4，见方案 §7）。按「不为将来可能要用加代码、每列每表都要有 seq 指得到」处理，M1 不建空模块；方案 §8 的 M1 产物行提到 societies，与 §7 的行归属不一致。
2. `src/server/artist-panel/routes.js` **未建**：M1 交付清单只列 `artist-panel/query.js`；`GET /api/artist-panel` 端点归 M5 建面时接入，本里程碑以 `query.js` 单元/集成用例取证（seq 12/558/564）。
3. 549 的「独立建立为新画师」由用户点击触发，实现上复用入口①（候选界面）内的同一 `writeBinding`，不构成 555 的第三条绑定入口。

## 6. 留给 M6 回填的登记差异

本节只登记「已建产物 / 规则账」与方案文字之间的差异，**本轮不改方案、不改 `fill.json`、不改任何判定**；均属方案内容层，回填时须回一审。

1. **`identity_event` 表未在方案 §4 登记**：`src/server/db/migrations/005_identity_columns.sql:50-56` 已建该表，承载 seq **72、537、538、539、548** 的留痕（同文件 `:48-49` 注释；写读口为 `repository.js#addEvent` / `#listEvents`）；§4 表清单（`construction-plan.md:224-246`）无此行。回填时在 §4 增一行：`identity_event｜id｜identity｜72、537、538、539、548`。
2. **`GET /api/health` 未在方案 §5.1 登记**：`src/server/main.js:14-19` 已挂该端点；§5.1 端点表（`construction-plan.md:256-281`）无此行。它是运维就绪探针，`playwright.config.js:11-13` 依赖它做就绪探测；回填时在 §5.1 增一行并注明「运维探针，非业务端点、不涉绑定」。
3. **seq 539 的触发面未登记**：539 的写入路径已落成（`binding.js#autoAssociate` → `writeBinding`）并有 `tests/integration/identity/binding.test.js` 取证，但生产侧唯一调用方 `identity/identify.js` 归 M5（`construction-plan.md:583`）。本文件 §2/§3 只登记了 555/558/564/58 与 543/544/545/553/561/551/557/546，缺 539；回填时按 555 的口径补一行「539 写入路径已测，触发面 identify.js 归 M5」，避免 M6 把 539 记成端到端已通。
4. **seq 552 与 `societies.js` 的方案文字需对齐**：552 在三处口径不同——§7（`construction-plan.md:511`）主落点写 `attribution/ownership.js`（M4 产物）、§8 的 M1 行（`:579`）把 552 计入 M1（33 条含 537—559）、`fill.json` 的 552 `loc` 写「B03/M02 画师身份域」。本文件 §1 已按 §7 移交 M4；回填时三处取同一口径（建议 §8 改为「33 条，其中 552 移交 M4（M1 实做 32 条）」，`fill.json` 的 loc 同步指向 `ownership.js`）。同一 §8 行（`:579`）的产物列还写有 `identity/societies.js`，而该文件未建（§7 无任何 M1 条目指向社团；472/474/476/477 属 M4，见本文件 §5 第 1 条）；回填时一并删去或改注「M4 建」。

## 7. 542 作品归属重算移交

**542（GM-009）** 原文：「错误的人工跨平台画师绑定解除后，将该画师的身份及归属恢复正确，不破坏原始图片文件。」

本批只落 **identity 面**：解除即删绑定行（`identity/repository.js#deleteAccount`），并按剩余绑定重算画师 `status`
（`identity/binding.js#unbindAccount`：仍有绑定为 `confirmed`，无绑定为 `pending_identity`）；不破坏任何原始图片文件
（用例以文件哈希与目录清单前后相等取证）。原文的「归属」指作品归属，**重算与展示在 M4 的
`attribution/ownership.js` 归属面**（与 seq 552 同一落点）；解除后作品归属的回写、以及 seq 542 的端到端证据由 M4 补
（`artifacts/B03/evidence/m4-*.txt`）。本批不建 attribution 域任何实现。

M6 回填时：**542 不得记成端到端完成**，`ev` 只登记 identity 面；对应用例名已收窄为
「542 解除后按剩余绑定重算画师身份状态，原始图片文件不动（作品归属重算移交 M4）」。

**554（GM-168）** 原文：「待识别画师来源网站恢复时可继续识别平台身份，确认后再启用抓取。」

「重新进入识别流程」归 **M5**（方案 §7 的 `src/server/identity/identify.js` 与画师侧栏识别面）。本批只有后半句的
**写路径约束**：确认前不放开抓取（`artist_fetch_scope` 无行），识别失败保持「待识别」（`status='pending_identity'`）。
原先只写恒量事件、不改任何状态的 `resumeIdentification` 已删除，`identification_resumed` 事件不再产生；不得以该函数或
该事件作为 554 的证据。M6 回填时按本段口径登记，不得记成端到端已通。

