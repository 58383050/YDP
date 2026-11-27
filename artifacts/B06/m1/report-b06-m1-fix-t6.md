# B06 M1 整改 T6 — r19 单一根因闭环：Y 站文件名文法唯一权威 ＋ R14-1/4/5/8

## §0 r19 FAIL 与根因对照

一审全量 r19（`artifacts/B06/review/B06-m1-build-first-r19.md`）判 `PASS 10 / FAIL 4`，全部 4 项 FAIL（R14-1、R14-4、R14-5、R14-8）归并至同一根因：**Y 站文件名文法无唯一权威**。

| FAIL | 表现 | 根因/症状 |
|---|---|---|
| R14-1 | 行 1030 `ev` 漏记 tags 用例；`1030-yandere-tags-naming.test.js:75` 标题与断言不符；6 行 `loc` 锚点漂到纯标点行 | 症状（证据载体失真） |
| R14-4 | Y 改名 library 域零覆盖；`tags` 链无端到端账目证据 | 症状（覆盖缺口） |
| R14-5 | 多标签 Y 文件画师改名不生效（探针红） | 症状（功能缺陷） |
| R14-8 | Y 文件名文法三处实现、`artist` 字段双义 | 根因本体 |

## §1 红态复现

整改前实跑（探针默认根指向 r9 未修候选 `D:/tmp/b06-second-r9/isolated`）：

```
node --test D:/tmp/b06-m1/probes/r19-i4-y-rename.test.mjs
R19_I4 {"name":"yande.re 1063243 utazumi_sakurako blue_archive halo.png","parsedArtist":null,"out":null}
not ok 1
expected: 'yande.re 1063243 标准名 blue_archive halo.png'
```

`out=null`＝多标签 Y 文件 `yande.re 1063243 utazumi_sakurako blue_archive halo.png` 在画师改名时不产出新名（旧实现把 `<rest>` 当画师名整段匹配 `oldNames`，恒不命中）。

同探针在当前工作树（红态归因证据基线）同样为红（r19 绿侧摘录）：

```
node --test D:/tmp/b06-m1/probes/r19-i4-y-rename.test.mjs  （工作树侧，r19 时点）
R19_I4 {"name":"yande.re 1063243 utazumi_sakurako blue_archive halo.png","parsedArtist":"utazumi_sakurako blue_archive halo","out":null}
not ok 1
```

## §2 根因闭环与受影响面

### 2.1 Y 文法唯一权威（R14-8 / R14-5）

`src/server/library/naming.js` 是 Y 站文件名解析与改名的唯一权威（`download/naming.js` 只做构造，不再各持语义）：

- `parseImageName` Y 分支（`naming.js:88-106`）：`<rest>` 拆为 `tags` 数组（空格分隔），`artist` 恒 `null`（消除字段双义）；末标签剥离 `DEDUPE_SUFFIX`（O-05 收敛——去重后缀只从整名尾部末标签剥离，与 P/D 的 artist 段同源，不再对 `<rest>` 整段错误去尾号）。
- `YANDERE_ID_DEDUPE` 分支（`naming.js:107-119`）：`yande.re <yid>[-N].<ext>` 冲突名 `tags:[]`、`artist:null`、identity 仍指同一 yid。
- `replaceArtistName` Y 分支（`naming.js:153-165`）：按标签表 `findIndex` 匹配 `olds`；命中则替换该标签并保留 `yande.re <yid>` 前缀与其余标签；无匹配返回 `null`（不误改）；无标签追加标准名（`naming.js:156-158`）；已是标准名返回 `null`。

### 2.2 scanner 归属校验收敛（O-04）

`src/server/library/scanner.js:34-46`：Y 前缀名按唯一文法核对——有标签时 `(parsed.tags ?? []).includes(folderName)`（画师名是标签之一）；无标签时文件名不含画师信息、目录名（＝画师名＝真值）承载归属，不构成矛盾；P/D 维持 `parsed.artist === folderName`。

