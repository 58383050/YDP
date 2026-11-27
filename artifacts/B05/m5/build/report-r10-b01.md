# B05 M5 整改 r10-b01：完成刷新不再保护观看锚点（二审全量 r3 阻断 1）

## 1. 缺陷与改法对应

| 缺陷 | 改法 | 落点 |
|---|---|---|
| 整轮完成入口 `applySimilarityCompletion()` 走普通保位刷新，请求体无条件带 `anchorWorkId`，服务端按旧作品归页，结算后 `scrollTo(0,0)` 落到旧作品所在页页顶 | 完成＝全流重建：走不带锚的刷新，响应即第 1 页 | `src/web/waterfall/WaterfallPage.vue:288` |
| 严格／宽松主动切换复用同一条带锚请求，而该入口意图是回全流顶部 | 同上，切到不带锚的刷新 | `src/web/waterfall/WaterfallPage.vue:278` |
| 请求体只有一处构造，但语义与「保位／不保位」不挂钩 | `refreshView({ keepPosition })` 单参决定键的存在与否；`anchorWorkId` 只在保位时出现 | `src/web/waterfall/WaterfallPage.vue:305-320` |

依据原件：`DOMAIN_LOCKED.json` RUN-02、`GM_F06.json` GM-319（整轮真正结束后统一全流重排且不保护观看／滚动位置）；GM-051 的保位只属「普通后台更新」。

## 2. 两类入口的名字与各自请求体

| 语义 | 入口 | 请求体 |
|---|---|---|
| 保位刷新（普通后台更新／名单回执） | `onBlacklistChanged()` → `refreshView()`（缺省 `keepPosition: true`，`:343-344`） | `{ strict, viewId, anchorWorkId: <visibleAnchorWorkId()> }` |
| 回全流首屏（整轮完成） | `applySimilarityCompletion()` → `refreshView({ keepPosition: false })`（`:288`） | `{ strict, viewId }`——**不含** `anchorWorkId` 键 |
| 回全流首屏（主动筛选切换） | `onStrictChange()` → `refreshView({ keepPosition: false })`（`:278`） | `{ strict, viewId }`——**不含** `anchorWorkId` 键 |

服务端未改一行：无锚即第 1 页（`src/server/waterfall/view.js:58-62` → `store.freeze(..., anchor?.page ?? 1, ...)`），语义由「带不带这个键」表达，不加布尔开关。

## 3. 红态（先写用例，未改实现）

新增跨页反例：`tests/e2e/waterfall/688-completion-rescroll.spec.js:92`（种子 45 张＝两页，`PAGE_SIZE=40`）。
前置：加载更多到 `page=2`、滚过第 1 页所有列的底边，使视口顶部落在第 2 页作品上（断言 `secondPageIds` 含视口锚）。

```
[2/2] … › 688 完成刷新不带视口锚：第 2 页触发完成 → 请求无 anchorWorkId、响应第 1 页无锚、回顶
  1) …
    Error: 完成重建的请求体不得带视口锚（带键即保位语义）
    expect(received).not.toHaveProperty(path)
    Expected path: not "anchorWorkId"
    Received value: 41
  162 |   const fresh = refreshBodies.slice(requestBodiesBefore);
  163 |   expect(fresh.length, '完成事实必须驱动页面真实刷新').toBe(1);
> 164 |   expect(fresh[0], '完成重建的请求体不得带视口锚（带键即保位语义）').not.toHaveProperty('anchorWorkId');
  1 failed / 1 passed
```

`Received value: 41` 是第 2 页作品 ID——旧实现确实把第 2 页视口锚写进了完成刷新请求。

## 4. 绿态

```
Running 3 tests using 2 workers
  ok 1 … 688 整轮完成一律回顶：reordered 为 false 与 true 都不保位（GM-319、RUN-02） (819ms)
  ok 2 … 1068 普通后台刷新保位：内容变化跨页后仍回到当前作品（删掉锚点即红） (2.0s)
  ok 3 … 688 完成刷新不带视口锚：第 2 页触发完成 → 请求无 anchorWorkId、响应第 1 页无锚、回顶 (863ms)
```

