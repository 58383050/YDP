LEGACY_BUILD_FIRST_REVIEW_INCREMENTAL_R4: FAIL/2

# 存量整改施工 · 一审增量 r4

判据 = 项目最高要求（五项原文照抄）：
1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）；单文件 ≤20000 B。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

日期：2026-11-17。范围＝整改 r4／r5 两份报告与其字节的**增量**；45 条全量已在 `artifacts/B05/legacy-remediation-build-first-review-r1.md` 判过，本单不重做。

本单**未运行任何构建／`node --test`／playwright**（派单禁止，测试部署路径由主控串行占用）。以下结论全部来自实读源码字节、实读 `D:\tmp\` 日志、内存内反推哈希。日志编码按字节头判定（`r5-node-final*.txt` 为 UTF-16LE，其余 UTF-8）。

## 0 审结与候选

- 唯一交付物为本报告；未改产品代码、测试、`ledger/`、`AGENTS.md`、`HANDOFF.md`、`.git/hooks`、`playwright.config.js`；未执行 `git add/commit/checkout/stash`。
- **阻断 2 项**：R1＝`paging.spec.js:160` 第二次 click 后仍同步读注入桩（二审增量 r2 已点名的同类项，r4 既未修也未登记）；R2＝`results-source-filter.spec.js:33/:38/:49` 三处同步读路由日志，其前置断言只等客户端 store 派生的文本。
- 我独立实测的四个文件字节与 SHA-256（与派单表、r4／r5 报告逐字一致）：

| 文件 | 字节 | SHA-256 | mtime |
|---|---:|---|---|
| `tests/e2e/waterfall/waterfall.spec.js` | 19992 | `200467d048172788b50b867932a9747e364336f3a526469af80a2df6bff9c13f` | 16:11:02 |
| `tests/e2e/waterfall/paging.spec.js` | 18874 | `ecd1f6981a3b8c7f90f8e3eb8307fb326c5be4779557d62290bd7814cf46b32b` | 15:34:02 |
| `tests/e2e/dashboard/results-restart.spec.js` | 1784 | `c0dca617080aac8720a1e42c628905b57f8e9e2f7d61fca0e43d818114ff52bd` | 15:34:03 |
| `tests/e2e/dashboard/results-artist-groups.spec.js` | 10529 | `d00b8294d86aa9527cc33fded6ae24e6b20a1f32443efbe707f8e641c803c32c` | 16:37:08 |

四件均 ≤20000 B（最大 19992，余量 8 B）。`src`、`tests` 全树按钩子同口径（`>20000 B` 且扩展名属 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`）实测 **COUNT=0**。整改时间窗（15:20—17:10）内 `src/`、`tests/`、`tools/`、`ledger/`、`playwright.config.js` 只有上述 4 件被写；**无新增文件充当「补丁文件套补丁」**（`tests/e2e` 今日唯一新建件 `preview-keys.spec.js` 建于 03:28，早于本整改且不在写集）。`playwright.config.js` mtime 14:41:55，早于整改，未被本轮触碰。

## I1 改动完备性 —— **不通过**

判据：r4＋r5 合计是否把「已知零等待读快照」这一类清到可运行证据级别；r4 登记的漏项是否在 r5 闭合；有无第三处同类仍留在证据面上。

### 1.1 r4 登记的漏项已在 r5 闭合（这一半成立）

r4 §6 登记的是 `results-artist-groups.spec.js:65` 的 `allTextContents()`。实码 `:63—:70`：

```text
64:   await openResults(page);
65:   await expect(page.getByTestId('artist-group')).toHaveCount(20);
66:   const names = await page.getByTestId('artist-group-name').allTextContents();
67:   expect(names.slice(0, 3)).toEqual(['画师001', '画师002', '画师003']);
68:   expect(names.at(-1)).toBe('画师020');
```

