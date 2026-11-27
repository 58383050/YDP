FIX_R12: DONE

# B05 M2 整改 r12 — 闭合唯一阻断 M2S10-01

判据：`AGENTS.md` 顶部五项最高要求（本报告 §5 逐条表态）。

对象：二审全量 r10 `FAIL/1` → `artifacts/B05/m2-second-review-r10.md` M2S10-01。
基线候选（整改 r11 末态）：`FILE=400 BYTES=26496 SHA=7545990fe4da4245bbb28deedf0710bc8d6b9c3b42e6b24e3de8edd17bbab6d5`。
本轮改动面：**2 件源码**（`find src tests -newermt "2026-11-16 11:00"` 实测只有这两件），**无新建文件**，未动任何测试文件。

---

## §1 阻断复述与修法对照

**阻断原文要点**：成功快照的消费/提交端仍为「上游不可能产出的缺字段输入」造回退——`WaterfallPage.vue:143` `payload.items ?? []`、`:147` `payload.pageCount ?? 0`；`shell/store.js:258–262` 又把同一份完整载荷再修成 `null`／`0`／第 1 页。唯一生产链是 `snapshot.js` 的 `head()` 统一出料（GET／POST `/refresh`／`GET /page` 成功共用），`setWaterfallView` 唯一生产调用方是 `WaterfallPage.vue:150`，不存在「传部分字段重置」的调用。

| 位置 | 改前 | 改后 |
|---|---|---|
| `WaterfallPage.vue:144` | `const pageItems = payload.items ?? [];` | `const pageItems = payload.items;` |
| `WaterfallPage.vue:148` | `this.pageCount = payload.pageCount ?? 0;` | `this.pageCount = payload.pageCount;` |
| `WaterfallPage.vue:142-143`（紧邻注释，因回退被删而须改正） | 只写「页码与画面同源出自同一响应」 | 补一句「成功载荷由服务端 head 统一出料，items/pageCount 恒在——不做缺省修补」 |
| `store.js:259-264` | `wf.viewId = viewId ?? null;` / `wf.version = Number(version) \|\| 0;` / `wf.page = Number.isInteger(page) && page >= 1 ? page : 1;` | `wf.viewId = viewId;` / `wf.version = version;` / `wf.page = page;`（三段同删） |
| `store.js:257-258`（注释） | 「页码与画面同源出自响应载荷」 | 补「字段由服务端快照 head 保证，此处按值直传，不做类型/范围修补」 |

**保留未动**（派单 §一 明列）：组件 `data` 的 `items: []`／`pageCount: 0`／`pageCountKnown: false` 启动初值；`uiState.waterfallUi` 的 `{viewId:null, version:0, page:1}` 启动初值（`store.js:65-70`）；`payload.pageCountKnown === true`（M1 未知末页态的**真实可缺省**字段）；`_isDestroyed` 判活与 `ownerVersion` 归属；`append` 追加语义；`setWaterfallStrict` 的 `typeof` 判定。

**为何不是补丁套补丁（第 3 项）**：删除的是提交端对同一事实的第二套表示（「载荷里一定有的字段」被再解释一次）。删除后每个字段只有一处语义：服务端 `head()` 出料 → `applyView` 直接映射 → `setWaterfallView` 直接写 `uiState`。没有新增适配层、没有新增校验器、没有为保住回退新造消费者。

**是否新增公开面（第 4 项）**：**净减少**。两个函数签名不变、导出不变、返回值不变（`applyView` 仍返回 `true/false`，`setWaterfallView` 仍无返回），删掉的正是「为不可能输入准备的分支」。

**可运行证据一览**（无新增/删除用例，理由见 §6）：