新 spec 的断言（两态各一遍，`reordered=false` / `true`）：请求体无 `anchorWorkId` 键、响应 `page=1` 且 `anchor=null`、`scrollY=0`，并保留「文档高度 ≥1500」以证明回顶不是被短页夹到 0。
原有 688 回顶分支（`:34`）与 1068 保位分支均未改断言，仍绿——保位语义没有被这次修改带走。

## 5. 变异红（仓外副本）

在 `D:\tmp\r275-mut-b01-b`（`src/tests/tools/dist` 全量副本，`node_modules` 走 junction）把完成入口改回带锚请求：

```
288 | const applied = await this.refreshView();   // 变异：完成入口回到 keepPosition 缺省（带锚）
```

`node vite build` 后跑同一 spec：

```
  ok 1 … 688 整轮完成一律回顶：reordered 为 false 与 true 都不保位（GM-319、RUN-02） (747ms)
  x  2 … 688 完成刷新不带视口锚：第 2 页触发完成 → 请求无 anchorWorkId、响应第 1 页无锚、回顶 (565ms)
    Error: 完成重建的请求体不得带视口锚（带键即保位语义）
    Expected path: not "anchorWorkId"
    Received value: 41
```

同一变异下单元契约用例也红（`tests/unit/web/688-refresh-body.test.js`）：

```
✔ 688 保位刷新（普通后台更新／名单回执）请求体带视口锚
✔ 688 回全流首屏（整轮完成／筛选切换）请求体不带 anchorWorkId 键
✖ 688 两个回全流首屏入口都走 keepPosition: false，且只有它们不带锚
  AssertionError: 整轮完成与筛选切换各一处 — 1 !== 2
```

副本已删除（`D:\tmp\r275-mut-b01-a/-b`、`D:\tmp\r275-b01-orig` 三个目录均不存在）。

## 6. `node --test` 末四行

```
ℹ tests 1098
ℹ pass 1097
ℹ fail 0
ℹ skipped 1
```

（较本轮开工前 1094／1093 多 4 例，即新增 `tests/unit/web/688-refresh-body.test.js` 的 4 条契约断言。）

## 7. 门禁脚本

`powershell -ExecutionPolicy Bypass -File artifacts/B05/m5/build/run-e2e-1068.ps1`（计数缺陷 r10-b08 未修，见下）：

```
=== vite exit: 0 ===
  ok 1 … 688 整轮完成一律回顶：reordered 为 false 与 true 都不保位（GM-319、RUN-02） (811ms)
  ok 2 … 1068 普通后台刷新保位：内容变化跨页后仍回到当前作品（删掉锚点即红） (1.9s)
=== summary: ok=2 not ok=0 ===
```

脚本在「看到 2 条结果行」时即定论（r10-b08 的计数缺陷：它按 2 例设计，而现在同名 spec 里有 2 例），因此把第 3 条截掉、并因 `ok -ne 2` 以退出码 1 结束。**不以退出码为准**，按判据直接跑同一命令的三个 spec 取原始输出（§4）：`ok=3 not ok=0`，全绿。

## 8. `anchorWorkId` 逐处归属

`rg -n "anchorWorkId" src/web/waterfall/WaterfallPage.vue`：

| 行 | 内容 | 类别 |
|---|---|---|
| `:192` | `qs.set('anchorWorkId', ...)` | 首屏 GET 的查询参数（seq 651 重启恢复：服务端按锚点归页）——只属首屏加载入口 |
| `:206` | `payload.anchor ? payload.anchor.workId : null` | 响应读面：首屏响应里的锚点作品，用于 `scrollIntoView`（`:207-209`） |
| `:305` | 注释 | 说明「带不带该键即语义」 |
| `:318` | `...(keepPosition ? { anchorWorkId: this.visibleAnchorWorkId() } : {})` | **唯一的刷新请求体构造处**：保位入口带，回全流首屏入口不带 |

