# 第三阶段类 Yande 命名测试独立验证与归档（Group，消耗额度链）

2026-12-19。Group high 独立审看 Astra 第三阶段命名测试增量：只执行审看、红绿与归档，未编写或修改任何测试/夹具/产品代码，未定位产品根因，未递归派单。共享树产品/测试/配置/生产 dist 全只读，未应用补丁、未提交、未启动生产、未读取真实图库与生产数据/凭据。产物仅本报告与 `phase3-classified-filename-baseline-verify/` 证据子目录（BATCH=B03）。

## 1. 结论摘要

- 补丁可应用性与一致性全部通过：共享树 `git apply --check` 退出 0（未应用）；隔离副本 `apply --reverse --check` 退出 0；隔离副本 `git diff -- tests` 归一化后与补丁逐字节一致（35143 B）；SHA256 与主控/Astra 记录一致。
- 13 个改动文件全部整文件执行（未使用 `--test-name-pattern` 聚焦），本体合计 105 例：50 pass / 55 fail / 0 skip / 0 cancel / 0 todo；13 个文件进程退出码全部为 1（含 50 个绿例，因同文件存在红例）。另跑 3 个相邻保留文件 3 例全绿；两类合计 108 例 53 pass / 55 fail。四新增文件全部运行：1030-visit-filename 9 例、708-booru-old 5 例、593-booru-history 9 例、1030-booru-filename 27 例。
- 相邻保留文件 3 个全绿（604-gallery-y-types、1030-selected-y-tags-chain、1030-y-rename-roundtrip），3/3，退出 0；其中 604 与 119 的 gallery-dl 用例在真实 gallery-dl 1.32.22 下通过，环境依赖不构成红因。
- 55 条红例的 actual/expected 全部取自实际输出，均与「产品仍是旧命名」一致：galleryName 直通、画师固定首位、标签不排序、D/G/R34/S 短前缀或无正式前缀、旧短前缀不可解析、首个超长标签不截断、历史改名不触发。无环境、夹具、依赖类红例。
- 发现 1 处测试预期与新裁决的冲突（593:125 `alpha Z` 的排序，见 §7），按事实列出，未改测试；是否修正须用户裁决并明确授权 Astra。
- 补丁含 3 处行尾空白（`git diff --check` 退出 2），来自补丁本身 3 个 CRLF 行；不影响功能与 20KB，但阶段启用提交前须由测试作者在获准范围内处理。
- 旧第三阶段下载补丁（17 文件）在隔离副本整包 `--check` 退出 1，恰好 4 处冲突；排除这 4 个文件后其余 13 文件 `--check` 退出 0。4 个冲突文件当前全部为绿（1/1、1/1、2/2、2/2）。
- 20KB：13 个改动文件最大 11512 B；副本 tests 目录 1351 文件最大 19926 B，无 >20000 B（`20kb-scan.txt`）；产品代码未被本补丁改动。
- 历史迁移入口：产品现无独立的「历史文件名批量迁移」入口，历史改名只经既有 `renameArtistFolder` / 启动后台改名链。测试用现有入口取证，未来若新增独立迁移入口，启用时须对实际入口复验（见 §10 缺测）。

## 2. 基线与技术环境

| 项 | 实测值 |
|---|---|
| 隔离副本 | `D:\tmp\r275-phase3-classified-filename-astra-20261219`（Git 仓库无提交，仅作差异索引，不代表完整历史） |
| 副本 src 与共享树 src | 652/652 文件，路径集合一致，内容 SHA256 全部一致（0 差异） |
| Node / Python / gallery-dl | v24.21.0 / 3.10.3 / 1.32.22 |
| 隔离数据与端口 | `R275_DATA_DIR=<副本>\isolated-data`，`R275_PORT=15379`；用例自身使用临时目录（日志中 `D:\tmp\r275-m2-*`） |
| 代理 | 仅在本次运行 shell 移除 `HTTP_PROXY/HTTPS_PROXY/ALL_PROXY`（保留 `NO_PROXY`），未修改生产代理或系统设置 |
| 依赖 | 使用副本已锁定的 `node_modules`（与共享树同版本，只读使用、未变更）；未执行 `npm ci`，未联网 |
| 补丁 | `artifacts/B03/circle-y123-20261218/phase3-classified-filename-astra-tests.patch`，36732 B，13 文件 +428/-28 |
| 补丁 SHA256 | `CF8D490A6750340BE3DA09616206D59BB1A40ED55491901FDCC9CC9B58769DDA` |
| 隔离 tests 树 | 1156 个测试入口（`*.test.js`/`*.test.mjs`；tests 目录全部 1351 文件），树哈希 `5cb66f45cb08c231e8a52c4e41983ddd61b442985538f0f2996a0cbe95d9c67b` |
| 13 文件树哈希 | `ba057a70393da665e685114aa9f55b99561b32f4f60883d70599d66753cb9fb6` |
| package-lock SHA256 | `3963dffb29c71ca8d6d7de476cfe5c37eb8db72e6d695b0e6bc3ffb50ca1b7ee` |

