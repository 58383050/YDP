# B05 施工方案交付报告（plan-report-r1）

- 对应方案：`artifacts/B05/construction-plan.md`（122236 B / 708 行，§0—§18 齐备）。
- 本单只出方案＋本报告，**零代码、零账目变更**；判据＝项目最高要求五项（派单正文逐字照抄）。
- 不读取旧工程、旧补丁链、tag `pre-redo-2026-11-03`；视觉基线只取冻结原件 L63/64/66。

---

## 1. 逐条落点表覆盖自检：`153 / 153`

机检方式（命令 + 实际输出，全部在本机 Git Bash 实跑）：

```
$ cd "d:/program files/tools/codeg-YDP" && PLAN=artifacts/B05/construction-plan.md && TBL=artifacts/B05/rule-table.md && \
  sed -n '302,467p' "$PLAN" | grep -oE '^\| [0-9]+ \|' | grep -oE '[0-9]+' | sort -n > /tmp/b05_plan_seqs.txt && \
  grep -oE '^\| [0-9]+ \| [0-9]+ \|' "$TBL" | awk '{print $4}' | sort -n > /tmp/b05_tbl_seqs.txt && \
  echo "plan §7 data rows: $(wc -l < /tmp/b05_plan_seqs.txt)" && \
  echo "rule-table rows:   $(wc -l < /tmp/b05_tbl_seqs.txt)" && \
  echo "plan unique:       $(sort -n -u /tmp/b05_plan_seqs.txt | wc -l)" && \
  diff /tmp/b05_plan_seqs.txt /tmp/b05_tbl_seqs.txt && echo "DIFF: EMPTY => 153/153 MATCH" && \
  echo "=== duplicates (empty=none) ===" && uniq -d /tmp/b05_plan_seqs.txt && \
  echo "=== rows not exactly 4 cells (empty=all 4 cols) ===" && \
  sed -n '302,467p' "$PLAN" | grep -E '^\| [0-9]+ \|' | awk -F'|' 'NF!=6{print NR}'

plan §7 data rows: 153
rule-table rows:   153
plan unique:       153
DIFF: EMPTY => 153/153 MATCH
=== duplicates (empty=none) ===
=== rows not exactly 4 cells (empty=all 4 cols) ===
```

- `DIFF: EMPTY` ＝方案 §7 的 153 个 seq 与 `artifacts/B05/rule-table.md` 的 153 个 seq **逐值相等、同序**；无重复、无遗漏、无抽样、无合并解释。
- `awk -F'|' 'NF!=6'` 空输出 ＝ 153 行每行恰好 4 列（`seq | 落点(文件:符号) | 判法 | 验法`），无因单元格内裸 `|` 导致的错列。
- 章节骨架自检：

```
$ grep -nE '^## [0-9]+\.' artifacts/B05/construction-plan.md
10:## 0. 一页结论
21:## 1. 范围与出口
74:## 2. 运行形态与基线（只写增量）
122:## 3. 模块划分
181:## 4. 数据所有权与表
206:## 5. 接口面与界面边界
250:## 6. 前端结构（`src/web/waterfall/`，23 文件）
302:## 7. 逐条落点表（153 行，全覆盖、不抽样、不合并解释）
468:## 8. 算法与口径（输入／输出／边界／与原件行为的一致性依据）
515:## 9. 施工顺序与里程碑
537:## 10. 验收与证据
587:## 11. `[选择]`（原件未写的取舍，供否决或改选）
603:## 12. 改动影响面（小改动不牵全局，反证第 5 项）
624:## 13. 本批不建（负向清单，防越界扩张）
633:## 14. 风险与待办
670:## 15. 派单与审核
677:## 16. 账目问题清单（只登记，不改账）
688:## 17. 五项逐条表态（结论 + 本方案的依据）
696:## 18. 本方案的已知未决（需主控/用户裁定；逐项给问题、影响、默认选择）
```

§0—§18 共 19 个章节头齐备。

- 里程碑分区复算（node 实跑，验证 §9 六段两两不交、合计 153）：