| 证据 | 命令 | 结果 | 文件 |
|---|---|---|---|
| 修补表达式清点 | `grep -nE "\?\? \[\]|\?\? 0|Number\(.*\) \|\| 0|\?\? 1" …` | 0 命中（`EXIT=1`） | `m2s10-01-grep.txt` |
| 成功契约 + setter 直传（红→绿） | `node D:/tmp/m2s10-01-contract.mjs` | `FAIL 2/4` → `PASS`，四条契约与审核方原文逐字段一致 | `m2s10-01-before.txt`／`after.txt` |
| 失败路径（真实浏览器 500） | `node D:/tmp/m2s10-01-failure.mjs` | `state=error`、`items=0`、`anchorPref=null` | `m2s10-01-failure-path.txt` |
| 端到端后果（既有） | `tests/e2e/waterfall/paging.spec.js:7` | 40→45 张、`payload.pageCount=2`、末页入口消失，绿 | `gate.txt` |

---

## §2 改前红 / 改后绿

判据脚本：`artifacts/B05/evidence/m2-fix-r12/m2s10-01-contract.mjs`（副本；原件先落 `D:/tmp/m2s10-01-contract.mjs` 运行）。三项检查各自记录后统一判定，避免第一处失败遮蔽其余两处事实。

- 证据目录外只读：`artifacts/B05/evidence/m2-second-review-r10/contract.mjs` **未修改**（其断言要求「修补表达式存在」，故本轮后必然红，见 §3 末）。

### 2.1 改前（`m2s10-01-before.txt`，`exit=1`）

~~~text
REAL_SNAPSHOT_CONTRACT=[{"name":"empty","status":200,"items":0,"pageCount":1,"viewId":"wf-1-1700000000000","version":1,"page":1},{"name":"initial","status":200,"items":40,"pageCount":2,"viewId":"wf-2-1700000000000","version":1,"page":1},{"name":"refresh","status":200,"items":40,"pageCount":2,"viewId":"wf-2-1700000000000","version":2,"page":1},{"name":"page","status":200,"items":5,"pageCount":2,"viewId":"wf-2-1700000000000","version":2,"page":2}]
CHECK_EMPTY_SET_CONTRACT={"items":0,"pageCount":1,"ok":true}
CHECK_PAYLOAD_REPAIR_EXPRESSIONS={"hits":["payload.items ?? []","payload.pageCount ?? 0"],"ok":false}
CHECK_SETTER_LEGAL={"viewId":"wf-2-1700000000000","version":2,"page":1,"ok":true}
CHECK_SETTER_SYNTHETIC_INVALID_PASSTHROUGH={"viewId":"null","version":0,"page":1,"ok":false}
CHECKS=[{"name":"EMPTY_SET_CONTRACT","ok":true},{"name":"PAYLOAD_REPAIR_EXPRESSIONS","ok":false},{"name":"SETTER_LEGAL","ok":true},{"name":"SETTER_SYNTHETIC_INVALID_PASSTHROUGH","ok":false}]
AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
+ [ 'PAYLOAD_REPAIR_EXPRESSIONS', 'SETTER_SYNTHETIC_INVALID_PASSTHROUGH' ]
- []
~~~

三项事实齐备：① 两个修补表达式命中；② 以 `{viewId:undefined, version:'bad', page:0}` 调公开 setter 被修成 `{"viewId":"null","version":0,"page":1}`（与审核方 `SETTER_SYNTHETIC_INVALID_REPAIRED` 同值）；③ 真实空集合 `items=0` 时 `pageCount=1`（`paging.js:8-9` `Math.max(1, …)`），证伪「空集合需要补 0」的辩解。

### 2.2 改后（`m2s10-01-after.txt`，`exit=0`）

~~~text
REAL_SNAPSHOT_CONTRACT=[{"name":"empty","status":200,"items":0,"pageCount":1,"viewId":"wf-1-1700000000000","version":1,"page":1},{"name":"initial","status":200,"items":40,"pageCount":2,"viewId":"wf-2-1700000000000","version":1,"page":1},{"name":"refresh","status":200,"items":40,"pageCount":2,"viewId":"wf-2-1700000000000","version":2,"page":1},{"name":"page","status":200,"items":5,"pageCount":2,"viewId":"wf-2-1700000000000","version":2,"page":2}]
CHECK_EMPTY_SET_CONTRACT={"items":0,"pageCount":1,"ok":true}
CHECK_PAYLOAD_REPAIR_EXPRESSIONS={"hits":[],"ok":true}
CHECK_SETTER_LEGAL={"viewId":"wf-2-1700000000000","version":2,"page":1,"ok":true}
CHECK_SETTER_SYNTHETIC_INVALID_PASSTHROUGH={"viewId":"undefined","version":"bad","page":0,"ok":true}
CHECKS=[{"name":"EMPTY_SET_CONTRACT","ok":true},{"name":"PAYLOAD_REPAIR_EXPRESSIONS","ok":true},{"name":"SETTER_LEGAL","ok":true},{"name":"SETTER_SYNTHETIC_INVALID_PASSTHROUGH","ok":true}]
M2S10_01_CONTRACT: PASS
~~~

