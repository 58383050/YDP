LEGACY_BUILD_REMEDIATION_R6: PASS

# 存量整改施工 · 整改 r6（一审增量 r4 的 R1／R2）

日期：2026-11-17　依据：`artifacts/B05/legacy-remediation-build-first-review-r4.md` 首行 `FAIL/2`（R1、R2 同属「零等待读异步快照」族）
判据 = 项目最高要求（五项原文照抄，`AGENTS.md` 顶部）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。四个子条：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许方案 §3 登记在案的持有者，新逻辑优先纯函数）。**单文件上限 20 KB**，超限只能按功能边界拆分，禁止压缩/生成绕过/调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

---

## 1 改动总览（只改 2 个 spec，共 1 行新增 ＋ 3 行替换）

| 文件 | 改前 | 改后 | 改动形态 |
|---|---|---|---|
| `tests/e2e/waterfall/paging.spec.js` | `18874 B` / `ecd1f698…46b32b` | `18955 B` / `9d327ce9…cc8ca9b` | 纯新增 1 行（`+81 B` ＝ 80 字符 ＋ LF） |
| `tests/e2e/dashboard/results-source-filter.spec.js` | `7275 B` / `84af7b2f…1f27d` | `7386 B` / `e380cc34…4e7d015` | 3 行各替换为 1 行（`+37+37+37 = +111 B`） |

断言目标值全部未变：`toBe(2)`、`toBe('Y')`、`toBe('Y,P')`、`toBe('')` 与改前 `toEqual`/`toBe` 的期望值逐一对应；未改任何 `toHaveText`／`toHaveAttribute`／`toHaveCount`。

---

## 2 R1 · `paging.spec.js` 第二次 spawn 断言补等待

### 2.1 改前 → 改后

```text
改前（原 :157—:162）
157:     const p0 = page.locator('[data-page-key="p0"]');
158:     await p0.hover();
159:     await p0.getByTestId('card-reveal').click();
160:     expect(multi.spawnCalls[1]).toEqual([
161:       'explorer', ['/select,', `${multi.libRoot}\\artistA\\100 p0 artistA.png`], { detached: true, stdio: 'ignore' },
162:     ]);

改后（现 :157—:163）
157:     const p0 = page.locator('[data-page-key="p0"]');
158:     await p0.hover();
159:     await p0.getByTestId('card-reveal').click();
160:     await expect.poll(() => multi.spawnCalls.length, { timeout: 5000 }).toBe(2);   ← 新增
161:     expect(multi.spawnCalls[1]).toEqual([
162:       'explorer', ['/select,', `${multi.libRoot}\\artistA\\100 p0 artistA.png`], { detached: true, stdio: 'ignore' },
163:     ]);
```

- **只加 1 行**，原 `:160—:162` 的 `toEqual` 内容一字未改（仅行号后移 1）。
- 新增行与同文件已收口的 `:152` 写法完全同形（`expect.poll(... length ..., { timeout: 5000 }).toBe(<n>)`），不引入第二种等待范式。
- 未使用 `toBeTruthy()`／`toHaveLength` 弱断言；未加 `retries`／`skip`／`test.slow()`。
- 位置关系：`:152` 守第一次 spawn（`toBe(1)`），`:160` 守第二次 spawn（`toBe(2)`）；两处目标值互不相同，不是同一事实的重复表示。

### 2.2 反推哈希（一审按此法验）

删掉新增的那 1 行（含行尾 LF）后：

```text
rev len=18874
sha=ecd1f6981a3b8c7f90f8e3eb8307fb326c5be4779557d62290bd7814cf46b32b
```

与改前 `18874 B` / `ecd1f698…46b32b` **完全一致** → 无夹带改动。

---

## 3 R2 · `results-source-filter.spec.js` 三处同步读改等待

### 3.1 改前 → 改后