隔离指纹全文（含 648 条 src 代码文件哈希、13 文件逐个哈希）：`phase3-classified-filename-baseline-verify/fingerprint.json`；全部 652 个 src 文件（含 4 个 JSON）的逐文件 SHA256 对比另见 `src-equality.txt`（0 差异）。


## 3. 补丁与归档核验

| 检查 | 命令 | 结果 |
|---|---|---|
| 共享树可应用性 | `git apply --check <patch>`（仓库根） | 退出 0，未应用 |
| 隔离副本可反应用 | `git -c core.autocrlf=false apply --reverse --check <patch>` | 退出 0 |
| 补丁与隔离 test diff 一致 | `git -c core.autocrlf=false diff -- tests` 归一化 CRLF 后逐字节比较 | 完全一致，35143 B |
| 仅测试/夹具 | 补丁 13 个 `diff --git` 路径全部位于 `tests/` | 是，无 src/配置/dist |
| 相对路径 | 全部 `a/tests/... b/tests/...` | 是 |
| 空白 | `git diff --check -- tests` / `git apply --check --whitespace=error-all` | 退出 2 / 128，3 处行尾 CR（见 §8） |
| 20KB | 13 文件字节数逐项 + 副本 tests 目录 1351 文件扫描（`20kb-scan.txt`） | 13 文件最大 11512 B；全部最大 19926 B；无 >20000 B |
| 补丁统计 | `git apply --stat <patch>` | 13 files changed, 428 insertions(+), 28 deletions(-) |
| SHA256 | `Get-FileHash` | 与 Astra 报告、台账一致 |

13 个文件字节数（B）：1030-tags-chain-e2e 2315、1030-visit-filename 5533、708-booru-old 4020、25-profile-index 11512、472-coop-waterfall 10851、593-booru-history 8012、119-all-sites 6052、1030-booru-filename 2409、1030-site-naming 2480、1030-yandere-tags-naming 4214、562-gallery-names 1705、1030-y-dedupe-lexical 1078、naming 6722。

补丁未改产品代码：隔离副本 `git diff --name-only` 恰好 13 个文件，全部为测试；共享树未被写入。副本 `src` 与共享树 652 个文件内容逐一相同，说明红绿反映的是当前共享产品基线，而非副本私改。

## 4. 执行方式

- 每个文件独立执行：`node --test --test-concurrency=1 <file>`（整文件，无过滤）。命令、退出码、计数逐文件见 `phase3-classified-filename-baseline-verify/per-file-commands.json`，原始输出见同目录 `per-file/*.log`。
- 相邻保留文件（任务指定的「列举的相邻文件」）：`tests/integration/platform/604-gallery-y-types.test.mjs`、`tests/integration/download/1030-selected-y-tags-chain.test.js`、`tests/integration/library/1030-y-rename-roundtrip.test.js`，原始输出 `batch3-adjacent.log`。
- 旧补丁 4 个冲突文件的现状复跑：`907-deferred-force`、`907-restart-force`、`1066-response-bound-version-race`、`708-preview-overwrite`，原始输出 `per-file/conflict__*.log`。
- 未运行全仓 `node --test`、未构建、未启动服务、未跑生产验收，符合本单范围。

## 5. 逐文件红绿结果（13 个改动文件，整文件）