`REAL_SNAPSHOT_CONTRACT` 与审核方原文**逐字段一致**（空集合／首屏／刷新／分页四条：`items` `0/40/40/5`、`pageCount` `1/2/2/2`、`viewId` `wf-1…`/`wf-2…`、`version` `1/1/2/2`、`page` `1/1/1/2`）——删修补未改变任何成功契约。

### 2.3 失败路径同批取证（`m2s10-01-failure-path.txt`，`exit=0`）

成功端删掉回退后，必须证明「失败不会被 `[]`/`0`/`1` 修成成功画面」——首屏 GET 返 500 的真实浏览器实测：

~~~text
FAILURE_PATH={"status":500,"state":"error","items":0,"pageCount":0,"viewId":null,"version":0,"page":1,"errorText":"瀑布流读取失败：HTTP 500","anchorPref":null}
M2S10_01_FAILURE_PATH: PASS
~~~

`state='error'`、`items=0`/`pageCount=0`/`viewId=null`/`version=0`/`page=1` 均为 `data` 与 `uiState.waterfallUi` 的**启动初值**（`applyView` 未执行过），错误文案来自既有失败处理，`anchorPref=null` 证明没有半截视图落到持久面。

### 2.4 修补表达式清点（`m2s10-01-grep.txt`）

~~~text
$ grep -nE "\?\? \[\]|\?\? 0|Number\(.*\) \|\| 0|\?\? 1" src/web/waterfall/WaterfallPage.vue src/web/shell/store.js
EXIT=1            ← 0 命中
144:      const pageItems = payload.items;
148:      this.pageCount = payload.pageCount;
150:      setWaterfallView({ viewId: payload.viewId, version: payload.version, page: payload.page });
261:  wf.viewId = viewId;
262:  wf.version = version;
263:  wf.page = page;
13586 src/web/waterfall/WaterfallPage.vue
12453 src/web/shell/store.js
~~~

---

## §3 逐文件 diff 说明

### 3.1 `src/web/waterfall/WaterfallPage.vue`（13490 → 13586 B，+96）

~~~js
      // 页码与画面同源出自同一响应（G121 原子提交；F1：不另行覆写页码）；
      // 成功载荷由服务端 head 统一出料，items/pageCount 恒在——不做缺省修补。
      const pageItems = payload.items;
      // 「加载更多」＝把下一页接在当前画面之后（G-CAND-118/119 的连续浏览）；
      // 跳页/首屏/刷新＝整页替换。两种操作共用一个 items 事实，不存第二份分页状态。
      this.items = append ? [...this.items, ...pageItems] : pageItems;
      this.pageCount = payload.pageCount;
      this.pageCountKnown = payload.pageCountKnown === true;
~~~

- `:144`／`:148` 删 `?? []`／`?? 0`；`:149` 的 `pageCountKnown === true` **不动**（该字段按 G-CAND-121 在「末页未确证」时确实可为非 `true`，属真实可缺失事实）。
- `:142-143` 注释同步：原注释只说「同源」，删回退后需说明「为何可以不修补」，否则读者会以为遗漏。
- 无其它行改动：`_isDestroyed` 判活、`append` 语义、`writeAnchor()`、返回值均原样。

### 3.2 `src/web/shell/store.js`（12421 → 12453 B，+32）

~~~js
// 冻结视图提交（首次加载/刷新/跳页成功后原子写入；页码与画面同源出自响应载荷——
// 字段由服务端快照 head 保证，此处按值直传，不做类型/范围修补）。
export function setWaterfallView({ viewId, version, page }) {
  const wf = uiState.waterfallUi;
  wf.viewId = viewId;
  wf.version = version;
  wf.page = page;
}
~~~

