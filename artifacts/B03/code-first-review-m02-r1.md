# B03 / M2 本地图库 代码一审（独立只读，全文对等）

- 审核角色：M2 代码一审（与施工作者不同会话的只读审核）；不写 `src/`、`tests/`、`ledger/`、方案原件、既有报告，唯一写入为本文件。
- 审核会话 ID（派单 nonce）：`aa7abc1c-156a-458c-891c-c0fd332e2736`；账号模型 `custom:workbuddy-intl2 / deepseek-v4.1-flash`。
- 工作目录：`d:/program files/tools/codeg-YDP/`；运行时 `node v24.21.0`（实跑）。
- 判据 = 项目最高要求五项原文（派单照抄），五项同时成立才 PASS；判据回 `artifacts/B03/construction-plan.md`（定稿 r2）与 `02_现行规则原件_已修正/GM_F02.json` 逐字原文，不采信施工报告自洽。
- 方法：先跑命令再动笔；每条判定附自跑 stdout 或实读行号，不凭文字推理判 FAIL。

## 1. 候选绑定（60 项逐项表）

### 1.1 派单绑定文件实算（PowerShell `Get-Item.Length` + `Get-FileHash -Algorithm SHA256`）

| 文件 | 派单值（字节 / SHA256） | 实算（字节 / SHA256） | 结论 |
|---|---|---|---|
| `artifacts/B03/candidates/m02-tree.txt` | 6159 / `E4A0924955EF59BBB2A5F049BF3B6322DA2215246438F9A8DA2E801C316CDEFB` | 6159 / `E4A0924955EF59BBB2A5F049BF3B6322DA2215246438F9A8DA2E801C316CDEFB` | MATCH |
| `artifacts/B03/construction-plan.md` | 59964 / `F3410B02801A60CC96CBD4D03882CAAA989C99D0C004F51164CD638138D728DD` | 59964 / `F3410B02801A60CC96CBD4D03882CAAA989C99D0C004F51164CD638138D728DD` | MATCH |
| `artifacts/B03/construction-report-m02-r1.md` | 50982 / `0585229E6AE405F2057F3E0BA204808AF98C3AD2F64751B9E238AED1BE2E61ED` | 50982 / `0585229E6AE405F2057F3E0BA204808AF98C3AD2F64751B9E238AED1BE2E61ED` | MATCH |
| `artifacts/B03/candidates/m01-tree.txt` | 4132 / `AF1F00FE67971BF61F5124F7CEA14D4195D250863429C7870447A49936CBF980` | 4132 / `AF1F00FE67971BF61F5124F7CEA14D4195D250863429C7870447A49936CBF980` | MATCH |
| `artifacts/B03/rule-table.md` | 363663 / `FD68AC04F3C6BD35E2A98D1F951428CECC117128486E420D1D2B163A8DCD8253` | 363663 / `FD68AC04F3C6BD35E2A98D1F951428CECC117128486E420D1D2B163A8DCD8253` | MATCH |
| `artifacts/B03/fill.json`（受保护） | 194675 / `3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB` | 194675 / `3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB` | MATCH |

五项绑定全 MATCH，`m02-tree.txt` 60/60 一致，**无 BLOCKED，审核继续**。

### 1.2 60 项逐项实算（脚本逐行解析 m02-tree 后对实盘取 `Length` + `SHA256`）

```
OK=60 BAD=0 TOTAL=60
```