| # | 文件 | 退出码 | tests | pass | fail | skip | cancel | todo |
|---|---|---|---|---|---|---|---|---|
| 1 | tests/integration/download/1030-tags-chain-e2e.test.js | 1 | 1 | 0 | 1 | 0 | 0 | 0 |
| 2 | tests/integration/download/1030-visit-filename.test.mjs | 1 | 9 | 1 | 8 | 0 | 0 | 0 |
| 3 | tests/integration/download/708-booru-old.test.mjs | 1 | 5 | 4 | 1 | 0 | 0 | 0 |
| 4 | tests/integration/identity/25-profile-index.test.mjs | 1 | 13 | 12 | 1 | 0 | 0 | 0 |
| 5 | tests/integration/identity/472-coop-waterfall.test.mjs | 1 | 14 | 6 | 8 | 0 | 0 | 0 |
| 6 | tests/integration/library/593-booru-history.test.mjs | 1 | 9 | 0 | 9 | 0 | 0 | 0 |
| 7 | tests/integration/platform/119-all-sites.test.mjs | 1 | 4 | 3 | 1 | 0 | 0 | 0 |
| 8 | tests/unit/download/1030-booru-filename.test.mjs | 1 | 27 | 9 | 18 | 0 | 0 | 0 |
| 9 | tests/unit/download/1030-site-naming.test.js | 1 | 2 | 1 | 1 | 0 | 0 | 0 |
| 10 | tests/unit/download/1030-yandere-tags-naming.test.js | 1 | 10 | 7 | 3 | 0 | 0 | 0 |
| 11 | tests/unit/identity/562-gallery-names.test.mjs | 1 | 3 | 1 | 2 | 0 | 0 | 0 |
| 12 | tests/unit/library/1030-y-dedupe-lexical.test.js | 1 | 1 | 0 | 1 | 0 | 0 | 0 |
| 13 | tests/unit/library/naming.test.js | 1 | 7 | 6 | 1 | 0 | 0 | 0 |
| — | 合计（13 文件本体） | — | 105 | 50 | 55 | 0 | 0 | 0 |

相邻保留文件：

| 文件 | 退出码 | tests | pass | fail |
|---|---|---|---|---|
| tests/integration/platform/604-gallery-y-types.test.mjs | 0 | 1 | 1 | 0 |
| tests/integration/download/1030-selected-y-tags-chain.test.js | 0 | 1 | 1 | 0 |
| tests/integration/library/1030-y-rename-roundtrip.test.js | 0 | 1 | 1 | 0 |
| 合计 | — | 3 | 3 | 0 |

旧补丁 4 个冲突文件现状（只复跑现状，不套旧补丁）：

| 文件 | 退出码 | tests | pass | fail |
|---|---|---|---|---|
| tests/integration/b12/907-deferred-force.test.mjs | 0 | 1 | 1 | 0 |
| tests/integration/b12/907-restart-force.test.mjs | 0 | 1 | 1 | 0 |
| tests/integration/download/1066-response-bound-version-race.test.js | 0 | 2 | 2 | 0 |
| tests/integration/download/708-preview-overwrite.test.mjs | 0 | 2 | 2 | 0 |

已保留的绿例（原始输出为准，不代替验收）：旧 gallery 名仅作身份依据（Y/D/G/R34/S 各 1）、旧短前缀 D、UTF-8 240/241 字节边界、708/907/1030 数字档 2/3/4/5（4 例）、472 合作首位个人与纯社团、naming.test 的 566 旧名替换/旋转同步/同名去重、1030-y-rename-roundtrip 的重扫身份保持、604 真实 gallery-dl Y 模板与 tagTypes、119 的真实 gallery-dl Tumblr 用例与绑定菜单、25/562 多词画师与来源优先级。593 九个用例本轮全红，不构成绿证据。


## 6. 红例逐条事实（55/55，actual 取自实际输出）

完整未截断版：`phase3-classified-filename-baseline-verify/red-cases-actual-expected.md`、`failure-actual-expected.json` 与结构化索引 `red-cases.json`（55 条，actual/expected 均取自实际输出，ENOENT 类错误为 `n/a` 并保留错误全文）。下表保留文件:行、预期、实测要点；未做根因判断。

### 1030-tags-chain-e2e（1）

| 位置 | 预期 | 实测 |
|---|---|---|
| 1030-tags-chain-e2e.test.js:10:1 | `画师甲/yande.re 1063243 banana_oekaki blue_archive halo utazumi_sakurako wet 画师甲.png` | `画师甲/yande.re 1063243 画师甲 banana_oekaki blue_archive halo utazumi_sakurako wet.png`（画师固定首位、标签未排序） |

### 1030-visit-filename（8）

