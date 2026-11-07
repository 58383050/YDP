# B03 / M2 整改方案 r5 一审（独立只读，全文对等）

- 审核对象：`artifacts/B03/remediation-plan-m02-r5.md`（53671 B / `AFA33DC2…3DE2C6`）
- 审核会话：本 Codeg 独立只读会话（账号 `custom:workbuddy-intl2` / `deepseek-v4.1-flash-sg`），与作者会话分离；无跨会话可引用的 UUID，本报告文件名即本轮锚点。
- 审核时间：2026-11-06。
- 判据：项目最高要求五项（原文见 §9）+ 派单绑定值 + D019 原件 + `02_现行规则原件_已修正/` 经 `rule-table.md` 的 loc/plan 定位。作者自述、主控描述、旧 PASS 均未作为结论依据。

---

## 1. 绑定哈希（本席实算，全部 MATCH）

测量方式：`Get-FileHash -Algorithm SHA256` + `(Get-Item).Length`（全文件字节，UTF-8 无 BOM、LF 原样）。

| # | 文件 | 字节（期望 = 实算） | SHA-256（期望 = 实算） | 结果 |
|---:|---|---:|---|---|
| 1 | `artifacts/B03/remediation-plan-m02-r5.md`（审核对象） | 53671 = 53671 | `AFA33DC23D0A2DA26A52BB010E7E78A0D3AF7C91174D5371751A92DAF23DE2C6` | **MATCH** |
| 2 | `artifacts/B03/remediation-plan-m02-r4.md`（被修订版） | 65433 = 65433 | `85A4633D0425B1534F0498D0F277B2FC05B4184AB6B5410C2CAC108EDCBFE687` | **MATCH** |
| 3 | `artifacts/B03/remediation-plan-m02-r3.md` | 47453 = 47453 | `13465476792BDBC1DB55EA6CC01D2F81D6E87A73070E0A617AFE9B5AE9C33E3A` | **MATCH** |
| 4 | `artifacts/B03/remediation-plan-m02-second-review-r3.md`（5 项阻断源） | 59343 = 59343 | `01ED4B1B9DCCBCD121EA7C20B6A7341CA32BD1E8609963C711CE6AE6BABC770D` | **MATCH** |
| 5 | `artifacts/B03/remediation-plan-m02-first-review-r3.md` | 38267 = 38267 | `7258050E7B1C0C2D09770373EF1F8296C1118B20E2E1158BC9F9378C013BC16A` | **MATCH** |
| 6 | `artifacts/requirements/R275-GRILL-D019.md` | 8171 = 8171 | `132D157B2DE14B8F3978E8D60738584EA8A3BB03192713471556624B81563697` | **MATCH** |
| 7 | `artifacts/B03/candidates/m02-tree.txt` | 6159 = 6159 | `E4A0924955EF59BBB2A5F049BF3B6322DA2215246438F9A8DA2E801C316CDEFB` | **MATCH** |
| 8 | `artifacts/B03/fill.json`（受保护判定） | 194675 = 194675 | `3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB` | **MATCH** |
| 9 | `artifacts/B03/rule-table.md`（受保护判定） | 363663 = 363663 | `FD68AC04F3C6BD35E2A98D1F951428CECC117128486E420D1D2B163A8DCD8253` | **MATCH** |

源文件实盘 vs `m02-tree.txt`（逐项，5/5 全等，确认基线未被本方案触碰）：

| 文件 | 字节（实算/树内） | SHA-256 | 结果 |
|---|---|---|---|
| `src/server/library/renamer.js` | 9334 / 9334 | `609BADD3…BEC3268` | **MATCH** |
| `src/server/library/scanner.js` | 3639 / 3639 | `68493E99…42105B13` | **MATCH** |
| `src/server/library/naming.js` | 4147 / 4147 | `11086CA9…A385784C` | **MATCH** |
| `src/server/library/presence.js` | 1712 / 1712 | `FCEFAD95…30AFB95` | **MATCH** |
| `src/server/library/repair.js` | 4860 / 4860 | `9F379E2C…217CF53` | **MATCH** |

候选树 60 行，本轮零改动（`m02-tree.txt` 哈希与派单一致）。**注：r5 §0.2 对其成分的统计「package 2 + `src/` 26 + `tests/` 31 + `vite.config.js` 1」与实盘不符**（实算：根 4 = `package-lock.json`/`package.json`/`playwright.config.js`/`vite.config.js`，`src/` 33，`tests/` 23，合计 60）。总数正确、成分错，登记 §8 N-06。

