SECOND_REVIEW_FULL: FAIL/1

# B07 M3 施工全量复审 r4

## 派单越界检查

派单越界检查：无

正文列出复验目标和取证范围。B07、八个 seq 与审查目录的归属相符，唯一报告与探针写入以 §0 授权为准。`node tools/check-dispatch.mjs --strict D:/tmp/b07-m3/dispatch-codex-r4.md` 退出 0，输出 `five-lines=11`、`scope BATCH=B07 SEQ=37,55,59,503,517,518,519,520 MUTATE=1 条`、`method-words=0`。

## R4-1 锁定问题池复验

独立运行 `node D:/tmp/b07-m3/r4-locked-probes.mjs`，5 pass / 0 fail。脚本和日志都在该临时目录。实跑使用 Windows 临时文件、SQLite 库和当前候选的迁移入口。

**F02 原字节反例已修复。** `src/server/migration/preflight.js:65–81,103–128` 统一提供核验结果及实际命中的路径，`job.js:43–47,67–75` 在手动切换之前把文件记入同一检查点。`resume.js:41–54` 统一复核已切换根，启动时源已不在的手动根走目标一侧。四组 `COMMITTED_MANUAL_BYTES_CHANGED` 实跑均有 2 条手动根检查点。

| 原目录 | 目标已核验文件 | 重启结果 | 包根续传、切换 |
|---|---|---|---|
| 仍在 | 未变 | done | 均完成 |
| 仍在 | 内容变化 | blocked / migration_state_inconsistent | 均未发生 |
| 已搬走 | 未变 | done | 均完成 |
| 已搬走 | 内容变化 | blocked / migration_state_inconsistent | 均未发生 |

原待处理手动根冲突、提交成功未记账与普通复制正例均通过。本轮附加复验确认同一恢复路径仍接受已经重定向的已核验文件，F02 剩余义务见 R4-4。

**F03 已闭环。** `preflight.js:69–87` 从同一个 configured 对象做两根重叠判定并出料。`migration-model.js:64–69` 与 `MigrationPanel.vue:126–127` 使用该对象同时匹配页面当前两根。`OTHER_ROOT_CHANGED_REAL_HTTP` 运行实际组件方法和真实 HTTP，先预检图库目标，再将目标保存为包目录，得 `oldPass=true, galleryUnchanged=true, changedPackageBound=true, staleCount=0, lateCount=0, freshPass=false, freshRisk=migration_target_inside_source`。重新核验后当前的失败报告仍然可见。同根的原旧源变更及其迟到响应已由正式用例覆盖。

## R4-2 定向测试与结构核查

Node v24.21.0，临时目录为 `D:/tmp/b07-m3`。以下命令退出 0，实际 **197 pass / 0 fail / 0 skip**。原始输出 `D:/tmp/b07-m3/r4-targeted-tap.txt`。

```powershell
node --test --test-concurrency=1 'tests/unit/migration/*.test.js' 'tests/integration/migration/*.test.js' 'tests/unit/restore/*.test.js' 'tests/integration/restore/*.test.js' 'tests/unit/cover/*.test.js' 'tests/integration/cover/*.test.js' 'tests/integration/library/*.test.js' 'tests/unit/platform/m7-negatives.test.js'
```

与 r3 独立快照对照，变动源文件为以下五个。回读实际导出及入口，按共灭核对。

| 模块 | 消费者和职责 |
|---|---|
| `migration/preflight.js` | check 由迁移路由、作业启动和恢复使用；新增 inspect 由 `job.js:69` 消费完整结果与匹配文件。identityOf 由作业和恢复调用，rootPathOf 由预检、恢复、切根调用。移除迁移输入及文件核验，这些出口一并失效。 |
| `migration/tree.js` | diffTree 的 identical 由计数改为相对路径数组，唯一生产消费者 `preflight.js:104–107` 给 HTTP 继续输出数量，路径数组留给作业。entryWithin 供预检，walkTree、compareFile、sha256File 分别供预检、复制或恢复。移除迁移树和字节事实读取，各出口一起失效。 |
| `migration/job.js` | start/run/status/busyCount 供 HTTP、恢复及导入忙碌判定；assertChecked 在作业和恢复共享。recordVerified 是内部执行步骤，仍依检查点公开方法写入。移除迁移作业，出口一起失效。 |
| `migration/resume.js` | 唯一导出由 `wiring/migration-domain.js:28` 调用，依检查点、库配置与预检的公开接口逐根复核。移除启动恢复，工厂及其结果一起失效。 |
| `web/settings/migration-model.js` | 配置、模式、当前结果及展示导出均由 `MigrationPanel.vue` 消费。本轮唯一变更函数 currentChecks 直接供模板计算结果和失效提示。移除迁移面板，整组输出一并失效。 |