即：写入侧只有「首屏 GET 的 qs」与「保位刷新的 body」两处，二者分别对应两个不同入口，没有第三处；`visibleAnchorWorkId()` 的求取仍只有定义 1 处（`:295`）＋被 body 引用 1 处（`:318`）。

## 9. 五项自证

**第 1 项 功能完整**：本单义务段＝「整轮完成与主动筛选切换都不保护观看锚点，完成后回全流顶部」。证据：`688-completion-rescroll.spec.js:92` 两态绿（§4）、`688-refresh-body.test.js` 4 条绿（§6），变异下同两处皆红（§5）。原 688 回顶分支与 1068 保位分支仍绿，未丢既有 seq 覆盖。

**第 2 项 模块化**：
- 依赖接口不依赖实现：本改动没有新增跨模块 import；仍只消费 `store.js` 的既有命名导出（`setWaterfallView` 等）与 `page-navigation.js` 的注入面，未深引用对方内部路径或字段。
- 单一职责：`refreshView` 的唯一问题＝「按指定语义重建本页所属浏览文档」；移走「刷新」这个问题，`refreshBody` 语义、`ownerVersion` 归属、`applyView` 提交、`clearIntent` 收尾一起失效——共灭，不掺第二个问题。锚点求取（`visibleAnchorWorkId`）单独成方法，移走「视口锚是什么」这个问题只它失效。
- 组合优先于继承：未新增 `extends`；语义以参数 `{ keepPosition }` 注入，不是子类或覆写。
- 状态纪律：未新增任何模块级／全局可变状态，未新增 `@state-holder`；`keepPosition` 是每次调用的入参（纯输入），不落外部。
- 20 KB：`WaterfallPage.vue` 19886 B（改动前 19892 B，净减 6 B）、`688-completion-rescroll.spec.js` 11081 B、`688-refresh-body.test.js` 4212 B；`src`/`tests` 中钩子管辖扩展名 `>20000 B` 计数 = 0（唯一两件超限文件是 `src/server/pinyin-table.json`、`src/server/tag-cn.json`，扩展名 `.json`，不在钩子管辖面内）。

**第 3 项 禁止补丁套补丁**：刷新请求体**仍只有一处构造**（`WaterfallPage.vue:316-320`，一处 `JSON.stringify({…})`），两类语义靠同一个表达式的键存在性区分，没有第二份请求体、没有覆写 `fetch`、没有服务端开关、没有兼容层。`refreshView` 本身也没有第二实现：两个回顶入口只是以不同参数调它。服务端一行未改（`view.js`／`store.js` 保持「无锚即第 1 页」）。

**第 4 项 禁止给不存在的东西加判定**：未新增公开面（`refreshView` 的 `keepPosition` 已有两个真实调用方，缺省值 `true` 也已有真实调用方 `onBlacklistChanged`）；未对上层已保证的不变量重复校验（不校验「响应是第 1 页」，服务端已保证）；未写不可达分支；未为「以后可能」写回退。

**第 5 项 修改空间**：以后新增一个「回全流首屏」入口，只需 `refreshView({ keepPosition: false })` 一行；新增一个保位入口用缺省调用。语义只在 `refreshView` 的签名与那一处 body 上表达，不在各调用点重复表示——本单新增的两个调用点都不带 `anchorWorkId` 字面量。

## 10. 与本单无关但实测到的既有红（未修，按「不修无关缺陷」登记）

仓内跑 `tests/e2e/waterfall` 全量时 2 例红，均在**未改动的基线副本**上复现（副本只把本单两处改动回退，其余与仓内一致），故不是本单引入：

| 用例 | 现象 | 基线副本复现 |
|---|---|---|
| `waterfall.spec.js:290` 122 刷新失败保留旧已提交页面可用 | 撤掉注入后 `toHaveCount(12)` 实得 10 | 是（同样 12→10） |
| `paging.spec.js:240` 118/119 乱序刷新不得回滚视图 | `toHaveCount(45)` 实得 43 | 是（同样 45→43） |

两例都表现为「刷新后少 2 张」，方向一致，疑似服务端冻结快照在刷新路径上的既有缺口，另案处理；本单未触碰 `src/server/*`。
