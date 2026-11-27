# B05 M2 · 整改 r7（闭合二审增量 r4 `FAIL/1`：M2S4-01 乱序刷新回滚版本）

判据 = 项目最高要求（五项，原文见派单与 `AGENTS.md` 顶部）——逐条自证见 §7。
二审依据：`artifacts/B05/m2-second-review-r4.md` §5.1（M2S4-01 阻断、原件依据 G-CAND-118/119/122＋PF-080、最小修法边界）、§5.2（M2R7-03 维持观察）、§5.4（五项结论）。
基线指纹：`FILE=398 BYTES=26348 SHA=4238a67d…0132`（r6 收工／二审 r4 记录）。
证据原文：`evidence/m2-fix-r7-{red,green,gate,probe,fp}.txt`。

## §1 M2S4-01 修法与两分支判据

只改 `refreshView`（`src/web/waterfall/WaterfallPage.vue:203-226`），提交职责仍在调用方，`applyView`（`:129`）仍是唯一 items/page 写入点。

| 分支 | 位置 | 判据 | 依据 |
|---|---|---|---|
| 发起前记归属 | `:206` | `const ownerVersion = this.wf.version;` | 失败响应没有 `payload.version`，只能靠请求时事实 |
| 成功 | `:218` | `if (payload.version < this.wf.version) return;` —— 整份丢弃：不 `applyView`、不清 `refreshError`、不改 `state` | 快照版本由服务端 `snapshot.js` 单调分配（唯一分配点）；小于已提交版本＝已被更新的刷新取代 |
| 成功｜相等 | `:218` 之后 | 相等视为**幂等接收**（继续提交） | 同一版本＝同一份快照，重复写入不产生状态倒退；选「接收」而非「丢弃」是因为丢弃会留下 `state`/提示不一致的可能，而接收写入的正是当前视图 |
| 失败 | `:223` | `if (this.wf.version !== ownerVersion) return;` —— 不写 `refreshError` | 期间已有新刷新提交，旧错误不属于当前视图 |

改后原文（`:203-226`）：

```js
    async refreshView() {
      // 归属＝发起时的版本（`setWaterfallView` 仍是唯一写入点）：期间已有更新的刷新提交，
      // 本次的失败就不属于当前视图，不写进提示。
      const ownerVersion = this.wf.version;
      try {
        const payload = await fetch('/api/waterfall/refresh', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ strict: this.wf.strict || null }),
        }).then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return r.json();
        });
        // 快照版本由服务端单调分配：小于已提交版本＝已被更新的刷新取代，整份丢弃（不提交、
        // 不清提示）；相等＝同一版本重复提交，按幂等接收——写入的是同一份快照，不产生倒退。
        if (payload.version < this.wf.version) return;
        this.applyView(payload);
        this.state = 'ready';
        this.refreshError = '';
      } catch (err) {
        if (this.wf.version !== ownerVersion) return;
        this.refreshError = String(err?.message ?? err);
      }
    },
```

**未做的三件事**（派单 §1.3）：`onStrictChange` 未改成串行队列（最后一次筛选选择不会被静默丢弃）；未新增 `pendingRefresh` 之类 data 字段（`data()` 与 r6 逐字相同）；`applyView` 内无版本比较。

**不采信「只覆盖跳页」**：二审 §5.1 已实证——乱序回滚后**闲置状态**下点「加载更多」得到 409，违反 PF-080 / G-CAND-118 的合法加载义务。本轮探针与 e2e 均以该 409 为直接反证（§2、§3）。

## §2 顺序性自证（两组到达序，探针原文 `evidence/m2-fix-r7-probe.txt`）

仓外临时脚本（真实服务＋Chrome `channel:'chrome'`，每场景独立环境 45 张，`finally` 关库与浏览器；脚本跑后删除，不落仓）。三组输出：

```text
[红：dist 为 r6 构建]
ORDER_A_AFTER_R1={"v":2,"version":2,"strict":"strict","page":1,"items":40,"pendingPage":null,"error":""}
ORDER_A_FINAL={"v2":2,"v3":3,"version":3,"strict":"lenient","page":1,"items":40,"pendingPage":null,"error":""}
ORDER_B_NEW_COMMITTED={"v1":2,"v2":3,"version":3,"strict":"lenient","page":1,"items":40,"pendingPage":null,"error":""}
ORDER_B_OLD_ARRIVED={"v1":2,"version":2,"strict":"lenient","page":1,"items":40,"pendingPage":null,"error":""}
LOAD_AFTER_REFRESH_RACE={"status":409,"version":2,"strict":"lenient","page":1,"items":40,"pendingPage":null,"error":"HTTP 409"} REFRESH_CALLS=2

[绿：npm run build 后同脚本同场景]
ORDER_A_AFTER_R1={"v":2,"version":2,"strict":"strict","page":1,"items":40,"pendingPage":null,"error":""}
ORDER_A_FINAL={"v2":2,"v3":3,"version":3,"strict":"lenient","page":1,"items":40,"pendingPage":null,"error":""}
ORDER_B_NEW_COMMITTED={"v1":2,"v2":3,"version":3,"strict":"lenient","page":1,"items":40,"pendingPage":null,"error":""}
ORDER_B_OLD_ARRIVED={"v1":2,"version":3,"strict":"lenient","page":1,"items":40,"pendingPage":null,"error":""}
LOAD_AFTER_REFRESH_RACE={"status":200,"version":3,"strict":"lenient","page":2,"items":45,"pendingPage":null,"error":""} REFRESH_CALLS=2
```

