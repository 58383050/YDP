LEGACY_BUILD_REMEDIATION_R4: PASS（4 轮连续全绿；另 1 轮同域偶发失败如实登记）

# 存量整改施工 · 整改 r4 —— 三条用例补等待（零等待读异步快照）

日期：2026-11-17。依据：二审增量 r2 `FAIL/1`（`artifacts/B05/legacy-remediation-build-second-review-r2.md`），唯一阻断项 R2（gate 稳定性），解除判据「本会话实跑取得 227 passed / 0 failed」。

授权写集：`tests/e2e/waterfall/waterfall.spec.js`、`tests/e2e/waterfall/paging.spec.js`、`tests/e2e/dashboard/results-restart.spec.js`、本报告。未改：产品代码、`playwright.config.js`、`tests/e2e/fixtures/proof.js`、`ledger/`、`AGENTS.md`、`HANDOFF.md`、`.git/hooks`；无 `git add`／`commit`／`checkout`／`stash`。

## 0 结论

| 项 | 结果 |
|---|---|
| 改动 | 三处共 4 行：2 行插入 `expect.poll`，2 行把同步读改为 `expect.poll`；断言语义、目标值、数组内容、顺序一字未改 |
| 连续 4 轮全量（最终字节） | 第 3、4、5、6 轮：`227 passed` ×4，`0 failed` |
| 轮外失败（如实登记） | 第 2 轮 `226 passed / 1 failed`：`results-artist-groups.spec.js:66`（同类零等待，在本单授权写集之外，未修） |
| 三条用例各 10 次 | 10 passed ×3 |
| `node --test` | `tests 1024 / pass 1023 / fail 0 / skipped 1` |
| 体积 | 19992 B / 18874 B / 1784 B，均 ≤20000 B；`CODE_COUNT=0` |
| 四校验器 | `PASS V1–V7`／`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`／`PASS BATCH-TABLE B05`／`PASS ZERO-READER keys=971` |

最终字节（本次验收对象）：

| 文件 | 字节 | SHA-256 |
|---|---:|---|
| `tests/e2e/waterfall/waterfall.spec.js` | 19992 | `200467d048172788b50b867932a9747e364336f3a526469af80a2df6bff9c13f` |
| `tests/e2e/waterfall/paging.spec.js` | 18874 | `ecd1f6981a3b8c7f90f8e3eb8307fb326c5be4779557d62290bd7814cf46b32b` |
| `tests/e2e/dashboard/results-restart.spec.js` | 1784 | `c0dca617080aac8720a1e42c628905b57f8e9e2f7d61fca0e43d818114ff52bd` |

## 1 三处逐行改前 → 改后

### 1.1 `tests/e2e/waterfall/waterfall.spec.js`（seq 24）

改前 `:207—:209`：

```text
207:   await firstCard.getByTestId('card-reveal').click();
208:   // 服务端 spawn 数组参数（无 shell 拼接）：explorer /select,<library_root+rel_path>
209:   expect(env.spawnCalls).toEqual([
```

改后 `:207—:212`（新增行为 `:209`）：

```text
207:   await firstCard.getByTestId('card-reveal').click();
208:   // 服务端 spawn 数组参数（无 shell 拼接）：explorer /select,<library_root+rel_path>
209:   await expect.poll(() => env.spawnCalls.length, { timeout: 5000 }).toBe(1);
210:   expect(env.spawnCalls).toEqual([
211:     ['explorer', ['/select,', `${env.libRoot}\\artistA\\100 artistA.png`], { detached: true, stdio: 'ignore' }],
212:   ]);
```

### 1.2 `tests/e2e/waterfall/paging.spec.js`（seq 24 多页）

改前 `:151—:153`：

```text
151:     await p1.getByTestId('card-reveal').click();
152:     expect(multi.spawnCalls).toEqual([
153:       ['explorer', ['/select,', `${multi.libRoot}\\artistA\\100 p1 artistA.png`], { detached: true, stdio: 'ignore' }],
```

改后 `:151—:155`（新增行为 `:152`）：

```text
151:     await p1.getByTestId('card-reveal').click();
152:     await expect.poll(() => multi.spawnCalls.length, { timeout: 5000 }).toBe(1);
153:     expect(multi.spawnCalls).toEqual([
154:       ['explorer', ['/select,', `${multi.libRoot}\\artistA\\100 p1 artistA.png`], { detached: true, stdio: 'ignore' }],
155:     ]);
```

### 1.3 `tests/e2e/dashboard/results-restart.spec.js`（SUP-09）