`TARGET_EXISTS=false`：本报告落盘前 `artifacts/B03/remediation-plan-m02-first-review-r5.md` 不存在，本席独占创建，不覆盖任何在档文件。

---

## 2. 结论

**FIRST_REVIEW_FAIL**。

阻断项 **3 项**，全部由 r5 本轮新增文本引入（不是 r4 继承）：

- **R5-B01**（第 4 项）：`doRename` 完整形态的 catch 守卫 `if (createdNewDir && fsOps.existsSync(newDir))` 在本形态下**恒真**，`createdNewDir = false` 是**死存储**——`createdNewDir` 为 false 的分支不可达，且该守卫重复校验 `renamer.js:69` 已保证的不变量。r5 §1 L146/L159 对此的两处自证与事实相反。
- **R5-B02**（R3-B05 同型）：修订四回归断言（L358）要求「合并稿 §2.1 含『入库枚举唯一权威』『分配空间枚举唯一权威』」两条字面串，而它自己规定的边界段（L324/L328）实际写作「入库枚举」唯一权威 / 「合并 / 改名的分配空间枚举」唯一权威，**按字面执行必失败**；且该串在 L239（`scanner.js` 代码注释）与 L348/L358（断言自身行）出现，断言无法区分「边界段命中」与「自指命中」。
- **R5-B03**（两份相反落点）：r4 §3 R4-04 取法列（r4 L431）明写「`createdNewDir=false` 移到条件删除之后、事务之前」，r5 修订一完整形态（L119）把它放在**事务之后**；r5 §0.3 只作废 r4 L361 与 L389—390 两条 §2.2 声明，未作废 R4-04 该子句，且同时声明 R4-04「逐字不动、不改选」→ 合并稿对同一条语句存在两个相反落点。

四项必修的**功能**闭环已逐项自跑通过（§3、§4）；FAIL 全部来自第 4 项与「同一事实不得两处相反表示」，不是「功能缺」。三项均可用极小改法收口（§8 末「阻断项最小修法」），不需重做方案。

---

## 3. 四项必修逐项收口表（含自跑输出）

复刻方式：`%TEMP%` 一次性脚本（不写 `src/`、`tests/`），`doRename`/catch 逐字取 r5 §1 L85—143，`groupNames`/`rel` 取 r4 L310—317，`filePlan` 取 r4 L80—118，`moveAll`/`renameArtistFolder`/`retryPendingRename` 逐字取现盘 `renamer.js:17—30`/`:104—164`，`fsOps.renameSync` 注入第 N 次调用抛错。基线对照直接 `import` 现盘 `src/server/library/renamer.js`（只读使用）。

