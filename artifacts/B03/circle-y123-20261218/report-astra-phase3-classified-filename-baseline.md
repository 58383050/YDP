# 第三阶段类 Yande 命名测试准备｜消耗额度链

仅预编写，未运行测试、构建、门禁或服务，未整改产品。未读真实图库、生产数据或凭据。共享树仅交付本报告与同目录 phase3-classified-filename-astra-tests.patch。由主控另派 Group 独立核验。

## 基线与启用

2026-12-19，main 7562eb7 加当时未提交改动（特别是 472 合作归属、907、1066、708）。D:\tmp\r275-phase3-classified-filename-astra-20261219 为独立副本，已含本次测试，未套旧归档。仅复制源码、测试代码、SQL 及包清单，未复制 node_modules、运行配置或 dist。副本 Git 索引只为生成差异记录本轮测试基线，不代表完整 Git 历史。

补丁为仓库相对路径，13 个测试文件，+428/-28。SHA256 CF8D490A6750340BE3DA09616206D59BB1A40ED55491901FDCC9CC9B58769DDA。共享树 git apply --check 与隔离副本 git -c core.autocrlf=false apply --reverse --check 均退出 0。仅核可应用性，未应用到共享树。

本增量无旧补丁依赖。新副本先核 git apply --check 再应用本增量，本次副本直接复核。阶段启用时再按实际差异合入 phase3-download-baseline-tests.patch。旧补丁整包在隔离副本有四处冲突，排除下列四文件后其余 13 文件 --check 退出 0，未实际套用。

- 907-deferred-force、907-restart-force 的唯一补行 upsertFolder 在两文件均已存在，保留现有自动跳过和强制恢复断言。不可整包反向应用。
- 1066-response-bound-version-race 已改成取源等待期间并行落旧版，旧补丁改 force 会换掉竞态场景。708-preview-overwrite 当前已有重复点击、配套、路径与客户端伪造路径保护，保留现行用例。
- 旧档 708-force-overwrite-root 第 181 行新下载预期启用时应改为「画师甲/yande.re 907 tag 画师甲.jpg」。第 81 行原位覆盖、local-placement-move/rollback 中的旧名是输入，保持旧名覆盖和移动场景。复用旧档根目录、重复副本、目标占用、包冲突、DB 失败等用例。旧报告把 old 直接下载误当作已覆盖，已单独补两种操作。

## 规则、调用面和用例

依据维护台账 03-04 和第三阶段最新裁决、RULE_LEDGER.csv 的 71/G-CAND-77、1030/G02、566/GM-007、593/GM-293。保留选源和标准名职责，按最新裁决替换正式名文法。历史 7076 个 Y 名中 6767 个字典序（95.63%）仅引用 report-group-phase3-classified-filename-research.md。0.39.2 原件 473、2787 对应下划线和单空格，14374–14403、15058、15372 证实 D 仅单列 artist/copyright/character，meta 落入 general，故保留原词入库、从文件名去除。未知分类不猜。

新增四文件，按参数展开静态计 50 例。

- unit/download/1030-booru-filename（27）核五站含和不含 galleryName、标签排序、合法符号、无 hash、扩展名、旧 gallery 与短前缀、新名身份、240/241 UTF-8 字节和超长首标签。download/naming.js:10 先返回 gallery 模板，library/naming.js:32–40 只限制后续标签，:78–119 不能统一解析新站名。
- integration/download/1030-visit-filename（9，71/604/1030）核选中 Y 响应与旧卡片冲突、部分和全部未知、D/G/R34/S 适配器合成响应、完整元数据和任务路径。download/card-resolver.js:110–129、188–190 和 service.js:18–31、151–159 只传标签数组，galleryName 还会把目录名当作画师名。D 适配器 danbooru.js:29–30 已把 meta 归入 general。
- integration/library/593-booru-history（9，565/566/593/726/1030）核五站旧图与版本、同名目录、无分类保留、跨站同号无版本匹配、路径事务失败回滚与调度重试、异内容碰撞、mpkg/rot、重复重扫和无关文件。library/renamer.js:48 在目录不变时返回，naming.js:200 跳过 gallery，package-link.js:75 仅改顶层包名。通过现有 scanner.scan、renameArtistFolder 和真实 SQLite 触发器取证。未指定未来迁移接口或启动时机，若新增独立迁移入口，启用时还须对实际入口复验。
- integration/download/708-booru-old（5，708/907/1030）核直接强制按 90° 原位覆盖，四档重复点击零取源、零传输、唯一图片与配套、版本及路径。card-resolver.js:146–147、181–184 强制覆盖取路径也调用 placeLocal，local-placement.js:54 无档位时目标为根目录，存在提前移出 old 的风险。

调整九文件。unit/download 下 1030-site-naming、1030-yandere-tags-naming 和 integration/download/1030-tags-chain-e2e 核 D 前缀、非法字符、排序，纠正 Y 用例原 P 页夹具。unit/library 下 naming、1030-y-dedupe-lexical 保留别名、合法 -N、无匹配与重复改名负例。unit/identity/562-gallery-names 和 integration/identity/25-profile-index 保留长列表画师、标准名优先、多词及设备名。integration/identity/472-coop-waterfall 保留首位个人、纯社团、目录及重复下载断言，补 D 文件名。integration/platform/119-all-sites 仅更改正式 Y 输出，保留 P、Tumblr 与 gallery 原模板解析。以上文件均为 .test.js 或 .test.mjs，精确路径见补丁。

## Group 待执行（PowerShell，Node ≥24）

```powershell
Set-Location 'D:\tmp\r275-phase3-classified-filename-astra-20261219'
$env:R275_DATA_DIR = Join-Path $PWD 'isolated-data'
$env:R275_PORT = '15379'
npm ci --ignore-scripts --no-audit --no-fund
$files = git -c core.autocrlf=false diff --name-only -- tests
node --test --test-concurrency=1 --test-name-pattern='^(71/|604|rename followed|1030|708/907/1030|565/|566/|593/|472|473|479|562|592 clean)' $files tests/integration/download/1030-selected-y-tags-chain.test.js tests/integration/library/1030-y-rename-roundtrip.test.js tests/integration/platform/604-gallery-y-types.test.mjs
```

四个新增文件也可独立执行 `node --test --test-concurrency=1 tests/unit/download/1030-booru-filename.test.mjs tests/integration/download/1030-visit-filename.test.mjs tests/integration/download/708-booru-old.test.mjs tests/integration/library/593-booru-history.test.mjs`。119 的 Python 原模板用例和 604 需已安装 gallery-dl。Group 分开记录环境、断言与产品失败。未新增 jfif、非类 Y 命名规则或真实站点访问。超长画师单独已超预算时按整标签删去，正常可容纳时保留画师。旧图只有 hash 且完全没有标签证据时不推断原标签，本组五站历史样本均有同站版本和元数据。尚无红绿、整库迁移、重启恢复或发布结论。
