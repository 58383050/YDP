# B05 施工 · M1 报告（读模型与排序筛选，服务端）

判据 = 项目最高要求（五项原文照抄，缺一不可）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**（原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4）。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行，**不作为单批收口条件**。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（`.git/hooks/pre-commit` `LIMIT=20000`，凡 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 超限即拒绝提交）。超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，对上层已保证的不变量不重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

末行：`EXEC_M1: PASS`（自证见 §6；五项同时成立）。

---

## ① 本 M 范围与 seq 清单

- 范围＝方案 §9 M1 行（`construction-plan.md:526`（M1 行））：39 条 seq——4、640—674、1034、1069、1073。
- 交付面：`server/waterfall/` 9 文件（方案 §3.1/§14.2 预拆清单）＋016 迁移＋`/api/waterfall*` 端点＋
  `ui-prefs` 白名单增量＋排序/筛选/分页/冻结纯函数＋`posted_at` 采集增量。
- 技术出口（§9 M1 行）：排序链（GATES→REPO→VIEW）unit+integration 绿 ✔；两谓词/40 张/越界归末页/
  冻结刷新/位置锚点用例绿 ✔；四校验器 PASS ✔；size count=0 ✔。

## ② E01 seq 对照表（39 条逐条）

| seq | 承载点（文件:符号） | 用例名 / 命令 | M1 结论 |
|---:|---|---|---|
| 4 | `waterfall/filter.js#applyBlacklist`＋`waterfall/prefs.js#importBlacklist/exportBlacklist/validatePrefValue`＋`crawl/task-routes.js` 白名单增键 | `T/U filter::'4 黑名单只隐藏不删数据'`；`T/I view::'4 黑名单经 ui_pref 生效（不删数据）'`；`T/I prefs-restart::'651 位置锚点'`（导入/导出纯函数断言） | 服务端段已落地有证据；`WW/BL` 名单 UI 与 e2e `blacklist.spec.js::'4 复制导入导出'` 随 §9 M2（同批次后继里程碑，次落点） |
| 640 | 入口①既有 `identity/repository.js:241-248#ensureArtistFromFolder`（内含 `setSelection`）；入口② `identity/binding.js:204-206`（本批增 `repo.setSelection(artistId, true)` 一行） | `T/I view::'640 首次收录默认勾选'`（ensureArtistFromFolder 真链）；`T/I binding::'640 否认后独立建档默认勾选'` | 已实现（两入口各一断言；不新建表/写者/不改 B03 判定） |
| 641 | `waterfall/filter.js#excludeDownloaded / onlyUndownloaded` | `T/U filter::'641 两谓词互不等价'` | 已实现（两谓词独立、语义分别断言；与 DPY 边界的映射不预置，§18-1） |
| 642 | `platform/adapters/yandere.js:22#toPostedAtMs`（B05-N7 定名）＋`yandere.js/danbooru.js` 输出键＋`works/backfill.js` 透传＋`works/admission.js#insertWorkSource`（唯一写库点扩列）＋`016_waterfall_meta.sql`＋`waterfall/sort-key.js#postedAtOf` | `T/U sort-key::'642 上传日期非created_at'`；`T/I view::'642 posted_at 写入链'`（假站点真 HTTP 走 adapter→recordFetcher→backfill→admission 生产构造链） | Y/D 已实现（写入链闭环）；P 侧**待依赖 @B02（604/609）**，见 §5-1（r2 整改改判，原「偏差」定性作废） |
| 643 | `waterfall/sort-key.js#displaySourceOf`（消费 `platform/priority.js#pick`） | `T/I sort-key::'643 展示来源PYD（含 B05-R6）'` | image 维已实现；名称/标签维解析器消费随 M2 卡片名称/标签展示面（§9 次落点，B05-R6 用例内登记） |
| 644 | `EV/receipts.md`（登记，不建代码） | `evidence/receipts.md` §seq 644 | 已登记（无新排序机制；GM-020 异常路径=比较器确定性排尾） |
| 645 | `waterfall/filter.js#DELETED_LABEL/isDeleted/deletedLabelOf`＋repository 装配 `present` | `T/I view::'645 已删除态'`；`T/U filter::'645 已删除态可辨识标签'` | 服务端段已实现（不丢历史、可辨识状态的数据前提）；角标渲染随 M2 `WW/WC` |
| 646 | `waterfall/repository.js#cardOf`（distinct page_key 一页一卡） | `T/I view::'646 同PID各页独立卡片'` | 已实现（各页独立下载事实） |
| 647 | `waterfall/sort-key.js#pageRank`（前半）；簇优先落点＝M5 `SIM/CLUS:clusterPriority` | `T/U sort-key::'647 p0p1连续与簇优先'`（前半） | p0/p1 连续已实现；簇优先随 M5（§9 次落点） |
| 648 | `waterfall/prefs.js` 键表/校验＋`crawl/task-routes.js` PUT 按键分派 | `T/I prefs-restart::'648 重启恢复筛选模式与白名单按键值校验'` | 已实现（重启后上次明确生效值原样回来；模式→谓词映射不预置，§18-1） |
| 649 | `waterfall/repository.js#listCards`（只读 `artist_selection`） | `T/I view::'649 勾选名单持久'` | 已实现（消费不复制） |
| 650 | `waterfall/snapshot.js#anchorByCurrent` | `T/I view::'650 后台更新保位'` | 已实现（锚点归属页如实回报；不在视图内→null 明确反馈） |
| 651 | `waterfall/prefs.js#WATERFALL_ANCHOR`＋`validatePrefValue` | `T/I prefs-restart::'651 位置锚点'` | 服务端段已实现（锚点键持久＋校验）；e2e `waterfall.spec.js::'651 重启回到上次附近'` 随 M2 |
| 652 | 前提＝M1 分页/冻结契约（`paging.js`/`snapshot.js`） | 服务端前提用例绿（112/113/114/115） | 角标 UI 落点 `WW/WC` 随 M2（同批次次落点）；服务端契约已定型 |
| 653 | 前提＝`waterfall/prefs.js#WATERFALL_STRICT`（648） | 随 648 用例 | 切换回顶 UI 落点 `WW/VFC`+`WW/WP` 随 M2/M3 |
| 654 | 前提＝`identity` 既有 selection 端点（B03，未改） | 随 649 用例 | 改勾选回顶 UI 随 M2 |
| 655 | 前提＝repository 装配 `resolution`（不伪造比例） | 随 646 用例 | 封面无模糊 0 命中 e2e 随 M2 `WW/WC` |
| 656 | 前提＝`work_version.resolution` 事实装配（646） | 随 646 用例 | 比例跨度计算落点 `WW/LAYOUT` 随 M2 |
| 657 | EV（负向枚举，e2e 面） | 前提用例（646） | 「新版本」标志 e2e 0 命中随 M2 |
| 658 | EV（负向枚举，e2e 面） | 前提＝既有导航未改 | ID 检索入口 e2e 0 命中随 M2 |
| 659 | `waterfall/sort-key.js#compareWorks`（无置顶分支） | `T/U sort-key::'659 补扫不置顶'` | 已实现 |
| 660 | 前提＝B03 画师列表排序未改（0 命中前提） | `T/I view::'649'`（侧栏数据面未动） | e2e `panel-list.spec.js::'660 画师列表序不变'` 随 M2 |
| 661 | 前提＝M1 启动加载契约（GET /api/waterfall 非阻塞、冻结视图快返） | `T/I routes::'M1 端点…'` | 「全部加载完才能打开」阻塞 e2e 0 命中随 M2 |
| 662 | 前提＝B03 既有多选未改 | 随 649 用例 | e2e 随 M2 |
| 663 | 前提＝M1 不触碰前端滚动（无服务端滚动代码＝缺席前提） | — | F5 恢复 e2e 随 M2 |
| 664 | 前提＝M1 分页契约（前端只渲染可见附近消费 items） | 随 112/114 用例 | 虚拟窗口落点 `WW/WM` 随 M2 |
| 665 | EV（负向枚举，e2e 面） | — | 年月跳转 0 命中 e2e 随 M3（topbar 面） |
| 666 | `waterfall/sort-key.js#compareWorks` | `T/U sort-key::'666 平台内ID序与PYD并列'` | 已实现 |
| 667 | `waterfall/sort-key.js#compareWorks`＋`waterfall/view.js#sortedCards`＋`repository.js#listReleased`（GATES→REPO→VIEW） | `T/U sort-key::'667 全局旧到新PYD稳定ID'`；`T/I view::'667 生产调用链'` | 已实现（全局排序唯一权威） |
| 668 | 前提＝卡片事实含 sources（展示位数据） | 随 643 用例 | 来源/ID 展示与无额外角标 e2e 随 M2 `WW/WC` |
| 669 | 前提＝B03 画师搜索未改 | 随 649 用例 | e2e 随 M2 |
| 670 | EV（负向枚举，e2e 面）；`filter.js#applyBlacklist` 是隐藏非正向筛选 | `T/U filter::'4'`＋`T/I view::'4'` | 标签筛选 0 命中 e2e 随 M2 |
| 671 | EV（负向枚举，e2e 面）；sort-key 混合展示（无平台过滤分支＝缺席前提） | 随 667 用例 | 平台单筛 0 命中 e2e 随 M2 |
| 672 | `waterfall/snapshot.js#anchorByCurrent`（前半） | `T/I view::'672 普通批次更新保位（整轮重排例外随 688/M5）'` | 普通批次保位已实现；GM-319 整轮重排例外随 M5 688 |
| 673 | 跟随 646/647 | 随 646/647 证据 | 已跟随（不重写、不双计） |
| 674 | `waterfall/sort-key.js#compareWorks`（无置顶分支；DPY 职责分离） | `T/U sort-key::'674 不置顶'` | 已实现（B04 636—639 的依赖点即本行，B04 收口后由 B04 改判，本批不代改） |
| 1034 | 跟随 646/647/673＋登记 | `evidence/receipts.md` §seq 1034 | 已跟随＋登记核对成立（保存图片≠瀑布流新增作品） |
| 1069 | 跟随 674/659（汇总） | 随 `T/U sort-key::'659'/'674'` | 已跟随 |
| 1073 | 跟随 648/651/650/672/664/683 | 随 648/651/650/672 的 M1 证据；664/683 随 M2/M5 | 已跟随（M1 段证据齐） |

