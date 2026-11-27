# B06 施工方案 · 整改 r4

闭合一审增量 r3（`artifacts/B06/plan-first-review-r3-inc.md`，FAIL/1）唯一阻断 R3-1，并一并改净观察 O-R3-1…O-R3-4。唯一交付物＝`artifacts/B06/plan.md`（候选），本文件为唯一整改报告。

## 对象与基线

| 项 | 值 |
|---|---|
| 整改前整文件 | 70769 B / 351 LF / SHA-256 `73a2209446f4a24fc37899e471e72d76c1c74c2b12f953d2386a43d72859c63f`（派单口径，盘上实测一致） |
| 基线快照 | `D:/tmp/b06-r4-before.md`（改动前落盘，70769 B） |
| 整改后整文件 | 71985 B / 352 LF / SHA-256 `db86909ddee193acdb515f782a53909b109a47797c0df5236faa28c4b5859493` |
| diff | `git diff --no-index --numstat`＝+11/−10；hunk 全集（改后行号）＝27、41、107、112、176、178、197（插入）、209、256、270、352（末行指纹重算），无越面改动 |

## R3-1 — E06 装配序按声明顺序不可施工

**选定方案：倒序方案（派单 §1 选项 1），理由：**

- `createDownloadQueue` 的 §2.1 依赖表（libraryRepo/pathConfig/sourceSelection/naming/validator/writer/clock/publish）全部是写盘期真实消费（`library/path-config.js:28` 保存闸门、完成行唯一写点、dedupeName 冲突处理、`port-pool.js:40` tier 仲裁），去环（选项 2，`createDownloadQueue` 不持 libraryRepo、调用方按需传参）须把这些依赖逐调用点下放，牵动 queue 全部写点签名与 §2.1 契约——违反最高要求 5（小改动不得牵涉太多更改）。
- 倒序只动两件事：库域基础件两行构造提升至组合根（现源 `src/server/library/routes.js:16—17` 原地内部创建，提升为注入）；装配顺序倒转。`createRemoval` 侧沿用 `removal.js:8` 注释既有的「B04/B05/B06 建好后各自加一行」追加式注入预留，可选参数形态不变、既有调用方不破。
- 替代方案（去环）已评估并否决，候选文本中只保留倒序一种装配写法，不两种并存。

**三行真实顺序**（唯一权威装配说明落 §4 `src/server/main.js` 行；每步提供/消费符号）：

1. 组合根建库域基础件：`libraryRepo = createLibraryRepository(db)`、`pathConfig = createPathConfig({repo: libraryRepo, initialRoot: config.libraryRoot, fsOps})`（提升自现源 `library/routes.js:16—17` 内部创建）——提供 `libraryRepo`、`pathConfig`。
2. 组合根建下载域：`downloadQueue = createDownloadQueue({db, libraryRepo, pathConfig, …})`（§2.1 依赖表不变，全注入）——消费第 1 步产物。
3. 组合根接线库域：`library = createLibraryServices({db, libraryRepo, pathConfig, …, downloadQueue})`——消费第 1、2 步产物；内部 `createRemoval({…, downloadQueue})`，cleanups 追加 `(artistId) => downloadQueue.clearForArtist(artistId)`（removal.js:8 注释兑现）。

**改行号**（整改前→整改后）：41→41、176→176、178→178、269→270（197 插入一行致其后整体 +1）。

**改前/改后摘录**（节选）：

- `plan.md:41`（§1-719）
  - 改前：`装配序＝main.js 服务装配段先建 downloadQueue 再建库域，经 \`library/routes.js#createLibraryServices\` 注入`
  - 改后：`装配序唯一权威说明＝§4 \`src/server/main.js\` 行`
- `plan.md:176`（§4 routes.js 行）
  - 改前：`createLibraryServices 增 downloadQueue 参数透传 createRemoval`
  - 改后：`createLibraryServices 改收组合根注入的 libraryRepo/pathConfig（原内部创建提升至组合根，装配序见 §4 main.js 行），增 downloadQueue 参数透传 createRemoval`
- `plan.md:178`（§4 main.js 行——整改后为全文唯一权威装配说明）
  - 改前：`装配序调整：download 域服务先于库域创建，downloadQueue 经参数注入库域（removal cleanups 挂接）`
  - 改后：`装配序唯一权威说明（本行）：①建库域基础件——libraryRepo/pathConfig（提升自现源 routes.js:16—17）；②建下载域——downloadQueue（§2.1 依赖全注入，此刻①已就绪）；③接线库域——createLibraryServices({…, downloadQueue})，内部 createRemoval({…, downloadQueue})、cleanups 追加其 clearForArtist，removal 持有引用与②同一实例`
- `plan.md:269→270`（§6-719）
  - 改前：`接线＝main.js 先建 queue、经 createLibraryServices/createRemoval 注入 cleanups（§4）`
  - 改后：`装配序断言＝\`B06-719 装配序可达与同一实例\`：按 §4 main.js 行三步顺序构造可达，且 createRemoval cleanups 内 clearForArtist 闭包捕获的 queue 与组合根② \`downloadQueue\` 同一实例（removalQueueRef === downloadQueue）；装配说明唯一在 §4`

**新断言名与同一性判据**：`B06-719 装配序可达与同一实例`（落 §6-719）。判定两条：①按 §4 main.js 行三步声明顺序构造可达（第 2 步构造 `createDownloadQueue` 时其依赖表中 `libraryRepo`/`pathConfig` 已由第 1 步提供）；②createRemoval cleanups 内 clearForArtist 闭包捕获的 queue 引用与组合根第 2 步 `downloadQueue` 为同一实例（同一性断言＝`removalQueueRef === downloadQueue`）。

