# B06 M1 施工一审（全量 r1）

- 批次：B06 / M1「下载执行与落盘」
- 审核对象：36 seq＝`708—739, 1030, 1031, 1066, 1070`
- 审核轮次：全量 r1（新会话）；本轮只读代码、用例、账目与证据，未改 `src`／`tests`，未跑 e2e／Playwright，未提交
- 判定口径：项目最高要求五项（原文见 `AGENTS.md`「最高要求」）；账目分支按 `ledger/BATCH_PLAN.md` §6.1（甲／乙、待依赖三条件、里程碑回填按义务段判）

## §0 对象与指纹

### 0.1 账目与证据文件（sha256 前 16 位 / 字节）

| 文件 | sha256 前 16 | bytes |
|---|---|---|
| `artifacts/B06/m1/rows-b06-all.csv` | `89cea7b9cb5cde03` | 10261 |
| `artifacts/B06/m1/contract.json` | `e2db3b7d138b8064` | 131621 |
| `artifacts/B06/m1/contract-c3.json` | `6d921024259e808c` | 135608 |
| `artifacts/B06/m1/seq-obligations.json` | `3c7649b85d4ec3d4` | 135 |
| `artifacts/B06/m1/seq-obligations.md` | `679b5b44eb5d86b8` | 1339 |
| `artifacts/B06/m1/report-b06-m1a.md` | `19643d933dd84abb` | 3939 |
| `artifacts/B06/m1/report-b06-m1b1.md` | `e179063538e7b298` | 2703 |
| `artifacts/B06/m1/report-b06-m1b2.md` | `c0d3cecfc81712c0` | 2293 |
| `artifacts/B06/m1/report-b06-m1b3.md` | `8195da5ae0ce02b0` | 2842 |
| `artifacts/B06/m1/report-b06-m1c1.md` | `bd6a72dfd5b57ef4` | 2600 |
| `artifacts/B06/m1/report-b06-m1c2.md` | `617e5e16b5b30194` | 3363 |
| `artifacts/B06/m1/report-b06-m1c3.md` | `04897c580ff51491` | 4270 |

- 代码面清单：19 件（`src/server/download/*.js` 11 件 ＋ `library/removal.js`、`main.js`、`http/routes.js`、`wiring/crawl-engine.js` ＋ 迁移 `021`—`024` 共 4 件），manifest `285120f8c3bdedf6…`。
- 用例面清单：41 件（`tests/unit/download/**` ＋ `tests/integration/download/**`），manifest `c54f74d2426aa7db…`。
- 归属快照现场重生成：`node tools/export-contract.mjs --out D:/tmp/b06m1-contract-fresh.json` → `SNAPSHOT modules=278 seq=70/30 missing=2 state=1`；`stateHolders` 仅 `src/web/misc-search/artist-focus.js:4`（B05），download 域零新增状态持有者。仓内 `contract-c3.json` 仍记 `modules=277`，为陈旧快照（§2 E7）。

### 0.2 gate 自跑（本轮实跑）

| 项 | 命令 | 实际输出 |
|---|---|---|
| 定向 | `node --test --test-timeout=60000 "tests/unit/download/*.test.js" "tests/integration/download/*.test.js"` | `tests 53 / pass 53 / fail 0 / skipped 0`，exit 0 |
| 全量 | `node --test --test-timeout=60000` | `tests 1537 / pass 1536 / fail 0 / skipped 1`，exit 0（37.1 s） |
| 体积 | `Get-ChildItem src,tests -Recurse -File` 按代码后缀 `>20000 B` | `CODE_COUNT=0`；仅 `src/server/pinyin-table.json`(266981 B)、`src/server/tag-cn.json`(388749 B) 两个非代码后缀数据表超限 |
| 校验器 | `verify-batch-plan` | `PASS V1–V7` |
| 校验器 | `verify-schedule` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 校验器 | `verify-readers` | `PASS ZERO-READER keys=1284` |
| 校验器 | `verify-batch-table B06` | `SKIP T6 无 fill.json`；`PASS BATCH-TABLE B06` |

### 0.3 独立探针（放 `D:/tmp/`，未写入仓）

| 探针 | 命令 | 关键输出 |
|---|---|---|
| 作品身份／1066 扩展名 | `node D:/tmp/b06m1-probe-identity.mjs` | `card.workId=1 / sourcePid=900`；`target=sourcePid -> naming_mismatch`；`target=workId -> created:true`；`service.request -> format_mismatch` |
| D 站前缀匹配 | `node D:/tmp/probe-d-badge.mjs` | D 两页 `relPath=null / owned=null / badge=null`；P 对照 `owned=1 / badge=已下载` |
| 前端载荷 | `node D:/tmp/b06m1-probe-ui-payload.mjs` | `UI payload -> 400 invalid_request` |