| 位置 | 用例 | 预期 | 实测 |
|---|---|---|---|
| :31:5 | Y 有明确分类 gallery=false | `M/yande.re 731 M alpha group series untyped z.png` | `M/yande.re 731 M z alpha halo series group untyped.png` |
| :31:5 | Y 有明确分类 gallery=true | 同上 | `M/yandere_731_hash.png` |
| :31:5 | Y 缺分类 gallery=false | `M/yande.re 731 M alpha group halo series untyped z.png` | `M/yande.re 731 M z alpha halo series group untyped.png` |
| :31:5 | Y 缺分类 gallery=true | 同上 | `M/yandere_731_hash.png` |
| :70:1 | D 原件显隐 | `M/danbooru 731 M alpha series.jpg` | `M/danbooru_731_hash.jpg` |
| :78:3 | G 真实适配器 | `M/gelbooru 731 M alpha series.jpg` | `M/gelbooru_731_hash.jpg` |
| :78:3 | R34 真实适配器 | `M/rule34 731 M alpha series.jpg` | `M/rule34_731_hash.jpg` |
| :78:3 | S 真实适配器 | `M/sakugabooru 731 M alpha series.jpg` | `M/sakugabooru_731_hash.jpg` |

绿：`604/71 D 抓取和持久化仍含 general 与 meta 原词`（1 例），说明 D 的完整标签抓取/存储未被破坏。

### 708-booru-old（1 红 / 4 绿）

| 位置 | 用例 | 预期 | 实测 |
|---|---|---|---|
| :23:3 | tier=null old 原位覆盖 | `M/old/yande.re 731 A M series.jpg` | `M/yande.re 731 A M series--dup-1.jpg`（离开 old 并去重） |

绿：tier=2/3/4/5 四例（数字档移动、唯一图片与配套、零取源零传输）。

### 25-profile-index（1 红 / 12 绿）

| 位置 | 预期 | 实测 |
|---|---|---|
| :11:1 | `yande.re 7 New__Artist cat.png` | `yande.re 7 New_ Artist cat.png`（标准名内空格未转下划线） |

### 472-coop-waterfall（8 红 / 6 绿）

| 位置 | 用例 | 预期 | 实测 |
|---|---|---|---|
| :78:3 ×5 | D artist-only，tier=null/2/3/4/5 | `danbooru 621 amber_studio meion.jpg` | `D_621 meion.jpg` |
| :99:3 | meion existing=false | `meion/yande.re 621 amber_studio meion.jpg` | `meion/yande.re 621 meion amber_studio.jpg` |
| :99:3 | meion existing=true | 同上 | 同上 |
| :99:3 | amber_studio existing=true artistTag=false | `amber_studio/yande.re 621 amber_studio.jpg` | `amber_studio/yande.re 621 amber_studio meion.jpg`（隐藏 general 未从名中去除） |

绿：合作首位个人、纯社团归属、参与卡/独立建画师、存量社团与无 PID 作品等 6 例。

### 593-booru-history（9 红 / 0 绿）

| 位置 | 用例 | 预期 | 实测 |
|---|---|---|---|
| :53:3 ×5 | Y/D/G/R34/S 历史 gallery 图，目录名不变 | 迁移到 `M/old/<prefix> 731 M alpha z.png` | ENOENT：新名文件不存在（五个站点各自临时目录） |
| :85:1 | 无分类历史 Y 标签全保留 + 路径失败回滚重试 | 重试后 `M/3/yande.re 731 M halo stage-2 z.png` | ENOENT：新名文件不存在 |
| :106:1 | 同号异内容改名碰撞 | `renameArtistFolder(...).ok === true` | `false`（114 行；后续文件名断言未执行） |
| :132:1 | 无分类旧 Y 在原目录排序 | `M/yande.re 731 M artist_revision halo z.png` | ENOENT：新名文件不存在 |
| :143:1 | 跨站同号无版本行重扫 | `unattributed` 为 `[]` | 仍为 `['D/danbooru 731 A D.png','G/gelbooru 731 A G.png','R34/rule34 731 A R34.png','S/sakugabooru 731 A S.png']` |

### 119-all-sites（1 红 / 3 绿）

| 位置 | 预期 | 实测 |
|---|---|---|
| :43:1 | `A_B/yande.re 42 A_B.jpg` | `A_B/yandere_42_hash.jpg`（galleryName 直通） |

绿：绑定菜单/角标/目录选举、835 Moebooru 绑定与按标签抓取、真实 gallery-dl Tumblr 字段。604-gallery-y-types 相邻复跑 1/1 绿（真实 gallery-dl Y 全分类与 tagTypes）。

### 1030-booru-filename（18 红 / 9 绿）