| 到达序 | 期望 | 实测（绿） |
|---|---|---|
| (a) 先 R1(v2) 后 R2(v3) | 两者都提交，终态 v3 | `ORDER_A_AFTER_R1.version=2` → `ORDER_A_FINAL={v2:2, v3:3, version:3, strict:'lenient', items:40}` |
| (b) 先 R2(v3) 后 R1(v2) | R2 提交、R1 丢弃，终态 v3 | `ORDER_B_OLD_ARRIVED={version:3, strict:'lenient', items:40}`（红态同处 `version:2`，即回滚） |
| (b) 之后正常加载更多 | 200、45 张 | `LOAD_AFTER_REFRESH_RACE={status:200, version:3, page:2, items:45}`（红态 `status:409`） |

## §3 新用例与红→绿

新例（追加在既有 `tests/e2e/waterfall/paging.spec.js:215`，未新建 spec）：
`'118/119 乱序刷新不得回滚视图，加载更多仍可用'`

- 真实 45 张服务、真实 `filter-strict`／`filter-lenient` 按钮；`page.route('**/api/waterfall/refresh')` 里 `await route.fetch()` 取**服务端真实响应**，只对第一个挂起（`await held` 后再 `fulfill({ response })`）——不伪造 JSON、不调组件方法、不改 `vm`。
- 断言链：R2 提交后 `wf.version === R2.version` → 放行 R1 并等其到达 → `{version: 新版本, strict:'lenient', items:40}` → 点「加载更多」→ **响应 200** → `items` 45 张 → 末页入口 `count=0` → 终态 `{version: 新版本, strict:'lenient', page:2, items:45}`。

**红态**（`evidence/m2-fix-r7-red.txt`）：红跑用的 `dist` 仍是 r6 构建产物（`index-BgD0UntK.js`，`refreshView` 未修），本轮只加了测试、未为造红改源码——因此红态是「上一版真实产品包 + 新用例」，不是先写断言再改行号的错位证据。

```text
  1) [chromium] › tests\e2e\waterfall\paging.spec.js:215:1 › 118/119 乱序刷新不得回滚视图，加载更多仍可用
    Error: expect(received).toEqual(expected) // deep equality
    - Expected  - 1
    + Received  + 1
      Object {
        "items": 40,
        "strict": "lenient",
    -   "version": 3,
    +   "version": 2,
      }
    > 254 |     expect(afterOld).toEqual({ version: fresh.version, strict: 'lenient', items: 40 });
  1 failed
```

**绿态**（`evidence/m2-fix-r7-green.txt`）：`1 passed (4.9s)`。红态里 409 那一段由 §2 探针在同一未修包上给出（`status:409`），因为用例在版本断言处即已失败、未走到加载更多断言。

## §4 既有 6 例零改动证明

`node node_modules/@playwright/test/cli.js test tests/e2e/waterfall/paging.spec.js --list`（原文）：

```text
  [chromium] › waterfall\paging.spec.js:7:1 › 118/119 首屏 40 张＋加载更多取回 45 张（最终页数由服务端快照出料）
  [chromium] › waterfall\paging.spec.js:46:1 › 121 跳页失败保留旧页并给出原因（与刷新失败同一提示位）
  [chromium] › waterfall\paging.spec.js:69:1 › 664 长图跨屏仍渲染：滚动进图内时卡片元素存在且尺寸>0
  [chromium] › waterfall\paging.spec.js:97:1 › 24 多页卡片定位：p1 卡定位到 p1 自己的文件（不取同作品 p0）
  [chromium] › waterfall\paging.spec.js:137:1 › 121/122 旧视图在途页不得回滚新筛选（G-CAND-122）
  [chromium] › waterfall\paging.spec.js:178:1 › 121/122 旧视图在途页失败不写入新视图提示（G-CAND-122）
  [chromium] › waterfall\paging.spec.js:215:1 › 118/119 乱序刷新不得回滚视图，加载更多仍可用
Total: 7 tests in 1 file
```

行号 `7/46/69/97/137/178` 与 r3—r6 记录逐字相同；新例只在 `215`（追加式写入：前缀 10408 B 即 r6 体积）。`tests/e2e/waterfall/waterfall.spec.js` mtime 仍 `11-16 02:57`、14284 B，本轮未写。

## §5 gate（五组，原文 `evidence/m2-fix-r7-gate.txt`）

