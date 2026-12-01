FIRST_REVIEW_R3: FAIL/2

# B11 M1 一审 r3（增量：二审五条阻断闭合）

- 席位：codeg「编码+审核组」一审席（续接同一任务会话，独立报告）。
- 范围：`REVIEW.md` §4.2 锁定的二审五条阻断 F-01…F-05；不重判上轮已放行的 Y1／Y3／Y4／Y5。
- 候选指纹：`node D:/tmp/b05-fp.cjs` → `FILE=1234 BYTES=87924 SHA=b7d95df0053f39e1e3b06781df346b2bfef35d270e7ce74336cad853abe421ac`（exit 0）。
- 隔离根：`D:/tmp/b11-r3-f02a`、`D:/tmp/b11-r3-f03a`、`D:/tmp/b11-r3-f03b`（各只复制 `src/`、`tests/`、`package.json`）。
- 基线：`node --test --test-concurrency=1 --test-reporter=tap tests/unit/b11/*.test.mjs tests/integration/b11/*.test.mjs` → `# tests 10`、`# pass 10`、`# fail 0`。

## 结论摘要

| 阻断 | 结论 | 一句话依据 |
|---|---|---|
| F-01 seq8 保留段 | PASS | `fill.json` 已改 `待依赖`＋`depends=["@B12"]`；`ledger/BATCH_PLAN.csv:831`＝`830,PF-002,…,B12`，`artifacts/B05/fill.json` 行 `464`（约第 437 行）记「主页接入归 @B12-01（830 PF-002）」 |
| F-02 seq16 统计守护 | **FAIL** | 在真实装配加入 `/api/library/overview` 聚合入口后仍 `# fail 0` |
| F-03 seq81 权利面 | PASS（1 WARNING） | `work.credit_required` 变异 → `# fail 1`；seq16 已无许可类断言 |
| F-04 账目措辞 | **FAIL** | `plan` 主句已对齐 7／16／28，但 `ev/loc` 仍指已删除文件，seq28 `ev` 仍写「无自动启动」 |
| F-05 归属快照 | PASS | `missing=0`，10 seq 均来自真实文件名前缀；`tools/export-contract.mjs` 未改 |

## Z1 F-05：归属快照

```text
node tools/export-contract.mjs --seqs 7,8,16,28,33,40,44,78,81,82 --out D:/tmp/b11-r3-contract.json
SNAPSHOT modules=434 seq=221/10 missing=0 state=19 out=../../../tmp/b11-r3-contract.json
```

`seqMissing=[]`。快照中的归属逐条来自真实文件名前缀：

| seq | 归属文件 |
|---:|---|
| 7 | `tests/unit/b11/7-no-source-write.test.mjs` |
| 8 | `tests/unit/b11/8-no-popular-pool.test.mjs` |
| 16 | `tests/integration/b11/16-no-library-scale.test.mjs` |
| 28 | `tests/unit/b11/28-no-auto-hibernate.test.mjs` |
| 33 | `tests/unit/b11/33-no-version-check.test.mjs` |
| 40 | `tests/unit/b11/40-no-sleep-prevention.test.mjs` |
| 44 | `tests/unit/b11/44-localhost-only.test.mjs` |
| 78 | `tests/unit/b11/78-no-tray-autostart.test.mjs` |
| 81 | `tests/integration/b11/81-no-rights-fields.test.mjs` |
| 82 | `tests/integration/b11/82-migration-rollback.test.mjs` |

`tests/helper/b11-surface-scan.mjs` 无数字前缀，落在 `unattributedTests`，未被冒充为 seq 归属。`git status --short -- tools/export-contract.mjs` 为空，文件 mtime 为 `2026-11-20T12:18:13`，本轮未改归属生成器（`tools/check-dispatch.mjs`、`tools/lib/scope.mjs` 的改动为 2026-11-28 既有改动，与 seq 归属无关）。**PASS**。

## Z2 F-03：seq81 单独承载权利面，seq16 去许可

