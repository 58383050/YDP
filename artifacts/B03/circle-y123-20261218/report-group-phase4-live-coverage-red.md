# 第四阶段瀑布流筛选、UI 与杂图反查｜真实覆盖查漏与红态补证

- 日期：2026-12-19
- 席位：Magpie `group/group`（节省额度链，实际执行席）
- 批次：B03
- 派单：`artifacts/B03/circle-y123-20261218/dispatch-group-phase4-live-coverage-red.md`
- 隔离副本：`D:\tmp\r275-phase4-live-20261219`
- 交付：
  - `artifacts/B03/circle-y123-20261218/report-group-phase4-live-coverage-red.md`
  - `artifacts/B03/circle-y123-20261218/phase4-live-coverage-red-tests.patch`
  - `artifacts/B03/circle-y123-20261218/phase4-live-coverage-red/`
- 结论：本单完成**覆盖查漏与隔离红绿补证**，不是第四阶段 PASS，不是构建实机验收，不是发布。

## 1. 结论先行

### 1.1 本轮新增

1 个真实入口红态稳定复现：三站均成功且无候选时，杂图原图**没有移入 `not found`**。测试调用真实 `createMiscSearchDomain`、真实 SQLite 迁移、真实 `advance`、真实临时目录和注入三站，不是拟定接口。连续两次运行均为同一断言、同一行失败。

2 个新增绿态：

- 同一真实入口在 IQDB 配额限流时保持 `failed`，原图不移动、不改写、不生成 `not found` 副本；
- 真实 Chrome 下卡片状态角标位于左上、来源简称位于右上，来源简称只显示单字母。

本轮没有重复制造已有的角标穿透红和 circle 社团色红；这两类继续使用已归档结果。

### 1.2 归档基线复跑与合并结果

| 口径 | 实际结果 | 证据 |
|---|---:|---|
| 归档 19 个 Node 文件 | 86 tests / 22 pass / 64 fail / 0 skipped，exit 1 | `baseline-86.log` |
| 本轮新增 Node 文件 | 2 tests / 1 pass / 1 fail，exit 1；重复两次均同红 | `new-node-live-entry.log`、`new-node-live-entry-repeat.log` |
| 本轮新增 e2e | 1 test / 1 pass | `new-e2e-badge-geometry.log` |
| 归档 19 文件 + 本轮新 Node（20 文件） | 88 tests / 23 pass / 65 fail / 0 skipped | `combined-node-baseline-plus-new.log` |

86/22/64 的合计与归档报告一致；新增文件只把总数改为 88/23/65，没有改变既有 64 红的数量或断言。

### 1.3 64 红的真实分诊

64 个归档 Node 红不是 64 个独立产品 Bug：

- **8 个条款级真实当前缺口**，归为 4 个根因：522 Yande/SauceNAO 未真实接入 1、525 导入到画师列表入口缺失 2、角标 `z-index` 穿透面板 2、circle 社团色缺失 3。
- **56 个是阶段功能未实现 / 拟定接口不存在**：分辨率筛选与逐来源准入 15、杂图入口/导入/路径/通知 24、簇代表与 not found/建表优先 17。

浏览器侧另有角标穿透 1 红、r13 circle 色 1 红，分别与上述结构红同根因，不重复计为新缺陷。

### 1.4 现行矩阵归属

以 `artifacts/acceptance/effective-acceptance.csv`（2308 行）与 `source-coverage.csv`（1182 行）逐行生成：

| 归属 | 条数 | 含义 |
|---|---:|---|
| `phase4_scope=in` | 43 | 第四阶段直接义务：9 条 2026-12-19 新增裁决、seq 22、seq 522–526、seq 681 |
| `phase4_scope=cross-stage` | 47 | 台账/矩阵明确关联但非本阶段直接维护的跨阶段条款 |
| `phase4_scope=not-applicable` | 2218 | 现行矩阵未指向第四阶段，明确不适用本阶段 |
| 其中矩阵 `@B05` 缺证 | 23 | 全部为历史 B04 抓取组合根义务，不归第四阶段 |

43 条直接义务的机器状态计数：

| coverage_status | 条数 |
|---|---:|
| `real-green` | 17 |
| `partial-green` | 8 |
| `partial-red` | 7 |
| `real-red` | 6 |
| `unimplemented` | 3 |
| `uncovered` | 1 |
| `not-rerun` | 1 |

因此第四阶段不能销账：真实红、未实现、未覆盖和只按历史材料登记的项目都已保留，没有用历史 PASS 代替当前证据。

## 2. 基线、隔离与补丁顺序

### 2.1 基线