- 三段修补同删：`?? null`、`Number(…) || 0`、`Number.isInteger(page) && page >= 1 ? page : 1`。
- 启动默认值仍在 `uiState.waterfallUi`（`:65-70`），成功提交路径不再兼任「初始化」。
- 函数签名、导出名、调用方（仅 `WaterfallPage.vue:150`）均未变。

### 3.3 审核方只读探针现况（不改它，如实登记）

`node artifacts/B05/evidence/m2-second-review-r10/contract.mjs` → `exit=1`，输出落 `m2s10-01-reviewer-contract-after.txt`：

~~~text
AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
+ actual - expected
+ []
- [ 'payload.items ?? []', 'payload.pageCount ?? 0' ]
    at artifacts/B05/evidence/m2-second-review-r10/contract.mjs:21:9
~~~

该脚本第 21 行断言「修补表达式必须存在」，是缺陷的**取证工具**，不是回归契约；本轮修好后它必然失败。按派单 §二 要求，未修改该目录任何文件，也未为让它变绿把修补加回。其 `REAL_SNAPSHOT_CONTRACT` 段（第 18 行，早于断言）仍输出与本轮 `after` 完全相同的四行契约。

---

## §4 gate 实际输出

证据：`artifacts/B05/evidence/m2-fix-r12/gate.txt`（命令组一次跑出，原文含耗时与输出目录）、`size.txt`、`fp.txt`。下表只摘判定行，耗时等易变字段以文件原文为准：

~~~text
== 1) node --test ==
ℹ tests 938
ℹ pass 937
ℹ fail 0
ℹ skipped 1

== 2) playwright tests/e2e/waterfall --output=D:/tmp/b05-fix12pw… ==
  44 passed (…)

== 3) four validators ==
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS BATCH-TABLE B05
PASS ZERO-READER keys=861
~~~

~~~text
ALL_COUNT=2
CODE_COUNT=0
266981 D:\program files\tools\codeg-YDP\src\server\pinyin-table.json
388749 D:\program files\tools\codeg-YDP\src\server\tag-cn.json
~~~

指纹（`node D:/tmp/b05-fp.cjs`）：

~~~text
FILE=400 BYTES=26496
SHA=3a4bc2b2b5c0d259846fe6ffc0d7f57ee45dc7fccbf96c9c43ba412d3396c02d
~~~

与基线 `7545990f…` 比：`FILE`／`BYTES` 未变（无新增/删除文件，两件改动仍为 5 位字节数，清单行宽不变），`SHA` 变化来源于两文件内容净 +128 B（`WaterfallPage.vue` +96、`store.js` +32）。构建产物 `dist/web/assets/index-Elbc0esc.js` @11:13:41 晚于两件源码改动（11:12:59）。

### 4.1 首跑 1 例 flake（如实登记，不计入缺陷结论）

首次 gate 跑 e2e 时 `paging.spec.js:332`（「118/119 两页签各自冻结分页」）失败一次（`1 failed / 43 passed`），该次记录在重跑时被覆盖、未留 trace。紧接着的下一次尝试在启动阶段即失败，报错原文 `http://127.0.0.1:15199/api/health is already used`——上一轮整改残留的 `src/server/main.js`（PID 44064/32792）仍占着端口，配置 `reuseExistingServer:false` 故冲突。清理残留进程后复跑：

| 复跑方式 | 结果 |
|---|---|
| `paging.spec.js --workers=1` | 9 passed |
| `tests/e2e/waterfall` 全量（第 2 次） | 44 passed |
| `tests/e2e/waterfall` 全量（第 3 次） | 44 passed |
| `paging.spec.js -g 两页签 --repeat-each=6`（只作稳定期判断，非洗绿手段） | 6 passed |
| `tests/e2e/waterfall` 全量（gate 取证） | 44 passed（原文见 `gate.txt`） |

