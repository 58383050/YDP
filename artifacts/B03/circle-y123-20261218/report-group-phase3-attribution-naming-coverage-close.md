# R275 第三阶段归属与命名两项缺证补测报告

## 1. 结论先行

本单只补两个明确缺口，不重做前序补丁、不修改共享产品/测试/配置/dist/矩阵/台账，也不把相邻绿例冒充阶段通过。

| 条款 | 本单结果 | 事实边界 |
|---|---|---|
| `EA-479-01` | 新增真实下载正向证据后为 green | 浏览画师 A 的合作作品实际落到首位个人作者 B 的目录；`artist_id`、目标目录、落盘字节、单任务和无 A 目录副本均有断言。纯社团、无归属、未知/冲突和既有安全归档证据引用既有绿例。 |
| `EA-71-03` | 仍有两类稳定红，不能判 green/PASS | 实际 `requestCard → resolveCardUnit → downloadPlanOf` 入口已覆盖四种来源组合；Y 可用时标签未按 Ordinal/隐藏 general；Y 名缺失时标准名错误回退 P，同时 D 仍用 `D_` 前缀并丢失标签。 |

因此，本次交付是“两项缺证已补测并取得可复现证据”，不是第三阶段整体通过。第三阶段此前已登记的单任务停止、固定尺寸门槛、历史命名迁移、`old` 直接重下等红仍未在本单修复。

本单派单头为 `BATCH=B03`，`SEQ` 字段为空；报告按生效矩阵条款 ID 与原始 seq 映射核对，不擅自填写一个伪造的真实 seq。目标条款来自：

- `artifacts/acceptance/effective-acceptance.csv` 的 `EA-479-01`、`EA-71-03`
- `artifacts/acceptance/source-coverage.csv` 的原始 seq `479`、`71`
- `artifacts/B03/circle-y123-20261218/pending-user-requirements-20261219.md` 中本轮缺证项
- `artifacts/B03/circle-y123-20261218/report-group-phase3-live-coverage-red.md:330-343` 的前序缺口说明

## 2. 隔离、基线与补丁顺序

### 2.1 隔离环境

| 项 | 实测 |
|---|---|
| 工程副本 | `D:\tmp\r275-phase3-attribution-naming-close-20261219-215415` |
| Node | `v24.21.0` |
| 运行数据 | 测试自身创建的临时 SQLite/临时目录；未复制 `.data` 或生产库 |
| 网络/凭据 | 未访问真实生产、外站、账号凭据、Cookie 或真实图片 |
| 共享产品/测试/配置/dist | 未修改 |
| Git/提交 | 未提交；未使用 `--no-verify` |

### 2.2 前置补丁

按派单要求先启用既有基准，再启用真实覆盖红补丁：

| 顺序 | 补丁 | 字节 | SHA256 | 结果 |
|---:|---|---:|---|---|
| 1 | `phase3-supplemental-baseline-tests.patch` | 82,825 | `DF163719144EE3808416FF742E20A4AA04F997D8047A93CCEF4A390266205960` | 已应用，退出 `0` |
| 2 | `phase3-live-coverage-red-tests.patch` | 11,720 | `93B0AC5576369CEE7EE6B4F240DDA6DDDBE7D0DE606FBBC12028AF92F5CBC24C` | 已应用，退出 `0` |
| 3 | 本单增量补丁 | 10,594 | `CCC90E4FD3AC8A851BEA70E90A207D6EBE4C63E7ACB4AB7C49EA25C0CDD0A2A6` | 仅供第三阶段启用 |

本单只新增两个 `tests/` 文件：

- `tests/integration/b03/479-coop-first-person-download.test.mjs`，3,631 B
- `tests/integration/download/71-source-dimension-naming.test.mjs`，6,155 B

增量为 `2 files changed, 240 insertions(+)`。文件均小于 20,000 B，无 CR 行；`git diff --check` 退出 `0`。

## 3. `EA-479-01`：合作首位个人作者的下载归属

### 3.1 实际调用链

新增测试没有手写一个目标路径后断言它。它使用：

1. 真实 `createCreditImport().creditOwner`；
2. 真实 `createPriorityResolver`；
3. 真实 `createCardResolver`；
4. 真实 `downloadIntegrationFixture.service.requestCard`；
5. 真实下载 worker 与临时文件落盘。

合成卡片的事实是：