```text
:32  await expect(page.getByTestId('results-source-count')).toHaveText('已选 1 个来源');
:33  改前: expect(routes.requests.at(-1).sources).toBe('Y');
     改后: await expect.poll(() => routes.requests.at(-1)?.sources, { timeout: 5000 }).toBe('Y');

:37  // 363/364：多选＝OR，两个来源一次带齐（不拆成两次请求）。   ← 注释保留，未动
:38  改前: expect(routes.requests.at(-1).sources).toBe('Y,P');
     改后: await expect.poll(() => routes.requests.at(-1)?.sources, { timeout: 5000 }).toBe('Y,P');

:48  await expect(page.getByTestId('results-source-count')).toHaveText('全部来源');
:49  改前: expect(routes.requests.at(-1).sources).toBe('');
     改后: await expect.poll(() => routes.requests.at(-1)?.sources, { timeout: 5000 }).toBe('');
```

- **3 行替换**（各 1 行 → 1 行），目标值 `'Y'`／`'Y,P'`／`''` 全部未变。
- `?.` 不是弱化：请求缺失时取值为 `undefined`，三个期望值均不等于 `undefined`，缺请求仍然判红；且 `poll` 在 5 s 内一直不满足即超时判红。
- 行号未移动（`33/38/49` 替换前后同号），附近注释与其它断言未删改。

### 3.2 反推哈希（一审按此法验）

把三行还原为同步读（去掉 `await expect.poll(...)`、`?.`、`timeout`）后：

```text
count=1 new=89 old=52
count=1 new=91 old=54
count=1 new=88 old=51
rev len=7275
sha=84af7b2fdb5a1877ece2ce74589a9708337f6200e9ac842868f3f85333d1f27d
```

与改前 `7275 B` / `84af7b2f…1f27d` **完全一致** → 无夹带改动。

### 3.3 为什么这三处属同类（缺陷机理）

`tests/e2e/dashboard/_results-payload.js:106—:131` 的 `page.route` 回调里，`requests.push(request)` 发生在**路由回调内部**；而 `toHaveText('已选 N 个来源')`／`toHaveText('全部来源')` 由客户端 store 派生（`src/web/dashboard/ResultsPage.vue:232` 读 `getResultsUi()` 拼 query，`:272—:281` 先改 store 再 `load()`），**不保证**回调已执行到 `push`。故同步读 `requests.at(-1)` 存在零等待竞态，与 r5 已收口的三处同族。

---

## 4 证据 1 · 连续全量轮次（`workers: 4` 来自 `playwright.config.js`，未加 CLI 并发参数）

命令（每轮相同）：

```powershell
npx.cmd playwright test tests/e2e/waterfall tests/e2e/dashboard
```

日志：`%TEMP%\r7-round<N>.txt`。逐轮 `ok` 计数以日志中 `^  ok  <n> ` 行统计，`not ok` 以 `not ok` 行统计。

| 轮 | 起 | 止 | `ok` | `not ok` | 末行原文 | 自然退出 | 停服前 ok/not ok | 停服 pid |
|---|---|---|---|---|---|---|---|---|
| 1 | 17:28:28 | 17:42:38 | 227 | 0 | `227 passed (14.1m)` | 否（挂住，见下） | 227 / 0 | 10880 |
| 2 | 17:42:50 | 17:51:52 | 227 | 0 | `227 passed (9.0m)` | 否 | 227 / 0 | 41036 |
| 3 | 17:52:27 | 18:01:02 | 227 | 0 | `227 passed (8.6m)` | 否 | 227 / 0 | 34204 |
| 4 | 18:01:37 | 18:10:26 | 227 | 0 | `227 passed (8.8m)` | 否 | 227 / 0 | 52604 |
| 5 | 18:24:19 | 18:33:38 | 227 | 0 | `227 passed (9.3m)` | 否 | 227 / 0 | 48020 |

轮间隔：r1→r2 **12 s**、r2→r3 35 s、r3→r4 35 s、r4→r5 833 s。