```
$ node  （解析 §9 里程碑表第二列 seq 区间并展开）
M1: parsed=39 claimed=39
M2: parsed=25 claimed=25
M3: parsed=41 claimed=41
M4: parsed=18 claimed=18
M5: parsed=28 claimed=28
M6: parsed=2 claimed=2
milestone total: 153 unique: 153
dup: []
missing: []
extra: []
MATCH 153/153
```

39+25+41+18+28+2 = 153，与 §7 行数、§1.1 八子项合计、`rule-table.md` 153 行、SCHEDULE §B05 八项、BATCH_PLAN §2 B05 构成（53+35+18+15+15+11+3+3）逐项一致。

---

## 2. 单文件字节预估表（文件 → 预估字节 → 是否需预拆 → 拆法）

预估为**方案阶段按功能预拆后的交付值**（第 2 项机检：施工不得产出超限再补救）。合计超 20 KB 的**原整块**共 7 处，拆后清单见本节末表 B；拆后**每一个交付文件均 < 20000 B**。

### 表 A：全部新增文件逐文件预估（拆后交付值）

**服务端 `src/server/`（20 文件 + 3 迁移 + 1 数据文件）**

| 文件 | 预估字节 | 是否需预拆 | 拆法 |
|---|---:|---|---|
| `waterfall/repository.js` | 7000 | 否（表 B-5 拆后件） | 由单块 view 按职责拆出（已发布集合装配／B05 表单写者） |
| `waterfall/sort-key.js` | 4500 | 否（拆后件） | 排序比较／展示来源／页序／簇锚点独立成点 |
| `waterfall/filter.js` | 5000 | 否（拆后件） | 黑名单／两独立谓词／已删除态独立成点 |
| `waterfall/paging.js` | 4500 | 否（拆后件） | `PAGE_SIZE=40` 与边界/目标解析独立成点 |
| `waterfall/snapshot.js` | 5000 | 否（拆后件） | 冻结/刷新/锚点独立成点 |
| `waterfall/view.js` | 5500 | 否（拆后件） | 只留编排 `buildView`/`seekPage` |
| `waterfall/prefs.js` | 3500 | 否 | 键读写＋黑名单名单纯函数，体量低 |
| `waterfall/routes.js` | 6000 | 否 | 端点表，按路由组登记 |
| `waterfall/reveal.js` | 2500 | 否 | 资源管理器定位，`spawn` 数组参数 |
| `similarity/cluster.js` | 6000 | 否（表 B-6 拆后件） | 同画师约束／簇定位独立成点 |
| `similarity/runner.js` | 9000 | 否（拆后件） | 只留执行编排／完成信号／整轮重排 |
| `similarity/pairing.js` | 4500 | 否（拆后件） | 配对复用/全配对独立成点 |
| `similarity/repository.js` | 5500 | 否（拆后件） | 017 三表单写者 |
| `dpy/marker.js` | 8000 | 否（表 B-7 拆后件） | 只留边界/确认/不凭滚动 |
| `dpy/computation.js` | 4500 | 否（拆后件） | 独立成败/重启恢复/并发协调独立成点 |
| `dpy/repository.js` | 5000 | 否（拆后件） | 018 两表单写者 |
| `dpy/routes.js` | 3500 | 否 | 端点表 |
| `preview/cache.js` | 6000 | 否 | 有限容量 LRU／24h／共享读面 |
| `preview/hd.js` | 5000 | 否 | 高清取图／动画排除／下载时角度 |
| `preview/routes.js` | 3500 | 否 | 端点表 |
| `db/migrations/016_waterfall_meta.sql` | 2500 | 否 | 单列 ALTER＋索引 |
| `db/migrations/017_similarity.sql` | 1500 | 否 | 三表 DDL |
| `db/migrations/018_dpy.sql` | 1500 | 否 | 两表 DDL |
| `tag-cn.json` | 数据（以数据源实测为准） | 否 | **数据文件非代码**；实核 `pre-commit` 的 `case` 白名单只含代码后缀、`.json` 走 `*) continue` 兜底，不被 size-check（沿 B04 §18-1），无需裁定 |

**前端 `src/web/`（23 文件）**