- 浏览上下文画师 A：`浏览画师A`
- 首位个人作者 B：`首位作者B`，且绑定 Y 账号
- 标签顺序：`['示例/社团', '首位作者B']`
- 标签类型：社团为 `circle`，B 为 `artist`
- 作品来源：Y

这正好覆盖“社团名在第一标签位、A 浏览、B 是首位个人作者”的场景，而不是把纯社团归档误当成个人作者分流。

### 3.2 实际断言与结果

测试位置：`tests/integration/b03/479-coop-first-person-download.test.mjs:75-90`。

| 断言 | 实测 |
|---|---|
| `result.task.artist_id === firstPerson` | 通过 |
| 任务目标路径首段 === `首位作者B` | 通过 |
| 实际落盘文件字节 === `479-attribution-bytes` | 通过 |
| 浏览画师 A 下不存在同文件副本 | 通过 |
| 只登记一个下载任务 | 通过 |

命令与结果：

```powershell
node --test --test-concurrency=1 tests/integration/b03/479-coop-first-person-download.test.mjs
```

- run 1：`1 pass / 0 fail`，退出 `0`，日志 `phase3-attribution-naming-coverage-close/479-run1.log`
- run 2：`1 pass / 0 fail`，退出 `0`，日志 `phase3-attribution-naming-coverage-close/479-run2.log`

结论：该正向分流不再只是目标路径纯函数或视图证据，已有真实下载落盘证据。

### 3.3 既有负例与不重复项

以下证据只引用，不重复施工：

- `tests/integration/b03/479-society-archive.test.mjs:32-49,51-69,71-103,105-131`：纯社团归档、无归属回退画师目录、真实下载按社团目录落盘；
- 同文件 `:133-235`：参与画师/社团视图同引一件，社团 ID 与画师 ID 不混用，真实 `GET /api/waterfall?societyId`；
- `tests/unit/attribution/ownership.test.js:87-117`：可信社团谓词与 open 冲突时目标为 `undecided`，两处视图同时排除，不猜测；
- `tests/integration/download/708-local-placement-move.test.mjs:44-125`：数字档移动、`old` 内已有图、重复副本合并、已在目标档位原样返回；
- `tests/integration/download/708-local-placement-rollback.test.mjs`：移动失败时图片、包和 DB 回滚；
- `tests/integration/download/708-preview-overwrite.test.mjs`：直接重下/覆盖路径与既有版本边界；
- `tests/integration/download/708-booru-old.test.mjs`：`old` 直接重下的既有红未被本单掩盖，当前日志为 `4 pass / 1 fail`。

其中社团名 `示例/社团` 的目录落盘在既有用例中已验证为 `示例_社团`，危险字符处理不是本单重新发明的规则。

相邻绿例命令实际覆盖 `479`、归属谓词、名称单测及移动/回滚/预览覆盖：

```powershell
node --test --test-concurrency=1 `
  tests/integration/b03/479-society-archive.test.mjs `
  tests/unit/attribution/ownership.test.js `
  tests/unit/identity/names.test.js `
  tests/integration/download/708-local-placement-move.test.mjs `
  tests/integration/download/708-local-placement-rollback.test.mjs `
  tests/integration/download/708-preview-overwrite.test.mjs
```

结果：`27 pass / 0 fail`，退出 `0`，日志 `phase3-attribution-naming-coverage-close/adjacent-green.log`。

## 4. `EA-71-03`：标准名、标签源和图片源的独立维度

### 4.1 测试设计

测试位置：`tests/integration/download/71-source-dimension-naming.test.mjs:109-148`。

每个场景都创建独立的临时 SQLite/文件库，使用：

- 真实 `createMetadata` 写入标签来源事实；
- 真实 `createPriorityResolver`；
- 真实 `createCardResolver`；
- 真实 `service.requestCard`；
- 实际 `downloadPlanOf` 生成任务目标路径；
- 不直接调用命名函数伪造结果。

四个组合如下：

| 场景 | 图片源 | 标签源 | 标准名源 | 用途 |
|---|---|---|---|---|
| Y 可用 | Y | Y | Y | 验证 Y 的完整标签、Ordinal、general 显隐 |
| Y 缺失，D/P 可用 | P | D | Y | 验证图片 `Y>P>D` 与标签 `Y>D>P` 分离 |
| Y/P 缺失，D 可用，Y 名缺失 | D | D | D | 验证 D 标准名回退、D 命名与标签 |
| Y/D 缺失，P 可用，Y/D 名缺失 | P | P | P | 验证只剩 P 时三维共同回退 |

