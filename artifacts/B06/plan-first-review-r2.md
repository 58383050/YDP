# B06 施工方案一审 r2（增量）· 方案 `artifacts/B06/plan.md`

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**（原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4）。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行（见「收口判据」第二段），**不作为单批收口条件**——已实测：在功能未长齐时逐批复判，同一行会被后续批次反复推翻，判据永远补不完。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**四个子条（用户 2026-11-16 定，自即日起适用于新派单与审核；存量代码不豁免——按「存量重审两段制」执行：①登记审＝M3 方案二审 PASS 后启动的只读盘点，产出四清单［深引用/单一职责存疑/extends/未登记全局可变状态］，不阻断在途施工；②整改审＝M3 施工收口后按登记账逐项出整改方案、走两审落码。已 PASS 方案不因判据变更而失格，但存量整改方案须另走两审）**：
   - **依赖接口不依赖实现**：模块间只认导出的函数签名与事件契约；消费方不得深引用对方内部路径、不得读写对方内部字段。判定＝一审核对 import/调用面（不为此新建机检工具，守 2026-11-03「不解析散文」裁定）。
   - **单一职责**：一个模块一句话说得清「它负责什么」；描述里需要「还…还…顺手…」才算完即为屎山信号，须按功能边界拆分。判定＝方案 §4 每文件一句职责列＋一审对照实际内容，不由用户判（用户 2026-11-16 明示不参与质量抽查）。
   - **组合优先于继承**：新代码不得新增 `extends`；复用一律函数注入、事件、组合根装配（如 `createRoutes(deps)`）。
   - **状态纪律**：全局/模块级可变状态只允许方案 §3 **登记在案的持有者**（现存豁免名单：`store.js`、`panel-stream.js`；新增未登记即违规）；新逻辑优先纯函数——输入→输出、不碰外部。判定＝方案状态持有者登记表＋一审核读写方。
   **单文件上限 20 KB**（用户 2026-11-10 定，是本条的机检落地，不是外部限制，**与上述四子条并列、不得因四子条增删而弱化**）：`.git/hooks/pre-commit` `LIMIT=20000`，凡 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 超限即拒绝提交。超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。钩子原话「Split by feature before committing. Do not compress or generate around this limit.」
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

## 0 任务契约执行情况与指纹

- 允许写仅本文件（`artifacts/B06/plan-first-review-r2.md`）；其余目录只读，未跑构建/测试/提交，未改方案与源码（对源码仅做只读行级检索核对）。
- 被审对象字节级两次复核：47888 B / SHA-256 `96cb79dd15538557b5e17700bdec4fa3f737204a1950c28cb8e27b75f174dc9e`——与派单两主值逐字一致。派单元数据「277 LF」与字节级实测 LF=333 不符；基线同为 LF=333/CR=0 且本轮 diff 为 36/36 行级替换（行数守恒），B/SHA 已唯一锁定被审字节，判派单侧计数口径差异，不构成对象不符（记入本节，不入方案观察）。
- 增量基线 `D:\tmp\b06-r2-before.md`＝43801 B / SHA-256 `f397fac3847773b7a63b3a81608a3744dc2f34e91d4c3b585f7fa1dc329faa14` ✓；`git diff --no-index --numstat` 实测＝`36 36` ✓。
- 末行自指：末行（`plan.md:333`）`PLAN_B06: DONE bytes=47779 lines=332 sha256=255d05188cbc4f7650bd1df07c9c52a7b4b3d8163dfe6f552fdefd026734a679`，全文件唯一；按方案自述口径（`plan.md:331`「除末行指纹行外的整文件」）复算＝47779 B / 332 行 / 同哈希，三值全中 ✓。方案指纹为单行口径（无 `BODY:` 行，该形态见 `plan-remediation-r2.md` 末两行），与 r1 §8 已验收口径一致。
- 记录卫生：末行唯一 ✓；U+FFFD=0 ✓；非打印 C0=0 ✓；CR=0 / LF=333（行尾统一 LF、无孤立 CR；基线 CR=0 同形态）✓。

## 1 待判项逐条结论

### 2.1 阻断 1 · seq 71 负向子句缺席断言 — PASS

