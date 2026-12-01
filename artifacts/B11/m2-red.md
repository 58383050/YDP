B11_M2_RED: PASS

# B11 M2 红单取证（6 条记录类 seq）

- 义务来源：`ledger/BATCH_PLAN.csv` B11 后六条；`_intake/extracted/R275_D018/02_现行规则原件_已修正/` 的 `GENERAL_LOCKED.json#G12`、`DOMAIN_LOCKED.json#RUN-08/RUN-14`、`S_CURRENT.json#S05/S12-A/S13` 六条 `rule` 全文（逐字读取，含 `title`/`refs`/`topic` 空段）。
- 分诊口径：仓库原有用例无 seq 1039/1074/1080/1093/1106/1107 前缀；仅 seq 1074 的乙段「外部删除原图后主动重下成功更新已下载状态」由既有 `tests/integration/download/738-deleted-redownload.test.js:21`（`738 外部删除→已删除；主动重下成功→已下载并清除删除标记，历史保留`）完整覆盖，归 `已覆盖`，不重复造第二条。其余五条甲段与本轮建的六份具名用例形成权威缺席证据面。
- 绿态说明：六份新用例首稿在运行前有三处扫描器过宽导致的误报（1093 命中普通 dialog overlay；1107 命中 S04 任务卡「来源进度」字段；1093 命中备份只读比对 `/api/backup/diff`），均已按真实出面收窄判据并复跑稳定通过。这是测试自身写坏，不是 UAT 红；不把误报当功能缺失，也不迁就现状放宽义务。
- 开工指纹：`FILE=1234 BYTES=87924 SHA=0264159659f60f1a0b354cfbf33966c9be40011199c5786cf2862ca6f638477e`。
- 归属快照：`node tools/export-contract.mjs --seqs 1039,1074,1080,1093,1106,1107 --out D:/tmp/b11-m2-contract.json` → `SNAPSHOT modules=434 seq=227/6 missing=0 state=19 out=../../../tmp/b11-m2-contract.json`（`--out` 落仓外临时路径，不写 `artifacts/B05/m5/build/contract-snapshot.json`）。

## 逐 seq 对照表

| seq | id | 义务段要点（原文摘录） | 用例文件 | 断言点 | 实测末行 | 状态（红／已覆盖／未覆盖） |
|---:|---|---|---|---|---|---|
| 1039 | G12 | 「用户明确旧项目没有作品标题内容。Q312原题已取消；Q297标题功能不适用；Q209仅就标签和其他实际存在的元数据同步生效。不得因网站含有标题就假设旧管理软件拥有标题字段或页面。」 | `tests/unit/b11/1039-no-work-title.test.mjs` | `B11-seq1039 作品面无标题字段与标题页面，保留标签等真实元数据`：卡片/工具条/testid/路由无作品标题族；卡片来源位与状态角标、预览标签区与元数据域 `tags_json`/`applyTagsFromVisit` 保留 | `# tests 1 / # pass 1 / # fail 0` | 已覆盖 |
| 1074 | RUN-08 | 「不实施撤销的跨画师共享专项、不做AI图片特殊分类、不新增软件内删除原图；外部删除原图后主动重下成功要更新已下载状态。」 | `tests/unit/b11/1074-no-legacy-premises.test.mjs`；乙段已覆盖：`tests/integration/download/738-deleted-redownload.test.js:21` | `B11-seq1074 无跨画师共享专项、AI 分类与软件内删原图，保留受控恢复`：服务端/前端无共享专项、AI 分类、软件内删原图符号与路由；重下经同画师 `cardsOf`→`requestCard` 与 `present:1` 落库；既有 738 用例实测删除→重下→`downloaded` | 新用例 `# tests 1 / # pass 1 / # fail 0`；738 `# tests 2 / # pass 2 / # fail 0` | 甲段已覆盖；乙段已覆盖 |
| 1080 | RUN-14 | 「不创建作品标题字段或标题同步功能；标签及现有真实元数据正常更新。」 | `tests/unit/b11/1080-no-title-sync.test.mjs` | `B11-seq1080 真库无标题列/标题同步，标签与真实元数据正常更新`：真库全对象名与 SQL 无标题列；`work_meta` 四列精确；适配器抽标签不抽标题；卡片无标题 tooltip | `# tests 1 / # pass 1 / # fail 0` | 已覆盖 |
| 1093 | S05 | 「新版移除原项目独立的、可选的完整图片版本对照工具与用户入口，不再保留其叠图、左右并排对比模式、闪烁切换、对比专用透明度/位移/缩放对齐控件、独立对比页等作为独立功能。其他已Locked的相似簇与错图审核，仍保留完成必要人工判断所需的图片查看、真实配对证据和审核操作路径，但不借此重建已撤销的独立版本对照工具。」 | `tests/unit/b11/1093-no-version-compare.test.mjs` | `B11-seq1093 无独立版本对照工具，保留审核查看与真实配对证据路径`：真实 web/server 源码无对照工具符号与路由；备份只读比对 `/api/backup/diff` 明确不混判；预览旋转/关闭/标签、审核 `/api/review/items`、相似簇 `comparePair` 保留 | `# tests 1 / # pass 1 / # fail 0` | 已覆盖 |
| 1106 | S12-A | 「新版取消旧“重启当前瀑布流”的手动重启按钮和独立操作入口。保留已Locked的「退出 Grill-me」完整安全停止前端与后端；异常自动恢复、失败重试、Q280下次启动续接继续有效。用户主动退出后不得自动拉起。此条仅撤销手动重启按钮，不禁止内部为故障自愈所必需的受控恢复流程。」 | `tests/unit/b11/1106-no-manual-restart.test.mjs` | `B11-seq1106 无手动重启瀑布流入口，保留安全退出与受控自愈`：真实路由表无 restart/reboot；顶栏七项与 web testid 无重启；`/api/waterfall/refresh` 只读重建保留且 `stale_view` 不混判；`/api/exit`、启动 `recover()`、`beforeunload` 缺席均实测 | `# tests 1 / # pass 1 / # fail 0` | 已覆盖 |
| 1107 | S13 | 「取消“检查此画师的补充源”单画师手动触发按钮及其手动排队入口；不再通过旧web/ui.js的u-supp-start提交人工supplement-crawl任务。后台对已正确关联来源的画师继续按既有规则自动补充、核查作品并对失败项自动重试/恢复。此前已Locked的手动历史全量重扫继续保留，不得将S13理解成撤销历史重扫，也不得恢复S09已取消的手动/定时新一轮查新。S10-1-C取消独立来源进度页面、S10-2-B所有系统人工审核待办经F13右侧边栏处理继续有效。移除UI前审计共享API/数据依赖，禁止自动确认画师身份、清除已有补充源队列或删除结果证据。」 | `tests/unit/b11/1107-no-manual-supplement.test.mjs` | `B11-seq1107 无单画师补源按钮/手动排队，保留自动补充与历史重扫`：真实路由表无 supplement/u-supp-start；画师行无补源入口；身份确认走人工 confirm/deny；`/api/crawl/rescan` 与启动 `recover()` 保留；无独立来源进度页路由；F13 侧栏 `NotificationUnit` 保留 | `# tests 1 / # pass 1 / # fail 0` | 已覆盖 |

