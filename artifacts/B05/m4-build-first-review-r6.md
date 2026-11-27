M4_BUILD_FIRST_REVIEW_INC: PASS/0

# B05 M4 施工一审 r6（增量：整改 r5 的 S-07）

判据 = 项目最高要求（五项原文照抄）：
1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）；单文件上限 20 KB。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

日期：2026-11-17　对象：`artifacts/B05/m4-build-remediation-r5.md`（15051 B，07:37 落盘）对二审全量 r6 唯一阻断 **S-07** 的整改。
范围：只判本轮增量与 S-07；S-01—S-06／F-1／F-2 已闭合结论不重开、不推翻；不判 M4 收口。

## §0 结论与字节对照

**结论：整改 r5 的 S-07 增量成立，PASS/0。** 六条解除判据逐条有本席独立实跑证据（§2）；红→绿由本席自己摘除修法复现（§3.2），不采信整改报告 §1.5 的自证。

**本单不构成 M4 收口。** PASS 只表示「整改 r5 增量成立」；M4 第一段收口仍须**二审增量 PASS ＋ 二审全量 PASS**，本报告不得引作收口依据。

| 文件 | 改前字节 | 改前 SHA-256 | 改后字节 | 改后 SHA-256 |
|---|---:|---|---:|---|
| `src/web/waterfall/PreviewImage.vue` | 6487 | `6dda9b153017c8ea9b9ff478b0018cbb7f4a8ae5d40d646f420a8aa0097827df` | 7812 | `e0162db6347909498c6d4e6af95c01f9e4174d79a2c950cc4720865030085c51` |
| `tests/e2e/waterfall/preview.spec.js` | 13201 | `50c11932b47b020b435bb7ae63fe8cd2c53365d9ed75ec717d3c38834470f7c7` | 18040 | `6688687c9c8ae1412a4cc23fa0af34a128326e629af8ecb5c50daff5c22894b9` |
| `artifacts/B05/m4-build-report.md` | 27555 | `1012c6989ce2880cd801fd817a48b570458b13325c70c1e3c15f2dd98f330d50` | 28975 | `8ae981fe841af5a7c467fec36bdd777d702bc9b36033e5d3f1f6345a39f50d76` |
| `artifacts/B05/m4-build-remediation-r5.md` | — | — | 15051 | `186e8a9756a9d082042f168fa8b5ca041b63a6903cce8e6347839dea2cbd1b26` |

改前值取自 `m4-build-remediation-r4.md:29`／`m4-build-first-review-r5.md:28`（`m4-build-report.md`）与二审 r6 §8.1（`PreviewImage.vue`、`preview.spec.js`）的登记值，逐字一致；改后为本席 `stat`＋`sha256sum` 实算。

**未变（逐字等于二审 r6 §8.1）**：`PreviewDialog.vue` 10322 `5d4743e0…1a015e`、`preview-model.js` 5058 `94bbde49…d47faf`、`hd.js` 8860 `af8d33d1…97898a`、`cache.js` 2670 `613bcbad…869813`、`preview-keys.spec.js` 11969 `025304b2…c205e`、`waterfall.spec.js` 19939 `94ec932f…c7586a`、`tag-display.spec.js` 9667 `798772db…78a9c`、`main.js` 4717 `528d79b6…6e116`、`SettingsDialog.vue` 9438 `6dce6faa…ec20d`、`external-links.js` 2934 `2881d9f8…40aaa1`、`tag-cn.js` 976 `cbb2dd0c…cade3`。
方案 `artifacts/B05/m4-plan.md` 63664 B／`ccc746cea333c3776d4100ccd16361a346ef1bc0272e2f32eed427591a104d29`，未改。

## §1 I1—I4 四项结论

### I1 改动完备性 — PASS

