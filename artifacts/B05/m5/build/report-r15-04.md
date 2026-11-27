# B05 M5 整改 r15-04：服务端三条结构账（r9 S-01／S-02／S-03）

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」，本单派单原文同）。
来源：二审 r9 `artifacts/B05/review-m5/B05M5-build-second-r9.md` §S-01／§S-02／§S-03（第 112—131 行）。

三条互不相关，各自独立取证、独立走红→绿；无一处「顺手改」。

## ① S-01 · 瀑布流补回读抓取域原始存储列（最高要求 2 接口依赖）

### 1.1 缺陷复核（行号已复核）

| 位置 | 事实 |
|---|---|
| `src/server/waterfall/repository.js:193–196`（改前） | `const releasedRound = crawlRepo.getRound(row.roundId);` → 读 `releasedRound.started_at`（存储列名） |
| `src/server/crawl/repository.js:39–41`（改前） | `getRound(id) { return one('SELECT * FROM crawl_round WHERE id = ?', id) ?? null; }` —— `SELECT *` 原样出料 |

### 1.2 红态实跑（r9 映射手法：只改字段名，值、查询、数据全不变）

夹具（仓外 `D:\tmp\r15-04\s01-red-hook.mjs`）用 `node:module.registerHooks` 只把 `getRound` 返回对象的
`started_at` 改名为 `startedAt`（`const { started_at, ...rest } = raw; return { ...rest, startedAt: started_at };`），
随后执行既有集成用例：

```
node --import "file:///D:/tmp/r15-04/s01-red-hook.mjs" --test tests/integration/waterfall/756-recovery-filter.test.js
✖ 756 严格模式：合格补回突破下载与 DPY 边界，已成功/硬准入未过不突破
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
  500 !== 200
  at tests/integration/waterfall/756-recovery-filter.test.js:93:10
ℹ tests 1 / pass 0 / fail 1
```

即真实 `GET /api/waterfall?strict=strict` 由 200 变 500——原样 1/1 绿、改名后 0/1 红，与 r9 实测一致。

### 1.3 改法（两侧各一处，无兼容分支）

| 文件:行 | 改法 |
|---|---|
| `src/server/crawl/round-read-repository.js:7–11`（新增） | 抓取域给出**公开投影**：`roundFacts(roundId)` 只出 `{ kind, startedAt }`，存储列名不出本域 |
| `src/server/waterfall/repository.js:187–190` | 瀑布流改读公开字段：`const releasedRound = crawlRepo.roundFacts(row.roundId);` → `beforeStartedAt: releasedRound.startedAt` |

同一处顺带闭合同类泄漏：`recoveryRoundsForArtist` 原先也原样返回 `started_at`，现于
`src/server/crawl/round-read-repository.js:48–56` 投影为 `{ id, kind, startedAt }`。瀑布流只消费 `r.id`，
`beforeStartedAt` 的入参签名不变。

### 1.4 绿态（逐用例 ＋ 全量）

| 命令 | 实际输出 |
|---|---|
| `node --test tests/integration/waterfall/756-recovery-filter.test.js` | `tests 2 / pass 2 / fail 0` |
| 新增断言 `756 补回只依赖公开轮次投影：换掉存储列名不影响，抽掉公开面即失效`（`tests/integration/waterfall/756-recovery-filter.test.js:101`） | 绿：①公开投影形状恰为 `['kind','startedAt']`；②把 `getRound` 的 `started_at` 改名后 `recoveryOf` 仍 `true`；③抽掉 `roundFacts` 后 `recoveryOf` 如实 `false`（不静默回落存储行） |
| 红态夹具对改后代码复跑 `node --import …s01-red-hook.mjs --test …756-recovery-filter.test.js` | `tests 2 / pass 2 / fail 0`——改名不再致红，证明瀑布流已不读存储列 |
| 全量 `node --test` | `tests 1216 / pass 1215 / fail 0 / skipped 1` |

## ② S-02 · 排序工厂无人读取的形参（最高要求 4）

### 2.1 缺陷复核

| 位置 | 事实 |
|---|---|
| `src/server/waterfall/order.js:11`（改前） | `export function createWaterfallOrder({ repository, prefs, priority, siteOriginOf, markers, recoveryOf })` |
| `src/server/waterfall/domain.js:34`（改前） | 传入 `siteOriginOf` |
| `src/server/waterfall/view.js:42` | 唯一真实读者（`view.js:11` 另行接收） |

### 2.2 红态实跑（r9 手法：形参换成「一调用就抛错」）

