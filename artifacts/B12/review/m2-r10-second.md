M2_R10_SECOND: FAIL

## 四条判定表

| seq | 原件 | 判定 | 独立证据 |
|---:|---|---|---|
| 832 | PF-004 | 未闭合 | ① 第二目标占用后设置、登记路径、图库与占用文件的最终字节均保持原状。② 普通缺源批次恢复，③ 默认调度等待 120 ms 后无待重试搬盘，④ 原登记路径读回 `ffd800bc0178ffd9`，⑤ 平层包文件按原名读回 `.mpkg=504b00e9ff019e`、`.bin=0000ffb14810`。⑥平层包自建目标清理、⑦预存空包目录保留、⑧空包根时 cwd 保持原样、⑨空图库及空子目录恢复，四个独立探针各 `# fail 0`。同一链路的多层包目录和中间项同本地名触发 F-01、F-02。 |
| 884 | PF-056 | 已闭合 | `tests/integration/b12/884-corrupt-cover-rebuilds.test.mjs:121` 证明坏 IDAT 元数据仍可读、像素解码失败、真实 GET 重建一次，随后继续命中。同轮 `884-import-hit.test.mjs:110` 实测 `importPending=true http=200 fullyDecodes=true sourceFetches=1`。`src/server/cover/generator.js:60,94,205` 为共用的可用性判定及两处读点。 |
| 907 | PF-079 | 已闭合 | 同一 SQLite 文件由两个 Node 进程依次打开。PID 38172 经人工入口得 `http=200 deferred=true force=1 active=1`，PID 37320 恢复后 `tasks=2 originalIntact=true`，第二份原图写入 `画师甲/910 p0 画师甲-1.jpg` 并完成。旧库迁移 `versionBefore=33 versionAfter=34`，既有等待行 `force=0 active=1`。`rg -n -w onStop src tests` exit 1，零命中。 |
| 945 | PF-117 | 已闭合 | `tests/integration/b12/945-real-panel.test.mjs:108,135–137` 真库、HTTP 面板、实际组件验证人工停用显示已归档及复查按钮，永久注销 `review=0`、`checked=0 restored=0`、身份保持 `archived`。`945-review-pending-disabled.test.mjs:98–111` 实测 `restore=1 review=1`，复查后身份保持 `pending_archive`。前端与后端读取同一健康记录的 `state`。 |

候选固定在 `D:/tmp/b12-m2-r10-independent/candidate`。HEAD 为 `797ed3bc5ea5181bf97aa646772b1262f803bd04`，Node 为 `v24.21.0`。从工作区复制跟踪及未忽略的未跟踪文件，清单共 6,328 项，SHA-256 为 `8bf1f58ab6267ce0f5ef82bfe0c75fb877767419125dd439f237f4eeb1b4e6f4`。归属从原件 `PF_CURRENT.json` 与 `ledger/BATCH_PLAN.csv:833,885,908,946` 核对。四条仓内用例与既有独立复查守卫合跑 28 项全通过，见 `focused-current.tap`。

**F-01 · 832 ⑥ · 真实运行缺陷。多层包目录回滚后残留自建空目标树。** `src/server/library/package-link.js:11–23,40–42,64–67` 递归规划并按父目录在前记录新建目录。`src/server/library/renamer.js:117,222` 将这份顺序直接交给 `:26–37` 的清理循环。父目录初次检查时子目录仍在，子目录清理后父目录没有再处理。

独立探针在第一个画师包目录内放置 `book/part/page/` 及二进制 `.mpkg/.bin`，第二个画师旧目录缺失。真实 PUT 返回 500 `ENOENT`，原路径与三份文件字节恢复，但包根多出 `FirstNew/` 和 `FirstNew/book/`，`832-nested-candidate.tap` 为 exit 1、`# fail 1`。临时单点诊断仅反转目标目录遍历顺序，同一探针 `# fail 0`，见 `832-nested-countercheck.tap`。

**F-02 · 832 ②④ · 真实运行缺陷。中间画师的显示名变了、本地目录名相同，整批回滚被中断。** `src/server/identity/names.js:25–38` 会把两个不同的来源显示名纳入清单，`src/server/library/naming.js:44–57` 将 `Middle:Local`、`Middle?Local` 映射到同一 `Middle_Local`。`renamer.js:69,191` 对这一项返回 `ok:true, renamed:false`，没有实际搬移记录。`:206–217` 仍把它加入完成清单，回滚走到 `:225` 迭代 `undefined`，较早已搬的画师未获复原。