| 必修 | 核到的事实 | 自跑证据（原文） | 判定 |
|---|---|---|---|
| **1 `doRename` catch** | 缺陷真实存在：r4 形态 + 旧 catch（只 `rmdirSync(newDir)`）在 `moveAll` 失败后留下 `newDir/2` 空壳，第二次调用即 `target_folder_exists` | `R4_OLD_CATCH {"afterFirst":{"first":"EINJECT@1","existsNewDir":true,"existsNewSub":true,"tree":["A","New"]},"secondAttemptError":"target_folder_exists"}` | 缺陷确认 |
| 同上 | 场景①：第 1 条 `renameSync` 抛错 → `newDir`/`newDir/2` 均清除；紧接重试不再 `target_folder_exists` | `C1_FAIL {"res":{"ok":false,"continueOnOldDir":true,"pending":true,"error":"EINJECT@1"},"existsNewDir":false,"existsNewSub":false,"treeAfterFail":{"A/":"DIR","A/2/":"DIR","A/2/123 p0 A.jpg":"X"},"rmSyncCalls":0}`<br>`C1_RETRY {"retry":{"ok":true,"renamed":true,"files":1,"from":"A","to":"New"},"treeAfterRetry":{"New/":"DIR","New/2/":"DIR","New/2/123 p0 New.jpg":"X"}}` | **闭合** |
| 同上 | 质疑「`landed` 在 moveAll 内部回退后是否真为空」：两条 move、第 2 条抛错 → 第 1 条已被 moveAll 退回，`landed=[]`，无二次搬移，两文件都在旧目录 | `C1B {"res":{"ok":false,...},"existsNewDir":false,"tree":{"A/":"DIR","A/2/":"DIR","A/2/123 p0 A.jpg":"X1","A/2/456 p0 A.jpg":"X2"}}` | **成立** |
| 同上 | 质疑「`mkdirSync(dirname(m.from),{recursive:true})` 是否会把 newDir 路径误建回」：`m.from` 恒在 `oldDir` 下（`toFolderName` 把 `/` 映射为 `_`，`oldDir`/`newDir` 是同层兄弟），实测只重建 `oldDir/<sub>`，`newDir` 未被重建 | C1_RETRY 树中 `New/2/` 由后续正常流程建立，C1_FAIL 后 `existsNewDir=false`；脚本内 `mkdirSync` 入参即 `path.dirname(m.from)` | **不成立（无误建）** |
| 同上 | 场景②：事务抛错 → 文件全部退回 `oldDir`（含子目录段）、`newDir` 清除、无内容丢失、`folder.rel_path` 未变 | `C2 {"res":{"ok":false,"continueOnOldDir":true,"pending":true,"error":"TRANSACTION_FAIL"},"existsNewDir":false,"tree":{"A/":"DIR","A/2/":"DIR","A/2/123 p0 A.jpg":"X1","A/456 p0 A.jpg":"X2"},"folderRelPathAfter":"A","rmSyncCalls":0}` | **闭合** |
| 同上 | 基线对照：现盘在同一事务失败下 `oldDir` 已删、文件留在 `New`、记录未提交 | `BASE_C {"res":{"ok":false,...,"error":"TRANSACTION_FAIL"},"existsNewDir":true,"tree":{"New/":"DIR","New/456 p0 New.jpg":"IMG"}}` | 证实必修 1 必要性 |
| 同上 | 质疑「catch 内第二次 moveAll 再失败」：二阶故障下 `doRename` 的 catch 再次抛出，`renameArtistFolder` 收到失败；`newDir` 保留含 1 个文件，旧目录 1 个文件，**内容多重集不变、无递归删除** | `C6 {"res":{"ok":false,"continueOnOldDir":true,"pending":true,"error":"EINJECT@4"},"tree":{"A/":"DIR","A/2/":"DIR","A/2/456 p0 A.jpg":"X2","New/":"DIR","New/2/":"DIR","New/2/123 p0 New.jpg":"X1"},"contentMultiset":["X1","X2"],"rmSyncCalls":0}` | **不掉数据**；收敛未定义 → §8 N-03 |
| **2 残留不得假成功** | 孤儿 `.rot`：判据在事务与 `renamed:true` 之前触发，`renamed` 从未为 true，`rel_path` 未变，`.rot` 原样保留，已搬文件全部退回，`newDir` 删除 | `C3_FIRST {"res":{"ok":false,"continueOnOldDir":true,"pending":true,"error":"source_folder_residual"},"existsNewDir":false,"tree":{"A/":"DIR","A/123 p0 A.jpg.rot":"ROT-ORPHAN","A/2/":"DIR","A/2/456 p0 A.jpg":"Y"},"folderRelPath":"A"}` | **闭合** |
| 同上 | 有界重试 3 次全部 `source_folder_residual` 后 `exhausted:true`，`pending` 清空，盘上内容不变 | `C3_RETRIES {"retries":[{"ok":false,"attempts":1,...},{"ok":false,"attempts":2,...},{"ok":false,"exhausted":true,"attempts":3,"continueOnOldDir":true,"error":"source_folder_residual"}],"pendingAfter":null,"tree":{...}}` | **成立** |
| 同上 | 深层 `2/3/`：`groupNames` 只给 `2`，`filePlan` 只取 `isFile`，`2/3/x.jpg` 不进 plan → 残留判据命中，`newDir` 清除，深层内容逐字节保留 | `C4 {"res":{"ok":false,...,"error":"source_folder_residual"},"existsNewDir":false,"tree":{"A/":"DIR","A/2/":"DIR","A/2/3/":"DIR","A/2/3/123 p0 A.jpg":"DEEP"}}` | **闭合** |
| 同上 | 「孤儿 `.rot` 导致改名永久失败是否可接受」：基线同样失败且更差（`oldDir` 留 `.rot`、文件已改名落到 `New`、记录未提交 = 记录指向缺失路径），D019 未给孤儿边车清理/迁移授权 | `BASE_B {"res":{"ok":false,...,"error":"ENOTEMPTY: directory not empty, rmdir '…\\A'"},"existsNewDir":true,"tree":{"A/":"DIR","A/123 p0 A.jpg.rot":"ROT-ORPHAN","New/":"DIR","New/456 p0 New.jpg":"IMG"}}` | **可接受（非新倒退）**，不要求新增迁移机制 |
| **3 `scanner` 完整形态** | 形态与现盘 `scanner.js:11—43` 对齐：573 判据块、572 判据块、`repo.upsertFile({...})`、`result.updated.push(relPath)`、`.rot` 跳过逐字一致；仅 `relPath` 改由 `relOf` 产出两形态、`parseImageName` 增第二实参 | 逐行比对 r5 L254—278 vs `scanner.js:19—42`：差异仅 `names`→`layer.names`、`relPath` 构造、`parseImageName` 第二实参、两处行尾注释 | **一致** |
| 同上 | `parseImageName(name, new Set([folder.rel_path]))` 与 r2 合并稿一致 | `remediation-plan-m02-r2.md:208`「`const parsed = parseImageName(name, new Set([folder.rel_path]));`」 | **一致** |
| 同上 | 子目录名不进已知名集合、空子目录零记录、更深一层不枚举、`.rot` 不单独入库、不可解析进 `unattributed` 且路径含子目录段 | `SCAN_FWD {"updated":["A/2/100 p0 A.jpg","A/2/99 p0 A.jpg","A/old/7 p0 A.jpg"],"unattributed":["A/top1 p0 A.jpg","A/top2 p0 A.jpg","A/2/99999 p0 别人.jpg"],"upsertCount":3,...}`（`A/empty/` 零记录、`A/2/3/deep` 未枚举、`bad.txt` 不入列、`.rot` 不入库） | **闭合**（顺序见 §4） |
| **4 枚举边界段** | 边界段不是纯措辞：它把「入库枚举」与「分配空间枚举」的输入/输出分列，并声明二者各一处、`routes.js`/`presence.js` 零枚举；与 D019 铁律第五条（L77 一处枚举 + L78 一处合并 + L81 两处计量）一致 | 实查 `presence.js` 全文无 `readdirSync`；`repair.js:55—95` 按 plan 项逐条操作、无目录枚举；`routes.js:48` 只透传 `scanner.scan()` | **成立** |
| 同上 | D019 一字未改 | D019 实算哈希 = 绑定值 `132D157B…563697` | **成立** |
| 同上 | 但 L358 的字面断言与本段文本不符 | 见 §7.2 / R5-B02 | **不符（阻断）** |