### 0.4 验证限制

- `git log -1` 为 `ef53221`（B04 文档提交）；B05／B06 施工未提交，工作树大面积脏。`src/server/platform/**` 显示 modified，但无法用 git 归因是否 B06 改过。本报告只对“现场字节”负责，不对“哪一批引入 platform 改动”作归因（§3 O-08）。

## §1 36 seq 逐条判定

### 1.1 判定口径

1. 逐 seq 回 `ledger/rules.jsonl` 取原文（`seq` 对应行），按 `ledger/BATCH_PLAN.md` §6.1 分支 D 分段判：否定／保留型（甲）以缺席可证；正向行为（乙）须有生产调用链，规格函数＋单测而无生产调用方不算成立。
2. 一行多段义务只交付部分者，整行不判 `in`；本表用 `partial` 表示“有实产但不完整”，并写明缺哪一段。
3. 本表“实现位置”是本轮**实读**核出的行，不照抄 `rows-b06-all.csv` 的 `loc`（该列大面积漂移，见 E7）。
4. 统计口径：`in` 计 PASS；`partial` / `out` / 待依赖不成立 计 FAIL。末行 `PASS 24 / FAIL 12` 即按 seq 条数计。

### 1.2 明细

| seq | id | 义务摘要（原文见 `rules.jsonl`） | 判 | 实现位置（本轮实读） | 用例 | 判定说明 |
|---|---|---|---|---|---|---|
| 708 | GM-022 | 仅用户明确点击时正式保存，不自动下载原图 | partial | `src/server/download/admission.js:17`；`src/server/download/service.js:109` | `tests/unit/download/708-explicit-click-only.test.js` | 域内 `explicitClick===true` 门与“无自动任务”成立；但“点击→保存”无生产链（E1），规则的正向入口不可达。 |
| 709 | GM-023 | 相似簇点哪张只下哪张 | in | `admission.js:15-38`（无簇展开分支）；`service.js:109-132` | `tests/unit/download/709-cluster-single-member.test.js` | 甲类负向义务，缺席可证；测试只落 1 条任务。测试里的 `clusterMembers` 被静默忽略，见 O-12。 |
| 710 | GM-024 | 本地完整即跳过、保留已下载状态 | in | `service.js:71-82`；`admission.js:38` | `tests/unit/download/710-local-complete-skip.test.js` | `local_complete` 分支唯一；已下载状态不动。 |
| 711 | GM-028 | Pixiv 多页每页独立单位 | in | `service.js:109-130`；`repository.js:26-41` | `tests/unit/download/711-pixiv-page-unit.test.js` | `page_index` 随任务行落库；只落被点页。 |
| 712 | GM-054 | 不增设批量下载，保留单张点击 | in | `admission.js:16`；`routes.js:4-25` | `tests/unit/download/712-no-batch-download.test.js`；`tests/integration/download/712-batch-route.test.js` | 甲类负向；HTTP 面 `batch_not_supported` 400，路由表仅 3 条，单张端点可用（其 UI 入口仍受 E1 影响）。 |
| 713 | GM-055 | 进行中仍可下载其他图，独立任务并行 | in | `runner.js:16-25` | `tests/unit/download/713-parallel-independent.test.js` | `concurrency=4`，两任务同时 `running`；入口链问题统一记 E1。 |
| 714 | GM-056 | 无手动暂停／取消；持续重试；合法未完成重启恢复 | in | `runner.js:27-47`；`runner.js:50-55`；`repository.js:113-120` | `tests/unit/download/714-continuous-retry.test.js` | 路由无 pause/cancel；失败无限重排；重启恢复由 715 用例覆盖（行内未交叉引用，见 O-04）。`service.stop()` 仅测试／关机调用，见 O-02。 |
| 715 | GM-057 | 重启恢复原未完成任务 | in | `runner.js:53`；`repository.js:113-120` | `tests/unit/download/715-restart-resume.test.js` | `resumeUnfinished` 把 pending/running/failed 置回 pending。 |
| 716 | GM-066 | 保持原始格式，不做转换 | in | `writer.js:7-19`；`admission.js:19-21` | `tests/unit/download/716-original-format.test.js` | 原字节写盘；`convertTo` 与 `ext` 不同即拒。 |
| 717 | GM-077 | 任务状态角标＋可展开批量任务面板＋失败自动重试 | partial | `panel.js:18-28`；`runner.js:36-42` | `tests/unit/download/717-panel-progress.test.js` | 重试与服务端读模型成立；“可展开面板”是 UI 义务，工程内无 `DownloadPanel.vue`，`TopBar.vue:148` 仍是未建立提示。整行应 `待依赖 @B06-M2`。 |
| 718 | GM-078 | 完成移出运行面板、保留历史；面板历史仅本次运行 | partial | `panel.js:19-22`；`repository.js:121-127` | `tests/unit/download/718-completed-history.test.js` | 服务端分账成立；面板 UI 不存在，规则的“面板”义务缺。整行应 `待依赖 @B06-M2`。 |
| 719 | GM-088 | 移除画师时终止其未完成**抓取和下载**任务 | partial（账目应改 `未实现`） | `library/removal.js:19`；`service.js:137-139`；`repository.js:105-112` | `tests/unit/download/719-remove-artist-terminates.test.js`；`tests/integration/download/719-removal-terminates.test.js` | 下载段成立且迟到结果不复活；抓取段无任何终止面（`rg "abort|cancel|terminate" src/server/crawl` 0 命中），`depends=@B06-M?` 是非法占位。见 E5。 |
| 720 | GM-089 | 实得尺寸 1700+770 准入，错误规格按任务机制重试 | in | `size-admission.js:7-12` | `tests/unit/download/720-obtained-size-admission.test.js` | 宽高同时 ≥ 阈值；不合格不落盘、`attempts+1` 并重排。 |
| 721 | GM-141 | 本地已有真实完整原始文件时跳过 | in | `service.js:50-58`；`service.js:71-73` | `tests/unit/download/721-real-original-skip.test.js` | “真实完整”读作“磁盘真实非空文件、非仅索引行”；与 722 禁止自动损坏检测相容（O-11）。 |
| 722 | GM-163 | 不自动检测／重下／修复／替换损坏原图 | in | `service.js:50-58,71-73`；无相关公开面 | `tests/unit/download/722-no-automatic-corruption-handling.test.js` | 甲类负向；损坏非空文件被当 `local_complete` 原样保留，用户删后可主动重下。 |
| 723 | GM-201 | 同一图片只允许一个有效任务 | in | `repository.js:55-71`；`service.js:120-121` | `tests/unit/download/723-single-valid-task.test.js`；`tests/integration/download/723-duplicate-request-route.test.js` | `findActive` 单查询覆盖 pending/running/failed；重复点击返回既有任务。 |
| 724 | GM-202 | 保留既有下载进度区，不复制第二套进度控件 | partial | `panel.js:18-28`；`routes.js:15-19` | `tests/unit/download/724-single-progress-panel.test.js` | 服务端只有 `panel` 一个读面；工程内根本没有“既有进度区”可保留，UI 义务未交付。 |
| 725 | GM-206 | 失败只自动重试，不新增“立即重试”按钮 | in | `runner.js:36-42`；`routes.js:4-25` 无 retry | `tests/unit/download/725-auto-retry-only.test.js` | 甲类负向；无 retry 端点、无 service.retry。 |
| 726 | GM-207 | 内容完全一致才共享状态；不同版本分别管理 | in | `service.js:71-82`；`writer.js:18`；`library/repository.js:70`；`library/scanner.js:52`；`022_local_file_content_key.sql:2` | `tests/unit/download/726-shared-content-status.test.js` | 跨来源共享以实际字节摘要全等为唯一条件；不按相似度猜同图。 |
| 727 | GM-235 | 不新增单图忽略／不感兴趣；维持 DPY 边界、下载状态、筛选 | in | 无 ignore 面；`waterfall/filter.js:21/35/55` | `tests/unit/download/727-no-single-image-ignore.test.js` | 甲类负向；既有筛选函数原样消费。 |
| 728 | GM-279 | 队列已含同图不重复；新选择排队 | in | `repository.js:55-71`；`023_download_task_content_key.sql:2` | `tests/unit/download/728-queue-dedupe.test.js` | 同内容键 `task_exists`；新任务按 id 追加。 |
| 729 | GM-280 | 重启保留成功文件、续跑未完成 | in | `runner.js:53`；`repository.js:113-120` | `tests/unit/download/729-restart-keeps-success.test.js` | completed 不动；成功文件保留（写盘在 `writer.js:14`）。 |
| 730 | GM-281 | 未完整图从头下、不续传；成功不重下 | in | `writer.js:14`；`runner.js:27-35` | `tests/unit/download/730-restart-from-scratch.test.js` | `writeFileSync` 整份覆盖，无 Range／追加分支。 |
| 731 | GM-282 | 安静等待网络、恢复后自动继续 | in | `runner.js:36-42`；`repository.js:87-93` | `tests/unit/download/731-wait-network-recovery.test.js` | 失败留 `failed` 并按定时器 `retry` 回 `pending`。 |
| 732 | GM-284 | 下载在后台进行，可随时查看进度 | partial | `service.js:109-132`；`panel.js:4-16` | `tests/unit/download/732-background-progress.test.js` | 请求同步返回、后台取件成立；但无 `receivedBytes`／`totalBytes` 契约、无 `GET /api/download/tasks`（计划 `plan.md:105`）、无 UI，所谓“进度”只有粗状态。 |
| 733 | GM-285 | 运行／失败常显、成功进可展开历史、不删文件、持久历史 | partial | `panel.js:19-28`；`routes.js:20-24` | `tests/unit/download/733-panel-history-visible.test.js` | 服务端分账成立；可展开面板是 UI 义务，未交付。 |
| 734 | GM-286 | 新图排旧队后、不抢先；已发任务无限重试 | in | `repository.js:51-53`；`runner.js:18-24` | `tests/unit/download/734-queue-order-infinite-retry.test.js` | `nextPending` 按 id；失败复用同一行、无次数上限。 |
| 735 | GM-287 | 自动跳过，不重复下载／复制／替换 | in | `service.js:71-73,122-123` | `tests/unit/download/735-skip-without-copy.test.js` | 目标完整或内容键全等即 `local_complete`；无复制／替换分支。 |
| 736 | GM-299 | 每张独立显示已下载／未下载，不整组统一 | partial | `waterfall/repository.js:99-109`；`waterfall-model.js:78-82` | `tests/integration/download/736-per-card-status.test.js` | 逐卡 `owned/present` 事实成立；未下载返回 `null`，页面不显示“未下载”，用例自身断言 `statusBadge(p1)===null`。见 E6。 |
| 737 | GM-316 | 无手动暂停／取消；未完成重启恢复、失败持续重试、完成不重下 | in | `runner.js:50-55`；`routes.js:4-25` | `tests/unit/download/737-no-pause-resume-retry.test.js` | 甲＋乙；路由枚举与重启恢复、自动重试、不重下均有反例断言。 |
| 738 | GM-317 | 外部删除保留记录／历史并示“已删除”；主动重下成功立即恢复“已下载”；不重排、不新增删除／补回 | partial | `library/presence.js:23`；`service.js:122-132`；`library/routes.js:51-62` | `tests/integration/download/738-deleted-redownload.test.js` | 删除态、状态保留、不重排成立；主动重下入口未接线（端点假 `triggered`），用例直调 `service.request` 绕过。见 E1／E4 与 §2.3。 |
| 739 | GM-318 | 面板历史仅本次运行；持久记录／文件／备份不动；无清空按钮 | partial | `panel.js:20-22`；`repository.js:121-127` | `tests/unit/download/739-session-history.test.js` | 服务端 `run_epoch` 过滤成立；面板 UI 不存在，规则的面板义务缺。 |
| 1030 | G02 | P／Y／D 原文件／目录命名须从旧代码或配置核实，不臆造统一格式 | partial | `naming.js:25-32`；`admission.js:28-36` | `tests/unit/download/1030-site-naming.test.js` | P 段证据成立；Y 的 `[选择]` 缺替代方案；D 段把 L6355—L6356 的完整下载名说成“名基”，且 `D_` 与匹配器不一致（E3）。见 §2.4。 |
| 1031 | G03 | 失败无限重试、无暂停 UI、成功文件不重下 | in | `runner.js:27-47`；`routes.js:4-25` | `tests/unit/download/1031-infinite-retry-no-pause.test.js` | 40+ 次失败仍同任务行；路由／service 无 pause/cancel；完成后 `local_complete` 不再取件。 |
| 1066 | DL-01 | 32MiB 触发同尺寸小版；保原字节与真实扩展名；无合格小版安全流式；P>Y>D | partial | `source-selection.js:33-48`；`transfer.js:4-23`；`platform/http-get.js:75` | `tests/unit/download/1066-static-version-selection.test.js` | 选择器与 ≤32MiB 分支成立；流式、资源约束、完整性验证、错误恢复未实现；“真实扩展名”在选中小版换扩展名时反而触发 `format_mismatch`；候选无生产提供方；P>Y>D 未在 download 链消费。见 E4。 |
| 1070 | RUN-04 | 无暂停／取消；合法未完成中断后恢复、失败持续重试 | in | `runner.js:50-55`；`repository.js:113-120` | `tests/unit/download/1070-unfinished-resume.test.js` | 甲＋乙；路由表 3 条、无 pause/cancel；中断／失败任务恢复，完成项不重下。 |

