LEGACY_BUILD_FIRST_REVIEW_INCREMENTAL_R5: PASS/6

# 存量整改施工 · 一审增量 r5（判 r6 是否闭合 R1／R2）

判据 = 项目最高要求（五项原文照抄）：
1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）；单文件 ≤20000 B。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

日期：2026-11-17。范围＝整改 r6 是否闭合一审增量 r4 的 R1／R2，及有无新增违规。本单**未运行构建／`node --test`／playwright**（派单禁止），结论全部来自实读字节、实读 `D:\tmp\` 日志、内存复算。

## 0 审结与候选

- 唯一交付物为本报告；未改任何 spec／产品码／配置／`ledger/`／`AGENTS.md`／`HANDOFF.md`；未执行 `git add/commit/checkout/stash`。
- **R1 闭合、R2 闭合**，未发现新增阻断。
- 我独立实测的当前字节（与 r6 报告、派单表逐字一致）：

| 文件 | 字节 | SHA-256 | 行尾 | mtime |
|---|---:|---|---|---|
| `tests/e2e/waterfall/paging.spec.js` | 18955 | `9d327ce9a4207a163184e2e128b4be16932a10334dd59091435481ad1cc8ca9b` | LF 371 / CRLF 0 / 无 BOM | 17:27:50 |
| `tests/e2e/dashboard/results-source-filter.spec.js` | 7386 | `e380cc34fe587985393e54e938986f61bff70a3c5f14cf3eeb1f127314e7d015` | LF 127 / CRLF 0 / 无 BOM | 17:27:53 |
| `tests/e2e/waterfall/waterfall.spec.js` | 19992 | `200467d048172788b50b867932a9747e364336f3a526469af80a2df6bff9c13f` | — | 16:11:02（未动） |
| `tests/e2e/dashboard/results-restart.spec.js` | 1784 | `c0dca617080aac8720a1e42c628905b57f8e9e2f7d61fca0e43d818114ff52bd` | — | 15:34:03（未动） |
| `tests/e2e/dashboard/results-artist-groups.spec.js` | 10529 | `d00b8294d86aa9527cc33fded6ae24e6b20a1f32443efbe707f8e641c803c32c` | — | 16:37:08（未动） |

两件改动文件均 ≤20000 B；`src`、`tests` 全树按钩子同口径实测 **CODE_COUNT=0**。改动窗口（17:10 之后）内 `src/`、`tests/`、`tools/`、`ledger/`、`playwright.config.js`、`.git/hooks/pre-commit` 只有上述两件被写（`HANDOFF.md` 18:36 由主控更新，非施工写集）；`tests/e2e` 今日无新建文件（唯一新建件 `preview-keys.spec.js` 建于 03:28，早于本整改）。`playwright.config.js` mtime 14:41:55、2318 B，未被本轮触碰。**无新增文件充当「补丁文件套补丁」。**

## I1 改动完备性 —— **通过**

### 1.1 R1：`paging.spec.js:160` 确有等待，且位置、内容都对

实读 `:156—:163`：

```text
156:     // 对照 p0：同一条链按页匹配，取 p0 自己的文件
157:     const p0 = page.locator('[data-page-key="p0"]');
158:     await p0.hover();
159:     await p0.getByTestId('card-reveal').click();
160:     await expect.poll(() => multi.spawnCalls.length, { timeout: 5000 }).toBe(2);
161:     expect(multi.spawnCalls[1]).toEqual([
162:       'explorer', ['/select,', `${multi.libRoot}\\artistA\\100 p0 artistA.png`], { detached: true, stdio: 'ignore' },
163:     ]);
```

- 位置：`:159` click 之后、`:161` `toEqual` 之前。✔
- 目标值 `toBe(2)`：与 `:152` 的 `toBe(1)` 分别守第一、第二次 spawn，不是同一事实的重复表示。✔
- `:161—:163` 的 `toEqual` 内容与一审 r4 记录的改前逐字相同（`'explorer'`、`['/select,', \`${multi.libRoot}\\artistA\\100 p0 artistA.png\`]`、`{ detached: true, stdio: 'ignore' }`）。✔

### 1.2 R2：`results-source-filter.spec.js` 三处均改为等待，目标值与邻行未动

```text
32:   await expect(page.getByTestId('results-source-count')).toHaveText('已选 1 个来源');
33:   await expect.poll(() => routes.requests.at(-1)?.sources, { timeout: 5000 }).toBe('Y');
35:   await page.getByTestId('results-source-P').click();
36:   await expect(page.getByTestId('results-source-count')).toHaveText('已选 2 个来源');
37:   // 363/364：多选＝OR，两个来源一次带齐（不拆成两次请求）。
38:   await expect.poll(() => routes.requests.at(-1)?.sources, { timeout: 5000 }).toBe('Y,P');
47:   await expect(page.getByTestId('results-source-all')).toHaveAttribute('aria-pressed', 'true');
48:   await expect(page.getByTestId('results-source-count')).toHaveText('全部来源');
49:   await expect.poll(() => routes.requests.at(-1)?.sources, { timeout: 5000 }).toBe('');
```

- 三处 `toBe` 目标值分别为 `'Y'`／`'Y,P'`／`''`，与改前一致。✔
- `:37` 注释原样保留。✔
- 邻近 `toHaveText`（`:32`／`:36`／`:48`）与 `toHaveAttribute`（`:30`／`:31`／`:47`）未改。✔

### 1.3 未引入第二套等待范式、未出现弱断言

- 两文件的 `expect.poll` 全部是 `expect.poll(() => <既有收集器>, { timeout: 5000 }).toBe(<具体值>)` 一种形态（`paging:152/:160`、`source-filter:33/:38/:49`），与已收口的 `waterfall:209`、`results-restart:15/:27` 同形。
- 新增行里没有 `toBeTruthy()`／`toHaveLength`／`toBeGreaterThan` 之类弱断言。
- 全仓 `rg 'toBeTruthy|toHaveLength'` 的 5 处命中均在本次未触碰的既有文件（`results-kpi.spec.js:162—164/:173`、`source-manager.spec.js:198`，mtime 分别为 11:22:41／11-09），与 R1／R2 无关，不是本次引入。

### 1.4 r6 §8「另有 8 处同类候选均有载荷派生屏障」——抽验成立

逐条实读前置断言，并核屏障是否真由载荷派生（关键前提：`data-page` 只由载荷赋值——`ResultsPage.vue:13` 绑 `data.page`，`this.data = data` 仅在 `load()` 的 `.then`（`:242`）里发生，`setResultsPage` 只改 `ui.page` 供下次请求用，不回写 `data`）：

| 位置 | 前置屏障 | 是否载荷派生 | 结论 |
|---|---|---|---|
| `results-source-filter.spec.js:21` | `openResults()` 内 `:13` `toHaveCount(20)` | 是（分组来自载荷） | 不构成缺陷 ✔ |
| `results-session.spec.js:47` | `:45` `leaveAndReturn()` 末尾 `:34` `toHaveCount(20)` | 是 | 不构成缺陷 ✔ |
| `results-paging.spec.js:27` | `:25` `toHaveAttribute('data-page','3')` | 是（`data.page` 仅由载荷写） | 不构成缺陷 ✔ |
| `results-paging.spec.js:46` | `:45` `toHaveAttribute('data-page','1')` | 是 | 不构成缺陷 ✔ |
| `results-paging.spec.js:62` | `:61` 画师名 `toHaveText('画师001')` | 是 | 不构成缺陷 ✔ |
| `results-search.spec.js:37` | `:35` `toHaveCount(3)`（`makeDataset(3)`） | 是 | 不构成缺陷 ✔ |
| `results-search.spec.js:48` | `:47` `toHaveCount(20)` | 是 | 不构成缺陷 ✔ |
| `results-search.spec.js:85` | `:84` 已有 `expect.poll(() => requests.at(-1)?.q)` | 已有等待门 | 不构成缺陷 ✔ |

另核 r6 §8.3 的「非同类」判定：`waterfall:204` 与 `task-sup.spec.js:55/76/110/133/172` 的 `toEqual([])` 是**点击前的负向断言**（零等待是正确语义，加等待反而会掩盖提前 spawn／提前写），`platform-accounts.spec.js:42/60/67/69` 读服务端 DB 同步状态，均非浏览器异步快照。判定成立。✔

`rg` 全扫 `tests/e2e/**` 的收集器读取面（`requests`／`spawnCalls`／`writes`／`held`／`fakeD.requests`），除上表外未发现新的「守卫由客户端派生」点。**结论：I1 通过，无新增阻断。**

## I2 红→绿复现 —— **通过**

日志均为 UTF-16LE（字节头 `FF FE`），按该编码解码。`ok` 行按 `^\s*ok\s+\d+\s+\[` 计数。

### 2.1 五轮全量

| 轮 | 日志 | 起（START） | 止（END） | `ok` | 唯一 id | `x`／`not ok` | 末行原文 | 表内一致 |
|---|---|---:|---:|---:|---:|---:|---|---|
| 1 | `r7-round1.txt` | 17:28:28 | 17:42:38 | 227 | 1—227 | 0／0 | `227 passed (14.1m)` | ✔ |
| 2 | `r7-round2.txt` | 17:42:50 | 17:51:52 | 227 | 1—227 | 0／0 | `227 passed (9.0m)` | ✔ |
| 3 | `r7-round3.txt` | 17:52:27 | 18:01:02 | 227 | 1—227 | 0／0 | `227 passed (8.6m)` | ✔ |
| 4 | `r7-round4.txt` | 18:01:37 | 18:10:26 | 227 | 1—227 | 0／0 | `227 passed (8.8m)` | ✔ |
| 5 | `r7-round5.txt` | 18:24:19 | 18:33:38 | 227 | 1—227 | 0／0 | `227 passed (9.3m)` | ✔ |

每轮 `ok` 编号 1—227 无重号、无缺号，用例名去重后也是 227 条——不是同一批行重复计数。末行耗时与 r6 §4 表格逐字相同。

轮间隔实测：r1→r2 **12 s**、r2→r3 35 s、r3→r4 35 s、r4→r5 833 s。

### 2.2 「12 s 自曝 + 补跑第 5 轮」是否成立

- 自曝属实：`r7-round1` 的 END 17:42:38 与 `r7-round2` 的 START 17:42:50 相差 12 s，r6 §4 主动写明「不满足 ≥20 s」，未隐去。
- 补跑属实：`r7-round5` 起于 18:24:19，与 r4 的 END 18:10:26 相隔 833 s，命令、字节、并发与前三轮相同（同一 `npx.cmd playwright test tests/e2e/waterfall tests/e2e/dashboard`，`workers: 4` 来自 config）。
- **成立**：r2→r3→r4→r5 是四轮间隔 35 s／35 s／833 s、均 ≥20 s 的连续全量，每轮 227 `ok`／0 `not ok`。补跑不是「凑数」——它替换的是唯一一轮不合规的间隔，而不是替换掉一轮红；r1 本身也是全绿，保留在表内只是不把它计入合规连续。
- 字节一致性：两文件 mtime 为 17:27:50／17:27:53，早于 r1 的 17:28:28，五轮跑在同一候选上；我实测的 SHA 与 r6 §6.2 相同，日志期间无漂移。

### 2.3 两文件 ×10

| 日志 | 起 | 止 | `ok` | 分布 | 末行 |
|---|---|---:|---|---|---|
| `r7-paging-x10.txt` | 18:11:01 | 18:15:46 | 10 | `paging.spec.js:129` ×10 | `10 passed (4.7m)` |
| `r7-source-filter-x10.txt` | 18:16:21 | 18:22:07 | **60** | 6 个 test ×10（`:17`／`:26`／`:41`／`:52`／`:73`／`:120` 各 10） | `60 passed (5.7m)` |

r6 §5 的计数口径解释**与 `--repeat-each` 语义一致**：该参数按「匹配到的用例」各重复 N 次，不是按文件。`-g "多页卡片定位"` 只命中 1 个 test → 10；整文件 6 个 test（`rg -c '^test\('` 实测 6）→ 60。派单要求的「每用例 10 次」在两条命令上都满足，且 60 条 `ok` 的分布恰好每 test 10 次。

### 2.4 停服取末行

五轮日志尾均为 `ok 227` → `227 passed (…)` → `EXITCODE=0` → `END: …`，日志内无停服记录行（`KILLED` 等 0 命中）；停服 pid 只出现在 r6 §4 表中，而该表 pid 与各轮日志首行 `[WebServer] (node:<pid>)` 逐一吻合（10880／41036／34204／52604／48020）。停前 `ok=227／not ok=0` 与日志逐例计数一致。

判：在「用例全 `ok`、`not ok`=0、227 个 id 无缺号」前提下，停 webServer 后由 runner 打印末行**可接受**——没有任何用例被停服掩盖，停的只是 `node src/server/main.js` 子进程，不是 runner、不是 Chrome。证据强度打折之处已写入观察项 O-2。

## I3 消费端反证 —— **通过**

1. **九个等待点期望值全为真值断言**：
   - `waterfall:209` `toBe(1)`；`paging:152` `toBe(1)`；`paging:160` `toBe(2)`；
   - `results-restart:15` `toBe(3)`、`:27` `toBe(1)`；
   - `results-artist-groups:65` 是 `toHaveCount(20)`（数值断言，非「存在即可」）；
   - `source-filter:33` `toBe('Y')`、`:38` `toBe('Y,P')`、`:49` `toBe('')`。
   没有一处退化成 `toBeTruthy()`／`toHaveLength`／`toBeDefined()`。
2. **`?.` 不构成弱化**：`results-restart:15/:27` 与 `source-filter:33/:38/:49` 用 `requests.at(-1)?.page`／`?.sources`。请求缺失时取值为 `undefined`，而 `undefined !== 3`／`!== 1`／`!== 'Y'`／`!== 'Y,P'`／`!== ''`，仍然判红；`?.` 只是把「数组空时抛 TypeError」换成「断言不满足」，判定结果相同且 poll 在 5000 ms 内持续重试。`paging:160` 用 `length` 比较，不涉及 `?.`。
3. **无放水开关**：`rg 'test\.skip|test\.slow|expect\.soft|describe\.configure|test\.fixme|\.only\('` 扫 `tests/e2e/**` **0 命中**。
4. **`retries` 仍不在执行配置**：全仓 `retries` 仅两处——`playwright.config.js:20` 的注释文字与 `_port-payload.js:6` 的错误文案字符串。config 实读只有 `testDir`／`use.baseURL`／`workers: 4`／`projects`／`webServer`，无 `retries`、无 `expect.timeout` 覆盖（故 `{ timeout: 5000 }` 等于默认值，不是放宽）。

## I4 增量资格 —— **通过（六项反推全部命中）**

反推在 `%TEMP%` 脚本内内存完成，未写仓库。两件改动文件均为 LF-only、无 BOM，可逐字节对齐。

| # | 文件 | 当前字节／SHA | 反推动作 | 反推字节／SHA | 命中基线 |
|---|---|---|---:|---|---|
| 1 | `paging.spec.js` | 18955／`9d327ce9…cc8ca9b` | 删 `:160` 整行 | 18874／`ecd1f6981a3b8c7f90f8e3eb8307fb326c5be4779557d62290bd7814cf46b32b` | ✔ |
| 2 | `paging.spec.js` | 同上 | 再删 `:152` 整行 | 18793／`16e2ec38a3dfbc9dceb18b0a4c3acff559a6c1d0f0d492339f7f7e9094a26746` | ✔ |
| 3 | `results-source-filter.spec.js` | 7386／`e380cc34…4e7d015` | 三行还原同步读 | 7275／`84af7b2fdb5a1877ece2ce74589a9708337f6200e9ac842868f3f85333d1f27d` | ✔ |
| 4 | `waterfall.spec.js` | 19992／`200467d0…9c13f` | 删 `:209` 整行（含 CRLF） | 19914／`9d8210d1601286514c167c07060f75b3eab6f79b3205af76b20f66fc6c214da6` | ✔ |
| 5 | `results-restart.spec.js` | 1784／`c0dca617…52bd` | `:15`／`:27` 还原同步读去 `?.` | 1710／`217246c1bedd35475fbf1c33ee173ab16578949468a6efc4830c3f1b4de149a8` | ✔ |
| 6 | `results-artist-groups.spec.js` | 10529／`d00b8294…c32c` | `toHaveCount(20)` 移回 `names.at(-1)` 之后 | 10529／`6d83cda257e5ab325ec572c6a3f513f2cbec48104bdaad31a5abfbd0b3685d0e` | ✔ |

- 第 1 行证明 R1 只加了 1 行（`+81 B`＝80 字符＋LF），无夹带。
- 第 2 行同时证明一审 r4 已收口的 `paging:152` 未被二次改动（回到 18793 基线）。
- 第 3 行证明 R2 三处仅「同步读 → poll」等价替换，无其它改动。
- 第 4—6 行证明一审 r4 已收口的另三件字节未动（反推值等于各自改前基线）。

## 3 阻断项清单

**无。** R1、R2 均已闭合，未发现新增阻断。

## 4 观察项清单（不阻断）

| 编号 | 现象 | 证据 | 为什么不阻断 |
|---|---|---|---|
| O-1 | r6 §8 的「8 处同类候选」中有 1 处（`results-source-filter.spec.js:21`）依赖的是 `openResults()` **内部**的 `toHaveCount(20)`，而不是本用例自己的断言 | `:18` `const routes = await openResults(page);`；屏障在 `:13` | 屏障真实存在且由载荷派生（`artist-group` 计数来自服务端响应），不是客户端 store 派生；`toHaveCount` 自身会自动重试，语义等价于一个等待门。只是「隐式」——若日后有人改 `openResults` 删掉那行，`:21` 会静默失去屏障。建议（不阻断）在 `:21` 前补一行显式 poll，使屏障与被守护的断言同处一屏。 |
| O-2 | 五轮末行均由「停 `node src/server/main.js` 后 runner 打印」取得，不是自然退出 | 五轮日志尾为 `EXITCODE=0`＋`END`，无停服行；停服 pid 仅见于 r6 §4 表，与各轮首行 `[WebServer] (node:<pid>)` 逐一吻合 | 227 个 `ok` id 1—227 无缺号、`not ok`=0，停的只是 webServer 子进程，未停 runner／Chrome，没有任何用例被掩盖。但「227 passed」不是纯自然退出产物，证据强度打折；后续终局闸优先取自然退出轮次。 |
| O-3 | 五轮耗时 14.1m／9.0m／8.6m／8.8m／9.3m，长于 r5 四轮的 1.5m，也长于 r4 六轮的 5.2—7.0m | 日志末行原文（`r7-round1…5`、`r5-round1…6`、`r4-round1…4`） | 各轮 `ok` 均为 227、无重试、无失败；耗时差异来自每轮等待 playwright 自行收尾（r6 §4 述 r1 等了约 12 min）与本机负载，不是用例重跑或 retries。记录以备日后对比 gate 时长。 |
| O-4 | 派单称五轮与两条重复「各带 `.err.txt`」，实际 `D:\tmp\` 下 `r7-*.err.txt` 均不存在 | 逐个 `Test-Path` 为 false | stderr 内容已在 `.txt` 内（PowerShell 用 `2>&1` 重定向，首部可见 `[WebServer] … NO_COLOR` 警告与 `NativeCommandError` 包装），信息未丢；仅派单描述与落盘形态不符，不影响判据。 |
| O-5 | `results-search.spec.js:84` 的 poll 未显式写 `{ timeout: 5000 }`，与本次五处写法不统一 | `:84` `await expect.poll(() => routes.requests.at(-1)?.q).toBe('画师 001');` | 默认即 5000 ms，语义等价；该行不在本次写集，属既有写法。仅记录，不阻断。 |
| O-6 | `r7-source-filter-x10` 末行是 `60 passed` 而非派单文字预期的 `10 passed` | 日志 60 条 `ok`，6 个 test 各 10 次 | `--repeat-each` 按用例重复，整文件 6 个 test ×10＝60，与派单「每用例重复 10 次」的本意一致；r6 §5 已主动写明该差异，不是掩盖。仅派单文字与语义不符。 |

## 5 五项逐条表态

1. **功能完整**：成立。R1 的 `paging.spec.js:160` 有可运行证据（×10 `10 passed`，且五轮全量中该用例每轮 `ok`）；R2 的 `results-source-filter.spec.js:33/:38/:49` 有可运行证据（整文件 ×10 `60 passed`，6 个 test 各 10 次）。覆盖集合未变（227 全量口径不变），未丢 seq。
2. **模块化**：成立。只动两个 e2e spec 的断言时序，未新增模块／`extends`／模块级可变状态（`multi.spawnCalls`、`routes.requests` 都是既有 fixture 的实例级收集器，持有者未变）；依赖方向不变，仍经 fixture 导出面读快照，未深引用产品内部路径。18955 B／7386 B 均 < 20000 B，全树 `CODE_COUNT=0`。
3. **禁止补丁套补丁**：成立。未新建旁路文件、未加兼容层；改法是把同一断言从「同步读」换成「等到同一值」，与同族已收口写法同一形态，不存在第二套等待实现，也没有第二个权威断言副本。
4. **禁止给不存在的东西加判定**：成立。只加了 `expect.poll` 等待门，未新增公开面、无调用方断言或不可达分支；`?.` 仅避免请求缺失时抛 TypeError，缺失本身仍判红；`{ timeout: 5000 }` 等于默认值，不是新增校验。
5. **必须留下良好的修改空间**：成立。R1 加 1 行、R2 换 3 行，未触碰其它断言、注释、fixture、产品码与配置；每处只在原位置把「立即读」换成「等到同一值」，同一事实没有第二处表示。

**增量审结：I1 PASS、I2 PASS、I3 PASS、I4 PASS；R1 闭合、R2 闭合；无新增阻断。PASS/6（6 条观察，均不阻断）。**

本报告为增量结论，不替代项目规定的终局全量二审。