夹具（仓外 `D:\tmp\r15-04\s02-red-hook.mjs`）只把 `domain.js` 传给排序工厂的实参换成
`() => { throw new Error('S02-RED: order 工厂读取了 siteOriginOf'); }`，view 侧实参不动：

```
node --import "file:///D:/tmp/r15-04/s02-red-hook.mjs" --test \
  tests/integration/waterfall/756-recovery-filter.test.js \
  tests/integration/similarity/688-order-projection.test.js \
  tests/unit/waterfall/668-display-source-authority.test.js \
  tests/unit/similarity/689-reordered-strict.test.js
ℹ tests 7 / pass 7 / fail 0
```

抛错函数从未被调用 → 该形参无运行用途，红态成立。

### 2.3 改法（删形参＋删传参，保留 view 装配）

| 文件:行 | 改法 |
|---|---|
| `src/server/waterfall/order.js:11` | 签名删 `siteOriginOf`：`({ repository, prefs, priority, markers, recoveryOf })` |
| `src/server/waterfall/domain.js:30–36` | 调用处删该实参；`domain.js:18` 的 `siteOriginOf` 与 `:39` 向 view 的注入原样保留 |
| 测试显式传该参数处一并删除 | `tests/unit/waterfall/668-display-source-authority.test.js`、`tests/unit/similarity/689-reordered-strict.test.js`、`tests/integration/similarity/688-order-projection.test.js:19` |

排序算法与卡片出料零改动（`order.js` 其余 40 行逐字未动）。

### 2.4 绿态

| 命令 | 实际输出 |
|---|---|
| `node --test …688-order-projection.test.js …668… …689… …756…` | `tests 8 / pass 8 / fail 0` |
| 新增断言 `688 排序工厂无 siteOriginOf 读取点：注入抛错函数也不参与出料`（`tests/integration/similarity/688-order-projection.test.js:74`） | 绿：不带该键即可构造并出同一序；`order.js` 源码 0 命中该标识符；额外注入抛错函数后出料逐字相同 |
| `rg -n siteOriginOf src/server/waterfall` | 仅剩 `domain.js:5,18`（注释与工厂值）与 `view.js:11,17,42`（唯一读者装配边）——排序模块 0 命中 |

**声明**：该断言含一处源码标识符检查（`/siteOriginOf/.test(order.js)`）。它不是语义机检工具，不进 `tools/`，
只是本用例「签名不再含该键」这一事实的可执行表达（形参被删后无运行时观测面）。审核席若认为越界，可只认
「注入抛错函数不参与出料」这一支——那一支同样是删形参后的运行事实。

## ③ S-03 · 作品归属与轮次查询未共同失效（最高要求 2 单一职责）

### 3.1 缺陷复核

| 位置 | 事实 |
|---|---|
| `src/server/crawl/artist-round-repository.js:8–11`（改前） | 输出「不限轮次的作品归属」`artistOfWork` |
| `src/server/crawl/artist-round-repository.js:13–70`（改前） | 输出轮次关联／结算／补回七个方法 |
| `src/server/waterfall/repository.js:151–153`（改前） | `function artistOf(workId) { return crawlRepo.artistOfWork(workId); }` —— 纯转发壳 |
| `src/server/wiring/similarity.js:41`（改前） | `artistOf: waterfallFoundation.repository.artistOf` —— 绕经瀑布流取归属 |

### 3.2 红态实跑（r9 手法：移除七个轮次方法，只留 `artistOfWork`）

夹具（仓外 `D:\tmp\r15-04\s03-red-hook.mjs`）把 `createArtistRoundRepository` 的出料过滤成只剩 `artistOfWork`：

```
node --import "file:///D:/tmp/r15-04/s03-red-hook.mjs" --test tests/integration/waterfall/683-artist-of-crawl-work.test.js
✔ 683 artistOf 未发布行… ✔ 683 artistOf 已发布行… ✔ 683 artistOf 跨轮多行同画师…
✖ 683 候选阶段准入… TypeError: crawlRepo.latestTaskRoundForArtist is not a function
ℹ tests 4 / pass 3 / fail 1
```

三条纯归属断言仍绿 → 归属与轮次两问题未共灭，红态成立（与 r9 实测一致）。

### 3.3 改法（按功能边界拆两模块；调用方按用途分别注入；拆掉转发壳）

