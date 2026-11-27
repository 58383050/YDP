# B05 M5 整改 r10-b05 — 未登记的模块级可变引用（二审全量 r3 阻断 5）

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）。本单只做一件事：把相似轮驱动的
「两个持有处 + 一个模块级可变变量」收敛成组合实例唯一持有，且不新增状态持有者。

## 1. 现状证据（改前）

`src/server/main.js`（改前 18805 B）四处读同一个对象、两种持有方式：

| 位置（改前行号） | 读法 | 性质 |
|---|---|---|
| `:195` | `let similarityDrive = null;` | 模块级可变变量（未登记，非豁免名单成员） |
| `:200` | `onRoundClosed: (roundId) => similarityDrive?.onRoundClosed(roundId)` | 经模块级变量读（关轮） |
| `:242` | `similarityDrive = similarityDomain.drive;` | 回填模块级变量（第二持有处） |
| `:324` | `similarityDrive: similarityDomain.drive,` | HTTP 装配直接从域实例读（第三读法） |
| `:360` | `.then(() => similarityDrive?.resume())` | 经模块级变量读（启动恢复） |

改前实测：

```
$ rg -n "similarityDrive" src/server/main.js
195:let similarityDrive = null;
200:  onRoundClosed: (roundId) => similarityDrive?.onRoundClosed(roundId),
242:similarityDrive = similarityDomain.drive;
324:  similarityDrive: similarityDomain.drive,
360:    .then(() => similarityDrive?.resume())
```

`node tools/export-contract.mjs`（改前）：`SNAPSHOT ... state=0`——快照里没有登记的状态持有者，
而代码里存在这个模块级可变引用，正是「登记与代码不一致即违规」。

## 2. 改法

一个来源，三处消费，不新增变量：

1. 删除 `:195` 的模块级声明与 `:242` 的回填。
2. `createRounds` 的装配点从「crawl 域块（相似域尚未构造）」移到「相似域构造之后」，
   `onRoundClosed` 直接闭包引用 `similarityDomain.drive`：
   `onRoundClosed: (roundId) => similarityDomain.drive.onRoundClosed(roundId)`。
   依赖方向不变（组合根 → 相似域导出面），构造序由「相似域先于轮次」满足，与既有
   `waterfallDomain.similarityRead` 的延迟取值同型。
3. 启动恢复链改为 `similarityDomain.drive.resume()`；HTTP 装配保持 `similarityDrive: similarityDomain.drive`。

改后 `rg -n "similarityDrive" src/server/main.js` 只剩一行 `:322`，那是 `services` 对象里交给
`http/routes.js` 的**协议键名**（`routes.js:52` 解构名，`routes.js:100` 传给
`createWaterfallRoutes({ drive })`），不是变量、不是副本：取的是 `similarityDomain.drive` 同一字段，
每次装配时读一次，不落地成可变状态。

为什么不是「一次性局部绑定」：`const similarityDrive = similarityDomain.drive` 虽然也消除了模块级
可变状态，但仍是一个第二持有处（同一对象两个名字，改 `drive` 的来路时要改两处），与最高要求 5
「同一事实不得在多处重复表示」相抵；故三处都直接读组合实例字段。

依赖方向未变、未新增模块、未新建文件承载逻辑（只新增一个用例文件）。`src/server/wiring/similarity.js`、
`src/server/waterfall/repository.js`、`src/server/similarity/runner.js` 均未改动（并行单范围）。

## 3. 红态（先写用例，改前实测失败）

用例：`tests/integration/server/drive-single-holder.test.js`

- `r10-b05 相似轮驱动只有一个持有处：组合实例字段，无模块级可变副本`（装配面事实）
- `r10-b05 改线后主进程真跑：启动→读瀑布流→关轮/退出端点，进程正常结束`（真进程面）

```
$ node --test tests/integration/server/drive-single-holder.test.js
✖ r10-b05 相似轮驱动只有一个持有处：组合实例字段，无模块级可变副本 (4.1818ms)
  AssertionError [ERR_ASSERTION]: 不得有模块级可变 drive 变量
    expected: /^\s*(?:let|var)\s+similarityDrive\b/m
✔ r10-b05 改线后主进程真跑：启动→读瀑布流→关轮/退出端点，进程正常结束 (785.3987ms)
ℹ tests 2
ℹ pass 1
ℹ fail 1
```

红态只落在「持有处」这条断言上：`coverProvider` 属 @B06 未就位，生产装配的 drive 三个方法
（`src/server/similarity/drive.js:9/16/21`）全部是 `runner == null` 的空转，运行期无法从外部区分
两个副本——可区分的事实只有「谁持有它」。故按派单允许的方式补真进程证据：用例第二条在改前即通过，
改后继续通过，证明改线没把启动/进页/关轮/退出弄坏。

