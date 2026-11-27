# B11 施工方案 · 一审 r1（首轮全量）

判据 = 项目最高要求（五项原文照抄，见派单头部）＋义务表逐行对齐。方案自述不作为判据：每条回 `artifacts/B11/rule-table.md`（义务表原文与其逐字一致，抽核通过）与 `D:/tmp/b11-obligations.md`；方案引用的既有结构事实逐条实读 `src/` 复核。

被审对象：`artifacts/B11/plan.md`。实测 **36498 B / SHA-256 `df7e0f60…00eea`，与派单指纹字节、SHA 逐字一致**；行数差异见 §5-O1（派单侧 141 行为 GBK 解码伪差，UTF-8 实测 214 行）。**判定：指纹相符，继续全量审核。**

义务表：`D:/tmp/b11-obligations.md`，`SEQ_TOTAL=16`、`SEGMENTS_TOTAL=52`。义务段口径＝各行 `<br>` 分段（7,8,3,3,3,3,3,3,3,3,1,3,3,2,2,2，合计 52）；`choice/topic/refs/name` 为出处字段，由方案 §1 义务类型判定承载；`rule` 字段为合并段，按句核可追性。

## §1 seq 覆盖完备性（16/16 逐条）

| seq | 落点（方案行） | 断言可运行性核验（实读 src/） | 结论 |
|---:|---|---|---|
| 7 | §1 L27＋§6 L176 | `http-get.js:47` 签名确无 `method` 参数；`external-links.js:22/30/39` 三 href 构造在；`/api/library/redownload` 路由在；路由禁族favorite|bookmark|like|vote 实测 0 命中 | ✓（义务段漏句另见 E1） |
| 8 | §1 L28＋§6 L177 | `ACTIONS` 恰七项（artists/downloads/s04/theme/fullscreen/settings/exit）、`TABS` 恰四键（ports/tasks/results/runtime），实测精确等于；禁族 popular|pool|ranking|hot 0 命中；port-pool 划界事实核在 | ✓（漏句另见 E2） |
| 16 | §1 L29＋§6 L178 | `KPI_LABELS` 恰三键 newPages/completeWorks/partialWorks；`GET /api/library/status` 返回 `{status:{root,backupDir,…}}` 无统计键；`/api/dashboard/tasks|results` 在；`crawl/counters.js` 在 | ✓ |
| 28 | §1 L30＋§6 L179 | 电源符号集（SetThreadExecutionState|powercfg|powerSaveBlocker|hibernate|shutdown /|rundll32|sleep）`src/`+`package.json` 实测 0 命中（两个数据词典已排除）；`platform/limits.js` 在 | ✓ |
| 33 | §1 L31＋§6 L180 | 更新符号集（checkUpdate|latestRelease|autoUpdate|electron-updater|app-update…）实测 0 命中；`/api/health` 在 | ✓ |
| 40 | §1 L32＋§6 L181 | 断言可运行；下载域扫描目标随 @B06 落地生效，依赖列已登记（待依赖口径见 O4） | ✓ |
| 44 | §1 L33＋§6 L182 | `config.js:29` `host:'127.0.0.1'` 恒常量、无环境/配置覆盖入口（R275_HOST 未被读取）；`main.js:272` `server.listen(config.port, config.host)`；全 src/ 无 `0.0.0.0`；`path-config.js#status` root/backupDir 在 | ✓ |
| 78 | §1 L34＋§6 L183 | 托盘/自启符号集实测 0 命中；package.json 依赖无 `electron`；src/web 无 beforeunload/unload 调 `/api/exit` | ✓ |
| 81 | §1 L35＋§6 L184 | 迁移 DDL 实读（009_platform.sql:7-44）：work/work_source/work_version/work_meta 无 title|license|copyright 族列；保留五列均在（009 DDL＋008:6 main_artist_id）；016 仅增 posted_at | ✓ |
| 82 | §1 L36＋§6 L185 | 更缺席断言引用 §6-33（已核）；@B07 seq 774 保留段待依赖口径明确 | ✓ |
| 1039 | §1 L37＋§6 L186 | 四表列名无 `title`；瀑布流卡片键无 title（waterfall 目录 0 命中）；路由族 title 0 命中；`preview-tags` testid 在（PreviewToolbar.vue:49） | ✓ |
| 1074 | §1 L38＋§6 L187 | shared-work|cross-artist|share-special、image_class 族、delete-original 族（src/）实测 0 命中；`work_participant`（002:5）在；乙段引用 @B06 seq 738 待依赖口径明确 | ✓ |
| 1080 | §1 L39＋§6 L188 | title/syncTitle 族 0 命中；`work_meta.tags_json` 更新路径在（009:40-44） | ✓ |
| 1093 | §1 L40＋§6 L189 | preview-scale-*/preview-rotate/preview-zoom-out/preview-download/preview-close testid 实测全在；`Compare*.vue|Diff*.vue`=0；compare|diff|version-compare 路由 0 命中 | ✓ |
| 1106 | §1 L41＋§6 L190 | `ACTIONS` 无 restart 且七项精确；`POST /api/waterfall/refresh` 在；禁族 restart 0 命中 | ✓ |
| 1107 | §1 L42＋§6 L191 | artist-select-*/other-sources-*/manage-* testid 实测全在、artist-panel 无 supplement-*；`/api/crawl/rescan` 在；identity confirm/deny 在；`appendEvidence`（repository.js:152）在；`rescan_queue`（010:63）、`review_item`（002:10）表在→行数审计可运行 | ✓ |

