SCOPED_REVIEW: FAIL

# B10 M3 设置候选 · r3 增量复审

F04 闭合。F02、F03 根因第三轮未闭合，均触发熔断。

## 范围与候选

B10 seq 84、1079。复核 F02、F03、F04、本轮 Diff 与直接消费方。派单指纹 `FILE=1218 BYTES=86749 SHA=f1948122e57c6c40f6ebfab12b0013bdb0bf2baa1b4608689aad7d06acac8c44`。

## 逐项验证

### 隔离实测与 r2 原反例

仓库及隔离副本 `D:/tmp/b10m3r3-review` 各自测得 `FILE=1218 BYTES=86749 SHA=f1948122e57c6c40f6ebfab12b0013bdb0bf2baa1b4608689aad7d06acac8c44`，派单检查 `OK (11 lines)`。已核阅 r2 审核、r3 施工报告及 r2 → r3 候选实际差异。生产改动五文件，仓库测试增加两文件并补一文件。Sonnet `uv_spawn` 未实跑。验证使用候选隔离副本、临时库、localhost 与合成数据。

| 项 | r2 原反例在 r3 的实测 |
| --- | --- |
| F02 迟到旧读取 | 保留图片组草稿，连续导入两份名称排序，先等后发请求显示，再放行之前的 GET。旧响应被忽略，保存图片组后实库保留较新名称排序。隔离 `review-r3-replay.spec.js` 与仓库 `84-preference-refresh.spec.js:220` 均验证此路径。`src/web/shell/settings-extension/SourcePrioritySection.vue:101-122` 校验读取序号，`:171-185` 先重读再提交。 |
| F03 重读失败 | 仅让键位 GET 回 503。提交另一动作时显示保存失败，PUT 为零，Q 草稿和已导入 N 均在。恢复 GET 后保存，实库保留 N 且写入 Q。隔离原用例复跑和仓库 `84-preference-refresh.spec.js:246` 均验证。`src/web/shell/SettingsDrawer.vue:261-269,370-383` 以已读值重新合并草稿，失败提前返回。两条 `84-hotkeys-latest-read.test.mjs:19,30` 验证先发 GET 迟到及 PUT 后旧 GET 均不能改写已生效值。 |
| F04 重复校验 | **闭合。** 隔离 `node review-r3-priority.mjs` 用 r2 的同一 SQLite 计数方法，输出只读预览写入 0，活动来源查询 1 次，`db.isTransaction=false`。应用时同一查询 1 次，`db.isTransaction=true`，调用栈 `prepareReorder → preparedOrders`。`src/server/platform/priority.js:100-126` 由一次校验产出已验证提交动作，`src/server/settings/preference-package.js:52-58,79-84,99-119` 在应用事务内消费，预览仅消费排序结果。`84-preference-apply-validates-once.test.mjs:30,42` 覆盖独立直接保存也恰好一次及失败时普通偏好和排序一起回滚。两条生产提交链都在取得提交动作的同一同步事务内调用。 |

定向 Node `69 pass / 0 fail`，含本轮新增回归、设置接口和配置重启、键位和主题直接消费、86/1079 禁项、502 分区、r1 的四组门禁回归。构建 `npm.cmd run build` 743 modules，exit 0。`CODE_COUNT=0`，`SettingsDrawer.vue` 18,768 B，`84-preference-refresh.spec.js` 15,882 B。四校验器 PASS（`ZERO-READER keys=1744`），临时归属快照 `modules=434 missing=0 state=19`。`src/web/shell/hotkeys.js:25-27` 登记新增的读代次，只有该模块的读取和成功保存写入；现有解析与抽屉消费经过导出接口。

### F02 / F03 同一根因继续阻断，触发熔断

**F02 · FAIL · 熔断。未编辑的来源组被晚到的整份保存写回旧值。** `src/web/shell/settings-extension/SourcePrioritySection.vue:171-189` 在刷新后提交 `JSON.stringify(this.draft)`，`src/server/settings/routes.js:19-23` 把三组交给 `priority.reorderAll`，`src/server/platform/priority.js:116-126` 落盘三组。偏好包写入由 `PreferencePackagePanel.vue:165-175` 和 `preference-package.js:79-84,104-119` 独立发起。单窗口真实按钮操作，保留图片组草稿，点击导入名称排序，再在导入请求等待期间打开来源优先级并点保存。浏览器保存前 GET 成功，实际 PUT 请求含已编辑图片组 `P,Y,X,D` 和未编辑的旧名称组 `Y,D,P,X`。让导入先落库为 `X,Y,D,P`，再送达已发出的 PUT。保存反馈成功，实库的名称组退回 `Y,D,P,X`。两条写请求走真实设置路由，探针只控制传输顺序。`review-r3-overlap.spec.js:49`，输出 `fresh read before PUT ... save of image only reverted name=Y,D,P,X`。

