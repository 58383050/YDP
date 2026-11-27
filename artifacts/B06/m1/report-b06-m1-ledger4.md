# B06 M1 账目单点修正（ledger4 · 738 锚点）

- 日期：2026-11-24
- 依据：`artifacts/B06/review/B06-m1-build-first-r9.md` FAIL 1——738 行 `loc` 的 `waterfall/repository.js:58` 是注释，不是可执行行。
- 写面：`artifacts/B06/m1/rows-b06-all.csv`、`artifacts/B06/fill.json`、本报告。其余只读。
- 范围：只改 738 的这一个锚点；不做全表重核。

## 1 实测与落点

按真实行号读 `src/server/waterfall/repository.js`：

```text
54:  // 本地文件事实匹配（seq 641/645/696/736 的数据前提）：
55:  // 文件名解析走 naming.js 唯一解析出处（...）；
56:  // 站点身份由下载命名约定还原（D_ 前缀＝D、带 p<页码>＝P、其余单页＝Y），再与该 work
57:  // 同站点的 source_pid 全等、页码与卡片页号一致才算同一张卡的事实。跨站同号作品互不冒充。
58:  // D 站下载名保留 D_ 前缀（download/naming.js），平台 source_pid 不带前缀；仅在匹配前归一一次。
60:    return parsedWork.startsWith('D_') ? parsedWork.slice(2) : parsedWork;
149:        present: statusFile ? statusFile.present : null,
150:        owned: statusFile ? statusFile.owned : null,
151:        downloadState: downloadStateOf(statusFile ?? null),
```

- `:58` 是注释，确认 r9 FAIL 1 成立。
- `:60` 可执行，但它是 D_ 前缀归一 `platformWorkOf`，服务 736 的跨站匹配，不承载 738 的「已删除」义务，不作 738 锚点。
- 738（GM-317）的展示义务是卡片显示「已删除」：唯一判定在 `src/server/library/download-state.js:5` `if (file.present === 0) return 'deleted';`；瀑布卡片把该状态投影进每张卡的是 `repository.js:151` `downloadState: downloadStateOf(statusFile ?? null),`。故 738 的第四个锚点改为 `src/server/waterfall/repository.js:151`。

## 2 账目同步

- `rows-b06-all.csv` 738 行第 3 字段：`... waterfall/repository.js:58` → `... waterfall/repository.js:151`。
- `fill.json` `rows.738.loc`：同一字符串改为 `... waterfall/repository.js:151`。
- 机读比对：

```text
csv loc = src/server/library/presence.js:23; src/server/library/routes.js:54; src/server/download/redownload.js:8; src/server/waterfall/repository.js:151
fill loc= src/server/library/presence.js:23; src/server/library/routes.js:54; src/server/download/redownload.js:8; src/server/waterfall/repository.js:151
MATCH true
```

- 738 的 `status=待依赖`、`depends=["@B06-M2"]`、`ev` 两条用例均未动；其余 35 行未动。
- 修改前后 `rg -n "repository\.js:58" artifacts/B06/m1/rows-b06-all.csv artifacts/B06/fill.json` 命中数 2 → 0（历史报告与 `rows-fix-h.csv` 不属本次写面，未改）。

## 3 校验器末行

`node tools/verify-batch-table.mjs B06`（只跑一次）：

```text
PASS T5 状态与证据
PASS T6 fill 键集合 — 36 键全部命中
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：（待填） 76
PASS BATCH-TABLE B06
```

末行原文：`PASS BATCH-TABLE B06`

## 4 边界声明

- 未跑 `node --test`／构建／e2e／`npm test`；未做 git 写操作；未改 `src/`、`tests/`、`ledger/`、审核报告或其他批次账目。
- 本次是记录层锚点修正，不改产品代码与用例；738 仍按最高要求 1 判 `待依赖 @B06-M2`（用户点击段未交付），不升为已实现。

## 5 五项表态

1. 功能完整：738 的已交付服务端段证据未变（`tests/integration/download/738-deleted-redownload.test.js`、`588-redownload-triggers.test.js`）；本次只把非可执行锚点换到承载卡片下载态投影的可执行行 `:151`，不改变状态判定。
2. 模块化：无代码改动；锚点仍落在瀑布卡片投影层，状态判定唯一处在 `download-state.js:5`，未新增跨层引用。
3. 禁止补丁套补丁：未新增实现、分支或兼容层，只更正账目指针。
4. 禁止加不存在的判定：锚点指向既有执行语句 `downloadState: downloadStateOf(...)`，不是注释或无关语句；未新增校验。
5. 修改空间：只改一行的字段值；CSV 与 fill 双载体按既有账目协议同值同步，未出现第三处表示。

B06_M1_LEDGER4: DONE 3 / PARTIAL 0