16/16 均有落点与可运行断言，断言引用的符号/路由/枚举/testid 全部经实读核在。阻断不在本节。

## §2 义务段完整性（52 段逐段）

50/52 段逐句可追；2 段漏句（E1、E2）。逐段结论：

- **seq 7**（7 段）：段1→§6-176①②③④；段2→§6-176⑤＋§1 L27 依赖列（本地单图下载 @B06、画师/作品管理 @B03、原图路径保护 @B03、已锁定外链 @B05）；段4（旧 DPY 搬运不作为依据）→由 §7-1（0 生产改动）与禁族断言共同承载——断言不问出处，旧代码搬入同样被①②③拦截，判可追。**段3 漏句 → E1**。
- **seq 8**（8 段）：段1/2→§6-177①②③④＋作用域 port-pool 划界；段3→④＋⑤（seq 144 登记缺口，不发明 URL）；段5（旧上游非保留依据）→同 seq 7 段4 判法，可追。**段4 漏句 → E2**。
- **seq 16**（3 段）：「不新增统计功能/汇总入口」→①②③；「保留抓取进度、状态、运行计数、错误诊断」→④；「不把拒绝统计解释为删现存」→④ 保留面。全可追。
- **seq 28**（3 段）：缺席→①②③；「S12 安全退出与 Q316-A 失败持续重试不变」→④＋§1 L30。全可追。
- **seq 33**（3 段）：缺席→①②③④；「维持手动查看发布记录」→§1 L31（应用外行为，不建入口）；「现有启动与运行健康管理」→⑤。全可追。
- **seq 40**（3 段）：缺席→①②；「电源策略由用户配置」→①（无电源调用即由用户侧承载）；「Q280 恢复与 Q316 重试继续有效」→③＋§1 L32；「G-CAND-33=B 仍有效」→「同 §6-28」。全可追。
- **seq 44**（3 段）：缺席→①②③④；「不影响本机管理」→⑤；「已 Locked 备份/迁移」→§1 L33（@B07）。全可追。
- **seq 78**（3 段，rule 含六句）：托盘缺席→①；既有浏览器/窗口运行机制→④；GM-214→① 自启符号；S12 停止前后端→④ `/api/exit`＋§2.5；Q280 恢复与后台常驻→④ B04 链；「不能用无托盘推导关标签即停后端」→③。全可追。
- **seq 81**（3 段，rule 含六句）：缺席→①②③；保留资料→④ 五列；G-CAND-59 旁侧元数据→⑤；三句法律免责（不代表取得许可/著作权仍需遵守/壁纸用途不需要）→无行为落地义务，判可追。全可追。
- **seq 82**（3 段）：缺席→①②③；「用户自行查看发布渠道」→§1 L36；「GM-176 快照与回滚仍保持」→④（@B07 seq 774）；「不影响用户主动升级」→无行为落地义务。全可追。
- **seq 1039**（1 段，rule 含四句）：缺席→①②③④；「Q209 仅就标签与实际元数据同步生效」→⑤ preview-tags 保留。全可追。
- **seq 1074**（3 段）：三项缺席→①②③＋作用域三条划界（AI 归属建议、合作作者、缓存 unlink）；乙段→⑤ 引 @B06 seq 738；refs 为出处字段。全可追。
- **seq 1080**（3 段）：缺席→①②；「标签及真实元数据正常更新」→③。全可追。
- **seq 1093**（2 段）：撤销对照工具→①②③；「相似簇与错图审核保留查看/配对证据/操作路径」→④（@B05 M5 待依赖口径）；name 为出处字段。全可追。
- **seq 1106**（2 段）：撤销重启按钮→①②③；保留退出/自动恢复/失败重试/Q280 续接→④；「退出后不得自动拉起」→⑤；「不禁止故障自愈受控恢复」→③④＋作用域 refresh 划界。全可追。
- **seq 1107**（2 段）：撤销按钮/排队入口/u-supp-start→①②③；「后台自动补充/核查/重试继续」→§1 L42（@B04）＋④；「手动全量重扫保留、不恢复 S09 查新」→④＋§2.1 rescan 划界；「S10-1 取消、S10-2 F13」→§1 L42＋⑤；「移除 UI 前审计共享依赖、禁自动确认/清队列/删证据」→④⑤（rescan_queue 与 evidence 行数不变审计，表已核在）。全可追。