```text
改前 :15:  expect(routes.requests.at(-1).page).toBe(3);
改后 :15:  await expect.poll(() => routes.requests.at(-1)?.page, { timeout: 5000 }).toBe(3);

改前 :27:  expect(routes.requests[0].page).toBe(1);
改后 :27:  await expect.poll(() => routes.requests[0]?.page, { timeout: 5000 }).toBe(1);
```

三处的 `toEqual([...])`／`toBe(…)` 目标值未动；无 `retries`／`skip`／`test.slow()`；无断言顺序变更。

## 2 四轮全量（最终字节）

命令（每轮相同，读 `playwright.config.js` 的 `workers: 4`，不加任何 CLI 参数）：

```powershell
npx.cmd playwright test tests/e2e/waterfall tests/e2e/dashboard
```

轮次间隔（日志文件 mtime 实测）：16:12:57→16:13:44（47 s）、16:22:07→16:23:22（75 s）、16:24:54→16:25:39（45 s）、16:27:12→16:27:56（44 s）、16:29:29→16:30:09（40 s），均 ≥20 s。

### 2.1 第 1 轮（16:11:24 起）

```text
Running 227 tests using 4 workers
  227 passed (1.5m)
```

### 2.2 第 2 轮（16:13:44 起）—— 1 failed，如实登记

```text
Running 227 tests using 4 workers
  226 passed (8.4m)
  1 failed
    [chromium] › tests\e2e\dashboard\results-artist-groups.spec.js:63:1 › 346/347 顺序沿用载荷稳定顺序；只列真实参与画师，零新增者也保留
```

失败详情（ASCII 部分逐字；重定向把中文按 GBK 写出，下按 GBK 解码）：

```text
  1) [chromium] › tests\e2e\dashboard\results-artist-groups.spec.js:63:1

    Error: expect(received).toEqual(expected) // deep equality

    - Expected  - 5
    + Received  + 1

    - Array [
    -   "画师001",
    -   "画师002",
    -   "画师003",
    - ]
    + Array []

      64 |   await openResults(page);
      65 |   const names = await page.getByTestId('artist-group-name').allTextContents();
    > 66 |   expect(names.slice(0, 3)).toEqual(['画师001', '画师002', '画师003']);
         |                             ^
        at D:\program files\tools\codeg-YDP\tests\e2e\dashboard\results-artist-groups.spec.js:66:29
```

性质：与本次三条同族（`allTextContents()` 在载荷未到时同步读快照，`openResults` 只等 `results-page` 可见、不等分组列表）。该文件不在本单授权写集，未改，按 §6 登记。

### 2.3 第 3 轮（16:23:22 起）

```text
Running 227 tests using 4 workers
  227 passed (1.5m)
```

### 2.4 第 4 轮（16:25:39 起）

```text
Running 227 tests using 4 workers
  227 passed (1.5m)
```

### 2.5 第 5 轮（16:27:56 起）

```text
Running 227 tests using 4 workers
  227 passed (1.5m)
```

### 2.6 第 6 轮（16:30:09 起）

```text
Running 227 tests using 4 workers
  227 passed (1.5m)
```

**连续 4 轮全量 227 passed／0 failed ＝ 第 3、4、5、6 轮**（最终字节）。

### 2.7 teardown 挂住的处理（已知现象）

每轮用例全部 `ok`、只差末行时，按已知现象停 `node src/server/main.js`（停前统计均 `not ok=0`），记录 pid：

| 轮 | pid | 停前统计 |
|---|---:|---|
| 1 | 53228 | ok 227 ／ not ok 0 |
| 2 | 43520 | ok 226 ／ not ok 0（该轮 1 例红由 playwright 汇总，见 §2.2） |
| 3 | 51952 | ok 227 ／ not ok 0 |
| 4 | 3220 | ok 227 ／ not ok 0 |
| 5 | 39196 | ok 227 ／ not ok 0 |
| 6 | 48796 | ok 227 ／ not ok 0 |

停服后 playwright 正常打印末行统计，退出码 0；无一轮因此改判。

## 3 三条用例各自单跑 10 次

### 3.1 `waterfall.spec.js`（最终字节，16:32:28）

```powershell
npx.cmd playwright test tests/e2e/waterfall/waterfall.spec.js -g "卡片定位动作直达既有 reveal 端点" --repeat-each=10
```

```text
Running 10 tests using 4 workers
  10 passed (30.7s)
```

### 3.2 `paging.spec.js`（16:02:46；其后该文件字节未变，SHA `ecd1f698…b32b`）

```powershell
npx.cmd playwright test tests/e2e/waterfall/paging.spec.js -g "多页卡片定位" --repeat-each=10
```

```text
Running 10 tests using 4 workers
  10 passed (3.3m)
```

