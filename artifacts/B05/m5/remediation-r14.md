# B05M5 方案整改 r14（靶子＝一审增量 r15 `FAIL/5`）

## 0 对象、指纹与环境事实

- 方案对象：`artifacts/B05/m5-plan.md`。
- 整改前（r14 前）：整文件 `339045 B / 42282d75748ec862e92bebbbaaa0b01b4c6a2b0359af76e5f52b7c83f0256d2f`；正文 `338927 B / 954 行 / 0b8db3d8c4df44cc33048caa2cb9c54cd94b78c6a4c5792f4bb122a332edaf2a`。
- 整改后：整文件 `343928 B / 1c6b135bf2edbab06389cbb65b6cd9559f200acd8847422b5189a0dca9420001`；正文 `343810 B / 955 行 / 1f1538e099b2dacdf0c4c2784e6bdeda910feb8e79945ae5b207948de142be8d`。
- 审核靶子：`artifacts/B05/review-m5/B05M5-part01-first-r15.md`（`PASS REPORT`／`FAIL/5`，S-01—S-05）。
- 环境事实（主控已做，本单未再改 `package.json`）：`package.json:18` `"sharp": "^0.34.0"`；实跑 `node -e "console.log(require('sharp').versions.vips)"` → `8.16.1`；`require('sharp').versions.sharp` → `0.34.0`。
- 断言入口：`node artifacts/B05/m5/r14-assertions.mjs` → 末行 `B05M5_R14_ASSERTIONS: PASS/5`。

## 1 S-01 · 补取链没有「已消费 roundId」集合

### 病根行

- r14 前 `:692②` 逐轮「范围判据→GET→`consumeCompletion`」，`:692③` 只有 `advanceCursor`，没有已消费轮登记；`§3:709` 只登记 applied 订阅者集合。
- 审核反例：游标 4，R6 的 SSE 先入待办并消费一次；随后 flush ② 从 4 取 `[R5,R6]`，R6 再 `consumeCompletion` → `{"notify":[6,5,6]}`。

### 选定改法（写死）

选审核要求第 1 条：**会话内登记已消费轮**。`similarity-session.js` 每画师新增 `consumedRounds`（按 `artistId` 的 roundId 集合），在 §3:709 登记；`consumeCompletion` 入口先判重，命中返回 `{consumed:false}`，不 notify／不 applied／不刷新／不重复删除；未命中才在一次调用内完成 notify、applied／刷新、写入 `consumedRounds`、删除 `pendingCompletions`，并返回 `{consumed:true}`。游标只负责「不重放历史」。

`advanceCursor(c, orderedUnread, resolvedRoundIds)` 的已解决集合＝本次 `consumed:true` 的新消费 ∪ `consumed:false` 的已消费命中；两者同出一份返回，不建第二张表。因此 R6 先经待办消费后，下一次 ② 仍消费 R5、跳过 R6 的通知，游标连续推进到 6，不会卡在 5。

applied 订阅者不再是补偿层：它只是下游渲染消费者；页面 `roundId` 判据只用于本页重挂载后的重复应用幂等，不承担 session 去重。session 的唯一判重账是 `consumedRounds`。

### 全部使用点

| 位置（整改后） | 改法 |
|---|---|
| `m5-plan.md:688` | 删除「游标推进与删除在同一次调用内完成」的旧句，换成 `consumedRounds` 入口判重＋`{consumed:true/false}` 返回 |
| `m5-plan.md:691` | B08 渲染面改为「session 不重复 applied；页面判据只做重挂载幂等，不是第二层补偿」 |
| `m5-plan.md:692` | ①② 待办消费句、③ `advanceCursor` 签名与已解决集合、中间态 R6 说明、④ 重放句同步 |
| `m5-plan.md:709` | §3 状态持有者新增 `consumedRounds`；写明 applied 订阅者不是补偿层；`consumeCompletion` 不写游标 |
| `m5-plan.md:715` | §3 表外说明补 `consumedRounds` 判重 |
| `m5-plan.md:928` | §7「完成事实消费」同句同步，并写明 `consumedRounds` 是唯一判重账 |
| `m5-plan.md:896` | 689 行断言引用改为 `r14-assertions.mjs` S-01；旧 `cursor=5` 期望改为新规则的 `cursor=6` |

