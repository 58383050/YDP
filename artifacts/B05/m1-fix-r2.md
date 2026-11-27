# B05 施工 · M1 整改 r2 报告（闭环二审 R01—R04）

判据 = 项目最高要求（五项原文照抄，缺一不可）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**……勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行，**不作为单批收口条件**。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**……超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，对上层已保证的不变量不重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

整改依据（唯一）：`artifacts/B05/m1-second-review-r1.md`（35158 B / `05D4644A50CFFAF2`）§6。
改法照 §6 最小修改方向执行，未另起方案。

涉及改动（全部在 `src/`、`tests/`）：

| 文件 | 改动 | 对应 |
|---|---|---|
| `src/server/platform/works/admission.js` | 既有事务内回填 `posted_at`（:115-117，覆盖 revisited／versioned／pagesPending 共同入口） | R01 |
| `src/server/waterfall/sort-key.js` | 新增 `selectedRowOf`（:18），`postedAtOf`／`sourcePidOf` 都消费它（:26/:34） | R02 |
| `src/server/waterfall/prefs.js` | 删 `typeof action` 恒真检查（:62）与 `default: pref_not_found` 不可达分支（:69 注释说明键域归 checkKey） | R04 |
| `src/server/platform/adapters/yandere.js` ＋ `danbooru.js`；**删除** `posted-at.js` | `toPostedAtMs` 折回 yandere.js（:22），danbooru 沿 konachan 先例跨适配器 import | R03 |
| `src/server/waterfall/routes.js` ＋ `src/server/main.js`；**删除** `waterfall/services.js` | 域内装配折回 routes.js（§3.1「被谁调用」列）；组合根只传域外依赖 | R03 |
| `tests/integration/waterfall/view.test.js` ＋ `tests/unit/waterfall/sort-key.test.js` ＋ `routes.test.js` | R01 三断言、R02 两断言、端点真装配签名更新 | R01/R02 |

末行：`FIX: 4/4`

---

## R01 · 既有来源记录收不到已成功取得的真实上传日期（seq 642/667）

**根因**：`admission.js` 只在 `insertWorkSource`（INSERT）写 `posted_at`；`admitSourceRecord` 查得
`existing` 后 revisited／versioned／pagesPending 分支无日期写入——016 加列后成立的存量行
（首次响应无日期 → null）即使再访问拿到真实日期也永远拿不到。

**改法**（按二审 §6 diff，同一事务、同一写者）：`admitSourceRecord` 在 `findWorkSource` 之后、
分支分派之前，`existing && record.postedAt != null` 时 `UPDATE work_source SET posted_at = ?`
（`admission.js:115-117`）——天然覆盖 revisited／versioned／pagesPending 全部共同入口；无日期
响应不动既有值（缺失是事实不是清空指令）。不另开写者、无默认日期、无后置迁移。

**改前输出**（生产链探针＝真测试：假 Moebooru 真 HTTP → adapter → recordFetcher → backfill →
admission 唯一写库；`evidence/m1-fix-r2-red.txt`）：

```text
✖ 642 再访问回填真实上传日期（R01：revisited／versioned／无日期不清空） (98.5948ms)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
  + actual - expected
  + null
  - 1700000100000
ℹ tests 22
ℹ pass 19
ℹ fail 3
```

**改后输出**（`evidence/m1-fix-r2-green.txt`）：

```text
✔ 642 再访问回填真实上传日期（R01：revisited／versioned／无日期不清空） (…)
ℹ tests 34
ℹ pass 34
ℹ fail 0
```

三种断言齐备（`view.test.js:236`，全走生产构造链）：①首次无日期准入（存量形态 null）→
再访问带日期 `revisited=1` 且同行回填 `1700000100000`；②内容变化 `versioned=1` 回填
`1700000200000`；③再访问响应缺日期 → 既有值 `1700000200000` 保留不抹 null。

**影响面**：准入判定分支零改动（revisited/versioned 判定照旧）；`work_source` 写者仍唯一
（INSERT＋本回填同在 admission 既有事务）；`pagesPending` 共同入口一并覆盖，无第四分支。

## R02 · 展示平台与日期／平台 ID 的来源行脱节（seq 643/666/667）