| 项 | 值 |
|---|---|
| 共享仓库 HEAD | `d3ab260` |
| 共享工作树 | 大量并行未提交/未跟踪内容，未作为干净基线 |
| 隔离副本 | `D:\tmp\r275-phase4-live-20261219` |
| 干净快照提交 | `e3e3025e7ff424c8feac92ca200119a7c9d674bd` |
| 应用累计第四阶段补丁后的提交 | `7444ab3d43da786f3632441436dff8334a12382c` |
| Node / npm | `v24.21.0` / `11.19.0` |
| 隔离副本来源 | 共享工作树的 `src`、`tests`、`tools`、`package*.json`、`vite.config.js`、`playwright.config.js` 只读快照 |

为满足既有测试，另只读复制了：

- `sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js`
- `artifacts/B05/m5/legacy-similarity-constants.json`
- `artifacts/B05/m5/comparator-vectors.json`

未复制 `.data`、生产数据库、生产图片、Cookie、凭据或 key。`node_modules` 为隔离副本依赖链接。

### 2.2 补丁顺序（必须按此顺序）

`phase4-supplemental-baseline-tests.patch` 是**累计补丁**，已包含更早 `phase4-waterfall-ui-baseline-tests.patch` 的 17 个文件段；旧 UI 补丁与本轮累计补丁不能连续叠加。实际有效顺序：

1. 干净快照 `e3e3025`；
2. 只应用 `phase4-supplemental-baseline-tests.patch`（84,923 B，SHA-256 `6FA18DB26E445E5388A7548154BB841F41143223264C31B7C30AE60822D2D733`）；
3. 形成提交 `7444ab3`；
4. 再应用本轮 `phase4-live-coverage-red-tests.patch`（5,750 B，2 文件，`+117`，SHA-256 `47FBFE6C8AD449A151B00D151A6F704DBD42D0545ED6970EBE5AFA3EFBC4E023`）。

本轮补丁在全新克隆的 `7444ab3` 上执行 `git apply --check`，退出 0；`git apply --stat` 仅含两个 `tests/` 文件。证据：`patch-apply-check.log`、`baseline-patch-sequence.log`、`new-patch-summary.txt`。

### 2.3 隔离构建与 L0

- `npm run build`：退出 0，22.412 s，`dist/web` 3 文件、1,552,679 B；只在隔离副本执行，未写共享 `dist`。
- `git diff --cached --check`：退出 0。
- 两个新增测试文件分别为 2,071 B、3,013 B，均低于 20 KB。
- 新增测试中 `extends`、`@state-holder`、`globalThis`、`process.env`、`require(` 匹配数均为 0。
- 补丁只含 `tests/e2e/phase4/phase4-card-badge-geometry.spec.js` 与 `tests/integration/phase4/phase4-misc-live-not-found-entry.test.mjs`，不含 `src/`、配置、工具、`dist/`、矩阵或台账。

证据：`build-isolated.log`、`build-isolated-summary.txt`、`l0-static-check.txt`。

## 3. 本轮新增测试与实际红绿

### 3.1 真实推进入口未命中移动（1 红 + 1 绿）

文件：`tests/integration/phase4/phase4-misc-live-not-found-entry.test.mjs`（3,013 B，71 行）。

测试不是直接调用拟定模块，而是：

- 用 `sharp` 生成 8×8 临时 PNG，放在临时目录 `sub/a.png`；
- 用真实 `node:sqlite` 内存库执行真实 `migrate`；
- 用真实 `createIdentityRepository` 与真实 `createMiscSearchDomain`；
- 注入三站返回 `ok` 且无候选（Yande/IQDB/SauceNAO）；
- 调用真实 `createBatch` 与真实 `advance`；
- 读取真实四区读面，检查文件系统和字节。

红态实际输出：

```text
AssertionError [ERR_ASSERTION]: 三站成功无结果后必须移动到 not found
false !== true
at TestContext.<anonymous> (file:///D:/tmp/r275-phase4-live-20261219/tests/integration/phase4/phase4-misc-live-not-found-entry.test.mjs:57:10)
```

连续两次运行，均为 2 tests / 1 pass / 1 fail，失败位置与断言相同（`new-node-live-entry.log`、`new-node-live-entry-repeat.log`）。

绿态控制组：IQDB 返回 `limited` 时，`advance` 将该图记为 `failed`，原文件留在 `sub/a.png`，字节不变，`not found` 目标不存在。这证明测试能区分“三站成功无结果”和“配额受限”，不是把任何失败都当作移动条件。

初步产品位置：