### 断言实得

`node artifacts/B05/m5/r14-assertions.mjs` 第一行：

```json
{"notify":[5,6],"r6Once":true}
```

脚本内部同时断言 `session.cursor === 6`；R6 只出现一次。

### 五项表态

| 项 | 表态 |
|---|---|
| 1 功能完整 | 复演审核反例，R6 只消费一次，通知 `[5,6]`；有脚本实跑输出。 |
| 2 模块化 | `consumedRounds` 只在 `similarity-session.js` 会话状态中，已登记 §3:709；`advanceCursor` 仍为纯函数，未新增模块。 |
| 3 禁止补丁套补丁 | 唯一消费权威收敛到 `consumeCompletion` 入口；删除「B08 同键替换／页面 roundId 判据补偿 session 重复」的依赖。 |
| 4 禁止无判定 | `consumedRounds` 有唯一写方（`consumeCompletion`）与读方（同入口判重），无零读者公开面、无不可达分支。 |
| 5 修改空间 | `consumeCompletion`、`advanceCursor`、`pendingCompletions` 三者职责仍分离；已消费事实只由 `consumedRounds` 表示一处，不新建第二张表。 |

## 2 S-02 · 未供封面时手动刷新两处合同相反

### 病根行

- r14 前 `:471`／`:474`／`:900` 明定未供封面（`submitCacheRescan` 未注入）时 `intent='manual'` 零提交、零 kick。
- r14 前 `:635`／`:892` 的 `687-01` 断言又把手动刷新列为重新准入入口。
- 审核反例：`coverProvider=false`、引擎已构造、`POST refresh intent=manual` → `{"gate":0,"testReAdmits":true,"nextScanOnly":true}`。

### 选定改法（写死）

只留一个再准入入口：**下一轮扫描**（scheduler 按画师例行扫描产生的新 crawl 轮／扫描任务）。未供封面态手动刷新零提交、零 kick、不构成续办；封面就位后手动刷新只触发一次后续补扫扫描任务，准入仍走同一 `submitCandidate`，手动刷新本身不是再准入入口。删除 `:892` 中「新轮或 `intent='manual'` refresh→`submitCacheRescan`→`ensureTask`」把手动刷新列为入口的表述。

### 全部使用点

| 位置（整改后） | 改法 |
|---|---|
| `m5-plan.md:635` | 未就位段改为「未供封面态唯一入口＝下一轮扫描；手动刷新零提交、零 kick、不构成续办」 |
| `m5-plan.md:893` | `687-01` 断言对象改为同一句；删除手动刷新入口表述 |
| `m5-plan.md:901` | 755 分段②保留「手动刷新提交的补扫任务」但补明「该任务就是下一轮扫描，准入仍走同一 `submitCandidate`，手动刷新本身不是入口」 |

未改 `:471`／`:474`／`:747`：它们原本已写「手动补扫唯一门＝封面读面可用；未注入时零提交零 kick」，与选定改法一致，不需要反向修改。

### 断言实得

未供封面态：

```json
{"reAdmitVia":"next_scan"}
```

`coverProvider=true` 反向结果：

```json
{"coverProvider":true,"reAdmitVia":"next_scan","manualRefreshSubmit":1,"manualIsEntry":false}
```

即：手动刷新只提交一次后续扫描任务；再准入入口仍是 `next_scan`，不是手动刷新。

### 五项表态

| 项 | 表态 |
|---|---|
| 1 功能完整 | 未供封面态手动刷新零提交、零 kick，再准入只由下一轮扫描承担；两态输出均由脚本断言。 |
| 2 模块化 | 入口仍在 `routes.js`／既有 `submitCacheRescan` 门；未新增模块或路由。 |
| 3 禁止补丁套补丁 | 同一合法装配态只剩一个结果；没有为手动刷新保留旁路准入。 |
| 4 禁止无判定 | 不新增「awaiting_next_scan」类状态；未供封面态没有无调用方的入口。 |
| 5 修改空间 | 「再准入」事实只在 `:635`／`:893` 同一句；`intent` 门仍只在 `:471`／`:747` 一处定义。 |