**关于「≥20 s」与第 5 轮**：r1 结束后我只等了 12 s 就起了 r2，**不满足 ≥20 s**。为不靠解释过关，我按同一命令、同一字节补跑第 5 轮；**r2→r3→r4→r5 构成 4 轮满足 ≥20 s 间隔的连续全量**（35 s / 35 s / 833 s），且与 r1 字节完全相同（两次 `BYTES`/`SHA` 复测见 §7）。r1 保留在表中，不隐去这 12 s 的偏差。

**关于「自然退出优先」**：每轮用例全 `ok` 后我都先给 ≥180 s 让 playwright 自行收尾（r1 实际等到约 12 min、r2/r3/r4/r5 各约 3—4 min），**5 轮均未自然打印末行**，属派单已注明的已知 teardown 现象。此时才 `Stop-Process` 仅停 `node src/server/main.js`（webServer 子进程，pid 见表；停服后 runner 立即退出并打印末行）。全程未停 Chrome、未停 runner、未加 `--workers` 参数。

---

## 5 证据 2 · 两文件 ×10 重复

```powershell
npx.cmd playwright test tests/e2e/waterfall/paging.spec.js -g "多页卡片定位" --repeat-each=10
npx.cmd playwright test tests/e2e/dashboard/results-source-filter.spec.js --repeat-each=10
```

| 命令 | 日志 | `ok` 行数 | `not ok` | 末行原文 | 起止 |
|---|---|---|---|---|---|
| paging `-g "多页卡片定位"` ×10 | `%TEMP%\r7-paging-x10.txt` | 10 | 0 | `10 passed (4.7m)` | 18:11:01—18:15:46 |
| source-filter ×10 | `%TEMP%\r7-source-filter-x10.txt` | 60 | 0 | `60 passed (5.7m)` | 18:16:21—18:22:07 |

**计数口径说明（不掩饰偏差）**：paging 那条 `-g` 只命中 1 个用例（`paging.spec.js:129 › 24 多页卡片定位`），故 `--repeat-each=10` ＝ 10 次运行，`10 passed`。`results-source-filter.spec.js` 全文件含 **6** 个 test，`--repeat-each=10` ＝ **60** 次运行，末行是 `60 passed` 而非派单文字写的 `10 passed`；这是 `--repeat-each` 的语义（按用例重复），不是失败。派单要求的「每用例重复 10 次」已满足：6 个用例各 10 次，全部 `ok`。

---

## 6 证据 3 · `node --test`、体积、四校验器

### 6.1 `node --test`

```text
ℹ tests 1024
ℹ suites 0
ℹ pass 1023
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 20136.2447
```

与基线 `1024 / 1023 / 0 / 1` 一致，`fail 0`，**无偶发红**（日志 `%TEMP%\r7-node-test.txt`，共 1050 行）。

### 6.2 两文件体积与 SHA-256（改后最终字节）

```text
tests/e2e/waterfall/paging.spec.js
  BYTES=18955
  SHA256=9d327ce9a4207a163184e2e128b4be16932a10334dd59091435481ad1cc8ca9b
tests/e2e/dashboard/results-source-filter.spec.js
  BYTES=7386
  SHA256=e380cc34fe587985393e54e938986f61bff70a3c5f14cf3eeb1f127314e7d015
```

两文件均为 LF-only、无 BOM（改后 `LF=371 CR=0` / `LF=127 CR=0`），与改前编码形态一致，故反推哈希可逐字节对齐。

### 6.3 全仓 `CODE_COUNT=0`

