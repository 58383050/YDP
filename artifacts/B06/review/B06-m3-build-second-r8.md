SECOND_REVIEW_FULL: PASS/0

# B06 M3 施工终审 r8

## 1. F01/F02 闭环复核
派单越界检查：无

分别执行 `node D:/tmp/b06-m3/review-r7-probes.mjs <模式>` 和 `node D:/tmp/b06-m3/review-r6-probes.mjs <模式>`，六个指定模式均 exit 0。

| 探针 | 实测结果 |
|---|---|
| r7 `init-columns-save` | `saved=20 columnGets=3 afterSave.layoutColumns=20 final.layoutColumns=20`。迟到的启动响应仍返回 12，页面保持已保存的 20。 |
| r6 `init-columns` | 切画师后 `scope=2 artists=[2] state="ready" columnGets=1 columns=12 layoutColumns=12`，探针显式重读前已恢复偏好。 |
| r7 `pool-new-rest` | 冷却期 `duringCooldown=[]`。结束后 `acquire(1,background) → setTier(1,preview,true) → acquire(2,background) → grant(1) → grant(2)`，`accepted=[1,2] timers=0`。 |
| r6 `pool-rescroll-cooldown` | `coolingOutcome="http_429"`，旧项降档、当前项升档都成功，`finalAccepted=[1,2] finalRetries=0`。 |
| r6 `pool-rescroll` | 满槽时 `accepted=[]`，放槽后 `finalAccepted=[1,2] finalRetries=0`。 |
| r6 `pool-promote` | 等待项 1 升档成功，满槽时 `accepted=[]`，放槽后 `finalAccepted=[1,2] finalRetries=0`。 |

F01 闭合。`src/web/waterfall/WaterfallPage.vue:116,209,224–228,273–281` 让启动读取与保存通知共用实例上的单调序号，成功和异常均要取得当前序号的写入权。`src/web/waterfall/reveal-api.js:3–13` 是作品定位的 HTTP 客户端，生产调用在 `WaterfallPage.vue:34,96,358–360`，详见 §2。

F02 闭合。`src/server/platform/port-pool.js:262–284` 保留改档的微任务合并，新申请先进入候补队列再仲裁。实读唯一 `grant()` 调用在 `:223`，由 `arbitrate()` 根据 `rankOf` 和端口资格挑选。释放槽、资格恢复、改档和新申请均进入该仲裁。`pickPort()` 的剩余生产调用是 `run()` 的无容量快失败判断（`:319–326`），授槽仍走 `acquire()`。

## 2. T7 联动、回归与模块化
从 `rows-b06-m3.csv` 的 `test` 列逐行取 `ev`，用 `node --test --test-reporter=tap <测试文件…>` 分 13 组实跑，各组 exit 0，合计 **51 pass / 0 fail / 0 skip**。

| seq | Pass / Fail | seq | Pass / Fail |
|---:|---:|---:|---:|
| 69 | 15 / 0 | 745 | 3 / 0 |
| 79 | 2 / 0 | 746 | 10 / 0 |
| 740 | 2 / 0 | 747 | 2 / 0 |
| 741 | 2 / 0 | 748 | 4 / 0 |
| 742 | 4 / 0 | 749 | 1 / 0 |
| 743 | 2 / 0 | 750 | 3 / 0 |
| 744 | 1 / 0 | | |

同一命令另跑 26 个直接消费及守卫文件，**126 pass / 0 fail / 1 skip**，两组 exit 0。r7 的 24 个端口池资格、分配、槽位、换口、刷新和瀑布流翻页／画师／偏好回归文件合计 122 pass。补跑 `tests/integration/waterfall/routes.test.js`、`tests/integration/download/696-own-original-reveal.test.js`，合计 4 pass，覆盖实际定位端点、空目标和可用原图选择。跳过项为 `tests/unit/platform/port-qualification.test.js:208` 的监听失败构造，夹具报告候选口均受外部占用。

`node D:/tmp/b06-m3/review-r8-probes.mjs` exit 0，补充两组直接调用取证。

- `COLUMNS_PASS {"lateFailure":20,"destroyedResponse":20}`。真实页面方法丢弃迟到失败，页面销毁后迟到的成功响应也不写值。与 §1 的旧成功响应场景共同覆盖当前序号的两条写入分支。
- `REVEAL_PASS {"targetLog":[[77,"p1"],[77,null],[88,null]],"launched":["artist/page-1.jpg","artist/single.jpg"],"missingAndOfflineSettled":true}`。实际 `WaterfallPage.vue:358–360` 转调实际客户端模块和服务端 `src/server/waterfall/routes.js:76–84`。探针注入定位目标与系统动作，确认多页和单页身份正确下发，404 和断网均完成返回，未启动系统资源管理器。