- :16:5 ×10：Y/D/G/R34/S × gallery=true/false 的“未分类全留、合法字符与排序”。gallery=true 实测为 `<site>_731_<hash>.png`；gallery=false 为 `yande.re 731 artist_name z-2 series (ver.2) a+b.png`、`D_731 artist_name.png` 或 `null`。预期形如 `yande.re 731 a+b artist_name series_(ver.2) z-2.png`。
- :25:3 ×5：新名独立解析，预期 `{source, sourcePid:'731', pageIndex:null}`；D/G/R34/S 实测 `null`（Y 该例绿）。
- :34:3 ×3：旧短前缀 G/S/R34 解析，实测 `null`（D 绿）。
- :51:1：首个标签本身超限，预期丢弃该标签得 `yande.re 731.png`；实测 `yande.re 731 <80 个画> .png`，UTF-8 257 B，超过 240 B。

绿：Y 新名独立解析、五站旧 gallery 名仅作身份依据（5 例）、旧短前缀 D、UTF-8 240/241 字节边界。

### 1030-site-naming（1 红 / 1 绿）

| 位置 | 预期 | 实测 |
|---|---|---|
| :8:1 | `danbooru 810003 画师甲.jpg` | `D_810003 画师甲.jpg` |

### 1030-yandere-tags-naming（3 红 / 7 绿）

| 位置 | 预期 | 实测 |
|---|---|---|
| :26:1 | `yande.re 1063243 blue_archive x.png` | `yande.re 1063243 x blue_archive.png` |
| :33:1 | `danbooru 12195340 bakoko.png` | `D_12195340 bakoko.png` |
| :75:1 | `yande.re 1063243 blue_archive halo 标准名.png` | `yande.re 1063243 标准名 blue_archive halo.png` |

### 562-gallery-names（2 红 / 1 绿）

| 位置 | 预期 | 实测 |
|---|---|---|
| :6:1 | `Y artist/yande.re 7 Y_artist cat.png` | `Y artist/yande.re 7 Y artist cat.png` |
| :23:1 | 90 个 tag 后仍为 `... tag_N 猫.png` 且 ≤240 B | `yande.re 77 猫 tag_0 ... tag_32.png`（238 字符/240 B，顺序错） |

### 1030-y-dedupe-lexical（1 红）

`:7:1` 预期 `yande.re 911 New scene.png`，实测 `yande.re 911 scene New.png`。

### naming（1 红 / 6 绿）

`:100:1` 预期 `yande.re 1063243 blue_archive halo 标准名.png`，实测 `yande.re 1063243 标准名 blue_archive halo.png`。

## 7. 测试预期与新裁决的核对

按第三阶段最新命名裁决（站点名 + 作品 ID + 单空格 + 可见标签字典序、画师参与排序、标签内部空格按历史/原件用下划线、240 字节按整标签删减、隐藏标签不入名、历史名迁移、old 直接重下不移动、数字档移动、旧名可解析）逐个核对测试预期。除 §7.1 一项外，13 个文件中的断言均能从该裁决推出，且实测差异全部落在产品旧命名行为上。

### 7.1 1 项冲突，需用户裁决（未改测试）

`tests/integration/library/593-booru-history.test.mjs:125`（同号异内容改名碰撞）期望：

```
^yande\.re 731 alpha Z(?:--dup-\d+)?\.png$
```

该用例两个旧文件名为 `yande.re 731 Old alpha` 与 `yande.re 731 Alias alpha`：`Old`/`Alias` 是旧画师名，`alpha` 是普通标签；改名把旧别名收敛为新标准名 `Z`，参与排序的可见标签为 `Z`、`alpha`。**严格 Ordinal（按码点）字典序**下：

```text
node: ['alpha','Z'].sort() => "Z alpha"
```

`Z`（U+005A）码点小于 `a`，所以应排在 `alpha` 之前，即 `yande.re 731 Z alpha.png`（或后续 `--dup-N` 变体）。测试的 `alpha Z` 只在**不区分大小写的 locale 顺序**（或「标准名固定追加末尾」的旧行为）下成立，与裁决所依据的「严格字典序（Ordinal）」方向相反。该例本轮在 `result.ok === true` 处即失败（实测 `false`，见 §6 的 `:106:1`），未走到文件名正则，因此该冲突目前是潜伏的；即使产品完成迁移实现，该断言仍会与 Ordinal 裁决冲突。

处置：按事实列出，未修改测试；是否将 593:125 的预期改为 `Z alpha`（Ordinal）或重新裁定排序为 locale，需用户本人裁决，并明确授权 Astra 在获准测试范围修正后由 Group 独立复跑。本报告不代替裁决，也不把该项红直接归为产品缺陷。

### 7.2 与裁决一致、非冲突的示例