## 3 S-03 · `pendingRefresh[artistId]` 单槽被后轮覆盖

### 病根行

- r14 前 `:689`／`:692④` 的 `pendingRefresh[artistId]` 每画师只有一个 `{roundId, attempts}`；timer 回调也未声明经 `flushChain` 串行。
- 审核反例：R5、R6 同时在待办，两次核对 GET 均 503 → `{"pendingRefresh":"R6","r5Timer":false}`，R5 的通知与重锚永久丢失。

### 选定改法（写死）

把登记改成**按 artistId 的有序待重放列表**：同一 `pendingRefresh[artistId]` 键下按 roundId 升序排队，元素仍为 `{roundId, attempts, phase:'verify'|'view'}`；每画师仍只有一个登记持有者，不新开第二张表。timer 回调必须经同一 `flushChain` 串行；重放成功的元素出队，失败按 `min(5000ms×2^attempts,60000ms)` 重排（按列表首元素 attempts 计算；失败元素 attempts+1 后仍留列表，下一次按新的首元素重算）。

### 全部使用点

| 位置（整改后） | 改法 |
|---|---|
| `m5-plan.md:689` | 同一句改为有序列表＋同一 timer＋`flushChain` 串行＋成功出队/失败重排；`ok=false` 改为追加元素 |
| `m5-plan.md:692` | ① GET 失败改为按 roundId 升序插入列表；④ 与 `:689` 同一句；成功/失败按元素出队与重排 |
| `m5-plan.md:709` | §3 状态持有者改为「按 artistId 的有序待重放列表」；生命周期改为元素出队/整列表清除 |
| `m5-plan.md:715` | §3 表外说明同步为「每画师有序待重放列表」 |
| `m5-plan.md:894` | 688 行断言中的 `pendingRefresh` 改为列表入列/出队，引用 `r14-assertions.mjs` S-03 |

### 断言实得

`node artifacts/B05/m5/r14-assertions.mjs`：

```json
{"notify":[5,6],"refreshes":[5,6],"dropped":0}
```

R5、R6 各失败一次后同链串行成功，二者都通知、都刷新、零丢失。

### 五项表态

| 项 | 表态 |
|---|---|
| 1 功能完整 | 多轮同时待办不再互相覆盖；R5/R6 都通知、都刷新，`dropped=0`。 |
| 2 模块化 | 列表仍是 `similarity-session.js` 的单一状态持有者，已登记 §3:709；未新增重试表。 |
| 3 禁止补丁套补丁 | 没有为「后轮覆盖前轮」另加第二定时器或第二队列；同一 timer／同一 `replayPending`。 |
| 4 禁止无判定 | 列表元素有明确入列、出队、重排路径；无零读者字段。 |
| 5 修改空间 | `pendingRefresh` 一处定义、一处持有、一处 timer；`flushChain` 仍为唯一串行门。 |

## 4 S-04 · `awaiting_next_scan` 是未登记的新状态

### 病根行

- r14 前 `:635`／`:892` 出现 `pending='awaiting_next_scan'`；§3:704–713 无登记，017/019 无列，也没有从 candidate＋无回执＋无 coverProvider 的派生定义。
- 审核反例：`{"state":"awaiting_next_scan","registeredHolders":0}`。

### 选定改法（写死）

删除伪状态，改为既有列的派生描述：**任务 `done`、作品仍 `candidate`、无跨轮成功回执 → 下一轮扫描按准入重新认领**。不新增枚举值、不新增列、不在 §3 加持有者；`reAdmit='next_scan'` 是派生结果，不是新状态。

### 全部使用点

| 位置（整改后） | 改法 |
|---|---|
| `m5-plan.md:635` | 未就位段改为上述派生句，删除 `awaiting_next_scan` |
| `m5-plan.md:893` | `687-01` 断言对象改为同一派生句，删除 `awaiting_next_scan` |

方案正文检索 `awaiting_next_scan` 0 命中（本报告为复述病根保留该词）。

### 断言实得

```json
{"taskStatus":"done","workState":"candidate","receipts":0,"reAdmit":"next_scan","newState":null}
```

