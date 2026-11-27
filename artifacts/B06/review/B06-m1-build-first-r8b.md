# B06 M1 一审增量 r8b（结构与账目）

## 1. 域环

| 结论 | 证据 | 说明 |
|---|---|---|
| PASS | `node D:/tmp/b06-first-r8b/scan-domains.mjs "D:/program files/tools/codeg-YDP"` → `FILES=173 EDGES=36 CYCLES=0`；`WATERFALL_TO_CRAWL=2`（`waterfall/domain.js:8→crawl/gates.js`、`:10→crawl/ui-prefs.js`）；`CRAWL_TO_WATERFALL=0` | 17 域 0 环；仅瀑布流装配根消费 crawl 导出，无反向边 |

## 2. 共用纯函数单点

| 结论 | 证据 | 说明 |
|---|---|---|
| PASS | 前：r3 A5 域外命中 `waterfall/repository.js:124`、`sort-key.js:46`、`preview/hd.js:110`；后：`rg -n '\^p\(\\d\+\)\$' src` 仅 `platform/page-key.js:6`；`rg pageIndexOf` 六个生产消费方均 import `platform/page-key.js`；`711-page-key-authority` 2/2 pass | 页键解析一份且落平台层，五处选页／秩全指向该处 |
| PASS | 前：`crawl/task-routes.js:9→waterfall/prefs.js`；后：`WATERFALL_PREF_KEYS` 仅 `platform/ui-pref-catalog.js:15`，生产消费仅 `task-routes.js:9`、`waterfall/order.js:8`，`waterfall/prefs.js` 不存在；`prefs-restart` 4/4 pass | 瀑布流 UI 键表一份且落平台层，读写面未留旧副本 |

## 3. 四子条

| 模块／子条 | 结论 | 证据 | 移走该问题，哪些输出一起失效 |
|---|---|---|---|
| `platform/page-key.js` | PASS | `pageIndexOf` → `download/card-resolver.js:37`、`service.js:22,123`、`preview/hd.js:121`、`waterfall/repository.js:131`、`sort-key.js:48` | 页键解释；五处选页／命名／本地页秩全失效 |
| `platform/ui-pref-catalog.js` | PASS | `task-routes.js:9,23,64`；`order.js:8,20,28`；`prefs-restart.test.js:11` | 键白名单与值规范化；白名单、校验、黑名单读写全失效 |
| `waterfall/order.js` | PASS | 装配 `waterfall/domain.js:30`；`view` 唯一消费 `orderKeys`；688／689／1068 用例 | 可见全序；`createWaterfallOrder/orderKeys` 及视图、相似序失效 |
| `waterfall/sort-key.js` | PASS | `order.js:6`、`repository.js:12`、`download/card-resolver.js:7`、`preview/hd.js:11` | 展示来源与排序键；六个导出及三域选择／日期／序失效 |
| `waterfall/repository.js` | PASS | 唯一装配 `waterfall/domain.js:22`；返回面供 view／dpy／similarity／download | 作品事实投影；唯一工厂及卡片、页、日期、补回投影失效 |
| `download/card-resolver.js` | PASS | 装配 `download/domain.js:43`；1066 四处专项 | 卡片取源；唯一工厂及 `requestCard` 解析链失效 |
| `download/service.js` | PASS | 装配 `download/domain.js:39`；708／588／726 集成 | 下载写链；受理、执行、中止、面板读取全失效 |
| `preview/hd.js` | PASS | 装配 `http/routes.js:62`；预览集成与 e2e 夹具 | 高清预览；`sniffContentType/isAnimatable/createHdFetcher` 同灭 |
| `crawl/task-routes.js` | PASS | 装配 `dashboard-services.js:4,10`；crawl task／waterfall prefs 用例 | 任务看板与 prefs 端点；两工厂及四端点同灭 |
| `waterfall/domain.js` | PASS | 装配 `repository.js:22`、`order.js:30`、`view.js:35`；HTTP／main／DPY 经返回面消费 | 瀑布流装配；repository／order／view 及全部读面同灭 |
| 依赖接口 | PASS | 上述消费方只 import 导出函数／常数，无内部字段读写；`waterfall→crawl` 仅两个公开工厂 | 无深引用 |
| 组合优先 | PASS | 本轮 10 个源码模块 `rg '\bextends\b'` 退出 1、零命中；均为函数／工厂注入 | 无新增继承 |
| 状态纪律 | PASS | `export-contract` → `state=2`；两持有者为 `main.js:52`、`web/.../artist-focus.js:4`；本轮模块 `@state-holder` 0，顶层可变声明扫描 0 | 无未登记模块级状态 |
| 单文件体积 | PASS | 10 模块 `COUNT=10 MAX=15206`；全仓钩子无新增超限文件 | 均 ≤20000 B |

## 4. 账目

| 结论 | 证据 | 说明 |
|---|---|---|
| FAIL | `artifacts/B06/fill.json:37`、`artifacts/B06/m1/rows-b06-all.csv:6` 均写 `service.js:150`；实测 `:150` 是 `const unit = validate(input)`，实际批量判定在 `src/server/download/service.js:184`；`routes.js:8` 是实际 POST 路径 | 712 loc 的 service 锚错，应改指 `service.js:184` |

定向用例 `711-page-key-authority`、`sort-key`、`prefs-restart`、`712-no-batch-download`、`712-batch-route` 实跑：`tests 14 / pass 14 / fail 0`。

B06_M1_BUILD_REVIEW: PASS 3 / FAIL 1