| # | 文件 | 字节 | 实算 SHA256（＝绑定值） | 结论 |
|---:|---|---:|---|---|
| 1 | package-lock.json | 51869 | de959f742dfe8e64ac0e20c9447ce426ff077f5ab48ff643ca96f4abbd2bc186 | MATCH |
| 2 | package.json | 860 | a50b8a67a181628902f545510ceff10df8edeea9669e60279a0b0a84d001b7e7 | MATCH |
| 3 | playwright.config.js | 533 | c0f3e9c70c1a0499980bb7dee7fdb036efb50ac9221dc98d0f275d81da6818b6 | MATCH |
| 4 | src/server/artist-panel/query.js | 1542 | 2e01cf92a3b5398199e1f249c65d578850b9eaed801cd2d8db6d419fbc74c68b | MATCH |
| 5 | src/server/config.js | 1210 | f146bf1f8e0c2220a9d9a8b2f7bc38ab883506fa7ac5bb70b7d41286da83880c | MATCH |
| 6 | src/server/db.js | 1973 | 4b103d28eb1e3bef2a688e61af7bbabb1a385f856cf9120d54314ff3072192cb | MATCH |
| 7 | src/server/db/migrations/001_identity.sql | 3093 | 32da7085e0f9e682436af3cd45629623f31fe9771d3965e57aa690efb1dfaf76 | MATCH |
| 8 | src/server/db/migrations/002_attribution.sql | 543 | a8e88fd562899ebf3f9918af358b34503d5c1011e975776da456ce17061963f7 | MATCH |
| 9 | src/server/db/migrations/003_account_health.sql | 397 | ac3d06febf0e49da1450fa22c7b483fb42dc29919ae5e80f6c47484d7e49e598 | MATCH |
| 10 | src/server/db/migrations/004_library.sql | 446 | 5afe19bc7b080bbcb4e83695a19293996c789ca624f32c858ee199b936816832 | MATCH |
| 11 | src/server/db/migrations/005_library_columns.sql | 1207 | 16e5068f7598e5f66787ee37c8d3e20083ba7bb93c93f4a5cd0e063467e06948 | MATCH |
| 12 | src/server/errors.js | 334 | 5887e938fafc04dcd387adffd1a89897f47094cdda078990b2d6710a9282f247 | MATCH |
| 13 | src/server/http.js | 3931 | dcc870ee65beb90db6f287b0c3b3700122754f02788e8948b06661defd6dbeff | MATCH |
| 14 | src/server/identity/account-guard.js | 812 | 7460fba035e302a9b5a4c68bb348fa60cdd8b84dd3a267ae28f3d851ac69f7a0 | MATCH |
| 15 | src/server/identity/binding.js | 13396 | 907862970d9250eaf6c4c924e785a49995a54f6143735f0e20621ac63aa51e6e | MATCH |
| 16 | src/server/identity/conflicts.js | 925 | d8b71db0126927fdae086b4b6249409bb7a5e3428ce69effa799408571df1c1e | MATCH |
| 17 | src/server/identity/names.js | 4268 | 06ed59667d8369e51a1702c2765e83cfeacc4beaa7ebc65d39a183bd403989ee | MATCH |
| 18 | src/server/identity/repository.js | 13690 | ba2c4b5efc0b8f352b8ef599fb19284231a5a00d0c2d1107484e322aa7b7776b | MATCH |
| 19 | src/server/identity/routes.js | 2070 | 5450cedbbff60320fa78831e80409338e22333583f63bc10676f6f4bfa23a65e | MATCH |
| 20 | src/server/library/naming.js | 4147 | 11086ca936180aaaadb6d09412e16fdb959060c1d363e077c4ef39dfa385784c | MATCH |
| 21 | src/server/library/path-config.js | 3739 | ff0a2e6433173e06e1642b52d12a6fa49485d01a004c57d5d14d3a9ef80d4870 | MATCH |
| 22 | src/server/library/presence.js | 1712 | fcefad95e14ccb64108603e9303d7bf1ebacc0dcca6b332443ae0d3e430afb95 | MATCH |
| 23 | src/server/library/removal.js | 1526 | 4e82484f71ca62a32f7fe31780a4e45bd2fedfcd06bbfce2d2af37b1afb0bfdf | MATCH |
| 24 | src/server/library/renamer.js | 9334 | 609badd3e3e7cd499d89d5e20725df12fcf143a5c0478216c8c3dd49fbec3268 | MATCH |
| 25 | src/server/library/repair.js | 4860 | 9f379e2cbc3ea4e34badf36d0109667bc8e120802a7366e0672f202f9217cf53 | MATCH |
| 26 | src/server/library/repository.js | 4206 | 67d82f7bab508512ddece2670a76cb21d2f93a41dca0650a6732d03d512667bb | MATCH |
| 27 | src/server/library/routes.js | 3681 | eec66c4875d0499230168b3fc7b7d81e31ac06bb980353df60e4203ff6970578 | MATCH |
| 28 | src/server/library/scanner.js | 3639 | 68493e99221a41eb971b4e2e60f7e4690a0e9ba2cdb0701474af5adb42105b13 | MATCH |
| 29 | src/server/main.js | 1211 | db145097996432105cca41ee18e5607c0fc3c98af148937f4f60396e806777eb | MATCH |
| 30 | src/web/App.vue | 526 | a567c4af5699e6a529057b5802ca1f1ee96b1b09df37ee6e4560d66b2898fd89 | MATCH |
| 31 | src/web/index.html | 304 | 561377ea9ee5297a1a428311282d7b7c1c9a381d5cfafd29be47d7c8dfa1335e | MATCH |
| 32 | src/web/main.js | 259 | fc951cd55ab60c1b0e782fe5fce52f2d4ca6809bc5e21edd97bab38e4cec3928 | MATCH |
| 33 | src/web/shell/AppBar.vue | 297 | 93ed7e191eb160f367327a0e728fdf762ef9eacd85c68b0af3ed8a927fd18f74 | MATCH |
| 34 | src/web/shell/store.js | 245 | b000c0042900fce82c7bf1e8c8613b27ad8c189f622d5ca8b1960cf5d03f1366 | MATCH |
| 35 | src/web/shell/theme.js | 588 | a4b2bed37bb4e8aa90b25bde09c3467a34f5f610268d7949fac6d8a223eed416 | MATCH |
| 36 | src/web/shell/tokens.json | 368 | 8455e8b7d542657848fe7af05aebdaae460a50520e15a80c719a319910d9d409 | MATCH |
| 37 | tests/e2e/smoke.spec.js | 520 | dcebd4c6b69a5fb011e8e392389f36e71ac208e284e734e2164b319635b97819 | MATCH |
| 38 | tests/integration/identity/_fixture.js | 3916 | 70e6f24487efa7bbd0ce1d701fce874fff669a721fc3a82530816af1d83205f6 | MATCH |
| 39 | tests/integration/identity/binding.test.js | 11239 | 4cd853acd86ed7bfa788e6251c09b70781f80cab198b6ef1a8b54b023af6f7a2 | MATCH |
| 40 | tests/integration/identity/conflicts.test.js | 6777 | 1d2fb7bed6be64606ea93fa3aad78a9e9aa82a823825e03b390c2a7f389d7620 | MATCH |
| 41 | tests/integration/identity/names.test.js | 9192 | a03ec463c0c9c668a0483f89130cd33aaa0efa937ce2e18e5440f9f13fd9ec96 | MATCH |
| 42 | tests/integration/identity/repository.test.js | 11967 | 8eb60c1608a2bdf558c333c7a0474f7a91ced78844fd365dde5ae806ae2da88c | MATCH |
| 43 | tests/integration/identity/routes.test.js | 10682 | ea2d3c20271375859da39158489328152c9899727e1356bf3bc57e9320d86aee | MATCH |
| 44 | tests/integration/identity/schema-negative.test.js | 6885 | 86a099e643712b44a73f776c72b42f3eff478e29ac57c2d04e7b358556a931d7 | MATCH |
| 45 | tests/integration/identity/transaction.test.js | 5208 | b870f24e1f4a73b7cc4a7243ccdc8ca31a7f9352c0300a6c2a8d11fc9e6014da | MATCH |
| 46 | tests/integration/library/_fixture.js | 3543 | 7a43b29823e46a6b4278b1dcf140807b181b22c6ecda2a072de78daa20e326f3 | MATCH |
| 47 | tests/integration/library/path-config.test.js | 4648 | 715943b20ce6ad45331e2acc43adadf3fbedb40b7ac4daafdbebfe9565881e4b | MATCH |
| 48 | tests/integration/library/presence.test.js | 4197 | 085b472197a6ec61062bef5b2d97480f3f63a01bc0044a73a91f9ae4f77a93b4 | MATCH |
| 49 | tests/integration/library/removal.test.js | 8700 | a855a144d9a4cf2128bb65c6ca7477ec99a54c89d46c428155f1a4aca9fc9555 | MATCH |
| 50 | tests/integration/library/renamer.test.js | 11470 | 295dbf256bec5d861f8deb06002c4eedde131080aabf9b776d5544b1024b1531 | MATCH |
| 51 | tests/integration/library/routes.test.js | 8619 | f4bf77c1f26f5448206dd8924130a72b364fa700721c9f21b73f4eed8d91aadd | MATCH |
| 52 | tests/integration/library/scanner.test.js | 7021 | 858137b39ef33d8ddd5ccfa01c047972925394a439214164f0b0fa329b370f4f | MATCH |
| 53 | tests/integration/server/db.test.js | 2722 | 9e3f5bd7f827efaedb3be9a04d77ef69ad4cbadf0abcf3a0767da2c130add171 | MATCH |
| 54 | tests/integration/server/http.test.js | 4124 | bd94ba2fe821cbd6132f2ca7d24651c50aaf1d63cb4b185957e80b70580b85d8 | MATCH |
| 55 | tests/unit/identity/import-graph.test.js | 2961 | c58207f23a58704902173917b0d0388cfb98ce654bcf13f0a923f78b1cde5fec | MATCH |
| 56 | tests/unit/identity/names.test.js | 1078 | 08fc3bcbb74fea88361d683b5e87e3c56a8ac0586f32d0a506d60e8ba59419a1 | MATCH |
| 57 | tests/unit/library/domain-boundary.test.js | 2354 | b5fd0d1865b843ab5b78fb99e71353a38ab962cffcb451f69e9cc93e476ff5a8 | MATCH |
| 58 | tests/unit/library/naming.test.js | 4290 | 8668e305a2072d748a652adedd374edbf3eb8e7a08a0d0c3803b13b3783e103f | MATCH |
| 59 | tests/unit/server/config.test.js | 2482 | 36c7ad2884c3a2592a9346423edfffdb009482490038d4fa399f41d363f146a1 | MATCH |
| 60 | vite.config.js | 219 | 23a0be3cae25db50424afe0020b85c4fec92542a3f0740bfff56670a6f628bb0 | MATCH |