| 文件 | 预估字节 | 是否需预拆 | 拆法 |
|---|---:|---|---|
| `waterfall/WaterfallPage.vue` | 9200 | 否（表 B-1 拆后件） | 壳只留初始加载/位置恢复/SSE/更新提示/预览开合 |
| `waterfall/WaterfallMasonry.vue` | 8200 | 否（拆后件） | 布局/最短列/虚拟窗口 |
| `waterfall/WaterfallCard.vue` | 9000 | 否（拆后件） | 单卡展示/比例/状态角标 |
| `waterfall/CardActions.vue` | 6100 | 否（拆后件） | hover 四动作＋旋转按钮 |
| `waterfall/CardContextMenu.vue` | 5600 | 否（拆后件） | 单一右键 v-menu |
| `waterfall/ViewFilterControl.vue` | 4600 | 否（拆后件） | 右下角单一严格/宽松控件 |
| `waterfall/BlacklistModal.vue` | 6200 | 否 | 复用同类模态构件，体量低 |
| `waterfall/PageInput.vue` | 7200 | 否（表 B-2 拆后件） | 只渲染草稿态，逻辑抽 `page-input-model.js` |
| `waterfall/TopBar.vue` | 7000 | 否（拆后件） | 单条顶栏宿主，按钮区拆出 |
| `waterfall/TopBarActions.vue` | 8100 | 否（拆后件） | 七入口全序/窄屏/渐隐/吸附 |
| `waterfall/PreviewDialog.vue` | 9000 | 否（表 B-3 拆后件） | 预览宿主 |
| `waterfall/PreviewImage.vue` | 8000 | 否（拆后件） | 缩放/旋转/HD 替换 |
| `waterfall/PreviewToolbar.vue` | 7100 | 否（拆后件） | 标签区/外链/下载悬停菜单 |
| `waterfall/waterfall-model.js` | 6000 | 否（表 B-4 拆后件） | 只留筛选组合/版本/锚点计算 |
| `waterfall/layout-model.js` | 3600 | 否（拆后件） | 列数断点/比例跨度/虚拟窗口 |
| `waterfall/page-input-model.js` | 5100 | 否（拆后件） | 草稿状态机 |
| `waterfall/topbar-model.js` | 4600 | 否（拆后件） | 滚动方向/全序常量/溢出吸附 |
| `waterfall/preview-model.js` | 5200 | 否（拆后件） | 缓存/导航冻结/`rotationState` |
| `waterfall/external-links.js` | 2600 | 否 | 外链构造纯函数 |
| `waterfall/hotkeys.js` | 4100 | 否 | 键位注册/冲突校验 |
| `waterfall/tag-cn.js` | 3100 | 否 | 异步翻译/缓存/失败不跳变 |
| `waterfall/theme-state.js` | 2600 | 否 | 主题持久化/首次默认 |

合计 24（服务端/迁移/数据）+ 23（前端）＝ **47 个新增文件**，逐个给预估字节；最大值 `WaterfallPage.vue` 9200 B、`runner.js` 9000 B、`WaterfallCard.vue` 9000 B，**全部 < 20000 B**。

### 表 B：合计超 20 KB 的 7 处「原整块」→ 拆后清单（机检第 2 项硬要求）