### E1（阻断）seq 7 第 6 分段（rule 第 3 句）漏句

原文：「这不是撤销源站收藏夹的公开只读浏览或其他信息抓取；若它们在已有GM业务中有独立决定，仍以已有Locked为准。」
方案行：§1 L27、§6 L176、§6 断言作用域 L163—172（九条边界）均无此句落点。违反项：义务段漏句（判定纪律 3），且与方案自设方法论冲突——方案 §7-5 明言「邻近但不禁」的边界必须先划界，本句恰是同类边界。
反例：§6-176① 的路由禁族 favorite|bookmark|like|vote 按「整段/段内分词 0 命中」判定，会把未来任何**只读**收藏浏览路由（GET 形态，该句明示不撤销、以已有 Locked 为准）判为违规；B11 用例长驻仓库、随历次 gate 复跑，将误伤他批按 Locked 新增的合法只读面。
整改方向：在 §6 作用域补该边界句，并把该族断言限定为「**写入语义**路由/导出面 0 命中」（或等价结构判法），说明只读浏览不在撤销范围。

### E2（阻断）seq 8 第 7 分段（rule 第 4 句子句 b）漏句

原文：「不把来源站热门/作品池另作后台自动抓取来源」。
方案行：§6 L177 五个子断言只覆盖路由 path 族、ACTIONS/TABS、e2e testid、替代入口，无任何触及**抓取来源面**（抓取来源注册/适配器抓取目标）的缺席断言；§1 L28 只写「不发明 URL、不新建入口」（浏览入口，非抓取来源）。
违反项：义务段漏句（判定纪律 3）。
反例：后续把热门榜/作品池挂进后台抓取来源时，B11-08 现有全部断言仍全绿，该义务句无任何拦截。
整改方向：补一条可运行断言（如扫描抓取来源注册面/适配器抓取目标枚举无 popular/pool 类目标），或在 §1/§6 明示该句由哪一批哪一符号承接并登记跨批引用三列。

## §3 结构与纪律（①—⑥）

