# B07 M2 施工报告

**r6 整改代码已写入，但尚未运行任何测试或门禁**（执行环境无法启动进程，见「r6」节）。当前不可送审。下文 r5 及更早章节的门禁结果只对应当时的候选字节。

## 逐 seq 落点与可运行证据

| seq | 规则 | 状态 | 实现位置 | 可运行证据 |
|---:|---|---|---|---|
| 763 | GM-151 | 已实现 | src/server/import/identities.js:3; src/server/import/dpy.js:1 | tests/integration/import/763-conservative-identity.test.js; tests/integration/import/779-r1-roundtrip.test.js |
| 764 | GM-152 | 已实现 | src/server/wiring/import-domain.js:21 | tests/integration/import/764-safety-snapshot.test.js |
| 765 | GM-153 | 已实现 | src/server/import/merge.js:82 | tests/integration/import/765-transaction.test.js |
| 766 | GM-154 | 已实现 | src/server/backup/retention.js:28; src/server/wiring/import-domain.js:26 | tests/integration/import/766-retention.test.js; tests/integration/backup/766-import-snapshot-retention.test.js |
| 770 | GM-159 | 已实现 | src/web/settings/ImportPanel.vue:37; src/server/import/merge.js:82 | tests/unit/import/770-confirm-view.test.js |
| 771 | GM-160 | 已实现 | src/server/backup/daily.js:13; src/server/wiring/import-domain.js:21; src/server/import/queue.js:50 | tests/unit/import/771-snapshot-failure.test.js; tests/integration/import/771-write-protection.test.js; tests/integration/backup/771-daily-failure-silent-log.test.js |
| 775 | GM-181 | 已实现 | src/server/import/retry.js:3 | tests/unit/import/775-write-retry.test.js |
| 776 | GM-182 | 已实现 | src/server/import/queue.js:76; src/server/import/queue.js:84 | tests/unit/import/776-real-restart-state.test.js |
| 777 | GM-183 | 已实现 | src/server/import/queue.js:12; src/server/import/queue.js:20 | tests/unit/import/777-no-unsaved-coordination.test.js |
| 778 | GM-193 | 已实现 | src/server/import/plan.js:66; src/server/import/files.js:3 | tests/integration/import/778-cross-machine.test.js |
| 779 | GM-246 | 已实现 | src/server/backup/format.js:54; src/server/backup/format.js:108; src/server/import/tables.js:39; src/server/import/version-match.js:4; src/server/import/review.js:24; src/server/import/similarity-round-match.js:45; src/server/import/tables.js:60; src/server/import/similarity-dependents.js:3 | tests/integration/import/779-reference-remap.test.js; tests/integration/backup/781-daily-manual-same-coverage.test.js; tests/integration/import/779-r1-roundtrip.test.js; tests/integration/import/779-r2-roundtrip.test.js |
| 783 | GM-253 | 已实现 | src/server/import/queue.js:69; src/server/main.js:201; src/server/wiring/import-domain.js:20 | tests/unit/import/783-background-drain.test.js; tests/integration/import/783-cover-drain.test.js |
| 784 | GM-254 | 已实现 | src/server/crawl/engine.js:201; src/server/download/runner.js:26; src/server/cover/generator.js:163; src/server/similarity/runner.js:107 | tests/unit/import/784-pending-admission.test.js |
| 785 | GM-255 | 已实现 | src/server/download/runner.js:24; src/server/download/deferred-request.js:17; src/server/cover/generator.js:163; src/server/similarity/drive.js:8 | tests/unit/import/785-download-retry-yield.test.js |
| 786 | GM-256 | 已实现 | src/server/import/queue.js:32 | tests/unit/import/786-cancel.test.js |
| 787 | GM-257 | 已实现 | src/server/import/queue.js:76; src/server/lifecycle/routes.js:50 | tests/unit/import/787-stop-before-start.test.js |
| 788 | GM-258 | 不涉及 | artifacts/B07/m2/obligations-m2.md:83 | tests/unit/import/788-no-extra-restart-behavior.test.js |
| 789 | GM-259 | 已实现 | src/server/import/plan.js:14; src/server/import/queue.js:12; src/web/settings/ImportPanel.vue:16; src/server/backup/target.js:5 | tests/integration/import/789-readonly-prepare.test.js; tests/unit/import/789-preview-contract.test.js; tests/unit/import/770-confirm-view.test.js |
| 790 | GM-260 | 已实现 | src/server/import/queue.js:12; src/web/settings/ImportPanel.vue:16; src/web/settings/import-model.js:3 | tests/unit/import/790-replace-preview.test.js; tests/unit/import/770-confirm-view.test.js |
| 791 | GM-261 | 已实现 | src/server/import/queue.js:26; src/server/import/queue.js:47 | tests/unit/import/791-stale-preview.test.js |
| 792 | GM-262 | 已实现 | src/server/import/merge.js:24; src/server/import/queue.js:60; src/server/backup/format.js:108 | tests/integration/import/792-bad-record.test.js; tests/integration/import/779-r1-roundtrip.test.js; tests/integration/import/779-r2-roundtrip.test.js |
| 793 | GM-308 | 已实现 | src/server/lifecycle/routes.js:50; src/server/import/queue.js:76 | tests/unit/import/793-exit.test.js |
| 794 | GM-328 | 已实现 | src/server/import/queue.js:76; src/server/import/queue.js:12 | tests/unit/import/794-reselect-after-restart.test.js |
| 1071 | RUN-05 | 已实现 | src/server/lifecycle/routes.js:50; src/server/import/queue.js:76 | tests/unit/import/1071-running-exit.test.js |
| 795 | GM-263（B06 联动） | 已接入 | src/server/main.js:205；src/server/library/presence.js | tests/integration/import/795-presence-refresh.test.js；tests/integration/restore/795-missing-list.test.js |

