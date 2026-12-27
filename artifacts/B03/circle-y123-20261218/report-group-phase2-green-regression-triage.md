# R275 第二阶段绿态新增 4 失败分诊及测试纠偏报告

- 日期：2026-12-19
- 额度模式：节省额度链（默认）
- 派单：`artifacts/B03/circle-y123-20261218/dispatch-group-phase2-green-regression-triage.md`
- 范围：第二阶段独立绿态报告后新暴露的 4 个失败；仅允许修改 `tests/integration/b12/946-success-window-original-port.test.mjs`、`tests/integration/image/80-static-formats-chain.test.js` 两个测试文件及本报告/证据目录。
- 结论：**4 个失败全部为测试夹具/断言过时，未发现产品真缺陷，未发现需用户新裁决的业务歧义。** 946 三例与 80 一例已按既有裁决纠偏；隔离副本 946 4/4、80 8/8 绿；工作树定向复验 12/12 绿；640 相邻 22/22、801 相邻 3/3 绿。未改产品、其他测试、配置、生产数据或 `dist`；未运行全量、构建、实机；未提交。

## 0. 基线与只读边界

- 工作树：`main...origin/main [ahead 1]`，HEAD `d3ab260`；工作树含并行任务大量未提交/未跟踪内容，本单只碰上述两个测试文件及本证据目录。
- 隔离当前副本：`D:\tmp\r275-phase2-gates-green-20261219-162825\repo`（产品与本轮改动所在；无重跑全量）。
- 隔离红基线副本：`D:\tmp\r275-phase2-gates-red-20261219-151408\repo`（纠偏前测试文件）。
- 纠偏前工作树两个测试文件与红基线 SHA-256 完全一致；纠偏后与绿副本 SHA-256 完全一致（见 `phase2-green-regression-triage/hashes.txt`）。
- 产品文件 `src/server/download/card-resolver.js`、`src/server/download/domain.js`、`src/server/image/format.js` 在工作树与隔离副本 SHA-256 完全一致。故下列红/绿结果针对同一产品代码，纠偏只改变测试。
- 只读：共享产品、其他测试、配置、生产数据、`dist`；未读取或输出账号凭据、Cookie。

## 1. 失败事实与原始红

前序绿单：225 文件 995 例，990 通过、4 失败、1 凭据环境 skip（`504-gallery-verification`，缺 X 凭据）。两个新增失败文件在更早基线全绿；当前失败可用独立单文件稳定复现。

### 1.1 946（3 失败）

命令（隔离当前副本、纠偏前）：

```powershell
node --test --test-concurrency=1 tests/integration/b12/946-success-window-original-port.test.mjs
```

实际：exit 1，`tests 3 / pass 0 / fail 3`。原始日志 `phase2-green-regression-triage/raw-red-946.stdout.log`，结果 `raw-red-946.result.json`。

| 用例（纠偏前行） | 失败断言（纠偏前行） | 预期 | 实际 |
|---|---:|---|---|
| `946 陈旧成功不构成同批证据...`（`:159`） | `:167` | `status = failed_temporary` | `available` |
| `946 同时段成功允许确认...`（`:172`） | `:177` | 拒绝 `card_source_unavailable` | 未拒绝，立即返回 |
| `946 原口始终置首...`（`:187`） | `:197` | `pages = [{port:7912}]` | `pages = []` |

三例都在进入成功窗口/探测逻辑之前就拿到 `{deferred:true}`，状态、探测、HTTP wire 全部未变化。

### 1.2 80（1 失败）

命令（隔离当前副本、纠偏前）：

```powershell
node --test --test-concurrency=1 tests/integration/image/80-static-formats-chain.test.js
```

实际：exit 1，`tests 8 / pass 7 / fail 1`。原始日志 `raw-red-80.stdout.log`，结果 `raw-red-80.result.json`。