| 文件:行 | 改法 | 体积 |
|---|---|---|
| `src/server/crawl/artist-of-work-repository.js:1–12`（新增） | 归属读面，只导出 `artistOfWork` | 655 B |
| `src/server/crawl/round-read-repository.js:1–56`（新增） | 轮次读面，只导出 `roundFacts／latestTaskRoundForArtist／countUnsettledTasksForArtist／countPendingWorksForArtist／hasUnsettledRescanForArtistRound／recoveryRoundsForArtist／workAttemptedInRound／workReleasedInRound` | 3406 B |
| `src/server/crawl/artist-round-repository.js`（改前 3318 B） | 删除（两问题已分属两文件，不留「合并壳」） | — |
| `src/server/crawl/repository.js:9–10,315–317` | 两个模块各自组合进抓取域读面 | 15781 B |
| `src/server/waterfall/repository.js:147`（改后） | 删除 `artistOf` 转发壳；该文件出料面不再含 `artistOf` | 13252 B |
| `src/server/wiring/similarity.js:39–42` | 归属按用途直注：`artistOf: crawlRepo.artistOfWork`（不再绕经瀑布流） | 3265 B |

20 KB 预拆复核（拆前实读）：`artist-round-repository.js` 3318 B、`repository.js` 15646 B、`waterfall/repository.js` 13658 B
——均远低于 20000 B；本次拆分由**功能边界**驱动（一审阻断），非体积驱动。

### 3.4 共灭性反证（必给，含可跑用例）

**用例支（仓内，永久化）** `tests/integration/waterfall/683-artist-of-crawl-work.test.js`：

| 用例:行 | 断言 | 实测 |
|---|---|---|
| `:104` `683 归属读面与轮次读面各只导出一个问题的输出：两模块导出面不重叠` | `createArtistOfWorkRepository` 导出面恰为 `['artistOfWork']`；`createRoundReadRepository` 导出面恰为八个轮次键；两面交集为空 | 绿 |
| `:122` `683 拿掉轮次读面：作品归属输出仍成立` | 运行时把八个轮次键从组合读面整体删除 → `artistOfWork` 仍返回画师；瀑布流仓库无 `artistOf` | 绿 |
| `:129` `683 拿掉归属读面：轮次查询输出仍逐项成立` | 运行时删除 `artistOfWork` → 八个轮次方法逐个仍出正确事实（真实库、真实 SQL） | 绿 |

**变异反证（证明该用例会红）**：仓外夹具 `D:\tmp\r15-04\s03-mut2-hook.mjs` 把 `artistOfWork` 塞回轮次模块
（即回到「一个模块两个问题」）：

```
node --import "file:///D:/tmp/r15-04/s03-mut2-hook.mjs" --test tests/integration/waterfall/683-artist-of-crawl-work.test.js
✖ 683 归属读面与轮次读面各只导出一个问题的输出：两模块导出面不重叠
ℹ tests 7 / pass 6 / fail 1
```

**模块级支（仓外整体移除，验证另一问题输出仍可用）** `D:\tmp\r15-04\s03-post-hook.mjs`：

```
# ① 整体移除轮次读面组合行
S03_MODE=drop-round node --import …s03-post-hook.mjs --test tests/integration/waterfall/683-artist-of-crawl-work.test.js
✔ 683 artistOfWork 未发布行… ✔ 已发布行… ✔ 跨轮多行…   （三条归属断言全绿）

# ② 整体移除归属读面组合行
S03_MODE=drop-artist node --import …s03-post-hook.mjs --test \
  tests/unit/crawl/755-rescan-origin.test.js tests/integration/waterfall/683-artist-of-crawl-work.test.js
✔ 755 重扫未定阻断相似完成：提交轮或执行轮命中即 true   （轮次用例全绿）
```

（两种模式下「候选阶段准入」与「共灭性」用例按设计转红：前者同时消费两问题，后者断言两问题都在。
这正是分裂后应有的跨问题边界。）

### 3.5 绿态（683 与轮次相关用例）

| 命令 | 实际输出 |
|---|---|
| `node --test tests/integration/waterfall/683-artist-of-crawl-work.test.js` | `tests 7 / pass 7 / fail 0` |
| `node --test tests/unit/crawl/755-rescan-origin.test.js tests/unit/similarity/{681,683-runner-null,684-artist-settle}.test.js tests/integration/similarity/684-round-complete-once.test.js` | 全绿 |
| `node --test tests/integration/waterfall/683-admitted-pages-identity.test.js` | `tests 5 / pass 5 / fail 0` |
| 全量 `node --test` | `tests 1216 / pass 1215 / fail 0 / skipped 1` |

## ④ gate（体积 ＋ 校验器 ＋ 归属快照）

