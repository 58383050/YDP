# 第3阶段｜下载完整链路基准测试存档报告

- 日期：2026-12-19
- 席位：Magpie `group/group`（high）。本单只写本报告与补丁两份产物，其余共享路径只读
- 派单：`artifacts/B03/circle-y123-20261218/dispatch-group-phase3-download-baseline-archive-r2.md`（中断会话交接）
- 前置调研：`artifacts/B03/circle-y123-20261218/report-group-phase3-download-inventory.md`
- 裁决依据：`artifacts/B03/circle-y123-20261218/pending-user-requirements-20261219.md` 第 4—6 项及阶段裁决；命名另有 `report-group-phase3-classified-filename-research.md`
- 隔离副本：`D:\program files\tools\r275-b03-phase3-iso-29655`（基线提交 `2bbe402`，产品代码与共享工作树逐文件一致，见 §1.2）
- 结论先行：本阶段基准测试已在隔离副本编写、执行并验证，归档为 `phase3-download-baseline-tests.patch`（17 文件、+792/−57）。**下载域全量 122 个测试文件、245 例：232 绿 / 13 红**；13 红全部落在两个真实产品缺口（单任务停止接口缺失、1700×770 固定尺寸门槛仍在），非测试缺陷。共享工作树未改动、补丁未应用、未提交、未构建、未跑全仓门禁。

---

## 0. 判据（项目最高要求五项，原文照抄）

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**（原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4）。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行（见「收口判据」第二段），**不作为单批收口条件**——已实测：在功能未长齐时逐批复判，同一行会被后续批次反复推翻，判据永远补不完。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**四个子条（用户 2026-11-16 定，自即日起适用于新派单与审核；存量代码不豁免——按「存量重审两段制」执行：①登记审＝M3 方案二审 PASS 后启动的只读盘点，产出四清单［深引用/单一职责存疑/extends/未登记全局可变状态］，不阻断在途施工；②整改审＝M3 施工收口后按登记账逐项出整改方案、走两审落码。已 PASS 方案不因判据变更而失格，但存量整改方案须另走两审）**：
   - **依赖接口不依赖实现**：模块间只认导出的函数签名与事件契约；消费方不得深引用对方内部路径、不得读写对方内部字段。判定＝审核席核对 import/调用面（不为此新建机检工具，守 2026-11-03「不解析散文」裁定）。
   - **单一职责**：一个模块的全部输出只归属一个问题——移走该问题则全部输出一起失效（共灭）；需「还…还…顺手…」才算完即为屎山信号，须按功能边界拆分。判定＝**审核席读代码的导出面与全部调用方**，逐个回答「移走这个问题，哪些输出一起失效」（审核席在当轮范围内判；用户 2026-11-20 裁定：主控与机检只报候选信号，不作通过或否决结论）；`tools/export-contract.mjs` 的归属快照只作检索索引，不作判据；不以导出个数、句中有无「还」、动词个数为据，不由用户判。
   - **组合优先于继承**：新代码不得新增 `extends`；复用一律函数注入、事件、组合根装配（如 `createRoutes(deps)`）。
   - **状态纪律**：全局/模块级可变状态只允许**代码内 `@state-holder` 登记在案**的持有者（现存豁免名单：`store.js`、`panel-stream.js`；新增未登记即违规）；新逻辑优先纯函数——输入→输出、不碰外部。判定＝审核席对照 `tools/export-contract.mjs` 快照里的状态持有者清单，核对全部读写方；登记与代码不一致即违规。
   **单文件上限 20 KB**（用户 2026-11-10 定，是本条的机检落地，不是外部限制，**与上述四子条并列、不得因四子条增删而弱化**）：`.git/hooks/pre-commit` `LIMIT=20000`，凡 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 超限即拒绝提交。超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。钩子原话「Split by feature before committing. Do not compress or generate around this limit.」
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。
功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

本单是**测试存档**，不交付产品功能。第 1 项落在测试用例名与红/绿实际输出（§4/§5）；第 2—5 项落在测试夹具结构与断言设计（§7）。产品整改不在本单范围。