① 可运行：`plan.md:235`（§6-71）指名组件文件 `PreviewToolbar.vue`／`DownloadPanel.vue`（全路径由 §4 `plan.md:183/185` 定为 `src/web/waterfall/` 下），断言面＝组件源「实际取图平台」「临时回退」词面 grep 0 命中＋组件测试渲染后 DOM 与 props 中该语义节点查询为零（无专门展示位/列）。缺席断言无固定行锚，以「指名文件＋查询面」承载即可运行；`PreviewToolbar.vue` 现存（6337 B），`DownloadPanel.vue` 为本批 M2 新增。当前 `src/` 全树两词面实测＝0 命中。
② 「不新增取图平台」本身未漏：义务第 1 句负向子句的禁止对象是两事实（实际取图平台／是否临时回退）的「专门可见状态」，两词面＋DOM/props 双断言覆盖任一展示位/列反例（施工加「实际取图平台：Y（P 临时回退）」角标→词面命中且 DOM 查询>0→红）；取图行为纪律另由 §6-71 前半（P 临时失效→等待重试不降源／确认删除→降源）与 §1 行 71（`plan.md:22`）正向承载。无可达反例。
③ `displaySourceOf` 不在正式链（grep 给数）：定义 1 处＝`src/server/waterfall/sort-key.js:9`；消费 2 处＝`src/server/preview/hd.js:148`（高清预览展示来源）与 `src/server/waterfall/view.js:25`（瀑布流卡片展示来源），import 各 1（hd.js:9、view.js:7）——全部展示层；`src/server/download/` 尚不存在（B06 未施工）。§1 行 71 明示「展示层消费不进正式链」，与 §8.3（`plan.md:327` priority.js）同口径。

### 2.2 阻断 2 · seq 89／1066 的 64MiB／30s 负向断言 — PASS

① 体量构造给数：`plan.md:242`（§6-89）「构造 67,108,865 B（64MiB+1）合成原文件」＝67108864+1，算术正确、确大于 64MiB，可真实构造；断言「任务成功且产物哈希＝来源哈希（不永久失败）」可运行。
② 0 命中枚举：键集合 6 键逐字列出（`max_download_size|MAX_DOWNLOAD_SIZE|download_total_timeout|DOWNLOAD_TOTAL_TIMEOUT|67108864|30000`）；扫描面限定 `src/server/download/` 实现目录（不含文档/测试）。限定必要性实测成立——`30000` 已存在于扫描面之外（`src/server/platform/port-pool.js:36` FAIRNESS_WAIT_MS），全树扫描会自伤；`limits.js` 键集无新增归 §6-30（`plan.md:231`）承接。
③ §6-1066（`plan.md:304`）逐条 ①—⑥ 与 §6-89 条目一一对应（①≤32MiB 选原始／②小版优先保留原字节／③含 67,108,865 B 流式成功哈希相等／④键集 0 命中／⑤缩略图 sample 拒绝／⑥无阈值带宽 UI），非笼统「同 89」。

### 2.3 阻断 3 · seq 738 尾段两组断言 — PASS

① 三组零调用断言面齐备且实测命中：路由表枚举＝`library/routes.js` 仅既有 5 端点，与源码实表逐一相符——GET `/api/library/status`（`src/server/library/routes.js:32`）、POST `/api/library/root`（:38）、POST `/api/library/rescan`（:48）、POST `/api/library/redownload`（:54）、POST `/api/library/repair/:id/apply`（:71），无 DELETE 本地文件端点、无「先校验后删」新增入口；自动补回＝创建点白名单（补回任务仅由 `POST /api/restore/download` 手动勾选创建，与 §2.3 `plan.md:123`、§6-796 `plan.md:287` 一致）＋定时器/启动钩子调用 0 命中（具名面：定时器集合、启动钩子）。
② 「旧顺序保持」为可判结构：「断言卡片顺序数组与排序键保持不变、全量 sort/refilter/refresh 调用 0 命中」（`plan.md:273`）＝逐位相等的顺序数组比较＋调用面 0 命中，非散文。
③ 与 §6-716／§6-731 无重复表示：716＝产物字节哈希相等与 `.rot`（`plan.md:251`）、731＝等待/续跑（:266）各自独立事实；738 的节奏断言是 Q53 特定事实（删除态更新不触发全量重排），三者互不重复。
- 观察 O1（不阻断）：738 未单列「事件注册表枚举」字面面；事件驱动自动补回属补回任务创建调用点，被「仅由 `POST /api/restore/download` 手动勾选创建」白名单拦截（反例：订阅 `DOWNLOAD_CHANGED` 自动建补回任务→违反创建点唯一→红），无可达漏检反例，降为观察。

### 2.4 阻断 4 · seq 731 依赖指针 — PASS

