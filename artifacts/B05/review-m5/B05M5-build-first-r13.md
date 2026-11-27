B05M5_BUILD_REVIEW_FIRST: PASS 5

## §1 结论

PASS 5。上一轮两条阻断均已闭合：

- **B04 时序**：`detail` 已移到 `await applyToViewers()` 之后（`src/web/waterfall/similarity-session.js:138` → `:154`）；新增两条用例在「读早于写」变异下实测红、在候选字节下绿；真实 store 独立复现两向均与刷新结果一致。
- **e2e 门禁**：脚本改读 list 汇总块（不再依赖 runner 退出与 JSON 落盘）。本席在自己的副本里原样跑得 `summary-complete / passed=3 / EXIT=0`；把一例改必失败得 `passed=2 failed=1 / EXIT=1`，改 `test.skip` 得 `passed=2 skipped=1 / EXIT=1`，未发现假绿。

增量面与申报一致：`src/tests` 相对 r12 基线 **3 改、0 增、0 删**（`similarity-session.js`、`689-document-reorder.test.js`、`similarity-session.test.js`），第 4 个为 `artifacts/B05/m5/build/run-e2e-1068.ps1`（`4dca0a1d…` → `1a6c9409…`）。副本 `COPY_DIFFS=0`。N-01／N-02、两条白名单外改动、文档级/轮级分化不重开。

## §2 两条逐条

### 1. B04 时序 · 闭合

**实现位置**

- `src/web/waterfall/similarity-session.js:138` 只有 `const applied = await applyToViewers();`；`:154` 才构造本次事实，`:155` 提交：

```
138:    const applied = await applyToViewers();
...
151:    consumed.add(roundId);
152:    // 本文档顺序事实由「本次刷新」写入 store（WaterfallPage 刷新成功后才写），
153:    // 所以必须在 applyToViewers() 之后取，否则拿到的是上一次重建的结果（一审 r12 阻断 1）。
154:    const detail = { artistId, roundId, reordered: reorderedOf?.() === true, completedSeq: fact.completedSeq };
155:    commitConsumption({ artistId, detail });
```

**独立复现（真实 store，生产同型注入）**

用产品 `src/web/shell/store.js` 的 `getWaterfallUi/setWaterfallOrderChanged`，按 `src/web/main.js:58` 同型注入 `reorderedOf: () => getWaterfallUi().orderChanged`；订阅者在返回 `true` 前写 store（与 `WaterfallPage.vue:290-293,324` 同型）。命令 `node repro-order-real-store.mjs`：

```
{"label":"本次刷新重排=true（首屏 false）","seeded":false,"refreshWrites":true,"notifiedReordered":true,"storeAfter":true}
{"label":"本次未重排（上次残留 true）","seeded":true,"refreshWrites":false,"notifiedReordered":false,"storeAfter":false}
```

两向均取到本次刷新结果，r12 的 `{"notifiedReordered":false,"storeAfterRefresh":true}` 不再出现。

**红/绿反证（独立变异，不采信报告）**

- 候选：`node --test tests/unit/web/689-document-reorder.test.js tests/unit/waterfall/similarity-session.test.js tests/integration/waterfall/689-document-reorder.test.js` → `tests 11 / pass 11 / fail 0`，`EXIT=0`（`D:\tmp\b05m5-r13-targeted.log`）。
- 变异：把 `detail` 移回 `applyToViewers()` 之前（仅此一处），同一单测 → `EXIT=1`，`✖ 689 上次残留 true、本次刷新写 false …`，`AssertionError: true !== false`（`:80`）；还原后 SHA 与产品仓一致。
- 新增用例 `tests/unit/web/689-document-reorder.test.js:59-81` 用可变持有者 `orderChanged`＋`onApply` 写入，不是恒真断言：读早于写时第一例读到 `false`、第二例读到 `true`，均与期望相反。

**O-03 死字段清理**

`tests/unit/waterfall/similarity-session.test.js` 与 r12 副本逐行比对：只有 10 处轮级/事件假事实里的 `reordered` 被删，`reorderedOf` 注入（`:21`）与 `notified[0].reordered` 断言（`:36`、`:59`）一字未改；`rg -n "reordered"` 只剩这两类活引用。

### 2. e2e 门禁 · 闭合

**脚本判定面（`artifacts/B05/m5/build/run-e2e-1068.ps1`，11465 B／`1a6c9409…`）**

- `:102` 改为 `--reporter=list`；`:100-101` 明确清掉 `PLAYWRIGHT_JSON_OUTPUT_NAME`；JSON 分支已删除。
- `:107-134` 从 stdout 解析 `passed/failed/skipped/flaky/did not run`；`:137` 总数为五项之和；`:157` 要求 `seen>0 且 total>=expected` 才定论；`:221` 要求 `passed==expected`、`failed/skipped/flaky/didNotRun==0`、`settledBy==summary-complete`、两个 spec 文件名都出现。
- `:62-70` CIM 清理失败只打印一行并继续；`:162-167` 在「每个期望用例都已出结果行」后释放 15199 一次，让汇总落盘（不参与成败判定）。