本轮改动对该用例**不可能**产生行为差异：真实载荷下 `payload.items ?? []` ≡ `payload.items`、`payload.pageCount ?? 0` ≡ `payload.pageCount`、`viewId ?? null`/`Number(v)||0`/页号夹取对合法值均为恒等。未改 `playwright.config.js`（`reuseExistingServer:false` 属既有设计）。失败详情未留存是本轮的证据缺口，故只登记「首跑 1 例 + 五次复跑全绿」的事实，不作「已证明该例永不 flake」的结论。

---

## §5 五项逐条自证

1. **功能完整**：本整改**不新增功能、只删回退**，24 行 seq 判定（13 `in`／12 `partial`／0 `out`）不受影响——理由：删除的两个表达式与三段 setter 修补在全部真实载荷上均为恒等变换（`??` 只在 `undefined`/`null` 时生效，setter 的 `Number()`/`isInteger` 对已是整数/字符串身份的值不改值），故不改任何 seq 的可观测行为；`REAL_SNAPSHOT_CONTRACT` 四条输出删前删后逐字段相同（§2）。证据：`m2s10-01-before.txt`／`m2s10-01-after.txt`、`gate.txt`（938/937/0/1、44 e2e、四校验器 PASS）。不丢任何已交付 seq。
2. **模块化**：改动只在 `WaterfallPage.applyView`（提交点）与 `store.setWaterfallView`（唯一写入口）两个既有函数体内，不跨层、不新增依赖；`src` 侧未新增文件；两文件 13586 B／12453 B，`CODE_COUNT=0`（唯一两件 >20 KB 是 `pinyin-table.json`／`tag-cn.json` 数据文件）。
3. **禁止补丁套补丁**：「成功载荷字段一定存在」这一事实在删后只有一处表示（`snapshot.head()` 出料 → 直传），提交端不再对同一事实做第二套解释；没有新增适配层/兼容层/后置迁移，也没有把回退换个形式留下（未写「解析失败再判断」式换皮）。
4. **禁止给不存在的东西加判定**：删的三处正是「上游不可能产出的坏输入」的处理（`items` 恒为 `slicePage` 数组、`pageCount` 恒为 `pageCountOf` 结果、`viewId` 恒为字符串、`version` 恒为同文档递增整数、成功 `page` 恒为正整数）；保留的 `pageCountKnown === true` 与 `setWaterfallStrict` 的 `typeof` 属真实可缺失/可非字符串事实，不在本轮射程；未给测试新增导出、未写不可达分支。
5. **修改空间**：两个函数各自收敛一处语义，后续若协议变更只需改服务端 `head()`；没有把同一事实分散到多处。后续替换提交策略（如加归属字段）也只动 `applyView` 一处。

---

## §6 未做与遗留

- **未改测试**：派单 §三 只允许「既有用例内补断言」，本轮为纯删除恒等回退，既有 938 例与 44 例 e2e 全部照旧覆盖（`applyView` 的四条提交路径各有 e2e：首屏、加载更多、跳页、刷新），故未加断言；未新建任何测试文件。
- **红态造法可复核**：临时脚本 `D:/tmp/r12-red-apply.mjs`（仓外），把四处修补按 r10 认定行号补回后跑同一探针即得 `before` 段；还原后 `sha256sum` 与备份（`/d/tmp/r12-page.vue`、`/d/tmp/r12-store.js`）逐字节一致（`page 6766aae6…`、`store 96ffcd79…`），`dist` 已按已修源码重建。探针副本在证据目录，`node <副本>` 即可复跑。
- **遗留（非本轮，勿顺手做）**：观测项 O10-01…O10-06；`GET /api/waterfall?viewId=` 是否在 M3 前彻底清注释文字；`setWaterfallStrict` 的 `typeof` 判定归属另行处理。均按派单 §四 保持原状。
- 未触碰：方案文档、`ledger/`、`fill.json`、`rule-table.md`、`m2-report.md`、`m2-seq-table.md`、既有审核报告与证据目录、`sources/frozen/`、`_intake/`、`playwright.config.js`、20 KB 阈值；未 commit／checkout／stash；未读 `HANDOFF.md`／`PLAYBOOK.md`。

EXEC_M2_FIX12: PASS 1/1