### 1.3 小计

| 判 | 条数 | seq |
|---|---|---|
| `in` | 24 | 709, 710, 711, 712, 713, 714, 715, 716, 720, 721, 722, 723, 725, 726, 727, 728, 729, 730, 731, 734, 735, 737, 1031, 1070 |
| `partial` | 12 | 708, 717, 718, 719, 724, 732, 733, 736, 738, 739, 1030, 1066 |
| `out` | 0 | — |
| 待依赖成立 | 0（`719` 的 `@B06-M?` 不成立，见 E5） | — |

## §2 阻断缺陷

### E1（708／717／718／724／732／733／738／739）生产入口断裂：点击→保存与主动重下都没有生产链，且前后端契约互斥

**代码事实**

- `src/web/waterfall/WaterfallPage.vue:361`：`download() {}`——预览菜单发出的下载事件到宿主是空实现。
- `src/web/waterfall/PreviewDialog.vue:152-153` 发出的载荷来自 `src/web/waterfall/preview-model.js:90-91`：`{ workId, pageKey, tier, angle }`；与 `artifacts/B06/plan.md:104` 声明的请求契约同形。
- `src/server/download/service.js:15-34` 的 `validate` 要求 `artistId / workId / pageIndex / url / ext / targetRelPath`，没有 `pageKey/tier/angle`；缺任一即 `invalid_request`。
- `src/web/api.js` 全文 43 行，无任何下载请求函数；`rg -n "api/download" src/web` 0 命中（exit 1）。
- `src/web/shell/TopBar.vue:148`：`showNotice('下载任务与进度页尚未建立（@B06）')`——与 717/724/733 的“已实现”自相矛盾。
- `src/server/library/routes.js:55-62`：`/api/library/redownload` 仅校验 `relPath` 后返回 `{triggered:true,pending:true,noConfirmation:true}`；`createLibraryServices`（`library/routes.js:15-24`）只把 `download` 传给 removal，路由本身没有任何 download 执行依赖——结构上不可能触发重下。
- `tests/integration/library/routes.test.js:74-77` 仍断言 `pending:true`（注释“执行归 B06，不伪报完成”），但 `triggered:true` 本身就是对未发生动作的伪报。
- `tests/integration/download/738-deleted-redownload.test.js:52-54` 直接调用 `f.service.request(...)`，绕开真实端点，不能证明“用户主动重下”入口可达。