**seq16 已不含许可类断言**：

```text
rg -n "credit|license|licen|署名|attribution|provenance|redistribut|commercial" tests/integration/b11/16-no-library-scale.test.mjs
exit=1   # 无匹配
```

**seq81 单独承载四组权利面**（`tests/integration/b11/81-no-rights-fields.test.mjs:14-19`）：`creativeCommons`（含 `licen[cs]e`）、`redistributionOrCommercial`、`attributionRequired`（含 `credit[_ -]?required`）、`provenance`；并对数据库对象名/定义/列、路由、前端 `data-testid`/JSON 键、下载落盘代码及原图旁侧 JSON/TXT 元数据逐项反证。

**变异复证（独立副本）**：

```text
D:/tmp/b11-r3-f03a/src/server/db/migrations/034_credit_required.sql:1
ALTER TABLE work ADD COLUMN credit_required INTEGER NOT NULL DEFAULT 0;

cd D:/tmp/b11-r3-f03a
node --test --test-concurrency=1 --test-reporter=tap tests/integration/b11/81-no-rights-fields.test.mjs
# tests 1
# pass 0
# fail 1
```

失败点为 `tests/integration/b11/81-no-rights-fields.test.mjs:34`（`rejectRightsText` 对 `work.credit_required` 命中），说明「独立署名要求字段」已被真正抓住。**F-03 闭合。**

**WARNING W-01（同类覆盖缺口，非阻断）**：`RIGHTS_GROUPS` 未含 `copyright` 字面。副本加入 `ALTER TABLE work ADD COLUMN copyright_type TEXT;`（`D:/tmp/b11-r3-f03b/src/server/db/migrations/034_copyright.sql:1`）后，同一命令仍 `# tests 1 / # pass 1 / # fail 0`。原件第 534 行的「版权许可类型」若以 `copyright_*` 列落地，现断言不会变红；建议整改席在四组正则内补 `copyright`／`版权` 字面，但不改变本轮 F-03 的阻断结论。

## Z3 F-02：seq16 断言仍按路由命名枚举

「同一断言只在一处」已做到：`rg -n 'routeHits' tests` 仅命中 `tests/integration/b11/16-no-library-scale.test.mjs:12,14`。

但该断言仍是名字白名单，不是真实出料面枚举：

```text
tests/integration/b11/16-no-library-scale.test.mjs:12
const routeHits = scan.routePaths().filter((route) => /(stats|statistics|library-total|library-stats|work-total|artist-total)/i.test(route.path));
tests/integration/b11/16-no-library-scale.test.mjs:14
assert.deepEqual([...routeHits, ...stateHits], [], '图库规模统计只能在真实路由/状态出料面登记一次');
```

**变异复证（独立副本，复刻二审 `/overview` 绕过）**：

```text
D:/tmp/b11-r3-f02a/src/server/http/routes.js:128
path: '/api/library/overview',
handler 返回 work／work_source／artist 三表 COUNT 聚合

cd D:/tmp/b11-r3-f02a
node --test --test-concurrency=1 --test-reporter=tap tests/integration/b11/16-no-library-scale.test.mjs
# tests 1
# pass 1
# fail 0
```

同一副本用扫描器核对，路由确实被看见，只是被正则漏掉：

```text
[{"file":"src/server/http/routes.js","path":"/api/library/overview"}]
regexMatch=false
```

即：加入一个真实的图库规模聚合入口（已入库总数／按图源／按画师），`16-no-library-scale.test.mjs` 仍全绿。整改报告 `artifacts/B11/m1-red-fix-r2.md` 的 F-02 变异用的是 `/api/library/stats`（正好命中白名单），未覆盖二审点名的 `/overview` 变体。**F-02 未闭合。**

## Z4 F-01／F-04：账目

### F-01 seq8 状态与归属：PASS