- 失败用例：`80 图像准入分类与解码结果各只有一处表示`（纠偏前 `:369`）。
- 失败断言：`:372` `缓冲入口消费同一分类`，旧正则 `/classifyImageSource\(bufferSource\(buf\)\)/` 不匹配。
- 实际源码已为 `classifyImageSource(bufferSource(buf), full)`；这是 801 截断完整性修复后的真实契约，不是产品退化为两套分类。

## 2. 946 分诊

### 2.1 用户实际场景与规则

- 用户场景：桌面启动后数据库完整性检查（`quick_check`）或导入/保存闸门尚未放行时，用户点击下载 P 作品；页面应立即可读可操作，点击应立即受理并显示待处理，不得提前建单/写盘/冒充完成；放行后按归属和来源状态机执行。
- 相关规则原文：
  - `PF-118`（seq 946）：P 作品结构性无法处理时区分永久证据与暂时失败，恢复后取消失败标记；避免把临时失败误判为作品不存在；refs `GM-076/GM-280; GM-324—GM-329`。
  - `GM-076`（seq 598）Q76-C：Pixiv 暂时连接失败、尚未确认下架时，封面/预览可临时用低优先来源；**正式下载必须等待 P 恢复并按既定规则重试**，只有可靠确认永久删除才按 P＞Y＞D 用备选。
  - `GM-280`（seq 729）：重开软件保留成功文件并自动继续原未完成任务。
  - `GM-324—GM-329`（seq 636–639）：同画师同轮/历史重扫/相似度完成的批次与部分成功发布规则；同批成功证据不得用陈旧成功冒充。
  - 维护台账第 16 项（2026-12-19 用户裁决）：检查期间**立即接受并展示待处理任务，检查通过且归属确定后自动执行；检查失败明确提示，不将暂缓冒充完成**。

### 2.2 产品实际调用路径

- `src/server/main.js:242`：`awaitingCheck = Boolean(verified)`；`:268` 组装 `isImportPending: () => awaitingCheck || migration.isSaveHeld()`；`:452` 检查通过后 `awaitingCheck = false`。
- `src/server/wiring/download-domain.js:124` 将该闸门注入下载域；`src/server/download/domain.js:74` 以 `saveHeld: isImportPending` 注入 `createCardResolver`。
- `src/server/download/card-resolver.js:139`：`if (saveHeld?.()) return { deferred: true };`。该行在 `creditOwner`（`:141`，画师归属）和 `choiceOf`（`:167`，来源取件/原图选择）之前。因此闸门关闭时**整个解析推迟**，不是“只等写盘”；不会发来源请求、不会探测、不会改来源状态、不会占用端口。
- 闸门放行后：`:140` 过滤可用来源 → `:141` 归属 → `:148` 本地存在判断 → `:167` 来源取件/确认；即“检查通过且归属确定后自动执行”，原图请求不会发生在归属校验之前。
- 延迟受理：`src/server/download/service.js:281` 的 `requestCard` 先同步递增意图并立即返回 receipt；`card-resolver` 返回 `{deferred:true}` 时 `service.js:264` 走 `holdClick`，`deferred-request.js:55-58` 写持久等待行并返回 `{accepted:true, created:false, reason:'source_deferred'}`。

### 2.3 为什么这是测试夹具问题

- 纠偏前 harness 在 `:123` 写死 `isImportPending: () => true`，等于把闸门永久关闭。`card-resolver.js:139` 立刻返回 `{deferred:true}`，三个用例考察的“同批成功窗口、陈旧成功、原口置首”根本没有执行。
- 三例失败的实际值（`available`、未拒绝、`pages=[]`）正好是“整个解析被闸门挡住”的预期表现，不是状态机错误。
- 真实产品没有永久阻塞：
  - `awaitingCheck` 只在完整性检查未完成时为 true，`main.js:452` 放行；`startup-jobs.js:72` 的 `download.start()` 调用 `domain.js:154` 的 `deferred.resume()`，把等待行重新挂起。
  - 导入/保存闸门 `migration.isSaveHeld()` 只覆盖导入队列与迁移 gate；`src/server/import/queue.js:9` 的 `isImportPending` 仅对 `queued/running` 为 true，`:64-66` 在完成/失败/取消后 `finally resume()`；`import-domain.js:39-42` 调 `resume()` 并唤醒各 saver；`domain.js:139-145` 的 `registerImportActivity.resume()` 执行 `runner.wake(); deferred.resume()`；`deferred-request.js:60-62` 以 0 延迟重挂全部持久等待行。
  - 端口：`deferred-request.js:21` 在 `isImportPending()` 为 true 时直接 return；`:55-58` 的 `hold` 只写等待行，不做 `pool.acquire`。等待项不占端口、不形成“有排队但不发起”的假限流；恢复由上述 `resume` 路径完成。

