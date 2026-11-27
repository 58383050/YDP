# B06 施工方案 · 一审增量 r4

判据＝项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）。本轮只判整改 r4 面＋回归面；判据回 `artifacts/B06/rule-table.md`、`D:/tmp/b06-obligations.md` 与源码，不引用 r3 结论免检。唯一交付物＝本报告；其余目录只读，未跑构建/测试/提交。

## 0 对象与指纹（相符，继续审）

| 项 | 派单 §1 | 盘上实测 | 结论 |
|---|---|---|---|
| 整文件 | 71985 B / 352 LF / `db86909d…9493` | 71985 B / 352 LF / `db86909ddee193acdb515f782a53909b109a47797c0df5236faa28c4b5859493` | 一致 |
| 正文（去末行 DONE 及其行尾 LF，与 r3 同法 70769−109＝70660 同型） | — | 71985−109＝71876 B / 351 行 / `fa97cc80773bb4077d970fcc91ff959ffdc8286873f5e2f37addf958ba8e631f` | 与末行自指一致 |
| 正文（去末行 DONE、再去行尾 LF＝派单 §1 口径） | 71875 B / 351 行 / `5b931979…b468` | 71875 B / 351 行 / `5b93197961675a2e5586c96eb97d59c7cc8a409b28522a8fcd2fc73395b8b468` | 一致 |
| 末行自指 | `PLAN_B06: DONE bytes=71876 lines=351 sha256=fa97cc80…` | 同值；全文唯一 1 处 | 一致且唯一 |
| 增量基线 | 70769 B / 351 LF / `73a22094…` | `D:/tmp/b06-r4-before.md` 实测同值 | 一致 |
| 编码卫生 | CR/BEL/C0/FFFD＝0 | CR=0、BEL=0、其他 C0=0、U+FFFD=0 | 一致 |

两套正文口径相差恰一个行尾 LF（71875 vs 71876），各自哈希均实测吻合、互不矛盾；O-R3-4 按此判定（见 §2）。

记录差异：派单 §6 写「`src/web/shell/main.js` 装配段」——盘上无此路径；方案装配权威指向 `src/server/main.js`（`plan.md:178`「装配序唯一权威说明（本行）」），已按该文件装配段（`src/server/main.js:174—180`）只读核对。属派单笔误，按盘上实际对象审，不影响判定。

## 1 R3-1 逐条结论

### 1.1 只选一条路线 — 通过

选定倒序方案；去环方案已在整改报告评估并否决（`plan-remediation-r4.md` §R3-1：依赖逐调用点下放将牵动 queue 全部写点签名，违反最高要求 5）。全文 `rg "装配序|装配说明|先建|去环|倒序"` 仅命中 4 行：`plan.md:41`、`:176`、`:178`、`:270`——三处指针＋一处唯一权威行；改前「先建 downloadQueue 再建库域」字样已从 `:41`/`:178` 删净（diff 可见），无第二种装配写法并存。

### 1.2 三步真实装配序 — 通过

权威落 `plan.md:178`（§4 `src/server/main.js` 行），每步提供/消费符号具名：

1. ①建库域基础件：`libraryRepo = createLibraryRepository(db)`、`pathConfig = createPathConfig({repo: libraryRepo, initialRoot: config.libraryRoot, fsOps})`——提供 `libraryRepo`/`pathConfig`；提升自现源 `library/routes.js:16—17`（现源核实：L16 `const repo = createLibraryRepository(db)`、L17 `const pathConfig = createPathConfig({ repo, … })` 确为 createLibraryServices 内部创建；`src/server/main.js:51` 的 `repo` 是 identityRepo，非 libraryRepo——提升属实且必要）。
2. ②建下载域：`downloadQueue = createDownloadQueue({db, libraryRepo, pathConfig, …})`——消费①产物，「此刻①已就绪」；依赖与 §2.1 契约行 `plan.md:106` 一致，依赖表未动。
3. ③接线库域：`library = createLibraryServices({db, libraryRepo, pathConfig, …, downloadQueue})`——消费①②产物；内部 `createRemoval({…, downloadQueue})`、cleanups 追加其 `clearForArtist`（`removal.js:8` 追加式注入预留，现源核实属实）。