**可复现反例**

```text
> node D:/tmp/b06m1-probe-ui-payload.mjs
UI payload -> 400 invalid_request
```

即：前端按 `plan.md:104` 形状发出的 `{workId,pageKey,tier,angle}` 被 M1 服务端直接拒绝；前端也没有任何函数把卡片载荷补成服务端要求的形状。

**影响**：708 的“点击→保存”、717/718/724/732/733/739 的面板与进度、738 的主动重下均无生产链。`artifacts/B06/plan.md:232-233` 把 717/718/719/724/732/733/738/739 排在 M2；M1／M2 只是执行指导、不是收口判据，但本批账目把这些行的 M2 义务记成 `已实现`，义务本身并未交付。

### E2（708／736／738／1030）作品身份双表示：内部 `workId` 被当成平台 `sourcePid`

**代码事实**

- `src/server/download/admission.js:28-33`：`downloadFileName({ sourcePid: input.workId, ... })`。
- `src/server/download/service.js:15-34`：请求校验没有 `sourcePid`／`pageKey`，只有内部 `workId`。
- `src/server/waterfall/repository.js:56-64`：本地文件名解析出的 `parsed.work` 与 `work_source.source_pid` 比较；卡片的 `workId` 是 `work.id`，平台号在 `sources[].sourcePid`。
- `tests/unit/download/1030-site-naming.test.js:32-34` 把 `workId` 与平台号写成相等（810001/810002/810003），掩盖了生产形态。