1. **依赖顺序**：§5.1/5.2 与 `ledger/BATCH_PLAN.md` §2 L45（B11 前置＝B03/B05/B06）一致；M1 不消费任何后批产物，其引用面全部是已收口承载（§2.5 十一项逐条实读核在：lifecycle routes/exit、crawl startup register＋recover、rescan、external-links、identity confirm/deny、appendEvidence、removal）；M2 引用 @B06/@B07/@B08/@B05 M5 全部挂「未收口即待依赖」口径，与 BATCH_PLAN §6.1 L210 待依赖定义吻合。前置声称（B03 收口、B05 M1—M4 收口、M5 在途、B06 方案在审、B07 草稿未终局、B08 未开工）与 AGENTS §7.2 现状一致。无「缺提供方而排前」。见 O5 口径澄清。
2. **单一职责**：§4 四文件各一句职责，无「还…还…」句式；职责列与文件名/断言面对应。生产文件 0 新增/0 修改，残留处置写明「原承载文件内删除」。✓
3. **状态纪律**：§3 新增持有者 0；豁免名单仅 store.js/panel-stream.js 且处置为「不新增键、不读写、不改导出面」；snapshot.js `documents` Map 属工厂闭包实例态的说明与 snapshot.js:18 实读相符。测试文件声明无模块级可变状态。✓
4. **组合优先**：本批 0 生产代码；全仓 `extends` 仅存量 2 处（`tests/unit/web/exit-flow.test.js:51`、`src/server/library/rename-undo.js:6`，legacy 整改已收口，非本批新增）。✓
5. **20 KB**：四测试文件预估 5—12 KB，逼近即按「路由面/数据面/OS 宿主面」功能边界拆分；`tests/` 一并进 count=0 出口检查。✓
6. **补丁套补丁与 [选择]**：不新建排除项登记表/开关/兼容层；保留段全部承接引用、无第二套实现；§7 八条 [选择] 均有理由＋替代方案；未发现未标注的实质选择（§2.1 分词匹配细则已内联说明理由）。✓

## §4 记录卫生

- DONE 行（L214）为唯一末行 ✓；U+FFFD=0；BEL 及其它非打印 C0=0；CR=0 / LF=214，纯 LF 无混排（CR＝LF 成立）。
- 见 O1：DONE 行自指在其 L212 声明口径下完全自洽，「已知不一致」不成立（详见 O1）。

## §5 阻断与观察清单

**阻断（2）**：E1、E2（§2，均给出义务段编号、方案行、反例与缺口定位）。

**观察（5，均非阻断）**：

- **O1 记录卫生**：DONE 行自指口径＝「除末行指纹行外的整文件实测」（L212）。实测复核：36498−109＝36389 B ✓、213 行 ✓、去末行后 SHA-256=`23b4c690…f8940` 逐字命中 ✓——**DONE 行自洽，非中途登记值**。派单 §1「与盘上实测不一致」的判断不成立，系把整文件三值直接对照自斥口径所致；派单指纹行数 141 亦为同字节 cp936 解码伪差（UTF-8 实测 214 行）。计划文件本身记录卫生无缺陷；差值记账：派单 141＝GBK 伪行数、DONE 213＝除末行、实测 214＝整文件。
- **O2 扫描面限定**：§6-1074②③、§6-1080②、§6-1093② 的符号扫描未显式限定 src/；既有 `tests/integration/library/routes.test.js:104` 的 FORBIDDEN 正则含 `delete-original` 字面，且 B11 自身用例文件必含禁族字面。施工时扫描面须限定 src/＋指名文件（§6-28① 已是此写法），否则自伤/误伤。
- **O3 散文出入**：§6 作用域 L167 称「缓存清理的 fs.unlinkSync（platform/cache-governor.js、preview/cache.js）」；实读 preview/cache.js 为内存 LRU（`entries.delete`），无 unlink 调用；unlinkSync 仅 cache-governor.js:84。不影响断言可运行性，建议改词。
- **O4 待依赖执行提示**：§6-28④、§6-40③ 中「@B06 失败持续重试/下载重试仍在」在 @B06 未收口时不可测，按 §1 依赖列与 L157 全局口径落「待依赖」即可。
- **O5 依赖口径澄清**：BATCH_PLAN §2 L30「deps 是必须已收口的前置批次」仍是 B11 **施工启动**的硬前置（B05 整批、B06 均未收口）；方案 L157 已自declare不改变依赖声明，其待依赖安排只是收口判据的归属安排，不构成提前开工许可。

## §6 结论

逐 seq 覆盖（16/16）、断言可运行性、结构五项（①—⑥）、记录卫生全部成立；唯一缺口是两条义务段漏句（E1、E2），均有明确方案行、反例与整改方向。

B11_PLAN_FIRST_REVIEW_R1: FAIL/2