`:65` 的 `toHaveCount(20)` 由载荷派生（`ResultsPage.vue:13` 的 `:data-page="data.page"`，分组列表与页号同出 `this.data`），先等数量再读快照，前置成立；`rg 'toHaveCount\(20\)'` 在本文件命中 1 行，无重复表示。闭合。

### 1.2 r4 点名的同类项**未修**（R1）

二审增量 r2 的 K2.2 点名的是**三处**，不是两处，原文：

> 「**施工正确性**：`waterfall.spec.js:207→209`、`paging.spec.js:151→152` 及 `:158→159` 是 click 后同步读服务端 spy 数组，没有等待HTTP处理。」

r4 只处理了 `paging.spec.js:151→152`（p1 断言），`:158→159`（p0 断言）在最终字节上原样保留，行号后移至 `:160`：

```text
157:   const p0 = page.locator('[data-page-key="p0"]');
158:   await p0.hover();
159:   await p0.getByTestId('card-reveal').click();
160:   expect(multi.spawnCalls[1]).toEqual([
161:     'explorer', ['/select,', `${multi.libRoot}\\artistA\\100 p0 artistA.png`], { detached: true, stdio: 'ignore' },
162:   ]);
```

`:159` 的 click 到 `:160` 之间没有任何 await。`spawnCalls` 由 `tests/e2e/fixtures/waterfall-env.js:66—67` 的桩写入（`const spawnCalls = []`／`spawn = (...args) => spawnCalls.push(args)`），而桩只在服务端 `routes.js:75—77` 解析目标后调 `reveal.js:23` 才触发，链路起点是 `WaterfallPage.vue:357—363` 的 `await fetch('/api/waterfall/reveal', …)`。**click 完成不保证这条链完成**——这正是 r4 自己在 §1.1 与 §5 给出的因果解释。若第二次 spawn 尚未落，`spawnCalls[1]` 为 `undefined`，`toEqual` 直接抛错。

r4 §6「越权范围外的同类发现」只登记了 `results-artist-groups:65`，未登记本处；§8.1 却以「三处改动各有可运行证据」为完备口径。二审已点名的第三处**既没修也没挂账**，属改动不完备。

### 1.3 扫描另发现同族三处（R2）

按 `requests[`／`.requests`／`spawnCalls`／`allTextContents` 全扫 `tests/e2e/**`，逐处判前置守卫是否由**载荷/服务端事实**派生：

| 位置 | 读取 | 前置守卫 | 判定 |
|---|---|---|---|
| `waterfall.spec.js:204/:209/:210` | `spawnCalls` | `:209` poll `length===1` | 有守卫 |
| `paging.spec.js:152/:153` | `spawnCalls` | `:152` poll `length===1` | 有守卫 |
| **`paging.spec.js:160`** | `spawnCalls[1]` | 无（只有 click） | **无守卫（R1）** |
| `results-restart.spec.js:15/:27` | `requests.at(-1)?.page`、`requests[0]?.page` | 自身即 poll | 有守卫 |
| **`results-source-filter.spec.js:33`** | `requests.at(-1).sources` | `:32` `toHaveText('已选 1 个来源')`＝客户端派生 | **无守卫（R2）** |
| **`results-source-filter.spec.js:38`** | `requests.at(-1).sources` | `:36` `toHaveText('已选 2 个来源')`＝客户端派生 | **无守卫（R2）** |
| **`results-source-filter.spec.js:49`** | `requests.at(-1).sources` | `:48` `toHaveText('全部来源')`＝客户端派生 | **无守卫（R2）** |
| `results-source-filter.spec.js:21` | `requests[0].sources` | `openResults` 末尾 `toHaveCount(20)`＝载荷派生 | 有守卫 |
| `results-paging.spec.js:27/:46/:62` | `requests` | 前句等 `data-page`／`toHaveCount`／画师名，均载荷派生 | 有守卫 |
| `results-search.spec.js:37/:48` | `requests.at(-1)` | 前句 `toHaveCount(3)`／`toHaveCount(20)`＝载荷派生 | 有守卫 |
| `results-search.spec.js:84→85` | `requests.at(-1)` | `:84` 先 poll `q` | 有守卫 |
| `results-session.spec.js:47` | `requests.at(-1).sources` | `leaveAndReturn` 末尾 `toHaveCount(count)`＝载荷派生 | 有守卫 |
| `platform-accounts.spec.js:69` | `fakeD.requests.slice(…)` | `:65` `toHaveCount(0,{timeout:5000})` 等停用生效 | 有守卫 |
| `dashboard-shell.spec.js:30/:225`、`panel-shell.spec.js:60/:63`、`row-state.spec.js:191`、`task-notes.spec.js:89`、`task-page.spec.js:164` | `allTextContents()` | 静态页签，或同一载荷下的 `toBeVisible`／`toHaveCount(n)` | 有守卫 |