整改声明的改动面＝`PreviewImage.vue`＋`preview.spec.js`＋`m4-build-report.md`＋新报告，与工作树实况一致（07:00 后 `src/`、`tests/` 仅这两个代码/测试文件被写）。六条解除判据的落点与证据见 §2，全部覆盖，无「声明改了但没落地」、无「落地了但无证据」。

### I2 红→绿复现 — PASS（本席独立摘除修法，非引述）

用临时 Vite 配置 `%TEMP%\b05-r6-red-vite.config.mjs`（mtime 07:42，现存 `/tmp`）的 `enforce:'pre'` `load()` 钩子，把
`probeUrl = URL.createObjectURL(blob); await this.canDecode(probeUrl); … probeUrl = null;` 整段替换为
`this.objectUrl = URL.createObjectURL(blob);`（即改前「立即发布」语义），只改内存输出、源码未动，产出 `/tmp/b05-r6-red-dist`（`index-E9PWts8r.js` 406180 B／`81dcae8f…c1ed3`）。
本席本次对**两棵树**各跑同一探针（现有 `dist/web` 与 red 树），原始输出见 §3.2：red 复现 `naturalWidth=0／placeholder=0／notice=null`，green 为 `imageCount=0／placeholder=1／notice=高清原图获取失败，已保留占位`；`index-Dw9bOO9A.js` 内 `canDecode` 出现 2 次、red 包 1 次（方法在、调用点被摘），与替换点吻合。

### I3 消费端反证 — PASS

- 提示唯一写点：`PreviewDialog.vue:157-160`（`onImageError` 既有文案映射），模板绑定 `:14 @error="onImageError"`；`rg "this\.notice\s*="` 在 `src/web/waterfall` 内命中仅 `PreviewDialog.vue:146`（`step()` 清提示）、`:154`（699 下载回执）、`:158`（失败文案）。
- `<img>` 只以 `objectUrl` 挂载：`PreviewImage.vue:16-26`；失败代从不写 `objectUrl`（`:114-116` 非 2xx、`:121` 解码抛错、`:123` 才发布），坏图不可能挂上 `<img>`。
- 单一代次：`reqSeq`／`isCurrent` 全仓仅 `PreviewImage.vue:43/63/71-72`（`rg reqSeq|isCurrent src` 排除本文件后为空）；`fail()` `:91` 是失败提交唯一判定；`load()` 的 `:113`（读 body 前）、`:119`（建临时 URL 前）、`:122`（发布前）服务于三个不同转移，不是同一不变量重复校验。
- 单一回收：`rg revokeObjectURL src` 仅 `PreviewImage.vue:76`（预览）与无关的 `dashboard/LogsModal.vue:102`；`release()` `:79` 与失败路径 `:128` 共用 `revoke()`，无第二套回收。
- 无第二条失败通道：`PreviewImage.vue` 内无 DOM `@error`/`onerror`/`naturalWidth` 处理（`rg` 仅 `:99 await probe.decode()`）；无第二套「代→URL」映射。

### I4 增量资格 — PASS

- 改动面＝授权四文件，无第五个产品文件；`git status` 见 §6。
- 未触碰 S-01—S-06／F-1／F-2：上列未变文件的 SHA-256 与二审 r6 §8.1 逐字相同（含 `PreviewDialog.vue`、`preview-model.js`、`preview-keys.spec.js`、`waterfall.spec.js`、`tag-display.spec.js`、`main.js`、`SettingsDialog.vue`）。
- 方案 v3.2 指纹未改：63664 B／`ccc746ce…104d29`（实算）。
- gate 实输出见 §3.6：`node --test` 1024／1023／0／1，`CODE_FILES=423 OVER_COUNT=0`，四校验器末行 PASS，`preview.spec.js` 17 passed。

## §2 S-07 六条解除判据逐条判

判据原文取自二审 r6 §5.7「解除判据」：