**可复现反例**

```text
> node D:/tmp/b06m1-probe-identity.mjs
[identity] card.workId=1 card.sources[0].sourcePid=900
[identity] target=sourcePid -> {"created":false,"reason":"naming_mismatch"}
[identity] target=workId    -> {"created":true,...,"targetRelPath":"画师甲/1 p0 画师甲.jpg"}
[identity] card match with both files: p0 -> relPath="画师甲/900 p0 画师甲.jpg"（`1 p0` 永不匹配）
```

**影响**：非测试数据下，下载要么被 `naming_mismatch` 拒绝，要么以内部 id 落盘、卡片永远匹配不到 `local_file`；708/736/738/1030 的命名与状态闭环不成立。

### E3（736／738／1030）D 站 `D_` 前缀与匹配器不一致（跨批事实）

**代码事实**

- `src/server/download/naming.js:31`：D 名＝`D_${pid} ${artist}.${ext}`。
- `src/server/library/naming.js:17,55-60`：`parseImageName` 把 `D_10704654` 整体解析为 `work`（`tests/unit/library/naming.test.js:75-76` 明确断言 `danbooru.work === 'D_10704654'`）。
- `src/server/waterfall/repository.js:56-64`：直接拿 `parsed.work`（`D_910`）与 `source_pid`（`910`）全等比较，无前缀归一。