独立探针用第一项实搬、第二项同本地名、第三项缺源。真实 PUT 返回 500 `prior.moves is not iterable`，SQL 已回滚为 `FirstOld/912341 p0.jpg`，磁盘只剩 `FirstNew/912341 p0 FirstNew.jpg`。`832-local-name-candidate.tap` 为 exit 1、`# fail 1`。临时单点诊断让 `renamed:false` 项不进入完成清单，同一探针 `# fail 0`，见 `832-local-name-countercheck.tap`。

两条可在隔离副本按原样复跑。

```powershell
Set-Location D:/tmp/b12-m2-r10-independent/variant
node --test --test-concurrency=1 --test-reporter=tap --test-name-pattern=832-5-nested-package 832-independent.test.mjs
node --test --test-concurrency=1 --test-reporter=tap --test-name-pattern=832-2-middle-same-local-name 832-independent.test.mjs
```

## 门禁表

门禁在候选副本运行。构建先于串行全量，保留真实浏览器用例所需静态产物。日志均位于 `D:/tmp/b12-m2-r10-independent`。

| 门禁 | 实际输出 |
|---|---|
| `node --test --test-concurrency=1 --test-reporter=tap` | exit 0，`# tests 2303 / # pass 2302 / # fail 0 / # skipped 1`，末行 `# duration_ms 349415.9668`，`full.log`。 |
| `node node_modules/vite/bin/vite.js build`（`package.json` 的 `vite build`） | exit 0，`✓ built in 16.28s`，`build.log`。 |
| `src,tests` 的 12 个代码后缀 `>20000 B` | `SCANNED=1244 CODE_COUNT=0 MAX=19912`，最大 `tests/integration/misc-search/526-batch-persist.test.js`，`size.log`。 |
| `node tools/verify-batch-plan.mjs` | exit 0，`PASS V1–V7`。 |
| `node tools/verify-schedule.mjs` | exit 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。 |
| `node tools/verify-batch-table.mjs B12` | exit 0，`PASS BATCH-TABLE B12`，148 已实现 / 3 待依赖 / 11 未实现。 |
| `node tools/verify-readers.mjs` | exit 0，`PASS ZERO-READER keys=1759`。 |
| `node tools/export-contract.mjs --seqs 832,884,907,945 --out D:/tmp/b12-m2-r10-independent/contract.json` | exit 0，`SNAPSHOT modules=434 seq=251/4 missing=0 state=20`。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | exit 0，`status=PASS_PACKAGE_CHECKS_ONLY files=102 G=536 nonG=572 zip_compared=true`。 |

## 重犯注入证据

在 `variant` 中运行 `python -B D:/tmp/b12-m2-r10-independent/probes.py` 与 `extra-probes.py`。832 使用本轮独立编写的 `832-independent.test.mjs`，以真实设置 HTTP 入口、临时 SQLite、真实文件系统和生产默认调度取证。每个注入只有一个修改点，执行后恢复原始字节。`-green.tap`、`-red.tap`、`-repo-red.tap` 及同名 `.exit` 文件均保留。

| 场景 | 回退点 | 实际红绿 |
|---|---|---|
| 832 ⑥ 自建空包目录 | `renamer.js:222` 只将图库目标传给清理函数。 | 绿 `# fail 0`，红留下 `packages/FirstNew/`，独立与仓内探针各 `# fail 1`，日志前缀 `832-6`。 |
| 832 ⑦ 预存空包目录 | `renamer.js:117` 把已配置包根下按新名拼出的路径混入待清理目录。 | 绿保留 `["FirstNew/"]`，红变 `[]`，独立与仓内探针各 `# fail 1`，前缀 `832-7`。 |
| 832 ⑧ 空包根与 cwd | `renamer.js:117` 在包根为空时把按新名拼出的相对路径混入待清理目录。 | 绿保留 `["FirstNew/","sentinel=81ca7e"]`，红只剩 `["sentinel=81ca7e"]`，独立与仓内探针各 `# fail 1`，前缀 `832-8`。 |
| 832 ⑨ 第一位画师仅有空目录 | `renamer.js:220–221` 恢复空移动集跳过回滚。 | 绿含 `FirstOld/empty-group/`，红留在 `FirstNew/empty-group/`，独立与仓内探针各 `# fail 1`，前缀 `832-9`。 |
| 832 ③ 默认调度 | `http/routes.js:103` 将 `renameArtistFolderOnce` 换回可安排后台重试的 `renameArtistFolder`。 | 独立与仓内探针各 `# fail 1`，`832-mut-default-retry*.tap`。当前两条均绿。 |
| 884 | `cover/generator.js:64` 改回只读元数据。另一次在 `:206` 禁用导入等待期缓存命中分支。 | 坏 IDAT 用例与等待期 200 用例各产生一个失败，`884-mut-pixels.tap`、`884-mut-import-hit.tap`。当前两条均绿。 |
| 907 | `download/repository.js:265` 将持久写入的 `force` 固定为 0，重复两进程验证。 | 首进程 `force=0`，重启后 `tasks=1`、exit 1，`907-mut-force-before.tap`、`907-mut-force-after.tap`。当前 `force=1 tasks=2`、两进程均 exit 0。 |
| 945 | `SourceManagerModal.vue:138` 恢复缺健康字段也允许复查。另一次 `:45` 将独立复查条件改为 `v-else-if`。 | 缺字段显示 1 个复查按钮，待确认加停用隐藏复查按钮，两次各 `# fail 1`，`945-mut-undefined.tap`、`945-mut-pending.tap`。当前两项均绿。 |

