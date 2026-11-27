# B06 M1 整改 r4-K4（根因 R1：卡片当前本地文件的身份只有一个判定点）

结论：瀑布读面「卡片当前本地文件」的两次判定已合并为 `selectCardFile` 一处；relPath／present／
owned／downloadState／previewFacts／revealTarget／重下入参全部只读该结果。既有 726 用例未改。

## §1 落点

| 项 | 结论｜证据｜一句话 |
|---|---|
| 唯一选择点 | DONE｜`src/server/waterfall/repository.js:96-122`｜按当前版内容键（`currentVersionRowsOf:79-85` 的投影）一次选出本卡行，返回 `{relPath,statusFile}` |
| 删除旧选择 | DONE｜`repository.js` 已无 `matchLocalFile`／`sharedLocalFileOf`（`rg -n "matchLocalFile\|sharedLocalFileOf" src` 零命中）｜路径首匹配与共享状态查找不再是两套判定 |
| 出料同源 | DONE｜`repository.js:156-168`｜relPath/present/owned/downloadState 四键同一 `selection` 派生，无第二次挑选 |
| 736 三态 | DONE｜`repository.js:109-113,168`＋`src/server/library/download-state.js:5`｜当前版行 present=0 仍被选中→`deleted` 可达；旧版在盘不冒充 |
| 738 重下 | DONE｜`repository.js:109-113`→`src/server/download/redownload.js:6-8`｜已删当前版仍带自己的 relPath，重下按该路径命中同卡并转 requestCard |
| 696 预览/定位 | DONE｜`repository.js:197`、`repository.js:201-204`｜previewFacts/revealTarget 仍只派生 card.relPath，随选择点同指当前版 |
| 726 跨站 | DONE｜`repository.js:115-119`｜他卡路径只借下载态、relPath 出 null，与既有 726 用例一致 |
| 646 卡片身份 | DONE｜`repository.js:152-169`｜页粒度/页键未动，卡片仍按 `pageKey` 一页一卡 |

## §2 红 → 绿（审核席 r10 探针，仓外实跑）

| 阶段 | 原始输出 |
|---|---|
| 红（整改前，本会话 patch 前） | `CARD={"rel":"a1/910 a1.jpg","present":1,"state":"downloaded"}`；`REVEAL={"workId":1,"relPath":"a1/910 a1.jpg"}`；`REDL_NEW=null`；`DELETED_CARD={"rel":"a1/910 a1.jpg","present":null,"state":"not_downloaded"}`；`REDL_DELETED=null` |
| 绿（`node D:/tmp/b06-r10/probe-versioned.mjs`） | `CARD={"rel":"a1/910 a1-1.jpg","present":1,"state":"downloaded"}`；`REVEAL={"workId":1,"relPath":"a1/910 a1-1.jpg"}`；`REDL_NEW={"ok":{"workId":1,"pageKey":null}}`；`DELETED_CARD={"rel":"a1/910 a1-1.jpg","present":0,"state":"deleted"}`；`REDL_DELETED={"ok":{"workId":1,"pageKey":null}}` |
| 说明 | `probe-real726y.mjs` 原样只插入 1 行 work_version（键仍是旧版），按 §0「当前版＝每来源每页最新一行」当前版就是旧行，探针表达不了缺陷；补上第二行 version 的同类探针 `D:/tmp/b06-fix-k4/probe-real726y-versioned.mjs` 输出 `CARD={"relPath":"画师甲/910 画师甲-1.jpg","state":"downloaded","present":1}`、`AFTER_DELETE={"relPath":"画师甲/910 画师甲-1.jpg","state":"deleted","present":0}` |

## §3 用例（红→绿）

| # | 结论｜证据｜一句话 |
|---|---|
| 1 | DONE｜`tests/integration/download/736-versioned-current-file.test.js:75-90`（用例名 `736 同页两版并存：卡片路径、下载态、定位同指当前版`）｜真实下载两版＋第二行 work_version，卡路径/状态/定位全指当前版 |
| 2 | DONE｜同上 `:92-115`（`738 外部删除当前版：卡片出「已删除」，重下入口仍能定位当前版`）｜present 置 0 后 `deleted`，redownload 命中同 workId/pageKey |
| 3 | DONE｜同上 `:117-128`（`736 旧版仍在盘时不得冒充当前版…`）｜旧版 present=1 时状态不得为 downloaded |
| 4 | DONE｜`node --test tests/integration/download/736-versioned-current-file.test.js` → `tests 3 / pass 3 / fail 0`（`D:/tmp/b06-fix-k4/new-cases.txt`）｜三条用例全绿 |
| 5 | DONE｜既有 726 七件单跑 → `tests 14 / pass 14 / fail 0`（`726-same-path-version-boundary`、`726-version-in-flight-coexist`、`728-queue-content-identity`、`710`、`735`、`726-cross-site-shared-status`、`726-shared-status-consumers`）｜既有用例零改动、零回退 |
| 6 | DONE｜`node --test "tests/unit/waterfall/*.test.js" "tests/integration/download/*.test.js"` → `tests 183 / pass 183 / fail 0`（`D:/tmp/b06-fix-k4/targeted.txt`）｜定向面全绿 |

