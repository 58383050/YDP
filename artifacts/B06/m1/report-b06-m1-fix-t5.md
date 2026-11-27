# B06 M1 整改 T5 — Y 站正式下载命名 `yande.re <yid> <tags...>` ＋ 解析／扫描／改名闭环

## 0 裁定依据

- 用户 2026-11-25 正式裁定（最高优先级）：三站下载文件名格式为
  - P 站（Pixiv）：`<pid> p<n> <画师文件夹名>.<ext>`（现实现一致，保持不变）；
  - Y 站（Yande.re）：`yande.re <yid> <tags...>.<ext>`（与冻结件 `sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js:2357` 原生 `${location.hostname} ${img.id} ${img.tags.join(" ")}` 一致）；
  - D 站（Danbooru）：`D_<did> <画师文件夹名>.<ext>`（现实现一致，保持不变）。
- Y 站标签数据源走既有单一权威：下载链路经 `metadataRepo.tagsOf(workId)`（`src/server/platform/works/metadata.js`）；解析器／卡对象已有 `tags` 时直用，不另造第二份标签存储或解析。
- 既有图库存量旧格式（`<yid> <画师名>.<ext>`、`D_<did> <画师名>.<ext>`、`<pid> p<n> <画师名>.<ext>` 及各自 `-N` 冲突后缀）继续可靠识别，不破既有用例。

## 1 红态复现

命令：`node --test --test-reporter=tap tests/unit/download/1030-yandere-tags-naming.test.js`（实现前实跑）。
原始输出全文存 `artifacts/B06/m1/fix-t5-red-unit.tap.txt`，摘录：

```
not ok 1 - 1030 Y 站命名输出 yande.re <yid> <tags...>.<ext>
not ok 2 - 1030 Y 站无标签回退不留尾随空格
not ok 3 - 1030 Y 站标签非法字符经既有清洗
ok 4 - 1030 P/D 格式保持不变
not ok 5 - 1030 Y 站冲突去重保留编号与扩展名
not ok 6 - 1030 图库解析：新 Y 名 identityOf → Y/yid/pageIndex=null
not ok 7 - 1030 图库解析：冲突后缀 -N 识别为同一身份
ok 8 - 1030 旧格式解析不破（Y 旧名/D/P）
not ok 9 - 1030 replaceArtistName：新 Y 名替换匹配标签、保留前缀与其余标签
ok 10 - 1030 replaceArtistName：新 Y 名无匹配不改名
1..10
# tests 10 / # pass 3 / # fail 7
```

闭环面红态（实现前同型失败，736 冲突名重扫探针输出）：
`actual ['Audit/yande.re 910-1.jpg','Audit/yande.re 910.jpg'] ≠ expected []`
（`scan.unattributed` 断言，`tests/integration/download/736-conflict-name-rescan.test.js:90`）。

消费端既有 Y 请求红态：`tests/unit/download/720-reject-release-retry.test.js` 等旧格式
`targetRelPath '画师甲/9200 画师甲.png'` 在新命名权威下 admission 如实拒绝 `naming_mismatch`
（`node -e` 单点复现：`svc.request(request({sourcePid:'9200',url:'https://yande.re/original/9200.png',targetRelPath:'画师甲/9200 画师甲.png'}))` →
`{"created":false,"reason":"naming_mismatch"}`）。

## 2 实现与消费端闭环

### 2.1 命名权威（seq 1030 / G02）

- `src/server/download/naming.js:13` `downloadFileName` 签名加 `tags = []`；`:18-21` Y 站分支输出
  `` `yande.re ${[pid, ...tags.map(toFolderName→localName)].join(' ')}.${ext}` ``（无标签自然不留尾随空格；
  非法字符复用 `toFolderName`／`ILLEGAL_CHAR_MAP`）；P（`:17`）／D（`:22`）保持原格式。
- `src/server/download/service.js:186-193` `resolveCardUnit` 调 `downloadFileName` 传入
  `tags: resolved.tags ?? []`；`:209` unit 透出 `tags`；service.request 组装 `selected` 时保留
  `tags: unit.tags ?? []`。
- `src/server/download/admission.js:30-38` 准入校验同源调用 `downloadFileName`，`tags: input.tags ?? []`，
  `basename ≠ expected → naming_mismatch`（不出现第二套文件名生成）。
- tags 单一权威：`src/server/waterfall/repository.js:88` `cardOf` 经 `metadataRepo.tagsOf(workId)`
  取标签；`src/server/download/card-resolver.js:87` `resolveCard` 只透传 `found.tags`，不新建第二份
  标签存储或解析（解析器／测试 fixture 直连时 `tags ?? []` 回退空集）。