## 观察项处置

**O-R3-1（单一职责列表缺项）**：缺项文件＝`src/web/waterfall/preview-model.js`——rotationOf 回退序（会话角度→card.rotAngle→0）的承载文件，§4 web 修改表与体积红线段均未列行。处置两处：①§4 web 表 :196 后插入一行（改后 :197）：`rotationOf 回退序增 card.rotAngle 段（会话角度→card.rotAngle→0，纯函数读面；card.rotAngle 经卡片出料，见 §4 waterfall/repository.js 行；不新增写口）`；②体积红线段（:208→209）补登记：`preview-model.js 现 5058 B＋回退序增量 <0.2 KB`（现源实测 5058 B）。

**O-R3-2（:107 跳过子句归属）**：选定「按 service 先判后入队归入 service 行」。:107 删除「已成功且文件仍在→跳过（710/721/735）」与「已成功但文件已缺失→允许重建任务（738 重下路径）」两子句，改为指针：`入队前跳过/重建判定由 service 先判后入队承担（唯一表示＝本节版本身份行）`；:112 版本身份行把「（queue 经注入消费，不复制）」改为「（service 先判后入队，queue 不复制判定）」并收编两子句（710/721/735/738 锚点随迁，判据＝完成行 content_key＋present 原文不动）。与 §3 queue 行既有「service 经 enqueue 入口」方向一致，消除注入面歧义；跳过判定全文唯一表示在版本身份行一处。

**O-R3-3（五态/六值）**：统一为六值。:27「状态枚举＝§2.1 唯一五态」→「状态枚举＝§2.1 唯一六值」；:255→256「状态＝五态枚举」→「状态＝六值枚举」。六值定义与归属注释本就在唯一定义处 :105（pending 不落任务面板分组、done＝会话完成进 history），定义处不动，仅对齐两处引用措辞。

**O-R3-4（末行自指对齐）**：改后正文（整文件去除末行指纹行及其行尾 LF，与前轮 r3 实测同法：70769−109＝70660 同构，本轮 71985−109＝71876）重算＝71876 B / 351 LF / SHA-256 `fa97cc80773bb4077d970fcc91ff959ffdc8286873f5e2f37addf958ba8e631f`，已回填末行 `PLAN_B06: DONE bytes=71876 lines=351 sha256=fa97cc80…e631f`；终检复算盘上实测与自指三值一致，`PLAN_B06` 全文唯一。

## 五项最高要求逐条表态（本项改法自证）

1. **功能完整**：R3-1 闭合后，义务 719 的四项语义（终态/在途/回滚/事件）＋装配序全部落到 §6-719 断言面（含新增 `B06-719 装配序可达与同一实例`）；O-R3-1…O-R3-4 全部处置。是否 PASS 交二审按增量/全量流程复判，本报告不自判验收通过。
2. **模块化**：依赖单向保持——queue 仍只消费注入依赖、不经 import 取域外模块（§2.1 依赖表未动）；组合根只做接线，createLibraryServices 改收注入后消费方不深引用其内部构造；新代码零 `extends`；§3 状态持有者表未增未改（preview-model.js 仍为 B05 已登记只读行，回退序为纯函数读面）；无文件越 20 KB（preview-model 现 5058 B 已登记红线段，本批纯计划文本不产码）。
3. **禁止补丁套补丁**：修的是根因——方案声明顺序与现源 `createLibraryServices` 内部自建 repo/pathConfig 的构造事实错配；修法落在唯一装配说明一处（§4 main.js 行），:41/:270 均改为指针，未加旁路、兼容层或第二装配路径。
4. **禁止给不存在的东西加判定**：装配序断言有真实义务段（719「移除画师终止含在途」）与真实码位（`removal.js` cleanups→clearForArtist），同一性判据可运行；§2.1 依赖表未新增无调用方注入项（pendingIntake 等既有表述不动）；六值统一是对既有定义的措辞对齐，不新增判定与分支。
5. **必须留下良好的修改空间**：改动全集 11 hunk（10 行改＋1 行插），集中在既定职责位；装配说明收拢 §4 单点，后续调整装配序只动一处；跳过/重建判定单一表示在版本身份行；§1-719/§6-719 为指针与断言，不复制装配细节，同一事实无新增重复表示。

## 口径登记

- 候选整文件：bytes=71985 lines=352（LF 计数） sha256=`db86909ddee193acdb515f782a53909b109a47797c0df5236faa28c4b5859493`
- 候选正文（整文件去除末行指纹行及其行尾 LF）：bytes=71876 lines=351 sha256=`fa97cc80773bb4077d970fcc91ff959ffdc8286873f5e2f37addf958ba8e631f`
- 本报告末行指纹口径＝候选 plan.md 整文件实测（跨文件指纹，无自引用问题）；候选自身末行 `PLAN_B06` 指纹口径＝其正文去末行（plan.md:350 既有口径），终检复算一致。
- 记录卫生：本报告与候选均 CR=0、U+FFFD=0、BEL=0、其余 C0=0；末行各自唯一。末行落定后未再改动候选。

B06_PLAN_REMEDIATION_R4: DONE bytes=71985 lines=352 sha256=db86909ddee193acdb515f782a53909b109a47797c0df5236faa28c4b5859493