---

## 4. 必修 3 的顺序确定性判定（单列）

**先修正派单的一处前提**：r5 形态中**顶层 names 是排序的**（L241 `entries.filter(...).map(...).sort()`），**子目录内 names 也是排序的**（L247—249 同样带 `.sort()`）。未排序的只有**层序**——`layers` 由 `for (const e of entries)` 依次 push，故「第 2 个及以后各子目录层」的先后跟随 `dir` 的 `readdirSync` 返回序。

**实测**（同一输入，仅改顶层枚举序）：

```
SCAN_FWD {"updated":["A/2/100 p0 A.jpg","A/2/99 p0 A.jpg","A/old/7 p0 A.jpg"],...,"topLevelEntriesOrder":["2","old","empty","top1 p0 A.jpg","top2 p0 A.jpg","bad.txt"]}
SCAN_REV {"updated":["A/old/7 p0 A.jpg","A/2/100 p0 A.jpg","A/2/99 p0 A.jpg"],...,"topLevelEntriesOrder":["old","2","empty","bad.txt","top2 p0 A.jpg","top1 p0 A.jpg"]}
SET_EQUAL {"updatedSetEqual":true,"unattributedSetEqual":true,"updatedOrderEqual":false}
```

**判定：非阻断。** 理由（逐条可核，不是印象）：

1. **变的是序列，不是集合**：`updatedSetEqual=true`、`unattributedSetEqual=true`；每层内仍字符串序，层内可复现。
2. **不改变任何判定**：归属（573/572）是逐文件独立判定，不依赖前序文件；`repo.upsertFile` 以 `(artist_id, rel_path)` 为键，插入序不改变任何一行内容。
3. **没有任何断言依赖顺序**：现盘 `tests/integration/library/scanner.test.js:42` 用 `r.updated.length`、`:46`/`:66` 用 `r.unattributed.includes(...)`，全为序无关；r5 新增断言（L301—304）同样是「有记录 / 含子目录段 / 零增量 / 不含」，无一断言数组相等或首元素。
4. **没有任何消费方依赖顺序**：`src` 内 `result.updated`/`result.unattributed` 只在 `scanner.js` 内产生（grep 全仓 `src` 仅 `scanner.js:26/31/41/51/63`）；`routes.js:48` 把 `scan()` 结果整体塞进 JSON，`src/web` 无任何读取；`local_file.id` 的插入序只被 `listFiles`/`listAllFiles` 的 `ORDER BY id` 反映，而这两个方法在 `src` 内**无调用方**（仅 `repository.js:90/96` 定义），`presence.check()` 用 `listAllFiles()` 但逐条 `statSync`，序无关。
5. **D019 明确把顺序排除在本裁决之外**：`R275-GRILL-D019.md:86`「子目录的排序、展示、统计口径——不由本条新增」。