注：652—665、668—671 等 seq 的 §7 主落点为前端文件（`WW/*`）或 e2e 负向枚举，不在 M1 交付面
（方案 §9 M1 产物为服务端 9 文件＋迁移＋端点＋白名单＋纯函数＋posted_at 增量；M1 出口 gate 只列
服务端用例）；其服务端前提契约（排序/筛选/分页/冻结/锚点）M1 已定型并有证据，UI 段随 §9 M2/M3
（同批次 B05 后继里程碑，§9「次落点随该里程碑一并交付验证」）——非「已由其他批次覆盖」。

## ③ 新／改文件清单与字节数

新增（均 ≤20000 B）：

| 文件 | 字节 |
|---|---:|
| `src/server/waterfall/sort-key.js` | 4515 |
| `src/server/waterfall/filter.js` | 2154 |
| `src/server/waterfall/paging.js` | 1564 |
| `src/server/waterfall/snapshot.js` | 3890 |
| `src/server/waterfall/view.js` | 3603 |
| `src/server/waterfall/repository.js` | 4935 |
| `src/server/waterfall/prefs.js` | 5000 |
| `src/server/waterfall/routes.js` | 4014 |
| `src/server/waterfall/reveal.js` | 1189 |
| `src/server/crawl/startup.js`（启动轮登记编排拆分，见 §5-3） | 1317 |
| `src/server/db/migrations/016_waterfall_meta.sql`（.sql 不进钩子白名单，§14.2） | 858 |
| `tests/unit/waterfall/sort-key.test.js` | 6423 |
| `tests/unit/waterfall/filter.test.js` | 2963 |
| `tests/unit/waterfall/paging.test.js` | 2378 |
| `tests/integration/waterfall/_waterfall-fixture.js`（§14.2 未列名的集成夹具，沿 B04 `_crawl-fixture` 先例，见 §5-4） | 4631 |
| `tests/integration/waterfall/view.test.js` | 19525 |
| `tests/integration/waterfall/sort-key.test.js` | 2457 |
| `tests/integration/waterfall/prefs-restart.test.js` | 3960 |
| `tests/integration/waterfall/binding.test.js` | 1985 |
| `tests/integration/waterfall/routes.test.js` | 5076 |

