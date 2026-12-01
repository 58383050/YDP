# 一审（增量）：B12 M3 r6

范围：只核 r5 遗留 W-01（用例判别力）与 W-04（`main.js` 编码/余量）。不重开已闭合的 F-02。候选 `artifacts/B12/m3-r6.md`，代码为当前工作区未提交状态。

**结论：W-01 闭合、W-04 闭合（closed=2/2，fail=0，warn=0）。**

## 1. W-01 判别力 —— 闭合

### 1.1 观测点确实连到 `run` 真实入口

- `src/server/wiring/artist-rename.js:88`：`for (const folder of library.repo.listFolders())` 是 `run()` 的第一句；`run` 入口即 `library.repo.listFolders` 调用。
- 用例 `tests/unit/b12/946-composition-ports.test.mjs:184-200`：
  - `:187` `wiredJob(...)` 装配；
  - `:189` `await new Promise((resolve) => setTimeout(resolve, 0))` 只过一个宏任务；
  - `:190` `assert.equal(ctx.listFoldersCalls(), 0)`、`:191` `states` 为空；
  - `:193-194` `qualifyPorts(pool)` + `await job.run()`；
  - `:195` `assert.equal(ctx.listFoldersCalls(), 1)`、`:196-199` 断言 `artist_absent` 结果。
- 显式 `run()` 后计数由 0 变 1，证明观测点确实连到 `run` 入口，不是死探针。

### 1.2 不掺假

- 断言之前（`:187-191`）没有 `steps.push`、没有手工 `run()`，只过一个宏任务。
- 手工 `run()` 位于断言之后（`:194`），仅用于证明探针活性；符合必核第 1 条“显式 run() 后计数变 1”。

### 1.3 红态独立复现（旧实现重建）

我在工作区外 `D:\tmp\b12-m3r6-old-212322` 按 r5 描述重建 r4 旧实现（`startArtistRenameAtStartup` 增 `schedule` 参数并在 `return job` 前 `schedule(() => job.run())`；wiring 注入 `schedule: (fn) => setTimeout(fn, 0)`；其余为当前工作区副本），跑**同一份**用例文件：

```text
✔ 946 生产触发序：资格登记后由组合根触发一次，真实请求判 absent 不改名 (5.7703ms)
✔ 946 资格未登记：组合根链触发后落 uncertain no_port，链后续步骤仍执行 (0.4169ms)
✔ 946 无登录态：刷新链后组合根触发一次，不抛错且不改名 (0.4135ms)
✔ 946 对照缺失：不发对照请求，组合根触发后作业落 uncertain (0.8001ms)
✖ 946 装配不自调度：装配后过宏任务，run 入口未进入（listFolders 0 次） (6.291ms)
ℹ tests 5 / pass 4 / fail 1

✖ failing tests:
test at tests\unit\b12\946-composition-ports.test.mjs:184:1
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
  1 !== 0
      at TestContext.<anonymous> (file:///D:/tmp/b12-m3r6-old-212322/tests/unit/b12/946-composition-ports.test.mjs:190:10)
```

红因是 `:190` 的 `listFoldersCalls 1 !== 0`——旧装配自调度使 `run` 进入一次；不是测试侧 `TypeError`，也不是测试调用装配未导出的内部方法。判别力成立：旧实现 4/5（新断言红），当前实现 5/5（新断言绿）。

### 1.4 绿态

当前工作区同一文件 5/5、0 fail（输出见 §4）。

## 2. W-04 `main.js` 编码与余量 —— 闭合

### 2.1 字节事实

```text
bytes=19512  bom=False  crlf=0  lf=426  endsWithLF=True  lines=427
```

- `< 20000 B`，余量 **488 B**，与 r6 报告一致。

### 2.2 归一化无内容改动（可反算复现）

把当前文件按“加 BOM + LF→CRLF”反推：

```text
reconstructed_pre_normalization_bytes=19941
```

与 r5 记录的归一前 `19941 B` 逐字节吻合；行数 427 不变（426 个换行）。说明本轮相对归一前只去掉了 BOM（3 B）与 426 个 CR，**逐行内容未变**，无压缩、无功能删减。

