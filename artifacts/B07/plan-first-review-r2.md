# B07 施工方案 · 一审全量 r2

## 0 结论

**FAIL / 2**。本轮为独立全量复扫：`artifacts/B07/plan.md` 全篇、52 条规则原文、§1—§8、52 条验收断言均逐条复核；r1 的 PASS 与观察只作定位，不作为本轮判据。

- 52 seq 覆盖齐全，但 2 个阻断点影响 seq 53、519、520 的义务段完整性。
- 模块化、三条禁令与修改空间未发现阻断；§2.5 与 §2.4 路由口径、若干断言粒度列为非阻断观察。

## 1 审核对象与指纹

| 项 | 本轮实测 | 派单口径 |
|---|---|---|
| 整文件 | 54396 B / 350 LF / SHA-256 `dc963f0fc8d048e0113871f809ec2daffc763b8d4180a7cce628033c9e00fc7d` | 一致 |
| 除末行指纹行外正文 | 54286 B / 349 行 / SHA-256 `0d22be587ceddeedc636418ed94aeb3576a3c1d3b60b4359e29eb19a57f30e6c` | 一致 |
| 末行自指哈希 | `72034e02d436673dc722efd20788e366d8658117fbb6420c07571d6cd6844195`，对应正文＋前置换行 54287 B | 与派单说明一致 |

记录卫生：U+FFFD=0；BEL=0；除 LF 外 C0=0；CR=0；末行 `PLAN_B07: DONE` 唯一。末行字节口径与正文口径差 1 B，仍属 r1 O-1 同一事实，本轮不改判阻断。

## 2 判据与读取说明

- 已通读 `artifacts/B07/plan.md`、`artifacts/B07/rule-table.md`、`ledger/BATCH_PLAN.md` §2 B07 行与 §6.1。
- `D:/tmp/b07-obligations-utf8.md` 字节层已是乱码化文本；本轮仅用它核对 `SEQ_TOTAL=52`、`SEGMENTS_TOTAL=148` 与分段计数。规则原文以 `artifacts/B07/rule-table.md` 的导出原文为准，未改写义务表文件。
- B06 未收口，B06 相关段只按 B07 方案自身声明的依赖指针与契约判「是否写清」，不要求已交付，也未读取其他批次方案。

## 3 52 seq 判定汇总

判定缩写：**P**＝落点与断言设计可运行且未见义务缺口；**B**＝阻断；**D**＝依赖 B05 M5/B06（在审），只核依赖写法。