## §4 账目校正（与代码同轮）

| # | 结论｜证据｜一句话 |
|---|---|---|
| 1 | DONE｜`artifacts/B06/fill.json` 19 处 `[loc旧]` 锚点逐条改到当前字节（708:116→181、710:80→91、711:123→160、712:184→222、717:runner40→panel23、718:126→125、720:95→132、721:60→62/80→83、730:117→115、732:176→214、733:126→125、735:80→91、737:80→admission40、739:116→113、1031:80→83、1066:151→188；另 723:62→58/165→201）｜锚点回读均为承载义务的语句 |
| 2 | DONE｜`fill.json` 736 loc＝`repository.js:96; :168; download-state.js:5; :59`｜downloadState 锚点改指实际出料行 `:168` |
| 3 | DONE｜`fill.json` 722 loc＝`service.js:59; service.js:62`｜补唯一承载锚点（非空文件即完成、无损坏分支） |
| 4 | DONE｜`fill.json` 738 note 重写（`notes` 末两条＋`rows-b06-all.csv` 738 行）｜服务端段 K4 后成立，用户点击段仍归 @B06-M2，status/depends 自洽 |
| 5 | DONE｜`node tools/verify-batch-table.mjs B06` 末行 `PASS BATCH-TABLE B06`（T1—T7 全 PASS）｜账目机检通过 |
| 6 | DONE｜`node -e` 读 fill：`rows 36`、`{"待依赖":8,"已实现":28}`｜行数与状态分布不变 |

## §5 回归与体积（定向；全量由主控跑）

| 命令 | 原始末行 |
|---|---|
| `node --test`（unit/waterfall＋integration/download） | `tests 183 / pass 183 / fail 0` |
| 体积（src＋tests，12 后缀，>20000 B） | `COUNT=0`；本单最大 `repository.js` 16864 B、新用例 6368 B |
| 未跑 | e2e／Playwright／`npm test`（按派单 §4） |

## §6 最高要求自证（第 2—5 项）

| 项 | 自证 |
|---|---|
| 2 模块化 | 选择规则只在 `waterfall/repository.js:96-122` 一处；消费方只读卡片键，不深引用；无新增 `extends`；未新增模块级可变状态（`rg "@state-holder" src/server/waterfall` 无新增）；文件 16864 B＜20000 B |
| 3 禁补丁 | `matchLocalFile` 与 `sharedLocalFileOf` 是删除而非保留／覆写；不存在兼容分支、第二套路径选择或后置修缮 |
| 4 不加无主判定 | `selectCardFile` 唯一调用方 `cardOf:156`；未新增导出面；三个分支各有用例（legacy 无键：736-danbooru；跨站：726-cross-site；删除：新 738 用例），无不可达回退 |
| 5 修改空间 | 改「当前版怎么算」只动 `currentVersionRowsOf`；改「哪一行归本卡」只动 `selectCardFile`；relPath/状态/预览/定位/重下无重复表示 |

**共灭证据**：`node D:/tmp/b06-fix-k4/commutation.mjs` 把 `selectCardFile` 入口改为抛错后，
`736-versioned-current-file` 三例全红（`tests 3 / pass 0 / fail 3`），脚本 `finally` 复原并自报
`RESTORED=true`（`D:/tmp/b06-fix-k4/commutation.txt`）。移走该选择点，卡片 relPath、present、
owned、downloadState、previewFacts、revealTarget、重下定位一起失效，证明这组输出归属同一问题。

## §7 观察（非阻断）

- O-1：`probe-real726y.mjs` 只写一行 work_version，无法表达「两版并存」；已在仓外补同类探针（§2）。
- O-2：`726-shared-status-consumers` 中两条「历史同键」用例的 relPath 仍指本卡路径上的旧文件、
  present 出 null——这是既有已 PASS 语义（预览可看旧图、状态不冒充），本单未改其断言。
- O-3：`download-badge.js:2` 注释仍写 `repository.js:131–151`（行号漂移），属记录层微瑕，未动 `src/web/**`。

B06_M1_FIX_K4: DONE 16 / PARTIAL 0