### 2.3 diff 只显示真实变更行

```text
$ git diff --ignore-cr-at-eol --stat -- src/server/main.js
 src/server/main.js | 48 +++++++++++++++++++++++++++++-------------------
 1 file changed, 29 insertions(+), 19 deletions(-)

$ git diff --numstat -- src/server/main.js
29	19	src/server/main.js
```

- 加 `--ignore-cr-at-eol` 前后同为 `29/19`，说明工作区已无 CRLF 整文件噪声。
- 逐行 diff 只含 M3 真实变更：适配器 import 收敛到 `src/server/wiring/platform-clients.js`、`publishPanel`/`identityAccounts`/`archiveConfirmedOf`、`services` 增 `publishPanel`/`identifyBaseUrl`、`artistRenameJob` 装配与两条触发链；无整文件重写。
- HEAD 侧 `main.js` 为 LF、无 BOM（`19449 B / 417 行`）；工作区 `427 = 417 + 29 − 19`，行数守恒。

## 3. 范围与残留

- 三个受查文件无 `schedule` 残留（`rg` exit=1），W-03 维持闭合。
- 本轮未改 `fill.json`、`rule-table.md`、`debt.md`、`rulings.md`（`git status` 中这些文件非本轮 mtime）。

## 4. 回归（实际输出）

```text
$ node --test --test-reporter=spec tests/unit/b12/946-composition-ports.test.mjs
✔ 946 生产触发序：资格登记后由组合根触发一次，真实请求判 absent 不改名 (4.5578ms)
✔ 946 资格未登记：组合根链触发后落 uncertain no_port，链后续步骤仍执行 (0.355ms)
✔ 946 无登录态：刷新链后组合根触发一次，不抛错且不改名 (0.3406ms)
✔ 946 对照缺失：不发对照请求，组合根触发后作业落 uncertain (0.8613ms)
✔ 946 装配不自调度：装配后过宏任务，run 入口未进入（listFolders 0 次） (4.0606ms)
ℹ tests 5 / pass 5 / fail 0

$ node --test --test-reporter=tap "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*" tests/unit/platform/egress-whitelist.test.js tests/unit/platform/port-pool-switch.test.js
# tests 122 / # pass 122 / # fail 0 / # cancelled 0 / # skipped 0
```

- 122 = r5 的 121 + 本轮新增 1 条，数目自洽。
- `CODE_COUNT=0`（`src`/`tests` 受管扩展名无 `>20000 B` 文件）。
- `main.js` 19512 B，仍在 20000 B 内。

## 5. 五项判据核对（本轮增量）

1. **功能完整**：只收两条 WARNING；新断言红/绿双向可运行证据齐全，定向 gate 122/122、0 fail；未动 seq 覆盖与账目。
2. **模块化**：新断言只经 fixture 注入的 `listFoldersCalls()` 观测 `run` 入口，不深引用装配内部路径；无新增模块、导出面、`extends` 或全局/模块级可变状态（计数器是 fixture 局部闭包）；`CODE_COUNT=0`。
3. **禁止补丁套补丁**：判别断言并入既有 946 用例；`main.js` 仅字节归一，无覆写、兼容层或后置迁移。
4. **禁止给不存在的东西加判定**：观测点由 `run()` 真实调用（显式 run 后 1 次），非死探针；未加无调用方的公开面或不可达分支。
5. **修改空间**：`main.js` 余量由 59 B 提升到 488 B；新断言落在既有文件，未新增同一事实的第二处表示。

## 6. 警告

无。

## 7. 观察项（不阻断，不计数）

- 判别探针依赖 0 ms 定时器的注册顺序（装配先注册、测试后注册）。针对 r4 实际回归形态（0 ms 自调度）有效；若将来有人改用更长延迟自调度，本断言不会捕获——记录备查。
- 新用例后半段复用 `absent` 场景证明探针活性，与用例 1 场景部分重叠；这是 r5 明确要求的“显式 run() 后计数变 1”做法，不算重复表示缺陷。

M3_R6_FIRST_END: closed=2/2 fail=0 warn=0