- `25-profile-index.test.mjs:16` 期望 `yande.re 7 New__Artist cat.png`：标准名 `New/ Artist` 中的 `/` 与空格都应转为 `_`（得 `New__Artist`），且画师名作为标签参与拼接，与裁决「标签内部空格用下划线、画师不固定首位」一致；实测 `New_ Artist` 是产品把 `/` 转 `_` 后未再处理空格，属产品旧行为，非测试预期冲突。
- `562-gallery-names.test.mjs:14` 期望目录 `Y artist/` 下 `yande.re 7 Y_artist cat.png`：`Y_artist` 是画师标签 `Y artist` 经裁决的「内部空格转下划线」派生名，参与排序后位于 `cat` 之前，与裁决一致；实测 `Y artist cat.png` 说明产品未做该派生，属产品缺口。
- `593:68` 五站历史迁移期望 `<prefix> 731 M alpha z.png`、`593:100` 期望 `yande.re 731 M halo stage-2 z.png`：在各自分类删除后对剩余可见标签做 Ordinal 排序，与裁决一致（实测 ENOENT 是因为产品未迁移）。
- `1030-booru-filename.test.mjs:14` 期望 `yande.re 731 a+b artist_name series_(ver.2) z-2.png`：四个可见标签 `z-2`、`series (ver.2)`、`artist_name`、`a+b` 在 Ordinal 下为 `a+b` < `artist_name` < `series (ver.2)` < `z-2`，与裁决一致。
- `708-booru-old.test.mjs:23` 期望 `M/old/yande.re 731 A M series.jpg`：直接下载覆盖原图、tier=null 留在 old，与「old 直接下载重下不移动」一致。

## 8. 补丁质量与风险

- **范围**：13 个 `diff --git` 路径全部位于 `tests/`，无 `src/`、配置、构建物、真实图库/生产数据。补丁新增行无 `extends`（0 处）、无 `jfif`（0 处），未新增非类 Yande 命名规则或真实站点访问。
- **空白**：`git -c core.autocrlf=false diff --check -- tests` 退出 2，恰 3 处行尾 CR（行尾空白来自补丁内的 CRLF 行）：

| 文件 | 行 | 说明 |
|---|---|---|
| `tests/integration/library/593-booru-history.test.mjs` | 130 | `+});` 行尾 CR |
| `tests/integration/library/593-booru-history.test.mjs` | 162 | `+});` 行尾 CR |
| `tests/unit/download/1030-booru-filename.test.mjs` | 55 | `+});` 行尾 CR |

对应副本文件中这 3 行为 CRLF，其余为 LF。`git apply --check --whitespace=error-all` 退出 128。该空白不影响 Node 执行与 20KB 判定，但阶段启用提交前必须由测试作者在获准范围内消除（属测试侧卫生，不属产品整改），并重新执行 `git diff --check`。
- **结构风险**：补丁仅测试/夹具，不改产品，因此本轮红绿不能证明产品功能；55 条红例是测试在**当前共享产品基线**下的真实失败，不能视为「测试不可用」，除非存在环境/夹具缺陷——本轮未发现此类缺陷。
- **调用面**：新增测试直接调用 `downloadFileName`（`src/server/download/naming.js`）、`downloadPlanOf`（`src/server/download/service.js`）、`parseFileWork`（`src/server/library/naming.js`）、`replaceArtistName`（`src/server/library/naming.js`）、`renameArtistFolder`（`src/server/library/renamer.js`）及真实 gallery-dl 适配器，均为现有公开函数，未深引用内部实现字段。副本 `src` 与共享树逐文件内容一致，说明未通过改产品制造绿态。
- **20KB**：13 文件最大 11512 B（`25-profile-index.test.mjs`）；副本 tests 目录全部 1351 文件最大 19926 B，无 >20000 B（`20kb-scan.txt`），未触及 `LIMIT=20000`。

## 9. 归档与启用顺序

### 9.1 归档路径与哈希

