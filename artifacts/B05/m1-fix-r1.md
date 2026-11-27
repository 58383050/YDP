# B05 施工 · M1 整改 r1 报告（闭环一审 F1／F2／F3）

判据 = 项目最高要求（五项原文照抄，缺一不可）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**……勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行，**不作为单批收口条件**。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**……超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，对上层已保证的不变量不重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

整改依据（唯一）：`artifacts/B05/m1-first-review.md`（38575 B / `0461D6C8257656EA`）§2.1。
改法照一审 §8 整改要求执行，未另起方案。

涉及改动（全部在 `src/`、`tests/`，共 5 文件）：

| 文件 | 改动 | 对应 |
|---|---|---|
| `src/server/waterfall/snapshot.js` | `freeze(sortedCards, filter, initialPage = 1)`，首屏按传入页切片（:30/:46） | F1 |
| `src/server/waterfall/view.js` | `buildView` 锚点页直传入 freeze（:46-47），删返回处 `page` 覆写；排序键增 `sourcePid`（:28） | F1＋F2 |
| `src/server/waterfall/sort-key.js` | 新增 `sourcePidOf`（:25）；`compareWorks` 并列打破键由 `workId` 改展示来源平台作品 ID 数值序（:59-63） | F2 |
| `tests/integration/waterfall/view.test.js` | `650` 补跨页 `items` 断言（:221-231）；新增 `666 平台内ID序（入库顺序与平台ID序相反）`（:251） | F1＋F2 |
| `tests/unit/waterfall/sort-key.test.js` | 键面 `workId` → `sourcePid`；`666`/`667` 断言改平台 ID 序 | F2 |

顺修一审建议的一行级观察项：O2（`view.js:37` 键名字面量 → `WATERFALL_BLACKLIST` 常量，同一事实单一表示）。

末行：`FIX: 3/3`

---

## F1 · 锚点页只改页码、不改画面（覆盖 seq 650／651／672）

**根因**：`view.js` 原 `buildView` 先 `store.freeze(cards, filter)` 得第 1 页结果，再在返回处
`page: anchor?.page ?? result.page` 只覆写页码——`items` 仍是第 1 页切片，页码与画面自相矛盾
（一审探针：`page= 2 items.length= 40 first workId= 1`，锚点 42 不在 items）。

**改法**：页码与画面同源，不在返回处打补丁——`snapshot.js#freeze` 增第三参 `initialPage`，
首屏切片改由 `head(snapshot, initialPage)` 一次给出（`snapshot.js:30/:46`）；`buildView` 先算
锚点归属页（`anchorByCurrent` 只依赖已排序序列，先于 freeze 计算等价），把 `anchor?.page ?? 1`
直接传入 freeze（`view.js:46-47`），返回 `{ ...result, anchor }`，删除 `page` 覆写行。锚点页由
锚点索引推出、必 ≤ pageCount，无越界分支可写（第 4 项）。

**改前输出**（代码未动、只加断言，`evidence/m1-fix-r1-red.txt`）：

```text
✖ 650 后台更新保位 (927.4333ms)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
  + actual - expected
    [
  +   1,
  +   2,
  +   3,
  ...（items 是 workId 1—40＝第 1 页，锚点页 2 断言失败）
ℹ pass 15
ℹ fail 4
```

**改后输出**（`evidence/m1-fix-r1-green.txt`）：

```text
✔ 650 后台更新保位 (1005.1355ms)
ℹ tests 31
ℹ pass 31
ℹ fail 0
```

断言 now 覆盖：`head.items` 深等 `[41,42,43,44,45]`（页 2 切片、含锚点 42）；重建后
`rebuilt.items` 深等 `[40,…,45]`（跨页场景：fresh 占索引 0，42 号落页 2）；672 的既有
`items` 断言继续成立（`view.test.js:221-231`）。651 的「回到上次浏览作品附近」画面语义由
同一 `buildView` 锚点路径承载（`waterfall_anchor` 键值 → `anchorWorkId` → 页与画面同源）。

**影响面**：`freeze` 唯一调用方是 `view.js`（全仓 grep 证实），签名扩展为可选参数、无锚点路径
行为逐字节不变（缺省 `initialPage = 1`）；`seek`/`head` 未动；无第二处页码表示。

## F2 · 并列打破用本地自增 id（覆盖 seq 666／667）