**与二审 P1 不同型**：P1（`remediation-plan-m02-first-review-r2.md:188—194`、`second-review-r3.md:175—177`）是「同一输入的正确性（内容→名映射）随枚举序改变」，即**内容丢失**随枚举序发生；本处内容、记录、归属全不变，只有 JSON 数组先后。故不按 P1 判阻断。

**可选加固（不作为要求）**：若要恢复全序确定，最小改法是在构造 `layers` 前对 `entries` 排序（或对 `layers` 按 `sub` 排序）。因无规则要求、无消费方，本轮不据此判阻断。

---

## 5. r4 已通过的 5 项是否被 r5 破坏

| 检查 | 方法 | 结果 |
|---|---|---|
| §3「不改清单」vs r4 §4（r4 L439—456 / r5 L380—397，各 18 行） | 逐行 `-ceq` 全文比较 | **equal = True**（0 差异） |
| §5「五项表态」vs r4 §6（r4 L480—495 / r5 L414—429，各 16 行） | 同上 | **equal = True**（0 差异） |
| §0.1 五项判据 vs r4 §0.1（L10—16） | 同上 | **equal = True** |
| R3-B01（影子预留 + 同次配对分配） | 实体在 r4 §1 修订一（L78—118），r5 §0.3 L49 声明保留未重发；r5 未改写该段，`filePlan` 调用形态（`{standardName, oldNames, taken: new Set(), isSelf:false}`，r5 L93）与 r4 L371 一致 | **未被破坏** |
| R3-B02（`dedupeName` 迭代去重） | 实体在 r4 §1 修订二，r5 未触；r5 §3 第 9 条逐字保留「仅 r2:205 一行按 R4-02 替换 + `knownArtistNames` 加 `export`」 | **未被破坏** |
| R3-B03（删两门） | 实体在 r4 修订一 `filePlan` 第二遍（无外层 `if (taken.has)`）；r5 未触 | **未被破坏** |
| R3-B04（R2-06 取法替换 + B-05 保留区间收窄） | r5 §3 第 1、9 条逐字保留；r5 未新增第二取法 | **未被破坏** |
| R3-B05（四串八字面断言） | r5 §3 第 2 条逐字保留「T3/T4 与 B-07 处置定论」 | **未被破坏**（但 r5 自己在修订四新造了同型缺陷，见 R5-B02） |

结论：r5 对 r4 §4/§6 是**逐字节重发**，5 条阻断修法语义未变；未发现「改一个字」或「暗示不同取法」。**但** R4-04（r4 §3，r5 声明保留未重发）与 r5 修订一冲突，见 §6 与 R5-B03。

---

## 6. 最小 delta 边界核对

| r5 声明 | 实查 | 结论 |
|---|---|---|
| §0.3「§4 不改清单重发（逐字）」 | 字节比较 equal=True | **成立** |
| §0.3「§6 五项表态重发（逐字）」 | 字节比较 equal=True | **成立** |
| §0.3「§1 五项修订保留（逐字不动，未重发）」 | r4 在档字节未改（哈希 MATCH）；r5 只给行号 L63—291 | **成立（引用式，见 N-12）** |
| §0.3「§3 四项 `[选择]` 保留（逐字不动，未重发）」 | r4 在档字节未改；但 R4-04 的取法子句与 r5 L119 相反，r5 未作废该子句 | **不成立 → R5-B03** |
| §0.3 各行 r4 物理行号 | L8—16 / L18—41 / L43—59 / L63—291 / L298—304 / L308—358 / L360—391 / L393 / L395—403 / L405—410 / L412—418 / L422—433 / L437—456 / L460—474 / L478—495 逐条对照 r4 实际标题与段落边界 | **全部正确** |
| §1 只替换 r4 §2.2 的 `doRename` 块与 `scanner.js` 侧文字、§2.1 表后追加一段 | 实查 r5 的改动集合确实只有这三处（另加 §0.2/§0.3/§2/§4 的记录层重写） | **成立** |
| 「0 新文件 / 0 新执行器 / 0 旁路 / 0 兼容层 / 0 后置迁移」 | 全文 grep：`fs.watch` 0 命中；`identity→library` 仅出现在「无」的否定句（L157/394/424）；`rmSync` 仅出现在禁止句（L146/163）；唯一 `recursive: true` 是 `mkdirSync` 重建旧目录（L128），非删除 | **成立** |
| §4「仍 6 产品 + 3 测试、0 新增文件、仍 60 项」 | 「0 新增 / 60 项」成立；但「6 产品 + 3 测试」与其下枚举的 7 个文件（4 产品 + 3 测试）不自洽，且该不自洽逐字继承自 r4 §5（r4 L463—470） | **总数成立、计数不自洽 → N-07** |
| 「不预填哈希，编码席实算后重绑定」 | 与 AGENTS §5 内容层重绑定口径一致 | **成立** |