修改（既有文件增量接线，全部内容层回一审）：

| 文件 | 改什么 |
|---|---|
| `src/server/main.js`（19906 B） | B05 装配接线（`createWaterfallRoutes`＋路由 spread；`crawl/startup.js` 拆分后回限内） |
| `src/server/crawl/task-routes.js` | `checkKey` 白名单增 B05 六键＋PUT 值校验按键分派（权威在 `waterfall/prefs.js`） |
| `src/server/crawl/repository.js` | 增 `listRoundIds()`（releaseSet 逐轮枚举的入参序列，只读 id） |
| `src/server/identity/binding.js` | `denyCandidate` 独立建档分支增一行 `repo.setSelection(artistId, true)`（seq 640） |
| `src/server/platform/adapters/yandere.js` / `danbooru.js` | `fetchPosts` 输出 `postedAt`（输出侧权威 `yandere.js:22#toPostedAtMs`，`danbooru.js` 从其导入；B05-N1 实际路径） |
| `src/server/platform/works/backfill.js` | Y/D 记录透传 `postedAt` |
| `src/server/platform/works/admission.js` | `insertWorkSource` 扩 `posted_at` 列＋3 处调用点传参 |
| `tests/unit/platform/m7-negatives.test.js` | seq 13 路由正则收窄（见 §5-2） |