**F03 · FAIL · 熔断。只改一个键位的整表保存仍可覆盖另一已导入动作。** `src/web/shell/SettingsDrawer.vue:261-269,370-383` 刚成功读取并更新草稿后，`src/web/shell/hotkeys.js:62-76` 把整表交给 `PUT /api/ui-prefs/waterfall_hotkeys`。真实抽屉中只把关闭动作改为 Q，准备好只修改下一张为 N 的偏好包。点保存产生的请求带 Q 和旧值 ArrowRight，控制这个 PUT 等待期间点应用。导入成功且 N 已显示和入库，恢复此前发送的 PUT 后，保存反馈成功，库里关闭为 Q、下一张回到 ArrowRight。本例无失败的 GET、无额外用户或进程写库。`review-r3-overlap.spec.js:24`，输出 `import next=N persisted and visible ... earlier PUT reverted next=ArrowRight`。

两个脚本在 r2 原隔离副本也实测复现，日志 `D:/tmp/b10m3r2-review/chrome-overlap-r2.log`。r3 输出在 `D:/tmp/b10m3r3-review/chrome-overlap.log`。复跑命令为 `node node_modules/@playwright/test/cli.js test --config review-chrome.config.mjs review-r3-overlap --output=chrome-overlap-output`，`2 passed` 表示两条数据覆盖均复现。两项归于原问题池的**过期基线整块写回**。r3 清除了先发 GET 迟到和 GET 失败两条入口，保存提交时仍不能保证读取到的基线有效，且提交包含用户没有编辑的动作或组。与施工报告已识别的在途写通道一致，有实际状态回退证据，归 `REVIEW.md §1.2、§1.5`。F02、F03 第三轮根因未闭合，按 §4.1 熔断，须重新审视保存与导入共同的数据提交边界，或由主控上提裁定。F04 已闭合，无熔断。

### 直接消费回归与旧红

- 隔离 Chrome 首跑 37 条，36 pass，1 项 85 Shift 用例在页面导航及取证 fixture 超时，未到业务断言。停止其他验证后单 worker 原样复跑 `artist-panel/selection -g 'Shift\+点击以锚点'`，1 pass（1.8 秒）。以两次日志计 37 条验证通过。范围含偏好包原用例及三条新增、两条 r2 反例、来源优先级直接保存、版式、画师侧栏、设置/数据管理。组合根实库探针仍通过偏好下载/取消/应用及 502 恢复登记与用户显式重启后的替换。主日志 `chrome-review.log`，复跑 `chrome-shift-rerun.log`，与 `chrome-overlap.log` 的缺陷复现结果各自记账。
- 全量 `node --test --test-concurrency=2` 首跑与构建、Chrome 重叠，`full-node-review.log` 有 `JavaScript heap out of memory` 与 `spawn UNKNOWN`。移除并行压力后，以同命令完整复跑，`full-node-control.log` 为 2,216 tests / **2,204 pass / 11 fail / 1 skip**，exit 1。逐个失败名称对照 HEAD 基线 `D:/tmp/b10m3r1-head/baseline-full-node.log`，11 项均匹配，共有 780、721、56、迁移清单、scope-gate 两项、SSE 声明边、29 和 720 三项。721 在 r2 此次曾通过，r1 同仓 HEAD 已复现，维持基线红。定向 69 项中四条 r1 候选门禁回归仍绿，复跑全量无新增断言失败。F02、F03 是本轮独立复现的原问题池缺陷。

### 五项判据

| 判据 | 本轮结论 |
| --- | --- |
| 功能完整 | FAIL。F02/F03 仍能覆盖 seq 84 与 RUN-13 的设置数据。 |
| 模块化 | 本轮生产 diff 的接口及状态登记核对通过。新增读取状态有记录，组件实例仅持自身草稿与读取代次，无新增继承，20 KB 检查为零。 |
| 禁止补丁套补丁 | F04 统一为一次准备及验证后的提交。原直接保存和偏好包应用共享排序规则。 |
| 禁止给不存在的东西加判定 | F04 同一事务内重复判定已消除。新序错检查及失败前退出有实测，准备接口有真实调用方。 |
| 良好修改空间 | F02/F03 共享的保存与导入提交边界需要重新设计，现有逐页面读取序列只能修正读响应的先后，无法维护写入时的基线。 |

审核仅新增本报告。复测输出和截图在隔离副本，未提交、未触及生产或真实凭据。