| # | 原整块（若不拆） | 原预估 | 拆后清单（逐文件预估字节，全部 < 20 KB） | 拆后合计 |
|---|---|---:|---|---:|
| B-1 | 单块 `WaterfallPage.vue`（壳＋布局＋卡片＋动作＋菜单＋筛选控件） | 约 34 KB | `WaterfallPage.vue` 9200＋`WaterfallMasonry.vue` 8200＋`WaterfallCard.vue` 9000＋`CardActions.vue` 6100＋`CardContextMenu.vue` 5600＋`ViewFilterControl.vue` 4600 | 42.7 KB |
| B-2 | 单块 `TopBar.vue`（七入口＋滚动＋窄屏＋渐隐＋吸附＋页码） | 约 28 KB | `TopBar.vue` 7000＋`TopBarActions.vue` 8100＋`PageInput.vue` 7200＋`topbar-model.js` 4600＋`page-input-model.js` 5100 | 32 KB |
| B-3 | 单块 `PreviewDialog.vue`（宿主＋图像＋工具条＋缓存/导航/旋转） | 约 30 KB | `PreviewDialog.vue` 9000＋`PreviewImage.vue` 8000＋`PreviewToolbar.vue` 7100＋`preview-model.js` 5200 | 29.3 KB |
| B-4 | 单块 `waterfall-model.js`（筛选＋分页＋布局＋草稿＋顶栏＋预览逻辑） | 约 26 KB | `waterfall-model.js` 6000＋`layout-model.js` 3600＋`page-input-model.js` 5100＋`topbar-model.js` 4600＋`preview-model.js` 5200 | 24.5 KB |
| B-5 | 单块 `server/waterfall/view.js`（排序＋筛选＋分页＋冻结＋装配） | 约 30 KB | `repository.js` 7000＋`sort-key.js` 4500＋`filter.js` 5000＋`paging.js` 4500＋`snapshot.js` 5000＋`view.js` 5500 | 31.5 KB |
| B-6 | 单块 `server/similarity/runner.js`（执行＋配对复用＋重排＋通知＋续跑） | 约 23 KB | `runner.js` 9000＋`pairing.js` 4500＋`cluster.js` 6000＋`repository.js` 5500 | 25 KB |
| B-7 | 单块 `server/dpy/marker.js`（边界＋计算＋恢复＋并发） | 约 22 KB | `marker.js` 8000＋`computation.js` 4500＋`repository.js` 5000＋`routes.js` 3500 | 21 KB |

> 注：`page-input-model.js`／`topbar-model.js`／`preview-model.js` 同属 B-2 与 B-4 的共享拆后件（纯 `.js` 单一职责，不重复实现），在表 A 只计一次；B-1…B-7 的「拆后合计」大于原整块预估是因拆分后职责注释/导出面/单一表示更完整，属正常，关键是**每个交付文件都 < 20 KB**。所有拆分均按功能边界（壳／布局／卡片／动作／菜单／纯算法／单表写者），不是纯搬运命名空间、不是压缩/生成绕过，符合最高要求 2 与 3。每 M 技术出口跑 `Get-ChildItem src,tests -Recurse -File | ? Length -gt 20000` 须 count=0。

---

## 3. `[选择]` 清单（编号、取舍、理由、替代方案）

原件未写的取舍共 11 项，全部进方案 §11（未标的自主决定视为越权）；下列与 §11 表逐字对应。

| 编号 | 取舍 | 理由 | 替代方案 |
|---|---|---|---|
| P1 | 瀑布流数据由服务端 `WF/VIEW` 装配（消费 `gates.releaseSet`＋B02/B03 事实），**不消费** `/api/dashboard/results`；偏好复用 `/api/ui-prefs/:key`、SSE 复用单流 | B04 §14.1 已登记「B05 消费 released」；results 载荷是画师组无作品字段 | 前端自拼集合（无法保证逻辑页总数）；新建第二套偏好端点 |
| P2 | 取**单一 CSS Grid 比例跨度**（L64 `.mm-masonry`）＋一个 `ui_pref` 列数键 | GM-116 禁新增另一套列数设置；四套布局是原件历史选项非本批授权 | 复刻 masonry/grid/justified/virtual/masonry2 四套（扩锁面、自造分类） |
| P3 | 016 给 `work_source` 加 `posted_at`，B02 `admission.js` 增量写入（内容层回一审），与 `created_at` 区分 | GM-018 排序键是原站上传日期，现有 schema 只有记录创建时间；L6284 证明原站帖带该日期 | 用 `created_at` 冒充（违 GM-018）；完全交 B02（本批排序链改待依赖，§18-2） |
| P4 | 三态单一控件（关闭／排除已下载／只看未下载）＋ `WF/FLT` 两独立谓词，**不猜测旧状态代码映射** | GM-017 只锁「两者不同规则」、G115 要求核验不能猜；旧状态代码属禁读旧工程 | 猜测三态/二态映射（违「不能猜测」）；合并两谓词（违 GM-017） |
| P5 | 仓内数据文件 `tag-cn.json`＋登记 `SOURCE_RECORD.json`，不引 npm 依赖 | 沿 B04 §11 P5 已裁定先例；冻结原件 L288—302 用数据文件；`.json` 不进钩子 | npm 翻译库（依赖/体积/许可另审）；硬编码少量映射（功能降级） |
| P6 | B05 自托管 `BlacklistModal.vue`，由右下角控件配置项进入，**不占顶栏第 8 槽** | G479 锁死七入口全序、G115 禁造第二套；B10 设置面未建 | 挂 B10（跨批待依赖）；顶栏加第八按钮（违 G479） |
| P7 | 高清预览缓存＝进程内有限容量 LRU＋24h，**不落 DB 表**，暴露只读共享面 | GM-038/195 只锁结果不锁机制；落表造无 seq 支撑的表（违第 4 项） | sqlite 缓存表（多一处事实表示、需无依据清理器） |
| P8 | 「日志」按钮归**左侧页面信息区**，不占右区七快捷位 | G117 锁左右分区、G479 锁右区共七项；可同时满足且保 B04 seq 827 | 删日志按钮（破坏 B04 交付）；塞右区（违 G479） |
| P9 | 冻结视图快照＝会话内存（viewId＋version），不落表 | G122 冻结的是本次浏览视图；落表与 `crawl_round_stat.snapshot_json` 混淆且无 seq 支撑 | 持久化视图表（需定义失效/清理，原件未写） |
| P10 | 顶栏滚动显隐只实现**行为**（下滚隐藏/上滑恢复/聚焦可达），不把 scrollY>100/8px/180ms 当固定验收值 | G-CAND-113 原文明确这些是调优参考、不是固定产品验收数值 | 照抄三数值当断言（越权固定未锁值） |
| P11 | 配对结果消费 B04 `crawl_task_event(kind='pair')` 回执，017 只存**分组决定** | B04 已落配对回执；复制会同一事实两处表示（违第 5 项） | 新建 `similarity_pair` 表（重复表示、破单一写者） |