本轮未新增 `extends`、逆向 import、深引用私有字段或仅测试读取的公开函数。核过新的 HTTP configured 与所有生产消费者，未发现仍从原预检响应读取 report.source 的路径。15 条状态登记与 r3 相同，作业 active 仍由作业内部读写并经 busyCount 供导入，检查点状态由原工厂维护。新增 Set 和文件数组均为调用内状态。续传复核的路径核验缺口见 R4-4。

## R4-3 候选与门禁

独立枚举 `src/**`、`tests/**` 和 B07 fill，逐个重算哈希。对照 `D:/tmp/b07-m3/baseline.json`，基线 1034 → 候选 1069，未变 1016，新增 35，修改 18，删除 0。路径集合和每项 SHA-256 均与送审 `baseline-delta.json` 一致。

`node D:/tmp/b05-fp.cjs` → `FILE=1068 BYTES=75256 SHA=48c7ebe543309095dfd7168ed1c426846b08879c3c1b5fc5878483f2bb5b8b2e`。按钩子后缀实测 `CODE_COUNT=0`，`src/server/main.js=19472 B`。

| 命令 | 实际末行 |
|---|---|
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B07` | `PASS BATCH-TABLE B07`，52/52，账面 51 已实现 / 1 不涉及 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1670` |

四个命令均退出 0。独立导出 `node tools/export-contract.mjs --seqs 37,55,59,503,517,518,519,520 --out D:/tmp/b07-m3/r4-contract-snapshot.json`，`modules=394 seq=166/8 missing=0 state=15`。快照与送审件同字节，两份 SHA-256 均为 `4d238f984c100fac0362a91d0f4c4bd11339f1345d6e097d912583f7a272cf86`。

八条 seq 的三份账对齐，fill 与 CSV 的依赖也一致。30 个 loc 已逐个回读，包含本轮更新的 inspect `:65` 与 migrate `:50`。账目结构核验如上，520 的剩余义务见 R4-4。

## R4-4 根因归并

**1 个阻断根因。F02 仍有路径重定向分支，F03 已关闭。**

### F02 · 检查点复核跟随已重定向的目标文件

**FAIL，REVIEW §1.1，seq 520 / G-CAND-541。** 现行 G 原件 `G_CURRENT_EFFECTIVE_CLEAN.json:4785–4787` 要在续传前复核实体路径和已验证文件，遇路径重定向须停。`src/server/migration/job.js:43–47,67–75` 现已将手动根的匹配文件记入日志。其直接消费者 `src/server/migration/resume.js:19–33,41–45` 核对目标根本身的身份后，对每条检查点拼接路径并读取 SHA-256。existsSync 和读取都跟随中间目录联接，因此同一份字节经另一实体目录读到时也会被当作目标原文件。相较之下，首次无源手动预检经 `src/server/migration/preflight.js:47–59 → tree.js:26–34` 会拒绝相同结构的链接路径。

复现 `node D:/tmp/b07-m3/r4-linked-probe.mjs`。一次作业先手动切换图库，再复制包目录；包目录第二项前中断。停机期间把目标图库的画师子目录移开，在原位置建立指向保留的旧图库相同画师目录的 Windows junction。图库目标根实体不变，检查点路径已指到根外，文件读到的字节保持一致。实际输出如下，日志存同目录 `r4-linked-probe.log`。

```text
COMMITTED_MANUAL_ENTRY_REDIRECTED {"copiedBefore":false,"manualCheckpoints":2,"contentsUnchanged":true,"targetFilesRejectAtPreflightBoundary":true,"borrowedFromOriginal":true,"result":"done","error":null,"copiedAfterRestart":true,"packageSwitched":true}
```

`resume.js:60–68 → job.js:89–96` 将根外字节命中视为核验通过，继续实际复制并切换包根。关闭条件为检查点复核同时确认相对路径仍落在受核根内、所读为该根的真实文件，重定向即在其他复制和切换前阻断。纯字节变更、原目录搬离与正常续传的四组正反例继续复验。该项沿用前轮 F02 的整次作业复核根因和 `REVIEW.md §4.1` 同根止损口径。

PASS 计 R4-2 定向测试和模块化核查、R4-3 候选及门禁共 2 项。FAIL 计 1 个阻断根因。界面以实际组件方法与临时 HTTP 路由取证，浏览器渲染、物理盘拔插和断电未经验证。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B07_M3_BUILD_REVIEW_SECOND_R4: PASS 2 / FAIL 1