## ④ E02—E07 实跑输出原文

（全文见 `evidence/m1-gate.txt`、`evidence/m1-node.txt`，此处摘关键段。）

**E02 迁移幂等（同一库连跑两次 migrate）：**
```
MIGRATE_RUN1 user_version = 16
MIGRATE_RUN2 user_version = 16
WORK_SOURCE_COLS = id,work_id,source,source_pid,status,origin_url,posted_at
INDEXES = sqlite_autoindex_work_source_1,idx_work_source_posted_at
HAS_POSTED_AT = true  HAS_IDX_POSTED_AT = true
```
列/索引与方案 §4 016 行一致（`ALTER TABLE work_source ADD COLUMN posted_at INTEGER`＋
`idx(work_source.posted_at)`）；重复执行不报错（user_version 门）。

**E06 `node --test` 全量末段（原样，全文 `evidence/m1-node.txt`）：**
```
ℹ tests 924
ℹ suites 0
ℹ pass 923
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 15941.9809
```
fail=0（skipped 1 为既有跳过，与本批无关；B05 M1 新增 30 用例全绿，用例名与 §7 验法对应见 §2）。

**E07 体积出口：**
```
CODE_FILES=359
COUNT_GT20K=0
```

**四校验器末行：**
```
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS BATCH-TABLE B05
PASS ZERO-READER keys=858
```

**git status：**
```
git status --porcelain -- src tests = 104 条
```
（HEAD 停留在 B03 期 tag 之前，B03/B04 全部产物同列未提交状态；本批相关条目见 `m1-gate.txt` 尾段。）

## ⑤ 与方案的偏差

> **r1 整改改判（2026-11-15，一审 F3）**：本节第 1 条原定性「批内偏差，非待依赖」**改判为
> 「待依赖（@B02，seq 604/609）」**——方案 §7 seq 642 行明文「`posted_at` 新列由 B02 采集
> （§18-2 默认）」、§0 他批接缝表列「B02（posted_at 采集）」，P 侧取日期须对每个 illust 加一次
> `/ajax/illust/:id` 详情请求，属 B02 采集面（604/609）的消费接线，不是本批可自行消化的偏差。
> 代码侧现状与账上应记：**代码侧**已交付 Y/D 完整生产链（`toPostedAtMs` 输出侧权威 seconds/iso、
> backfill 透传、admission 唯一写库，016 列），运行时探针证实 P 侧经同一链落库 `posted_at=null`
> （`evidence/m1-fix-r1-f3-probe.txt`）；**账上应记** seq 642 为「Y/D 已实现；P 侧待依赖
> @B02（604/609）」，**不得整行记「已实现」**（`posted_at=null` 平台的排序走 GM-020 技术异常
> 路径确定性排尾，该语义有 unit 642 用例承载）。依赖登记由主控回填（本席不碰 fill.json／
> rule-table.md）；P 侧接入时消费既有 `fetchIllust` 详情取数面（pixiv.js:46，604/609）与同一
> `toPostedAtMs` 符号，无新迁移、无第二实现。

1. **P 侧（Pixiv）`posted_at` 采集＝待依赖 @B02（seq 604/609）（原「批内偏差」定性作废，见上）**：
   P 记录构造走 `fetchIllustPages`（页响应无日期字段）；取得上传日期须对每个 illust 加一次
   `/ajax/illust/:id` 详情请求——会改变 B02 已收口的池计数契约（`fetchIllustRecords` 每
   illust 恰一次池请求），且方案 §7 642 行已把该采集划归 B02。M1 处置：P 记录 `postedAt=null`
   （GM-020 技术异常路径，不用 created_at 替代）；日期单位与转换的输出侧权威符号 `toPostedAtMs`
   已按 B05-N7 定名并覆盖 `seconds`/`iso` 两单位（Y/D 已闭环，642 写入链以 Y/D 真生产链验收）。
   P 侧定性为**跨批依赖**：待 @B02 的 604/609 详情取数消费链接线时，经同一符号接入，无新迁移。
2. **`tests/unit/platform/m7-negatives.test.js` seq 13 路由正则收窄**：B02 否定型守卫
   「无画师级 refresh/查新端点」的宽正则误中方案 §5.1 明文端点 `POST /api/waterfall/refresh`
   （GM-048 只读已有数据的视图刷新，非查新/抓取触发）。收窄为排除
   `waterfall/refresh` 路径（`(?<!waterfall\/)refresh`），否定语义不变（画师级查新启停路由
   仍 0 命中）。内容层增量，随本报告回一审。