---

## 7. `[选择]` 与边界核查

### 7.1 R5-01（旧目录残留 → `source_folder_residual` 失败）

- **是否属原件/D019 未写的落地方式：是。** `02` 与 D019 只规定「改名失败 → 继续旧目录 + 有界重试」（`renamer.js:122—127`/`:154—160`）与「不覆盖、不丢图」，未规定「残留时是否允许提交事务」；「抛错走既有失败链」是实现方式，登记为 `[选择]` 正确。
- **是否被写成验收条件：否（但断言已锁定取法）。** §2 表头（L366）明写「**不作为通过条件**」，并列了 (a)—(d) 四个替代方案与不取原因；§1 修订二的 4 条是「回归断言（落 tests/…）」，属实现回归期望，不是批次验收门槛。登记 N-09：断言 1（L216）把 `ok===false` 固化为期望，若取法日后变更须同步改断言——这是任何回归断言的固有属性，不构成「必须失败」的通过条件。
- **与 R4-04「不强删、不新增清理/迁移」是否一致：一致**（盘上动作层面：残留不删、不迁、不清；失败只回退已搬文件）。**但** R4-04 的 `createdNewDir` 子句与 r5 冲突，见 R5-B03。

### 7.2 修订四字面断言（R5-B02 的证据）

`grep` 实查（UTF-8）：

- L324：`- scanner.js 的 scanFolderFiles 是「入库枚举」唯一权威：` → 不含字面串 `入库枚举唯一权威`（中间有 `」`）。
- L328：`- renamer.js 的 groupNames 是「合并 / 改名的分配空间枚举」唯一权威：` → 不含字面串 `分配空间枚举唯一权威`。
- L336：`  routes.js、presence.js 零枚举（D019 铁律第五条验收方式）。` → 含字面串 ✓。
- L358 断言要求「合并稿 §2.1 含『入库枚举唯一权威』『分配空间枚举唯一权威』『routes.js、presence.js 零枚举』三串」→ **2/3 按字面失败**。
- 且 `入库枚举唯一权威` 在 L239（`scanFolderFiles` 代码注释）与 L348/L358（断言自身行）出现 → 即便全文 grep 命中，也无法证明「§2.1 边界段命中」，属自指。
- L348 的「`scanFolderFiles` 作为『入库枚举唯一权威』只登记 1 处」同样被 L239/L348/L358 三处命中削弱。

这与 `second-review-r3.md:330` 对 R3-B05 的判定同型：「方案明确要求执行的断言，不能一边要求执行，一边以记录瑕疵带过；按字面运行会失败」。

### 7.3 边界与依赖

- 未新增文件、执行器、旁路、兼容层、后置迁移；无 `identity→library` import；无 `fs.watch`（§6 已核）。
- 模块化：四项修订全落 `renamer.js`/`scanner.js` 既有函数体；`filePlan` 以注入 `fsOps` + 传入 `taken` 可脱离 UI/DB 纯测（本席复刻即以此跑通 C1—C6，未起 UI、未起 DB）。

---

## 8. 非阻断登记

### 阻断项最小修法（供下一版直接采用，不含额外机制）