### 2.4 语义说明：整个解析推迟 vs 仅写盘等待

当前实现是**整个解析推迟**。这比“仅写盘等待”更严格，但满足第 16 项裁决的“立即受理/展示待处理，检查通过且归属确定后执行”；裁决没有要求在检查期间提前做来源请求或归属校验。640 相邻用例已证明：检查期间读、设置写入、事件、瀑布流、封面、翻页均可用；下载请求返回 `source_deferred` 并在面板显示 `waiting`；放行后才写原图，且“归属已知”也必须等闸门放行。若未来用户要求“检查期间先解析来源/归属、只把写盘压到放行后”，那是新的产品行为与测试，需要新裁决；本轮不据此改产品。

### 2.5 测试纠偏

`tests/integration/b12/946-success-window-original-port.test.mjs`：

- harness 增加 `holdAdmission = false` 选项；`isImportPending` 改为 `() => holdAdmission || retryPaused`（`:131`）。
- `retryPaused` 是测试局部状态（`:83`），在首次 `fetchIllustPages` 开始时置 true（`:103`）：首次解析完整执行后，暂停与本用例无关的 3 秒自动重试，避免等待行在断言期间再次改状态。它不改变首次准入、成功窗口、探测口序，也不改变任何产品代码。
- 新增负例（`:167-177`）：`holdAdmission: true` 时，结果为 `source_deferred`（`holdClick` 契约同时保证 `accepted:true, created:false`；精确对象由 640 相邻用例覆盖），来源状态仍为 `available`，`pages/probes/wire` 全空；即挂起时不得发来源请求、不得探测、不得改状态、不得建任务。
- 原有三例及三组断言完整保留：陈旧成功仍要求 `failed_temporary` 且无探测；同批成功仍要求多口一致后 `unavailable_confirmed`；原口仍要求先回初查获授口、命中后不再访问备用口。

### 2.6 红绿结果

| 阶段 | 位置 | 命令 | 结果 |
|---|---|---|---|
| 原始红 | 隔离当前副本，纠偏前 | `node --test --test-concurrency=1 tests/integration/b12/946-success-window-original-port.test.mjs` | exit 1；3 tests / 0 pass / 3 fail |
| 隔离绿 | 隔离当前副本，纠偏后 | 同上 | exit 0；4 tests / 4 pass / 0 fail |
| 工作树绿 | `D:\program files\tools\codeg-YDP`，纠偏后 | 同上（与 80 合并，`R275_DATA_DIR` 独立、`R275_PORT=0`） | exit 0；12 tests / 12 pass / 0 fail（946 4 + 80 8） |
| 640 相邻 | 隔离当前副本 | `node --test --test-concurrency=1 tests/integration/library/640-fast-start.test.mjs tests/integration/library/640-startup-library-scan.test.mjs` | exit 0；22 tests / 22 pass / 0 fail，含两例 quick_check 闸门 |

## 3. 80 分诊

### 3.1 用户实际场景与规则