无环：①构造输入仅 db/config/fsOps，不依赖 queue；`createRemoval` 的 cleanups 数组在构造时固化（现源 `removal.js:10—17` 核实），新序下其在 queue 之后构造，固化时已能捕获同一 queue。组合根可行性：现源 `main.js:174—180` 的 createLibraryServices 调用不含 repo/pathConfig，db/config/fsOps 均在组合根作用域。

### 1.3 装配序断言 `B06-719` — 通过

`plan.md:270`（§6-719）补具名断言 `B06-719 装配序可达与同一实例`，两条判定齐：①按 §4 main.js 行三步顺序构造可达（第②步构造 `createDownloadQueue` 时其依赖表中 `libraryRepo`/`pathConfig` 已由第①步提供）；②createRemoval cleanups 内 clearForArtist 闭包捕获的 queue 与组合根② `downloadQueue` 同一实例——同一性判据具名＝`removalQueueRef === downloadQueue`。removal 码位（现源 `removal.js:26` cleanups 循环执行点）经该闭包拿到的即同一实例。

### 1.4 `:41`/`:106`/`:176`/`:178` 同步 — 通过

`:41` 改为指针「装配序唯一权威说明＝§4 `src/server/main.js` 行」；`:106` 是 §2.1 依赖契约行（非装配说明，未在 diff，与新序一致）；`:176` routes.js 行改收注入＋指针；`:178` 为唯一权威三步。`:270` 亦为指针（「装配说明唯一在 §4」）。全文无第二处装配叙述。

## 2 观察核销（O-R3-1…4）

1. **O-R3-1 核销**：缺项文件＝`src/web/waterfall/preview-model.js`。`plan.md:197` 插入 web 表行，一句职责＝rotationOf 回退序（会话角度→card.rotAngle→0）承载，纯函数读面、不新增写口；`:209` 体积红线补登记「`preview-model.js` 现 5058 B＋回退序增量 <0.2 KB」——现源实测 5058 B 吻合。§3 该文件仍为 B05 已登记只读行（`:206` 前 §3 表未动），一致。
2. **O-R3-2 核销**：二选一选定「归 service 行」。`:107` 删净两跳过子句、改指针「入队前跳过/重建判定由 service 先判后入队承担（唯一表示＝本节版本身份行）」；`:112` 版本身份行收编「已成功且文件仍在→跳过（710/721/735）——判据＝同页存在完成行 content_key＝获选版本 content_key 且文件 present」与「已成功但文件已缺失→放行重建任务（738 重下路径）」，并把「（queue 经注入消费，不复制）」改为「（service 先判后入队，queue 不复制判定）」。跳过判定全文唯一表示在 `:112` 一处；`:104` 的 `skipped:"already_downloaded"` 是 POST 响应面，非判定表示，无冲突。
3. **O-R3-3 核销**：`:27`（§1-83）改「状态枚举＝§2.1 唯一六值」、`:256`（§6-83）改「状态＝六值枚举」；唯一定义处 `:105`（queued|running|waiting|failed|pending|done 及归属注释）未动。五态/六值措辞统一为六值。
4. **O-R3-4 核销**：末行三值逐一与盘上实测一致——bytes=71876＝71985−末行 109 B（108 字符＋行尾 LF）✓；lines=351＝正文行数 ✓；sha256 `fa97cc80…e631f`＝first-71876 B 实测哈希 ✓。派单 §1 正文口径 71875/`5b931979…` 为同一正文去行尾 LF 的切片，亦实测吻合；两口径自洽、无冲突，与 r3 实测同法（70769−109＝70660）一致。`PLAN_B06` 全文唯一。

## 3 回归面