第二个场景的绿态证明了：图片实际选 P 时，标签仍取 D，名称仍取 Y；标签没有跟随图片源。第三个场景的失败则证明：名称维度并未只靠 `resolveStandardName` 的单测被覆盖。

### 4.2 两次稳定结果

命令：

```powershell
node --test --test-concurrency=1 tests/integration/download/71-source-dimension-naming.test.mjs
```

- run 1：`2 pass / 2 fail`，退出 `1`，日志 `71-run1.log`
- run 2：`2 pass / 2 fail`，退出 `1`，日志 `71-run2.log`

两次的实际值与期望值一致。

#### 红一：Y 可用场景

```text
actual:   YArtist/yande.re 700 YArtist GeneralTag Character Group UnknownTag.png
expected: YArtist/yande.re 700 Character Group UnknownTag YArtist.png
```

失败位置：`tests/integration/download/71-source-dimension-naming.test.mjs:145`。

该实际值同时暴露三件事：

- `GeneralTag` 属于 `general`，应从可见命名标签中隐藏；
- 标签没有按严格 Ordinal 与画师参与排序，实际把 `YArtist` 固定在前；
- 完整标签仍存在（`facts.tags` 包含 `GeneralTag`、`Character`、`Group`、`UnknownTag`），所以问题不是“没有抓到 general”，而是命名消费面没有按裁决过滤。

对应实现位置：

- `src/server/download/naming.js:13-14`：`downloadFileName` 把 `artist` 固定放在标签前，且直接拼接传入标签；
- `src/server/library/naming.js:32-40`：`buildYandereFileName` 按传入顺序追加标签，不排序、不按分类过滤；
- `src/server/download/service.js:18-45`：正式命名入口 `downloadPlanOf`；
- `src/server/download/service.js:144-188`：`resolveCardUnit` 将解析后的标签传入正式命名；
- `src/server/platform/works/metadata.js:131-145`：标签来源选择本身已有分类优先逻辑，完整存储事实仍在。

#### 红二：Y 缺失、D/P 可用但 Y 名缺失

```text
actual:   PArtist/D_700 PArtist.jpg
expected: DArtist/danbooru 700 DArtist DCharacter DGroup DUnknown.jpg
```

失败位置：`tests/integration/download/71-source-dimension-naming.test.mjs:145`。

该实际值同时暴露：

1. 标准名维没有按 `Y>D>P`；Y 名缺失、D/P 名都存在时应取 `DArtist`，实际取了 `PArtist`；
2. `D` 仍输出旧的 `D_` 前缀，而不是 `danbooru` 站点名；
3. D 来源的可见标签 `DCharacter/DGroup/DUnknown` 没有进入文件名，`DGeneral` 也未被命名面正确处理。

已核实的候选根因位置：

- `src/server/identity/names.js:18-23`：`folderChoice` 用 `artistSites` 构造名称序，`archiveArtistName` 走该路径；
- `src/server/platform/artist-sites.js:4-10`：`artistSites` 的固定前缀顺序是 `P, Y, D, ...`；在 Y 名缺失时会把 P 排在 D 前；
- `src/server/download/naming.js:16`：D 来源直接返回 `D_<pid> <artist>.<ext>`；
- `src/server/download/naming.js:13-14`：Y 来源固定把画师放在标签首位，并用传入标签原序；
- `src/server/library/naming.js:32-40`：Y 文件名构造函数没有按标签分类过滤或 Ordinal 排序。

这不是用拟定接口制造的失败：测试经过真实 `requestCard`，实际生成任务，实际比较任务目标路径。即使 `src/server/identity/names.js:11-15` 的纯函数 `resolveStandardName` 在 `tests/unit/identity/names.test.js:5-19` 中为绿，它只证明函数本身，不证明文件命名入口使用的是正确顺序；本单没有把这份单源/纯函数绿冒充多源入口证据。

### 4.3 绿态的含义

两次 `2 pass` 覆盖：

- Y 缺失时图片 P、标签 D、名称 Y 的独立维度；
- Y/D 缺失时图片 P、标签 P、名称 P 的回退；
- 每种场景的 `facts.source`、来源标签、`resolved.source` 和实际任务路径。

因此：

- 不能把整个 `EA-71-03` 记 green；
- 也不能说“所有维度都红”；应准确保留“标签来源选择与部分组合绿，Y 命名、general 显隐、D 命名、名称 D/P 回退红”。

