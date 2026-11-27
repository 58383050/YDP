# B06 M1 整改 r2-K1（根因 1＋2：内容身份单一判定）

范围＝根因 1（726/728）＋根因 2（710/735）。根因 3（R4-2 / 二审 r5 的 F5）不在本单，未动。

## §1 方向与落点

| 项 | 结论 | 证据 | 说明 |
|---|---|---|---|
| 权威在哪 | 内容键就是版本事实，输入早已唯一；缺的是判定点 | `src/server/download/version-identity.js:1-20` | 任务行 `content_key`、本地行 `content_key` 均既有列，未新增字段/迁移/缓存/状态 |
| 判定点数量 | 身份判定 1 处；目标路径归属不重判身份 | `rg -n 'sameContent\(\|sameVersion\(' src/server/download` → 定义仅 `version-identity.js:7,11,13`；消费仅 `repository.js:61`、`service.js:88,93` | 消费方透传 contentKey/unit，不再各自组装比较。定名时同版本已被本地完成／`findActive` 拦下，故盘上或有效任务里的占名者必属别的版本——不另立第二套身份比较 |
| 删除自检 | 拿掉本单判定，四处旧分支即复现 N1/N2/N3 | `D:/tmp/b06-fix-k1/red-k1.txt` 末行 `# pass 0 / # fail 4` | 缺的是单次决策，不是多余机件 |
| 路径归属 | 准入后一次定名，存进任务行；落盘方只照写 | `service.js:121-126,205-212`；`writer.js:18-21` 无新分支 | writer 不再可能撞上「同名不同内容」——占用者先避开 |

## §2 seq 对照

| seq | 结论 | 证据（文件:行 / 命令＋原始输出） | 一句话 |
|---|---|---|---|
| 726 | DONE | `version-identity.js:11-19`；`repository.js:58-72`；`service.js:81-95,121-126`；用例 `tests/integration/download/726-version-in-flight-coexist.test.js:18,63` | 异键新版本命中不了旧任务（身份只认内容键），且不写回旧版路径（`-N` 另起一份，565/593 既有冲突命名），两版字节各自存活、各自登记 |
| 728 | DONE | `repository.js:56-72`；用例 `tests/integration/download/728-queue-content-identity.test.js:10` | 同内容键跨作品沿用队列中的任务（不重复建项）；异键＝另一版本，另建自己的任务与路径 |
| 710 | DONE | `service.js:78-95`；用例 `tests/integration/download/710-local-complete-library-scan.test.js:21` | 目标路径是异键文件时不再提前判否，继续按画师图库实际字节摘要核验；同内容即跳过，已下载状态原样 |
| 735 | DONE | `service.js:78-95,97-116`；用例 `tests/integration/download/735-local-complete-no-copy.test.js:38` | 同内容已在图库他处：不取件、不复制、不替换，目录快照前后一致 |

规则落点：GM-207（同内容共享状态／异版本分别管理）＝`version-identity.js:1-19`＋路径归属；GM-024／GM-287（跳过、不重复下载/复制/替换）＝`service.js:78-95`。

## §3 红 → 绿

| 项 | 命令与原始输出 |
|---|---|
| 红 | `node --test --test-reporter=tap <四用例>` → 4 例全红，尾行 `# tests 4 / # pass 0 / # fail 4`（`D:/tmp/b06-fix-k1/red-k1.txt`）。失败点即旧行为：`726…:43` `second.created` 实际 false、`728…:48` 实际 false、`710…:39`／`735…:60` 实际 true |
| 绿 | 同命令 → 尾行 `# tests 5 / # pass 5 / # fail 0`（`D:/tmp/b06-fix-k1/green-k1.txt`）。第 5 例（同路径已落旧版字节）的前态证据＝二审 r5 `version-commit` 探针 `samePath:true, after=8524a4…`，现为 `result.task.target_rel_path ≠ REL` 且旧字节不变 |
| 落盘真实性 | 两版用例走真实 `writeOriginal`（`service.js:135-136`）与真实临时库；断言读磁盘字节＋`local_file.content_key`，未用桩替换落盘 |