| seq | 规则ID | 具名落点与断言 | 结论 |
|---:|---|---|---|
| 27 | G-CAND-32 | §1 L16；`backup/routes.js`/`import/routes.js`/`migration/routes.js`；`B07-27 无跨电脑自动同步` | P：路由与三域源面枚举，可运行负向断言 |
| 29 | G-CAND-34 | §1 L17；`format.js` 排除 `platform_credential`；`B07-29 无备份口令加密` | P：meta/UI/路由词面＋0 行断言 |
| 35 | G-CAND-40 | §1 L18；`format.js` 表清单、`migration/copy.js`；`B07-35 无原图第二副本` | P；字节不变断言需按 O2-03 消歧 |
| 37 | G-CAND-42 | §1 L19；`migration/*`；`B07-37 无便携版/自启` | P：入口缺席＋普通迁移可用 |
| 46 | G-CAND-51 | §1 L20；`backup/check.js`、`CheckPanel.vue`；`B07-46 单份只读检查` | P：三 fixture＋主库 sha256 不变 |
| 50 | G-CAND-55 | §1 L21；`backup/diff.js`、`DiffPanel.vue`；`B07-50 双份只读差异` | P；建议按 O2-04 明确 similarity 摘要 |
| 53 | G-CAND-58 | §1 L22；`retention.js`、`daily.js`、`managed_backup_keep_daily`；`B07-53 可配置日常保留数` | **B（FR2-B02）**：缺「先验证最新可用版本」专属断言 |
| 55 | G-CAND-60 | §1 L23；无单图检查入口，`presence.js` 不动；`B07-55 无单图完整性检查入口` | P：词面/调用 0＋既有用例仍绿 |
| 59 | G-CAND-64 | §1 L24；无 relink 端点，`migration/*` 照常；`B07-59 无单图改径修复` | P：端点缺席＋历史保留用例 |
| 62 | G-CAND-67 | §1 L25；`backup/*` 无 artist-scoped 参数；`B07-62 无单画师导出` | P：路由参数缺席＋完整备份可用 |
| 64 | G-CAND-70 | §1 L26；`daily.js` 不调用 `checkBackup`；`B07-64 无备份后台健康复核` | P：mtime 不变＋调用 0 |
| 68 | G-CAND-74 | §1 L27；`diff.js` JSON、无导出端点；`B07-68 差异结果不落文件` | P：目录清单前后不变 |
| 70 | G-CAND-76 | §1 L28；`_backup_meta` 无 note；`B07-70 无备份备注` | P：键集与 UI 输入缺席 |
| 503 | G-CAND-524 | §1 L29；`RestoreGrid.vue`、`RestoreCard.vue`、`localOnly=1`；e2e `B07-503 缩略图卡片网格` | D/P；依赖 @B06 写明。建议按 O2-02 加异 PID 旁证 |
| 517 | G-CAND-538 | §1 L30；`DataManagementPage.vue`、`MigrationPanel.vue`、`SettingsDialog.vue`；e2e `B07-517 数据管理内图库分区` | P：容器承接 G523，记账归 @B10 |
| 518 | G-CAND-539 | §1 L31；`MigrationPanel.vue` 单页；e2e `B07-518 单页无向导` | P：同屏可见＋无必经下一步 |
| 519 | G-CAND-540 | §1 L32；`preflight.js`、`copy.js`、`switch.js`、`path-config.js`；integration `B07-519 受控复制与手动核验` | **B（FR2-B01）**：package 联动义务收缩 |
| 520 | G-CAND-541 | §1 L33；`checkpoint.js`、`resume.js`、启动链；integration `B07-520 重启自动续传` | **B（FR2-B01）**：同上，续传未覆盖包联动段 |
| 762 | GM-150 | §1 L34；`format.js`、`create.js`；`B07-762 导出不含原图缓存凭据` | P：原图目录不读＋凭据 0 行 |
| 763 | GM-151 | §1 L35；`import/artists.js`、`marks.js`；`B07-763 谨慎合并` | D/P：DPY 依赖 B05 M5；只前进与身份不覆盖已断言 |
| 764 | GM-152 | §1 L36；`import/queue.js`、`backup/snapshot.js`；`B07-764 导入前安全快照` | P：失败阻断＋主库 sha256 不变 |
| 765 | GM-153 | §1 L37；`import/merge.js` 单事务；`B07-765 整体回滚` | P：坏记录回滚＋计数/哈希不变 |
| 766 | GM-154 | §1 L38；`retention.js`；`B07-766 导入快照保留5` | P：与 daily 分离 |
| 767 | GM-156 | §1 L39；`format.js` 排除临时表；`B07-767 导出不含临时任务` | D/P：依赖 B06 表名/schema；排除范围可核 |
| 768 | GM-157 | §1 L40；`daily.js`；`B07-768 每日至多一次` | P：同日一次＋无变化 0 份 |
| 769 | GM-158 | §1 L41；`path-config.js`、`BackupPanel.vue`；`B07-769 默认备份目录同级` | P：派生/自定义/迁移保留 |
| 770 | GM-159 | §1 L42；`ImportPanel.vue`、`queue.js`；`B07-770 无额外最终预览` | P：一次确认＋失败回滚 |
| 771 | GM-160 | §1 L43；`daily.js`、`queue.js`；`B07-771 失败仅日志/导入前阻断` | P：无 toast＋导入不启动 |
| 772 | GM-161 | §1 L44；`daily.js`；`B07-772 当天失败重试` | P：成功 1 份＋不重复成功 |
| 773 | GM-169 | §1 L45；`bootstrap.js`、`restore.js`、`RecoveryGate.vue`；`B07-773 损坏时用户选备份` | P：无预选/自动恢复＋safety 文件 |
| 774 | GM-176 | §1 L46；`pre-migration.js`；`B07-774 迁移前快照` | P：schema 升级前快照＋user_version 不变 |
| 775 | GM-181 | §1 L47；`merge.js`、`create.js`；`B07-775 写入失败不假报` | P：有限重试后仍如实失败 |
| 776 | GM-182 | §1 L48；`withTransaction`、启动不恢复 import；`B07-776 重启真实状态` | P：真实提交态＋不伪造成功 |
| 777 | GM-183 | §1 L49；无 unsaved-edit 队列；`B07-777 取消未保存协调` | P：机制缺席＋既有安全用例 |
| 778 | GM-193 | §1 L50；`library_config` restore/import 分流、`files.js`；`B07-778 跨机保留新图库路径` | P：零写入＋rel_path 映射 |
| 779 | GM-246 | §1 L51；`format.js` 表清单＋导入实体文件；`B07-779 备份内容完整` | D/P：依赖 B05/B06 schema；恢复后可见性可验 |
| 780 | GM-247 | §1 L52；`create.js` 一致快照；`B07-780 手动导出不打断` | P：并发写成功＋新变化不入本份 |
| 781 | GM-248 | §1 L53；`create.js` daily/manual 同覆盖；`B07-781 自动/手动同覆盖` | P：表/行/hash 一致＋独立恢复 |
| 782 | GM-249 | §1 L54；`daily.js` 15 分钟检查；`B07-782 空闲时机不停止下载` | P：任务仍 running＋无 pause |
| 783 | GM-253 | §1 L55；`queue.js`＋`isBusy()` 四源聚合；`B07-783 忙时排队不中断` | D/P：依赖 B05 M5/B06 运行态，依赖点写明 |
| 784 | GM-254 | §1 L56；新任务入口暂停；`B07-784 排队后暂停新任务` | D/P：五链范围有 [选择]22 |
| 785 | GM-255 | §1 L57；失败重试让位；`B07-785 无限重试让位` | D/P：失败态保留＋导入后恢复 |
| 786 | GM-256 | §1 L58；`queue.js#cancel`；`B07-786 未开始可取消/已开始不可` | P：queued/running 二态边界 |
| 787 | GM-257 | §1 L59；内存态＋退出 `cancelAll`；`B07-787 关闭撤销未开始` | P：重启 idle＋旧请求不执行 |
| 788 | GM-258 | §1 L60；无 Q258 分支；`B07-788 Q258 不推断` | P；“不涉及”标签建议按 O2-06 调整 |
| 789 | GM-259 | §1 L61；prepare 成功后 superseded；`B07-789 原请求失效重选` | P：旧 requestId 失效 |
| 790 | GM-260 | §1 L62；prepare 失败不改旧；`B07-790 新请求成功才淘汰旧` | P：坏文件反例 |
| 791 | GM-261 | §1 L63；`previewHash` 过期 409；`B07-791 旧预览失效` | P：库变化反例 |
| 792 | GM-262 | §1 L64；坏记录中止；`B07-792 坏记录整体暂停` | P：badRecord 定位＋无部分导入 |
| 793 | GM-308 | §1 L65；`cancelAll` 不触其他队列；`B07-793 取消不阻塞恢复` | P：跨任务恢复仍绿 |
| 794 | GM-328 | §1 L66；257/308 基线；`B07-794 基线 257/308` | P：重启后完整重选链 |
| 1071 | RUN-05 | §1 L67；同一 `cancelAll`＋启动不恢复；`B07-1071 RUN-05 重启前待确认` | P：引用 787/793/794 同一断言集 |