- `src/server/wiring/misc-search.js:32-40`：`createAdvance` 只接 `saveVerified` / `saveUndecided`；
- `src/server/misc-search/advance.js:58-80`：只按 `verified` / `failed` / `no_match` 写回状态，没有任何移动步骤；
- `src/server/misc-search/enumerate.js`：只读枚举，不写文件；
- 全仓 `src/server/misc-search`、`src/server/wiring/misc-search.js` 未发现 `not found` / `notFound` 移动实现。

这是**真实推进入口缺口**，不是缺失模块导致的拟定接口红。补丁没有修改产品；后续整改应在单一推进链中增加移动步骤，保留“网络/配额失败不移动”“同簇成员条件”“目标不覆盖、幂等”等负例，不应新增第二套搜索或移动器。

同一真实根因还影响 `EA-LAT-ADJ-08`、`EA-LAT-M04-03`、`EA-522-05`、`EA-523-04`、`EA-524-05`、`EA-525-06`、`EA-526-05` 的继承边界；报告按**同一根因**记账，不把一次新红夸大为 6 个独立产品 Bug。

### 3.2 卡片角标几何（1 绿）

文件：`tests/e2e/phase4/phase4-card-badge-geometry.spec.js`（2,071 B，46 行）。

真实 Chrome、真实瀑布流环境、隔离临时库，严格模式，6 张卡，`localOwned=1`。断言：

- `card-status` 可见，左边界在卡片左半区，上边界在卡片上半区；
- `card-source` 可见，左边界在卡片右半区，右边界不超出卡片，上边界在卡片上半区；
- `card-source` 文本匹配 `/^[A-Z]$/`。

实际输出：

```text
ok 1 [chrome] › tests\e2e\phase4\phase4-card-badge-geometry.spec.js:4:1 › 04-05 卡片状态角标位于左上，来源简称位于右上 (1.1s)
1 passed (4.5s)
```

该用例只补“几何位置”断言，不重复 `phase4-tag-badge-layer.spec.js` 的像素穿透断言，也不声称角标穿透已修复。

## 4. 红态分诊：真实缺口与拟定接口

### 4.1 归档 8 个条款级真实红（4 个根因）

| 根因 | Node 红 | 浏览器红 | 实际位置 / 证据 |
|---|---:|---:|---|
| 522 Yande/SauceNAO 未真实接入 | 1 | 0 | `src/server/misc-search/sources.js:15-22` 只创建 IQDB；Y/S 固定 `unavailable/not_connected`；`phase4-existing-522-523.log` |
| 525 导入到画师列表入口缺失 | 2 | 0 | `src/web/misc-search/misc-search-api.js` 只有批次端点；`MiscGroupPanel.vue` 只有 `view-artist` 动作；归档 `525` 第 72、110 行用例 |
| 下载角标 `z-index` 穿透画师面板 | 2 | 1 | `src/web/waterfall/WaterfallCard.vue:285-289` `z-index: 50`；`src/web/artist-panel/ArtistPanel.vue:513-518` `z-index: 5`；归档角标像素红 |
| circle 社团色缺失 | 3 | 1 | `src/web/waterfall/PreviewToolbar.vue:267-278` 只有 artist/copyright/character 规则，无 `tag_type_circle`；实际浅蓝 `rgb(194,231,255)`，r13:153 期望 `rgb(38,198,218)` |

这 8 红在 `phase4-supplemental-baseline` 报告中已逐项记录；本轮没有重复新增同一断言。

### 4.2 56 个阶段功能未实现 / 拟定接口红

| 组 | 文件与红数 | 性质 |
|---|---|---:|
| 分辨率筛选 / 逐来源准入 | `resolution-filter-model` 7、`source-version-admission` 5、`resolution-filter-view` 3 | 15 |
| 杂图入口、原图/主页/导入、路径、通知 | `misc-search-entry-and-original` 6、`import-artist` 6、`misc-folder-path` 5、`folder-preference-package` 3、`failure-card` 4 | 24 |
| 簇代表、not found、建表优先 | `cluster-representative` 5、`not-found-move` 6、`not-found-move-batch` 3、`reverse-search-priority` 3 | 17 |
| **合计** | | **56** |

这些红使用了归档阶段的拟定模块/字段名，证明“阶段功能尚未落地”，**不能当作 56 个当前产品 Bug**。阶段启用时应先核真实接口：若实现采用等价新路径/字段，调整导入与夹具，但保留行为断言、条件、负例和“三站成功无结果才移动 / 未知尺寸先放行后重判 / 逐来源版本准入”等实质预期。

### 4.3 本轮新增红的边界