R2 的因果在源码里可直接指到：`ResultsPage.vue:272—276` 的 `toggleSource` 是「先同步改 store，再 `load()` 发 fetch」；`ResultsSourceFilter.vue:48—50` 的 `countText` 只由 `allSelected`／`selected.length` 计算，**不依赖任何响应**。因此 `toHaveText('已选 1 个来源')` 可在请求尚未被路由拦截时通过，而 `requests.push` 只发生在 `_results-payload.js:116` 的路由回调里，是异步快照。三处读取与 R1 同族，且比 R1 更隐蔽（守卫看起来像服务端事实，实际是客户端派生）。

### 1.4 结论

「已知零等待读快照」这一类**未清干净**：一处是二审自己点名、r4 未修未挂账的（R1），三处是同族新发现（R2）。I1 判 **FAIL**。

## I2 红→绿复现 —— **通过**

判据：报告里的每一轮、每一例都能在日志里找到对应读数。下表全部由我从 `D:\tmp\` 读出（`ok` 行按 `^\s*ok\s+\d+\s+\[` 计数，不只读末行）。

### 2.1 全量轮次

| 日志 | 起（CreationTime） | `ok` 行数 | 末行原文 | 与报告比对 |
|---|---:|---:|---|---|
| `r4-round1.txt` | 15:41:27 | 227 | `227 passed (7.0m)` | 旧字节轮（早于 `waterfall` 16:11:02），不属「最终字节」证据 |
| `r4-round2.txt` | 15:47:29 | 227 | `227 passed (5.3m)` | 同上 |
| `r4-round3.txt` | 15:53:17 | 227 | `227 passed (5.2m)` | 同上 |
| `r4-round4.txt` | 15:59:03 | 227 | `227 passed (5.2m)` | 同上 |
| `r5-round1.txt` | 16:11:24 | 227 | `227 passed (1.5m)` | 报告「第 1 轮」✔ |
| `r5-round2.txt` | 16:13:44 | **226** | `1 failed` ＋ `226 passed (8.4m)` | 报告「第 2 轮 1 failed」✔ |
| `r5-round3.txt` | 16:23:22 | 227 | `227 passed (1.5m)` | 报告「第 3 轮」✔ |
| `r5-round4.txt` | 16:25:39 | 227 | `227 passed (1.5m)` | 报告「第 4 轮」✔ |
| `r5-round5.txt` | 16:27:56 | 227 | `227 passed (1.5m)` | 报告「第 5 轮」✔ |
| `r5-round6.txt` | 16:30:09 | 227 | `227 passed (1.5m)` | 报告「第 6 轮」✔ |
| `r6-round1.txt` | 16:37:28 | 227 | `227 passed (1.5m)` | r5 报告「第 1 轮」✔ |
| `r6-round2.txt` | 16:39:42 | 227 | `227 passed (1.5m)` | r5 报告「第 2 轮」✔ |
| `r6-round3.txt` | 16:41:57 | 227 | `227 passed (1.5m)` | r5 报告「第 3 轮」✔ |
| `r6-round4.txt` | 16:44:11 | 227 | `227 passed (1.5m)` | r5 报告「第 4 轮」✔ |

字节归属核对（mtime 实测）：`waterfall.spec.js` 16:11:02、`results-artist-groups.spec.js` 16:37:08。故 `r5-round1—6`（16:11:24 起）跑在三件已终版、groups 未改的字节上；`r6-round1—4`（16:37:28 起）跑在**四件全终版**字节上。r5 报告「4 轮均在最终字节上跑」成立；r4 报告「连续 4 轮＝第 3、4、5、6 轮」与日志一致。

### 2.2 第 2 轮失败详情逐字核对

`r5-round2.txt:233—260`：

```text
233:   1) [chromium] › tests\e2e\dashboard\results-artist-groups.spec.js:63:1 › 346/347 顺序沿用载荷稳定顺序…
235:     Error: expect(received).toEqual(expected) // deep equality
245:     + Array []
249:     > 66 |   expect(names.slice(0, 3)).toEqual(['画师001', '画师002', '画师003']);
252:       68 |   await expect(page.getByTestId('artist-group')).toHaveCount(20);
254:         at D:\program files\tools\codeg-YDP\tests\e2e\dashboard\results-artist-groups.spec.js:66:29
```

失败用例名、`Received: Array []`、`Expected` 五行、`:66:29` 与 r4 §2.2 逐字一致；`:252` 也确证失败当时 `toHaveCount(20)` 仍在 `names` 之后——即 r5 修法所针对的那一行。**一致。**

### 2.3 单例 ×10

| 日志 | 时间 | `ok` 行数 | `x`／`not ok` | 末行 |
|---|---:|---:|---:|---|
| `r4-rep-waterfall.txt` | 16:02:18 | 10 | 0 | `10 passed (2.7m)` |
| `r4-rep-paging.txt` | 16:06:01 | 10 | 0 | `10 passed (3.3m)` |
| `r4-rep-restart.txt` | 16:09:47 | 10 | 0 | `10 passed (3.3m)` |
| `r5-rep-waterfall.txt` | 16:33:00 | 10 | 0 | `10 passed (30.7s)` |
| `r6-rep-groups.txt` | 16:46:43 | 10 | 0 | `10 passed (30.7s)` |
| `r6-rep-waterfall.txt` | 16:47:51 | 10 | 0 | `10 passed (30.7s)` |
| `r6-rep-paging.txt` | 16:49:06 | 10 | 0 | `10 passed (30.7s)` |
| `r6-rep-restart.txt` | 16:50:14 | 10 | 0 | `10 passed (30.7s)` |

四个 `r6-rep-*` 的 SHA-256 各不相同，逐条 `ok` 行带不同耗时（如 groups `1.2s/1.3s/1.4s/1.0s/716ms/685ms`），不是同一产物复制。报告「四例各 10 passed」成立。

### 2.4 结论

每一轮、每一例都能在日志中定位，无编造、无跳轮。I2 判 **PASS**。

## I3 消费端反证 —— **通过（等待没有把断言改空）**

判据：等待只挪「读快照的时刻」，断言目标值必须原样为真；不得有 `retries`／`skip`／`test.slow()`／`describe.configure`／`expect.soft`／空断言。

1. **`spawnCalls` 仍须等于那一个数组**：`waterfall.spec.js:210—212` 仍 `toEqual([['explorer', ['/select,', `${env.libRoot}\\artistA\\100 artistA.png`], { detached: true, stdio: 'ignore' }]])`；`paging.spec.js:153—155` 仍是 p1 路径、`:160—162` 仍是 p0 路径。新增的只是 `length` 门。
2. **`requests` 仍须是第 3 页／第 1 页**：`results-restart.spec.js:15` `toBe(3)`、`:27` `toBe(1)`。`?.` 不构成弱化——`undefined !== 3`／`undefined !== 1`，请求缺失时同样判红，不会静默通过。
3. **画师名仍逐字断言**：`results-artist-groups.spec.js:67` 仍 `toEqual(['画师001','画师002','画师003'])`，`:68` 仍 `toBe('画师020')`。
4. **无放水开关**：`rg 'test\.skip|test\.slow|expect\.soft|describe\.configure|test\.fixme|\.only\('` 扫 `tests/e2e/**` **0 命中**；`retries` 只出现在 `playwright.config.js` 注释文字与 `_port-payload.js:6` 的错误文案字符串中，不是执行配置。`playwright.config.js` 全文实读只有 `testDir`／`use.baseURL`／`workers: 4`／`projects`／`webServer`，**无 `retries`、无 `expect.timeout` 覆盖**。
5. **`timeout: 5000` 不掩盖失败**：Playwright 默认 expect 超时即 5000 ms，配置未覆盖，故 `{ timeout: 5000 }` **等于默认值、不是放宽**；`expect.poll` 超时会在同一行以同一期望值抛错，且无 retries 兜底——超时即同用例、同断言、同岗位判红，与 r4 §5 的表述一致。
6. **`toHaveCount(20)` 只剩一处**：`results-artist-groups.spec.js` 内命中 1 行（`:65`），原 `:68` 已删。其余 spec 的 `toHaveCount(20)` 是各自用例的前置条件，不是同一断言的第二份。

I3 判 **PASS**。

## I4 增量资格 —— **通过（只动了申报的行）**

判据：按报告给的反推法自己复算，须得到报告给出的改前 SHA；算不出即说明有未申报改动。

反推在 `%TEMP%` 脚本内**内存完成**，未写仓库、未改候选。`waterfall.spec.js` 为混合行尾（305 处 CRLF、372 处 LF），故按字节级删除整行含 CRLF；其余三件全 LF。

| 文件 | 反推动作 | 反推字节／SHA | 报告值 | 结论 |
|---|---|---:|---|---|
| `waterfall.spec.js` | 删 `:209` 整行（含 CRLF） | 19914／`9d8210d1601286514c167c07060f75b3eab6f79b3205af76b20f66fc6c214da6` | r4 §7 同值 | ✔ 命中 |
| `paging.spec.js` | 删 `:152` 整行 | 18793／`16e2ec38a3dfbc9dceb18b0a4c3acff559a6c1d0f0d492339f7f7e9094a26746` | r4 §7 同值 | ✔ 命中 |
| `results-restart.spec.js` | `:15`／`:27` 还原同步读并去 `?.` | 1710／`217246c1bedd35475fbf1c33ee173ab16578949468a6efc4830c3f1b4de149a8` | r4 §7 同值 | ✔ 命中 |
| `results-artist-groups.spec.js` | `toHaveCount(20)` 移回 `names.at(-1)` 之后 | 10529／`6d83cda257e5ab325ec572c6a3f513f2cbec48104bdaad31a5abfbd0b3685d0e` | r5 §2 同值 | ✔ 命中 |

四份反推全部精确回到报告声明的改前字节，**没有未申报改动**。另：`r4` §4.2 的「19914 ＋ 78（一行 CRLF，含两格缩进）＝ 19992 B」经我按字节复核成立（`  await expect.poll(…)` 该行含 CRLF 恰 78 B）。

I4 判 **PASS**。

## 3 阻断项清单

### R1 · 第二次 spawn 断言仍零等待（违反第 1 条）

- **位置**：`tests/e2e/waterfall/paging.spec.js:160`（用例 `24 多页卡片定位`，`:159` click 之后）。
- **违反**：第 1 条「功能完整」——本增量声称把「零等待读异步快照」清到可运行证据级别，而二审增量 r2 K2.2 明确点名的 `paging.spec.js:158→159` 在最终字节上仍是 click 后同步读；既未修，也未按 r4 §6 的体例挂账。该处一旦抢读，`spawnCalls[1]` 为 `undefined`，同一用例会在同一断言处以另一种形态变红，gate 稳定性未真正解除。
- **必须怎么改**：在 `:159` 与 `:160` 之间插入一行等待，目标值一律不动：

```text
  await expect.poll(() => multi.spawnCalls.length, { timeout: 5000 }).toBe(2);
```

  `:160—162` 的 `toEqual(['explorer', ['/select,', …p0 artistA.png…], { detached: true, stdio: 'ignore' }])` 原样保留；不得改成 `toBeTruthy()`、不得加 `retries`／`skip`／`test.slow()`。
- **验收断言**：
  1. `npx.cmd playwright test tests/e2e/waterfall/paging.spec.js -g "多页卡片定位" --repeat-each=10` → `10 passed`，`not ok`=0；
  2. 全量 `npx.cmd playwright test tests/e2e/waterfall tests/e2e/dashboard` → `227 passed / 0 failed`，且末行由 playwright 自然打印（不停 webServer 取得）；
  3. 反推：删掉新增那一行后 SHA-256 必须回到 `ecd1f698…b32b`（18874 B）——若回不去，说明夹带了未申报改动。

### R2 · 来源筛选三处同步读路由日志（违反第 1 条）

- **位置**：`tests/e2e/dashboard/results-source-filter.spec.js:33`、`:38`、`:49`。
- **违反**：第 1 条「功能完整」——三处 `expect(routes.requests.at(-1).sources)` 读的是 `page.route` 回调里异步写入的数组（`_results-payload.js:116`），而其前置 `toHaveText('已选 N 个来源')`／`toHaveText('全部来源')` 由 `ResultsSourceFilter.vue:48—50` 纯客户端派生，`ResultsPage.vue:272—276` 先同步改 store 再发 fetch。守卫看起来是服务端事实，实际不保证请求已发出：`requests` 在 `:28`／`:45` 被 `reset()` 清空后，抢读会拿到 `undefined` 并抛 TypeError，与 R1 同族。三处均未挂账。
- **必须怎么改**：把三处一次性读改成等待同一目标值，断言值不变：

```text
:33  await expect.poll(() => routes.requests.at(-1)?.sources, { timeout: 5000 }).toBe('Y');
:38  await expect.poll(() => routes.requests.at(-1)?.sources, { timeout: 5000 }).toBe('Y,P');
:49  await expect.poll(() => routes.requests.at(-1)?.sources, { timeout: 5000 }).toBe('');
```

  该文件不在 r4／r5 的授权写集内，**需扩写集或另派持该文件授权的单子**；在本次增量收口前必须闭合，不能以「既有测试、与本增量无关」豁免（二审 r2 已确立：测试确定性欠账可另派，但不得豁免发生红态的当前验收轮）。
- **验收断言**：
  1. `npx.cmd playwright test tests/e2e/dashboard/results-source-filter.spec.js --repeat-each=10` → `10 passed`，`not ok`=0；
  2. 全量 e2e `227 passed / 0 failed`；
  3. 反推：三行还原为同步读后 SHA-256 必须回到 `d00b8294…` 之外的既定改前值（先由整改方在报告中给出该文件改前字节与 SHA，再按 I4 同法复算命中）。

## 4 观察项清单（不阻断）

| 编号 | 现象 | 证据 | 为什么不阻断 |
|---|---|---|---|
| O-1 | `node --test` 全量出现 1 次偶发红：`tests/integration/platform/sessions.test.js:105`「§3.1 同平台在途流程去重」期望 `awaiting` 实得 `verifying` | `D:\tmp\r5-node-final.txt`（UTF-16LE）：`pass 1022 / fail 1`，`+ 'verifying'` `- 'awaiting'`，`at sessions.test.js:112:10`；紧接 `r5-node-final2.txt`：`tests 1024 / pass 1023 / fail 0 / skipped 1` | 机制在源码可读：`login.js:144—166` 的 `setInterval` 每 `pollMs`（测试注入 15 ms）先置 `status='verifying'` 再 `await verify()`，`nologin` 下 verify 返回 `requires_login` 后回写 `'awaiting'`（`:153—159`）。GET 恰好落在这段窗口即读到 `verifying`。`sessions.test.js` mtime 2026-11-09，不在本轮写集，与本增量无因果；随后两次全量一红一绿亦与之相符。但它是 gate 稳定性的真实风险，记在此处，主控宜另立单定位（如等 `verifying→awaiting` 收敛后再断言），**不得因已交代过就免检**。 |
| O-2 | r4／r5 的绿色末行是在**手工停掉 webServer 之后**才由 playwright 打印的 | r4 §2.7 列出 6 轮 pid 与「停前 ok=227／not ok=0」；r5 §3 列出 4 轮 pid 与同一口径 | 逐例 `ok` 行完整（227 条）、`not ok`=0，没有任何用例被停服掩盖；teardown 挂住是本工程已登记的既有现象。但「227 passed」不是纯自然退出取得，属证据强度打折，宜在 PLAYBOOK 记为已知口径，后续收口优先取自然退出的轮次（二审 r2 已按此口径要求）。 |
| O-3 | r4 报告 §0 写「三处共 4 行」，而二审点名的是两个文件三处、r4 实际动的是三个文件四处 | r4 §1.1—§1.3 逐行列的确实是 waterfall:209、paging:152、restart:15、restart:27 四处 | 只是措辞与计数口径的表述差异，不影响字节与结论；真正的缺漏已按 R1 单列，不在此处重复扣分。 |
| O-4 | `paging.spec.js` 的第一处守卫用 `length===1` 之后紧跟 `toEqual([...])`，两处读同一数组 | `:152` poll 后 `:153` 立即同步读 | 两次读之间无 await、数组不再变化，不构成新的竞态；保留 `toEqual` 全量比对反而比只比长度更强，属正确写法。 |
| O-5 | `results-search.spec.js:84` 的 poll 未显式给 `timeout`，与本次三处 5000 写法不统一 | `:84` `await expect.poll(() => routes.requests.at(-1)?.q).toBe('画师 001');` | 默认即 5000 ms，语义等价；不属本次增量范围，仅记录写法不一致，不阻断。 |

## 5 五项逐条表态

1. **功能完整**：**不成立**。r4 修的三处、r5 补的一处都有可运行证据（I2／I3 复核通过），但二审已点名的 `paging.spec.js:160` 未修未挂账（R1），另有同族三处留在证据面（R2）；「这一类清干净」的口径未达成。
2. **模块化**：成立。改动全在 e2e spec 的等待点，未新增跨层依赖、未新增 `extends`、未引入模块级可变状态；四件 19992／18874／1784／10529 B 均 ≤20000 B，全树 `CODE_COUNT=0`。
3. **禁止补丁套补丁**：成立。未新建文件绕行、未加兼容层；`toHaveCount(20)` 由两处收敛为一处（`:65`），符合「同一事实不多处表示」。R2 的修法也应落在既有断言位置，不得另建 spec。
4. **禁止给不存在的东西加判定**：成立。`expect.poll` 等的是既有断言本就依赖的既有事实（`spawnCalls`、`requests`），未新增公开面、未加不可达分支、未为「以后可能」写回退；`{ timeout: 5000 }` 与默认值相同，不是新增校验。
5. **必须留下良好的修改空间**：基本成立，但 R1／R2 的存在说明「零等待读快照」这一事实仍散落在多处、需逐个补门。建议 R1／R2 整改时按同一形态（poll 长度/值 → 再比全量）一次收口，避免下一轮再以「又发现第四处」的形式返工。

**增量审结：I1 FAIL、I2 PASS、I3 PASS、I4 PASS；FAIL/2（R1、R2）。**

本报告为增量结论，不替代项目规定的终局全量二审。