计数：§1 52 / §6 52 / 规则账 52；M1 22、M2 22、M3 8。未出现缺 seq、缺规则 ID或缺断言名。

## 4 阻断明细

### FR2-B01 — G540/G541 的 package 联动义务被收缩为“无对应域”

**方案行**：`plan.md:32`、`plan.md:107`、`plan.md:329`。

**违反项**：最高要求 1（功能完整），并牵涉第 3 条单一权威与第 4 条不得给不存在的东西加判定。

**判据**：`artifacts/B07/rule-table.md:28`—`:30` 的 G540/G541 原文明确要求：两根目录独立选迁且联动不可断；保留旧画师目录名、匹配的 `.mpkg/.bin` 文件名、pid/yid 归属或登记路径索引、数据库真实路径索引和合法画师改名联动；路径迁移重映射真实根目录；不改写 package 二进制。这不是“旧工程代码无对应域”可以整体排除的义务段，而是 G540/G541 当前有效义务。

**可达反例**：实施按 `plan.md:329` 只做 `library_config.package_root` 全局路径、逐字节复制与路径切换，不保存/更新 `.mpkg/.bin` 与 pid/yid、真实路径索引或合法改名联动；§6-519 的“gallery/package 独立、源保留、hash、不改二进制”与 §6-520 的“只恢复已启动根、不改 package 二进制”仍可全部通过，但 G540/G541 的联动保全段已丢失。

**整改方向**：不必新建完整包管理域；但方案必须逐段说明字节保全复制如何满足文件名/pid-yid 或路径索引/真实根重映射/合法改名联动，并在 §6-519/§6-520 增加对应可运行断言（例如：迁移前后 package 文件名集合不变；可关联 pid/yid 的路径事实映射到新根；非本根迁移不启动、不改另一根）。若某字段在新工程确实无载体，须给出原件依据与替代承载，不得以“旧工程代码”为唯一理由。

### FR2-B02 — seq 53 的“先验证保留最新可用版本”缺专属可运行断言

**方案行**：`plan.md:80`、`plan.md:267`、`plan.md:321`。

**违反项**：最高要求 1（功能完整）。

**判据**：`artifacts/B07/rule-table.md:18` 的 G58 明确要求清理规则“先验证保留最新可用版本”。§7-6 已把实现定为“打开最新 daily 做 integrity_check，通过才按超额删除”，但 §6-53 的断言只覆盖 `PUT=3`、保留 3 份、import 快照不清、保护文件与非法值，未把该前置验证变成独立反例。