| 组 | 命令 | 结果 |
|---|---|---|
| 1 | `node --test` | `936 tests / 935 pass / 0 fail / 1 skip`（EXIT=0） |
| 2 | `node node_modules/@playwright/test/cli.js test tests/e2e/waterfall --output=D:/tmp/b05-r7pw` | **38 passed (20.4s)**（37 → +1，无删改） |
| 3 | 红→绿 | 见 §3；红态原文 `m2-fix-r7-red.txt`，绿态 `m2-fix-r7-green.txt` |
| 4 | `verify-batch-plan`／`verify-schedule`／`verify-batch-table B05`／`verify-readers` | `PASS V1–V7`／`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`／`PASS BATCH-TABLE B05`／`PASS ZERO-READER keys=863` |
| 5 | 体积（`src,tests` >20000 B）＋ 指纹 | `ALL_COUNT=2 / CODE_COUNT=0`（两件 `.json` 为登记数据；`paging.spec.js` 10408 → **13403 B** <20000）＋ §6 |

`npm run build` 成功（`index-Dx12Qgtr.js`，354.20 kB），e2e 与探针跑的都是新包。

## §6 新指纹

```text
$ node D:/tmp/b05-fp.cjs
FILE=398 BYTES=26348
SHA=0b91ceb51288ec070330e4a758b0a1dac4fdcbb2b6623626d18014f9d81f6762
```

改前 `SHA=4238a67ddc71cf98fce49766d4c33ee5f2656e25d0e5b6b3efef3136c7f00132`；变化来源：`WaterfallPage.vue` 11626 → **12238 B**、`paging.spec.js` 10408 → **13403 B**；文件数 398 与清单字节 26348 未变（无增删文件）。

## §7 五项自证（逐条表态）

1. **功能完整**：M2S4-01 有落点（`:206`／`:218`／`:223`）＋两组到达序探针＋红→绿 e2e（含 `status===200`＋45 张的直接反证与终态 `version=3/strict='lenient'/page=2`）；G-CAND-118/119 的合法加载能力在同一筛选会话内恢复，G-CAND-122 的旧跳页失效判据（`seekTo`）未动。**成立。**
2. **模块化**：改动只在既有 `refreshView` 与既有分页 spec 尾部，无新文件、无新层；领域与 UI 分层未变；`CODE_COUNT=0`。**成立。**
3. **禁止补丁套补丁**：提交关系收在 `refreshView` 单一提交点，`applyView` 仍是唯一写入点；无后置覆写、无队列、无旁路、无兼容层。**成立。**
4. **禁止给不存在的东西加判定**：判据消费的是服务端真实 `payload.version`（`snapshot.js` 唯一分配、单调递增）与 store 唯一写入的 `this.wf.version`；成功/失败两分支各有真实重叠消费者（红→绿实测），不是恒假项；未为 M3 预建队列或目标状态。**成立。**
5. **必须留下良好的修改空间**：归属事实仍是「一个局部常量＋一次比较」，与 `seekTo` 同形，M3 页码面复用同一写法；`data()` 无新增字段，同一事实不在多处表示。**成立。**

## §8 记录层同步

| 文件 | 处理 |
|---|---|
| `artifacts/B05/m2-report.md` | 新增 **§14**（位置／判据／两组顺序自测／e2e 名／gate／五项自证）；§13 的 M2R7-02 条目就地改判为「一审记观察 → 二审 r4 升阻断，r7 已修」，并改该处 `refreshView` 行号为 `:203-226` |
| `artifacts/B05/m2-seq-table.md` | **未改**：25 行（`2/5/6/14/15/17/18/19/20/21/22/24/25/32/36/38/41/42/43/47/48/51/57/75/1040`）不含 118/119/121/122，无「分页/刷新交错」证据列可补，也未新增行；判定仍 13/12/0 |
| `artifacts/B05/m2-fix-r7.md`、`evidence/m2-fix-r7-{red,green,gate,probe,fp}.txt` | 本单新建 |

## §9 与五项冲突

无。修法方向与第 3／4／5 项同向（单点收口、判据有真实消费者、不新增状态），M2R7-03 按二审 §5.2 维持观察、未借第 4 项扩边。

---

**范围声明**：本轮只改 `src/web/waterfall/WaterfallPage.vue`（`refreshView` 一处）与 `tests/e2e/waterfall/paging.spec.js`（尾部追加 1 例），加 `artifacts/B05/` 下的报告/证据（`m2-report.md` §13—§14、新建 `m2-fix-r7.md` 与五份证据）。`m2-seq-table.md`、`src/server/main.js`、方案、`fill.json`、`rule-table.md`、`sources/frozen/`、既有审核报告、20 KB 阈值、`playwright.config.js` 均未动；未执行 `git commit`／`checkout`／`stash`；`dist/web` 因 `WaterfallPage.vue` 改动**已重建**（`index-Dx12Qgtr.js`）。