**根因**：`sort-key.js` 的 `displaySourceOf` 用「状态非 unavailable_confirmed」选平台，而
`postedAtOf`／`sourcePidOf` 用不带有效性条件的 `find(source === displaySource)` 另取首行——
同一作品同平台多行（P 回链归同的真实形态）时，失效旧行仍被取用，排序键被污染
（二审探针：Y11 失效持有日期 1，取值仍 1≠可用行 Y22 的 100）。

**改法**（按二审 §6 diff，单一选择）：抽出 `selectedRowOf(sources, displaySource)`
（`sort-key.js:18`，与 `displaySourceOf` 同一有效性条件），`postedAtOf`（:26）与 `sourcePidOf`
（:34）都消费它——「已选平台下的可用来源行」只定义一次。无须第二次排序、无新公开接口。

**改前输出**（生产入口探针＝真测试：`view.buildView` 走真库真装配，`evidence/m1-fix-r2-red.txt`）：

```text
✖ R02 展示来源取值消费可用来源行（失效行不污染日期/ID） (141.2616ms)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
  + actual - expected
    [
  +   2,
      1,
  -   2
    ]
  （A 的排序键取了失效行 Y11 的日期 100 → 排到日期 60 的 B 后；期望按可用行 Y22 的 50 排前）
✖ R02 来源行选择：日期/ID 只消费展示来源的可用行 (1.3275ms)   ← 单测同红（100 ≠ 50）
ℹ fail 3
```

**改后输出**（`evidence/m1-fix-r2-green.txt`）：

```text
✔ R02 展示来源取值消费可用来源行（失效行不污染日期/ID） (…)
✔ R02 来源行选择：日期/ID 只消费展示来源的可用行 (…)
ℹ tests 34
ℹ pass 34
ℹ fail 0
```

既有断言全保留：跨平台（666 P>Y>D）、反向入库（666 入库序相反）、同平台多来源（本轮新增）
全绿；卡片来源行仍如实携带两行事实（读取不丢历史），只是排序键只消费可用行。

**影响面**：排序唯一权威仍只有 `compareWorks`；`displaySourceOf` 本体未动（平台选择语义不变）；
`view.js` 调用面零改动（两函数签名不变）。

## R03 · 四个新增路径在固定方案文件清单外

**根因**：B04 收口态组合根 `main.js` 已近满（约 19.7 KB），方案 §2.4 再往里加瀑布流装配＋
路由行必然超 20 KB——施工期「先达 21364 B 再拆」即由此来。四个计划外文件中，两件有方案内
折回落点，两件经字节实测折回不可行。

**改法**（按二审 §6 优先级：能折回已批准边界的折回，折不进的提案）：

1. **`platform/adapters/posted-at.js` → 折回 `adapters/yandere.js`**（方案 §2.4 批准的适配器
   增量文件，且 §2.4 明文「日期单位与转换只在适配器输出侧单点定义」——yandere.js 即输出侧）。
   `danbooru.js` 沿 **konachan.js 既有同型先例**（§11 行 9「同端点同解析器、解析复用
   yandere.js 单一实现」→ `import { createMoebooruClient } from './yandere.js'`）从 yandere.js
   导入 `toPostedAtMs`。单一权威不复制、不压缩。改后 `yandere.js` 4923 B／`danbooru.js` 2478 B，
   `posted-at.js` 删除。
2. **`waterfall/services.js` → 折回 `waterfall/routes.js`**（方案 §3.1 批准的 9 文件之一）。
   依据＝§3.1「被谁调用」列：repository/view/reveal 的消费方本就是 routes.js；装配序列全仓仅
   此一处（测试夹具自建视图供直调用例，不经端点）。`spawn` 直通 `createReveal` 的既有注入缝
   （reveal.js 自带参数，非新判定层）。改后 `routes.js` 4014 B，`services.js`（1292 B）删除，
   `main.js` 只传域外依赖。