### 1.3 集合完整性与编码

```
src/tests 实盘文件数 = 56；m02-tree 中 src/tests 条目 = 56；清单外文件 0；清单内缺失 0（+ 根 4 项 = 60）
BOM/CRLF 扫描：ALL_CLEAN: UTF8-no-BOM, LF-only, 60 files
```

结论：候选树与实盘一一对应，无范围外文件、无 BOM、无 CRLF。

## 2. 结论

**FIRST_REVIEW_PASS**（阻断项 0；非阻断项 8 条，只登记不整改）。

- 60/60 候选哈希与字节一致；五项绑定文件全 MATCH；BOM/行尾合格。
- 29 条 seq（565—593）按 `rule-table.md` 的本批裁定面逐条落地，29/29 有可执行断言（非仅名字含 seq），全量 `pass 132 / fail 0`。
- §3.3 接缝未越界：`identity/repository.js` 仅新增两方法，`main.js` 仅新增 5 行；其余 39 项 M0/M1 文件逐字节零改动。
- 裁定三（库域无网络）、§12 负向清单、三个 `[选择]` 与挂账项均未回流。
- 六项行为探针 23/23 PASS（附 stdout）。

一审 PASS 仅为资格线，不宣布 M2 完成；候选一致后由主控提交二审。

## 3. 29 条 seq 逐条核真表

原文列取自 `_intake/extracted/R275_D018/02_现行规则原件_已修正/GM_F02.json`（逐字，含无句末标点者）；「本批裁定面」列取自 `rule-table.md` 第 161—189 行（seq 565—593）的 plan 列；「代码落点」为本席实读行号；「断言」为实读用例断言体，不以用例名含 seq 代替。