- **R5-B01**：删掉 `let createdNewDir` 与两处赋值（L86/L119）；catch 守卫保留 `if (fsOps.existsSync(newDir))` 即可——若认为「运行中目录被外部删除」是真实输入则保留该 `existsSync`，否则同属恒真判定，一并删除。功能不变（C1—C6 已证当前清理行为正确）。
- **R5-B02**：把 L358 的三串改为边界段实际文本（`「入库枚举」唯一权威` / `「合并 / 改名的分配空间枚举」唯一权威` / `routes.js、presence.js 零枚举`），并明确「只对 §2.1 边界段做核验，不对全文 grep」；或反向改边界段加字。二者取一，不得两存。
- **R5-B03**：在 §0.3 显式作废 r4 §3 R4-04 的 `createdNewDir=false 移到条件删除之后、事务之前` 子句（与 L361/L389—390 并列），或按 B01 删除该变量后同句一并失效并登记；不得一边声明 R4-04「逐字不动、不改选」、一边给出相反落点。

### 其它登记（不影响本轮结论）

| # | 事项 | 证据 | 定性 |
|---|---|---|---|
| N-01 | catch 内第二次 `moveAll` 失败（二阶故障）未定义收敛：`newDir` 保留 1 个文件、旧目录 1 个文件，后续重试会被 `target_folder_exists` 卡住 | `C6` 输出 | 不掉数据、无递归删；与现盘同型；方案以「正常失败路径」限定，建议下一版显式写为已知边界 |
| N-02 | 失败路径会丢失 `oldDir` 下的**空的一层子目录**：try 内先 rmdir 空子目录 → 残留判据抛错 → catch 只重建有文件落过的目录，`newDir/<空目录>` 又被 step(2) 删掉 | `C5 {"res":{"ok":false,...,"error":"source_folder_residual"},"emptyDirInOldAfter":false,"oldDirEntries":["123 p0 A.jpg.rot","2"],"tree":{...}}` | 无文件/记录损失；D019-2 规定子目录本身不产生记录，D019:86 不新增排序/统计口径；**不建议**为此新增重建机制（第 4 项） |
| N-03 | catch step(2)/(3) 的 `try{rmdirSync}catch{}` 若失败，`newDir` 残留 → 下次 `:69` 又卡 `target_folder_exists`，且无信号 | r5 L133/L139 | 与现盘同型；r5 已用「正常失败路径」限定，未夸大为绝对 |
| N-04 | `if (landed.length)` 守卫与直接 `moveAll(landed…)` 行为相同（空数组本就无操作） | r5 L129 | 无业务效果，非阻断；若下一版动 catch 可顺手去掉 |
| N-05 | §0.2 候选树成分统计错误（见 §1 注） | 实算 root 4 / src 33 / tests 23 | 记录层；不影响 60 项与零改动结论 |
| N-06 | §4「6 产品 + 3 测试」与其下 7 个文件（4 产品 + 3 测试）不自洽；§3 第 11 条「既有 5 个文件」后列 4 产品 + 3 测试亦不自洽 | r5 L404 vs L464—470（承 r4 L463—470）；r5 L394 承 r4 L453 | 记录层，逐字继承自 r4，非 r5 新增；建议下一版改为「4 产品 + 3 测试（本批内容变化），另 6 个在册文件范围不变」 |
| N-07 | 修订编号同形不同义：r5 §3/§5 逐字重发 r4 文本，其中「修订一/二/三/四/五」指 r3/r4 编号（如 §3 第 3 条「其代码形态被修订一替换（r3 L79—152 作废）」），与 r5 自己的「修订一—四」同名不同物 | r5 L386、L392、L425 | 记录层；建议合并稿在这些行加「（r4 修订一）」限定，避免执行席误读 |
| N-08 | 修订二把 `oldDir` 收敛段以「逐字摘自修订一」再贴一次（仅注释不同），同一规则在方案中出现两份代码文本 | r5 L184—193 vs L104—110 | 摘录非第二实现；权威形态仍是修订一，建议注明「以修订一为准」 |
| N-09 | 修订二断言 1 把 R5-01 的结果（`ok===false`）固化为回归期望 | r5 L216 | `[选择]` 已声明「不作为通过条件」，属实现回归断言固有属性；非阻断 |
| N-10 | 合并稿是 r1..r5 五个文件的拼接体，§1/§3 只给行号不重发 | r5 §0.3 L49/L57 | 可执行（r4 哈希绑定 + 行号精确），但拼接错误风险高；建议编码席落盘后按 §0.3 逐段回贴核对 |
| N-11 | 修订四推演表「单一权威计数」以「只登记 1 处」表述，而 `scanFolderFiles` 的「入库枚举唯一权威」在方案内还出现于 L239 代码注释与 L348/L358 断言行 | grep | 与 R5-B02 同源；修断言时一并收窄措辞 |
| N-12 | `presence.js`/`repair.js` 零枚举的声明与实盘一致（本次核实，非缺陷） | `presence.js` 全文无 `readdirSync`；`repair.js:55—95` 无目录枚举 | 已核，供二审复用 |