| 对象 | 路径 | SHA256 / 尺寸 |
|---|---|---|
| 本阶段新增量（待第三阶段启用） | `artifacts/B03/circle-y123-20261218/phase3-classified-filename-astra-tests.patch` | `CF8D490A6750340BE3DA09616206D59BB1A40ED55491901FDCC9CC9B58769DDA` / 36732 B / 13 文件 +428/-28 |
| Astra 交付报告 | `artifacts/B03/circle-y123-20261218/report-astra-phase3-classified-filename-baseline.md` | 6616 B |
| 本独立验证报告 | `artifacts/B03/circle-y123-20261218/report-group-phase3-classified-filename-baseline-verify.md` | 本报告 |
| 证据目录 | `artifacts/B03/circle-y123-20261218/phase3-classified-filename-baseline-verify/` | 见 §2 与下文 |
| 旧第三阶段下载基准补丁（仅作已归档依赖） | `artifacts/B03/circle-y123-20261218/phase3-download-baseline-tests.patch` | `9A89B163D5324DAD98C4E8924FFD055A78AA8711B88817B76AF48C31A7E81C53` / 54315 B / 17 文件（其中 6 个 `new file mode`） |

新增补丁与旧下载补丁的路径交集为 0：`Compare-Object` 两补丁 `diff --git` 文件列表交集计数 0。新补丁**不依赖**旧补丁，无直接套旧冲突。

### 9.2 启用顺序（第三阶段正式启用时执行）

1. **先应用本新增量**：在目标工作树（或隔离副本）执行 `git apply --check artifacts/B03/circle-y123-20261218/phase3-classified-filename-astra-tests.patch`，退出 0 后再应用；应用后逐项核 13 文件、SHA256 不变。
2. **消解 §7.1 与 §8 空白**：在测试作者获准范围内处理 593:125 排序冲突（等用户裁决后）和 3 处行尾 CR，重跑 `git diff --check`，空白归零。
3. **再按序合入旧下载基准补丁的 13 个非冲突文件**：
   - 旧补丁整包在当前基线 `git apply --check` 退出 1，恰 4 处冲突（见 §9.3）。
   - 使用 `git apply --check --exclude=<4 个冲突文件> <旧补丁>` 已退出 0；启用时同样用这 4 个 `--exclude` 合并其余 13 个文件。
   - 旧补丁含 6 个 `new file mode` 文件，当前在副本与共享树都不存在：`tests/integration/download/708-force-overwrite-root.test.mjs`、`tests/integration/download/708-local-placement-move.test.mjs`、`tests/integration/download/708-local-placement-rollback.test.mjs`、`tests/unit/download/1031-single-task-stop.test.js`、`tests/unit/download/1031-stop-button-ui.test.mjs`、`tests/unit/download/708-card-file.test.mjs`。启用时须按当时**实际基线重建**（确认入口、命名、夹具与现行裁决一致），不能凭旧补丁内容直接当作通过。
4. **旧补丁命名预期核对**：`708-force-overwrite-root` 第 181 行（补丁绝对行）新下载预期为 `画师甲/yande.re 907 画师甲 tag.jpg`（画师固定首位），与「画师参与排序」不符；Ordinal 下 `tag`（t=U+0074）先于 `画师甲`（画=U+753B），启用时应改为 `画师甲/yande.re 907 tag 画师甲.jpg`。第 81 行原位覆盖、第 202/332 行 `FILE_NAME`、`local-placement-move/rollback` 中的旧名是**输入夹具**，保持旧名覆盖与移动场景不变。
5. **复跑启用后基线**：先 13 个本增量文件（整文件 `node --test --test-concurrency=1 <file>`），再旧补丁 13 个非冲突文件与 4 个保留冲突文件，记录实际红/绿/skip 与退出码；当前 4 个冲突文件现状复跑全绿（1/1、1/1、2/2、2/2），仅证明**现状**，不代表旧补丁可整体套入。
6. **历史迁移入口**：产品现无独立「历史文件名批量迁移」入口。历史改名只经 `library/renamer.js:127` 的 `renameArtistFolder` 与启动后台改名链（`src/server/wiring/artist-rename.js:227` 的 `renameArtistFolderWithIdentity`，由 `artist-rename-startup.js` / `startup-jobs.js` 装配），HTTP 侧只经 `src/server/http/routes.js:112` 的 `renameArtistFolderOnce`。测试通过 `scanner.scan` + `renameArtistFolder` + 真实 SQLite 触发器取证。若未来新增独立迁移入口/启动时机，启用时须对**实际入口**新增用例并复验，本报告当前无法为不存在的入口提供证据（见 §10 缺测）。

### 9.3 旧补丁 4 处冲突的核对方法

- 命令与原始输出：`phase3-classified-filename-baseline-verify/old-patch-conflicts.log`。
- 冲突文件与补丁失败位置：