脚本同时断言 `m5-plan.md` 不含 `awaiting_next_scan`。

### 五项表态

| 项 | 表态 |
|---|---|
| 1 功能完整 | 复演「未供封面→任务 done→候选无回执」，输出证明没有新状态，再准入仍由下一轮扫描承担。 |
| 2 模块化 | 不新增列/枚举/持有者；派生只用既有 `crawl_task.status` 与 `crawl_work` 状态。 |
| 3 禁止补丁套补丁 | 不保留旧状态名做兼容；直接删除伪状态。 |
| 4 禁止无判定 | 不存在「只有字符串、无存储列、无派生实现」的字段。 |
| 5 修改空间 | 状态真值仍只在 `crawl_task.status`；没有第二真相。 |

## 5 S-05 · `sharp` 未登记为依赖

### 病根行

- r14 前 §5 依赖表只列比较算法，未列图像解码；`:154`／`:932` 已指定 `sharp` 解码，但真实读图断言在审核时点 `MODULE_NOT_FOUND`。
- 现状：主控已把 `sharp@^0.34.0` 加进 `package.json` 并安装；本单只登记，不再改 `package.json`。

### 选定改法（写死）

§5 新增「图像解码」行：**图像解码唯一入口＝`sharp`（`package.json` dependencies，libvips 预编译）；仅 `metricsOfPair` 调用，别处不得二次 `require('sharp')`**。`:154`／`:812`／`:933` 使用同一句，不另立第二说法。

### 全部使用点

| 位置（整改后） | 改法 |
|---|---|
| `m5-plan.md:154` | 边界说明前置同一句 |
| `m5-plan.md:812` | §5 依赖表新增「图像解码」行 |
| `m5-plan.md:933` | §7 比较算法选择行嵌入同一句 |

### 断言实得

- `node -e "console.log(require('sharp').versions.vips)"` → `8.16.1`
- `node -e "console.log(require('sharp').versions.sharp)"` → `0.34.0`
- `node artifacts/B05/m5/r14-assertions.mjs` 末段：

```json
{"sharp":"0.34.0","vips":"8.16.1","deterministic":true,"varianceMin":10176.1875,"correlation":1}
```

同一固定 PNG 两次 `metricsOfPair` 结果 `assert.deepEqual` 严格相等；`varianceMin>0` 证明真实解码。

### 五项表态

| 项 | 表态 |
|---|---|
| 1 功能完整 | 依赖已登记，真实读图断言可运行；固定 PNG 两次调用逐字段严格相等。 |
| 2 模块化 | 解码唯一入口为 `metricsOfPair`；`comparator.js` 是唯一落点，别处不得二次 require。 |
| 3 禁止补丁套补丁 | 不引入第二解码库、不做格式回退；同一 PNG 解码路径唯一。 |
| 4 禁止无判定 | 不新增未登记依赖面；`sharp` 有明确消费点与调用方。 |
| 5 修改空间 | 解码事实只在 §5 一行＋同一句三处引用；`package.json` 是唯一依赖来源。 |

## 6 逆替换复算与改动面

以 r14 前正文为基线，逆置本单 16 个正文替换点并删除 §5 的 1 行插入：

```text
REPLACEMENTS=16 INSERTIONS_REMOVED=1
MATCHES_PRE_R14_BODY=true
RESTORED_BODY_BYTES=338927 SHA=0b8db3d8c4df44cc33048caa2cb9c54cd94b78c6a4c5792f4bb122a332edaf2a
```

`git diff --no-index` 实得：`1 file changed, 18 insertions(+), 17 deletions(-)`。hunk 仅覆盖：

`154`、`635`、`688-689`、`691-692`、`709`、`715`、`811(+812)`、`892-893`、`895`、`900`、`927`、`932`、`951`（指纹来源句改指本报告 `remediation-r14.md`），末行元数据 `956-957`。逐项归属：S-05＝154/811/932；S-02/S-04＝635/892-893/900；S-01＝688/691/692/709/715/927/895；S-03＝689/692/709/715/894；951 为末行指纹来源同步。无第三类改动。

B05M5_REMEDIATION: DONE