- 新增红只增加 1 个测试用例，不改变 64 个归档红的分类与数量。
- 新增红对应真实生产入口，不依赖拟定模块；其同一根因的 6 条继承条款按 `同根·ADJ-08新红` 记账，不重复计为 6 个独立缺陷。
- 已有角标、circle、Y/S、导入入口红不重复制造；本轮只补了几何绿态、限流绿态和未命中移动红态。

## 5. 现行矩阵、跨阶段与 23 条 @B05

### 5.1 2308 条逐条归属

`build-coverage.ps1` 从现行 `effective-acceptance.csv` 逐行生成：

- `coverage.csv`：43 条第四阶段直接义务，含 ID、seq、规则 ID、原文条件/负例、验收计划、实现位置、现有断言、历史状态、覆盖状态、本轮红绿、未覆盖原因、阶段依赖；
- `effective-scope-2308.csv`：全部 2308 条现行条款的 `phase4_scope` 与 `coverage_status`；
- `phase4-cross-stage-47.csv`：47 条跨阶段条款；
- `matrix-b05-gaps.csv`：23 条 `@B05` 缺证；
- `source-coverage-phase4.csv`：1182 条来源逐源映射，其中 41 条映射到第四阶段直接/跨阶段条款；
- `coverage-summary.json`：机器计数与断言，实际为 `effective=2308; coverage=43; phase4_in=43; matrix_b05_gaps=23; direct_ids_present=43`。

不是凭测试文件名或历史 PASS 认领：直接条款由现行矩阵 ID/seq/当前阶段命中；跨阶段条款由台账明确引用或现行矩阵跨阶段消费；其余明确标 `not-applicable-phase4`。

### 5.2 23 条 `@B05` 缺证

23 条全部为历史 B04 抓取组合根缺证，不是第四阶段条款：

`EA-615、616、617、620、621、623、624、626、627、628、630、631、632、633、634、636、637、638、639、1032、1038、1067、1104`

其现行 `当前阶段` 均为“历史批次 B04；本轮按阶段复验”，`状态` 均为“待依赖·未验收（@B05）”。本单只做归属核对，不跨批修改矩阵、不把 B04 缺证计到第四阶段，也不宣称这些条款已关闭。

### 5.3 47 条跨阶段去向

| 去向 | 条数 | 代表条款 |
|---|---:|---|
| 第二阶段标签/UI、原件 0.39.2 对齐 | 38 | `EA-2-01…05`、`EA-26`、`EA-30`、`EA-31`、`EA-472-*`、`EA-474-*`、`EA-512-*`、`EA-514-*`、`EA-515-*`、`EA-516-*`、`EA-690`、`EA-691` |
| 第六阶段资源性能/首屏滚动 | 4 | `EA-650`、`EA-651`、`EA-688`、`EA-1068` |
| 第四阶段筛选与分页顺序组合 | 3 | `EA-112`、`EA-113`、`EA-115` |
| 第六阶段正式下载通道 | 1 | `EA-699` |
| 第四阶段封面比例/瀑布流 UI | 1 | `EA-656`（GM-115，台账 04-01 明确引用） |

这 47 条没有被当作第四阶段直接 PASS；本轮只在组合/回归层面核对了可运行部分，未重跑全部相邻用例。

### 5.4 来源覆盖

`source-coverage.csv` 的 1182 条来源逐条映射，41 条命中第四阶段直接/跨阶段条款。重复来源和效力元数据只保留映射关系，不据此制造新义务；非验收元数据（12 条）无独立产品义务。

## 6. 43 条直接义务逐条覆盖

下表是摘要；每条原文条件、负例、验收计划、实现位置、现有断言路径、历史状态、阶段依赖的完整字段见 `coverage.csv`。

### 6.1 2026-12-19 新增 9 条

| ID | 状态 | 本轮实测 | 缺口 / 依赖 |
|---|---|---|---|
| `EA-LAT-ADJ-07` | `unimplemented` | 基准红 | 杂图相似簇、总像素最大代表缺失；依赖第二阶段相似簇身份与第六阶段资源 |
| `EA-LAT-ADJ-08` | `real-red` | 新红 1 / 新绿 1 | 三站成功无结果未移动、同簇成员共享未命中未实现；限流控制绿 |
| `EA-LAT-ADJ-09` | `unimplemented` | 基准红 | 未知尺寸暂放行、取得尺寸后即时重判缺失 |
| `EA-LAT-ADJ-10` | `unimplemented` | 基准红 | 逐来源版本真实宽高准入缺失；第二阶段作品聚合依赖 |
| `EA-LAT-M04-01` | `partial-red` | 基准红 | 自由与/或/非条件树、先筛后分页、逐来源准入缺失；2 个既有守卫绿 |
| `EA-LAT-M04-02` | `partial-red` | 基准红 | 杂图可见入口、原图/主页/导入、路径设置、失败通知缺失；523/525 局部绿 |
| `EA-LAT-M04-03` | `real-red` | 新红 1 | 簇代表、not found 移动、建表反查优先缺失；与 ADJ-08 同根 |
| `EA-LAT-M04-04` | `partial-red` | 基准红 | general 存储/详情隐藏绿；circle 色与角标穿透红 |
| `EA-LAT-M04-05` | `partial-green` | 新绿 1 | 角标左上/来源右上几何绿；04-05 其余回归未全跑 |