788 依 GM-258 原文判为不涉及新增实现，保留重启负向用例。B06 seq 795 只登记本次导入触发，基线对账保留 B06 冻结记录的入场状态。766、771 已清空依赖字段。

## r1 根因修复与回归

| 阻断 | 根因修复 | 可运行证据 |
|---|---|---|
| R1 | 已确认画师的复用依据为稳定平台账号键。相同 current 名称但不同账号分别保留。 | 同名不同账号备份往返断言。[779-r1-roundtrip.test.js](../../../tests/integration/import/779-r1-roundtrip.test.js#L21) |
| R2 | 版本合并须有内容键或分辨率事实。两者均缺失时为每条来源记录建立独立的映射，并保留已有下载记录指向。 | 两条同时间无区分事实版本保留为不同记录，既有文件继续指向原版。[779-r1-roundtrip.test.js](../../../tests/integration/import/779-r1-roundtrip.test.js#L36) |
| R3 | 备份保留已发布作品或相似轮引用的已结抓取轮，参抓和快照记录共用该轮集合。 | 无入流作品的已结轮备份、预览、导入后仍可联查相似轮。[779-r1-roundtrip.test.js](../../../tests/integration/import/779-r1-roundtrip.test.js#L60) |
| R4 | 安全快照验证通过后就执行独立保留策略。合并失败时策略已生效。 | 七次成功与七次真实冲突分别验证保五份，日备保留。[766-retention.test.js](../../../tests/integration/import/766-retention.test.js#L11) |
| R5 | 确认和归零后执行共用摘要比较。排队期间发生变化会转为 `failed / preview_stale`，恢复让路并要求重新预览。 | 校验旧预览失效、零快照、零合并、恢复后台工作。[791-stale-preview.test.js](../../../tests/unit/import/791-stale-preview.test.js#L15) |
| R6 | 前端请求出口清单登记导入路径，原有加载行为断言继续覆盖。 | seq 820 扫描实际前端出口通过。[m7-negatives.test.js](../../../tests/unit/platform/m7-negatives.test.js#L150) |
| R7 | 队列状态保留预览文件标识。输入与预览不一致时禁用确认，失败的重新预览保留原文件及其预览。 | 控件和状态回归通过，Chrome 验证改选、坏路径、重新预览和导入。[770 用例](../../../tests/unit/import/770-confirm-view.test.js#L11) · [790 用例](../../../tests/unit/import/790-replace-preview.test.js#L5) · [换文件](r1-preview-file-mismatch.png) · [导入完成](r1-preview-file-done.png) |
| R8 | 备份文件目标解析抽至备份域独立模块，由备份 HTTP 与导入组合根共用。 | HTTP 模块只导出路由构造，备份与导入定向套件通过。[789-preview-contract.test.js](../../../tests/unit/import/789-preview-contract.test.js#L8) |
| R9 | 删除固定表集合不可达的错误分支。测试直接校对受管表与导入映射。 | 除本机路径配置外逐表有映射，预览无遗留兜底。[789-preview-contract.test.js](../../../tests/unit/import/789-preview-contract.test.js#L12) |

## r3 相似轮与成员归属整改

两个缺少抓取轮关联的相似轮曾被当成同一轮。空关联现在按目标画师、创建时间和已映射页成员逐一匹配。本次合并只匹配进入相似轮表时已存在的轮，每个轮最多匹配一次。仍关联已结抓取轮的相似轮继续使用画师与抓取轮关联键。页成员在相似轮得到各自目标 ID 后重映射。若两次导入之间目标轮的页成员已发生变化，精确成员匹配可能保留一份独立历史轮。

生产作品准入和手动备份配合准备、确认、状态验证了两个样本。样本分别使用不同时间与相同时间，均保留 completed / 810 和 running / 820 两个独立相似轮，重导各合并两轮、增加零轮。已结抓取轮关联往返测试通过。修复前这两个样本均失败。[回归用例](../../../tests/integration/import/779-r2-roundtrip.test.js#L95) · [修复前输出](r3-round-cases-red.log)

### r3 实跑门禁

- 导入和备份单元及集成测试 85 通过、0 失败。seq 820、生命周期、缺失原图清单 13 通过、0 失败。[导入与备份](r3-import-backup.log) · [跨域定向](r3-cross-target.log)
- `npm.cmd run build` exit 0，四项校验均通过。`CODE_COUNT=0`，`main.js=19460 B`。本轮按派单执行定向套件，全仓测试结果见 r1 历史记录。[构建输出](r3-build.log)
- 两账与 CSV 共 24 行逐字段一致，锚点有效。归属快照 `missing=0`。[CSV](rows-b07-m2.csv) · [归属快照](contract-snapshot.json)
- 基线 980 项，候选 1032 项，958 同字节、52 新增、22 变化、0 删除。`node D:/tmp/b05-fp.cjs` 输出 `FILE=1030 BYTES=72440`、`SHA=f34e6358bda1aebfec4cad8169de3e71ecdc0e399adccc9088ec438b97f3603a`。[逐文件 SHA-256](baseline-delta.json)

### r3 对最高要求第 2–5 项的执行席自核

2. 匹配模块专司解除关联后的轮次识别。预览和执行均经通用合并器消费匹配函数。页索引和认领集合局限在单次合并内，无新增继承或模块级可变状态。
3. 空关联与有抓取轮关联的记录在原轮次映射上选用各自的身份依据，继续使用同一事务及成员重映射。
4. 匹配接口只由相似轮表真实消费。时间相同而成员不同的测试覆盖了区分分支。
5. 页身份从既有事实计算，轮次匹配和页重映射各有一个落点，无新增持久字段。

## r2 根因修复

| 阻断 | 实现与回归 |
|---|---|
| R2 | 无内容键和分辨率的版本以目标画师、规范化相对路径和完整版本字段核对已有文件归属。每个既有版本在一次导入中仅能被一个源版本认领。没有文件佐证的无键版本仍保持独立。用实际作品准入与正常备份生成器分别生成一版、两版同时间的样本，各连续两次走准备、确认、状态。第二次预览全部显示合并，既有文件的版本 ID 和版本数保持不变。[版本回归](../../../tests/integration/import/779-r2-roundtrip.test.js#L48) |
| R3 | 备份投影解除相似轮指向在途抓取轮的可空引用。抓取轮和临时任务继续排除，已结轮关联继续保留，源库未被改动。用正常手动备份验证预览无冲突、确认完成、备份和目标库引用闭合，并回归已结无新增作品的轮次。[在途轮](../../../tests/integration/import/779-r2-roundtrip.test.js#L71) · [已结轮](../../../tests/integration/import/779-r1-roundtrip.test.js#L60) |

新增用例在修复前 3 项失败，修复后 3 项通过。r1 的同名画师、双历史版本、已结轮三个往返用例同时通过。[红测输出](r2-red.log) · [绿测输出](r2-import-backup.log)

## r2 实跑门禁

- 导入及备份两组单元和集成用例共 83 通过、0 失败。seq 820、生命周期和补回清单共 13 通过、0 失败。[导入及备份](r2-import-backup.log) · [跨域定向](r2-cross-target.log)
- `npm.cmd run build` exit 0。四项校验均通过。`CODE_COUNT=0`，`main.js=19460 B`。[构建输出](r2-build.log)
- 两账和 CSV 逐字段核对 24 行，锚点有效，归属快照 `missing=0`。[CSV](rows-b07-m2.csv) · [归属快照](contract-snapshot.json)
- 基线 980 项，候选 1031 项，958 同字节、51 新增、22 变化、0 删除。`node D:/tmp/b05-fp.cjs` 输出 `FILE=1029 BYTES=72369` 与 `SHA=a1617dadc04464348a22bfdbb43a7f16652a22bdc9a5fb294283e76f39ebc8c2`。[逐文件 SHA-256](baseline-delta.json)

## r1 实跑门禁（历史记录）

- 改业务和白名单前，回归选择集复现 11 项失败，覆盖 R1–R9。[红测](r1-red.log)
- 导入与备份四组用例 80 通过、0 失败，命令为 `node --test --test-reporter=spec "tests/unit/import/*.test.js" "tests/integration/import/*.test.js" "tests/unit/backup/*.test.js" "tests/integration/backup/*.test.js"`。[定向输出](r1-import-backup.log)
- seq 820、生命周期、补回清单共 13 通过、0 失败，命令为 `node --test --test-reporter=spec tests/unit/platform/m7-negatives.test.js tests/integration/server/lifecycle.test.js tests/integration/restore/795-missing-list.test.js`。[跨域定向输出](r1-cross-target.log)
- `npm.cmd run build` exit 0。四条校验器分别输出 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B07`、`PASS ZERO-READER keys=1614`。`CODE_COUNT=0`，`main.js=19460 B`。[构建日志](r1-build.log)
- 两账和 CSV 共 24 行逐字段一致，loc 与证据路径可回读。归属快照 `missing=0`。[账目 CSV](rows-b07-m2.csv) · [归属快照](contract-snapshot.json)
- 额外执行 `node --test --test-reporter=spec`，共 1905 项，1897 通过、7 失败、1 跳过。失败为 scope-gate 两项、seq 720 三项、seq 721 和 seq 736 各一项。720 尺寸等待和 721 有原始基线复现。736 与 721 定向复跑时，736 通过，721 仍失败。seq 820 本轮已通过。全仓仍红，记录为待处理门禁。[全仓输出](r1-full.log) · [下载基线对照](download-baseline-gate.log)

## r1 基线与指纹（历史记录）

- 原始基线 980 项，当前候选 1029 项，958 同字节、49 新增、22 变化、0 删除。基线包含 B06、B07 各一份 fill，B06 的差异在本轮开始前已记录。[逐文件 SHA-256](baseline-delta.json)
- `node D:/tmp/b05-fp.cjs` 输出 `FILE=1027 BYTES=72230` 与 `SHA=6ced1b55225207b4f669f7762aea03028dc5fe89b1377117d3245732c3d1e09a`。

## 实现取舍

- [选择] 预览把主库受管表读到临时内存数据库，复用同一合并算法。可选做法是在主库运行试算再回滚，因预览要求主库无写入而采用内存副本。
- [选择] 当备份带来一个目标库从未有过、且早于当前版的历史版本时，预览和执行返回冲突。现有瀑布流通过行 ID 决定当前版，直接追加会让内容倒退。可选做法是跨域调整版本顺序契约，本次保留现有版本读面并显式定位冲突。
- [选择] 四源在途归零用单个内存定时器探测，取消或结束后走各域原有处理循环。可选做法是让四域分别发布新的空闲状态通知。

## 对最高要求第 2—5 项的执行席自核

2. 模块化。导入组合根通过备份域的目标解析签名定位文件。备份 HTTP 移去后，解析仍由独立模块供导入消费。预览和写入复用同一合并接口，队列独自持有请求状态。整改无新增继承或模块级可变状态，体积门禁通过。
3. 单一权威。备份轮次、参抓与轮次快照共用保留集合。安全快照验证和裁剪紧随生成。确认与实际执行共用摘要判定。
4. 真实消费面。目标解析有两个生产调用方，文件标识由状态界面消费。固定表覆盖仅在测试里校验。零读者校验通过。
5. 修改空间。版本可匹配条件归入版本映射声明，确认控件从已预览文件与当前输入直接推导。新增规则可分别在其所属模块修改。

## r2 对最高要求第 2–5 项的执行席自核

2. 版本定位模块专司文件支持的版本识别，事务和 ID 回填由合并器统一执行。备份投影在备份域完成，无反向依赖或新增继承。匹配索引及认领状态仅存在于一次合并调用内。
3. 预览与确认沿用同一版本定位和事务。相似轮引用在唯一受管导出面投影，导入继续按普通引用处理。
4. 文件关联仅用于缺乏其他版本事实的记录，现有的内容键或分辨率路径仍走原匹配面。已结轮关联与数据错误继续由现有映射处理。
5. 文件身份核对复用相对路径规范化，归档哈希与备份复制共用受管行读取。两项规则分别落在版本定位和备份行投影中。

## r4 相似轮身份重设计

按架构裁定沿用现有数据结构。空关联轮先按已映射画师与创建时间分组，候选取自该表合并前已存在的轮。组内先给未变化的页成员分配目标，再对剩余旧轮使用页成员单调扩充的证据。目标轮只能匹配一次。已完成源轮只匹配完成时间一致的已完成轮，旧运行轮可以匹配已经完成且成员保留的目标。扩充关系有多个可能归属时报告冲突并回滚，避免串位。抓取轮关联仍走现有自然键。

- 红测经真实相似 runner 扩成员并完成后重导，得到新增 1、合并 1 和完成事件 2、3。绿测得到新增 0、合并 2，目标状态与扩充后的页归属保持，完成事件只有轮 2。仓内用例覆盖两轮创建时间相同，审核探针也复验了时间不同的续跑场景。[红测](r4-replay-red.log) · [仓内用例](../../../tests/integration/import/779-r2-roundtrip.test.js#L125) · [审核探针复验](r4-production-probe.log)
- 同时回归同时间及不同时间的独立轮首次导入和未推进重导，以及已结但无新作品抓取轮关联的重导。[回归用例](../../../tests/integration/import/779-r2-roundtrip.test.js#L95)

### r4 实跑门禁

- 导入与备份 87 通过、0 失败。seq 820、生命周期、缺失原图清单 13 通过、0 失败。[导入与备份](r4-import-backup.log) · [跨域定向](r4-cross-target.log)
- `npm.cmd run build` exit 0。四项校验通过。`CODE_COUNT=0`，`main.js=19460 B`。本轮执行派单指定的定向套件。[构建](r4-build.log)
- 两账与 CSV 24 行逐字段一致，锚点有效，归属快照 `missing=0`。[CSV](rows-b07-m2.csv) · [快照](contract-snapshot.json)
- 基线 980 项，候选 1032 项，958 同字节、52 新增、22 变化、0 删除。最新指纹 `FILE=1030 BYTES=72440`、`SHA=c6e6ae1f4c0d56452372a7058e9cd2c4f36bc32072cace9dc8db3c6b486344a0`。[逐文件 SHA-256](baseline-delta.json)

### r4 对最高要求第 2–5 项的执行席自核

2. 轮次匹配仍由原模块负责，供同一预览与执行合并器调用。匹配状态仅在单次合并内生存，无新增继承。
3. 分组匹配替换原先逐行的完全相等判定。归属结果经现有事务、轮 ID 和成员映射生效。
4. 唯一导出仍有生产消费。扩充归属只在现有目标事实可定位时成立，存在多个归属时交由现有冲突逻辑回滚。
5. 成员与完成状态直接取已有表事实，无新增表或持久化副本。规则集中在独立相似轮匹配模块。

## r5 已完成相似轮的从属事实

旧运行轮匹配到本地已完成轮时，父轮仍按原规则映射。页成员、带该轮 ID 的页对、簇及簇成员在入库前统一跳过。页对没有轮归属时继续正常合并。首次导入及目标轮仍在运行时，原有相似事实的合并行为继续生效。预览和执行使用同一个事务合并入口。

真实 runner 将旧备份里的两组簇推进为五页最终簇。红测在在途和已结抓取轮两种关联情形均复现重复排序。修复后重导新增 0 个父轮、合并 1 个父轮，四张从属表的行逐一与重导前一致，最终簇保持唯一，生产 `orderWithClusters` 输出 `[1,2,3,4,5]`。两种情形也通过首次导入和未推进重导。r4 正常推进和已结关联复验通过。[仓内回归](../../../tests/integration/import/779-r2-roundtrip.test.js#L190) · [红测](r5-red.log) · [审核探针复验](r5-production-probe.log)

### r5 实跑门禁

- 导入和备份测试 89 通过、0 失败，seq 820、生命周期、缺失原图清单 13 通过、0 失败。[导入和备份](r5-import-backup.log) · [跨域定向](r5-cross-target.log)
- `npm.cmd run build` 退出码 0，四项校验通过，`CODE_COUNT=0`，`main.js=19460 B`。本轮执行派单指定的定向套件。[构建](r5-build.log)
- 两账与 CSV 24 行逐字段一致，锚点有效，归属快照 `missing=0`。[CSV](rows-b07-m2.csv) · [快照](contract-snapshot.json)
- 基线 980 项，候选 1033 项，958 同字节、53 新增、22 变化、0 删除。最新指纹 `FILE=1031 BYTES=72510`、`SHA=8414957f6a9eb99b26544f0c0ba8a97cf01233151efe0aa3bac4f539afe06584`。[逐文件 SHA-256](baseline-delta.json)

### r5 对最高要求第 2–5 项的执行席自核

2. 从属事实保留规则由专门模块承载，唯一生产调用方是共用合并器。记录轮和簇归属的集合仅存在于一次合并内，无新增继承。
3. 决策发生在原从属记录写入前，沿用共用事务和父轮身份映射。
4. 拦截只针对已判定为过期的源轮及其从属行，正常匹配、ID 映射和坏记录校验继续由现有合并器承担。
5. 完成状态读取既有轮表，成员归属使用备份原有引用，未新增持久字段。四张从属表共用一个写入判定。

## r6 过期从属行的引用校验（seq 792 / GM-262）

### 根因与修法

r5 在 `mergeRows` 的行循环开头调用 `shouldSkip`，过期行在引用重映射和 transform 之前就退出，悬挂引用因此不再报错。现在判定移到重映射和 transform 之后、匹配与写入之前（`src/server/import/merge.js:40–50`）：过期行与写入行走同一套引用校验和错误定位，只省掉写入。过期簇在 ID 映射里登记为 `null`，使其成员的 `cluster_id` 仍能通过引用校验，随后按原规则跳过。`similarity-dependents.js` 未改。

按 `017_similarity.sql` 静态核对：四张从属表经外键或逻辑引用的列都已列在 `importTables` 的 `refs` 中。

### 回归用例（已写，未运行）

- `tests/integration/import/792-stale-child-bad-record.test.js`：页、页对、簇、簇成员四类悬挂引用 × 目标轮 running / completed 共 8 条，断言 `failed / import_bad_record`、`badRecord` 定位、同批作品 901 写入数为 0。另 1 条对照断言合法过期从属行被跳过、四张从属表逐行不变、作品 901 写入。
- 经备份生成器和导入路由执行。该路由辅助从 `779-r2-roundtrip.test.js` 提到 `tests/integration/import/_backup-import.js`，两个测试文件共用。
- 因此 `779-r2-roundtrip.test.js` 的行号整体上移，上文历史章节中指向它的 `#L` 锚点对应 r6 之前的字节。

### 未完成项

本会话中 Bash、PowerShell、Monitor、Grep、Glob 均返回 `EUNKNOWN: unknown error, uv_spawn`，多次重试相同，只有读写文件可用。以下全部**未执行**：

| 项 | 状态 |
|---|---|
| 红态复现 | 未运行。静态推断：修复前 completed 目标的 4 条应失败，其余 5 条应通过 |
| 派单指定的定向测试 | 未运行 |
| `CODE_COUNT=0`、`main.js <= 19500 B`、`npm.cmd run build` | 未运行（本轮未改 `main.js`） |
| 四条校验器 | 未运行 |
| `contract-snapshot.json` | 未重生，仍为 r5 版本 |
| `baseline-delta.json` | 未更新，SHA-256 需实算，仍为 r5 版本 |
| `node D:/tmp/b05-fp.cjs` 指纹 | 未运行，无 r6 指纹 |
| 审核探针 `D:/tmp/b07-m2/audit-domain-r6.mjs` | 未运行 |

账目只做了锚点平移：seq 765、770 的 `merge.js:78` → `:82`（读文件核对），已同步 `fill.json`、`rule-table.md`、`rows-b07-m2.csv` 和上表。新用例**尚未**登记为 seq 792 的证据，跑绿后再加。seq 792 账上仍记「已实现」，该状态在本轮验证通过前不应采信。

### 补跑步骤

1. 红态：临时把 `merge.js` 的跳过判定恢复为行循环开头的 `if (similarity.shouldSkip(table, source)) continue;`（删掉后面的判定块），运行 `node --test --test-reporter=spec tests/integration/import/792-stale-child-bad-record.test.js`，记录后改回。
2. 绿态：`node --test --test-concurrency=1 --test-reporter=spec "tests/unit/import/*.test.js" "tests/integration/import/*.test.js" "tests/unit/backup/*.test.js" "tests/integration/backup/*.test.js" tests/unit/platform/m7-negatives.test.js tests/integration/server/lifecycle.test.js tests/integration/restore/795-missing-list.test.js`
3. 运行 `node D:/tmp/b07-m2/audit-domain-r6.mjs`、体积检查、`npm.cmd run build`、四条校验器。
4. 把新用例加入 seq 792 的证据列，重生归属快照（`missing=0`）、`baseline-delta.json` 和指纹，回填本节。

### r6 对最高要求第 2–5 项的执行席自核（仅静态）

2. 过期判定仍由 `similarity-dependents.js` 承载，唯一生产调用方仍是合并器。无新增导出、继承或模块级可变状态。
3. 直接移动原判定点，坏记录校验沿用唯一的重映射与定位路径，没有为过期行另写一套校验。
4. 未新增校验。`null` 映射有实际读者（过期簇成员的引用重映射）。
5. 跳过与校验的先后只在一处决定。测试的导入路由辅助只保留一份。

第 1 项（功能完整）**不成立**：缺可运行证据。

B07_M2_BUILD: R6_REMEDIATION_UNVERIFIED


## r6 主控实跑核验补录（2026-11-27 15:40）

- 定向测试（导入/备份四组 + `m7-negatives` + `lifecycle` + `795-missing-list`）：**111 pass / 0 fail**（含新建 `tests/integration/import/792-stale-child-bad-record.test.js` 9 项）。
- 审核探针 `node D:/tmp/b07-m2/audit-domain-r6.mjs`：`targetBefore=running` 与 `targetBefore=completed` 均返回 `state=failed, error=import_bad_record, badRecord={table:"similarity_pair",key:"999//1/"}, unrelatedWorkWritten=0`（`BACKUP_MANAGED_HASH_MATCH true`）。
- 门禁：`CODE_COUNT=0`、`MAIN_BYTES=19460`、`npm.cmd run build` exit 0；四校验器全 PASS（`PASS V1–V7`、`PASS SCHEDULE`、`PASS BATCH-TABLE B07`、`PASS ZERO-READER keys=1617`）；归属快照 `SNAPSHOT modules=379 seq=158/24 missing=0 state=12`；`baseline-delta.json` 已同步；最新指纹 `FILE=1033 BYTES=72667 SHA=20f069346127812b136b9fe89d92e611fdeefe2cc4e7dff5922b78fcc0e96b3b`。

B07_M2_BUILD: DONE 24 / PARTIAL 0