| # | 判据 | 证据（本席实跑／实读） | 结论 |
|---:|---|---|---|
| 1 | 仅当前有效代可提交失败 | 失败提交唯一出口 `PreviewImage.vue:90-93`（判定在 `:91`）；取字节/建 URL/发布三处转移守卫 `:113/:119/:122`；用例 `preview.spec.js:111`（A→B→A 迟到失败）、`:138`（关闭后迟到失败）在 17 passed 内；本席 L1/L2 探针（§3.3）两例均 `noticeCount=0`、`src` 不变 | 成立 |
| 2 | 当前坏图回到占位并给既有如实失败提示 | 占位条件 `PreviewImage.vue:13-15`（`!objectUrl`）；解码失败走 `:125-126 → fail(:90-93)` → `PreviewDialog.vue:157-160`；green 探针 `imageCount=0 / src=null / placeholder=1 / notice="高清原图获取失败，已保留占位"`；用例 `:69` 断言 `preview-image count=0`＋`preview-placeholder` 可见＋提示文案 | 成立 |
| 3 | 相关 URL 得到回收 | `revoke()` `:75-77` 唯一实现；未发布 URL 初值 `:110`、`finally` `:128` 回收；green 探针 `BLOB_AFTER_BAD {created:1,revoked:1,current:null}`；用例 `:92` 断言 `{created:1,revoked:1}` | 成立 |
| 4 | 随后有效新代仍能正常显示 | green 探针 `BLOB_AFTER_VALID {created:2,revoked:1,current:blob:…}`＋`naturalWidth=2 / notice=null`；用例 `:95`（失败后 ArrowRight → `naturalWidth=2`、提示 0 条） | 成立 |
| 5 | 切卡／关闭后的迟到失败不污染新图或新提示 | 用例 `:111`、`:138`；本席独立 L1（A1 挂起→B→回 A 有效→A1 坏字节迟到）与 L2（A1 挂起→关闭→坏字节迟到→重开）原始输出见 §3.3：`srcSame=true`、`noticeCount=0`、`naturalWidth=2`、迟到代 `created` 不变（`isCurrent` 在 `:113` 即丢弃） | 成立 |
| 6 | 同输入反例/对照；不放宽既有断言；不移父组件、不造第二判定器/词典/猜页/超时/清洗链；不新建产品文件 | 反例/对照＝同一 24 B 截断 PNG 与 75 B 有效 2×2 PNG（§3.2）；既有 13 条测试体逐字未改（删去 `:67-161` 后重排＝13201 B／`50c11932…f7c7`，§3.5）；17 passed；`PreviewDialog.vue` 哈希未变（处理未上移）；`rg setTimeout|retry|sniff|contentType` in `PreviewImage.vue` ＝ NONE；无新文件、无新 props/事件 | 成立 |

## §3 自写反证与原始输出

### 3.1 环境与方法

探针经标准输入执行、不落工程文件：真实 `createHdFetcher → createPreviewCache → createPreviewRoutes → createHandler`，页面来自指定 `dist` 根；`readBytes` 是唯一受控字节边界（work1＝75 B PNG 前 24 B，work2＝完整 75 B 2×2 PNG），HTTP 侧另以 `fetch` 核对 `Content-Length`。浏览器 `chrome` headless。

### 3.2 红→绿（同一输入）

red 树（`/tmp/b05-r6-red-dist`，`index-E9PWts8r.js` 406180 B／`81dcae8f1eb60fed63cfa229291086900784e808199e8045c6da1148939c1ed3`）：