## 结构与越界

- **依赖、状态与继承。** 与 r8 的固定副本相比，源码仅 `src/server/library/package-link.js`、`src/server/library/renamer.js` 变化，另有四份 832 用例新增或变更。按实际 diff 与调用方核对，零新增 `extends`，`rename-undo.js:6` 沿用既有类型。`created` 在每次 `planPackageLink` 调用内创建，`pendingRename` 属改名器实例。`@state-holder archived-review` 的登记与 `http/routes.js:123–124,148–151` 的闭包读写一致。归属快照未显示新增状态持有者。
- **832。** 唯一搬回路径为 `rename-undo.js:21–25` 的 `undoMoves`，在改名失败、移动中断、批回滚使用，当前没有二次 `doRename`。包根实际创建事实只由 `package-link.js:53,62–67` 产生，改名器从 `:117` 消费。批清理的目录遍历产生 F-01。批次记录把成功返回和实际搬移当成同一件事，触发 F-02。单次失败分支调用 `link.discard()` 后又遍历 `targetDirs.slice(1)`，见下方 W-03。
- **884。** 正常读与导入等待期由同一 `readUsableCache` 判定，读者分别是 `cover/generator.js:94,205`。坏缓存移除与重建沿既有缓存生成链。
- **907。** `library/routes.js:90–100` → `download/redownload.js:5–8` → `download/service.js:249`，人工重下复用卡片下载准入，文件名占用由同一分配逻辑处理。握有等待记录的是下载仓储，迁移 034 新增持久列。`wiring/download-domain.js:52–60` 公开面与 HEAD 字节一致，SHA-256 为 `3ae1b34df9a1c1f417facb493f316d7148c179f02ea63ed38548ece762362124`。`onStop` 搜索零命中。
- **945。** `artist-panel/query.js:43–47` 投影健康仓储记录，`http/routes.js:127,200` 和 `SourceManagerModal.vue:138` 使用该 `disabled` 状态。`:38,45` 分别渲染身份恢复与健康复查。可信恢复经健康域 `probe-runner.js:120–124` 写回，身份变更复用 `applyAccountChange`。当前单账号复查入口具有真实调用方。
- **2026-11-28 旧改动及写入边界。** 11 个设置、偏好及来源优先级文件与 r4 固定基线逐字节一致，作为既有工作区内容进入全量校验，r8 至当前差异中这些文件为 0。`fill.json`、`rule-table.md`、`debt.md`、`rulings.md` 四份 SHA-256 一致。另核对 1,329 个 `src/tests/tools/ledger` 输入，现场与候选变化均为 0，见 `provenance.json`。

## WARNING

- W-01 · 全量 1 条环境跳过。`full.log:10475` 的监听失败用例所在机器的候选口均被占用，夹具无法构造所需环境。
- W-02 · 构建有 Sass 弃用及 Vite 压缩产物大于 500 kB 提示。构建 exit 0，源码体积门禁为 0。
- W-03 · `http/routes.js:90` 注释写整批预检，当前占用实际由 `renamer.js:70` 逐项发现，然后回滚前项。`renamer.js:151–155` 的 `link.discard()` 已消费同一份包根创建记录，紧随的包根循环重复尝试清理。目录多层时的实际残留见 F-01。

M2_R10_SECOND_END: closed=3/4 fail=2 warn=3