① 两处符号实读命中：`src/server/platform/network-health.js:15`＝`export function isLineFault(outcome)`，:16 判 `connection|timeout|read_failed` ✓；`src/server/platform/failure.js:19`＝`export function classifyOutcome(outcome)`，temporary 集 :20—28 含 `'connection'`（:22）／`timeout`／`read_failed` ✓。方案 `plan.md:53`（§1-731）、`:110`（§2.1 失败语义）、`:266`（§6-731）三处引用与实况一致。
② 残引 grep＝0：方案全文 `connection-state` 0 处、`ping` 0 处、`networkState` 0 处（§2.1 队列契约 `plan.md:106` 已去 `networkState`）。
③ 「恢复＝退避重试探测成功，不新增恢复事件源」与 §3 一致：恢复不引入事件源/探测器/状态持有者，§3 表（`plan.md:135—140`）无新增行，:142 明示「除上表外本批不新增任何全局/模块级可变状态」；§7-3（`plan.md:314`）同口径。

### 2.5 阻断 5 · 旋转产物语义单链对齐 — PASS

① 五处同一选向 (a)（显示层旋转）：§1 行 716（`plan.md:38`）「无转码/重采样路径＋`.rot` 边车＋显示旋转沿用既有 `.rot` 机制」；§4 writer.js（:154）「原子落盘＋实时角度 `.rot` 边车写入」且 rotator.js 行已删（diff `@@ -156 +155,0`；方案全文 `rotator` 字面 0 残留，`src/` 全树 grep 亦 0）；§6-716（:251）「哈希相等与角度无关＋`.rot` 边车＋显示按既有机制」；§6-D019-4（:308）「产物字节＝来源响应字节（哈希相等）＋显示按角度旋转」并明引 §7-10；§7-1（:312）「旋转重采样不在本批范围，见 10」＋§7-10（:321）登记选向。任一处无 (b) 残留（:321 替代段为被否选项登记，属 ④ 要求）。
② 选 (a) 落实：rotator.js 重采样面已删（方案级 §4 行删除＋M1 产出 `plan.md:216` 去 rotator＋REQ-D019-4 `plan.md:98` 去 rotator；`src/` grep `rotator`＝0，无存量实现被旁挂）；`.rot` 写入与「产物字节＝来源响应字节」成立（:38/:98/:251/:308）；与 `ledger/SCHEDULE.md:266`「REQ-D019-4 @B05/B06 — 旋转只改显示，`.rot` 在下载时按实时角度写入」一致 ✓。
③ 选 (a)，(b) 专属要求（JXL 重编码约束、双重旋转不叠加声明）不适用；:321 替代段已写明 (b) 三重冲突（JXL/AVIF 重编码面、与 716/89/77 原字节断言冲突、与既有 `.rot` 显示叠加双重旋转）。
④ `[选择]` 登记：§7-10（`plan.md:321`）给理由（seq 716 原格式＋seq 89/77 原字节＋SCHEDULE 行 266＋D019-4 第 3 点显示层读法）与替代方案（产物字节重采样重编码，不取）✓。

### 2.6 四条观察闭合情况 — 全部闭合

① 依赖指针逐条实读（升级为 `文件:行` 或既有用例名；未命中项＝无）：`failure.js:19` classifyOutcome ✓｜`sort-key.js:9` displaySourceOf ✓｜`priority.js:13` createPriorityResolver ✓｜`naming.js:49` rotationSidecarOf ✓｜`repository.js:70` upsertFile ✓｜`waterfall-model.js:78` statusBadge ✓｜`path-config.js:28` 闸门注释「受影响的正式图片下载执行面在 B06」✓｜`port-pool.js:40` TIERS ✓｜`preview/hd.js:91` isAnimatable ✓｜`artist-panel/stream.js:17` CRAWL_CHANGED 事件常量区 ✓｜`preview-model.js:9` rotationState 锚注 ✓｜`cache-governor.js:22` safeKey（未导出，与「模块私有」一致）✓｜`removal.js:12` cleanups 数组体（数组 L10—16，预留注释 :8—:9「B04/B05/B06 建好后各自加一行」）✓｜`waterfall/routes.js:69` /api/waterfall/reveal ✓｜`crawl/startup.js` 同型（recover :18—19）＋既有用例 `tests/integration/crawl/page-facts-recovery.test.js`（实存 7422 B）✓｜`prefs.js:14` WATERFALL_PREF_KEYS ✓／`prefs.js:34` validatePrefValue ✓｜`library/routes.js:54` redownload 占位（:51 注释「执行与状态更新归 B06」）✓｜`tests/integration/preview/preview-cache.test.js`（实存 7186 B，§6-69 回归承担）✓。
② §1 行 71（`plan.md:22`）与 §8.3（:327）统一：正式链＝组合根注入 priority 解析器（priority.js），displaySourceOf 明示展示层不进正式链，无第二表述。
③ 体积数字：`plan.md:193` `CardActions.vue` 4172 B＝实测 4172 B ✓；`WaterfallPage.vue` 19452 B＝实测 19452 B ✓；旧值 12939 全文 0 残留。
④ 参照物补齐：§6-23（`plan.md:230`）系统磁盘错误处理保留＝§2.1 失败语义＋`B06-730` 失败即弃承接；§6-69（:234）GM-195 词面 0 命中＋`preview-cache.test.js` 回归承担；§6-77（:237）／§6-80（:239）点名高清预览段（`preview/hd.js:91`）；§6-724（:259）复用目标＝`src/web/dashboard/`（实测目录存在，含 TaskGroups.vue 等任务面板构件）。
- 观察 O2（不阻断）：§6-77/80 括注「既有解码判定」措辞与锚点实况有出入——`preview/hd.js:91` 是 `isAnimatable` 动画排除单点，解码探测属本批新增 `format.js` 职责（准确分工在 §1 行 80 `plan.md:26` 与 §4 `plan.md:162`）；参照物已点名、指针真实、断言链可运行且分工权威单一，无可达反例，降为观察。