---

## 1. 原代码基线与现有未提交差异

### 1.1 共享工作树基线

- 共享 HEAD：`7562eb7`（`fix: complete B05 six-item remediation and clear gate regressions`）。隔离副本基线提交：`2bbe402`（`baseline`）。
- 共享工作树存在大量并行任务未提交改动（`src/server/**`、`tests/**`、`AGENTS.md` 等），按 AGENTS.md「保留已有改动」处理，本单**不触碰**。仅 `tests/integration/b12/907-*.test.mjs` 与 `tests/unit/download/_fixture.js` 等下载域文件存在并行改动，应用补丁前须按 §9 重核。
- 补丁只含 `tests/**` 下测试与测试夹具，不含任何 `src/**`、配置、`dist`、运行库。

### 1.2 隔离副本产品代码一致性（实测）

下载域关键产品文件在隔离副本与共享工作树逐字节一致（SHA-256 前缀）：

| 文件 | SHA-256 前 16 位 | 结论 |
|---|---|---|
| `src/server/download/routes.js` | `56B745BBDC8D2588` | 一致 |
| `src/server/download/size-admission.js` | `69BF8FB421DC0B15` | 一致 |
| `src/server/download/local-placement.js` | `38534DBB90E6F553` | 一致（**未跟踪**） |
| `src/server/waterfall/card-file.js` | `106F3C18B5D83786` | 一致（**未跟踪**） |
| `src/server/download/transfer.js` | `00D2D9559E22E971` | 一致 |
| `src/server/download/runner.js` | `B9AA5B1F9E13972E` | 一致 |
| `src/web/waterfall/DownloadPanel.vue` | `99B23F15E3DE694D` | 一致 |

> `local-placement.js`、`card-file.js` 在共享工作树仍是未跟踪文件（`git status` 显示 `??`）。本单新增用例依赖这两处既有实现，**启用时须先确保它们在目标工作树存在**，否则对应绿组会因 `Cannot find module` 变红。

### 1.3 补丁各文件基线 blob（与共享 HEAD 一致）

| 文件 | 补丁 index 旧 blob | 共享 HEAD blob | 结论 |
|---|---|---|---|
| `tests/integration/b12/907-deferred-force.test.mjs` | `43a5f1c` | `43a5f1c…` | 一致 |
| `tests/integration/b12/907-restart-force.test.mjs` | `6e9b9c` | `6e9b9c…` | 一致 |
| `tests/integration/download/1066-response-bound-version-race.test.js` | `18fed2c` | `18fed2c…` | 一致 |
| `tests/integration/download/708-preview-overwrite.test.mjs` | `4f21915` | `4f21915…` | 一致 |
| `tests/unit/download/1031-infinite-retry-no-pause.test.js` | `88c73fc` | `88c73fc…` | 一致 |
| `tests/unit/download/1070-unfinished-resume.test.js` | `82d9d82` | `82d9d82…` | 一致 |
| `tests/unit/download/714-continuous-retry.test.js` | `36f108f` | `36f108f…` | 一致 |
| `tests/unit/download/720-obtained-size-admission.test.js` | `e041524` | `e041524…` | 一致 |
| `tests/unit/download/720-reject-release-retry.test.js` | `7ae5bb3` | `7ae5bb3…` | 一致 |
| `tests/unit/download/737-no-pause-resume-retry.test.js` | `7f99b60` | `7f99b60…` | 一致 |
| `tests/unit/download/_fixture.js` | `7455d20` | `7455d20…` | 一致 |

6 个新增文件为 `new file`，基线为“不存在”。

---

## 2. 补丁范围