**可复现反例**

```text
> node D:/tmp/probe-d-badge.mjs
cards: [{pageKey:"p0",relPath:null,present:null,owned:null,badge:null}, ...]
P control: [{pageKey:"p0",relPath:"画师甲/900 p0 画师甲.jpg",owned:1,badge:{label:"已下载"}}]
```

**归因**：`D_` 不是 B06 臆造，它与真实库样本（`tests/unit/library/naming.test.js:75`）一致；缺的是 B05 匹配器对 `D_` 的归一。该缺陷横跨 B06 命名与 B05 匹配，需主控裁定归属，不得由本单指定改法；但现状确实使 D 站“已下载”永不成立（阻断 736/738/1030 的闭环）。

### E4（1066）流式大文件未实现，且“真实扩展名”与目标路径冲突

**代码事实**

- `src/server/download/transfer.js:4-23`：只把 `timeoutMs` 改成 10 分钟；`src/server/platform/http-get.js:51,75` 仍是单一总超时＋`arrayBuffer()` 全量缓冲——无分块、无块间停滞计时、无临时文件、无资源约束、无完整性哈希与断点恢复。
- `tests/unit/download/1066-static-version-selection.test.js:53-54` 只断言 `timeoutMs > 30000`；改成 30001 仍绿，未覆盖计划 §6-1066 的“64MiB 快／慢／停滞三形态哈希相等、30s 键集 0 命中”。
- `src/server/download/service.js:113-122`：选中小版后 `ext` 变为站点版本的真实扩展名（如 `jpg`），但 `targetRelPath` 仍是请求时的 `.png`；`admission.js:22` 随即判 `format_mismatch`。
- `rg -n "candidates" src/server/platform/adapters` 0 命中：适配器没有输出同尺寸小版候选，`selectDownloadVersion` 在没有任何生产提供方的分支上工作。
- `createDownloadService` 不接收 `priority`；`source-selection.js` 只处理候选，不消费 P>Y>D。

**可复现反例**

```text
> node D:/tmp/b06m1-probe-identity.mjs
[1066] selection: {"url":"https://yande.re/static.jpg","ext":"jpg","lossy":true,"stream":false}
[1066] service.request -> {"created":false,"reason":"format_mismatch"}
```

即：规则要求“选定后保留所下载版本原字节及真实扩展名”，当前实现选中小版后反而建不出任务。

### E5（719）`待依赖 @B06-M?` 不成立：抓取侧终止无归属

**代码事实**

- 下载段成立：`library/removal.js:19` 注入 cleanup；`service.js:137-139`；`repository.js:105-112`；`runner.js:30-31` 保证 aborted 后迟到的结果不写盘；两条 719 用例都过。
- 抓取段不存在：`rg -n "abort|cancel|terminate|stop\(" src/server/crawl src/server/wiring/crawl-engine.js` 0 命中；crawl 仓储只有 `updateTask` 通用写，无 `abortForArtist` 一类公开面。
- `artifacts/B06/m1/rows-b06-all.csv` 719 行 `depends=@B06-M?` 是占位符；`artifacts/B06/plan.md:41` 只规划了下载队列与 removal 接线，全文没有抓取终止的里程碑。
- `ledger/BATCH_PLAN.md` §6.1：待依赖须 `depends` 指向真实 `@Bxx` 且有具体依赖点；无归属时只能判未实现。

**结论**：719 整行应改判 `未实现`（下载段已交付、抓取段缺），并登记跨批去向；当前 `待依赖` 不成立。另：计划 §6-719 要求的“装配同一实例（`removalQueueRef === downloadQueue`）”没有落成用例，现有两条用例各自建夹具，不经过 `main.js` 的真实装配（O-05）。

### E6（736）缺“未下载”显式态

- `src/web/waterfall/waterfall-model.js:78-82`：`present===0` → “图片已删除”；`owned===1` → “已下载”；其余返回 `null`。
- `tests/integration/download/736-per-card-status.test.js:34-36` 自证 `p1.owned===null` 且 `statusBadge(p1)===null`。
- 规则原文（GM-299）：“每张独立显示已下载/未下载，而非整组统一状态”。`null` 不是“显示未下载”；`m1c2` 报告把“无下载标记”写成“两张卡角标分别为已下载/无下载标记”，与规则文字不符。