~~~text
RED DECODE_BAD {"httpStatus":200,"contentType":"image/png","bodyBytes":24,"contentLength":24,"imageCount":1,"complete":true,"naturalWidth":0,"src":"blob:http://127.0.0.1:4399/9bd9e4f1-ad32-4ca1-acf2-32116def23a2","placeholder":0,"notice":null}
RED DECODE_VALID {"httpStatus":200,"contentType":"image/png","bodyBytes":75,"contentLength":75,"imageCount":1,"complete":true,"naturalWidth":2,"src":"blob:http://127.0.0.1:4399/391d0f2d-e5a3-47f0-80e1-7d7656f59940","placeholder":0,"notice":null}
RED BLOB_AFTER_BAD {"created":1,"revoked":0,"current":"blob:http://127.0.0.1:4399/3e5a2a62-4b40-4f31-9e95-a1bec6a3415f"} {"imageCount":1,"complete":true,"naturalWidth":0,"src":"blob:http://127.0.0.1:4399/3e5a2a62-4b40-4f31-9e95-a1bec6a3415f","placeholder":0,"notice":null}
RED BLOB_AFTER_VALID {"created":2,"revoked":1,"current":"blob:http://127.0.0.1:4399/698b0933-ac45-43a9-a20e-6aa7108f2e45"} {"imageCount":1,"complete":true,"naturalWidth":2,"src":"blob:http://127.0.0.1:4399/698b0933-ac45-43a9-a20e-6aa7108f2e45","placeholder":0,"notice":null}
RED BLOB_AFTER_CLOSE {"created":2,"revoked":2,"current":null}
EXIT=0
~~~

green 树（现有 `dist/web`，`index-Dw9bOO9A.js` 406237 B／`eb808c03f8ac2cee396182f7aef2d8ffec2dc04b0cabe9cce556034d4f01fbd8`）：

~~~text
GREEN DECODE_BAD {"httpStatus":200,"contentType":"image/png","bodyBytes":24,"contentLength":24,"imageCount":0,"complete":null,"naturalWidth":null,"src":null,"placeholder":1,"notice":"高清原图获取失败，已保留占位"}
GREEN DECODE_VALID {"httpStatus":200,"contentType":"image/png","bodyBytes":75,"contentLength":75,"imageCount":1,"complete":true,"naturalWidth":2,"src":"blob:http://127.0.0.1:4231/af0b3155-4514-44b8-a834-8f0a580cd5e7","placeholder":0,"notice":null}
GREEN BLOB_AFTER_BAD {"created":1,"revoked":1,"current":null} {"imageCount":0,"complete":null,"naturalWidth":null,"src":null,"placeholder":1,"notice":"高清原图获取失败，已保留占位"}
GREEN BLOB_AFTER_VALID {"created":2,"revoked":1,"current":"blob:http://127.0.0.1:4231/aeed9c43-d98d-4f1b-b606-a17bec6eac5f"} {"imageCount":1,"complete":true,"naturalWidth":2,"src":"blob:http://127.0.0.1:4231/aeed9c43-d98d-4f1b-b606-a17bec6eac5f","placeholder":0,"notice":null}
GREEN BLOB_AFTER_CLOSE {"created":2,"revoked":2,"current":null}
EXIT=0
~~~

差异即 S-07 本身：同一 HTTP 200 字节，red 挂坏图（`complete=true`、`naturalWidth=0`、占位已移除、提示为空、临时 URL 未回收），green 保占位＋既有文案＋当场回收。

### 3.3 迟到失败（本席独立探针）

~~~text
L1_ABA_BEFORE {"imageCount":1,"naturalWidth":2,"src":"blob:http://127.0.0.1:4844/185c925e-2ba0-45e8-b6ab-79c68e596a41","noticeCount":0,"notice":null,"placeholder":0,"blob":{"created":2,"revoked":1,"current":"blob:http://127.0.0.1:4844/185c925e-2ba0-45e8-b6ab-79c68e596a41"}}
L1_ABA_AFTER  {"imageCount":1,"naturalWidth":2,"src":"blob:http://127.0.0.1:4844/185c925e-2ba0-45e8-b6ab-79c68e596a41","noticeCount":0,"notice":null,"placeholder":0,"blob":{"created":2,"revoked":1,"current":"blob:http://127.0.0.1:4844/185c925e-2ba0-45e8-b6ab-79c68e596a41"}}
L1_INVARIANT {"srcSame":true,"noticeCount":0,"naturalWidth":2}
L2_REOPEN_AFTER {"imageCount":1,"naturalWidth":2,"src":"blob:http://127.0.0.1:4844/fd722755-2212-455b-95dc-4571eec23fc8","noticeCount":0,"notice":null,"placeholder":0,"blob":{"created":1,"revoked":0,"current":"blob:http://127.0.0.1:4844/fd722755-2212-455b-95dc-4571eec23fc8"}}
L2_INVARIANT {"noticeCount":0,"naturalWidth":2,"placeholder":0,"blob":{"created":1,"revoked":0,"current":"blob:http://127.0.0.1:4844/fd722755-2212-455b-95dc-4571eec23fc8"}}
EXIT=0
~~~