- 归档路径：`artifacts/B03/circle-y123-20261218/phase3-download-baseline-tests.patch`
- 大小：54,315 字节；换行 LF；无 BOM；SHA-256 `9A89B163D5324DAD98C4E8924FFD055A78AA8711B88817B76AF48C31A7E81C53`
- 换行说明：补丁内 7 个 CR 字节来自 `tests/integration/b12/907-restart-force.test.mjs` 的既有 CRLF（`.gitattributes` `* -text` 保留原样），其余行均为 LF；非生成噪声，转换为纯 LF 会破坏与基线 blob 的匹配。
- 统计：17 文件，+792 / −57
- 内容边界：仅测试与测试夹具（`tests/unit/download/**`、`tests/integration/download/**`、`tests/integration/b12/**`）。**不含** `src/**`、`dist`、配置、运行库、真实数据、凭据、图片。

---

## 3. 新增与变更测试清单

### 3.1 变更（11 文件）

| # | 文件 | 对应 seq/裁决 | 变更性质 | 当前结果 |
|---|---|---|---|---|
| 1 | `tests/integration/b12/907-deferred-force.test.mjs` | 907 / PF-079 | 夹具修复：补 `upsertFolder`（画师目录行），消除 `invalid_source_path`（相对 HEAD +1 行） | 绿 |
| 2 | `tests/integration/b12/907-restart-force.test.mjs` | 907 / PF-079 | 同上；此前误删的 `artist_name` 插入行已恢复，故相对 HEAD 亦仅 +1 行 | 绿 |
| 3 | `tests/integration/download/1066-response-bound-version-race.test.js` | 1066 / DL-01 + 裁决 #6 | 纠偏：非强制请求在本地已有完整原图时 `local_complete`；改以 `force:true` 覆盖“响应晚于新版”竞态；旧响应断言改为“绑定旧版本行、保留旧 URL” | 绿 |
| 4 | `tests/integration/download/708-preview-overwrite.test.mjs` | 708 / GM-022 + 裁决第 3 项 | 重写：详情选数字档 → 只本地移动、不重下、不覆盖、只留一份；DB 路径同步 | 绿 |
| 5 | `tests/unit/download/1031-infinite-retry-no-pause.test.js` | 1031 / G03 | 纠偏：路由白名单加入 `POST /api/download/stop`，仍断言无整队 pause/cancel | 红（接口缺失） |
| 6 | `tests/unit/download/1070-unfinished-resume.test.js` | 1070 / RUN-04 | 纠偏：路由清单加入 `POST /api/download/stop` | 红（接口缺失） |
| 7 | `tests/unit/download/714-continuous-retry.test.js` | 714 / GM-056 | 纠偏：新增路由面断言（仅单任务停止，无整队暂停/取消） | 红（接口缺失） |
| 8 | `tests/unit/download/737-no-pause-resume-retry.test.js` | 737 / GM-316 | 纠偏：路由清单加入 `POST /api/download/stop`，保留“无整队暂停/取消”断言 | 红（接口缺失） |
| 9 | `tests/unit/download/720-obtained-size-admission.test.js` | 720 / GM-089 + 裁决第 2 项 | 纠偏：删除 1700×770 门槛断言；改为任意合法尺寸（1699×770、160×90）完成；保留非图/动图拒绝、`expected` 同尺寸承诺校验 | 部分红（门槛仍在） |
| 10 | `tests/unit/download/720-reject-release-retry.test.js` | 720/1066 + 裁决第 2 项 | 纠偏：拒绝理由由“尺寸不足”改为“截断/不可解码”，保留清临时文件、释放执行槽、重试语义 | 红（门槛仍在，先命中尺寸拒绝） |
| 11 | `tests/unit/download/_fixture.js` | 共享夹具 | 修复：`cardOf` 透传 `force/tier/angle` 到外层卡片，使强制重下与档位请求按真实分支执行 | 支撑夹具 |

### 3.2 新增（6 文件）