**本席副本原样复跑（无人工介入）**

```
=== stale cleanup: skipped (拒绝访问 ) ===
=== vite build ===
✓ built in 17.89s
=== vite exit: 0 ===
=== expected tests: 3 ===
=== playwright: 688-completion-rescroll + 1068-keep-position ===
=== teardown: released port 15199 after all expected results reported ===
=== stale cleanup: skipped (拒绝访问 ) ===
=== settled by: summary-complete ===
=== summary: passed=3 failed=0 skipped=0 flaky=0 (spec tests=3) ===
SCRIPT_EXIT=0
```

**假绿反证（副本内篡改 spec，脚本原样跑）**

| 篡改 | 脚本输出 | 退出码 |
|---|---|---|
| 在 1068 用例首行插 `await expect(1).toBe(2)` | `settled by: summary-complete`／`summary: passed=2 failed=1 skipped=0 flaky=0 (spec tests=3)` | `1` |
| 把该用例改成 `test.skip(` | `expected tests: 2`／`summary: passed=2 failed=0 skipped=1 flaky=0 (spec tests=2)` | `1` |

两次篡改均还原，SHA 与产品仓一致。另按脚本同式复算 `did not run` 通道：`2 passed`＋`1 did not run` → `didNotRun=1`、`would be red=True`（该分支在 `:204,220-221` 参与否决）。

## §3 是否引入新问题

未发现阻断级新问题。

- B04 的改动只在 `consumeCompletion` 内移动一处求值位置，无新 import、无新分支、无第二来源；`detail` 全文件仍只构造一次。
- 门禁用例改动只增 `onApply` 钩子与两条时序用例，原两条断言未动；`similarity-session.test.js` 只删死字段。
- e2e 脚本删除 JSON 分支而非新增兼容层；判定仍只有「汇总块」一条权威路径。
- 结构四条在增量面成立：无 `extends`（`rg` 0 命中）；`rg -n "@state-holder" src` 0 命中且快照 `state=0`；`similarity-session.js` 无模块级状态；文件 11952 B ＜ 20 KB。
- 残留风险见 §5 O-01/O-02，均非本轮引入的行为缺陷。

## §4 gate 复核实际输出

全部在仓外副本 `D:\tmp\b05m5-r13-20261121`（`src/tests` 与产品仓逐字节一致）执行：

| 检查 | 本席实跑输出 |
|---|---|
| `node --test` | `tests 1199 / suites 0 / pass 1198 / fail 0 / cancelled 0 / skipped 1 / todo 0`，`EXIT=0`（`D:\tmp\b05m5-r13-node-test.log`） |
| 单文件体积 | 钩子扩展名扫 `src`、`tests`：`CODE_COUNT=0` |
| `verify-batch-plan.mjs` | `PASS V1–V7`，EXIT=0 |
| `verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，EXIT=0 |
| `verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05`，EXIT=0 |
| `verify-readers.mjs` | `PASS ZERO-READER keys=1095`，EXIT=0 |
| `export-contract.mjs` | 末行 `SNAPSHOT modules=228 seq=29/30 missing=2 state=0 out=../b05m5-r13-contract.json`；下一行 `missing seq: 124,125` |
| `run-e2e-1068.ps1` | `settled by: summary-complete`／`summary: passed=3 failed=0 skipped=0 flaky=0 (spec tests=3)`／`SCRIPT_EXIT=0` |

## §5 观察项（非阻断）

1. **O-01** 门禁以 stdout 汇总块为判据，理论上若某个用例自己打印一行形如 `  3 passed` 的文本会被误认（当前两 spec 无任何 console 输出，且用例结果行以 `ok/x/-` 开头，不匹配）。属 stdout 解析的固有残留风险，非当前缺陷。
2. **O-02** `:162-167` 的「先放 15199」依赖本机 Playwright「结果行先于汇总块、汇总块卡在 webServer 收尾」的时序。若未来 Playwright 改变 flush 时机，需重测该机制；当前绿/红/跳过三态均已实测。
3. **O-03** 本沙箱每次运行固定打印两行 `=== stale cleanup: skipped (拒绝访问 ) ===`（CIM 不可用）。这是既有噪声，实际清理由 `netstat` 的 15199 路径完成，不影响判定。
4. **O-04** `detail` 在 `consumed.add(roundId)` 之后、`commitConsumption` 之前构造；若 `reorderedOf` 抛错，该轮会被记为已消费但不发通知。当前注入是纯 store 读取，不会抛错，登记为理论边界。
5. **O-05** 产品仓 `dist/web` 的 ACL 属沙箱账户，主控本机无法 `vite build`（EPERM）；门禁绿必须取自可写副本（本席即如此取证）。属环境限制，不是脚本或产品缺陷。
