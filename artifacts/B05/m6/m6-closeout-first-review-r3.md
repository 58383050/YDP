# B05 M6 收口登记一审 r3（增量复核）

> 日期：2026-11-23  
> 审核对象：`artifacts/B05/m6-stage1-closeout.md`、`artifacts/B05/fill.json` 中对应二审 r1 三条缺陷的 5 行整改（696、664、1073、672、654），以及登记中的相应更新。  
> 审核范围：仅复核上述 5 行与登记更新，不扩审其余 148 行，不复判 M1—M5 的施工质量。  
> 判据：项目最高要求第 1 项功能完整＋第 2 项模块化四子条及 20 KB 项；按 2026-11-23 放宽裁定，本轮记录层散文微瑕挂账不阻断，第 3—5 项挂账不阻断，仅本次有效。

## §0 对象与指纹

本次实读时的 SHA-256 指纹：

| 对象 | 字节 | SHA-256 |
|---|---:|---|
| `artifacts/B05/fill.json` | 100858 | `C0A43D749DBC5B8CD7CC6512A12C404737233F4453D0F6201A5E254C50F34E44` |
| `artifacts/B05/m6-stage1-closeout.md` | 5421 | `CAB1B06097618AE79B91B4743E241DD809636667A2B415EC52CF0E39D2754E65` |
| `artifacts/B05/rule-table.md` | 176416 | `4D05BC040145CE38222152E607240F29B32524FA8195EBD4D1FFDDB930D892FD` |
| `artifacts/B05/m6/m6-closeout-second-review-r1.md` | 22049 | `5BC365D1F75592E8B7EC956E9AE4A60764041FE5AE405FC00DBC01F6CEDF11B8` |
| `artifacts/B05/m6/m6-closeout-first-review-r2.md` | 6848 | `643164003DF0487255E65CF0DD022A6123E4A91E182F80BA4ABB99AFA5F0D724` |