### 6.2 seq 22 / 681

| ID | 状态 | 本轮实测 | 说明 |
|---|---|---|---|
| `EA-22` | `not-rerun` | — | 历史已实现，对应 `tests/e2e/waterfall/waterfall.spec.js:160` 的来源评分筛选；本轮未重跑，不能记 PASS |
| `EA-681` | `real-green` | 定向 7/7 | 固定阈值不可变、生产注入 comparator、无无调用公开面、固定向量一致 |

### 6.3 seq 522（8 条）

| ID | 状态 | 本轮实测 | 说明 |
|---|---|---|---|
| `EA-522-01` | `partial-green` | — | 顺序/输入前提与逐图只读可用；混放不同画师的独立组合断言缺 |
| `EA-522-02` | `partial-green` | — | 逐图输入逻辑保留；独立留证组合缺 |
| `EA-522-03` | `real-green` | 定向 13G/1R | 顺序固定、三站都有机会、顺序是数据、共享传输绿；1R 属 522-07 |
| `EA-522-04` | `partial-green` | — | 候选证据断言可用；真实外站证据未跑 |
| `EA-522-05` | `real-red` | 同根·ADJ-08 新红 | 继承“仅局部例外允许移动”的边界；移动链未接入 |
| `EA-522-06` | `uncovered` | — | 旧 `vendor/waterfall/yande_similar.py` 危险收尾只做只读审计；无隔离可运行用例，不记 PASS |
| `EA-522-07` | `real-red` | 定向 1R | 缺文件时 Y/S 报 `unavailable` 而非真实读取错误；未真实接入 |
| `EA-522-08` | `partial-green` | — | 523/525 局部覆盖；G546 导入缺口见 04-02 |

### 6.4 seq 523（5 条）

| ID | 状态 | 本轮实测 | 说明 |
|---|---|---|---|
| `EA-523-01` | `real-green` | 定向组绿 | 核实原创发布链接+作者即停止 |
| `EA-523-02` | `real-green` | 定向组绿 | 转载/相似/冲突不提前停止 |
| `EA-523-03` | `partial-green` | — | 受限/超时/无法调用/抛错负例绿；真实限流/风控未跑 |
| `EA-523-04` | `real-red` | 同根·ADJ-08 新红 | 继承安全范围；局部移动例外未接入 |
| `EA-523-05` | `partial-green` | — | 停止条件已覆盖；真实三站/旧 CLI 未跑 |

### 6.5 seq 524（6 条）

| ID | 状态 | 本轮实测 | 说明 |
|---|---|---|---|
| `EA-524-01` | `real-green` | 43 例绿（含 32×524） | 按已核实身份分组 |
| `EA-524-02` | `real-green` | 43 例绿 | 未核实/冲突/失败分区 |
| `EA-524-03` | `real-green` | 43 例绿 | 逐图证据与来源状态 |
| `EA-524-04` | `real-green` | 43 例绿 | 继承停止与分组边界 |
| `EA-524-05` | `partial-red` | 同根·ADJ-08 新红 | 不自动建库绿；局部移动例外红 |
| `EA-524-06` | `partial-red` | — | 查看落点绿；导入缺口见 04-02 |

### 6.6 seq 525（7 条）

| ID | 状态 | 本轮实测 | 说明 |
|---|---|---|---|
| `EA-525-01` | `real-green` | 18 例中 16 绿 | 查看画师三态语义 |
| `EA-525-02` | `real-green` | 16 绿 | 稳定身份定位，不按重名 |
| `EA-525-03` | `real-red` | 2 红 | “导入到画师列表”入口缺失；既有核实/建联流程未在结果页接出 |
| `EA-525-04` | `real-green` | 16 绿 | 存疑只查看证据 |
| `EA-525-05` | `real-green` | 16 绿 | G14 与杂图只读边界 |
| `EA-525-06` | `partial-red` | 同根·ADJ-08 新红 | 顺序继承绿；局部移动例外红 |
| `EA-525-07` | `partial-green` | — | 旧脚本只读审计；新版平台入口未真实接入 |