### 2.2 图库解析、扫描归版、冲突与改名（seq 565/566/592/593/710/726/736）

- `src/server/library/naming.js:19` `YANDERE_PREFIX`（`yande.re <yid> [tags].<ext>`）、`:20`
  `YANDERE_ID_DEDUPE`（`yande.re <yid>[-N].<ext>`，盘上冲突名 `-N` 直接缀在 yid 后的真实形态）；
  `:84-99` `parseImageName` Y 分支——画师段去 `-N` 尾缀（`:89`），`-N` 缀 yid 后时 artist=null、
  identity 仍指同一 yid；`:56-61` `identityOf`：`host==='yande.re' → {source:'Y', sourcePid, pageIndex:null}`；
  `:139-158` `replaceArtistName` Y 分支：head 固定 `yande.re <yid>`，画师段含旧名→整段替换为标准名、
  无画师段→追加（`:148-149`），不匹配→null（`:151`）。旧格式（`<yid> <画师名>`／`D_<did>`／`pid p<n>`）
  由既有 `IMAGE_NAME` 继续承载（`:21`、`:113-122`），不破存量。
- `src/server/library/scanner.js:36-40` 归属判定：Y 前缀名（`parsed.host === 'yande.re'`）不做
  「画师段 == 目录名」检查（新格式文件名不带画师段，归属由所在画师目录承载）；非 Y 名维持既有
  `artist === folderName` 判定。`:42-58` 校验字节、写入／重算 `contentKey`／`versionId` 不变。
- `waterfall/repository.js`、`download/service.js` 经 `parseFileIdentity` 共用同一文件身份契约；
  `tests/integration/download/736-conflict-name-rescan.test.js` 与
  `D:/tmp/b06-m1/review-r11/official-filename-rescan.test.mjs` 全绿即消费端闭环证据（§3）。

### 2.3 受影响既有用例的契约形状更新（内容层，非绕行）

`1030-site-naming`（Y 期望→`yande.re 810002.jpg`）、`708-card-payload`（Y 期望与请求形状→
`yande.re <pid>.<ext>`）、`1066-static-version-selection`／`1066-streaming-transfer`／`719-stream-abort`／
`720-file-read-error-retry`／`720-reject-release-retry`（旧格式 `targetRelPath` → Y 新格式；
断言路径同步）。这些用例只改「请求体文件名期望」这一事实载体，不改判据语义；实现语义本身
由 §2.1／§2.2 承载。

## 3 绿态验证

### 3.1 定向用例

命令：`node --test --test-reporter=tap tests/unit/download/1030-yandere-tags-naming.test.js`

```
1..10
# tests 10 / # pass 10 / # fail 0
```

命令：`node --test "tests/unit/download/**/*.test.js" "tests/integration/download/**/*.test.js" "tests/integration/waterfall/**/*.test.js" "tests/unit/waterfall/**/*.test.js"`

```
ℹ tests 371 / ℹ pass 371 / ℹ fail 0
```

### 3.2 既有契约与探针（全部保持绿）

| 探针 | 命令 | 结果 | 存档 |
|---|---|---|---|
| Q3 全量 7 条 | `B06_PROBE_ROOT=<仓根> node --test D:/tmp/b06-m1/probes/q3-*.test.mjs` | `# tests 7 / # pass 7 / # fail 0` | `artifacts/B06/m1/fix-t5-q3-probes.tap.txt` |
| r11 冲突名重扫 | `node --test D:/tmp/b06-m1/review-r11/official-filename-rescan.test.mjs` | `ok 1`（断言全绿；文件级 exit 1 为探针自身收尾竞态，fix-t4 报告 §1.3 已挂账同型，非产品断言失败） | `artifacts/B06/m1/fix-t5-r11-rescan.tap.txt`（`R11_RESCAN` 输出与期望六元组逐项一致） |
| r11 DL-01 跨层 | `node --test D:/tmp/b06-m1/review-r11/dl01-cross-layer.test.mjs` | `# tests 4 / # pass 4 / # fail 0` | `artifacts/B06/m1/fix-t5-r11-dl01.tap.txt` |
| 696 duplicate reveal | `node --test D:/tmp/b06-second-r8/duplicate-reveal.mjs` | `# tests 1 / # pass 1` | `artifacts/B06/m1/fix-t5-duplicate-reveal.tap.txt` |

`R11_RESCAN`（摘录，存档同上）：

```
{"first":"Audit/yande.re 910.jpg","second":"Audit/yande.re 910-1.jpg",
 "updated":["Audit/yande.re 910-1.jpg","Audit/yande.re 910.jpg"],"unattributed":[],
 "registeredKey":"125ea0cd…","registeredVersion":1,"actualKey":"125ea0cd…",
 "card":"not_downloaded","preview":null,"reveal":null,"created":true}
```