---

## 9. 五项表态

判据 = 项目最高要求（五项原文照抄）：

1. 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. 模块化：依赖单向，职责分层，领域可脱离 UI 测试。
3. 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

| # | 表态 | 依据 |
|---:|---|---|
| 1 | **成立（方案层，功能已自跑）** | 四项必修的功能闭环逐项实测：C1/C1B/C2（catch）、C3/C4（残留）、SCAN_FWD（scanner 形态）。D019 验收 1/4/5/6 的落点未变（§3 表、§4）。不新增 seq、不改 196 条判定 |
| 2 | **成立** | 改动只在 `renamer.js`/`scanner.js` 既有函数体；`filePlan`/`moveAll` 以注入 `fsOps` 可脱离 UI/DB 纯测（本轮复刻即如此）；无跨域 import、无 `fs.watch` |
| 3 | **成立（除 B03 的记录冲突）** | 失败收敛只有一处 catch；回退复用 `moveAll` 唯一权威；`scanFolderFiles` 与 `groupNames` 各一处；无新执行器/旁路/兼容层/后置迁移。**但** R4-04 与 r5 L119 对同一条语句给出两个相反落点，属「同一事实两处相反表示」，故第 3 项在记录层不成立（B03） |
| 4 | **不成立** | `if (createdNewDir && …)` 的 false 分支不可达，`createdNewDir=false`（L119）为死存储，且该守卫重复校验 `renamer.js:69` 已保证的「newDir 事先不存在」；r5 L146/L159 的两处自证与事实相反。另 L358 的字面断言针对不存在的串（B02） |
| 5 | **不成立** | 「newDir 是否该清」在 L146/L160 声称由 `createdNewDir` 一处表示，但它在本形态下是常量，不表示任何可区分事实；R4-04 与 L119 对 `createdNewDir` 落点两处相反（B03）；修订四断言串与边界段两处不一致（B02） |

**结论：五项未同时成立 → 本轮不放行。**

---

## 10. 本轮审核范围声明

- **已核**：r5 全文 430 行；r4 §0.1/§1 关键段/§2.2/§3 R4-04/§4/§5/§6；r3 二审 §2/§3.1/§5/§6；r2:196—223；D019 全文；`renamer.js`/`scanner.js`/`naming.js`/`presence.js`/`repair.js`/`repository.js:55—105`/`routes.js:19—48`；`scanner.test.js` 断言形态；`m02-tree.txt` 60 行逐项。
- **已自跑**：%TEMP% 下三个一次性脚本（r5 形态复刻 6 场景、scanner 形态双序对照、r4 形态+旧 catch 缺陷复现、现盘基线 3 场景对照）。输出原文见 §3/§4。未写 `src/`、`tests/`，未改任何在档报告与受保护判定文件。
- **未核**（明确列出，不当作已验）：
  1. 未跑 `node tools/verify-batch-plan.mjs` / `verify-schedule.mjs` / `verify-batch-table.mjs B03`（本轮方案不触 `ledger/`、`fill.json`、`rule-table.md`，三文件哈希与绑定一致）；
  2. 未跑 `npm test`（本轮无候选字节变化，`src/`/`tests/` 实盘与 `m02-tree.txt` 全等，无新断言可跑）；
  3. 未逐条复核 `02_现行规则原件_已修正/` 中 seq 565/566/567/572/573/589/590/591/593 的原文（沿用 `rule-table.md` 的 loc/plan 定位与既有两审结论；本轮只判 r5 的增量是否自洽，不重判基线规则账）；
  4. 未验证 r5 §1 修订一在 `mergeArtistFolders` 侧的任何影响（r5 未触该函数，r4 §2.2 L308—358 原样保留）；
  5. 未做 UI/E2E 验证（本轮为方案文本审核，无候选变化）。
- **效力**：只读。本报告是本轮唯一产出，不覆盖任何既有文件；`fill.json`/`rule-table.md`/`m02-tree.txt`/D019 原件零改动（哈希见 §1）。
- **结论用词**：`FIRST_REVIEW_FAIL` 仅表示本轮不放行；**一审 PASS 也只是放行资格，PASS 后仍须提交二审**，本席无权宣布最终交付 PASS。
