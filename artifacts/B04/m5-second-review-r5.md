# B04 M5 施工二审 r5（主控转写）

> 来源：二审会话只读输出 `D:/tmp/b04m5sr5.last`，5634 字符。审核方声明「只读审核，未修改仓库文件」，其自述的转写文件未落盘，由主控逐字转写归档，未改动正文内容。

---

FINAL: FAIL/1

R4-B01 三处整改均真关闭；候选仅减少约定的38字节，没有逻辑或断言改动。但测试导出复核发现一项同类遗漏：`m5-env.js` 转导出的 `seedAccount` 仅被未使用的import接住，没有实际读取或调用，第4项仍不成立。

只读审核，未修改仓库文件。以下正文供主控转写至 `artifacts/B04/m5-second-review-r5.md`。

## 1．候选及改动范围

开始、结束均独立复算：

```text
FILES=351
TOTAL_BYTES=2537870
MANIFEST_SHA256=ebb900f1bc655994104f58e1d080783ae8ff57f97b2748f115730e46b62c7340
```

与派单及主控gate一致。

在内存中仅补回三处删除，再按上一轮算法计算，精确恢复本审r4候选：

```text
FILES=351
TOTAL_BYTES=2537908
MANIFEST_SHA256=9d78971452751a81276d86ee4c648de96899c4430d637afdb4b72688d1bf278a
```

| 文件 | 改前／改后字节 | 差值 |
|---|---:|---:|
| `tests/e2e/fixtures/platform-env.js` | 2722→2698 | −24 |
| `tests/integration/identity/_fixture.js` | 3916→3909 | −7 |
| `tests/unit/crawl/_crawl-fixture.js` | 2840→2833 | −7 |

因此本轮没有夹带其他候选改动，`src/`及测试断言均未改变。

一审r12的另一摘要也已复现：

```text
r8-hastree格式：fe774207dd3b0c29d6251ba7a92052a9cafbe64258a3ea057d756eb5ffbbfd02
hashtree格式：  ebb900f1bc655994104f58e1d080783ae8ff57f97b2748f115730e46b62c7340
```

两者是清单序列化口径不同，不是候选内容不一致。

## 2．R4-B01逐条判定

| 整改项 | 实际核验 | 判定 |
|---|---|---|
| `platform-env.js` 的call | `:16`已删除import成员，原reexport整行已删；全文件 `\bcall\b` 0命中，exit=1 | 关闭 |
| identity夹具的tempDb | `:9`为私有函数，`:21`仍由 `identityFixture`调用，函数体未改 | 关闭 |
| crawl夹具的crawlClock | `:13`为私有函数，`:19`仍作 `setupCrawl`默认参数，函数体未改 | 关闭 |

全仓指定模式实测只剩：

```text
tests/integration/attribution/_fixture.js:22:
export function tempDb(t) {
```

该出口有真实消费者：`source-preference.test.js:9`导入，`:28/:67/:99`调用，合法。

`call`原本在 `platform-env.js` 没有内部用途，本次删除的是冗余绑定及转导出。其原实现 `tests/integration/platform/_fixture.js:367`保留，`accounts.test.js:23`等真实调用保留。

实际ESM导入也成功：

```text
platform-env.js → ["startPlatformE2eEnv"]
identity/_fixture.js → 原有7个有效出口，tempDb不再导出
crawl/_crawl-fixture.js → ["createTestEngine","setupCrawl","yRecord"]
```

## 3．测试层导出复核

标准与r4一致：测试层同样适用第4项。消费者必须实际读取、调用或传递该绑定；单纯未使用的import不能证明真实消费。转导出须沿对应模块路径追踪，不能用原出处的同名调用代替。

独立AST复核：

```text
测试模块=182
含导出文件=20
导出符号=87
解析错误=0
没有导入边的出口=0
有真实消费的出口=86
仅有未使用导入的出口=1
```

以下路径均相对 `tests/`。抽查15项：

| 导出符号及位置 | 实际使用位置 | 结论 |
|---|---|---|
| `e2e/fixtures/platform-env.js:27 startPlatformE2eEnv` | `e2e/platform-accounts.spec.js:10`调用 | 合法 |
| `e2e/fixtures/proof.js:21 shot` | `e2e/account-buttons-interaction.spec.js:79`调用 | 合法 |
| `e2e/fixtures/m5-env.js:15 seedArtist` | `e2e/artist-panel/exception-filter.spec.js:30`调用 | 合法 |
| `e2e/fixtures/workbench-seed.js:7 seedReviewWorkbench` | `e2e/review-workbench-decide.spec.js:16`调用 | 合法 |
| `integration/attribution/_fixture.js:22 tempDb` | `integration/attribution/source-preference.test.js:28`调用 | 合法 |
| `integration/account-health/_fixture.js:98 m3Fixture` | `integration/account-health/actions.test.js:10`调用 | 合法 |
| `integration/crawl/_results-fixture.js:15 createResultsFixture` | `integration/crawl/results-routes.test.js:21`调用 | 合法 |
| `integration/identity/_fixture.js:20 identityFixture` | `integration/identity/b03-r1-seq88.test.js:44`调用 | 合法 |
| `integration/library/_fixture.js:20 manualScheduler` | `integration/library/renamer-core.test.js:132`调用 | 合法 |
| `integration/platform/_fixture.js:271 fakeProxyLine` | `integration/platform/network-health.test.js:13`调用 | 合法 |
| `integration/_listen.js:21 listenFree` | `e2e/fixtures/m3-env.js:78`调用 | 合法 |
| `unit/crawl/_crawl-fixture.js:19 setupCrawl` | `integration/crawl/engine-egress.test.js:17`调用 | 合法 |
| `unit/crawl/_crawl-fixture.js:34 createTestEngine` | `integration/crawl/engine-egress.test.js:23`调用 | 合法 |
| `unit/platform/port-pool-helpers.js:6 fakeClock` | `unit/platform/port-pool-dispatch.test.js:27`调用 | 合法 |
| `e2e/fixtures/m5-env.js:12 seedAccount` | 仅 `exception-filter.spec.js:7`未使用导入 | **不成立** |