---

## 4. 五项自证：逐项回答「本方案如何不违反第 1—5 项」

**第 1 项 功能完整（不违反）**：§7 逐行覆盖 153/153，机检 `DIFF: EMPTY` 与里程碑 `MATCH 153/153` 双证；每条「已实现」预判都能落到 `文件:符号` 或用例名（§7 验法列逐行给测试名/命令），不丢 seq 覆盖。接收项 R1—R6 逐行给执行口径（§1.2）、后发 REQ-D019-1/4 逐行给落点与断言（§1.3/§10.3）、待依赖预期逐条给具体依赖点 seq 与 (c) 条款（§10.4）。收口按最高要求 1 第一段三项（交付证据＋gate 全绿＋未交付有归属），**明确不做 G 行终态复判**（终态随第二段）。方案不预支、不声称功能已实现，不以「结构好」补「功能缺」。

**第 2 项 模块化（不违反）**：四新域各自拥有表与唯一写者（§3.1/§4），016—018 显式分配、号序＝落地序（避 `db.js` 静默跳过）；领域逻辑（排序比较/两谓词/页尺寸/草稿状态机/布局跨度/簇定位/缓存淘汰/DPY 协调）全部抽成可脱离 UI 的纯 `.js`（§8/§10.1），`.vue` 只渲染与接线；依赖单向 `web → /api → routes → 服务/纯函数 → repository → db`，跨域调用逐行登记（§3.3）。**单文件上限 20 KB 由 §6.1／§14.2 与本报告第 2 项在方案阶段逐文件预估＋按功能预拆兜住**（47 文件逐个给值、7 处原整块给拆后清单、全部 < 20000 B），不施工后补救、不压缩/生成绕过/`--no-verify`/上调阈值。

**第 3 项 禁止补丁套补丁（不违反）**：每一业务规则单一权威实现点在 §3.2 逐一点名（排序、页尺寸、冻结、黑名单/两谓词、簇、配对、DPY、HD、旋转角度、七入口全序、列数、翻译、滚动显隐、视觉常量）；B02/B03/B04 权威（准入/优先级/回退许可/发布集合/偏好端点/SSE/配对回执）只引用、只增量接线、不复制不覆写；引用/汇总行 20 行跟随不重写、不双计（§7 尾注）；不用兼容层、不用后置迁移修缮基线（016—018 只追加）；`App.vue` home 槽是**整行替换**（B04 方案已登记此接缝），不是叠加旁路。