### 2.3 下载构造与准入（1030 / R14-4 tags 链）

- `src/server/download/naming.js:13-24` `downloadFileName` Y 分支输出 `yande.re <yid> <tags...>.<ext>`；无标签回退不留尾随空格。
- `src/server/download/service.js:186-193` `resolveCardUnit` 传入 `tags: resolved.tags ?? []`；`:209` unit 透出 `tags`。
- `src/server/download/admission.js:30-39` 准入同源调用 `downloadFileName`；`basename ≠ expected → naming_mismatch`。
- `src/server/download/card-resolver.js:87` 只透传 `found.tags`（单一权威 `metadataRepo.tagsOf`），不新建第二份标签存储。

### 2.4 覆盖补齐（R14-4）

- `tests/unit/library/naming.test.js` 补齐 Y 站多标签画师改名对位用例（多标签替换、旧别名命中、无匹配 `null`、无标签追加、冲突后缀剥离、已是标准名 `null`）＋ 解析用例（`<rest>` 拆标签表、`artist=null`）。
- `tests/integration/download/1030-tags-chain-e2e.test.js` 补齐 `tags` 参数链端到端入账用例（card → service → admission → downloadFileName → `target_rel_path` 含完整标签表）。
- `tests/unit/download/1030-yandere-tags-naming.test.js:75` 标题与断言一致：输入多标签 Y 文件、断言多标签替换。

### 2.5 账目校正（R14-1）

- `artifacts/B06/fill.json` ＋ `artifacts/B06/m1/rows-b06-all.csv`：行 1030 `ev` 补记 `tests/unit/download/1030-yandere-tags-naming.test.js`、`tests/integration/download/1030-tags-chain-e2e.test.js`；6 行漂移锚点校准（709→`admission.js:19`/`service.js:237`、710→`service.js:94`/`admission.js:41`、723→`repository.js:73`/`service.js:235`、728→`repository.js:73`/`content-key.js:5`/迁移 2 行、734→`repository.js:68`/`runner.js:18`/`runner.js:40`、737→`routes.js:4`/`runner.js:56`/`runner.js:40`/`admission.js:41`）。36 行逐锚点回读均指向承载规则的代码行；`FIELD_DIFF=0`。

## §3 绿态验证与探针结果

### 3.1 根因探针（工作树绿）

| 探针 | 命令 | 结果 |
|---|---|---|
| r19-i4-y-rename | `="D:/program files/tools/codeg-YDP"; node --test D:/tmp/b06-m1/probes/r19-i4-y-rename.test.mjs` | `pass 1 / fail 0`（`out`＝`yande.re 1063243 标准名 blue_archive halo.png`） |
| r19-1030-tags-e2e | 同 env `node --test D:/tmp/b06-m1/probes/r19-1030-tags-e2e.test.mjs` | `pass 1 / fail 0`（`target_rel_path`＝`画师甲/yande.re 1063243 banana_oekaki blue_archive halo utazumi_sakurako wet.png`） |

### 3.2 定向用例

`node --test tests/unit/library/naming.test.js tests/unit/download/1030-yandere-tags-naming.test.js tests/unit/download/1030-site-naming.test.js tests/integration/download/1030-tags-chain-e2e.test.js tests/integration/download/736-conflict-name-rescan.test.js …`（736 全组）

`tests 35 / pass 35 / fail 0`。

### 3.3 既有契约与探针（全部保持绿）

| 探针 | 结果 |
|---|---|
| Q3-1—Q3-6 六条 | 全部 `pass`/`fail 0`（6 条探针逐条跑绿） |
| r11 official-filename-rescan | 断言 `ok 1`（`unattributed:[]`、`card:not_downloaded`、`preview/reveal:null`、`created:true`）；文件级 exit 1 仅探针自身 `t.after` 关库竞态（`database is not open`），非产品断言失败（fix-t4 报告 §1.3 已挂账同型） |
| r11 dl01-cross-layer | `pass 4 / fail 0` |
| 696 duplicate-reveal | `pass 1 / fail 0` |
| boundaries | 探针自身按设计对隔离基线注入边界错误验证测试覆盖，与本次改动无关 |