### 6.7 seq 526（6 条）

| ID | 状态 | 本轮实测 | 说明 |
|---|---|---|---|
| `EA-526-01` | `real-green` | 69 例绿（含 67×526） | 未决持久化 |
| `EA-526-02` | `real-green` | 69 绿 | 已决不长期保留 |
| `EA-526-03` | `real-green` | 69 绿 | 未决真实状态恢复 |
| `EA-526-04` | `real-green` | 69 绿 | 旧状态不覆写 |
| `EA-526-05` | `partial-red` | 同根·ADJ-08 新红 | 前序绿；局部移动例外红 |
| `EA-526-06` | `real-green` | 69 绿 | 工程边界，不冒充功能选择 |

## 7. 已验绿项与“绿但仍有实测问题”复核

### 7.1 真实绿

- **general 标签存储**：`phase4-general-tags.test.mjs` 1/1 绿；5 类标签 `circle/artist/copyright/character/general` 存储不丢，真实瀑布流仓储带出 `tagSource`、完整 `tags`、`tagTypes`。
- **详情默认隐藏 general**：r13 第 143 行 `.tag_type_general, .tag_type_faults` 计数 0，在 circle 色失败前已通过。
- **详情来源优先与标签源**：r13 的 Y 来源详情、D 来源详情均保留来源标签和原有来源简称；D 卡片 `card-source` 文本为 `D`。
- **多画师归属/主卡**：`phase4-multi-artist-order.test.mjs` 2/2 绿；真实 SQLite + 真实 `applyOwnerDecision`；同一作品只出一张主卡，参与视图只留关联卡。
- **多画师完成通知一次性**：`phase4-multi-completion-session.test.mjs` 2/2 绿；同轮/连续完成各通知一次，重复事件不重复消费。
- **524 分组/证据/失败分区**：杂图域 43 例全绿（32×524、7×523、2×522、2×F10），真实 HTTP 缩略图、文件缺失 404、非图像 415、分组与证据链均通过。
- **526 批次持久化/恢复/关闭**：69 例全绿（67×526、2×524）；真实 SQLite 重开、closed 批次推进未决项、关闭只删已决、晚到结果拒绝、限流待重试恢复。
- **681 相似度固定阈值**：7/7 绿；常量冻结、机读常量一致、固定向量、生产注入 comparator。
- **独立重下按钮缺失**：既有 `907-ui-redownload-entry.test.mjs` 3 例在相邻回归中全绿；详情页已拥有/未拥有都只保留档位菜单，无 `preview-redownload`。
- **滚动/多画师刷新行为**：归档 688/1068 3 例绿（完成回顶、普通刷新保位）；本轮未重跑，作为历史证据保留。
- **卡片角标几何**：本轮新增 e2e 1/1 绿。

### 7.2 绿态不能覆盖的真实问题

- 522 顺序绿只证明“顺序是数据、三站有机会”；不证明 Y/S 已真实接入。`EA-522-07` 仍红。
- 525 查看画师三态绿只证明“查看”语义；不证明“导入到画师列表”入口存在。`EA-525-03` 仍红。
- general 标签存储/隐藏绿不证明 circle 社团色和角标穿透已修复；对应结构红仍保留。
- 角标几何绿不证明角标穿透已修复；两者断言不同，不能合并销账。
- 多画师/滚动绿不证明真实桌面首屏达到“几秒可读”；真实性能仍归第六阶段。

## 8. 缺失能力、跨阶段依赖与不可安全复现项

### 8.1 缺失能力

| 能力 | 现状 | 阶段归属 |
|---|---|---|
| 分辨率自由条件树、与/或/非、整组开关、未知尺寸即时重判 | 无实现；基准红 | 第四阶段 04-01 |
| 逐来源版本准入、先筛后分页/去重 | 无实现；基准红 | 第四阶段 04-01 |
| 杂图可见入口、原图/主页、导入到画师列表、路径设置、失败通知 | 入口/导入/路径/通知缺失；523/525 局部绿 | 第四阶段 04-02，联动第二阶段身份导入 |
| 相似簇总像素最高代表、同像素稳定 | 无实现；基准红 | 第四阶段 04-03，依赖第二阶段相似簇 |
| 三站成功无结果移动、同簇共享未命中、幂等/不覆盖 | 真实入口红；无移动链 | 第四阶段 04-03 / ADJ-08 |
| 建表反查优先于杂图反查 | 无实现；基准红 | 第四阶段 04-03，联动第二阶段建表 |
| circle 社团色 `#26C6DA` 白字 | 当前浅蓝；结构红 + r13 红 | 第四阶段 04-04 |
| 角标不穿透画师面板 | 当前 `z-index: 50 > 5`；结构红 + e2e 红 | 第四阶段 04-04 |
| 04-05 其余 UI 回归（面板半屏/别名悬停/仪表盘/旋转/原件） | 归档有部分绿；本轮未全跑 | 第四阶段 04-05 |