### E7（账目证据层）逐句义务表为空、loc 大面积漂移、快照陈旧

1. `artifacts/B06/m1/seq-obligations.md` 第 5 行：`覆盖：seq 0 条 ／ 源句 0 条 ／ 表行 0 条`；`seq-obligations.json`：`seqCount:0, sentenceCount:0, records:[]`。该文件自己的判法第 5 条写明“若你认为原件某句未被收录，属生成器缺陷，按阻断登记，不得口头补”。本单按阻断登记。
2. `rows-b06-all.csv` 的 `loc` 多处不指向所声称的行为，例如：

   | seq | 账目 loc | 该行实际内容 | 应有位置 |
   |---|---|---|---|
   | 708 | `admission.js:11` | `folderOf` 内部字符串处理 | `admission.js:17`（explicitClick） |
   | 708 | `service.js:85` | `repo,`（createRunner 实参） | `service.js:109`（request） |
   | 710 | `admission.js:19` | `convertTo` 判断 | `admission.js:38`（local_complete） |
   | 715 | `repository.js:78` | `recordFailure` 的 `.changes > 0` | `repository.js:113`（resumeUnfinished） |
   | 719 | `service.js:92` | `writeOriginal(...)` | `service.js:137`（abortForArtist） |
   | 728 | `repository.js:40` | `now,` | `repository.js:55`（findActive） |
   | 729/739 | `repository.js:98` | `complete` 的 WHERE | `repository.js:113`（resumeUnfinished） |
   | 739 | `panel.js:21` 正确 | — | — |
   | 1030 | `naming.js:12` | `downloadSourceOf` | `naming.js:25`（downloadFileName） |
   | 1030 | `admission.js:23` | `format_mismatch` 返回 | `admission.js:36`（naming_mismatch） |
   | 1066 | `repository.js:28` | INSERT 列清单 | `repository.js:25-42` 可接受，但未指向 `lossy/stream` 语义 |

   另有 `709` 指向空行、`713/717/732` 指向空行、`716` 三处均指向空行。按“已实现须附 `文件:行`”，这些行的证据不成立；修正只需改账目，不需改产品代码。
3. 归属快照陈旧：现场重生成 `modules=278`，`contract-c3.json` 记 `277`；`stateHolders` 现场为 1（B05 `artist-focus.js`），M1 报告多处写 `state=0`。
4. 账目状态与实测不符：`rows-b06-all.csv` 记 35 已实现／1 待依赖；本单实测 12 条 partial，其中 719 的待依赖不成立。至少 12 行状态须改，且 `loc` 须按上表重核。

### E8（最高要求 2）`service.js` 单模块多问题合体

- `src/server/download/service.js:107-146` 同时承担：请求校验／版本选择／本地完整判定／准入编排／建任务／唤醒执行／中终止／panel 读模型／history 读模型。
- `src/server/download/service.js:150-162` 还在同一文件里放组合根默认装配（`createDownloadDomain`）。
- 共灭检验：移走 panel/history → `request/execute` 输出仍全部有效；移走组合默认 → service 仍有效；移走 abort → request 仍有效。三者都不“一起失效”，属“还…还…顺手…”，不满足单一职责。
- 对照：`admission/size-admission/naming/source-selection/transfer/writer/runner/panel/routes` 的输出各自共灭，判过；`repository.js` 全部方法围绕 `download_task` 单表，可视为单一持久化问题（观察级）。

## §3 观察（非阻断）