| seq | 规则 | 02 原文（逐字） | 代码落点（实读） | 断言（实读要点） | 判定 |
|---:|---|---|---|---|---|
| 565 | GM-006 | 同一画师的多文件夹可安全合并；改画师文件夹名及图片中的画师名，保留不同图片及原始编号、页码和格式。 | `renamer.js:167` `mergeArtistFolders`、`:17` `moveAll`（失败回退已移动项）、`:34` `filePlan`、`naming.js:71` `dedupeName` | `renamer.test.js:17` 合并后 `hashSet(target)==sourceHashes`、`144510338 p0 标准名.jpg`/`160000000 p1 标准名.png`/`.rot` 齐备、同编号 2 份不覆盖、`_name_history.md` 字节不变；`:61` 失败注入后两源目录哈希集与合并前逐项相等 | 已实现 |
| 566 | GM-007 | 文件名出现旧画师名或已知旧别名时更新为标准画师名；无画师名则追加新名；同步配套旋转记录，其他文件不动。 | `naming.js:83` `replaceArtistName`（旧名/别名→标准名、无画师名→追加、已是标准名或未知归属→null）、`:45/:49` 旋转边车、`renamer.js:34` `filePlan`（.rot 随主文件、非图片保持原名） | `naming.test.js:31` 三支（旧名、别名、无画师名）逐字断言；`:57` `rotationSidecarOf(newImg)` 同步、`_name_history.md` 返回 null；`renamer.test.js:118` 改名后 `.rot` 名同步 | 已实现 |
| 567 | GM-008 | 同一画师文件夹自动命名优先级可覆盖旧的人工文件夹名；须进行安全重命名。 | `renamer.js:104` `renameArtistFolder`、`:65` `doRename`（目标已存在即抛错不覆盖；失败清空新建目录保留原名） | `renamer.test.js:93` 人工名→标准名改名发生、旧目录不存在、哈希集不变、记录 `rel_path=标准名` | 已实现 |
| 568 | GM-014 | 画师勾选只确定当前瀑布流显示哪些画师；不决定该画师后台是否抓取作品。 | `identity/repository.js:224` `setSelection` 与 `:209` `addFetchScope` 分表（M0/M1 基线，零改动，见 §4） | `routes.test.js:13` 勾选/取消后 `getFetchScope(a/b)` 快照 `deepEqual` 不变、取消勾选者仍在抓取集合、`listSelection()==[]` | 已实现（落点在基线） |
| 569 | GM-025 | 用户主动删除/移动导致本地文件不存在时，保留作品记录与对应下载历史，不误当作从未管理过。 | `presence.js:27` `repo.setFilePresent`（唯一 present 写入口）、`:23` 只判存在性 | `presence.test.js:11` 删除后行数 1、`id` 不变、`owned` 仍 1、`present` 0 | 已实现 |
| 570 | GM-061 | 用户实际移除某画师在1an中的整个人物文件夹时，软件对应清除画师管理项/关联任务，不凭旧记录悄悄复活。 | `scanner.js:77-82`（盘上缺席即 `removeArtist({confirmed:true})`）、`removal.js:17`、`identity/repository.js:248` `clearForArtist` | `removal.test.js:18` 旧别名/旧账号清除、文件夹与身份行删除、另一画师不受影响、重建后旧别名/账号不复活；`scanner.test.js:70` 文件夹级移除同步 | 已实现（关联任务面属 B04，已登记） |
| 571 | GM-062 | 用户在1an下建立新画师文件夹后软件可发现并收录；初始勾选，身份未确认的保持待识别。 | `scanner.js:69` → `identity/repository.js:237` `ensureArtistFromFolder`（`pending_identity`＋`setSelection(true)`＋不写 `artist_fetch_scope`） | `scanner.test.js:12` `added==['画师甲']`、`isSelected==true`、`listArtistPanel` 可见、`status==='pending_identity'`、`getFetchScope===null` | 已实现 |
| 572 | GM-063 | 本地已有图像文件名可解析并可靠匹配作品时，将其识别为已拥有/已下载。 | `scanner.js:30` 判据（文件名画师名＝目录名）、`:35-40` `upsertFile({owned:1})`、`naming.js:55` `parseImageName` | `scanner.test.js:28` 两条匹配项 `owned==1` 且 `present==1`；不匹配项无登记行且入 `unattributed` | 已实现（判据为未标 `[选择]`，见 N-05） |
| 573 | GM-064 | 无法可靠归属到作品的本地图片不乱移动、不猜测归属，也不直接塞进瀑布流。 | `scanner.js:25-33`（`unattributed` 收集，零文件操作、零登记）、`naming.js:22` `isImageFileName` | `scanner.test.js:51` 目录树 `listTree` 前后 `deepEqual`、无登记行、文件字节 `equals(IMG)`、`unattributed` 含该路径 | 已实现 |
| 574 | GM-079 | 画师文件夹整体新增/移除持续同步管理；现有文件夹内部文件增删由第80题另定。 | `scanner.js:45` `scan`（文件夹级 added/removedFolders）、`notes[4]` 统一扫描时机 | `scanner.test.js:70` 新增文件夹 `added==['画师丙']`、移除文件夹 `removedFolders==['画师乙']`、内部文件增删不计入本条 | 已实现 |
| 575 | GM-080 | 已有画师文件夹内部的图片文件增删，在程序启动或手动刷新时扫描；不持续监听单个文件变化。 | `scanner.js:45`（无 watch）、`routes.js:48`（rescan 时机） | `scanner.test.js:88` 内部新增→刷新后 2 行；删除→`verifyPresence` 后 `present==0`；源码 `watch(`/`watchFile(` 正则 0 命中；`domain-boundary.test.js:28` 全库域静态扫描 0 命中 | 已实现（`scan()` 单独调用不恢复 `present`，见 N-04） |
| 576 | GM-142 | 移除画师时同步删除该画师的普通封面缓存，不影响其他画师及本地正式图片。 | `removal.js:10` `cleanups`（identity＋本域登记）、`repository.js:105` `deleteFilesForArtist` | `removal.test.js:55` 该画师登记清空、另一画师文件哈希集与登记行不变 | 已实现（封面缓存实现证据在 B06，`rule-table` 越界＋`notes[7]` 已登记） |
| 577 | GM-143 | 1an库路径暂时不可访问时不误判全部画师已被删除，不破坏画师管理数据。 | `scanner.js:47-53`（`pathAvailable` 前置即冻结）、`path-config.js:52` `pathAvailable` | `scanner.test.js:111` 改名根目录后 `frozen===true`、`reason==='path_unavailable'`、`removedFolders==[]`、画师集合不变、恢复后 `reason==='ok'` | 已实现 |
| 578 | GM-171 | 将整个1an图库迁移到新目录后，管理系统应安全更新图库关联路径并保留配置和画师数据。 | `path-config.js:57` `stageRoot`、`:72` `commitRoot`（快照比对后一次提交）、`:65` `failRoot` | `path-config.test.js:16` 提交后 `status.root===newRoot` 且图片可经关联访问、`listFolders/listAllFiles` 前后 `deepEqual`；`:36` 失败注入后 `migrationState==='incomplete'`、`pendingRoot===''`、`root` 保持旧值、数据不丢 | 已实现 |
| 579 | GM-172 | 图库位置变化时相应地安全更新默认管理备份目录，不丢失已有备份记录。 | `path-config.js:8` `deriveBackupDir`、`:78-85` `backup_history` 追加旧目录 | `path-config.test.js:53` `backupDir` 随新根派生、`backupHistory` 含旧目录、失败不覆盖旧配置与历史 | 已实现（备份导出证据在 B07，已登记） |
| 580 | GM-173 | 用户切换图库目录时暂时暂停受影响的正式图片下载，路径安全切换后自动恢复。 | `path-config.js:29` `gate`、`:60` `pause('switch')`、`:90` `resume('switch')` | `path-config.test.js:73` stage 后 `paused===true` 且 `pauseReasons` 含 `switch`、切换本身不写任何文件（`listTree` 不变）、commit 后 `paused===false` | 已实现（下载执行证据在 B06，已登记） |
| 581 | GM-175 | 移除某画师时只终止该画师的相关任务，不影响其他画师任务继续。 | `removal.js:17`（范围限 `artistId`、同事务、可重入）；任务层在本批不存在（B04） | `removal.test.js:76` 移除后仅该画师登记清空、另一画师登记行不变、重复移除 `already_removed`、`renamer.pending()===null` | 已实现（任务终止执行面在 B04；用例名宽于实现，已登记挂账） |
| 582 | GM-226 | 从1an移除画师目录后同步清理该画师所有历史作品元数据、下载和相似关系记录；不清理其他画师或库外原图。 | `removal.js:10` `cleanups`、`:23` 单事务、`:22` 可重入 | `removal.test.js:99` 该画师登记清空、另一画师登记不变、库外原图哈希不变、重复移除不抛 | 已实现（相似关系 B05、下载记录 B06，已登记） |
| 583 | GM-227 | 确认画师目录被移除后立即从当前瀑布流及画师列表删除该画师内容，不要求重启页面。 | `removal.js:20` `confirmed` 闸门、`identity/repository.js:254` 删 `artist` 行 → `listArtistPanel` 即时不可见 | `removal.test.js:125` 未确认前仍在列表、确认后当前会话 `listArtistPanel` 不含该画师、另一画师仍在 | 已实现（瀑布流侧证据在 B05，已登记） |
| 584 | GM-228 | 画师文件夹移除过程中已有大图预览的处理保持旧项目实际方式，不新增强制关闭预览的行为。 | 否定型：库域 9 个 js 无关闭预览调用（`removal.test.js:143` 全目录正则扫描 0 命中） | `removal.test.js:143` 逐文件 `CLOSE` 正则 false | 已实现（否定型） |
| 585 | GM-251 | 本地正式原图存在性仅在后端启动或手动刷新时统一核查，不实时监听、不在浏览卡片时额外检查。 | `main.js:30` 启动调用、`library/routes.js:48` 手动刷新调用、`presence.js:35` 唯一实现 | `presence.test.js:34` 浏览读模型后 `present` 仍 1（不检查）、删除后未刷新仍 1、rescan 后 0、`presence.js` 无 watch；`domain-boundary.test.js:35` 调用链断言（web 层 0 引用） | 已实现（本地文件侧验收在 B06，已登记） |
| 586 | GM-252 | 本地原图核验放后台执行，不阻塞正常瀑布流、高清预览和下载；确认丢失后更新相应下载状态。 | `presence.js:37` `setImmediate` 后台、`:27` 只写 `present` | `presence.test.js:56` 返回 Promise 且微任务先完成（不阻塞）、`updates.length===1`、`present` 0、行 id/owned 不变 | 已实现（下载状态机在 B06，已登记） |
| 587 | GM-272 | 不存在软件内删除本地原图入口，不新增。用户在软件外删除文件后仅在核实缺失时标记；作品记录、下载历史保留，是否重新下载由用户主动发起（GM-251/252/264/317）。 | 否定型：`routes.js:27-79` 五端点无 DELETE、库域无 `unlink`、`presence.js:27` 只标缺失 | `routes.test.js:32` library 路由无 DELETE、9 个 js 无 `unlinkSync|.unlink(`、外部删除后 `present` 0 而 `owned`/`id` 保留、`/library/redownload` 端点存在 | 已实现（否定型；UI 主落点归 M5） |
| 588 | GM-288 | 用户再次主动点下载时直接重新下载，不需二次确认 | `routes.js:53-61`（`triggered`/`pending`/`noConfirmation`，不伪报完成） | `routes.test.js:59` 200 且 `triggered===true`、`noConfirmation===true`、`pending===true`、下载历史 `owned/id` 不变、非缺失文件 404 | 已实现（执行与状态更新在 B06，已登记） |
| 589 | GM-289 | 自动将该画师原文件夹改成新名，图片和后续下载沿用新目录 | `renamer.js:104`→`:65` `doRename`、`:87` `setFolderRelPath` | `renamer.test.js:118` 旧目录消失、图片名同步改、`.rot` 同步、记录 `rel_path==='新名'` 且全部行前缀 `新名/` | 已实现 |
| 590 | GM-290 | 短暂暂停文件保存，改名成功后自动继续下载 | `renamer.js:111` `gate.pause('rename')`、`:128` `finally` `resume` | `renamer.test.js:139` 闸门历史恰为 `['pause','resume']`、结束后 `paused===false`、旧目录无残留、无排重试 | 已实现 |
| 591 | GM-291 | 继续使用旧目录正常下载，后台自动重试改名 | `renamer.js:13` `MAX_RENAME_RETRIES=3`、`:124` 登记 pending、`:126` `continueOnOldDir`、`:133` `retryPendingRename` | `renamer.test.js:158` 失败后 `ok===false`、`continueOnOldDir===true`、`pending===true`、旧目录哈希不变、调度 1 次；`:185` 持续障碍下重试耗尽后 `pending()===null`、仍用旧目录、闸门已恢复 | 已实现 |
| 592 | GM-292 | 界面仍显示来源原名，本地文件夹名自动替换非法字符 | `naming.js:12` `ILLEGAL_CHAR_MAP`（唯一映射表）、`:28` `toFolderName` 返回 `sourceName/localName/replacements` | `naming.test.js:15` `sourceName` 原样、`localName` 替换 9 字符、逐项 `replacements` 可回查映射表与位置 | 已实现（界面展示面归 M5） |
| 593 | GM-293 | 修改目录及已有图片文件名中的画师名，保留作品编号/格式/内容并同步路径 | `renamer.js:65` `doRename`（`filePlan` 替换＋`dedupeName`＋`:90` `setFileRelPath`） | `renamer.test.js:200` 目录与图片名同步替换、`hashSet` 前后一致、编号/页码/扩展名保留、记录全部前缀新目录、同名冲突 2 份互不覆盖 | 已实现 |