### R5-B01：seedAccount转导出没有真实消费者

**阻断，第4项，计一项。**

实际链：

```text
m3-env.js
  → m5-env.js:10 导入seedAccount
  → m5-env.js:12 转导出seedAccount
  → exception-filter.spec.js:7 导入seedAccount
  → 无后续读取或调用
```

本审读取完整222行用例，并亲自解析AST：

```text
exception-filter.spec.js：
seedAccount非import引用数=0
```

`m5-env.js`自身也仅在`:10/:12`导入、转导出该符号。其他消费者均未导入此出口；未发现namespace或动态引用补充消费。

`m3-env.js:103`及 `account-buttons-interaction.spec.js:66`等调用的是原模块出口，不能充作 `m5-env.js`这一额外出口的消费者。

一审r12把 `exception-filter.spec.js:7`的import声明列为合法消费者，其“0无消费者”只证明有导入边，未证明实际使用。本项不是本轮引入，但属于用户明确要求再次发现即阻断的同类遗漏。

## 4．行为、断言及功能未回退

本轮三处实际删除没有行为变化风险：

- `platform-env.js`仍从同一模块导入并使用 `fakePixiv`、`fakeDanbooru`、`testLauncher`，模块求值关系保留。
- `startPlatformE2eEnv`仍在`:27`导出；两个E2E入口分别在 `platform-accounts.spec.js:10`、`platform-connection.spec.js:11`实际调用。
- 两个函数只是收回export，定义、函数体、内部调用和默认参数均未改。
- 未发现被删 `call`出口的字符串动态引用或namespace消费。
- 完整候选逆向复原证明没有断言、用例或产品逻辑改动；M5的121 seq功能结论沿用r4，当前seq表仍为121行、121个in。

本审亲跑使用crawl夹具的四组测试：

```text
node --test tests/unit/crawl/scheduler.test.js tests/unit/crawl/gates.test.js tests/unit/crawl/queue.test.js tests/unit/crawl/engine.test.js

tests31 / pass31 / fail0 / skipped0
```

已打开主控 `evidence/m5-r9-gate-main.txt`。候选内嵌哈希与本审一致；源码最后修改为16:25:05，gate记录16:32:49，文件落盘16:34:46，时间自洽：

```text
node --test：871 / 870 pass / 0 fail / 1 skip
四校验器：全部PASS，B04为106/205/4，keys=823
代码扩展名超20000 B：0
build：exit0
Playwright：222 passed
```

全量gate来源为主控真实环境实跑。本审另亲跑四校验器均PASS；334个代码文件超限0。gate全绿不能替代模块出口真实消费者核验。

## 5．五项逐项表态

| 判据 | 表态 | 依据 |
|---|---|---|
| 功能完整：每条规则落地、有可运行证据、不丢seq覆盖 | 成立 | 无src或断言改动；完整逆向复原上一候选；121 seq结论未回退 |
| 模块化：依赖单向、职责分层、领域可脱离UI测试、单文件≤20KB | 成立 | 无新层或新依赖；领域31测通过；代码超限0 |
| 禁止补丁套补丁：同一业务规则一个权威实现，无覆写、旁路、兼容层 | 成立 | 仅收回出口；原实现及真实调用保留 |
| 禁止给不存在的东西加判定、校验，包括无调用方公开面 | **不成立** | R5-B01的seedAccount转导出无实际消费 |
| 良好修改空间：小改动不牵涉过多更改、同一事实不重复表示 | 成立 | 三处改动局部，函数实现未复制，无逻辑重排 |

## 6．观察项

- 一审关于主控摘要无法复现的疑点，本审已解除；两种算法均可精确复现，不计阻断。
- 现有gate保留1个skip，未将其写成全部测试均执行通过。
- R5-B01为既有遗漏，不归因为本轮整改引入，也不重复记作R4-B01未关闭。

R4-B01已关闭；本轮没有逻辑、断言或功能回退。测试层仍剩一项无真实消费者公开面，五项未同时成立。

FINAL: FAIL/1