### 3.4 全量 gate

`node --test`：`tests 1698 / pass 1697 / fail 0 / skipped 1`。

## §4 r9 基线以来全量 I1 累计改动申报

基线：`D:/tmp/b06-second-r9/candidate-end.json`（822 键）＋ `D:/tmp/b06-second-r9/isolated`。
覆盖面：`src/**`、`tests/**`、`artifacts/B06/fill.json`、`artifacts/B06/m1/rows-b06-all.csv`。
下表由 `node D:/tmp/b06-m1/i1-check.cjs <本报告> --emit` 实算生成后写入，不含手抄行。

<!-- I1_TABLE_START -->
| 文件 | 状态 | 字节 基线→当前 | 实测算行段 |
|---|---|---|---|
| `artifacts/B06/fill.json` | modified | 22528→24384 | L1-L293 |
| `artifacts/B06/m1/rows-b06-all.csv` | modified | 11525→13153 | L1-L38 |
| `src/server/db/migrations/025_version_attribution.sql` | added | 0→325 | L1-L5 |
| `src/server/db/migrations/026_download_task_expected_size.sql` | added | 0→332 | L1-L5 |
| `src/server/db/migrations/027_download_task_original_source.sql` | added | 0→476 | L1-L7 |
| `src/server/download/admission.js` | modified | 2111→2183 | L32-L38, L49-L55 |
| `src/server/download/card-resolver.js` | modified | 4575→4601 | L84-L90 |
| `src/server/download/domain.js` | modified | 2721→3121 | L11-L17, L36-L42, L59-L73 |
| `src/server/download/naming.js` | modified | 2820→3054 | L9-L24 |
| `src/server/download/panel.js` | modified | 955→978 | L11-L17 |
| `src/server/download/repository.js` | modified | 4127→5624 | L19-L31, L33-L42, L44-L56, L76-L82, L101-L120, L151-L158 |
| `src/server/download/service.js` | modified | 9151→10970 | L23-L29, L40-L46, L53-L59, L77-L107, L139-L151, L161-L177, L188-L202, L206-L214, L226-L232, L241-L253 |
| `src/server/download/size-admission.js` | modified | 2122→2520 | L9-L24, L29-L42, L48-L54 |
| `src/server/download/source-selection.js` | modified | 2827→3419 | L50-L68 |
| `src/server/download/version-identity.js` | modified | 1027→1257 | L1-L7, L13-L21 |
| `src/server/library/directory.js` | added | 0→437 | L1-L10 |
| `src/server/library/naming.js` | modified | 4435→7633 | L14-L30, L55-L82, L85-L129, L149-L170, L172-L177 |
| `src/server/library/renamer.js` | modified | 17393→17395 | L4-L10 |
| `src/server/library/repository.js` | modified | 4484→4706 | L67-L93, L96-L111 |
| `src/server/library/routes.js` | modified | 5344→5521 | L10-L16, L19-L33 |
| `src/server/library/scanner.js` | modified | 4464→5549 | L5-L13, L17-L25, L33-L66 |
| `src/server/main.js` | modified | 19883→19882 | L217-L223 |
| `src/server/platform/works/admission.js` | modified | 13838→13965 | L18-L24, L98-L111, L146-L152 |
| `src/server/platform/works/versions.js` | modified | 2047→4883 | L5-L32, L57-L108 |
| `src/server/waterfall/domain.js` | modified | 3936→4165 | L12-L18, L44-L52, L70-L77 |
| `src/server/waterfall/page-dates.js` | added | 0→1155 | L1-L29 |
| `src/server/waterfall/page-identity.js` | modified | 1238→1062 | L8-L15 |
| `src/server/waterfall/repository.js` | modified | 11070→10329 | L6-L16, L22-L42, L45-L69, L162-L166 |
| `tests/integration/download/1030-tags-chain-e2e.test.js` | added | 0→2169 | L1-L48 |
| `tests/integration/download/1066-alternate-full-chain.test.js` | added | 0→6414 | L1-L144 |
| `tests/integration/download/1066-alternate-size-binding.test.js` | added | 0→2618 | L1-L63 |
| `tests/integration/download/1066-pixiv-unknown-size.test.js` | modified | 5059→5271 | L104-L119 |
| `tests/integration/download/708-card-payload.test.js` | modified | 5012→5009 | L87-L93, L121-L131 |
| `tests/integration/download/710-local-complete-library-scan.test.js` | modified | 2281→11661 | L4-L14, L48-L249 |
| `tests/integration/download/719-stream-abort-no-commit.test.js` | modified | 2836→2835 | L36-L42 |
| `tests/integration/download/721-keyless-version-local-complete.test.js` | added | 0→4526 | L1-L113 |
| `tests/integration/download/726-cross-site-shared-status.test.js` | modified | 3854→3900 | L58-L64 |
| `tests/integration/download/726-keyless-share-status.test.js` | modified | 2023→2168 | L20-L28 |
| `tests/integration/download/728-keyless-version-queue.test.js` | added | 0→3941 | L1-L114 |
| `tests/integration/download/736-conflict-name-rescan.test.js` | added | 0→4811 | L1-L104 |
| `tests/integration/download/736-danbooru-prefix-match.test.js` | modified | 2909→3050 | L17-L30, L49-L55 |
| `tests/integration/download/736-deleted-preview-premise.test.js` | modified | 3490→3535 | L23-L31, L36-L42 |
| `tests/integration/download/736-download-state.test.js` | modified | 1698→1768 | L19-L31 |
| `tests/integration/download/736-keyless-current-file.test.js` | modified | 5205→5347 | L26-L34 |
| `tests/integration/download/736-keyless-version-current-file.test.js` | added | 0→2319 | L1-L36 |
| `tests/integration/download/736-per-card-status.test.js` | modified | 1448→1499 | L21-L27 |
| `tests/integration/download/736-selection-parity.test.js` | modified | 2739→2875 | L22-L50 |
| `tests/integration/download/738-deleted-redownload.test.js` | modified | 4903→4973 | L90-L102 |
| `tests/integration/download/_fixture.js` | modified | 2887→3150 | L8-L14, L34-L40, L58-L65 |
| `tests/integration/waterfall/756-pages-date-single-problem.test.js` | added | 0→1998 | L1-L43 |
| `tests/integration/waterfall/_waterfall-fixture.js` | modified | 5559→6846 | L14-L22, L37-L51, L96-L116, L123-L131 |
| `tests/integration/waterfall/dpy-filter.test.js` | modified | 2817→2816 | L38-L44 |
| `tests/integration/waterfall/routes.test.js` | modified | 5050→5114 | L42-L54 |
| `tests/integration/waterfall/view.test.js` | modified | 19726→19855 | L73-L85, L208-L220 |
| `tests/unit/download/1030-site-naming.test.js` | modified | 2149→2147 | L21-L27, L31-L37 |
| `tests/unit/download/1030-yandere-tags-naming.test.js` | added | 0→4124 | L1-L95 |
| `tests/unit/download/1066-static-version-selection.test.js` | modified | 4542→4746 | L35-L45, L88-L94 |
| `tests/unit/download/1066-streaming-transfer.test.js` | modified | 6303→6300 | L102-L108, L110-L121 |
| `tests/unit/download/720-file-read-error-retry.test.js` | modified | 3481→3480 | L20-L26 |
| `tests/unit/download/720-reject-release-retry.test.js` | modified | 3617→3616 | L69-L75 |
| `tests/unit/download/721-latest-vs-attribution.test.js` | added | 0→2179 | L1-L50 |
| `tests/unit/dpy/757-no-refresh.test.js` | modified | 1691→1690 | L16-L22 |
| `tests/unit/library/naming.test.js` | modified | 4290→6518 | L90-L151 |
| `tests/unit/waterfall/683-admitted-pages-co-death.test.js` | modified | 3659→4383 | L5-L11, L18-L28, L34-L41, L44-L53, L68-L82 |
| `tests/unit/waterfall/726-display-row-single-point.test.js` | modified | 4004→4003 | L76-L82 |
| `tests/unit/waterfall/756-recovery-fact-boundary.test.js` | modified | 1610→1712 | L17-L23 |