- 场景：下载/预览 JPEG、PNG、静态 WebP、静态 AVIF、静态 JXL；原字节与原扩展名保存，格式分类、解码、高清预览、封面/缩略图、相似度形成完整链；截断/不完整图片必须拒绝，不能把截断字节当成合法原图。
- 规则：`G-CAND-86`（seq 80，choice A）覆盖正式支持的常见静态格式（含 JXL）；保留 GM-066 原图不擅转码、GM-067 排除动画 GIF/动态 WebP/ugoira/动画 AVIF、GM-089 尺寸准入；新增来源须先做格式能力验证。801 截断完整性规则要求正式完整读取时对不完整 PNG 判失败。

### 3.2 产品实际实现

- `src/server/image/format.js:361`：唯一 `classifyImageSource(src, full)`。
- `:374`：缓冲入口 `classifyImageSource(bufferSource(buf), full)`（正式下载/完整校验传 `full`）。
- `:437`：文件入口 `withFileSource(filePath, src => classifyImageSource(src, true))`（完整文件读取固定 `true`）。
- `:214`：`full` 时 PNG 未走到完整 `IEND` 抛 `download_integrity_rejected`；801 相邻用例已验证截断拒绝、完整放行、并发不串扰。
- 既有 80 测试的“唯一格式权威收敛”仍通过：preview/download/restore/cover/similarity 均从 `format.js` 取分类，不保留第二套嗅探/动图判定。

### 3.3 为什么这是测试断言过时

- 旧断言 `:372` 要求缓冲调用**没有**第二个参数；801 修复后真实调用是 `classifyImageSource(bufferSource(buf), full)`。旧正则把“传入完整读取意图”误判为“另起分类”。
- 旧断言 `:373` 要求 `withFileSource(filePath, classifyImageSource)`；801 修复后文件入口用 `src => classifyImageSource(src, true)` 固定完整读取。两者仍是同一个分类函数，只是入口形状变化。
- 因而失败是断言未跟上已裁决的 801 契约，不是产品出现第二套分类。

### 3.4 测试纠偏

`tests/integration/image/80-static-formats-chain.test.js:369-381`：

- 保留“`function classifyImageSource` 只有一处”的唯一实现断言（`:371`）。
- 缓冲入口改为断言同一分类并传 `full`（`:373`）。
- 文件入口改为断言 `withFileSource(filePath, src => classifyImageSource(src, true))`（`:374-377`）。
- 保留 `classifySource` 不得另定义的负例（`:379`），以及原有五格式嗅探、APNG/动画 JXL 排除、原字节/扩展名保存、HTTP 预览/封面/相似度负例。没有把断言弱化为无意义文本匹配。

### 3.5 红绿结果

| 阶段 | 位置 | 命令 | 结果 |
|---|---|---|---|
| 原始红 | 隔离当前副本，纠偏前 | `node --test --test-concurrency=1 tests/integration/image/80-static-formats-chain.test.js` | exit 1；8 tests / 7 pass / 1 fail（`:372`） |
| 隔离绿 | 隔离当前副本，纠偏后 | 同上 | exit 0；8 tests / 8 pass / 0 fail |
| 工作树绿 | 工作树，纠偏后 | 与 946 合并 | exit 0；12/12（见 2.6） |
| 801 相邻 | 隔离当前副本 | `node --test --test-concurrency=1 tests/integration/restore/801-pending-terminal-no-retry.test.js` | exit 0；3 tests / 3 pass / 0 fail |

## 4. 测试改动的五项独立核查

1. **功能完整**：4 个失败逐项有原始红、纠偏后绿、工作树绿；946 原有三例及断言全部保留，另增挂起负例；80 原有格式/字节/动图/预览/封面/相似度负例全部保留；640/801 相邻用例独立复验绿。未丢 seq、条件、禁止事项或例外。
2. **模块化**：
   - 946 只经既有 `isImportPending` 注入缝（`domain.js:74` → `card-resolver.js:139`）模拟闸门，未深引用产品内部路径或读写内部字段；新增状态只在测试 harness 闭包内，不是产品模块级可变状态。
   - 80 断言既有单一权威 `format.js:361` 及其两个入口，没有引入第二分类器、`extends` 或新公开面。
   - 两文件大小：946 `8064 B`，80 `19596 B`，均低于 20 KB。