**根因**：`sort-key.js` 原 `compareWorks` 以 `a.workId` 破并列，其来源是 `repository.js:74`
`row.work_id`＝本地 `work.id` 自增主键；seq 666 义务是平台作品 ID 序（GM-199）。自增序与平台
ID 序在补扫/跨账号合并/乱序入库下分叉（一审探针：先入库 pid 900 排在 pid 100 前）。

**改法**：换数据源，不加判定层——①`sort-key.js` 新增 `sourcePidOf(sources, displaySource)`
（:25）＝展示来源那条 `work_source` 的 `source_pid`，与 `postedAtOf` 同型同权威位（同一作品多
来源时的确定规则：**键取展示来源那一条**，展示来源经 `priority.pick` 唯一，口径唯一）；②
`compareWorks` 并列段改 `Number(a.sourcePid) - Number(b.sourcePid)` 数值序（:59-63）——三平台
适配器输出侧契约均为数字串（`String(id)`），数值比较＝平台内旧→新（非字典序）；两侧均 null
（展示来源缺失、同属来源秩末组）视为相等落页号秩，不造伪序；③`view.js` 排序键 `workId` 换
`sourcePidOf`（:28），键面不再携带 `workId`（死数据不留）。

**改前输出**（`evidence/m1-fix-r1-red.txt`）：

```text
✖ 666 平台内ID序（入库顺序与平台ID序相反） (119.4213ms)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
  + actual - expected
    [
  +   1,
      2,
  -   1
    ]
  （实际按自增序 [work1=pid900, work2=pid100]，期望平台 ID 序 [pid100, pid900]）
✖ 666 平台内ID序与PYD并列 (0.9995ms)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
  0 !== 1
✖ 667 全局旧到新PYD稳定ID (…)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal: …
ℹ fail 4
```

**改后输出**（`evidence/m1-fix-r1-green.txt`）：

```text
✔ 666 平台内ID序（入库顺序与平台ID序相反） (…)
✔ 666 平台内ID序与PYD并列 (…)
✔ 667 全局旧到新PYD稳定ID (…)
ℹ tests 31
ℹ pass 31
ℹ fail 0
```

新增用例（一审点名要求）：`666 平台内ID序（入库顺序与平台ID序相反）`（`view.test.js:251`）——
先播种 pid 900（work.id=1）再播 pid 100（work.id=2），同 `postedAt`，断言输出序
`[w100, w900]` 且 `sources[0].sourcePid` 序 `['100','900']`；反向播种使自增序与平台 ID 序
相反，旧实现必红（红态已证）。

**影响面**：排序唯一权威仍只有 `compareWorks` 一处（一审 E04 已核）；键面字段减少（workId 出、
sourcePid 进）；`card.workId` 本体未动（锚点查找/reveal/客户端载荷仍用本地 id，属另一事实）。
数值序选择已写进比较器注释（数字串契约与 null 同组语义），无第二处并列规则。

## F3 · Pixiv 侧 `posted_at` 从不采集（覆盖 seq 642）

**根因**：`backfill.js` `pRecord`（:53-65）无 `postedAt` 字段，`:125` 透传对 P 恒 `undefined`
→ 落库 null。P 侧取日期须对每个 illust 加一次 `/ajax/illust/:id` 详情请求，属 B02 采集面
（604/609）——且**方案明文如此**：`construction-plan.md` §7 seq 642 行「`posted_at` 新列由
B02 采集（§18-2 默认）」、§0 他批接缝表「B02（posted_at 采集／…）」。一审裁定原定性
「批内偏差」错误，应为**待依赖（@B02，seq 604/609）**，本席接受该裁定。

**改法**（登记依赖，非代码改动）：
1. **定性改判落档**：`m1-report.md` §5 第 1 条改判为「待依赖 @B02（seq 604/609）」，并写明
   代码侧现状与账上应记（见下）。
2. **账上应记**（主控回填，本席不碰 `fill.json`／`rule-table.md`）：seq 642 记「Y/D 已实现
   （`toPostedAtMs` seconds/iso → backfill 透传 → admission 唯一写库 → 016 列，`642 posted_at
   写入链` 用例）；P 侧待依赖 @B02（604/609）」——**不得整行记「已实现」**，`posted_at=null`
   的平台排序走 GM-020 技术异常路径（确定性排尾，unit `642 上传日期非created_at` 的 null 断言
   承载该语义）。