3. **`crawl/startup.js`（1317 B）→ 折回实测不可行，保留并提案**。该块是 B04 收口态在组合根的
   内联代码，折回即恢复 B04 原状；实测：折回后 **`main.js` = 20684 B，超限 684 B**（本席实跑
   `stat` 记录），不存在可压缩空间（第 2 项禁止压缩）。**最小方案范围变更提案**：在方案 §3.1
   新增模块表登记一行——`server/crawl/startup.js`｜职责＝启动轮登记与恢复编排（B04 seq
   614/616/621/628/631 的组合根内联块移入 crawl 域，语义逐字不变）｜预算 ~25 行／1317 B｜
   被谁调用＝`main.js`（组合根启动链 `crawlStartup.register()`）。**组合根预拆说明**：`main.js`
   现为 **19888 B**（B04 基线约 19.7 KB＋B05 瀑布流域外依赖接线），已无再吸收任何编排块的
   字节余量；后续里程碑（M2—M6）新增组合根接线时应沿本案先例按域内折回优先。
4. **`tests/integration/waterfall/_waterfall-fixture.js`（4631 B）→ 保留并提案**。集成测试需
   真库播种，沿 B04 `_crawl-fixture`／`_results-fixture` 既有先例；方案 §2.3 批准的夹具概念在
   e2e 路径（`tests/e2e/fixtures/waterfall-env.js`），本案提案在 §14.2 测试清单补登
   `tests/integration/waterfall/_waterfall-fixture.js`（职责＝域内装配＋播种，4631 B）。

**改前输出**（二审 §3-C6 原文为红态判据；本席改前实测与其一致）：

```text
UNLISTED src/server/crawl/startup.js BYTES=1317 PLAN_LITERAL_HITS=0
UNLISTED src/server/platform/adapters/posted-at.js BYTES=1109 PLAN_LITERAL_HITS=0
UNLISTED src/server/waterfall/services.js BYTES=1292 PLAN_LITERAL_HITS=0
UNLISTED tests/integration/waterfall/_waterfall-fixture.js BYTES=4631 PLAN_LITERAL_HITS=0
```

**改后输出**（本席实跑，同口径扫描）：

```text
src/server/crawl/startup.js EXISTS PLAN_LITERAL_HITS=0            （保留，提案 §3）
src/server/platform/adapters/posted-at.js GONE(折回) PLAN_LITERAL_HITS=0
src/server/waterfall/services.js GONE(折回) PLAN_LITERAL_HITS=0
tests/integration/waterfall/_waterfall-fixture.js EXISTS PLAN_LITERAL_HITS=0 （保留，提案 §4）
```

**影响面**：`toPostedAtMs` 单一权威（现宿主 yandere.js，danbooru/konachan 同型导入）；装配
序列单一（routes.js）；`main.js` 19888 B／`routes.js` 4014 B 均 ≤20000；`COUNT_GT20K=0`；
无压缩、无职责合并、无日期转换复制。两条折回不新造层：posted-at 的导入方向与 konachan 先例
同型；services→routes 沿 §3.1 依赖列既有方向。

## R04 · 对上层已保证的键继续放不可达校验

**根因**：`validatePrefValue` 唯一调用链（`task-routes.js:64`）之前，`checkKey`（:56，经 :23
白名单）已排除未知键、:59-62 已分派 `task_split_ratio`——故 `prefs.js` 的 `default:
pref_not_found` 分支不可达；`Object.entries` 已保证 action 是字符串，`typeof action` 恒真。

**改法**（按二审 §6 diff）：删 `typeof action !== 'string' ||`（保留 `action.trim() === ''`
真实值校验，`prefs.js:62`）；删 `default: throw invalid('pref_not_found')`（:69 留一行注释说明
键域归上游 checkKey 唯一保证）。**外部契约不动**：`checkKey` 与未知 key→404 端点行为原样，
`prefs-restart.test.js` 的 `unknown_key`→404 断言保留且绿。不为未来键预建回退。

**改前输出**（缺陷态实证：改前 grep，两处冗余在案）：

```text
prefs.js:61:  if (typeof action !== 'string' || action.trim() === '') throw invalid('invalid_pref_value');
prefs.js:68:    default:
prefs.js:69:      throw invalid('pref_not_found');
```

（结合调用链事实：全 src 唯一调用方 task-routes.js:64 前已有 checkKey 白名单——两处均不可达，
即二审 R04 的「红」；无行为级探针可写，因为该分支在生产入口本就到不了。）