**可达反例**：`pruneBackups()` 按 daily 数量与保护名单删除，不打开最新 daily 做 integrity_check；§6-53 现列断言全部通过，G58 的“先验证保留最新可用版本”却未被验证。

**整改方向**：在 §6-53 增加至少两条反例断言：①最新 daily integrity_check 通过后才允许删除超额；②最新 daily 校验失败时中止清理并保留全部现有 daily，不产生删除结果。

## 5 非阻断观察

1. **O2-01**：`plan.md:11` 写义务表为 `D:/tmp/b07-obligations.md`，派单实际指向 `D:/tmp/b07-obligations-utf8.md`；建议改指针并记录义务表编码损毁事实，避免后续审核把乱码当原文。
2. **O2-02**：§2.4 增量端点（`managed_backup_keep_daily`、`backup-dir`/reset、`package-root`、`restore/missing` 增字段、cover `localOnly=1`）未出现在 §2.5“路由面（端点清单）”。因 §2.4 已有完整契约，暂不阻断，但建议统一同一口径，避免负向路由枚举漏项。
3. **O2-03**：seq 35 的“备份文件字节不变”未说明是同一备份文件在原图增删前后重读，还是新增原图前后两次生成备份再对比。建议显式选一种并写入 fixture 步骤。
4. **O2-04**：seq 50 的 diff summary 明确列出 artists/sourceLinks/dpy/works/files，未显式列出 similarity。备份表清单含 similarity，建议在 summary 或 details 中具名，避免“等管理数据”造成漏验。
5. **O2-05**：seq 503 的“不得把其他画师或其他 PID 的图片填入”目前主要靠“无缓存占位＋`localOnly=1`”构造性满足。建议补一条双 workId fixture：其中一项无缓存，断言另一项缓存不会渲染到该项。
6. **O2-06**：seq 788 在 §1 标为“不涉及”，但 §6-788 仍要求“无 Q258 分支；257/308/328 断言通过”。按 §6.1，“不涉及”不宜用于有明确负向与基线行为的行；建议改标“本批实现（负向/基线）”。
7. **O2-07**：`managed_backup_keep_daily` 上界 1—365 是实质校验选择，规则只要求用户可配置。建议补 `[选择]` 说明上界理由与替代，或放宽为正整数。
8. **O2-08**：`plan.md:69` 称“4 个迁移 seq 与 503 都消费 B06”，但 517/518/519/520 主要消费 B03 路径与自身迁移域，只有 503 明确消费 B06 补回/封面。建议改为按 seq 精确列依赖，避免把硬前置扩大化。

## 6 五项要求逐项结论

1. **功能完整：FAIL**。52 seq 的 §1/§6 覆盖齐全，B06 未收口处的依赖写法合格；但 FR2-B01 影响 519/520，FR2-B02 影响 53。
2. **模块化：PASS**。B07 对 B05/B06 通过 `isImportPending()`、`busyCount()`、`isRunning()`、`thumbnailAvailable`、`localOnly=1` 等导出契约消费；§3 已登记 daily/restore/queue/checkpoint 与既有持有者；§4 逐文件一句职责；当前仓 `extends` 命中 2 处均为既有代码，方案未新增 `extends`。体积按功能预拆，`main.js` 逼近点已有下沉出口。
3. **禁止补丁套补丁：PASS**。备份生成、导入合并、迁移复制、路径切换分别由 `create.js`、`merge.js`、`copy.js`、`path-config.js` 单点承载；recovery 与普通 restore 共用 pending-restore 语义，未见兼容层或第二实现。
4. **禁止给不存在的东西加判定/校验：PASS**。负向规则均有缺席断言；Q258 未补造；导入队列不持久化。O2-07 是仅见需要补 `[选择]` 的边界校验。
5. **必须留下良好的修改空间：PASS**。表清单/版本、备份目录语义、导入请求状态、迁移 job 各有唯一表示；UI 按五个面板拆分，未见同一事实重复落码设计。

## 7 结构、M 切分与记录卫生

- **M 切分**：M1/M2/M3 依赖顺序与 §5.1 一致，B05 M5 与 B06 未收口处均列为前置，未发现“缺提供方而排前”。
- **`[选择]` 清单**：§7 的 23 项均给出理由与替代；除 O2-07 外未见明显未标注实质选择。
- **路由口径**：§2.5 覆盖备份/导入/迁移/health/recovery 新面，但与 §2.4 增量端点不同口径，见 O2-02。
- **记录卫生**：末行唯一、无 U+FFFD、无 BEL/其它 C0、CR=LF、正文与末行指纹口径如 §1。

B07_PLAN_FIRST_REVIEW_R2: FAIL/2
