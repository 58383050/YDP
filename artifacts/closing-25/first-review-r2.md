# CLOSING-25 一审 r2

B02，seq 1098。审核对象为 `8747cd0` 上的 CLOSING-25 工作树候选（整改 r2 后）。`node tools/check-dispatch.mjs artifacts/closing-25/dispatch-first-review-r2.md` 返回 `OK`，11 行逐字匹配。

候选指纹：`src/`、`tests/` 下 19 个变更/新增文件按相对路径排序，以 `SHA-256␠␠路径` 行的 UTF-8 文本计算为 `997012bfefe1b8dc020f92f390e0ab66ccc0647db7fd2bacdb6b4936388ff0e8`。审核开始与结束时一致，未发生代码漂移。

基线：`artifacts/closing-25/review-r2.md`（`CLOSING25_AUDIT_R2: FAIL`，仅 F-04 阻断）与 `artifacts/closing-25/rem-r2.md`。本轮只审 F-04 闭合、整改 Diff 与直接消费方联动，并重跑门禁。文件 mtime 显示整改 r2 只触及 3 个文件，其余 16 个候选文件早于 21:26。

## F-04 · 404 终点不再计入自动绑定

整改落点与 `rem-r2.md` §2 一致：

- `src/server/wiring/startup-identity.js:100-107`：`readPixivLink` 仍由既有 `outcomeFromResponse` 分类终点，新增 `ok: outcome === 'ok'`（`:105`）；`finalUrl` 与 `retry` 语义不变。
- `src/server/identity/cross-source-evidence.js:10-13`：`readPixivBacklink` 只在 `ok` 为真且终点 PID 与短链 PID 一致时产出证据；404/挑战/登录受限等非成功终点返回 `id: null`，不查 Ajax、不产证据、不绑定。
- 手动路径基线未改：`src/server/identity/input-resolve.js:77-82` 对非 2xx 与 CF 挑战直接返回 `uncertain`。

独立证据（不复用执行席用例作为唯一证据）：

1. 新增用例 `tests/integration/identity/1098-cross-source-discovery.test.mjs:203`（`1098 F-04 Pixiv short backlinks whose final page is not a success never bind`）。当前 19/19 通过；断言 404 终点时 P 绑定为空、P 候选为空、`/ajax/illust/*` 请求为 0，手动路径返回 `{"outcome":"uncertain","candidates":[]}`。
2. 红态可复现（内存变异，不落盘）：分别撤掉生产端 `ok`（`startup-identity.js:105`）与消费端 `ok &&`（`cross-source-evidence.js:13`），同一用例均在 `1098-cross-source-discovery.test.mjs:225` 以 `actual [['P','610','auto']] / expected []` 失败，退出码 1。说明该用例同时守卫两端，不是只测常量。
3. 独立探针（`%TEMP%`，常量与执行席不同：Y 73→`/i/63`、D 83→`/i/64`、UID 912，回环真实 302→404）：

```text
404: reads=[[404,/artworks/63],[404,/artworks/64]] works=[] bound=[] pendingP=0 waits=0
     manual={"outcome":"uncertain","candidates":[]}（clientFor 未被调用）
200: reads=[[200,/artworks/63],[200,/artworks/64]] works=[/ajax/illust/63,/ajax/illust/64] bound=[["912","auto"]]
```

200 对照证明探针能观察到绑定，404 的空绑定不是夹具假阴性；404 还确认不进入重试等待（`waits=0`），与手动路径一致。

直接消费方：`pixivBacklinks` 与 `yandeBacklinks` 共用 `readPixivBacklink`；404 时 `id` 为空，P 方向不产证据；P→Y 补源退到既有像素核验（F-03），不把 404 当链接证据。F-03 与短链两分支用例均在本轮 19/19 内通过。

结论：F-04 闭合。

## 本轮 Diff 与联动回归

- 整改只触及 3 个文件：`src/server/wiring/startup-identity.js`、`src/server/identity/cross-source-evidence.js`、`tests/integration/identity/1098-cross-source-discovery.test.mjs`；未新增 `extends`、未新增模块级可变状态，依赖方向仍为 wiring → identity → platform。
- 短链正常命中（200）与异 PID 拒绝两分支继续通过；F-01/F-02/F-03 未回归（同文件 19/19）。