### 8.2 真实外站/配额/调度

- 本单未访问外站、未上传真实图片、未使用真实账号/配额；Yande/SauceNAO 只有 `unavailable` 适配，IQDB 有适配但不能核实原创。
- 522/523 的受限/超时/抛错负例使用注入来源；新控制的 IQDB 限流也是注入 `limited`。这些证明状态机和负例，不证明真实 429/风控。
- 真实三站顺序、真实配额、真实调度、真实限流和可观测入口仍未验收；替代取证是现有 523 注入负例 + 522 顺序/共享传输 + 本轮限流控制，**不视为 PASS**。

### 8.3 首屏/滚动真实性能

- Phase 4 只核行为/结构；真实桌面首屏性能已由第二阶段实机取证：快捷方式激活至 HTTP 200 `10.5027 s`，T5 瀑布流 ready/首卡 `25.923 s`、首张可见封面 `30.730 s`，T15 后补充 `14.166 s / 18.987 s`，均未达到“几秒钟正常阅读”。
- 证据：`artifacts/B03/circle-y123-20261218/report-group-phase2-final-build-live.md` §3、`phase2-final-live/firstscreen-timeline-T5.json`、`firstscreen-timeline-T15.json`。
- 本单不制造固定的墙钟阈值红，不把隔离 e2e 的加载时间冒充真实首屏；该失败归第六阶段资源/性能整改。

### 8.4 不能安全复现

- 旧 `vendor/waterfall/yande_similar.py` 的 `search()` / pick 收尾：只做只读审计，无隔离可运行用例；`EA-522-06` 保持 `uncovered`，不以历史描述记 PASS。
- 真实生产库、真实图片、Cookie/key/账号：未访问、未复制；无法用生产数据复现的实机问题只登记历史事实。
- 0.39.2 原件：实体与登记均存在（723,781 B，SHA-256 `38F2EBA1C310761F4782EF963FFFA9F7E1DE0DFE0F7BA917DBEF24483DD4511E`），但本单未做原件逐像素/逐组件全量比对；04-05 仍按部分绿登记。

## 9. 五项最高要求核对

本轮未宣称第四阶段 PASS，逐项核对如下：

1. **功能完整**：43 条直接义务均有机器状态、证据/缺口和依赖；真实红、未实现、未覆盖均保留；真实三站、真实移动、真实性能、真实实机未完成，因此不满足阶段完整。
2. **模块化**：本席未改产品；新增仅 2 个测试文件，使用 `createMiscSearchDomain` 等公开函数，不深引用仓库内部字段；无 `extends`、无模块级可变状态、无 `@state-holder`；两文件均低于 20 KB。
3. **禁止补丁套补丁**：产品代码未改；测试补丁按“干净快照→累计第四阶段补丁→本轮增量”的真实顺序校验；没有用测试迁就实现，也没有为同一规则新增第二套实现。后续整改应分别落在来源适配、推进移动、杂图 API/UI、角标层级、circle token 的单一权威点。
4. **禁止给不存在的东西加判定**：新增测试只调用真实 `createBatch` / `advance` / `read` 和真实 SQLite；未编造未实现接口。归档 56 个拟定接口红没有被当成本轮新增缺陷；报告明确区分“真实入口红”和“阶段未实现红”。
5. **必须留下良好的修改空间**：本轮只新增 2 个测试、117 行；未改共享产品/测试/配置/工具/dist/矩阵/台账；后续整改可按来源、推进、UI、样式四个边界独立落点，不需要大范围重构。

## 10. 边界与未执行

- 未运行 `npm test`、全量 Node、`tools/verify-*`、全量浏览器或全量门禁；只跑了归档 19 文件、本轮 2 文件、定向相邻 19 例和 5 组既有定向回归。
- 未启动/停止生产服务，未运行真实桌面快捷方式，未读写生产库，未改共享 `dist`。
- 未访问外站，未上传真实图片，未使用真实账号/配额/Cookie/key。
- 未提交、未推送、未派子代理，未修改共享 `src/`、`tests/`、配置、工具、矩阵、台账、`dist`。
- 未做真实三站联调、真实移动、真实簇代表、真实建表优先调度、真实首屏、真实四轮实机采样。