3. **组合根按功能边界拆分**：B05 装配增量使 `main.js` 达 21364 B 超 20 KB，按最高
   要求 2 只能按功能边界拆：①瀑布流域装配折回 `waterfall/routes.js`（gates/priority/prefs/
   repository/view/reveal 的域内组装，组合根只留接线薄层）；②`crawl/startup.js`＝启动轮登记
   与恢复编排（seq 614/616/621/628/631 的既有组合根内联块移入 crawl 域，语义逐字不变）。
   拆后 `main.js` 19906 B，count=0。属方案期未预估的施工期拆分（§14.2 预拆清单未含组合根），
   拆分按既有职责边界、未造新层。
4. **集成夹具 `_waterfall-fixture.js` 不在 §14.2 的 32 件清单内**：集成测试需真库播种，
   沿 B04 `_crawl-fixture`/`_results-fixture` 既有先例建域内夹具；职责单一（装配＋播种），
   4631 B。
5. **§7 落点符号与实现的差异（无行为偏差）**：`WF/SK:noPin` 未独立成符号——置顶缺席在
   比较器中无行为可承载（独立 `noPin` 函数将是无行为的假符号，违第 4 项），以「比较器无
   置顶分支」＋659/674 用例承载；`WF/SK:pageOrder/clusterAnchor` 的列表级符号随 M5 簇展开
   消费点落地（M1 比较器以 `pageRank` 承担页序，647 前半有承载有证据）。`scope=` 查询参数
   （§5.1 列出）方案通篇未定义语义，M1 未实现无语义参数（第 4 项），登记待方案补义或裁定。

## ⑥ 五项最高要求逐条自证

1. **功能完整：满足** — M1 的 39 条 seq 逐条承载点与证据见 §2 对照表；服务端义务段全部有
   `文件:行`＋用例名（E01 无一条空缺）；前端落点段（652—665/668—671 等）按 §9 属 M2/M3 次落点，
   其服务端契约前提已定型并有集成证据；`posted_at` 写入链以假站点真 HTTP 走完整生产构造链
   验收（不向末端夹具补日期）；技术出口四项（排序链绿/五组用例绿/四校验器/count=0）全成立。
2. **模块化：满足** — 9+1 个新文件全部 ≤5000 B（远低于 20 KB）；纯函数（sort-key/filter/paging）
   不 import UI 与 db，`node --test` 直接覆盖；依赖单向 `routes → view → 纯函数 → repository → db`
   （view 不 import routes，repository 不 import view）；跨域只走 §3.3 登记口
   （`gates.releaseSet`/`priority.pick`/`library/naming.js`/`identity.listSelection`/`local_file` 只读）；
   组合根超限按功能边界拆（§5-3），未压缩、未绕过、未上调阈值。
3. **禁止补丁套补丁：满足** — 排序唯一权威 `compareWorks`、页尺寸唯一 `PAGE_SIZE`、黑名单唯一
   `applyBlacklist`、冻结唯一 `snapshot`、键表/校验唯一 `waterfall/prefs.js`、`toPostedAtMs`
   唯一（适配器输出侧单点）；`posted_at` 与 `created_at` 两事实不互冒充（GM-018，代码注释与
   测试双断言）；B02/B03/B04 权威只引用不复制（发布判定/优先级/勾选/下载状态全为只读消费）；
   016 迁移只追加不改旧；`denyCandidate` 只增一行调用既有写者，不改其判定。
4. **禁止给不存在的东西加判定、校验：满足** — 端点只建方案 §5.1 的 M1 四个（tag-cn 随 M2、
   similarity/round 随 M5，未预置公开面）；严格/宽松枚举不预置（§18-1，校验只拒非字符串）；
   `noPin` 不造假符号（§5-5）；无调用方的 `scope=` 参数不实现；`resolveTargetPage` 对未确证
   末页如实报 `last_page_unconfirmed`、未知不冒充；`parseBlacklistPref` 对坏值如实回空名单。
5. **必须留下良好的修改空间：满足** — 改排序口径只动 `sort-key.js`；改页尺寸只动 `paging.js`；
   改白名单键只动 `prefs.js` 键表；新增簇排序只在 M5 扩 `sort-key.js` 比较链（比较器输入为
   预计算键，扩展点单一）；`main.js` 只增一个装配调用＋一行路由 spread（B05 装配细节全部在
   `waterfall/routes.js`）；同一事实单一表示（`posted_at` 只在 work_source、下载状态只读
   local_file、勾选只读 artist_selection、无 per-work downloaded 列）。

EXEC_M1: PASS