| 命令 | 本席实际输出 |
|---|---|
| `node --test`（仓根发现范围） | `tests 1216 / pass 1215 / fail 0 / cancelled 0 / skipped 1 / EXIT=0` |
| 钩子扩展名体积统计（`.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`） | `CODE_COUNT=0` |
| `Get-ChildItem src,tests -Recurse -File \| ? Length -gt 20000` | count=2，两者为 `src/server/pinyin-table.json`（266981 B）、`src/server/tag-cn.json`（388749 B）——同属 `ef53221` 已提交的登记数据文件，不在钩子扩展名范围，非本单产物 |
| `node tools/verify-batch-plan.mjs` | 末行 `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 末行 `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B05` | 末行 `PASS BATCH-TABLE B05` |
| `node tools/verify-readers.mjs` | 末行 `PASS ZERO-READER keys=1095` |
| `node tools/export-contract.mjs --out D:\tmp\r15-04\contract-snapshot.json` | `SNAPSHOT modules=231 seq=29/30 missing=2 state=0`（missing 124/125＝不涉及；模块数较改前 229 净增 2＝新增 2／删除 1／原 229 中 `artist-round-repository` 退出） |

## ⑤ 五项自证

1. **功能完整 —— 满足。** 三条都有可运行证据并已附：S-01 `756-recovery-filter.test.js:101`；S-02
   `688-order-projection.test.js:74`；S-03 `683-artist-of-crawl-work.test.js:104/122/129`。seq 覆盖未丢：
   755（`755-rescan-origin.test.js:5`）、756（两用例）、683（七用例）、688（两用例）全绿，另有 668／689／
   681／684 的桩测试随注入面变更同步更新并全绿。全量 `node --test` 0 fail。
2. **模块化 —— 满足。** ①接口依赖：瀑布流只消费 `roundFacts` 的 `{kind,startedAt}` 与
   `recoveryRoundsForArtist` 的 `{id,kind,startedAt}`，不再出现任何存储列名（`rg` 0 命中 `started_at` 于
   `src/server/waterfall`）；②单一职责：归属／轮次各一模块，导出面不重叠，`683` 两条「拿掉一侧」用例即时可验；
   ③组合优先：无新增 `extends`，全部函数注入；④状态纪律：无新增模块级可变状态，`@state-holder` 名单不变
   （快照 `state=0`）；⑤体积：`CODE_COUNT=0`，改动文件最大 15781 B（`crawl/repository.js`），远低于 20000 B，
   且拆分由功能边界驱动、非压缩或生成绕过。
3. **禁止补丁套补丁 —— 满足。** S-01 只留一个公开投影（模块内 `roundFacts`；瀑布流侧无 `?? started_at`
   兼容分支）；S-03 直接删除合并模块与转发壳，未新建「装修补」文件；无一规则两处实现。
4. **禁止给不存在的东西加判定 —— 满足。** 删掉的都是无读者面：`siteOriginOf` 形参（r9 实测无运行用途）、
   `waterfall/repository.artistOf` 纯转发壳（改由真实消费方直注）、`artist-round-repository` 的合并导出。
   `roundFacts` 有唯一真实读者（`waterfall/repository.js:188`），非空面。
5. **必须留下良好的修改空间 —— 满足。** 轮次时间事实只有一个投影点（`round-read-repository.js:8–11`），
   归属事实只有一个导出面（`artist-of-work-repository.js:7–10`）；瀑布流、相似域装配各自只拿自己需要的函数，
   后续改轮次查询不会牵动归属，反向亦然。

## ⑥ 观察（不阻断，如实登记）

- **e2e 既有失败，与本单无关（已做基线对照）。** `tests/e2e/waterfall/waterfall.spec.js:312`
  `122 刷新失败保留旧已提交页面可用并给出错误提示` 断言 `toHaveCount(12)`，实得 10。判定依据：本单零改动
  `src/web/**`、`src/server/waterfall/filter.js` 与该 spec（`git status` 均无本单痕迹）；把本单改动整体还原到
  仓外副本 `D:\tmp\r15-04\baseline`（`node --test` 1119 pass / 0 fail）后，同一条 e2e 连跑两次**同样 10≠12 红**。
  成因：`strict=lenient` 映射 `onlyUndownloaded`，夹具中 2 张 `owned=1` 卡被如实隐藏（`filter.js:48–50`），
  与该断言期望的 12 冲突——属 756 滤镜语义与 M2 期 e2e 期望的既有分歧，另案处理。
- 本轮同跑的其余 e2e：`688-completion-rescroll`、`dpy`、`waterfall` 三文件 **24 passed / 1 failed**（上条）。
- 我启动的临时服务进程已全部停止（15199／15299 端口已释放）；仓外副本仅用于对照，未进入仓库。