| # | 文件 | 对应 seq/裁决 | 用例数 | 当前结果 |
|---|---|---|---|---|
| 12 | `tests/unit/download/1031-single-task-stop.test.js` | 1031 / G03 + 裁决第 4 项 | 3 | 3 红（接口缺失） |
| 13 | `tests/unit/download/1031-stop-button-ui.test.mjs` | 1031 + 裁决第 4 项 | 2 | 2 红（无停止按钮） |
| 14 | `tests/integration/download/708-local-placement-move.test.mjs` | 708 + 裁决第 3 项 | 4 | 4 绿 |
| 15 | `tests/integration/download/708-local-placement-rollback.test.mjs` | 708 + 裁决第 3 项 | 3 | 3 绿 |
| 16 | `tests/integration/download/708-force-overwrite-root.test.mjs` | 708 / GM-022 | 2 | 2 绿 |
| 17 | `tests/unit/download/708-card-file.test.mjs` | 708 / 裁决第 6 项 | 4 | 4 绿 |

### 3.3 逐项设计要点

- **单任务停止（裁决第 4 项）**：断言真实行为——存在 `POST /api/download/stop`；停止在途任务立即置 `aborted`、清 `.part-` 临时文件、保留原有完整图片、迟到传输结果不改终态；停止等待任务不启动且不影响运行中任务；停止失败重试任务后不再自动重试；面板每个在办任务一个停止按钮，点击只提交该任务 `id`；历史项不带停止按钮，且不恢复整队暂停/取消。
- **取消尺寸门槛（裁决第 2 项）**：1699×770 与 160×90 合法静态图均完成且原字节落盘；非图字节仍失败重试、换合法图后完成；动图仍排除；`expected` 同尺寸承诺不符仍拒绝；流式截断字节拒绝后清临时文件、释放执行槽、按既有语义重试成功。
- **数字档移动（裁决第 3 项）**：画师根目录点 5 → 移到 `5/`，`.rot`/`.mpkg` 随行、旧位置不残留、同目录其他文件不动、DB 路径同步、不新建下载任务；`old` 内点 3 → 也移动；根与数字目录同内容副本点 4 → 合并为一份；已在目标档位 → 原样返回；`.mpkg` 内容冲突 / 目标被同名文件占用 / 文件已移动后 DB 转移失败 → 全部回滚且不留临时文件。
- **直接下载与覆盖（708）**：强制重下原位覆盖画师根目录原图、忽略请求体 `relPath`、不建第二份；非强制直接下载落在画师目录根、无数字档子目录。
- **`fileBelongsToCard`（裁决第 6 项）**：版本行 id 优先；跨站同号不互相认领；Pixiv 按页码边界；无版本行且文件名不可解析不认领。
- **907/1066 夹具修复**：补 `artist_folder` 行后，429 排队保留人工 `force`、重启恢复建新任务、响应晚于新版准入仍绑新版等既有语义恢复可执行。

### 3.4 与派单措辞的冲突及处理（重要）

派单正文写“old 直接重下不迁移”，但**最新裁决已覆盖该旧表述**：

- `pending-user-requirements-20261219.md` 第 53 行与阶段清单第 80 行：已有图（含根、数字目录、`old`）点 2/3/4/5 **移动**，只留一份。
- `dispatch-astra-circle-split.md` C 段（2026-12-18 22:10 追加）：“`old` 内的也移动；不重新下载，最终只保留一张图”。
- `report-circle-and-download-grill.md` §1.2 明确记录：该裁定**覆盖**同会话此前“`old` 重新下载、不移动”的表述。

本单按**最新裁决**编写 `old` 移动用例（`708-local-placement-move.test.mjs` 第 2 例），**未**编造“old 重下”红态。派单中该句属旧口径残留，已在报告中登记，不据其改测试。

---

## 4. 执行命令（隔离副本，代理已清空）

环境注意：shell 默认带 `http_proxy/https_proxy=127.0.0.1:7897`，会劫持测试内假 `fetchImpl`。所有执行前先清空代理：

```powershell
$env:http_proxy=''; $env:https_proxy=''; $env:HTTP_PROXY=''; $env:HTTPS_PROXY=''; $env:all_proxy=''; $env:ALL_PROXY=''
```