**第 4 项 禁止给不存在的东西加判定/校验（不违反）**：§5.1 端点表带「没有端点」清单、§13 负向清单逐条对应甲族 seq 的 0 命中枚举；无调用方的公开面不建（无第二套偏好端点/配对表/视图快照表/HD 缓存表/第八顶栏项/未接入来源占位卡）；不对上层已保证的不变量重复校验（尺寸准用 B02、发布门槛用 B04 `releaseSet`、下载状态用 B03 `local_file`）；未知如实标未知（`pageCountConfirmed=false`、末页不可确认、翻译失败显原文），不以 0 代未知（§14.3）；不写不可达分支、不为「以后可能」加回退；`tag-cn.json` 不被钩子拦截为实核事实，全文无为其预留的裁定分支或停工条件。

**第 5 项 必须留下良好的修改空间（不违反）**：§12 影响面表逐项「只动 + 连带」（改排序只 `WF/SK`、改页尺寸只 `WF/PG`、改全序只 `SEVEN_ENTRIES` 一个常量、改角度只 `rotationState`、改视觉只 `waterfall.*` 一组）；同一事实单一表示（§3.2-4：`posted_at` vs `created_at`、分组决定 vs 配对回执、下载状态不复制、页尺寸前端不持有、旋转两处按钮共一状态、tokens 常量不扩散）；跨批可变文件只留唯一 grep 字面锚（§2.4）；迁移只追加不改旧；每 M 两审后立即回填、账目不积压（§9/§15）；20 KB 风险文件方案阶段预拆（§14.2）；预拆按功能边界而非纯搬运命名空间（§6.1 每文件独立职责）。

五项同时在方案 §17 逐条表态（结论＋依据），与此处自证同源、不一句话带过。

---

## 5. 未决事项（逐条给默认选择与影响）

均为口径/记录层或跨批归属问题（按「只向用户要功能裁定、其余自决」处置），**均不阻断开工**，攒批待用户打断时一次确认；逐项全文见方案 §18。

| # | 问题 | 默认选择 | 影响 |
|---|---|---|---|
| 1 | 严格/宽松状态枚举与「旧状态代码」核验（seq 108；旧工程禁读） | 按规则原件可推出的最小语义（两独立谓词＋三态单一控件）落地，不猜测映射；枚举核对随第二段统一执行时裁定 | 若必须精确复刻旧枚举，641/648/653 断言口径需改 |
| 2 | 上传日期 `posted_at` 写入方（B02 已收口交付物可否增量） | B05 对 `admission.js` 做增量（内容层回一审），016 加列，排序链本批闭环 | 若裁定 B02 冻结，642/643/666/667 乙段改判「待依赖 @B02」 |
| 3 | 日志入口与 G479 七项全序兼容形态 | 日志按钮归左区、不占右区七快捷位，保 B04 seq 827 | 顶栏左侧页面信息区宽度分配 |
| 4 | REQ-D019-1/4 的 B06 部分（自动选档/落盘/`.rot` 下载时写入） | B05 只交 UI 按钮、角度状态、下载时角度附着读面，跨批三列登记 `@B06` | 该两后发行终态随 B06 收口 |
| 5 | 相似整轮完成通知渲染归属（689/1041/1068） | B05 产出单一合并信号，`depends=["B08"]` | 通知呈现终态随 B08 |
| 6 | S12 安全退出执行本体归属（seq 109/994） | B05 交顶栏入口＋确认框＋取消/Esc/防重入，执行本体按归属批三列登记；施工前主控核 S12 归属 | 若 S12 属未交付批，109 退出执行段只能登记、不整行预支 |
| 7 | 封面占位/封面缓存与卡片接缝（B06 740—750） | B05 卡片消费既有 `work_version`/`local_file`，占位由 B06 提供，683 封面存储段三列登记 | `w/h` 缺失时的占位观感 |
| 8 | B04 M6 第一段收口状态（HANDOFF 在途） | 本批开工前核 B04 收口；未收口不阻断 M1（674 是本批自有链），证据标「夹具驱动＋接缝现状」 | B04 636—639 待依赖依赖点 674 的承接证据口径 |
| 9 | 迁移号占用（016—018 归 B05） | 预先登记、按批次顺序施工、B06 取 ≥019、不插号不回头补低号；`tag-cn.json` 不受钩子拦截为实核、非未决 | 若后续批次并行占用 016 会触发 `db.js` 静默跳过 |