## 4. 绿态

```
$ node --test tests/integration/server/drive-single-holder.test.js
✔ r10-b05 相似轮驱动只有一个持有处：组合实例字段，无模块级可变副本 (7.1241ms)
✔ r10-b05 改线后主进程真跑：启动→读瀑布流→关轮/退出端点，进程正常结束 (1049.4786ms)
ℹ tests 2
ℹ pass 2
ℹ fail 0
```

## 5. Gate

| 项 | 命令 | 结果 |
|---|---|---|
| 变量消除 | `rg -n "similarityDrive" src/server/main.js` | 仅 `:322`（services 协议键，见 §2） |
| 归属快照 | `node tools/export-contract.mjs --out %TEMP%\contract-r10.json` | `SNAPSHOT modules=228 seq=28/30 missing=2 state=0` |
| 状态登记不变 | `rg -n "@state-holder" src` | 0 行（与整改前一致，未新增） |
| 全量测试 | `node --test` | `tests 1176 / pass 1175 / fail 0 / cancelled 0 / skipped 1 / duration_ms 59103` |
| 单文件体积 | `Get-ChildItem src,tests -Recurse -File \| ? Length -gt 20000` | count=0（两件 JSON 数据表不算代码，`.json` 不在钩子后缀内）；`main.js` 18789 B |
| 四校验器 | `verify-batch-plan` / `verify-schedule` / `verify-batch-table B05` / `verify-readers` | `PASS V1–V7` / `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` / `PASS BATCH-TABLE B05` / `PASS ZERO-READER keys=1104` |

`SNAPSHOT ... missing=2`（seq 124、125）是 M5 既有的「不涉及」两行，与本次整改无关。

主进程真跑（独立数据目录、独立端口 3899，命令 + 实际输出）：

```
$ $env:R275_DATA_DIR=<tmp>\r10-run-…; $env:R275_PORT='3899'; node src/server/main.js   # PID=62828
$ (Invoke-WebRequest 'http://127.0.0.1:3899/api/health').Content
health status=200 body={"status":"ok"}
$ (Invoke-WebRequest 'http://127.0.0.1:3899/api/waterfall').Content
waterfall status=200 viewId=wf-1-1795220131418
$ (Invoke-WebRequest 'http://127.0.0.1:3899/api/exit' -Method POST).Content
exit status=200 body={"ok":true}
$ Get-Process -Id 62828
process-gone
out.log: R275 访问地址: http://127.0.0.1:3899/
err.log: （空）
```

## 6. 五项自证

1. **功能完整**：关轮（`main.js:239`）、启动恢复（`main.js:358`）、HTTP 装配（`main.js:322`）三处
   读的是同一个 `similarityDomain.drive`；证据＝用例 `r10-b05 相似轮驱动只有一个持有处…` 的
   `doesNotMatch` 两条 + 三条 `match` 断言 + `similarityDrive` 全文件计数 1，以及真进程用例
   `r10-b05 改线后主进程真跑…`（启动 200 → 瀑布流 200 → 退出 200 → 进程自行 0 退出）。
2. **模块化**：
   - 依赖接口不依赖实现：三处只读相似域导出的 `drive` 字段，未 import 相似域内部文件、未读写其内部字段。
   - 单一职责：`main.js` 仍是组合根，只接线；没有把 drive 的推进逻辑搬进来。
   - 组合优先于继承：无新增 `extends`。
   - 状态纪律：**未新增状态持有者**——删除了一个模块级可变变量（`let similarityDrive`），
     `@state-holder` 全仓 0 行与整改前一致，快照 `state=0`；剩余四个 `let`（`authorization`、
     `library`、`recordFetcher`、`portObserver`）是既有登记在案的构造序惰性接线，本单未触碰。
   - 单文件 18789 B ≤ 20000 B。
3. **禁止补丁套补丁**：没有加兼容层、没有覆写、没有后置迁移；改法是移动装配点 + 改读法，
   drive 仍只有一个权威实现（`src/server/similarity/drive.js`）。
4. **禁止给不存在的东西加判定**：没有新增公开面、没有新增校验、没有回退分支；`?.` 可选项一并去掉，
   因为 `similarityDomain.drive` 在 `createSimilarityDomain` 两条返回路径（`wiring/similarity.js:27-34`
   与 `:67`）都必然存在，保留可选链即对上层已保证的不变量重复校验。
5. **必须留下良好的修改空间**：drive 的来路只有一处（相似域实例），以后换实现只改 `wiring/similarity.js`；
   `main.js` 不重复表示「drive 是什么」；关轮与恢复共用同一字段，不再有第二个名字。