| 项 | 实测 | 结论 |
|---|---|---|
| seq 键集合 | 两侧数字行键各 152（＝§1 76＋§6 76），Compare-Object 零差异 | 通过 |
| 断言名 | 行头断言名（`B06-<seq> <语义>`）76 个全保留、零改名；新增具名断言 1 个＝`B06-719 装配序可达与同一实例`——派单 §2.3 要求项，落 §6-719 正文，唯一消费＝该断言行 | 通过 |
| diff | `git diff --no-index --numstat`＝`11 10`，与整改声明一致；hunk 全集＝11 个声称落点（改后行号 27、41、107、112、176、178、197 插入、209、256、270、352），diff 无第 12 处 | 通过 |
| 依赖方向 | §2.1 依赖表（`:106`）与 §5.1 不在 diff；queue 仍只消费注入；service 先判后入队与 §3 queue 行「service 经 enqueue 入口」方向一致 | 通过 |
| 状态持有者 | §3 恒 8 表行（表头＋分隔＋6 持有者）两侧相等，不在 diff | 通过 |
| `[选择]` | §7 条目 13/13 两侧相等；`[选择]` 字样全文仅 §7 标题（`:326`）1 处、标题未动；§7 不在 diff | 通过 |
| 末行与编码 | `PLAN_B06: DONE` 全文唯一 1 处；CR/BEL/其他 C0/U+FFFD 全 0 | 通过 |

## 4 I1—I4

- **I1（改动完备性）**：R3-1 四处声称落点（41/176/178/270）＋四观察处置落点（27/107/112/197/209/256/末行）全部在 diff；应改未改＝无。
- **I2（原反例重走）**：原反例＝「先建 downloadQueue——其构造依赖 `libraryRepo`/`pathConfig`（`:106`）尚不存在；先建库域——`createRemoval` 构造即固化 cleanups（`removal.js:10—17`），后建 queue 追加不进既有注入行」。新序下两支均被挡：queue 不再先于库域基础件（挡住行＝`plan.md:178` ①②「此刻①已就绪」）；`createRemoval` 不再先于 queue 构造（挡住行＝`plan.md:178` ③，`downloadQueue` 经 createLibraryServices 入参直达 createRemoval）。原反例要求的声明缺口（repo/pathConfig 提升组合根）已在 `:178` ①＋`:176` 落地。转绿。
- **I3（新断言/新符号具名唯一消费）**：新具名断言 `B06-719 装配序可达与同一实例`、新判据符号 `removalQueueRef` 均具名，唯一消费＝§6-719 断言行（`:270`）；§1-719（`:41`）经「断言面＝§6-719」指向该行，无无读者新面。
- **I4（越面改动）**：diff 全集 11 落点均属整改声明面；未发现动了未审面而未声明的改动。

## 5 五项最高要求逐条表态

1. **功能完整**：PASS（本轮范围）。R3-1 闭合后义务 719（GM-088「移除一个画师文件夹时终止该画师有关的未完成抓取和下载任务」，`rule-table.md:36`／`b06-obligations.md:127—130` 义务段 2）的装配序可施工；终态/在途/回滚/事件与装配序断言齐落 §6-719 断言面。本轮为方案增量审，可运行证据以断言面承载，施工出口再验。
2. **模块化**：PASS（本轮范围）。依赖单向保持（queue 全注入消费、组合根只接线）；单一职责列补齐（`:197` 一句职责）；方案面无新增 `extends`；状态持有者恒 6 行未增未移；20 KB 红线段含 preview-model 5058 B 登记、唯一近线文件仍 WaterfallPage ≈19.7 KB 且给拆分边界。
3. **禁止补丁套补丁**：PASS。修法＝把错误装配声明改对并收单点权威（§4 一行），无覆写/旁路/兼容层/第二种装配路径。
4. **禁止给不存在的东西加判定、校验**：PASS。装配序断言有真实义务段（719）与真实码位（removal cleanups→clearForArtist，`removal.js:26`）；六值统一是对既有唯一定义的措辞对齐，未新增判定分支；§2.1 依赖表未新增无调用方注入项。
5. **必须留下良好的修改空间**：PASS。改动全 11 落点集中于既定职责位；装配说明收 §4 单点（后续调装配序只动一行）；跳过判定单一表示于 `:112`；同一事实无新增重复表示。

## 6 结论

R3-1 四项闭合 ✓；O-R3-1…4 全部核销 ✓；回归零残差 ✓；I1—I4 全过 ✓；五项在本轮范围内全成立。本轮无残留观察、无新增阻断。

B06_PLAN_FIRST_REVIEW_R4_INCREMENTAL: PASS/0