3. **禁止补丁套补丁**：未改任何产品规则；没有覆写、旁路、兼容层或后置迁移；只更新两处已明确过时的测试契约。
4. **禁止不存在判定**：新增负例断言的是 `holdClick` 真实返回对象与真实空调用面；80 断言的是真实存在的 `classifyImageSource(...full)` 与文件入口，不是不可达分支或“以后可能”的回退。
5. **修改空间**：共 2 文件、29 行新增/4 行删除（946 22/2；80 7/2），无重复事实；80 的改动局限在原测试的两个正则，946 的改动局限在 harness 选项、重试暂停与一个负例。

补充：`git diff --check` 对两个测试文件 exit 0；两文件均无空白错误。80 文件接近 20 KB 上限（19596 B），但本轮只增加 236 B，未超限。

## 5. 测试缺口登记（不在本轮扩展）

以下仅登记事实与后续归属，不新增产品/测试改动，不扩展本轮整改范围。

### 5.1 473 合作作品主作者归属（B03-01 / 第二阶段 02-04）

- 现有覆盖：
  - `tests/integration/b03/473-main-author-view.test.mjs`：可信主作者只归主作者个人视图、其他参与者只出参与关联卡；主作者与参与者同时勾选只出一张；主作者未定时不指定、不出关联；无归属事实仍按发布行画师出料。
  - `tests/integration/attribution/473-owner-proof.test.mjs`：参与者记录不足以确认主作者，须追加真实证据；读面只给独立身份事项附加平台账号，作品不映射。
- 缺测：**主作者证据在首次发布后发生变化**（待核→确认、主作者改判、参与关系新增/撤销）时，受影响画师视图是否统一刷新、作品是否从旧主作者视图移入新主作者视图、其他参与者是否只保留关联入口、是否不产生重复卡/重复原图/错误通知；以及多画师勾选下的排序/刷新稳定性。
- 阶段归档：未发现 473 的后续阶段测试补丁；属 B03-01/第二阶段 02-04 合作归属的后续补测，不应推到未定义的“以后”。

### 5.2 1068 多画师全流重排/刷新（B05-08 / 瀑布流后续）

- 现有覆盖（8 文件）：
  - `tests/unit/similarity/1068-cross-artist-reorder.test.js`（跨画师实际重排 true）；
  - `tests/unit/similarity/1068-scope-cluster-projection.test.js`（无换序不误报、其他画师簇保留）；
  - `tests/integration/similarity/1068-domain-scope-projection.test.js`（生产装配、其他画师簇保留）；
  - `tests/unit/similarity/1068-partial-not-complete.test.js`（部分成功不得宣称整轮完成）；
  - `tests/unit/waterfall/1068-merge-notify.test.js`（重排与完成合并一条通知；无重排只完成通知）；
  - `tests/unit/waterfall/1068-out-of-scope.test.js`（无关画师完成不消费）；
  - `tests/unit/web/1068-selection-wiring.test.js`（活勾选范围、补取每轮一次）；
  - `tests/e2e/waterfall/1068-keep-position.spec.js`（普通后台刷新保位）。
- 缺测：**多画师同时/相继完成整轮相似度时的刷新隔离**——只对真正完成的画师做全流重排与通知，其他已勾选画师的视图/滚动位置不被误重排；多画师同轮的主卡优先与读取次数对照；归属变化后的刷新。现有测试覆盖单轮跨画师比较与投影，但未形成“多画师并发/连续完成 + 客户端刷新 + 通知只一次”的完整场景。
- 阶段归档：未发现 1068 的后续阶段测试补丁；属 `ledger/SCHEDULE.md` B05-08 瀑布流侧领域登记的后续补测，应在对应瀑布流/相似度阶段启用前补齐。

### 5.3 站口并发/优先级