统计：29 条 seq / 29 条规则 / 29 条有断言 / 0 条不符；用例名覆盖脚本实算 `seq 565-593 covered by name = 29 /29; missing = []`，库域用例 41 条。

## 4. §3.3 接缝与 M0/M1 零改动

### 4.1 41 项基线逐项（`m01-tree.txt` → 实盘）

```
m01_items=41 OK=39 CHANGED=2 MISSING=0
src/server/identity/repository.js base=12470/B230EBBE now=13690/BA2C4B5E
src/server/main.js                  base=791/B5D1A2DA  now=1211/DB145097
```

| 文件 | 结论 | 允许依据 | 实际增量（实读 diff） |
|---|---|---|---|
| `src/server/identity/repository.js` | CHANGED（允许） | 派单 §3.3：只允许新增 `ensureArtistFromFolder`、`clearForArtist` | 仅新增第 235—256 行（两段注释＋两方法＋尾部空行）；删除该段后与基线逐行 `IDENTICAL`（脚本：`STRIPPED=280 BASE=280`，`Compare-Object` 空集）。两方法均带 `// §3.3 跨域调用点` 注释，`clearForArtist` 只删该 `artistId` 的 6 张表行 |
| `src/server/main.js` | CHANGED（允许） | 派单 §3.3：只允许挂 library 路由＋presence 启动核查 | 仅新增 5 行：`:7` import、`:14` `createLibraryServices`、`:23` `...createLibraryRoutes`、`:29` 注释、`:30` `library.presence.verifyPresence().catch(...)`；`Compare-Object` 差异集恰为这 5 行，`/api/health`（`:19`）等 M0/M1 行零改写 |