| 文件 | 失败位置 |
|---|---|
| `tests/integration/b12/907-deferred-force.test.mjs` | `patch failed: ...:30` |
| `tests/integration/b12/907-restart-force.test.mjs` | `patch failed: ...:31` |
| `tests/integration/download/1066-response-bound-version-race.test.js` | `patch failed: ...:30` |
| `tests/integration/download/708-preview-overwrite.test.mjs` | `patch failed: ...:2` |

- 冲突原因（Astra 报告与实测现状）：`907` 两个文件唯一的补行 `upsertFolder` 在两文件均已存在，应保留现行自动跳过与强制恢复断言，不可整包反向应用；`1066` 已改成取源等待期间并行落旧版，旧补丁改 force 会换掉竞态场景；`708-preview-overwrite` 现行已有重复点击、配套、路径与客户端伪造路径保护，保留现行用例。
- 核对方法：启用前以 `git apply --check --exclude=<4 文件>` 验证其余 13 文件可合入；对 4 个冲突文件逐一 `git apply --reverse --check --include=<文件>`：本轮 `907-deferred-force` 反向退出 0（补丁 hunk 已在现行文件内），其余 3 个反向退出 1（现行文件也不同于补丁删除后的形态）。因此不得用「反向可应用」判断整包可回退，应保持现行文件不动、按现行断言复跑。原始输出见 `old-patch-reverse-check.log`。

## 10. 缺测、WARNING 与边界

**缺测 / 待补**

- **历史迁移独立入口缺测**：产品无独立历史名批量迁移入口（§9.2-6）。现有 593 用例覆盖经 `renameArtistFolder` 的单画师迁移、回滚、重试、重扫、无重图与无误归属，但未覆盖一个尚未存在的批量入口；未来新增时必须补测。
- **全量 Node 回归未跑**：本单只跑 13 个改动文件、3 个相邻文件与 4 个旧补丁冲突文件，未跑全仓 `node --test`、`tools/verify-batch-plan.mjs` 等门禁（属后续独立门禁单范围）。
- **真实生产/真实图库未跑**：未启动生产服务、未读 `D:\1an` 真实图片、未接触生产数据/凭据，未做构建、浏览器与实机验收（属构建实机合并单范围）。
- **版本竞态与浏览器**：本轮未跑 Playwright/浏览器用例，13 文件中无浏览器用例；第三阶段 UI 与实机验收仍须按 AGENTS.md §7 的构建与实机合并单执行。

**WARNING**

- `593-booru-history.test.mjs:125` 的 `alpha Z` 与 Ordinal 裁决方向相反（§7.1），需用户裁决并授权 Astra 修正；未修正前，该文件不能作为该用例的绿证据。
- 补丁 3 处行尾 CR（§8）在阶段启用提交前须由测试作者在获准范围处理。
- 旧下载补丁整包不可用，仅可排除 4 个冲突文件合入其余 13 个，且其中 6 个 `new file mode` 文件当前缺失须按实际基线重建（§9.2、§9.3）。
- 55 条红例是当前产品仍为旧命名的真实结果，不能以「测试未跑」或「环境问题」归因；本轮已逐条留存 actual/expected，红因方向一致且与产品旧行为吻合。

**边界声明**

- 未编写/修改任何测试、夹具或产品代码；未定位或整改产品根因；未递归派单；未应用共享树、未提交、未构建、未启动服务、未跑生产或全仓验收。
- 报告与证据仅覆盖 BATCH=B03 的第三阶段命名测试独立红绿验证；原始 G 义务、历史 536 项与 19 项追补不属本单验收范围，历史 PASS 不证明本轮裁决已通过。
- 后续若需 Astra 修正测试（尤其 §7.1），须用户明确授权后按消耗额度链续接同一 Astra 会话，先交付测试修正、Group 独立红态，再做产品整改。

**证据文件清单（`phase3-classified-filename-baseline-verify/`）**

`fingerprint.json`、`patch-checks.txt`、`per-file-summary.csv`、`per-file-commands.json`、`batch1-new-files.log`、`batch1-failures-detail.txt`、`batch1-failure-digest.txt`、`batch2-modified-files.log`、`batch2-failures-detail.txt`、`batch2b-env-repaired.log`、`batch3-adjacent.log`、`failure-actual-expected.json`、`red-cases.json`、`red-cases-actual-expected.md`、`old-patch-inventory.txt`、`old-patch-conflicts.log`、`old-patch-reverse-check.log`、`src-equality.txt`、`whitespace-check.log`、`20kb-scan.txt`、`per-file/*.log`（含 4 个 `conflict__*.log`）、`scope-status.txt`。所有哈希与命令输出均在本目录，报告未引用目录外新证据。