### 3.3 `results-restart.spec.js`（16:06:31；其后该文件字节未变，SHA `c0dca617…52bd`）

```powershell
npx.cmd playwright test tests/e2e/dashboard/results-restart.spec.js -g "SUP-09" --repeat-each=10
```

```text
Running 10 tests using 4 workers
  10 passed (3.3m)
```

三次均为 10 条 `ok`、`not ok` 0：`waterfall.spec.js:202:1`、`paging.spec.js:129:1`、`results-restart.spec.js:8:1`。

## 4 `node --test`、体积、四校验器

### 4.1 `node --test`

```text
ℹ tests 1024
ℹ suites 0
ℹ pass 1023
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
```

### 4.2 体积

```text
tests\e2e\waterfall\waterfall.spec.js        19992 B
tests\e2e\waterfall\paging.spec.js           18874 B
tests\e2e\dashboard\results-restart.spec.js   1784 B

CODE_COUNT=0
```

`waterfall.spec.js` 实测 19914 ＋ 78（一行 CRLF，含两格缩进）＝ **19992 B**，仍在 20000 B 内，故按派单条件（超限才拆）**未拆文件**，余量 8 B。裸扫命中的两件既有数据表（`src/server/pinyin-table.json`、`src/server/tag-cn.json`）不在钩子扩展名内，按既有登记不计入 `CODE_COUNT`。

### 4.3 四校验器末行

```text
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS BATCH-TABLE B05
PASS ZERO-READER keys=971
```

## 5 为什么「补等待」不属于「靠 skip／retries 让 gate 变绿」

因为等待只把「读快照的时刻」挪到请求落地之后，断言本身仍必须是真：`spawnCalls` 仍须恰为那一个 `explorer /select,…` 数组、`requests` 仍须是第 3 页／第 1 页，超过 5000 ms 未达成一样判红（红的仍是同一用例、同一断言、同一岗位），且全程没有 `retries`／`skip`／`test.slow()` 把红转绿——区别是「等正确的事实」而非「允许错误通过」。

## 6 越权范围外的同类发现（登记，不修）

`tests/e2e/dashboard/results-artist-groups.spec.js:65` 的 `page.getByTestId('artist-group-name').allTextContents()` 与本次三条同族：`openResults`（`:17—:22`）只等 `results-page` 可见，分组列表是异步载荷，读快照可为空；6 轮里出现 1 次（§2.2）。该文件不在本单授权写集，未改。若二审要求清零该类偶发，需另派一张带该文件授权的单子（改法同样是等待前置，不动断言目标值）。

## 7 字节纪律：新增行之外零改动

`apply_patch` 会把补丁上下文行的 CRLF 规整为 LF（本条命中 5 行，属纯行尾差异）。已把这 5 行的 CR 按原样恢复，使三份 spec 都能用「删掉新增行」反推出已知原文：

| 文件 | 反推字节／SHA | 与已知原文比对 |
|---|---|---|
| `waterfall.spec.js` | 19914 B／`9d8210d1601286514c167c07060f75b3eab6f79b3205af76b20f66fc6c214da6` | 等于二审 r2 记录值 ✔ |
| `paging.spec.js` | 18793 B／`16e2ec38a3dfbc9dceb18b0a4c3acff559a6c1d0f0d492339f7f7e9094a26746` | 等于二审 r2 记录值 ✔ |
| `results-restart.spec.js` | 1710 B／`217246c1bedd35475fbf1c33ee173ab16578949468a6efc4830c3f1b4de149a8` | 等于一审 r1 记录值 ✔ |

即三份文件除 §1 列出的 4 行外无其它改动。

## 8 五项逐条表态

1. **功能完整**：三处改动各有可运行证据——最终字节 4 轮全量 `227 passed`（§2.3—§2.6）＋三条用例各 `10 passed`（§3）；1 轮失败如实登记（§2.2），未掩盖、未 skip。
2. **模块化**：只动三份 e2e spec 的等待点，未新增跨层依赖或模块级可变状态；三文件 19992／18874／1784 B，均 ≤20000 B（§4.2）。
3. **禁止补丁套补丁**：未新建文件绕行、未加兼容层，改法落在既有用例的既有步骤里，同一断言只此一处取值。
4. **禁止给不存在的东西加判定**：只等既有断言所依赖的既有事实（`spawnCalls`、`requests`），未新增公开面、未加不可达分支。
5. **必须留下良好的修改空间**：每处各 1 行、可逆（§7 反推哈希＝原文＋1 行），无重复表示；`waterfall.spec.js` 余量 8 B 已写明，后续再增行即按功能边界拆文件，不压缩代码。
