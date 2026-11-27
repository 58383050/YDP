LEGACY_BUILD_REMEDIATION_R5: PASS

# 存量整改施工 · 整改 r5 —— 第四处零等待读（补 r4 同类漏项）

日期：2026-11-17。同一任务续单，接 r4 会话。依据：r4 报告 §2.2／§6 登记的 `results-artist-groups.spec.js:66` 偶发（`allTextContents()` 在载荷落地前读快照，`Received: Array []`），本单把它纳入写集，修法只移动既有 `toHaveCount(20)`。

写集：`tests/e2e/dashboard/results-artist-groups.spec.js`、本报告。未改产品代码、`playwright.config.js`、`tests/e2e/fixtures/`、`ledger/`、`AGENTS.md`、`HANDOFF.md`、`.git/hooks`；无 `git add`／`commit`／`checkout`／`stash`。

## 0 结论

| 项 | 结果 |
|---|---|
| 改动 | 移动 1 行、删 1 行，净增 0 行；断言目标值/数组内容/顺序一字未改 |
| 字节 | 10529 B（与改前同）／`d00b8294d86aa9527cc33fded6ae24e6b20a1f32443efbe707f8e641c803c32c` |
| 反推验证 | 把该行移回原位 → 10529 B／`6d83cda257e5ab325ec572c6a3f513f2cbec48104bdaad31a5abfbd0b3685d0e`（＝改前值）✔ |
| 4 轮全量 | 第 1—4 轮均 `227 passed / 0 failed`，均在最终字节上跑 |
| 四例 ×10 | 均 `10 passed`／`not ok` 0 |
| `node --test` | `tests 1024 / pass 1023 / fail 0 / skipped 1` |
| 体积 | `CODE_COUNT=0` |
| 四校验器 | `PASS V1–V7`／`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`／`PASS BATCH-TABLE B05`／`PASS ZERO-READER keys=971` |

## 1 改前／改后逐行

改前 `:63—:70`：

```text
63: test('346/347 顺序沿用载荷稳定顺序；只列真实参与画师，零新增者也保留', async ({ page }) => {
64:   await openResults(page);
65:   const names = await page.getByTestId('artist-group-name').allTextContents();
66:   expect(names.slice(0, 3)).toEqual(['画师001', '画师002', '画师003']);
67:   expect(names.at(-1)).toBe('画师020');
68:   await expect(page.getByTestId('artist-group')).toHaveCount(20);
69:   await expect(page.getByTestId('artist-group-sources').first()).toHaveText('Y / P');
70: });
```

改后 `:63—:70`：

```text
63: test('346/347 顺序沿用载荷稳定顺序；只列真实参与画师，零新增者也保留', async ({ page }) => {
64:   await openResults(page);
65:   await expect(page.getByTestId('artist-group')).toHaveCount(20);
66:   const names = await page.getByTestId('artist-group-name').allTextContents();
67:   expect(names.slice(0, 3)).toEqual(['画师001', '画师002', '画师003']);
68:   expect(names.at(-1)).toBe('画师020');
69:   await expect(page.getByTestId('artist-group-sources').first()).toHaveText('Y / P');
70: });
```

即：`toHaveCount(20)` 从 `:68` 前移到 `:65`，原位置删除；同一断言只剩一处（不重复表示），净增 0 行，文件行数 177 未变，字节 10529 未变。没有新增断言类型，没有 `retries`／`skip`／`test.slow()`／`test.describe.configure`。

## 2 反推哈希（证明只动了这一行）

把 `:65` 的 `await expect(page.getByTestId('artist-group')).toHaveCount(20);` 移回 `names.at(-1)` 之后，重新序列化整文件：

```text
revertedBytes 10529
revertedSha   6d83cda257e5ab325ec572c6a3f513f2cbec48104bdaad31a5abfbd0b3685d0e
match         true
```

与派单给出的改前 `6D83CDA2…5D0E`／10529 B 一致；该文件全 LF，无 `apply_patch` 行尾规整需要恢复。

## 3 四轮全量（最终字节）

命令（每轮相同，读配置 `workers: 4`，不加 CLI 并发参数）：