迟到代在 `PreviewImage.vue:113` 即被 `isCurrent` 丢弃，故 `created` 不增加——迟到坏字节既不建 URL、也不写提示、不动当前图。

### 3.4 定向 e2e（`preview.spec.js`）

~~~text
Running 17 tests using 1 worker
[4/17] preview.spec.js:69:1 › 691 解码失败保持占位并给出如实原因（HTTP 200 但字节不可解码）
[5/17] preview.spec.js:95:1 › 691 解码失败后切到有效图：恢复显示并清空提示
[6/17] preview.spec.js:111:1 › 691 A→B→A 之后迟到的解码失败不提交（不写提示、不换图）
[7/17] preview.spec.js:138:1 › 691 关闭后迟到的解码失败不污染下一次打开
  17 passed (18.5s)
EXIT=0
~~~

其在 17 passed 中同时覆盖既有 690、691 成功、691 404、请求拒绝（`:260`）、关闭后迟到成功（`:285`，销毁路径）、A→B→A 往返（`:314`）。

### 3.5 既有 13 条测试体逐字未改（重建证明）

把当前 `preview.spec.js`（CRLF，380 行）删去新增段 `:67-161`（4 条用例＋注释）后重排：

~~~text
CUR 18040 6688687c9c8ae1412a4cc23fa0af34a128326e629af8ecb5c50daff5c22894b9
RECON 13201 50c11932b47b020b435bb7ae63fe8cd2c53365d9ed75ec717d3c38834470f7c7
MATCH true
CRLF true
~~~

重建字节＝改前基线字节与哈希，故新增用例是纯追加，既有断言未被改写或放宽。

### 3.6 gate 实输出

~~~text
node --test
ℹ tests 1024
ℹ pass 1023
ℹ fail 0
ℹ skipped 1
EXIT=0

CODE_FILES=423
OVER_COUNT=0
（waterfall.spec.js 19939 B 未涨；preview.spec.js 18040 B）

node tools/verify-batch-plan.mjs      PASS V1–V7                              EXIT=0
node tools/verify-schedule.mjs        PASS SCHEDULE（55 项 / 1120 条 / 后发 19） EXIT=0
node tools/verify-batch-table.mjs B05 PASS BATCH-TABLE B05                    EXIT=0
node tools/verify-readers.mjs         PASS ZERO-READER keys=951               EXIT=0

npm run build
../../dist/web/assets/index-DP87U7ey.css  770.74 kB │ gzip:  94.41 kB
../../dist/web/assets/index-Dw9bOO9A.js   400.08 kB │ gzip: 118.55 kB
✓ built in 15.10s
EXIT=0（产物 406237 B／eb808c03…fbd8，与重建前一致）
~~~

## §4 观察与残留

**本轮观察数 0。**

以下为不计数备忘／残留，逐条说明为何不阻断：