```text
artifacts/B11/fill.json:14   "plan": "…保留段中的「画师来源主页直达链接」属 seq 830，已移交 @B12。"
artifacts/B11/fill.json:16   "status": "待依赖"
artifacts/B11/fill.json:17-19 "depends": ["@B12"]
ledger/BATCH_PLAN.csv:831    830,PF-002,PF_CURRENT.json,B12,file:PF_CURRENT.json
artifacts/B05/fill.json 行 464（约第 437 行）  "未交付段「G151 左键打开已核实主页」归 @B12…（830 PF-002）"
node tools/verify-batch-table.mjs B11 → PASS BATCH-TABLE B11（已实现 9 / 待依赖 1 / 待填 6）
```

seq8 的保留段确属 @B12 seq 830，`待依赖`＋`depends=["@B12"]` 成立。**F-01 的状态／归属闭合。**

### F-04 账目措辞：FAIL

**已对齐部分**：`fill.json:7`（seq7）、`:24`（seq16）、`:31`（seq28）的 `plan` 主句与原件第 74–76、144、216 行一致——seq7 已无「缩略图」、seq16 已无「统计只报」、seq28 已写「自动让 Windows 休眠」。这一半成立。

**未闭合部分（阻断）**：F-04 的整改要求原文是「回填按原件义务与实际调用链更新 `plan/ev`，同步再生规则表」。`ev/loc` 未更新，仍指向 fix-r2 已删除的两个混合文件：

```text
Test-Path tests/unit/b11/7-exclusion-surfaces.test.mjs            → False
Test-Path tests/integration/b11/16-schema-and-upgrade.test.mjs    → False
```

死锚点（`fill.json`，同一事实在 `rule-table.md:12-21` 逐行重复）：

| seq | `loc` | `ev` |
|---:|---|---|
| 7 | `fill.json:6` 旧 7 文件 | `fill.json:8` 旧 7 文件 |
| 8 | `fill.json:13` 旧 7 文件 | `fill.json:15` 旧 7 文件 |
| 16 | `fill.json:23` 旧 7 文件＋旧 16 文件 | `fill.json:25` 旧 7 文件＋旧 16 文件（且「图形规模统计」为「图库」笔误） |
| 28 | `fill.json:30` 旧 7 文件 | `fill.json:32` 旧 7 文件（**「B11-seq28 无自动启动」仍为二审点名的错述，应为自动休眠**） |
| 33 | `fill.json:37` 旧 7 文件 | `fill.json:39` 旧 7 文件 |
| 40 | `fill.json:44` 旧 7 文件 | `fill.json:46` 旧 7 文件 |
| 44 | `fill.json:51` 旧 7 文件 | `fill.json:53` 旧 7 文件 |
| 78 | `fill.json:58` 旧 7 文件 | `fill.json:60` 旧 7 文件 |
| 81 | `fill.json:65` 旧 16 文件（且该文件 seq 前缀为 16） | `fill.json:67` 旧 16 文件 |
| 82 | `fill.json:72` 旧 16 文件 | `fill.json:74` 旧 16 文件 |

复现：

```text
rg -n "7-exclusion-surfaces|16-schema-and-upgrade|无自动启动" artifacts/B11/fill.json artifacts/B11/rule-table.md
# fill.json 命中 20 行；rule-table.md 命中第 12-21 行
```

`verify-batch-table B11` 的 `PASS` 只校验 fill 行对齐与 id 对齐，不校验 `loc/ev` 指向的文件是否存在，因此未能拦住这批死锚点。**F-04 未闭合。**

### WARNING（非阻断，供同轮整改顺手核对）

- **W-02 账目语义（seq78，最高风险）**：`fill.json:59` 写「无后台恢复守护进程」，与原件「Q280 意外中断恢复与后台常驻规则仍有效；不能用『无托盘』推导后端必须跟随标签关闭或取消后台任务」方向相反。虽不在二审点名的 7／16／28 内，但属 Z4「`plan` 与原件一致」的同族问题。
- **W-03 账目语义（seq33／81／82）**：`fill.json:38` 的「不记录任何版本比对结果」、`:66` 的「数据等级」、`:73` 的「自动下载与官方分流」均为原件未写的自造措辞；建议随 F-04 回填一并收敛。