```powershell
cd "D:\program files\tools\r275-b03-phase3-iso-29655"

# 归档集合集中复验（17 文件）
node --test --test-concurrency=1 `
  tests/integration/b12/907-deferred-force.test.mjs `
  tests/integration/b12/907-restart-force.test.mjs `
  tests/integration/download/1066-response-bound-version-race.test.js `
  tests/integration/download/708-preview-overwrite.test.mjs `
  tests/integration/download/708-force-overwrite-root.test.mjs `
  tests/integration/download/708-local-placement-move.test.mjs `
  tests/integration/download/708-local-placement-rollback.test.mjs `
  tests/unit/download/1031-infinite-retry-no-pause.test.js `
  tests/unit/download/1031-single-task-stop.test.js `
  tests/unit/download/1031-stop-button-ui.test.mjs `
  tests/unit/download/1070-unfinished-resume.test.js `
  tests/unit/download/708-card-file.test.mjs `
  tests/unit/download/714-continuous-retry.test.js `
  tests/unit/download/720-obtained-size-admission.test.js `
  tests/unit/download/720-reject-release-retry.test.js `
  tests/unit/download/737-no-pause-resume-retry.test.js `
  tests/unit/download/_fixture.js

# 下载域全量（122 文件）
$files = Get-ChildItem tests/unit/download,tests/integration/download -File -Recurse |
  Where-Object { $_.Name -match '\.test\.(js|mjs)$' } | ForEach-Object FullName
node --test --test-concurrency=1 @files
```

---

## 5. 实际红绿输出（摘要）

### 5.1 归档集合集中复验：34 例，21 绿 / 13 红

```
ℹ tests 34
ℹ pass 21
ℹ fail 13
```

红项（13）：

```
✖ 1031 失败无限自动重试，成功后不重下，且无暂停取消入口
✖ 1031 停止在途流式任务：立即终止、清临时文件、保留原图，其他任务继续完成
✖ 1031 停止等待中的任务：不启动，且不影响正在执行的任务
✖ 1031 停止失败重试中的任务：不再自动重试，其他任务不受影响
✖ 1031 面板为在办任务渲染单任务停止按钮，点击只提交该任务 id
✖ 1031 停止按钮不重启整队暂停/取消入口，历史项不带停止按钮
✖ 1070 未完成与失败任务重启后恢复，已完成不重下，且无暂停取消入口
✖ 714 失败自动重试且无暂停/取消公开面
✖ 720 任意合法静态尺寸完成并原字节落盘（1699x770）
✖ 720 小尺寸合法静态图完成并原字节落盘（160x90）
✖ 720 非图字节仍拒绝：不落盘并走任务重试，换合法图后完成
✖ 720 流式尺寸拒绝：清临时文件、释放执行槽、按既有语义重试
✖ 737 无暂停取消入口；重启恢复未完成任务；失败自动重试；已完成不重下
```

### 5.2 绿组证据（21 例；907 两个文件同名用例各 1 例，故下方只列一行）

```
✔ 907 首次 429 排队保留人工 force，恢复后仍建新任务且原图不变
✔ 1066 选源响应晚于新版准入时，响应携带的新尺寸仍绑定新版任务
✔ 1066 响应仍指向旧原图时，旧版在盘按本地完成跳过
✔ 708 直接强制重下原位覆盖画师根目录原图，忽略请求体 relPath，不建第二份
✔ 708 直接下载（非强制）目标为画师目录根，无数字档子目录
✔ 708 local-placement 画师根目录已有图点 5：移动到 5 目录，.rot/.mpkg 随行，DB 同步
✔ 708 local-placement old 内已有图点 3：old 也移动，不重下不产生第二份
✔ 708 local-placement 根目录与数字目录存在相同内容副本：点 4 合并为一份
✔ 708 local-placement 已在目标档位：原样返回，不产生临时文件或二次移动
✔ 708 local-placement 回滚：重复副本 .mpkg 内容冲突时图片、包与 DB 全部还原
✔ 708 local-placement 回滚：目标档位被同名文件占用时拒绝且原图与 DB 不变
✔ 708 local-placement 回滚：文件已移动后 DB 转移失败同样整次还原
✔ 708 详情选数字档移动已有原图到该档目录，不重下、不覆盖、只留一份
✔ 708 card-file 版本行 id 命中即属于本卡，不看文件名
✔ 708 card-file 跨站同号不互相认领
✔ 708 card-file Pixiv 按页码边界认领，不把同作品其他页当作本卡
✔ 708 card-file 无版本行且文件名不可解析时不认领
✔ 720 动图仍排除：GIF 多帧不当作正式原图完成
✔ 720 同尺寸小版承诺不符仍拒绝（expected 校验保留）
✔ tests\unit\download\_fixture.js（共享夹具自身可加载，217ms）
```

### 5.3 红态根因（两类真实产品缺口）

**缺口 A：无单任务停止接口/UI（裁决第 4 项未实现）**

```
AssertionError [ERR_ASSERTION]: 存在单任务停止入口 POST /api/download/stop
actual: [ 'POST /api/download/request', 'GET /api/download/panel', 'GET /api/download/history' ]
expected: [ 'POST /api/download/request', 'POST /api/download/stop', 'GET /api/download/panel', 'GET /api/download/history' ]
```

```
AssertionError [ERR_ASSERTION]: 每个在办任务各有一个停止按钮
0 !== 2
at tests/unit/download/1031-stop-button-ui.test.mjs:43
```

定位：`src/server/download/routes.js:5-27` 仅三条路由；`src/server/download/runner.js:101` `run()` 无取消信号；`src/server/download/transfer.js:28,70` `getStream` 未接收任务级 `signal`；`src/web/waterfall/DownloadPanel.vue:19-23` 无停止按钮。仓储亦无按 task id 置终态方法。

**缺口 B：1700×770 固定尺寸门槛仍在（裁决第 2 项未实现）**

```
AssertionError [ERR_ASSERTION]: 任务 1 等待 10010ms 未到 completed：
  status=failed attempts=1 last_error=download_size_rejected_1699x770