## §4 回归（定向；全量由主控跑）

| 命令 | 结果 |
|---|---|
| `node --test … "tests/unit/download/*.test.js" "tests/integration/download/*.test.js"` | `tests 127 / pass 127 / fail 0`（`targeted-download2.txt`） |
| 同命令扩到 library／waterfall 四个目录 | `tests 247 / pass 247 / fail 0`（`targeted-related2.txt`） |
| `tests/integration/crawl/*.test.js`（下载服务在抓取链上被注入） | `tests 100 / pass 100 / fail 0`（`targeted-crawl.txt`） |
| 单文件体积（钩子 12 后缀，`src`＋`tests`） | `CODE_FILES=768 CODE_COUNT=0 MAX=19992`；本单最大 `service.js` 9151 B |
| 结构校验器 | `PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS ZERO-READER keys=1326` |

## §5 最高要求自证（第 2—5 项）

| 项 | 自证 |
|---|---|
| 2 模块化 | 依赖单向：`version-identity.js` 只被同域 `repository/service` 消费，自己不 import 任何域模块；`download/naming.js` 只复用 `library/naming.js` 既有 `dedupeName`／`toFolderName`（原本已依赖）。单一职责：移走「版本身份」→`sameContent`/`sameVersion` 及其三处消费（队列、本地完成、路径占用）一起失效，无残余输出。无新增 `extends`。状态：未新增模块级可变状态，`taken` 是每次调用内的派生子集（盘上文件名＋有效任务路径，皆既有事实），无 `@state-holder` 新增。文件体积见 §4 |
| 3 禁补丁 | 没有第二套判定：旧 `findActive` 的 `OR content_key` 与旧 `localCompleteOf` 的提前 `return false` 是**被替换**，不是叠加；任务表 `content_key` 只由 `repository.createTask` 写，本地表只由 `library.upsertFile` 写。路径冲突沿用既有 `dedupeName`（565/593），未引入新命名体系 |
| 4 不加无主判定 | 新增两个导出都有调用方（`sameContent`→`service.js:88,93`＋`sameVersion`；`sameVersion`→`repository.js:61`）；`withFreeName` 唯一调用方 `service.js:125`。未加「以后可能」的回退：无内容键的旧形态仍走原有非空文件判定（`service.js:83`）。`targetPathFor` 无「无键早退」分支——正因如此，混合证据下不会出现「两条任务抢同一路径」的不可达死角 |
| 5 修改空间 | 一个事实一个位置：内容比较只在 `version-identity.js`；路径切分只在 `download/naming.js`（`withExtension` 与 `withFreeName` 相邻）；落盘只 `writer.js`。改「版本怎么算」只动 1 个文件，改「冲突怎么命名」只动 `withFreeName`，改「占名从哪来」只动 `takenNamesOf` |

## §6 观察（不阻断本单）

- `-N` 冲突名在 `library/scanner.js:37-43` 的严格解析下会把画师名读成「画师甲-1」→ 进 `unattributed` 清单；该命名是 565/593 既有约定（`renamer.js:47-51`、`tests/integration/library/renamer-core.test.js:196` 已按此样本验收），本单沿用未新造。若后续要消解，应改 `naming.js` 的图片名文法一处，不在下载域另起规则。
- `waterfall/repository.js:93-98,133-140` 的「当前版本 vs 旧文件」判定属瀑布读面（B05 已 PASS 的 B2），与本单的下载准入判定问的不是同一件事，未合并。
- 本单把「同作品同页两版并存」从不可达变为可达后，瀑布读面的 `matchLocalFile`（`waterfall/repository.js:59-78`）仍按 `local_file.id` 取第一份同名卡文件作 `relPath`；`ownFileIsCurrent`（`:133-139`）只把状态换到当前版本文件。故此时卡片 `relPath` 会停在先落盘的那一版，下载态已是当前版。归属与状态本身正确，`relPath` 取哪一版属根因 3／R4-2 的读面判定，本单不动，留给该单判。

B06_M1_FIX_K1: DONE 4 / PARTIAL 0