## 11. 证据索引

| 文件 | 内容 |
|---|---|
| `phase4-live-coverage-red/coverage.csv` | 43 条第四阶段直接义务逐条字段 |
| `phase4-live-coverage-red/effective-scope-2308.csv` | 2308 条现行条款阶段归属 |
| `phase4-live-coverage-red/phase4-cross-stage-47.csv` | 47 条跨阶段条款 |
| `phase4-live-coverage-red/matrix-b05-gaps.csv` | 23 条 `@B05` 缺证 |
| `phase4-live-coverage-red/source-coverage-phase4.csv` | 1182 条来源映射，41 条第四阶段相关 |
| `phase4-live-coverage-red/coverage-summary.json` | 机器计数与断言 |
| `phase4-live-coverage-red/coverage-compact.tsv` | 43 条紧凑摘要 |
| `phase4-live-coverage-red/build-coverage.ps1` | 覆盖清单生成脚本 |
| `phase4-live-coverage-red/build-coverage.log` | 覆盖清单脚本运行日志，退出 0 |
| `phase4-live-coverage-red/baseline-patch-sequence.log` | 干净快照→累计补丁→提交顺序 |
| `phase4-live-coverage-red/patch-apply-check.log` | 新克隆 `7444ab3` 上增量补丁 `git apply --check=0` |
| `phase4-live-coverage-red/l0-static-check.txt` | 空白、体积、`extends`/全局状态/环境读取检查 |
| `phase4-live-coverage-red/baseline-86.log` | 归档 19 文件 86/22/64 |
| `phase4-live-coverage-red/combined-node-baseline-plus-new.log` | 20 文件 88/23/65 |
| `phase4-live-coverage-red/new-node-live-entry.log` | 新红 + 限流绿第一次 |
| `phase4-live-coverage-red/new-node-live-entry-repeat.log` | 新红 + 限流绿第二次 |
| `phase4-live-coverage-red/new-e2e-badge-geometry.log` | 角标几何 e2e 绿 |
| `phase4-live-coverage-red/adjacent-node-regression.log` | 相邻 19/19 绿（含 907、526、524、R-16） |
| `phase4-live-coverage-red/phase4-existing-misc-524.log` | 杂图域 43/43 绿 |
| `phase4-live-coverage-red/phase4-existing-526.log` | 526 + 524 集成 69/69 绿 |
| `phase4-live-coverage-red/phase4-existing-681.log` | 681 固定阈值 7/7 绿 |
| `phase4-live-coverage-red/phase4-existing-522-523.log` | 522/523 14 例 13 绿 1 红 |
| `phase4-live-coverage-red/phase4-existing-525.log` | 525 18 例 16 绿 2 红 |
| `phase4-live-coverage-red/build-isolated.log` | 隔离构建退出 0，22.412 s，dist 3 文件 1,552,679 B |
| `phase4-live-coverage-red/build-isolated-summary.txt` | 构建退出码、耗时与产物计数 |
| `phase4-live-coverage-red/new-patch-summary.txt` | 补丁 5,750 B / 2 文件 / +117 / SHA-256 |
| `phase4-live-coverage-red/self-verification.txt` | 交付计数、补丁范围与报告关键断言自检 |
| `phase4-live-coverage-red/manifest.json`、`artifact-hashes.csv` | 证据文件清单与 SHA-256 |

## 12. 下一步

1. 第四阶段产品整改获授权后，先处理真实缺口，不改本轮断言制造绿：
   - `src/server/misc-search/sources.js` 真实 Y/S 适配；
   - `src/server/misc-search/advance.js` / `src/server/wiring/misc-search.js` 单一推进移动链；
   - `src/web/misc-search/misc-search-api.js` + `MiscGroupPanel.vue` 导入入口复用既有身份链；
   - `src/web/waterfall/WaterfallCard.vue` 角标层级；
   - `src/web/waterfall/PreviewToolbar.vue` circle token。
2. 先复跑本轮两个新测试与 522/523/525/526 定向组，再按阶段启用 56 个拟定接口红对应的真实实现。
3. 真实三站/配额/调度、真实首屏、真实桌面四轮采样仍由对应阶段门禁和 L3 执行；本单不提前销账。

## 13. 业务歧义

本单未发现需要用户新裁决的业务歧义：未实现项均有明确裁决，差异在于实现与验收阶段。唯一需要主控注意的是：`not found` 移动、同簇共享未命中、逐来源版本准入目前都没有实现，不能把“测试红”误读为“规则未定”。