actual: 'failed'  expected: 'completed'
```

```
last_error=download_size_rejected_160x90
```

定位：`src/server/download/size-admission.js:15-18` `assertDimensions` 硬判 `width < 1700 || height < 770`。非图/动图/`expected` 断言在门槛删除后应自然转绿（其中动图与 `expected` 两例当前已绿）。

### 5.4 下载域全量回归：245 例，232 绿 / 13 红

```
ℹ tests 245
ℹ pass 232
ℹ fail 13
```

13 红与 §5.1 完全一致，无新增回归；`tests/unit/download/_fixture.js` 夹具改动未破坏其余 219 例既有行为。

### 5.5 关联既有绿组（未改动文件，回归确认）

- `tests/integration/b03/479-society-archive.test.mjs`：7/7 绿（纯社团作品归档目录语义未受移动改动影响）。
- `tests/integration/identity/472-coop-waterfall.test.mjs`：14/14 绿（合作作品首位个人作者、社团视图、`tier` 2/3/4/5 同目录）。
- `tests/integration/download/708-*` 系列（新+改）：14/14 绿。

### 5.6 文件体积（20 KB 门禁自查）

17 个文件均 < 20,000 字节，最大 `1031-single-task-stop.test.js` 7,342 字节。

---

## 6. 缺测与依赖

### 6.1 依赖（阶段启用前须先具备）

- **产品缺口 A/B 需先整改**，红态才会转绿：
  - 停止：`routes.js` 增 `POST /api/download/stop`；`runner/transfer` 注入任务级 `AbortSignal`；仓储增按 task id 置 `aborted` 的终态迁移；`DownloadPanel.vue` 增每项停止按钮。
  - 尺寸：`size-admission.js:15-18` 删除 `1700/770` 常量，保留 `expected` 同尺寸校验。
- **未跟踪实现**：`src/server/download/local-placement.js`、`src/server/waterfall/card-file.js` 必须先在目标工作树存在（见 §1.2），否则 14 个绿例变红。
- **命名裁决未覆盖**：`report-group-phase3-classified-filename-research.md` 指出 Y 名应去 `general`、各站保留站点名、G/R34/S 需专用前缀；本单**未新增**命名用例（现有 `1030` 命名用例仍绿），归档用例启用前须按该裁决重核命名断言。

### 6.2 已知测试构造边界

- 停停止在途用例用内联同步 `testSink` 桩，避免真实 `WriteStream` 异步 error 泄漏；真实流式路径由既有 `1066-*` 绿例覆盖。
- 720 红例各等待约 10s 到 `failed`，属产品拒绝后真实重试语义，非测试超时缺陷。
- 夹具 `cardOf` 透传 `force/tier/angle` 是为让 `service.requestCard` 走真实强制/档位分支，属必要夹具修正，非放宽断言。

---

## 7. 五项最高要求自查（本单测试交付面）

| 项 | 本单落实 |
|---|---|
| 1 功能完整 | 每条裁决有可运行用例与红/绿实际输出（§4/§5）；绿例证明移动/覆盖/归属/429/版本竞态；红例精确对应两个未实现缺口，无空状态 |
| 2 模块化 | 测试按下载域分层（`unit/download`、`integration/download`、`integration/b12`）；`708-card-file` 直接测纯函数、脱离 UI；无新增全局可变状态、无 `extends`；17 文件均 < 20 KB |
| 3 禁止补丁套补丁 | 移动只测既有 `local-placement.js` 单一权威实现；归属只测 `fileBelongsToCard`；未在测试里另造旁路 |
| 4 禁止给不存在的东西加判定 | 停止/尺寸用例表达真实用户预期并标注缺口；未写不可达分支；`old` 移动按最新裁决而非旧派单措辞 |
| 5 良好修改空间 | 夹具修正集中一处（`_fixture.js` 3 行）；旧测试只改断言/路由清单，未牵动产品结构 |

---

## 8. 补丁应用与一致性验证（已实测）

1. 从共享 HEAD `7562eb7` 新建干净 worktree（`git worktree add --detach`）。
2. `git apply --check` → 退出码 `0`；`git apply` → 退出码 `0`，17 文件全部应用。
3. 应用后 17 个文件与隔离副本实际执行过的文件 **SHA-256 逐一相同（17/17 SAME）**。
4. 隔离副本反向 `git apply --check -R` → 退出码 `0`。
5. 校验后已移除临时 worktree；共享工作树除两份产物外无新增改动，补丁**从未**应用到共享工作树。

---

## 9. 后续启用/重验方式

阶段到达（第三阶段进入施工/验收）时：

```powershell
# 1) 确认未跟踪实现存在
Test-Path src/server/download/local-placement.js
Test-Path src/server/waterfall/card-file.js

# 2) 基线漂移检查（如已漂移，先按当前内容 rebase 补丁）
git apply --check artifacts/B03/circle-y123-20261218/phase3-download-baseline-tests.patch

# 3) 应用（仅测试与夹具）
git apply artifacts/B03/circle-y123-20261218/phase3-download-baseline-tests.patch

# 4) 清代理后复跑 §4 命令；整改前 13 红应维持，整改后转绿
```

- 当前其他阶段在途，真实接口（停止路由、尺寸门槛、命名）将变化；启用时须重跑 §4 核对，必要时调整测试后**按轮新增**归档，不覆盖本报告。
- 本补丁**仅归档**：禁止应用到共享工作树、禁止产品整改、禁止提交/发布/全仓门禁；以上由主控在获授权后按阶段流程执行。

---

## 10. 产物清单

| 产物 | 路径 | 说明 |
|---|---|---|
| 基准测试补丁 | `artifacts/B03/circle-y123-20261218/phase3-download-baseline-tests.patch` | 17 文件 +792/−57，SHA-256 `9A89B163…1C53` |
| 本报告 | `artifacts/B03/circle-y123-20261218/report-group-phase3-download-baseline-archive.md` | 归档说明与红绿证据 |