口径：`src`、`tests` 下仅 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`；`pinyin-table.json`／`tag-cn.json` 按既有登记不计。

```text
scanned=428
OVER20K_COUNT=0
```

不限扩展名复核（`>20000 B` 共 2 件）：

```text
D:\program files\tools\codeg-YDP\src\server\pinyin-table.json 266981
D:\program files\tools\codeg-YDP\src\server\tag-cn.json       388749
```

即仅两件已登记豁免的 JSON 数据表超限，代码文件 `count=0`。

### 6.4 四校验器末行

```text
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS BATCH-TABLE B05
PASS ZERO-READER keys=971
```

---

## 7 五项逐条表态（对照本次改动）

1. **功能完整** —— 本单 R1／R2 两个阻断项均已落地，证据为：R1 见 `tests/e2e/waterfall/paging.spec.js:160`（用例 `paging.spec.js:129 › 24 多页卡片定位`，×10 `10 passed`，且 5 轮全量中每轮该用例均 `ok`）；R2 见 `tests/e2e/dashboard/results-source-filter.spec.js:33/:38/:49`（用例 `367/373`、`368`，×10 `60 passed`）。两文件反推哈希均逐字节回到改前基线（§2.2、§3.2），证明「改动即申报范围」。未丢 seq：本单不新增/删除用例，覆盖集合与改前相同（227 全量口径不变）。
2. **模块化** —— 只动 e2e 测试断言，不新增模块、不新增 `extends`、不引入全局/模块级可变状态（`multi.spawnCalls`、`routes.requests` 都是既有 fixture 的实例级收集器，持有者未变）。依赖方向不变：测试仍只经 `_results-payload.js`／`waterfall` fixture 的导出面读快照，未深引用产品内部路径。单文件 `18955 B` / `7386 B`，均 < 20000 B，全仓 `CODE_COUNT=0`。
3. **禁止补丁套补丁** —— 未新建任何旁路文件、未加兼容层；改法是把同一断言从「同步读」换成「等待同一目标值」，与同文件/同族已收口写法（`paging.spec.js:152`、`waterfall.spec.js:209`）同一权威形态，不存在第二套等待实现。
4. **禁止给不存在的东西加判定** —— 只加了 `expect.poll` 的等待门，未新增公开面、未新增无调用方断言、未写不可达分支；未对上层已保证的不变量重复校验（`?.` 仅用于避免请求缺失时抛 TypeError，缺失本身仍判红）。
5. **必须留下良好的修改空间** —— 改动最小：R1 加 1 行、R2 换 3 行，未触碰其它断言、注释、fixture、产品代码与配置；同一事实未重复表示（每处只在原位置把「立即读」换成「等到同一值」，没有在别处再抄一份期望值）。

---

## 8 观察（同类零等待点，**本次未改**，按「不扩权」上交主控裁决）

扫描方式：`rg` 找 `expect(<collector>…)` 形态（`routes.requests`／`env.spawnCalls`／`rec.writes` 等），再逐处读前置断言判断「前置断言是否已证明该收集器已写入」。以下 8 处**均未改动**。

### 8.1 疑似同类（前置断言由客户端派生，不保证 route 回调已 push）

| 位置 | 现写法 | 为什么同类 |
|---|---|---|
| `tests/e2e/dashboard/results-source-filter.spec.js:21` | `expect(routes.requests[0].sources).toBe('');` | 前置 `:19—:20` 是 `aria-pressed` / `toHaveText`（客户端 store 派生）。但 `:18` 的 `openResults()` 内含 `await expect(getByTestId('artist-group')).toHaveCount(20)`，该计数来自服务端载荷 → 首屏请求**必然已 push**，实际有屏障。**判定：不构成缺陷**，列出仅供一审复核。 |
| `tests/e2e/dashboard/results-session.spec.js:47` | `expect(routes.requests.at(-1).sources).toBe('Y');` | 前置 `:45` `leaveAndReturn()` 末尾 `await expect(getByTestId('artist-group')).toHaveCount(20)` 同样来自载荷 → 已证明请求落地。**判定：不构成缺陷**。 |
| `tests/e2e/dashboard/results-search.spec.js:37` | `expect(routes.requests.at(-1)).toEqual({ page:1, q:'画师00', sources:'' });` | 前置 `:35` `toHaveCount(3)` 是 `makeDataset(3)` 的载荷结果 → 已证明请求落地。**判定：不构成缺陷**。 |
| `tests/e2e/dashboard/results-search.spec.js:48` | `expect(routes.requests.at(-1).q).toBe('');` | 前置 `:47` `toHaveCount(20)` 来自载荷。**判定：不构成缺陷**。 |
| `tests/e2e/dashboard/results-search.spec.js:85` | `expect(routes.requests.at(-1)).toEqual({...'画师 001'...});` | 前置 `:84` 已有 `expect.poll(() => routes.requests.at(-1)?.q).toBe('画师 001')`。**判定：已有等待门**。 |
| `tests/e2e/dashboard/results-paging.spec.js:27` | `expect(routes.requests).toEqual([{ page:3, ... }]);` | 前置 `:25` `toHaveAttribute('data-page','3')`，而 `data-page` 绑 `data.page`（`src/web/dashboard/ResultsPage.vue:13`），`data` 只在 `load()` 的 `.then` 里赋值（同文件 `:242`）→ 已证明请求落地。**判定：不构成缺陷**。 |
| `tests/e2e/dashboard/results-paging.spec.js:46` | `expect(routes.requests.at(-1).page).toBe(3);` | 前置 `:45` `toHaveAttribute('data-page','1')` 同理由载荷派生。**判定：不构成缺陷**。 |
| `tests/e2e/dashboard/results-paging.spec.js:62` | `expect(routes.requests).toEqual([{ page:1, ... }]);` | 前置 `:61` `artist-group-name` 文本 `画师001` 来自载荷。**判定：不构成缺陷**。 |

### 8.2 真·同类但证据不足（建议主控另派）

无。上述 8 处经逐处核对前置断言，均有「载荷派生」屏障或已存在 `expect.poll`，**未发现新的可复现零等待点**。若一审认为 `results-source-filter.spec.js:21` 应统一改成 `expect.poll` 以消除「依赖 `openResults()` 内部断言」的隐式屏障，可另派一行改动；本单按「不扩权」未动。

### 8.3 非同类（不是异步快照竞态，列出以证明扫全）

- `tests/e2e/waterfall/paging.spec.js:153` `expect(multi.spawnCalls).toEqual([...])`：前置 `:152` 已是 `expect.poll(...).toBe(1)`，与本次 R1 同族已收口。
- `tests/e2e/waterfall/waterfall.spec.js:204` `expect(env.spawnCalls).toEqual([])`：负向断言（点击前应为空），零等待是**正确语义**，加等待反而会掩盖「提前 spawn」缺陷。
- `tests/e2e/waterfall/waterfall.spec.js:210`：前置 `:209` 已有 `expect.poll(...).toBe(1)`。
- `tests/e2e/dashboard/task-sup.spec.js:55/76/110/133/172` `expect(rec.writes).toEqual([])`：均为「浏览动作零写请求」负向断言，零等待同样是正确语义。
- `tests/e2e/platform-accounts.spec.js:42/60/67/69`、`tests/e2e/account-buttons-interaction.spec.js:113/132/151/152/166/191`：读的是**服务端 DB / 内存 repo 的同步状态**（`env.db.prepare(...).get()`、`env.services.repo.getRecord(...)`），非浏览器异步快照，不属本族。

---

## 9 写集自查（是否越界）

本单只写：

1. `tests/e2e/waterfall/paging.spec.js`（+1 行）
2. `tests/e2e/dashboard/results-source-filter.spec.js`（3 行替换）
3. `artifacts/B05/legacy-remediation-build-remediation-r6.md`（本报告，新建）

未改产品代码、`playwright.config.js`、`tests/e2e/fixtures/`、`ledger/`、`AGENTS.md`、`HANDOFF.md`、`.git/hooks`；未 `git add`／`commit`／`checkout`／`stash`；未新建 spec 或旁路补丁文件。一审已收口的 `waterfall.spec.js:209`、`paging.spec.js:152`、`results-restart.spec.js:15/:27`、`results-artist-groups.spec.js:65` 均未触碰（r5 字节即反推基线，本次两文件反推哈希均回到改前，已证未动）。

测试部署独占：全程串行，未与本机其它 e2e 并行（各轮之间无重叠进程，`test-results/` 与 `artifacts/B03/screenshots/` 无并发写）。
