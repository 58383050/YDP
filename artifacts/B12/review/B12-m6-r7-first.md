B12_M6_FIRST_R7: PASS

# B12 M6 一审 r7（二审 r1 六项整改复核）

- 席位：一审（`group/group high`），独立审核会话。
- 基线：本席位上一轮 `artifacts/B12/review/B12-m6-r6-first.md`；本轮只核二审 r1 `F-01`—`F-06` 根因闭合、r7 Diff 及直接消费方，不重翻 r1 已放行的无关旧代码。
- 范围：835（F-01／F-02／F-03）、920（F-04）、946⑤（F-05／F-06）。
- Node：`v24.21.0`。

## 候选与门禁

独立按既定算法复算 `src/`、`tests/`、`tools/` 的路径、字节数与逐文件 SHA-256：

```text
files=1389 totalBytes=6882565 fingerprint=657189c734f0aa77850f637da9ceef7c5900ac5cb8ada36c69a2f8c18d57b836
```

与派单候选指纹一致；测试、构建前后各复算一次，结果不变。

| 命令 | 实际结果 |
| --- | --- |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，exit 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，exit 0 |
| `node tools/verify-batch-table.mjs B12` | `PASS BATCH-TABLE B12`；T1—T7 全 PASS，已实现 158 / 待依赖 3 / 未实现 1 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1839`，exit 0 |
| `node tools/export-contract.mjs --seqs 835,920,946 --out <tmp>/snapshot.json` | `SNAPSHOT modules=452 seq=256/3 missing=0 state=21`，exit 0 |
| 钩子后缀文件按 `Length -gt 20000` 过滤 | `CODE_COUNT=0`；`src/server/main.js=19763 B` |
| `npm.cmd run build` | `✓ 747 modules transformed.`，`✓ built in 16.09s`，exit 0 |

按 `REVIEW.md` §4.2 未重跑全仓 2580 项；本轮独立运行定向 197 项（196 pass / 0 fail / 1 skip）、B12 相关域 721 项（720 pass / 0 fail / 1 skip）、平台/预览/封面直接消费方 103 项（103 pass / 0 fail / 0 skip）。skip 均为既有「r5 B1 监听不过」环境不可构造分支。

## 逐项复核

### F-01（835）· CLOSED

- `src/server/identity/input-resolve.js:59-64`：`resolveWork` 成为 P/Y/D 作品号到作者查询的唯一分派点。
- `src/server/identity/input-resolve.js:75-80`：主页入口取得可信 2xx 且非 challenge 的最终 URL 后，`parseHomepageUrl` 为 `null` 时复用 `workLinkOf(res.finalUrl)`，命中且平台匹配即转 `resolveWork`。
- `src/server/identity/input-resolve.js:251`：直接作品 URL 分支复用同一 `resolveWork`，没有第二份 P/Y/D 分派。
- 独立运行 `tests/integration/b12/835-short-link-work.test.mjs`：`/i/1107960` → 302 → `/en/artworks/1107960` → 200，真实 `POST /api/identify` 返回 `outcome=ok`、`accountUid=9001`、`strength=strong`、`cross_link`，账号表出现 `P:9001` 且 `binding_origin=auto`；平台不符与查无两个反向用例同时通过。

### F-02（835）· CLOSED

- `src/server/platform/http-get.js:215` 采集 `cf-mitigated`；`src/server/platform/failure.js:54` 在状态码与正文解析之前，把 2xx 携带 `cf-mitigated: challenge` 统一映射为 `requires_login`，该观测属于既有临时故障集合。
- Pixiv、Yande.re、Danbooru 三个适配器共用 `outcomeFromResponse`，因此作品正文不会再被投影成成功记录。
- 独立运行 `tests/integration/b12/835-work-challenge.test.mjs`：P/Y/D 三站 2xx challenge 均返回 `uncertain`、候选为空、账号表为空，且三个作品端点均已被消费；`tests/unit/platform/*.test.js` 同批通过。

### F-03（835）· CLOSED

- `src/server/identity/input-resolve.js:88-89`：终点自报 `accountUid` 与 URL 所指 UID 冲突时先返回 `uncertain`，该检查位于旧式 `member.php` 分支之前。
- `src/server/identity/input-resolve.js:92-94`：无冲突时旧式入口或终点仍强制 `verifyPixivHomepage`，自报头匹配不豁免 P 接口核对。
- 独立运行 `tests/integration/b12/835-declared-uid-conflict.test.mjs`：旧式 `/member.php?id=18026` 终点自报 `999` 时返回 `uncertain`、零绑定，且 `/ajax/user/18026?full=1` 未被消费；现代主页冲突用例同时通过；`tests/integration/b12/831-*.test.mjs` 全通过。

### F-04（920）· CLOSED

- `src/web/waterfall/DpyAction.vue:36-38`：读取真实 `result.results`；存在目标且没有任何 `completed` 时发 `dpyMarkFailed`，有完成项或空结果发 `dpyMarked`，异常分支仍发 `dpyMarkFailed`。
- 独立运行 `tests/unit/web/920-operation-notice.test.mjs`：空结果、单目标 `failed`、`completed + failed`、抛异常四分支分别断言 `dpyMarked` / `dpyMarkFailed`。
- 独立运行 `tests/integration/waterfall/920-dpy-failed-notice.test.js`：真实 `createDpyFoundation` 计算 + `createDpyRoutes` 回包 + 真实 `markDpy`，单目标 `status=failed` 时提示为 `dpyMarkFailed`。
- `npm.cmd run build` 通过，747 个模块完成构建。

### F-05（946⑤）· CLOSED

- `src/server/account-health/page-identity.js:23-27`：匹配 `<meta>` 前依次剔除 HTML 注释、`<script>…</script>`、`<style>…</style>` 原文。
- `src/server/account-health/page-identity.js:28,30`：`name` 与 `content` 均要求前置空白，`data-name` / `data-content` 不再冒充独立属性。
- 独立运行 `tests/unit/b12/946-debt11-production-baseurl.test.mjs`：`<script type="text/plain">` 与 `<style>` 内的 `preload-data`、以及 `data-name`/`data-content` 两例均返回 `uncertain/not_normal_homepage`，画师查询 0 次；按 UID 索引的真实正向结构仍返回 `success`。

### F-06（946⑤）· CLOSED

- `src/server/account-health/page-identity.js:48`：`confirmHomepageIdentity(obs, { origin, uid }, fetchGet)` 只接收上层已核实的站点契约，模块内不再出现 `parseHomepageUrl` / `sameAccount`，也不再有平台/UID 的重复解析与不可达分支。
- `src/server/account-health/probe-verdict.js:45-51`：`parseHomepageUrl` / `sameAccount` 之后只保留唯一的非 P 平台判断，再把已核实的 `origin` 与 `stableUid` 传入。
- `confirmHomepageIdentity` 全仓唯一生产调用方仍是 `probe-verdict.js:46`；`tests/unit/b12/946-debt11-production-baseurl.test.mjs:346` 的源码回归通过，既有真实主页身份行为用例同批通过。

## 账目与结构

- `artifacts/B12/fill.json` 与 `artifacts/B12/rule-table.md` 的 835、920、946 三行 `loc` / `ev` / `status` 逐值一致；`verify-batch-table.mjs B12` 的 T5—T7 全 PASS。
- 三行 `loc` 中的文件与行号独立检查：无 `MISSING`、无 `OUT_OF_RANGE`。
- 本轮改动文件体积：`input-resolve.js=12386 B`、`page-identity.js=3257 B`、`probe-verdict.js=3990 B`、`failure.js=4836 B`、`DpyAction.vue=1444 B`；均低于 20 KB。
- 五个改动文件未新增 `extends`，未新增模块级可变状态或 `@state-holder`；`resolveWork` 有直接作品 URL 与短链终点两个真实调用方，`confirmHomepageIdentity` 有唯一生产调用方，未见无主公开面。
- 依赖方向仍为身份域/账号健康域 → 平台公开面；未见反向 import 或跨域读取内部字段。

## WARNING

- **W-01 · F-06 回归用例形态。** `946-debt11-production-baseurl.test.mjs:346` 是源码字符串断言，不是行为断言；F-06 的行为面由同文件既有真实主页身份用例覆盖，未发现功能缺口。按 `REVIEW.md` §2 记观察，不阻断。

## 审核结论

二审 r1 六项阻断均已在 r7 候选中按根因闭合，定向用例、B12 相关域、平台/预览/封面直接消费方、构建、四条校验器、体积门禁、归属快照与账目同步均通过。未发现新的 `REVIEW.md` §1 五类阻断。

B12_M6_FIRST_R7_END: closed=6/6 fail=0 warn=1