<!-- I1_TABLE_END -->

`node D:/tmp/b06-m1/i1-check.cjs artifacts/B06/m1/report-b06-m1-fix-t6.md` 末行：`undeclared=0 / extra_declared=0 / size_mismatch=0 / uncovered_hunks=0 / RESULT: PASS`。

## §5 Gate 与四校验器

- `node --test` 全量：`tests 1698 / pass 1697 / fail 0 / skipped 1`。
- 单文件体积机检（`src,tests` 代码后缀 > 20000 B）：`CODE_COUNT=0`。
- `node tools/verify-batch-plan.mjs` 末行 `PASS V1–V7`。
- `node tools/verify-schedule.mjs` 末行 `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。
- `node tools/verify-batch-table.mjs B06` 末行 `PASS BATCH-TABLE B06`。
- `node tools/verify-readers.mjs` 末行 `PASS ZERO-READER keys=1370`。
- `node D:/tmp/b05-fp.cjs`：`FILE=835 BYTES=58273 SHA=87eeb5df785a42546954cfbf63f8ef94e14b0608f3aa3a339f498613632bd049`。

## §6 自证与删除自检

- **依赖接口不依赖实现**：download 消费 `library/naming.js` 的导出（`parseImageName`/`identityOf`/`toFolderName`）与事件契约，不深引用内部字段；`scanner.js` 经 `identityOf` 读身份、经 `attributeVersion` 注入版本归属。**不违反**。
- **单一职责**：`library/naming.js` 全部输出只归属「本地文件名解析与画师名替换」——移走该问题则 `parseImageName`/`replaceArtistName`/`dedupeName`/`identityOf` 全部一起失效（共灭）。`scanner.js` 归属分支随「扫描归位」共灭。无「还…还…顺手…」。**不违反**。
- **组合优先于继承**：本轮新增代码 0 处 `extends`（`rg -n '\bextends\b' src` 唯一命中 `rename-undo.js:6` 为存量既有）。**不违反**。
- **状态纪律**：本轮新增 0 个全局/模块级可变状态持有者；`scanner.js` 与 `naming.js` 均为纯函数输入→输出。**不违反**。
- **单文件 ≤20 KB**：`CODE_COUNT=0`（机检实测）。
- **禁止补丁套补丁**：Y 文法只在 `library/naming.js`（解析/改名）＋`download/naming.js`（构造）两处各承载一份职责，消费方共用；无覆写、旁路、兼容层、后置迁移修缮基线。**不违反**。
- **禁止给不存在的东西加判定**：本轮删除了 t5 版 scanner 的「Y 前缀整体跳过 artist 校验」豁免分支（改为唯一文法承载的真实判定）；`parseImageName` 无不可达分支、无零调用公开面。**不违反**。
- **必须留下良好的修改空间**：后续改 Y 命名规则只需动 `download/naming.js`（构造）＋`library/naming.js`（解析/改名）两处；同一事实（文件身份）只有 `parseImageName`＋`identityOf` 一个表示。**不违反**。

**删除自检（一行）**：拿掉 `src/server/library/naming.js:88-119` 的 Y 解析两分支（或拿掉 `src/server/download/naming.js:18-21` 的 Y 构造分支）后，红态完整复现——Y 站命名退回旧格式/无法解析、736 冲突名重扫 `unattributed`、多标签改名探针 `out=null`、`1030-tags-chain-e2e` 目标路径缺标签表——即被移除的正是「Y 正式下载命名＋解析闭环」，不是无关代码。

## §7 末行

B06_M1_FIX_T6: DONE 1 / PARTIAL 0