- `preview.spec.js` 已 18040 B，距 20000 B 上限余量约 1.9 KB；后续再追加 691 同类用例前应按功能拆分（分到 `preview-keys.spec.js` 或新文件），不得压缩或上调阈值。**不阻断理由**：本轮仍在限内，`waterfall.spec.js` 19939 B 也未涨，判据 2 的机检 count=0 成立；余量提醒不构成缺陷。
- `m4-build-report.md:27` 的 `hd.js:113-126` 指向「导出函数＋`resolveUrl` 的 P 分支」，页身份/缺页逻辑在 `:122-125`，落在该区间内。**不阻断理由**：所述行为确实位于引用区间，只是区间可再收紧到 `:115-130`，属记录层措辞，不影响任何功能或证据链。
- Vite 构建行显示 `400.08 kB` 而磁盘为 406237 B。**不阻断理由**：本席用 `npm run build` 复现同一行、产物文件名与 SHA-256 均不变，属 Vite 输出口径，不是报告抄错或产物不一致。
- 定向 e2e 经既有 `tests/e2e/fixtures/proof.js` 夹具机械落图到 `artifacts/B03/screenshots/preview/`（17 张，07:51），本席未手工编辑。**不阻断理由**：这是授权 e2e 的既有夹具副作用，非产品/测试/账目改动；`dist` 经红→绿重建后产物哈希与审前一致（`eb808c03…fbd8`）。

## §5 五项逐条表态

1. **功能完整**：S-07 六条解除判据逐条有本席独立实跑（§2／§3），同一 24 B／75 B 反例对照、迟到失败两例、17 passed、既有 13 条未放宽。仅就本轮增量成立；不据此宣布 M4 收口。
2. **模块化**：解码判定留在 `PreviewImage` 既有显示职责（`:96-100`），未上移 `PreviewDialog`；失败/回收各一处（`:90-93`／`:75-77`）；未加 prop/事件，未深引用他模块内部；无新增 `extends`，无模块级可变状态；7812／18040 B 均 < 20000 B。
3. **禁止补丁套补丁**：无第二资格判定、第二失败通道或兼容分支；旧「立即发布」被同一处替换；解码失败与 `res.ok===false`／取字节异常共用 `fail()`。
4. **禁止给不存在的东西加判定**：不嗅格式/动画（服务端 `hd.js` 已有事实），只让浏览器 `decode()` 回答；无超时、重试、开关或「以后可能」回退；`revoke()` 两个调用方都是现存路径；`fail()` 判定只一处，`load()` 三处 `isCurrent` 分守三个转移。
5. **良好修改空间**：URL 回收集中到 `revoke()`，发布/回收路径不必随新资源类型复制；测试按功能追加、未重排既有用例；提示映射仍在 `PreviewDialog.vue:157-160` 单点。

## §6 未改声明与 `git status`

本席只写 `artifacts/B05/m4-build-first-review-r6.md`；未改 `src/`、`tests/`、`ledger/`、方案、既有报告与账目；未提交、未连生产。运行过 `npm run build`（dist 重建，哈希复原）、`node --test`、四校验器、定向 `preview.spec.js`、体积统计与自己的一次性探针（经标准输入，不落脚本）。

~~~text
$ git status --porcelain -uall -- src/web/waterfall/PreviewImage.vue tests/e2e/waterfall/preview.spec.js artifacts/B05/m4-build-report.md artifacts/B05/m4-build-remediation-r5.md artifacts/B05/m4-build-first-review-r6.md
?? artifacts/B05/m4-build-remediation-r5.md
?? artifacts/B05/m4-build-report.md
?? src/web/waterfall/PreviewImage.vue
?? tests/e2e/waterfall/preview.spec.js
~~~

（`m4-build-first-review-r6.md` 于本报告落盘后同呈 `??`。`git status` 另见 `M src/web/main.js`，系 S-06 前轮改动，其哈希 `528d79b6…6e116` 与二审 r6 §8.1 相同，本轮未动。）

—— 本轮为增量；二审须先跑增量（对整改 r5 新增字节），PASS 后再跑全量。二者齐 PASS 方可谈 M4 第一段收口；本报告不判收口。