## 门禁

| 检查 | 独立实测 |
| --- | --- |
| `node --test --test-concurrency=1` 全量 | 2755 tests / 2754 pass / **0 fail** / 1 skipped，退出 0（541 s）。跳过项为 r5 B1 端口监听环境守卫。 |
| 定向六文件（跨站、启动独立平台、catalog 启动、D 作品、来源顺序、出网白名单） | 44 / 44 / 0，退出 0。 |
| 短链直接消费方四文件（831/835/940） | 22 / 22 / 0，退出 0。 |
| seq 1098 登录四文件定向 | 17 / 17 / 0，退出 0。 |
| 单文件体积（pre-commit 后缀） | `CODE_COUNT=0`；最大 `tests/integration/waterfall/view.test.js` 19,926 B、`src/server/main.js` 19,921 B。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0。 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0。 |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`（未实现 35 / 已实现 27 / 待依赖 9 / 不涉及 4），退出 0。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1966`，退出 0。 |
| `python -B …/核查R275.py --zip …` | `PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G、572 非 G、`zip_compared: true`，退出 0。 |

## 最高要求五项

1. **功能完整**：F-04 的 404 分支有执行席用例、独立探针与内存变异三重可运行证据；200 对照证明正常短链仍绑定。PASS。
2. **模块化**：`cross-source-evidence.js` 仍只导出 `pixivBacklinks`/`yandeBacklinks`，仅依赖 `image/format` 与 `platform/source-url`；移除跨站取证问题，两项输出同时失效。无新增 `extends`；无未登记模块级可变状态（快照 `stateHolders=[]`）；`ok` 为单次返回字段，唯一消费方是 `readPixivBacklink`。PASS。
3. **禁止补丁套补丁**：修正落在既有 `readPixivLink` 返回值与既有 `readPixivBacklink` 判定内，未新增覆写层、旁路或第二套终点判定；终点分类仍只由 `outcomeFromResponse` 给出。PASS。
4. **禁止给不存在的东西加判定**：`ok` 有生产消费方；未新增公开面、未加不可达分支；404 的 `retry` 仍走既有分类。PASS。
5. **修改空间**：短链形态只在 `source-url.js` 解析一次，PID 一致性只在 `readPixivBacklink` 判定一次，终点成功性只在 `outcomeFromResponse` 分类一次；改动 3 个文件、均远低于 20 KB。PASS。

## 观察（不阻断）

- **O-01 快照滞后**：盘上 `artifacts/closing-25/contract-snapshot.json` 仍是 r1 版本；独立再生（`--seqs 1098 --out %TEMP%`）为 `modules=483 seq=274/1 missing=0 state=28`，1098 含 `1098-cross-source-discovery.test.mjs`。与 r1/r2 报告一致，送收口前应再生。
- **O-02 非代码大文件**：`Get-ChildItem src,tests -File >20000` 计 103 件（101 个测试 PNG 夹具 + `pinyin-table.json`、`tag-cn.json` 数据表），均在 pre-commit 钩子后缀之外；钩子后缀范围 `CODE_COUNT=0`。与既有收口口径一致。
- **O-03 陈旧注释（承接 r1 W-04）**：`src/server/main.js:275-276`、`src/server/http/routes.js:224` 仍写“生产默认零外连”，而 `wiring/misc-search.js:23` 与 `wiring/startup-identity.js:31` 默认使用 `createDefaultSources()`。纯注释，不阻断。
- **O-04 承接 r1 W-05/W-06**：Y/D 长期不可用时的无限退避、Sharp 全尺寸解码内存峰值均未在本轮复现，维持观察。

## 结论

F-04 的 404 终点已不再计入自动绑定，与手动路径一致；整改未引入回归，全量 2754 pass / 0 fail，`CODE_COUNT=0`，四支校验器与需求包核查全部通过，五项判据成立。观察项不阻断。

CLOSING25_FIRST_R2: PASS