其余 39 项：`Length` + `SHA256` 全值与 `m01-tree.txt` 一致（含 `binding.js`、`names.js` 两个 `[选择]` 载体，见 §5.2）。

### 4.2 跨域接缝是否越界

| 检查点 | 事实 | 结论 |
|---|---|---|
| 库域 import 方向 | 9 个 js 的 import 仅 `node:fs`/`node:path`/`node:crypto`、`../errors.js`、`../db.js`、`./*.js` 库域内 | 单向，无反向 import |
| 库域 → identity | 仅 `scanner.js:69` `identityRepo.ensureArtistFromFolder`、`removal.js:10` `identityRepo.clearForArtist` 两处，均经构造注入 | 与 §3.3 登记的两行一一对应，无第三处 |
| 库域写 identity 表 | 库域 `repository.js` 只读写 `library_config`/`artist_folder`/`local_file` | 未越权写他域表 |
| 组合根 | 组合点放在 `library/routes.js:15` `createLibraryServices`，未新建 `services.js`（库域文件数 9，与 §2.5 清单一致） | 符合 |
| 领域可脱离 UI 测试 | 库域 9 文件与 41 条库域用例无 `.vue`/`fetch` 依赖；`naming` 纯函数单测直接传参 | 成立 |

## 5. 负向与边界

### 5.1 §12 负向清单未建

| 检查 | 实算 | 结论 |
|---|---|---|
| 文件集合 | `src/`+`tests/` 实盘 56 = 候选 56，清单外 0、缺失 0 | 未建瀑布流/卡片/预览/下载队列/封面缓存/相似度/S04/F13/设置页/来源适配器/排除项 |
| 依赖 | `dependencies` 仅 `vue@2.7.16`、`vuetify@2.7.2`；`devDependencies` 仅 playwright/vite/vue2 插件/sass | 无 better-sqlite3、无 express/fastify（实读 `package.json`） |
| 迁移 | `005_library_columns.sql` 全文 9 条 `ALTER TABLE … ADD COLUMN`，不改 001—004；`db.js` 哈希 OK | 无后置迁移修缮基线、无双读 |
| 端点 | library 恰 5 条（`GET /status`、`POST /root`、`POST /rescan`、`POST /redownload`、`POST /repair/:id/apply`） | 与 §5.1 一致；`routes.test.js:89` 断言 `lib.length===5` 且禁止项正则 0 命中 |

### 5.2 三个 `[选择]` 未改选

| 选择 | 载体 | 实算 | 结论 |
|---|---|---|---|
| A 账号离开画师不回清来源键 | `identity/binding.js` | 13396 / `907862970D9250EA…`（= m01 基线） | 未改选 |
| B 空 `display_name` 登记空名 | `identity/binding.js` | 同上 | 未改选 |
| C `writeBinding` 只登记不重算 | `identity/names.js` | 4268 / `06ED59667D8369E5…`（= m01 基线） | 未改选 |

库域新增代码中的 `[选择]` 标签共 5 处（`naming.js:9` notes[3](6)、`renamer.js:12` (5)、`renamer.js:15/43` (10)、`renamer.js:64` (11)、`path-config.js:56/64/71` (12)），均落在 `fill.json` notes[3] 已登记的 12 项内（(1)—(6) 原判、(7)—(11) SR-B02 整改新增、(12) R2 SR2-B01 整改新增），无新增未登记标签。**唯一例外见 N-05**（`scanner.js:29` 的「可靠匹配」判据未标 `[选择]`）。

### 5.3 裁定三（库域/路由无任何网络调用）

```
grep 目标：src/server/library/*.js 对 http|fetch|axios|undici|net.|WebSocket|XMLHttpRequest
命中：0（唯一命中项为 `[选择]` 注释行，非网络符号）
domain-boundary.test.js:19「裁定三 library 域无任何网络逻辑」PASS；该用例反向断言库域文件数 ≥9，防空扫描空通过
```

界面操作只读本地记录：库域路由 5 条中 3 条只读/本地写，`/rescan` 只读盘，`/redownload` 只发触发，均不出网。

### 5.4 挂账未回流（逐项实测）

| 挂账 | 实测 | 结论 |
|---|---|---|
| seq 552 | `fill.json rows["552"].status = 未实现` | 未回流 |
| seq 539 | `rows["539"].status = 未实现` | 未回流 |
| `identity_event` 未登 §4 | `construction-plan.md` 全文 `identity_event` 命中 0 | 未回流 |
| `/api/health` 未登 §5.1 | 方案全文 `/api/health` 命中 0；`main.js:19` 仍在 | 未回流 |
| 用例名宽于实现（seq 581） | `removal.test.js:76` 名称保留「只终止该画师相关任务」，断言仅记录范围 | 未回流（保持原样） |

`fill.json` 29 行 status 仍全为「未实现」，本轮无任何状态回填；未写假 PASS。

## 6. 行为探针记录（SQLite `:memory:` + stdin node，不落盘脚本）

探针自建自跑，脚本经 `node --input-type=module` 由 stdin 输入，夹具与产品同一 `createLibraryServices` 装配；stdout 原文如下（23 项）：

```
PASS P1a scan1.added=["A"]
PASS P1b inner add/remove not folder-level: added=[],[]
PASS P1c new folder detected: ["B"]
PASS P1d fs.watch/watchFile calls=0
PASS P2a frozen=true reason=path_unavailable
PASS P2b folders 2->2, removed=0
PASS P2c resume reason=ok
PASS P3a result={"ok":false,"continueOnOldDir":true,"pending":true}
PASS P3b original file kept at original name
PASS P3c record still old path=A
PASS P3d scheduled retries=1
PASS P3e retry executions=3 pending=null
PASS P4a row id/owned/rel/artist unchanged=1/1/A/111 p0 A.jpg/1
PASS P4b present 1->0
PASS P4c identity/artist rows untouched
PASS P5a gate={"removed":false,"reason":"not_confirmed"}
PASS P5b removed A=true
PASS P5c B untouched
PASS P5d reentrant={"removed":false,"reason":"already_removed"}
PASS P6a status=pending_identity
PASS P6b selected=true
PASS P6c not in fetch scope
PASS P6d names=["Z"]
SUMMARY 23/23 PASS
```