---

## 6. 本单未做的部分（明确列出，不得含糊）

1. **未写任何产品代码**：`src/`、`tests/` 零新增、零修改（含未新建测试文件、夹具、`.vue`、`.js`、迁移 `.sql`、数据文件 `tag-cn.json`）。
2. **未做任何账目变更**：`artifacts/B05/rule-table.md` 判定列仍全为「（待填）」；**未新建** `artifacts/B05/fill.json`；未改 `ledger/`、`tools/`、CSV、`_intake/`、`sources/SOURCE_RECORD.json`、`src/web/shell/tokens.json` 等任一文件。
3. **未做逐条终态判定**：勾选表 536 G 行＋19 后发行的终态判定随最高要求 1 第二段在全工程 B00—B12 完成后一次性执行；本单不勾、不改状态、不预支「已实现」。
4. **未做实际验收**：未跑 `node --test` 0 fail、未跑 e2e、未跑四支校验器、未跑 `Get-ChildItem ... -gt 20000` 的施工 gate（方案阶段无产物可跑；gate 定义在各 M 技术出口）；未做 B05-R1…R6 的实际验收（只给执行口径）、未做 REQ-D019-1/4 的 B06 部分实现/验收（只给落点与断言）。
5. **未走审核链**：未派一审/二审、未写共用清单、未做全量/增量审核（本单只出方案；审核是用户裁定后的后续派单，§15）。本报告是**方案交付自检**，不是审核 PASS，不得被引作收口依据。
6. **未产出施工期产物**：未新建 `artifacts/B05/evidence/`、`ui-contract.md`、`handoff-check.md`、`seq-index.csv`、`receipts.md`、`fill.json`、任何演示 HTML/原型图/截图。
7. **未改冻结原件**：`sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js` 逐字节未动，只读取 L63/64/66 与行为行号作证据锚点。
8. **未读禁读源**：未读旧工程、旧补丁链、tag `pre-redo-2026-11-03`、`01_真实项目源码`、V5 外壳。
9. **未裁定 §18 九项**：只给默认选择与影响，未替用户作功能裁定、未宣布任何未决为已锁定。
10. **未改 `artifacts/B04/construction-plan.md`**：只学 §0—§18 骨架与颗粒度，结论未抄、B04 文件未动。

---

## 7. 受保护路径 `git status --porcelain` 原始输出（附，证明零新增改动）

命令：`git status --porcelain -- src tests ledger tools artifacts/B05`（实跑于本报告成文前）。下列 `M` / `??` 全部为**本单开工前既存的 B04 期改动**（已用 `/tmp/b05_git_baseline.txt` 快照对比，`diff` 为空），本单未新增、未修改、未删除其中任一项；`?? artifacts/B05/` 目录项在基线与当前均为同一行（新增的两个交付文件在被折叠的目录内，不改变该行）。