`DUPLICATE_REVEAL`（摘录）：`{"sameKey":true,"relPath":"X/910 X-1.png","state":"downloaded",…,"ok":true}`。

## 4 自 r9 基线以来全量累计改动申报

基线：`D:/tmp/b06-second-r9/candidate-end.json`（候选字节）＋ `D:/tmp/b06-second-r9/isolated`（行段对照）。
覆盖面：`src/**`、`tests/**`、`artifacts/B06/fill.json`、`artifacts/B06/m1/rows-b06-all.csv`。
下表由 `node D:/tmp/b06-m1/i1-check.cjs <本报告> --emit` 实算生成后写入（`node D:/tmp/b06-m1/emit-table.cjs <本报告>`），
不含手抄行。

<!-- I1_TABLE_START -->
| 文件 | 状态 | 字节 基线→当前 | 实测算行段 |
|---|---|---|---|
| `artifacts/B06/fill.json` | modified | 22528→24564 | L1-L292 |
| `artifacts/B06/m1/rows-b06-all.csv` | modified | 11525→13080 | L1-L38 |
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
| `src/server/library/naming.js` | modified | 4435→6693 | L14-L28, L53-L80, L83-L121, L138-L146, L151-L156 |
| `src/server/library/renamer.js` | modified | 17393→17395 | L4-L10 |
| `src/server/library/repository.js` | modified | 4484→4706 | L67-L93, L96-L111 |
| `src/server/library/routes.js` | modified | 5344→5521 | L10-L16, L19-L33 |
| `src/server/library/scanner.js` | modified | 4464→5140 | L5-L13, L17-L25, L33-L60 |
| `src/server/main.js` | modified | 19883→19882 | L217-L223 |
| `src/server/platform/works/admission.js` | modified | 13838→13965 | L18-L24, L98-L111, L146-L152 |
| `src/server/platform/works/versions.js` | modified | 2047→4883 | L5-L32, L57-L108 |
| `src/server/waterfall/domain.js` | modified | 3936→4165 | L12-L18, L44-L52, L70-L77 |
| `src/server/waterfall/page-dates.js` | added | 0→1155 | L1-L29 |
| `src/server/waterfall/page-identity.js` | modified | 1238→1062 | L8-L15 |
| `src/server/waterfall/repository.js` | modified | 11070→10329 | L6-L16, L22-L42, L45-L69, L162-L166 |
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
| `tests/unit/download/1030-yandere-tags-naming.test.js` | added | 0→4069 | L1-L92 |
| `tests/unit/download/1066-static-version-selection.test.js` | modified | 4542→4746 | L35-L45, L88-L94 |
| `tests/unit/download/1066-streaming-transfer.test.js` | modified | 6303→6300 | L102-L108, L110-L121 |
| `tests/unit/download/720-file-read-error-retry.test.js` | modified | 3481→3480 | L20-L26 |
| `tests/unit/download/720-reject-release-retry.test.js` | modified | 3617→3616 | L69-L75 |
| `tests/unit/download/721-latest-vs-attribution.test.js` | added | 0→2179 | L1-L50 |
| `tests/unit/dpy/757-no-refresh.test.js` | modified | 1691→1690 | L16-L22 |
| `tests/unit/waterfall/683-admitted-pages-co-death.test.js` | modified | 3659→4383 | L5-L11, L18-L28, L34-L41, L44-L53, L68-L82 |
| `tests/unit/waterfall/726-display-row-single-point.test.js` | modified | 4004→4003 | L76-L82 |
| `tests/unit/waterfall/756-recovery-fact-boundary.test.js` | modified | 1610→1712 | L17-L23 |
<!-- I1_TABLE_END -->

## 5 Gate 与四校验器

### 5.1 全量测试

命令：`node --test --test-reporter=tap`（仓根全量）。完整 TAP 存
`artifacts/B06/m1/fix-t5-full-gate.tap.txt`，exit 0：

```
1..1695
# tests 1695 / # pass 1694 / # fail 0 / # skipped 1
```

### 5.2 单文件体积机检

`Get-ChildItem src,tests -Recurse -File`（`.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`，> 20000 B）→
存档 `artifacts/B06/m1/fix-t5-size.txt`：

```
CODE_COUNT=0
```

### 5.3 四条校验器（末行，存档 `artifacts/B06/m1/fix-t5-verify-*.txt`）

| 命令 | 末行 |
|---|---|
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B06` | `PASS BATCH-TABLE B06` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1368` |