探针对应关系：①P1a—P1d（只识别文件夹级增删、`fs.watch`/`fs.watchFile` 调用数 0）；②P2a—P2c（路径不可访问冻结、`removedFolders` 0、恢复可同步）；③P3a—P3e（失败保留原名＋登记 pending＋重试执行 3 次后收敛为 null）；④P4a—P4c（只改 `present`，行 id/owned/rel_path/artist_id 与身份表全不变）；⑤P5a—P5d（`confirmed:false` 闸门、范围限该画师、可重入）；⑥P6a—P6d（`pending_identity`＋初始勾选＋不入抓取集合＋以文件夹名登记当前名）。

附加探针（N-04 证据，实跑）：

```
after delete+presence: present = 0
after file restored + scan() only: present = 0
after presence: present = 1
```

## 7. 阻断项

**无。** 未发现数据丢失、规则漏项、接缝越界、网络越界、候选漂移、假 PASS 写入或不可复现的断言。

## 8. 非阻断项（只登记，不整改）

| 编号 | 事项 | 证据 | 影响面 |
|---|---|---|---|
| N-01 | 施工报告 §2 把 576/580/581/582/583/585/586/588 统一记「已实现」，标签宽于本批裁定面；这些 seq 的执行证据已在 `rule-table.md` 越界列与 `fill.json` notes[7] 登记（576→B06、579→B07、580→B06、582→B05/B06、583→B05、585/586/588→B06） | 报告 §2 状态列 vs `rule-table.md` 第 172—186 行 plan 列 vs notes[7] 原文 | 不影响本批判定；回填 `fill.json` 时须按越界登记逐条注明，勿把移交部分记成已实现 |
| N-02 | seq 581 用例名「只终止该画师相关任务」宽于实现（本批无任务层，终止执行面在 B04） | `removal.test.js:76`；报告 §7 已自登记 | 用例名与实现不完全对应；已登记挂账，保持原样 |
| N-03 | `removal.cleanupCount()` 无产品调用方，仅测试使用；`removal.test.js:151` 断言其恰为 2，与 `removal.js:8` 注释「B04/B05/B06 建好后各自加一行」的既定扩展点冲突 | `removal.js:31`、`removal.test.js:151` | 触碰第 4 项（无调用方公开面）与第 5 项（改动牵涉测试）边缘；后续加清理行时该断言必失败 |
| N-04 | `scanner.scan()` 单独调用时不恢复 `present`（文件重现后仍为 0），靠 `rescan` 路由随后跑 `presence` 自愈 | 附加探针 stdout（见 §6） | 当前唯一产品调用方自愈，无用户可见缺陷；同一事实（文件是否在盘）由 scanner 与 presence 两处表达，属第 5 项边缘 |
| N-05 | `scanner.js:30` 的「可靠匹配」判据（文件名画师名＝目录名）原件未定义、方案未定义，代码仅以注释说明，未标 `[选择]` | `scanner.js:29-30`；`GM_F02.json` GM-063 原文；`construction-plan.md` 全文「可靠匹配」0 命中 | 判据偏保守（只漏标不误标），不改变 572/573 判定；按 AGENTS.md §4「未标的 `[选择]` 视为越权」应补标 |
| N-06 | 报告 §2 有 4 处行号指向紧邻注释行而非执行行（`presence.js:26`、`scanner.js:23`、`scanner.js:29`、`scanner.js:76`） | 实读行内容 | 仅定位精度问题，落点真实存在 |
| N-07 | `code-second-review-r2.md`（75968 B / `4F0711C969E8486F02757C5A78E0D6630320CD971AA9565DAFF2B76867FC6314`）在 `artifacts/` 内无前序登记哈希，无法比对「未变」 | 全目录 grep `4F0711C9`/`75968` 0 命中 | 属未核验项，非缺陷；其余受保护文件均有前序登记值且全 MATCH（见附录 A.2） |
| N-08 | `renamer` 的 `renameArtistFolder`/`mergeArtistFolders` 无产品调用方（§5.1 无改名端点），565/567/589/590/591/593 目前仅由测试驱动 | `routes.js:27-79` 五端点无改名；`createLibraryServices` 仅暴露服务 | 属本批裁定面（改名触发面不在本批端点内），登记备查 |

## 9. 五项逐条表态

| # | 最高要求 | 表态 | 依据 |
|---:|---|---|---|
| 1 | 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖 | **成立** | 29/29 seq 按 `rule-table.md` 本批裁定面落地且有实断言（§3）；越界部分逐条有跨批登记（N-01）；全量 `pass 132 / fail 0`；三校验 PASS；探针 23/23 |
| 2 | 模块化：依赖单向，职责分层，领域可脱离 UI 测试 | **成立** | 库域 import 单向、跨域仅 §3.3 两处注入、库域用例无 `.vue` 依赖、组合点单一（§4.2） |
| 3 | 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线 | **成立** | `present` 唯一写入口 `presence.js:27`；命名唯一 `naming.js`；改名/合并唯一 `renamer.js`；移除唯一 `removal.js:17`；路径唯一 `path-config.js`；扫描唯一 `scanner.js:45`；`005` 只追加、`db.js` 零改动；无覆写/旁路/双读（§5.1） |
| 4 | 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退 | **成立**（附 N-03、N-08） | 未建 B04/B05/B06 占位清理项（`cleanups` 仅两项且注释说明扩展点）；`redownload` 不伪报完成；`repair` 未批准 0 操作；校验只在系统边界。N-03（`cleanupCount` 仅测试调用）与 N-08（`renamer` 暂无产品调用方）属边缘，已登记、不改变本批判定 |
| 5 | 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示 | **成立**（附 N-03、N-04） | 改动面收敛到单点；同一事实单一表示（`library_root` 仅 `library_config` 一行、`present` 仅 `local_file`、非法字符表仅 `naming.js:12`、闸门态仅 `path-config.gate`）；41 项中 39 项零改动、2 项为明文接缝。N-04（盘上存在性由 scanner 与 presence 两处表达）已登记 |

五项同时成立 → 一审 PASS。

## 附录 A 审核范围与未核验项

### A.1 本轮实际执行（全部先跑后写）