- 现有覆盖：
  - `tests/integration/platform/239-site-isolation.test.mjs`：G/R34 共享 7897 分别计槽/冷却；同站独占出口、Twitter 与 P 可复用同 IP。
  - `tests/integration/platform/212-shared-image-routing.test.mjs`：共享物理配额、Y lane、429 Retry-After、超时降级、P 原图观测归 image 不归 Ajax。
  - `tests/integration/crawl/221-multi-port-concurrency.test.mjs`：P 多口 catalog/detail、下载、封面、冷却、端口增删等。
  - `tests/integration/cover/746-visible-priority-and-pool-tier.test.js`、`747-selected-covers.test.mjs`：visible/imminent/rest 与勾选封面优先。
- 缺测（前序绿报告 §7.2 已登记，本轮复核仍成立）：
  - **勾选画师真实业务请求 vs 详情/预取竞争**：同口同站时，已勾选画师的建表/抓取/封面/下载是否优先于非勾选详情与预取，且不互相阻塞。
  - **缓存命中 vs 真实发送对照**：封面/预览缓存命中是否不占发送槽、不计入限流发起数；未命中才真实发送，且失败/冷却时不误记命中。
  - 同口异站的更广组合（G/R34 已有 239；其他站口组合未形成完整对照）。
- 阶段归档：
  - `artifacts/B03/circle-y123-20261218/phase6-performance-baseline-tests.patch` **已有部分归档**：3 例共享端口调度（R34 全站 1000 ms 共享起始时钟、G 每口 300 ms 独立口窗、G+R34 共口不互阻），以及 6 例 quick_check 检查期点击（3 服务层 + 3 浏览器层）。补丁仅归档、未应用到共享树、未启用。
  - 该归档**不覆盖**勾选 vs 详情/预取竞争、缓存命中 vs 真实发送；这些仍需在第六阶段性能/站口后续补测。640/946 的检查期契约已由 640 相邻集成用例与本轮 946 负例覆盖；phase6 浏览器层检查期用例启用后可补强实机证据。

## 6. 未执行与边界

- 未运行全量 `node --test`、未跑四校验器、未构建、未实机、未启动/重启生产服务、未改共享 `dist`。
- 未修改产品代码、其他测试、配置、生产数据、账号/凭据/Cookie。
- 未提交、未推送、未清理并行任务的未提交内容。
- 未派子代理；未使用 Astra（本轮无真产品缺陷需要授权整改）。

## 7. 证据清单

目录：`artifacts/B03/circle-y123-20261218/phase2-green-regression-triage/`

| 文件 | 内容 |
|---|---|
| `raw-red-946.stdout.log` / `raw-red-946.result.json` | 纠偏前 946 原始红：exit 1，3 失败 |
| `raw-red-80.stdout.log` / `raw-red-80.result.json` | 纠偏前 80 原始红：exit 1，7/8 |
| `green-946.stdout.log` / `green-946.result.json` | 隔离副本纠偏后 946：exit 0，4/4 |
| `green-80.stdout.log` / `green-80.result.json` | 隔离副本纠偏后 80：exit 0，8/8 |
| `green-adjacent-640.stdout.log` / `green-adjacent-640.result.json` | 640 相邻：exit 0，22/22 |
| `green-adjacent-801.stdout.log` / `green-adjacent-801.result.json` | 801 相邻：exit 0，3/3 |
| `workspace-green-targeted.stdout.log` / `workspace-green-targeted.result.json` | 工作树纠偏后 946+80 合并：exit 0，12/12 |
| `test-correction.diff` | 从红基线到工作树的真实测试 diff（946 22/2；80 7/2） |
| `hashes.txt` | 产品/测试文件 SHA-256 与大小对照 |
| `summary.json` | 机器可读结果、分类、缺口与边界 |

**最终判据**：946 三例与 80 一例均可归因为测试夹具/断言过时；纠偏保留原测试意义与负例，隔离副本与工作树均复验绿；未发现产品真缺陷，未发现需 Astra 整改的对象，也未发现需要用户新裁决的业务歧义。主控可按节省额度链流程决定定向结果。