3. **代码侧做了什么**：本批不改 P 采集面（不在 M1 内动 B02 池计数契约）；P 侧接入点已就位——
   既有 `fetchIllust` 详情取数面（`pixiv.js:46`，604/609 消费）＋唯一权威符号 `toPostedAtMs`
   （B05-N7 定名），@B02 接线时经同一符号进既有透传链，无新迁移、无第二实现。

**改前输出**（运行时探针，假 Pixiv 真生产链：adapter → recordFetcher → backfill → admission
唯一写库；`evidence/m1-fix-r1-f3-probe.txt`）：

```text
ADMITTED = 2
P_ROWS = [{"source":"P","source_pid":"5","posted_at":null},{"source":"P","source_pid":"6","posted_at":null}]
POSTED_AT_ALL_NULL = true
```

**改后输出**：F3 的「绿」＝定性改判落档＋依赖事实被代码与账目如实呈现，不以夹具补日期冒充：

```text
✔ 642 上传日期非created_at (…)      ← null 排尾（GM-020）语义有承载
✔ 642 posted_at 写入链 (…)          ← Y/D 完整链闭环（本批已实现部分）
ℹ pass 31 / fail 0                  ← 全量 924 pass / 0 fail（见「回归」）
```

**影响面**：代码零改动（P 链行为不变）；`m1-report.md` §5 一段改判（已按派单限定只改该段）；
记账走主控回填通道。

---

## 回归

**`node --test` 全量**（整改后候选，`evidence/m1-fix-r1-full-node.txt` 原文）：

```text
ℹ tests 925
ℹ suites 0
ℹ pass 924
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 15834.0658
```

（skipped 1 为既有跳过项；B05 M1 测试 31/31 绿，较整改前净增 1 条用例 `666 平台内ID序（入库
顺序与平台ID序相反）`。）

**四校验器末行**：

```text
node tools/verify-batch-plan.mjs      → PASS V1–V7
node tools/verify-schedule.mjs        → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B05 → PASS BATCH-TABLE B05
node tools/verify-readers.mjs         → PASS ZERO-READER keys=858
```

**体积出口**（12 种代码扩展名，>20000 B 计数）：`COUNT_GT20K = 0`（`main.js` 19747 B 未动；
改动文件 `sort-key.js` 4040 B / `view.js` 3603 B / `snapshot.js` 3890 B，均远低于限）。

**E08 重申**：`artifacts/B05/rule-table.md` 判定列、`fill.json` 未新建未改动；
`construction-plan.md`、`ledger/`、`m1-first-review.md` 未触碰。探针脚本落 `D:/tmp/`（仓外）。

---

## 五项最高要求逐条自证

1. **功能完整**：F1 使 650/651/672 的锚点保位语义真实成立（页码与画面同源，跨页 `items` 断言
   红转绿）；F2 使 666/667 的平台作品 ID 序真实成立（反向播种用例红转绿）；F3 按方案 §7/§18-2
   原文改判待依赖 @B02（604/609），Y/D 链与 GM-020 null 路径均有可运行证据，不冒充、不掩盖。
   全量 `node --test` 924 pass / 0 fail。
2. **模块化**：改动全部落在既有职责文件（排序键权威 `sort-key.js`、视图编排 `view.js`、冻结
   `snapshot.js`），无新层、无新文件；`freeze` 可选参数扩展、无锚点路径字节级不变；count=0。
3. **禁止补丁套补丁**：F1 是让页码从同一 `head()` 出（删覆写），不是返回处二次加工；F2 是换
   数据源（`sourcePidOf` 与 `postedAtOf` 同型并列权威），不是在比较器外加修正分支；F3 是定性
   改判，无兼容层。同一业务规则（排序/筛选/分页/冻结/锚点/键表）仍各只有一处权威实现。
4. **禁止给不存在的东西加判定**：未加越界钳制（锚点页数学上必 ≤ pageCount）；null sourcePid
   同组相等落页号秩是确定性排序的必需语义，非防御分支；未给 `scope=` 等无语义参数补实现。
5. **必须留下良好的修改空间**：改排序只动 `sort-key.js`（键面字段一处）；改锚点切页只动
   `freeze` 签名＋`buildView` 两行；键名常量化（O2）后改键名只动 `prefs.js` 一处。键面注释
   写明数值序契约与多来源取展示来源的确定规则，后人可循。

FIX: 3/3