1. 五项绑定哈希 + 60 项逐项实算 + 集合完整性 + BOM/CRLF。
2. 三校验器：`verify-batch-plan.mjs`（末行 `PASS V1–V7`）、`verify-schedule.mjs`（`PASS SCHEDULE（55 项 / 1120 条）`）、`verify-batch-table.mjs B03`（`PASS BATCH-TABLE B03`）。
3. 全量测试 `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"`：`tests 132 / pass 132 / fail 0 / skipped 0`。
4. 单跑 `tests/unit/library/domain-boundary.test.js`（`tests 3 / pass 3`）、`tests/integration/library/routes.test.js`（`tests 6 / pass 6`）。
5. 29 条原文逐字提取自 `GM_F02.json`；逐条实读 9 个库域 js + `identity/repository.js` + `main.js` + 2 个迁移 + 7 个库域测试文件断言体。
6. 41 项基线逐项哈希；`identity/repository.js` 与 `main.js` 对 `snapshots/m01-closed/` 做行级 diff。
7. 快照完整性：`MANIFEST.txt` 41 项 `SNAPSHOT_OK=41 SNAPSHOT_BAD=0`。
8. 负向/挂账 grep：库域网络符号 0 命中；`fill.json` 552/539 未实现；方案 `identity_event`/`/api/health` 0 命中；`main.js:19` `/api/health` 仍在。
9. 六项行为探针 + 1 项附加探针（§6）。

### A.2 受保护文件（当前实算）

| 文件 | 字节 | SHA256 | 与前序登记比对 |
|---|---:|---|---|
| `artifacts/B03/fill.json` | 194675 | `3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB` | 与派单值 MATCH |
| `artifacts/B03/rule-table.md` | 363663 | `FD68AC04F3C6BD35E2A98D1F951428CECC117128486E420D1D2B163A8DCD8253` | 与派单值 MATCH |
| `artifacts/B03/construction-plan.md` | 59964 | `F3410B02801A60CC96CBD4D03882CAAA989C99D0C004F51164CD638138D728DD` | 与派单值 MATCH |
| `artifacts/B03/candidates/m01-tree.txt` | 4132 | `AF1F00FE67971BF61F5124F7CEA14D4195D250863429C7870447A49936CBF980` | 与派单值 MATCH |
| `artifacts/B03/remediation-plan-r4.md` | 40316 | `39F36485450E1A97DB2BF89CA8E2E9E0E6FF8010B8C3A904B12FE16D51BF7CEB` | 与 `code-first-review-r1.md` §绑定 MATCH |
| `artifacts/B03/remediation-plan-r5.md` | 54131 | `77697CD0D6DBFA3FFD3F4E8D84236A8E707BD9179A7F2558F4497E94958BC307` | 同上 MATCH |
| `artifacts/B03/remediation-plan-r6.md` | 32493 | `DF932AB0CD66EB156DADB0D21A9769482CF725BBE823F1BE2E1F6FD91A85A275` | 同上 MATCH |
| `artifacts/B03/remediation-plan-r7.md` | 58609 | `7A8ECC203992D3EC64C9E4E45254268EB559A3F3FC68671054C06E40CBFA532E` | 同上 MATCH |
| `artifacts/B03/remediation-plan-r8.md` | 47640 | `C5FC28B6B978399E0C09F3EAAB6BD647C7624B2A406085CDA11415DA3DE6C475` | 同上 MATCH |
| `artifacts/B03/code-first-review-r1.md` | 47583 | `6964C2CBE4A3A874394EE8A3296379FE2F8A8B1A34BAB4A1FA30EC351BB439CD` | 与 `code-second-review-r2.md` 绑定 MATCH |
| `artifacts/B03/code-second-review-r1.md` | 31737 | `DD44B961560402530E16D6E037F1C9D9980ED4E287DEF86B940909A7E2B5F6AB` | 同上 MATCH |
| `artifacts/B03/code-second-review-r2.md` | 75968 | `4F0711C969E8486F02757C5A78E0D6630320CD971AA9565DAFF2B76867FC6314` | **无前序登记值**（见 N-07） |
| `artifacts/B03/snapshots/m01-closed/`（41 项 + MANIFEST） | — | 逐项与 MANIFEST 一致 | `SNAPSHOT_OK=41 / BAD=0` |

本文件为唯一写入，未覆盖 `code-first-review-r1.md`（M1 历史证据）。

### A.3 未核验项（明确声明，不作为 PASS 依据）

1. 真实 Windows 长路径/权限/杀软锁定下的改名与合并行为：探针只在临时目录、单进程下运行，未覆盖并发、多实例与真实盘符权限。
2. 真实 `D:\1an` 样本目录：本轮未读取（避免对授权样本做任何写风险），文件名解析只按 `naming.js` 约定与测试样本验证。
3. E2E（Playwright）：`tests/e2e/smoke.spec.js` 属 M0 脚手架，M2 无 UI 面，未跑浏览器链路。
4. 性能、恢复、断电一致性：按 AGENTS.md §6，文档与单测一致性不替代运行证据，本轮不出性能/恢复结论。
5. `code-second-review-r2.md` 的「未变」判定（无基线哈希，见 N-07）。
6. seq 576/579/580/581/582/583/585/586/588 的他批执行证据（B04/B05/B06/B07）：按 §13.1 与 notes[7] 属他批验收，本席不代验。
7. 二审权限面：本席无权宣布最终交付 PASS；本结论仅为「可提交二审」的资格线。

### A.4 依据清单

- `artifacts/B03/construction-plan.md`（59964 / `F3410B02…D728DD`）：§2.5 模块清单、§3.2 三纪律、§3.3 跨域调用点、§4 表归属、§5.1 端点、§7 逐条落点（L524—552）、§12 负向清单、§13.1 他批接缝。
- `artifacts/B03/rule-table.md`（363663 / `FD68AC04…CD8253`）第 161—189 行：seq 565—593 的 loc/plan/ev/status。
- `_intake/extracted/R275_D018/02_现行规则原件_已修正/GM_F02.json`：29 条规则原文（逐字）。
- `artifacts/B03/fill.json` notes[3]（12 项 `[选择]`）、notes[7]（越界移交）、rows 552/539。
- `artifacts/B03/snapshots/m01-closed/`（41 项基线）与 `artifacts/B03/candidates/m01-tree.txt`、`m02-tree.txt`。
- `AGENTS.md` §2/§4/§5/§6（权威顺序、重做协议、协作与重审触发线、可重复验证入口）。