- O-01 `transfer.js:8-13` 的 `headersOf` 从未由组合根注入：`main.js:192-197` 的 `createDownloadDomain({db, libraryRepo, rootOf, clock})` 不传 `headersOf`。参数有定义、无调用方，属最高要求 4 的候选信号；不影响公开图片取件。
- O-02 `service.stop()`（`service.js:135`）是公开面，生产调用方只有测试夹具；它会不会构成“手动暂停入口”取决于是否接线到路由／UI。当前未接线，不判违规，登记候选。
- O-03 `naming.js:32` 的 `return null`（未知站）在当前调用方 `admission.js:27` 的 `source != null` 门内不可达；按第 4 条属候选死分支，但它是纯函数的完整返回面，保留可接受。
- O-04 714 原文含“重启后恢复”，其自身用例只测重试／无暂停；恢复由 715 用例覆盖，行内未交叉引用，证据映射可读性差，非功能缺口。
- O-05 719 的“同一实例装配”断言未落用例；两条 719 用例均自建 `createDownloadService`，不经过 `main.js:183-197` 的惰性注入，无法证明 `removalQueueRef === downloadQueue`。
- O-06 719 的 removal 在 library 事务内调用 download 更新；单连接 sqlite 下可接受，未见嵌套 BEGIN 问题。
- O-07 `m1a` 报告自述为过既有守卫改了 `tests/unit/platform/egress-whitelist.test.js` 与 `tests/integration/server/db.test.js` 两处登记表，与派单“既有 tests 只读”字面冲突；改动本身是加白名单／迁移清单，未放宽断言，需主控在收口时确认。
- O-08 工作树脏、HEAD 仅到 B04，`src/server/platform/**` 的 modified 无法归因 B06；本报告不对 platform 改动归属作结论。
- O-09 任务状态枚举：`021_download_task.sql:10` 为 `pending|running|failed|completed|aborted`（5 值），计划 `plan.md:105` 为 `queued|running|waiting|failed|pending|done`（6 值）；`aborted` 是计划外新增。当前无前端消费者，未造成运行断裂，但契约已漂移，应在 M2 前对齐并登记。
- O-10 `panel.js:4-16` 的任务视图无 `receivedBytes/totalBytes`、无 `error` 字段；计划 `plan.md:105` 的进度契约未落。已计入 732。
- O-11 721 的“真实完整”与 722 的“禁止自动损坏检测”存在语义张力；把“真实完整”读作“磁盘真实非空文件、非仅索引行”是唯一与 722 相容的读法，接受。
- O-12 709 用例传入 `clusterMembers`，但 `service`／`admission` 不读该字段；负向义务靠“缺席”成立，该测试在“字段被静默丢弃”的实现上也会绿。不是功能缺口，但证据强度弱于反例断言。
- O-13 `verify-batch-table B06` 输出 `SKIP T6 无 fill.json`；M1 阶段属预期，批次收口前须由主控回填 `fill.json`。
- O-14 各分片报告的 gate 数字是施工时点快照（14/41/46/53 等），与最终 53 不一致属增量施工的正常现象；本报告以本轮实跑为准。

## §4 五项表态

1. **功能完整：FAIL。** 36 seq 中 12 条 `partial`（708/717/718/719/724/732/733/736/738/739/1030/1066）；E1 使点击→保存与主动重下无生产链，E2/E3 使作品身份与 D 站状态闭环不成立，E4 使 1066 的流式段与“真实扩展名”缺失，E5 使 719 抓取段无归属，E6 使 736 缺“未下载”显示。红→绿证据整体可复跑，但“首跑即绿”类只证明既有实现，不证明生产入口。
2. **模块化：FAIL（结构子条）。** 依赖方向干净：download 只 import `library/naming.js`、`library/content-key.js`、`platform/http-get.js` 的导出函数，无深引用内部字段；无新增 `extends`；无新增模块级可变状态（快照 `state=1` 为 B05 既有）；单文件 `CODE_COUNT=0`。但 `service.js` 违反单一职责（E8），组合根默认装配与领域读模型混在同一文件。
3. **禁止补丁套补丁：PASS。** 未发现覆写链、旁路或兼容层；重试唯一在 `runner.js:36-42`，去重唯一在 `repository.js:55-71`，内容身份唯一在 `content-key.js`，写盘唯一在 `writer.js:7-19`。E2/E3 的问题是“同一事实两种表示”，归第 5 项，不据此判第 3 项违规。
4. **禁止给不存在的东西加判定：FAIL。** `/api/library/redownload` 返回 `triggered:true` 而结构上没有任何执行依赖（E1），是对不存在动作的判定；`headersOf` 无注入方（O-01）；`selectDownloadVersion` 的候选分支无生产提供方（E4）。`verify-readers` 的 1284 键零读者守卫本身 PASS，但它不覆盖上述“假回执”。
5. **必须留下良好的修改空间：FAIL。** 作品身份同时以内部 `workId` 与平台 `sourcePid` 表示且被混用（E2）；`D_<pid>` 与 `work_source.source_pid` 两种表示未归一（E3）；账目 `loc` 与源码行漂移、快照陈旧（E7）；任务状态枚举与计划契约两套（O-09）。这些都使一个小改动需要跨域同步，违反“同一事实不得多处重复表示”。

**总判：FAIL。** 24 条 `in`、12 条 `partial`；8 条阻断缺陷（E1—E8）。其中 E1/E2/E4/E5/E6 属产品功能缺口，E7 属账目证据缺口（可在不改产品代码的前提下修正），E8 属结构缺口。整改后应按“一审增量 → 二审全量”续跑；719 的 `待依赖` 须先由主控裁定抓取终止的归属。

B06_M1_BUILD_REVIEW: PASS 24 / FAIL 12