## 实测命令与输出

```text
$ node --test --test-concurrency=1 --test-reporter=tap <tests/unit/b11 下 1039/1074/1080/1093/1106/1107 六份>
# tests 6
# pass 6
# fail 0

$ node --test --test-concurrency=1 --test-reporter=tap tests/integration/download/738-deleted-redownload.test.js
# tests 2
# pass 2
# fail 0

$ node --test --test-concurrency=1 --test-reporter=tap <tests/unit/b11 与 tests/integration/b11 全部 17 份>
# tests 17
# pass 17
# fail 0

$ node tools/export-contract.mjs --seqs 1039,1074,1080,1093,1106,1107 --out D:/tmp/b11-m2-contract.json
SNAPSHOT modules=434 seq=227/6 missing=0 state=19
```

六份用例均 ≤ 2108 B；按 `.git/hooks/pre-commit` 扩展名集合扫 `src,tests`，`CODE_COUNT=0`。

## 最高要求 2—5 表态（测试面）

- 2 模块化：六份用例按六个问题边界分文件（标题伪概念、旧错误前提、标题同步、版本对照、手动重启、手动补源），共用 `tests/helper/b11-surface-scan.mjs` 的只读扫描面；无新生产依赖、无 `extends`、无模块级可变状态、无深引用生产内部字段；每份 ≤ 2108 B。
- 3 禁止补丁套补丁：只建立一份缺席证据面；修正三处误报是收窄判据而非给特定路径开豁免或加后置兼容层；seq 1074 乙段沿用既有 738 用例，不在本批重建第二条权威实现。
- 4 禁止给不存在的东西加判定：断言只针对原件明确的取消面与保留面；`work_meta` 四列精确断言来自真库 `PRAGMA`，路由/控件/符号断言来自真实路由表和 web 源码；未新增仅供测试的公开生产面。
- 5 良好修改空间：判据正则、保留符号与用例按 seq 一处一处可改；新增同类缺席项只在对应 seq 文件加一条断言；未复制生产逻辑进夹具。

B11_M2_RED_REPORT: seqs=6 red=0 covered=6 missing=0

收工指纹：`node D:/tmp/b05-fp.cjs` → `FILE=1240 BYTES=88365 SHA=0b59615ec123363ea8e0012adf5ad141ee7c3a4d44b9ac5451fc3261593d4b5e`