```powershell
npx.cmd playwright test tests/e2e/waterfall tests/e2e/dashboard
```

轮次起止（本会话独占测试部署路径，无其它 e2e 会话并行）：

| 轮 | 起 | 止 | 末行 |
|---|---|---|---|
| 1 | 16:37:28 | 16:39:13 | `227 passed (1.5m)` |
| 2 | 16:39:42 | 16:41:26 | `227 passed (1.5m)` |
| 3 | 16:41:57 | 16:43:42 | `227 passed (1.5m)` |
| 4 | 16:44:11 | 16:45:55 | `227 passed (1.5m)` |

间隔 29 s／31 s／29 s，均 ≥20 s。逐轮原样：

```text
# 第 1 轮
Running 227 tests using 4 workers
  227 passed (1.5m)

# 第 2 轮
Running 227 tests using 4 workers
  227 passed (1.5m)

# 第 3 轮
Running 227 tests using 4 workers
  227 passed (1.5m)

# 第 4 轮
Running 227 tests using 4 workers
  227 passed (1.5m)
```

四轮均 `failed 0`，无其它用例失败可登记。

### teardown 现象处理

四轮均属「用例全 `ok`、只差末行」的已知现象，按同一口径停 `node src/server/main.js`，停前统计 `ok=227／not ok=0`：

| 轮 | pid | 停前统计 | 停后 |
|---|---:|---|---|
| 1 | 52376 | ok 227／not ok 0 | playwright 打印 `227 passed (1.5m)`，退出码 0 |
| 2 | 52860 | ok 227／not ok 0 | 同上 |
| 3 | 24676 | ok 227／not ok 0 | 同上 |
| 4 | 32208 | ok 227／not ok 0 | 同上 |

## 4 四例各自单跑 10 次

```text
# results-artist-groups.spec.js -g "346/347"（本单新增第 4 例）
Running 10 tests using 4 workers
  10 passed (30.7s)

# waterfall.spec.js -g "卡片定位动作直达既有 reveal 端点"
Running 10 tests using 4 workers
  10 passed (30.7s)

# paging.spec.js -g "多页卡片定位"
Running 10 tests using 4 workers
  10 passed (30.7s)

# results-restart.spec.js -g "SUP-09"
Running 10 tests using 4 workers
  10 passed (30.7s)
```

四条均 `ok` 10／`not ok` 0；停止的 webServer pid 依次 42568／7348／27676／15220（停前 `not ok` 0）。

## 5 `node --test`、体积、四校验器

```text
ℹ tests 1024
ℹ pass 1023
ℹ fail 0
ℹ skipped 1
```

```text
tests\e2e\dashboard\results-artist-groups.spec.js  10529 B
d00b8294d86aa9527cc33fded6ae24e6b20a1f32443efbe707f8e641c803c32c

CODE_COUNT=0
```

```text
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS BATCH-TABLE B05
PASS ZERO-READER keys=971
```

## 6 观察（不阻断，未改）

本单 4 轮 + 4×10 全部绿，`results-artist-groups.spec.js:66` 的偶发未复现；无其它用例失败，故无新增观察项。r4 报告 §2.2 记录的同一例已由本单的「先等 `artist-group` 计数 20 再读快照」消除（该用例单跑 10 次全绿）。

## 7 五项逐条表态

1. **功能完整**：改动有可运行证据——4 轮全量 `227 passed / 0 failed`（§3）＋该用例 `10 passed`（§4），且失败例 `346/347` 的断言目标值、数组内容、顺序全未变。
2. **模块化**：仅动 1 个 e2e spec 的 1 行顺序，无新增依赖、无新增模块级状态；文件 10529 B ≤20000 B，`CODE_COUNT=0`。
3. **禁止补丁套补丁**：未新建文件绕行、未加等待旁路或兼容层，`artist-group` 计数这一既有事实只保留一处断言（原位置的重复行已删）。
4. **禁止给不存在的东西加判定**：未新增断言、未加 `retries`／`skip`／`test.slow()`，未写不可达分支；移动的正是既有断言。
5. **必须留下良好的修改空间**：净增 0 行、可逆（§2 反推哈希＝改前字节与 SHA），同一事实不再两处表示。