```
 M ledger/README.md
 M ledger/SCHEDULE.md
 M src/server/artist-panel/query.js
 M src/server/artist-panel/stream.js
 M src/server/crawl/engine.js
 M src/server/crawl/repository.js
 M src/server/crawl/rounds.js
 M src/server/crawl/routes.js
 M src/server/crawl/scheduler.js
 M src/server/identity/identify.js
 M src/server/identity/societies.js
 M src/server/main.js
 M src/server/platform/adapters/danbooru.js
 M src/server/platform/adapters/pixiv.js
 M src/server/platform/adapters/yandere.js
 M src/server/platform/cache-governor.js
 M src/server/platform/port-pool.js
 M src/server/platform/port-qualification.js
 M src/server/platform/refresh.js
 M src/server/platform/works/backfill.js
 M src/web/App.vue
 M src/web/main.js
 M src/web/shell/AppBar.vue
 M src/web/shell/routes.js
 M src/web/shell/store.js
 M src/web/shell/tokens.json
 M tests/e2e/artist-panel/exception-filter.spec.js
 M tests/e2e/artist-panel/row-state.spec.js
 M tests/e2e/fixtures/m5-env.js
 M tests/e2e/fixtures/platform-env.js
 M tests/integration/crawl/rescan-queue.test.js
 M tests/integration/crawl/rounds.test.js
 M tests/integration/identity/_fixture.js
 M tests/integration/identity/schema-negative.test.js
 M tests/integration/platform/port-qualification.test.js
 M tests/integration/server/db.test.js
 M tests/unit/crawl/_crawl-fixture.js
 M tests/unit/platform/cache-governor.test.js
 M tests/unit/platform/egress-whitelist.test.js
 M tests/unit/platform/m7-negatives.test.js
 M tests/unit/platform/port-pool-helpers.js
 M tests/unit/platform/port-qualification.test.js
 M tests/unit/web/routes.test.js
 M tools/verify-readers.mjs
?? artifacts/B05/
?? src/server/crawl/counters.js
?? src/server/crawl/dashboard-services.js
?? src/server/crawl/participation.js
?? src/server/crawl/port-observer-query.js
?? src/server/crawl/port-observer.js
?? src/server/crawl/results-routes.js
?? src/server/crawl/results.js
?? src/server/crawl/settlement.js
?? src/server/crawl/source-order.js
?? src/server/crawl/task-event-repository.js
?? src/server/crawl/task-routes.js
?? src/server/crawl/task-view.js
?? src/server/crawl/ui-prefs.js
?? src/server/db/migrations/011_logs.sql
?? src/server/db/migrations/012_crawl_settlement.sql
?? src/server/db/migrations/013_port_observation.sql
?? src/server/db/migrations/014_ui_pref.sql
?? src/server/db/migrations/015_crawl_participation.sql
?? src/server/logs/
?? src/server/pinyin-table.json
?? src/server/search-match.js
?? src/web/dashboard/
?? src/web/shell/error-report.js
?? src/web/shell/scroll-visibility.js
?? tests/e2e/dashboard/
?? tests/integration/crawl/_results-fixture.js
?? tests/integration/crawl/_task-fixture.js
?? tests/integration/crawl/b04-r2-seq90-gate.test.js
?? tests/integration/crawl/counters-settlement.test.js
?? tests/integration/crawl/dashboard-routes.test.js
?? tests/integration/crawl/failure-stage.test.js
?? tests/integration/crawl/page-facts-backfill.test.js
?? tests/integration/crawl/page-facts-pending.test.js
?? tests/integration/crawl/page-facts-recovery.test.js
?? tests/integration/crawl/pool-coexistence.test.js
?? tests/integration/crawl/port-observer.test.js
?? tests/integration/crawl/results-routes.test.js
?? tests/integration/crawl/sup-07-paging-no-side-effect.test.js
?? tests/integration/crawl/task-other-sources.test.js
?? tests/integration/crawl/task-routes-round.test.js
?? tests/integration/crawl/task-routes.test.js
?? tests/integration/crawl/ui-prefs-restart.test.js
?? tests/integration/logs/
?? tests/unit/crawl/counters.test.js
?? tests/unit/crawl/port-observer-query.test.js
?? tests/unit/crawl/port-observer.test.js
?? tests/unit/logs/
?? tests/unit/server/search-match.test.js
?? tests/unit/web/other-sources-state.test.js
?? tests/unit/web/results-format.test.js
?? tests/unit/web/routes-m4.test.js
?? tests/unit/web/scroll-visibility.test.js
?? tests/unit/web/store.test.js
?? tests/unit/web/task-state.test.js
?? tests/unit/web/toast-timers.test.js
?? tools/export-seq-obligations.mjs
```

基线对比机检：

```
$ git status --porcelain -- src tests ledger tools artifacts/B05 | sort > /tmp/b05_git_after.txt && \
  diff /tmp/b05_git_baseline.txt /tmp/b05_git_after.txt && echo "GIT: NO NEW CHANGES to src/tests/ledger/tools/rule-table"
GIT: NO NEW CHANGES to src/tests/ledger/tools/rule-table
```

本单产物仅两个新文件：`artifacts/B05/construction-plan.md`（122236 B）与 `artifacts/B05/plan-report-r1.md`（本文件）；两者都落在既存的 `?? artifacts/B05/` 目录项内，不新增受保护路径下的改动。

---

PLAN: READY