## Z5 结构纪律

- **`src/` 无新改动**：与已收口 B10 M3 候选逐文件 SHA-256 对比 `src` 474→474，`srcTreeEqual=True`；`git status --short -- src` 仍为 28 个 B10 遗留改动；`src` 最新 mtime `2026-11-28T20:05:16`（早于本轮 2026-11-29）。
- **单文件 ≤ 20000 B**：B11 十份用例最大 `3697 B`（`81-no-rights-fields.test.mjs`），共用扫描器 `3659 B`；按 hook 后缀（`.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`）过滤后 `CODE_COUNT=0`。未按后缀过滤时仅 `src/server/pinyin-table.json`、`src/server/tag-cn.json` 两个既有数据表 >20000 B，均非本轮文件且不在 hook 范围。
- **无仅供测试的公开面**：`src` 树与 B10 候选逐字节一致，本轮未新增产品导出；`tests/helper/b11-surface-scan.mjs` 只在 `tests/` 内被用例消费。
- **改动范围**：`git status --short -- tests/unit/b11 tests/integration/b11 tests/helper` 仅 `??` 三个新目录，无旧文件残留。**PASS**。

## 阻断项

### F-02 · seq16 图库规模守护仍依赖路由命名（类别：义务证据失真／只枚举不动作）

- 位置：`tests/integration/b11/16-no-library-scale.test.mjs:12-14`。
- 事实：断言只匹配 `stats|statistics|library-total|library-stats|work-total|artist-total`；真实装配加入 `/api/library/overview` 后仍 `# tests 1 / # pass 1 / # fail 0`。
- 复现：`Set-Location D:/tmp/b11-r3-f02a; node --test --test-concurrency=1 --test-reporter=tap tests/integration/b11/16-no-library-scale.test.mjs`。
- 整改方向：改为对真实路由表／真实 API 出料面的正向枚举（例如断言 `createRoutes` 返回的全部路径与真实 HTTP 响应中不存在任何作品/图源/画师总量字段），不再用名字白名单。

### F-04 · 账目 `ev/loc` 未随用例拆分更新（类别：账目失真／证据锚点失效）

- 位置：`artifacts/B11/fill.json:6,8,13,15,23,25,30,32,37,39,44,46,51,53,58,60,65,67,72,74`；`artifacts/B11/rule-table.md:12-21`。
- 事实：十行的 `loc/ev` 全部指向已删除的 `tests/unit/b11/7-exclusion-surfaces.test.mjs`、`tests/integration/b11/16-schema-and-upgrade.test.mjs`；seq28 `ev` 仍写「无自动启动」而非「无自动休眠」。
- 复现：`Test-Path tests/unit/b11/7-exclusion-surfaces.test.mjs` → `False`；`rg -n "7-exclusion-surfaces|16-schema-and-upgrade|无自动启动" artifacts/B11/fill.json artifacts/B11/rule-table.md`。
- 整改方向：按 fix-r2 的十份真实文件名重写 `loc/ev`，seq28 改为「无自动休眠」，再 `node tools/export-batch-table.mjs B11` 再生规则表。

## WARNING

- **W-01**：seq81 权利族正则缺 `copyright`／`版权` 字面；`work.copyright_type` 变异仍 `# fail 0`（见 Z2）。
- **W-02**：seq78 `plan` 的「无后台恢复守护进程」与原件「后台常驻规则仍有效」相反（见 Z4）。
- **W-03**：seq33／81／82 `plan` 含原件未写的自造措辞（见 Z4）。

## 结论

五条阻断中 F-01、F-03、F-05 闭合；F-02 仍可用 `/api/library/overview` 绕过，F-04 的 `ev/loc` 仍指向已删除文件且 seq28 错述未改。本轮增量不通过，需按上述两条阻断整改后另起 r4。

B11_M1_FIRST_R3: PASS 3 / FAIL 2