### 模块职责与状态

| 模块 | 生产消费者与共灭 |
|---|---|
| `WaterfallPage.vue` | `src/web/App.vue:17` 挂载。移走瀑布流页编排，首屏、列数输入、分页、视图提交及页面事件接口一并失效。列数通知经 store 订阅函数进入，成功／失败仅由页面实例更新布局输入。 |
| `reveal-api.js` | 唯一生产调用是页面 `reveal(card)`，来自卡片经 `WaterfallMasonry.vue:23` 的事件转交。移走定位请求，`revealWork` 及其 POST 载荷一并失效。客户端传 `{workId,pageKey}`，服务端保持路径解析及系统动作职责。 |
| `port-pool.js` | `src/server/main.js:89` 构造，资格服务、取件、平台刷新及补录经公开池接口使用。移走端口分配，资格与冷却、候补及授槽、占用释放与换口调用链一起失效。`rankOf` 与 `eligible` 由唯一授槽循环消费，`run()` 的快失败和换口限制仍通过同一申请入口。 |

新增状态 `columnsSeq` 局限于 Vue 实例的列数读取，读写均在 `fetchColumns()`。候补、槽位及合并标记延续工厂实例闭包。六项 `@state-holder` 与 r7 一致，相对 M2 变更代码 `EXTENDS=[]`。T7 新增公开函数 `revealWork` 已定位其生产消费点。

## 3. 账目、候选、快照与门禁
- 独立对比 `D:/tmp/b06-m3/baseline.json` 的 875 个路径和完整 SHA-256。`src/**`、`tests/**` 和 `artifacts/B06/fill.json` 当前 898 件，`added=23 modified=31 removed=0`。新增 9 源码、14 测试，修改 12 服务端、12 前端、6 测试、1 账目。逐路径与 T7 申报 §3 相符。
- `node D:/tmp/b05-fp.cjs` 输出 `FILE=897 BYTES=62962 SHA=617aa2fa40ad82c886fda82dcbdcf675681b0e4c48972b50b8714e58f85c86b9`，与申报一致。文件数与清单大小只计 `src/**` 和 `tests/**`。
- 对比 `fill.json.rows` 与 `rows-b06-m3.csv` 的 seq、id、loc、test/ev、status、depends，`ROWS=13 FIELD_DIFF=0 LOC_BAD=0 LOC_COUNT=46`。逐行回读锚点与用例入口，首次视图、列数重读和排程在 `WaterfallPage.vue:224,248,273,377`，授槽入口在 `port-pool.js:245`。
- 按钩子代码后缀实扫 `src/` 与 `tests/`，`CODE_COUNT=0`。`WaterfallPage.vue=19623 B`，`reveal-api.js=612 B`，`port-pool.js=18404 B`，`main.js=19950 B`。
- `node tools/export-contract.mjs --out D:/tmp/b06-m3/review-r8-snapshot.json --seqs 69,79,740-750` exit 0，`modules=324 seq=96/13 missing=0 state=6`。与仓内快照比较为逐字节一致，SHA-256 `09783e02235b7969a4aa9eefdf2bbfabf463eb4fa1ccbb71fd17f92872dc9f88`。

| 命令 | exit | 末行 |
|---|---:|---|
| `node tools/verify-batch-plan.mjs` | 0 | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 0 | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B06` | 0 | `PASS BATCH-TABLE B06` |
| `node tools/verify-readers.mjs` | 0 | `PASS ZERO-READER keys=1390` |

## 4. 根因归并与结论
**0 个阻断根因**。两项锁定问题闭合，T7 直接消费方的回归和补充探针通过。

| 根因 | 终审 | 运行证据 |
|---|---|---|
| F01 · 列数读取的响应归属 | PASS | `init-columns-save` 保持 20 列，`init-columns` 切画师后保持 12 列，迟到失败及销毁后的响应均不写入。定位抽取的页身份和端点契约通过复核。 |
| F02 · 端口池授权优先权 | PASS | `pool-new-rest`、`pool-rescroll-cooldown`、`pool-rescroll`、`pool-promote` 均按 `[1,2]` 授权；`arbitrate()` 为唯一授槽入口。 |

人工核对派单四项无越界。`node tools/check-dispatch.mjs --strict D:/tmp/b06-m3/dispatch-codex-r8.md` 的五项原文、范围、方法词均 PASS。本结论针对锁定问题池、T7 及其直接消费面。正式验证采用指定探针、限定 Node 回归与四条校验器。

ROOTCAUSE_ALIGN: 本轮暂停一审，直交二审

B06_M3_BUILD_REVIEW_SECOND_R8: PASS 2 / FAIL 0