## 2 全局回归

1. seq 覆盖 76/76：§1 表 76 行＝§6 表 76 行＝义务表 76 seq，序完全一致（机测 ORDER_MATCH=true）；义务段序未动（36/36 全为行内替换，无行移位），改动行（L22/26/28/37—39/41/53/58/68/98）逐段复核见 §1。
2. M 切分 25/20/13/16/2：`plan.md:216—220` 逐 M 计数实测 25/20/13/16/2，合计 76 ✓；§7 九项 `[选择]` 未丢未并（`plan.md:312—320` 原九项逐条在，新增第 10 项，共 10）✓。
3. §3 状态持有者表：本轮 diff 未触及（L131—143），无未登记新增——isLineFault 为 platform 纯函数、恢复＝重试探测非新状态源、`.rot` 边车为盘上产物非模块级可变状态；§4 职责列：本轮触及的 writer.js（`plan.md:154`）仍一句一职，rotator 行删除，其余职责行未动 ✓。
4. 记录卫生：末行唯一（指纹行全文件仅 `plan.md:333` 一处）、U+FFFD=0、非打印 C0=0、CR=0/LF=333（统一 LF、无孤立 CR）✓。

## 3 增量四项

- **I1 改动完备性**：五条阻断＋四条观察逐个落点均在 36/36 diff 内——阻断 1：L22/L235；阻断 2：L242/L304；阻断 3：L273；阻断 4：L53/L106/L110/L266/L314；阻断 5：L38/L98/L154/L156删/L217/L251/L308/L312/L321；观察 1：L26/28/37/39/41/53/58/68/98/104/112/129/320；观察 2：L22；观察 3：L193；观察 4：L230/234/237/239/259；指纹层：L333。应改未改＝无。
- **I2 红→绿复现**（r1 五条原始反例在当前文本下重走）：①组件加「实际取图平台：Y（P 临时回退）」→词面 grep 命中＋DOM/props 查询>0，挡于 `plan.md:235`；②保留 64MiB 硬上限或 30s 总超时→67,108,865 B 用例永久失败或键集 grep 命中，挡于 `plan.md:242`（1066 同红于 :304）；③加 DELETE API／全量重筛重排→路由白名单≠5 端点或顺序数组断言红，挡于 `plan.md:273`；④按 connection-state ping 落地/另造恢复事件源→指针已删＋导出面与定时器 0 命中断言红，挡于 `plan.md:53/110/266`；⑤产物按角度重采样→§6-716 哈希相等断言红，挡于 `plan.md:251`。
- **I3 消费端反证**：displaySourceOf 判据仅 §1 行 71 一处（展示层定位）；isLineFault/classifyOutcome 三处引用同一符号同语义（单一事实多引用，非第二套判据）；67,108,865 B 与键集权威在 §6-89，§6-1066 逐条引用；5 端点白名单仅 §6-738 一处且与源码实表相符；旋转语义权威登记 §7-10，:308 明引之；顺序数组断言仅 §6-738。无第二套判据。
- **I4 增量资格**（只记录事实）：链＝一审全量 r1 FAIL/5＋观察 4 → 整改 r2（`plan-remediation-r2.md`）→ 本轮增量 r2；增量基线指纹与 diff 归属见 §0 与 I1；本轮未重跑全量，不据此提升轮次。

## 4 结论

五条阻断全部闭合（每条已回义务段原文与源码重推，未引用上轮结论免检），四条观察全部闭合；余 2 条观察（O1 事件面承载方式、O2 §6-77/80 措辞精度）均无可达反例、不阻断。改动面内结构四项、M 切分、`[选择]` 机制、指纹口径、记录卫生均成立。

B06_PLAN_FIRST_REVIEW_R2: PASS/2