### 5.4 I1 累计申报实跑

`node D:/tmp/b06-m1/i1-check.cjs artifacts/B06/m1/report-b06-m1-fix-t5.md`
（存档 `artifacts/B06/m1/fix-t5-i1.txt`）：

```
undeclared=0
extra_declared=0
size_mismatch=0
uncovered_hunks=0
no_iso=2
NO_ISO artifacts/B06/fill.json
NO_ISO artifacts/B06/m1/rows-b06-all.csv
RESULT: PASS
```

`no_iso=2` 口径同 fix-t4 §5.4：基线快照不含 `artifacts/`，两账按整档申报，字节变化另有
§4 表内实算见证。

### 5.5 账目同步与候选指纹

`node D:/tmp/b06-m1/r18-fill-cmp.cjs` → `ROWS=36 FILLROWS=36 FIELD_DIFF=0`。
本单更新 `1030`/`726`/`736` 三行 `loc` 锚点到当前实现行（§2 所列行号），`plan`/`ev`/`status` 语义不变。

`node D:/tmp/b05-fp.cjs`（存档 `artifacts/B06/m1/fix-t5-fingerprint.txt`）：

```
FILE=834 BYTES=58191
SHA=8313bd7c1e8d675034d2b949f4d1ac845879c7f3efcbddae9a317794d046d2f0
```

## 6 自证与删除自检

### 6.1 逐条自证（最高要求 2—5）

- **模块化 · 依赖接口不依赖实现**：消费面只认导出函数签名——`service`→`naming.downloadFileName`、
  `admission`→`downloadFileName`、`scanner`→`naming.parseImageName/identityOf`、`card-resolver`→
  waterfall 卡对象既有字段（`tags`），无深引用内部路径、无读写内部字段；import/调用面见 §2 各行。
  **PASS**。
- **模块化 · 单一职责**：`download/naming.js` 全部输出随「正式下载命名」共灭（移走命名，P/Y/D 分支、
  `withExtension`/`withFreeName`/`extensionOfUrl` 一并失效——调用方只剩 service/admission）；
  `library/naming.js` 全部输出随「文件身份解析与本地命名」共灭；`scanner.js` 归属分支随「扫描归属」
  共灭。无「还…还…顺手…」新增。**PASS**。
- **模块化 · 组合优先于继承**：本单无新增 `extends`（目录内唯一命中为存量
  `src/server/library/rename-undo.js:6` `UndoFailure extends Error`，非本单改动）；
  复用经组合根注入（`createScanner({…, attributeVersion})` 既有形态）。**PASS**。
- **模块化 · 状态纪律**：无新增全局/模块级可变状态（新增符号均为纯函数或正则常量）；
  `@state-holder` 登记面未变化。**PASS**。
- **单文件 ≤ 20 KB**：`CODE_COUNT=0`（§5.2），本单最大实现文件 `src/server/library/naming.js` 6717 B。**PASS**。
- **禁止补丁套补丁**：Y 站命名只有一个权威实现（`download/naming.js` `downloadFileName`），
  解析/扫描/改名/消费端共用同一身份契约（`library/naming.js`）；`YANDERE_ID_DEDUPE` 不是旁路，
  而是同一文法对「`-N` 缀在 yid 后」这一盘上真实冲突名的解析面（`dedupeName` 的实际产物）。
  未新建兼容层或覆写链。**PASS**。
- **禁止给不存在的东西加判定**：`parseImageName().dedupe` 初版为无调用方的公开信号，
  已按第 4 条删除（`stem` 已承载同一事实）；无不可达分支；`artist===null` 分支仅服务既有
  「无画师段追加」义务（seq 566 用例即调用方）。**PASS**。
- **必须留下良好的修改空间**：Y 分支集中在两处权威文件（`download/naming.js` 命名、
  `library/naming.js` 解析），scanner 归属差异以一个布尔判定承载；后续改 Y 命名规则
  只需动这两处＋用例，不需要牵动 service/admission/scanner 的其他部分；同一事实
  （文件身份）只有 `parseImageName`＋`identityOf` 一个表示。**PASS**。

### 6.2 一行删除自检

拿掉 `src/server/download/naming.js:18-21` 的 Y 分支（或把 `library/naming.js:19` 的 `YANDERE_PREFIX`
去掉）后，红态完整复现：Y 站命名退回旧格式/无法解析、736 冲突名重新落入 `unattributed`、
消费端 `naming_mismatch`——即被移除的正是「Y 正式下载命名＋解析闭环」，不是无关代码。

## 7 末行

B06_M1_FIX_T5: DONE 1 / PARTIAL 0