指纹使用下列只读命令取得：

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath <对象>
```

## §1 E01—E04 逐条实测

### E01：二审三条缺陷对应的 5 行

义务原文以 `ledger/rules.jsonl` 为准，状态、loc、ev 和 depends 直接读取 `artifacts/B05/fill.json`。

| seq | 原件义务与缺口 | 整改后账目 | 代码／用例实读 | 结论 |
|---|---|---|---|---|
| 696 / GM-114 | `ledger/rules.jsonl:696`：「图片卡片提供在Windows资源管理器中定位其本地原始文件的操作。」二审原判为「不涉及」错误。 | `已实现`，depends 空。ev 指向 `tests/e2e/waterfall/waterfall.spec.js:202`，并列出 `:209—:212` 的 Explorer 实参断言。 | 动作按钮在 `src/web/waterfall/CardActions.vue:14` 发出 `reveal`，`src/web/waterfall/WaterfallCard.vue:14` 转交卡片，`src/web/waterfall/WaterfallPage.vue:337` 的 `reveal(card)` 发到 `/api/waterfall/reveal`；`src/server/waterfall/routes.js:71` 接收端点，`:77—:79` 通过 `locateRevealTarget` 转给 reveal；`src/server/waterfall/repository.js:142—144` 从既有预览事实取 `relPath`；`src/server/waterfall/reveal.js:19—23` 以 `explorer /select,<absolutePath>` 定位。用例 `waterfall.spec.js:202—:212` 点击 `card-reveal` 并精确断言 `['explorer', ['/select,', '<library_root>\artistA\100 artistA.png'], ...]`。 | 闭合。现行调用链和运行断言真实承载义务段。 |
| 664 / GM-197 | `ledger/rules.jsonl:664`：「瀑布流前端只渲染当前可见附近卡片以保持流畅；网络封面加载与后台相似度处理仍可持续……」。前段有证据，后段缺网络封面执行体。 | `待依赖`，depends=`["@B06"]`。ev 明确写明「可见窗口渲染段已证」，网络封面加载与渲染分层段由 @B06 封面缓存承接。 | `tests/unit/waterfall/layout-model.test.js:39` 验证可见窗口几何，`tests/e2e/waterfall/paging.spec.js:101` 验证长图跨屏。当前 `WaterfallCard.vue:37—42` 仅提供封面样式承载，未见网络封面加载执行体。 | 闭合。不能以可见 DOM 证据把整行判为已实现；按 `BATCH_PLAN §6.1` 整行判待依赖成立。 |
| 1073 / RUN-07 | `ledger/rules.jsonl:1073` 同时含筛选/位置恢复、后台保位与真重排例外、「网络封面加载与可见DOM渲染分层」。 | `待依赖`，depends=`["@B06"]`。ev 列出筛选模式、位置恢复、保位、真重排例外及可见 DOM 分层证据，并明确网络封面加载段归 @B06 封面缓存。 | `prefs-restart.test.js:13/92`、`restart-strict.spec.js:14`、`view.test.js:212/293`、`paging.spec.js:101`、`1068-keep-position.spec.js` 分别覆盖已证段；网络封面供货面与 664 同源缺失。 | 闭合。义务分段与依赖指向相符。 |
| 672 / GM-250 | `ledger/rules.jsonl:672`：普通后台批次更新以当前作品为锚点；「手动改变画师勾选或筛选仍遵守原有回顶部行为」。 | `未实现`，depends=`["@B12"]`。ev 记录普通批次保位和整轮重排回顶已证，手动勾选画师后的回顶段与 654 是同一缺口。 | `tests/integration/waterfall/view.test.js:293` 验证普通批次保位；`688-completion-rescroll.spec.js:34` 由整轮完成触发回顶。`src/web/artist-panel/ArtistPanel.vue:404—:417` 的单项及批量勾选成功分支只调用 `this.refresh()` 重取侧栏，`WaterfallPage.vue:298/:314` 的回顶分别属于严格筛选与相似整轮完成，均未接入手动画师勾选。 | 闭合。整行不再因部分证据误判已实现，当前缺口与承接批次一致。 |
| 654 / GM-081 | `ledger/rules.jsonl:654`：「用户手动改变勾选画师范围时，瀑布流重新从顶部显示。」 | `未实现`，depends=`["@B12"]`。ev 明确写完「勾选画师→瀑布流回顶」接线和对应义务断言均归 @B12 全产品回扫。 | `ArtistPanel.vue:404—:417` 两个成功分支只刷新侧栏；`WaterfallPage.vue:133—:142` 的 watcher 未订阅画师勾选变化。现有 `panel-shell.spec.js:270` 只证侧栏读面刷新。 | 闭合。承接点与缺口实质相同，且比原「无专批承接」明确。 |

补充核对：

- `artifacts/B05/rule-table.md:79/:89/:97/:121/:164` 的 654、664、672、696、1073 五行已与 `fill.json` 的 status、depends 和证据描述同步。
- `D:/tmp/fill-m6-remediate2.cjs` 的写点仅为上述 5 个 seq；实读脚本与当前 `fill.json` 的字段修改一致，未见第 6 行被该整改触及。
- 696 的浏览器用例本轮没有重新执行；本轮打开并核对了 `waterfall.spec.js:202—:212` 的断言内容，并采用二审 r1 对同一用例的实际通过记录。此项不阻断记录整改。

### E02：计数与登记同步

直接遍历 `fill.json.rows` 复算得到：

```text
FILL_KEYS 153
COUNTS {"已实现": 109, "待依赖": 30, "未实现": 12, "不涉及": 2}
```

登记同步成立：

- `artifacts/B05/m6-stage1-closeout.md:23` 的 §1 表③写 `已实现 109／待依赖 30／未实现 12／不涉及 2`，并已把 672 列入 @B12 未实现行。
- `m6-stage1-closeout.md:29—:30` 的账目终态及整改来源同步写为 109/30/12/2，明确含「二审 r1 整改 5 行」。
- `m6-stage1-closeout.md:58—:60` 已记录二审 r1 三条、整改 r2 的 5 行处理及一审 r3 待派状态。

### E03：两个结构校验器亲跑

```text
node tools/verify-batch-table.mjs B05
PASS BATCH-TABLE B05
统计：已实现 109 / 待依赖 30 / 不涉及 2 / 未实现 12
VERIFY_BATCH_EXIT=0

node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
VERIFY_SCHEDULE_EXIT=0
```

两条命令末行均为 PASS，退出码均为 0。

### E04：增量范围

本轮只复核 696、664、1073、672、654 的账目与实据，以及收口登记 §1、§2、§5 的同步更新。没有重判其余 148 行，没有运行构建，没有修改代码、用例或账目，除本报告外未写仓库文件。

## §2 缺陷

无。

二审 r1 的三条缺陷均已按记录层整改闭合：

1. 696 由错误「不涉及」改为有调用链和 Explorer 实参断言支撑的「已实现」。
2. 664、1073 不再以可见窗口证据冒充完整实现，统一整行判「待依赖 @B06」。
3. 672 与 654 对同一「手动勾选画师后回顶」义务作出一致分账，均判「未实现 @B12」，且承接点具体可核。

## §3 观察

- **O-01｜696 的 loc 为简写。** `rule-table.md:121` 与 `fill.json` 将动作位置概括为 `WaterfallCard.vue（card-reveal 动作）`，实际按钮定义在 `CardActions.vue:14`，再由 `WaterfallCard.vue:14` 向页级转发。调用链完整，属可检索简写，不阻断。
- **O-02｜本轮未重复执行 696 浏览器用例。** 本轮 E01 要求的是打开源码核对锚点，已核对 `waterfall.spec.js:202—:212` 的真实断言；E03 指定的两个校验器已亲跑。浏览器用例的既有实跑结论来自二审 r1，记录中未将其误述为本轮实跑，不阻断。

M6_CLOSEOUT_FIRST_REVIEW_R3: PASS/0
