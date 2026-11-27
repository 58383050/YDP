SECOND_REVIEW_FULL: PASS/0

# B07 M3 施工全量复审 r5

## 派单越界检查

派单越界检查：无

正文给出复验目标和证据入口，范围块与 B07 八个 seq 及报告归属一致。`node tools/check-dispatch.mjs --strict D:/tmp/b07-m3/dispatch-codex-r5.md` 退出 0，三项输出为 `five-lines=11`、`scope BATCH=B07 SEQ=37,55,59,503,517,518,519,520 MUTATE=1 条`、`method-words=0`。

## R5-1 锁定问题池复验

**F02 已闭环。** `src/server/migration/resume.js:20–31` 通过 `tree.js:26–34` 的 entryWithin 逐段 lstat，任何目录联接或符号链接都返回未命中，只对普通文件读 SHA-256。已切换根与尚未切换根均通过同一 assertEntries（`resume.js:42–55`）。启动层依次核完相关根再交给 `job.js:89–96` 开始复制与切换。

独立执行 `node D:/tmp/b07-m3/r4-linked-probe.mjs`，退出 0。相同字节、同一目标根而画师子目录已指向旧图库，输出 `COMMITTED_MANUAL_ENTRY_REDIRECTED {…,"result":"blocked","error":"migration_state_inconsistent","copiedAfterRestart":false,"packageSwitched":false}`。锁定反例的第二项文件未写入，包根仍是旧配置。输出在 `D:/tmp/b07-m3/r5-linked-probe.log`。

独立执行 `node D:/tmp/b07-m3/r4-locked-probes.mjs`，5 pass / 0 fail，输出在 `r5-locked-probes.log`。四组手动根均有 2 条文件检查点。

| 原目录 | 文件内容 | 重启结果 | 另一根复制、切换 |
|---|---|---|---|
| 仍在 | 未变 | done | 均完成 |
| 仍在 | 已变 | blocked / migration_state_inconsistent | 均未发生 |
| 已搬走 | 未变 | done | 均完成 |
| 已搬走 | 已变 | blocked / migration_state_inconsistent | 均未发生 |

同一脚本的双根配置前端探针也通过，`staleCount=0, lateCount=0`，重新预检报告 `migration_target_inside_source`。正式 `520-resume-all-roots.test.js:59–88` 另覆盖原目录已搬走、受控复制根等重定向变体。

## R5-2 定向测试与结构核查

Node v24.21.0，临时目录为 `D:/tmp/b07-m3`。以下命令退出 0，实际 **200 pass / 0 fail / 0 skip**，原始输出 `D:/tmp/b07-m3/r5-targeted-tap.txt`。

```powershell
node --test --test-concurrency=1 'tests/unit/migration/*.test.js' 'tests/integration/migration/*.test.js' 'tests/unit/restore/*.test.js' 'tests/integration/restore/*.test.js' 'tests/unit/cover/*.test.js' 'tests/integration/cover/*.test.js' 'tests/integration/library/*.test.js' 'tests/unit/platform/m7-negatives.test.js'
```

独立补测 `node D:/tmp/b07-m3/r5-entry-type-probe.mjs`，通过 1 项。将已切换图库中的一个普通文件移开，在原位置放目录。重启得到 `COMMITTED_ENTRY_NOT_FILE {"state":"blocked","code":"migration_state_inconsistent","packageCopied":false,"packageSwitched":false,"saveGateReleased":true}`，确认文件类型变化会阻断另一根，保存闸门也已释放。

- **职责与接口。** 相对 r4 快照，唯一变化的源模块为 `src/server/migration/resume.js`。唯一导出 createMigrationResume 由 `wiring/migration-domain.js:28` 的生产启动调用消费，另有程序集成测试直连。移除启动续传后，该导出和内部逐根核验一并失效。`hashWithin` 是内部函数。核验仅经检查点、path-config、preflight 和 tree 的已公开接口；依赖方向和导出面无变化。
- **状态与单一判定。** `resume.js:11,20–31` 复用 `tree.entryWithin`，首次手动核验与启动检查点核验共用逐级路径判定。校验失败由作业既有终态路径记录，候选无新增 `extends`、逆向依赖、无主公开面或模块级可变状态。归属快照的 15 个状态登记与 r4 相同，verified Set/Map 随一次核验结束释放。
- **覆盖边界。** 已切换根的逐项核验以文件检查点为准，单独改动没有检查点文件的空目录仍不触发该检查。该边界已登记于施工申报 §11。

## R5-3 候选与门禁

按 `D:/tmp/b07-m3/baseline.json` 的键空间枚举 `src/**`、`tests/**` 与 B07 fill，独立重算各项全字节 SHA-256。基线 1034，候选 1069，未变 1016，新增 35，修改 18，删除 0。路径集合和每个前后哈希均与 `baseline-delta.json` 一致。

`node D:/tmp/b05-fp.cjs` → `FILE=1068 BYTES=75256 SHA=ed6c54d60c369a705b1ba43861f3647a1932d1d9f6c7e6fbc50ee1c2ab46680f`。按钩子后缀扫描 `CODE_COUNT=0`，`src/server/main.js=19472 B`。

| 命令 | 实际末行 |
|---|---|
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B07` | `PASS BATCH-TABLE B07`，52/52，账面 51 已实现 / 1 不涉及 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1670` |

四条命令均退出 0。独立重生成 `node tools/export-contract.mjs --seqs 37,55,59,503,517,518,519,520 --out D:/tmp/b07-m3/r5-contract-snapshot.json`，得到 `modules=394 seq=166/8 missing=0 state=15`。与送审件同字节，SHA-256 均为 `bbc228448a32229e32836c7a5e0728095da47b4166d2ebe9acfb70a28424a9e7`。

八条 seq 的三份账在 id、loc、plan、ev、status 上对齐，fill 与 CSV 的依赖字段一致。30 个 loc 已回读，520 本轮更新锚点 `src/server/migration/resume.js:24` 指向现用导出。

## R5-4 根因归并

**0 个阻断根因。** F02 复验关闭。已切换图库中间路径被联接重定向时，即使字节一致，也在另一根续传和切换前停住。原目录仍在、已搬走两种情况下，正常文件的续传与内容变化的阻断均有直接运行证据。

PASS 计 R5-1、R5-2、R5-3 三项，R5-4 完成归并。界面探针经真实组件方法及本地 HTTP 取证。浏览器渲染、实体拔盘及断电未验证。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B07_M3_BUILD_REVIEW_SECOND_R5: PASS 3 / FAIL 0