## 5. 既有 `708` 名字/移动证据的登记

为避免把同一命名规则重复写成第二套测试，本单只引用既有第三阶段用例，并将实际结果登记如下：

| 命令/文件 | 结果 | 说明 |
|---|---|---|
| `708-local-placement-move.test.mjs` | 4/4 绿 | 数字档移动、`old` 移动、同内容合并、已在目标档位 |
| `708-local-placement-rollback.test.mjs` | 3/3 绿 | 包冲突、目标占用、DB 失败整次回滚 |
| `708-preview-overwrite.test.mjs` | 2/2 绿 | 覆盖/预览路径与既有版本边界 |
| `708-booru-old.test.mjs` | 4 pass / 1 fail | 既有 `old` 直接重下红：实际 `M/yande.re 731 A M series--dup-1.jpg`，期望 `M/old/yande.re 731 A M series.jpg` |
| `708-force-overwrite-root.test.mjs` | 1 pass / 1 fail | 既有新下载 Ordinal 红：实际 `画师甲/yande.re 907 画师甲 tag.jpg`，期望 `画师甲/yande.re 907 tag 画师甲.jpg` |

这两个 `708` 红不是本单新增测试造成的回归；它们与第三阶段既有命名/old 规则缺口一致，本单只把它们保留为真实状态，不把它们算入 `EA-479-01` 的正向通过。

## 6. 五项最高要求自查

1. **功能完整**：`EA-479-01` 有真实下载、目录、字节、单任务和无副本证据；`EA-71-03` 有四组来源组合和两次重复稳定结果。未把历史绿例补成当前 PASS；`EA-71-03` 的红和既有 `708` 红均保留。
2. **模块化**：新增内容仅有测试文件，使用公开导出 `createCardResolver`、`archiveArtistName`、`createCreditImport`、`downloadIntegrationFixture`；未新增 `extends`、模块级可变状态、`@state-holder` 或产品公开面。测试内的场景常量只读。
3. **禁止补丁套补丁**：没有修改产品，也没有新增兼容层/覆写；只生成在既有两份测试补丁之后的增量测试补丁。既有移动/覆盖断言按原位置引用，没有另写一套业务规则。
4. **禁止给不存在的东西加判定**：`71` 测试没有构造不存在的产品接口；走的是当前真实 `requestCard` 和 `downloadPlanOf`。`479` 没有用纯社团测试冒充个人作者证据。
5. **留下良好的修改空间**：增量只改两个测试文件，业务事实集中在两处测试场景/断言；没有把一次性夹具散落到多个模块。两个文件分别为 3,631 B、6,155 B，均小于 20 KB。

## 7. 启用、复验与后续

### 7.1 应用

在目标分支按以下顺序应用：

1. `phase3-supplemental-baseline-tests.patch`
2. `phase3-live-coverage-red-tests.patch`
3. `phase3-attribution-naming-coverage-close-tests.patch`

本补丁的正向 `git apply --check --whitespace=error-all` 已在“两份前置补丁已应用、增量两文件尚不存在”的测试树副本上退出 `0`；当前隔离树反向检查也退出 `0`。补丁只含：

```text
tests/integration/b03/479-coop-first-person-download.test.mjs
tests/integration/download/71-source-dimension-naming.test.mjs
```

### 7.2 复验命令

```powershell
node --test --test-concurrency=1 tests/integration/b03/479-coop-first-person-download.test.mjs
node --test --test-concurrency=1 tests/integration/download/71-source-dimension-naming.test.mjs
```

当前预期：

- `479`：`1 pass / 0 fail`
- `71`：`2 pass / 2 fail`（在产品按第三阶段命名/来源整改前，不能改成 green）

产品整改后必须重新执行上述命令，核对实际任务路径，不得仅根据测试文件改名或断言文本判断通过。真实外站、完整浏览器 E2E、构建和桌面实机不在本单范围内；本单没有用它们宣称通过。

## 8. 归档路径

- 报告：`artifacts/B03/circle-y123-20261218/report-group-phase3-attribution-naming-coverage-close.md`
- 增量补丁：`artifacts/B03/circle-y123-20261218/phase3-attribution-naming-coverage-close-tests.patch`
- 证据目录：`artifacts/B03/circle-y123-20261218/phase3-attribution-naming-coverage-close/`

证据目录包含运行日志、补丁校验记录和条款映射。该交付处于“测试证据归档待第三阶段启用”状态，未更新共享矩阵或台账。