**改后输出**（同口径 grep＋测试）：

```text
prefs.js:62:  if (action.trim() === '') throw invalid('invalid_pref_value');
prefs.js:69:  // 无 default 分支（R04）：键域由调用链上游 checkKey 白名单唯一保证…
✔ 648 重启恢复筛选模式与白名单按键值校验 (…)   ← 含 unknown_key→404 外部契约断言
ℹ pass 34 / fail 0（B05 面）；全量 927 pass / 0 fail
```

**影响面**：`validatePrefValue` 六个真实键分支语义逐字不变；无调用方变化；`prefs.js` 5000 B。

---

## 回归

**`node --test` 全量**（整改后候选，`evidence/m1-fix-r2-full-node.txt` 原文；口径＝`node --test`
默认自动发现）：

```text
ℹ tests 928
ℹ pass 927
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
```

（skipped 1 为既有跳过项；B05 M1 测试 34/34 绿，较 r1 净增 3 条——R01 一条三断言、R02 集成＋
单测各一条。二审 O2 提示的口径差异：二审以 tests/unit＋tests/integration 两 glob 跑出 834，
`node --test` 默认另含 tests/unit 下 e2e 外目录与本批 platform 面用例，特此注明口径。）

**四校验器末行**：

```text
node tools/verify-batch-plan.mjs      → PASS V1–V7
node tools/verify-schedule.mjs        → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B05 → PASS BATCH-TABLE B05
node tools/verify-readers.mjs         → PASS ZERO-READER keys=856
```

（keys 858→856：折回删除的两个文件不再持有键面，非漏检。）

**体积扫描**（12 种代码扩展名）：`COUNT_GT20K = 0`。本批改动文件字节：`main.js` 19888／
`waterfall/routes.js` 4014／`sort-key.js` 4515／`prefs.js` 5000／`admission.js` 13838／
`adapters/yandere.js` 4923／`adapters/danbooru.js` 2478／`crawl/startup.js` 1317（保留件）。

**E08 重申**：`construction-plan.md`、`rule-table.md`、`fill.json`（不存在）、`ledger/`、
`m1-second-review-r1.md`、`m1-first-review*.md` 零触碰；探针与临时脚本落 `/tmp`（仓外）。

---

## 五项最高要求逐条自证

1. **功能完整**：R01 使 seq 642 的「有链」覆盖既有行回填（三断言红转绿）；R02 使 643/666/667
   的展示来源取值在多行/失效场景真实成立（生产入口探针红转绿）；全量 927 pass / 0 fail；
   P 侧仍如实待依赖 @B02（604/609），不冒充。
2. **模块化**：R03 折回两件（posted-at→yandere、services→routes），保留两件并给出字节测算与
   提案（startup 折回实测 20684 B 超限；fixture 沿 B04 夹具先例）；全部文件 ≤20000、
   `COUNT_GT20K=0`；无压缩、无复制转换逻辑、无职责塞错文件；`main.js` 19888 B 与组合根预拆
   说明已如实写明（R03 §3）。
3. **禁止补丁套补丁**：R01 落在 admission 既有事务与唯一写者职责内（无第二写者/无后置迁移）；
   R02 是把「可用来源行」收敛为单一选择函数（消两处判定），不是再加修正分支；R03 折回沿
   konachan 先例与 §3.1 依赖列既有方向，无新层；R04 是删除冗余而非改契约。
4. **禁止给不存在的东西加判定**：R04 删净不可达 `default` 与恒真 `typeof action`，键域归上游
   checkKey 唯一保证，外部 404 契约保留；R01 的回填条件 `postedAt != null` 是既有事实判定
   （无日期保留既有值），非防御分支；未为未来键/未来场景预建任何回退。
5. **必须留下良好的修改空间**：展示来源行选择单一化后，改有效性语义只动 `selectedRowOf` 一处；
   日期回填在唯一写者一处；`toPostedAtMs` 单一宿主、两消费者同型导入；装配序列全仓一处
   （routes.js）；两提案件均给出预算与去向，后续里程碑按先例扩展。

FIX: 4/4
