# B03 / M2 本地图库代码二审 r1

审核日期：2026-11-05。角色：独立只读二审；不参与实现、集成、整改或调度，未创建子代理。工作目录：`D:/program files/tools/codeg-YDP/`。审核对象仅为本报告 §1 绑定的候选。

## 1. 候选绑定

### 1.1 开工指定输入

第一条命令即实算 SHA256 与字节数；下列派单绑定全部匹配，随后才核读正文。

| 文件 | 实算字节 | 实算 SHA256 | 与派单比对 |
|---|---:|---|---|
| `artifacts/B03/candidates/m02-tree.txt` | 6159 | `E4A0924955EF59BBB2A5F049BF3B6322DA2215246438F9A8DA2E801C316CDEFB` | MATCH |
| `artifacts/B03/code-first-review-m02-r1.md` | 41625 | `4E46617C1BFA9DDB82C65F111159A85141536E383830BC7747171966C3894BF0` | MATCH |
| `artifacts/B03/construction-report-m02-r1.md` | 50982 | `0585229E6AE405F2057F3E0BA204808AF98C3AD2F64751B9E238AED1BE2E61ED` | MATCH |
| `artifacts/B03/construction-plan.md` | 59964 | `F3410B02801A60CC96CBD4D03882CAAA989C99D0C004F51164CD638138D728DD` | MATCH |
| `artifacts/B03/candidates/m01-tree.txt` | 4132 | `AF1F00FE67971BF61F5124F7CEA14D4195D250863429C7870447A49936CBF980` | MATCH |
| `artifacts/B03/rule-table.md` | 363663 | `FD68AC04F3C6BD35E2A98D1F951428CECC117128486E420D1D2B163A8DCD8253` | MATCH |
| `artifacts/B03/fill.json` | 194675 | `3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB` | MATCH |

### 1.2 60 项逐项实算表

每一行均对实际文件读字节后计算 SHA256，同时与清单的字节数、摘要相等比较。结果为 **60/60 MATCH**；全部 UTF-8 无 BOM、CR=0，换行均为 LF。候选清单本身无 BOM、无 CR，末行无终止 LF，不将末行 EOF 当作内容差异。

| # | 实盘路径 | 字节 | SHA256 | 内容绑定 | BOM / 行尾 |
|---:|---|---:|---|---|---|
| 1 | `package-lock.json` | 51869 | `DE959F742DFE8E64AC0E20C9447CE426FF077F5AB48FF643CA96F4ABBD2BC186` | MATCH | 无 / LF |
| 2 | `package.json` | 860 | `A50B8A67A181628902F545510CEFF10DF8EDEEA9669E60279A0B0A84D001B7E7` | MATCH | 无 / LF |
| 3 | `playwright.config.js` | 533 | `C0F3E9C70C1A0499980BB7DEE7FDB036EFB50AC9221DC98D0F275D81DA6818B6` | MATCH | 无 / LF |
| 4 | `src/server/artist-panel/query.js` | 1542 | `2E01CF92A3B5398199E1F249C65D578850B9EAED801CD2D8DB6D419FBC74C68B` | MATCH | 无 / LF |
| 5 | `src/server/config.js` | 1210 | `F146BF1F8E0C2220A9D9A8B2F7BC38AB883506FA7AC5BB70B7D41286DA83880C` | MATCH | 无 / LF |
| 6 | `src/server/db.js` | 1973 | `4B103D28EB1E3BEF2A688E61AF7BBABB1A385F856CF9120D54314FF3072192CB` | MATCH | 无 / LF |
| 7 | `src/server/db/migrations/001_identity.sql` | 3093 | `32DA7085E0F9E682436AF3CD45629623F31FE9771D3965E57AA690EFB1DFAF76` | MATCH | 无 / LF |
| 8 | `src/server/db/migrations/002_attribution.sql` | 543 | `A8E88FD562899EBF3F9918AF358B34503D5C1011E975776DA456CE17061963F7` | MATCH | 无 / LF |
| 9 | `src/server/db/migrations/003_account_health.sql` | 397 | `AC3D06FEBF0E49DA1450FA22C7B483FB42DC29919AE5E80F6C47484D7E49E598` | MATCH | 无 / LF |
| 10 | `src/server/db/migrations/004_library.sql` | 446 | `5AFE19BC7B080BBCB4E83695A19293996C789CA624F32C858EE199B936816832` | MATCH | 无 / LF |
| 11 | `src/server/db/migrations/005_library_columns.sql` | 1207 | `16E5068F7598E5F66787EE37C8D3E20083BA7BB93C93F4A5CD0E063467E06948` | MATCH | 无 / LF |
| 12 | `src/server/errors.js` | 334 | `5887E938FAFC04DCD387ADFFD1A89897F47094CDDA078990B2D6710A9282F247` | MATCH | 无 / LF |
| 13 | `src/server/http.js` | 3931 | `DCC870EE65BEB90DB6F287B0C3B3700122754F02788E8948B06661DEFD6DBEFF` | MATCH | 无 / LF |
| 14 | `src/server/identity/account-guard.js` | 812 | `7460FBA035E302A9B5A4C68BB348FA60CDD8B84DD3A267AE28F3D851AC69F7A0` | MATCH | 无 / LF |
| 15 | `src/server/identity/binding.js` | 13396 | `907862970D9250EAF6C4C924E785A49995A54F6143735F0E20621AC63AA51E6E` | MATCH | 无 / LF |
| 16 | `src/server/identity/conflicts.js` | 925 | `D8B71DB0126927FDAE086B4B6249409BB7A5E3428CE69EFFA799408571DF1C1E` | MATCH | 无 / LF |
| 17 | `src/server/identity/names.js` | 4268 | `06ED59667D8369E51A1702C2765E83CFEACC4BEAA7EBC65D39A183BD403989EE` | MATCH | 无 / LF |
| 18 | `src/server/identity/repository.js` | 13690 | `BA2C4B5EFC0B8F352B8EF599FB19284231A5A00D0C2D1107484E322AA7B7776B` | MATCH | 无 / LF |
| 19 | `src/server/identity/routes.js` | 2070 | `5450CEDBBFF60320FA78831E80409338E22333583F63BC10676F6F4BFA23A65E` | MATCH | 无 / LF |
| 20 | `src/server/library/naming.js` | 4147 | `11086CA936180AAAADB6D09412E16FDB959060C1D363E077C4EF39DFA385784C` | MATCH | 无 / LF |
| 21 | `src/server/library/path-config.js` | 3739 | `FF0A2E6433173E06E1642B52D12A6FA49485D01A004C57D5D14D3A9EF80D4870` | MATCH | 无 / LF |
| 22 | `src/server/library/presence.js` | 1712 | `FCEFAD95E14CCB64108603E9303D7BF1EBACC0DCCA6B332443AE0D3E430AFB95` | MATCH | 无 / LF |
| 23 | `src/server/library/removal.js` | 1526 | `4E82484F71CA62A32F7FE31780A4E45BD2FEDFCD06BBFCE2D2AF37B1AFB0BFDF` | MATCH | 无 / LF |
| 24 | `src/server/library/renamer.js` | 9334 | `609BADD3E3E7CD499D89D5E20725DF12FCF143A5C0478216C8C3DD49FBEC3268` | MATCH | 无 / LF |
| 25 | `src/server/library/repair.js` | 4860 | `9F379E2CBC3EA4E34BADF36D0109667BC8E120802A7366E0672F202F9217CF53` | MATCH | 无 / LF |
| 26 | `src/server/library/repository.js` | 4206 | `67D82F7BAB508512DDECE2670A76CB21D2F93A41DCA0650A6732D03D512667BB` | MATCH | 无 / LF |
| 27 | `src/server/library/routes.js` | 3681 | `EEC66C4875D0499230168B3FC7B7D81E31AC06BB980353DF60E4203FF6970578` | MATCH | 无 / LF |
| 28 | `src/server/library/scanner.js` | 3639 | `68493E99221A41EB971B4E2E60F7E4690A0E9BA2CDB0701474AF5ADB42105B13` | MATCH | 无 / LF |
| 29 | `src/server/main.js` | 1211 | `DB145097996432105CCA41EE18E5607C0FC3C98AF148937F4F60396E806777EB` | MATCH | 无 / LF |
| 30 | `src/web/App.vue` | 526 | `A567C4AF5699E6A529057B5802CA1F1EE96B1B09DF37EE6E4560D66B2898FD89` | MATCH | 无 / LF |
| 31 | `src/web/index.html` | 304 | `561377EA9EE5297A1A428311282D7B7C1C9A381D5CFAFD29BE47D7C8DFA1335E` | MATCH | 无 / LF |
| 32 | `src/web/main.js` | 259 | `FC951CD55AB60C1B0E782FE5FCE52F2D4CA6809BC5E21EDD97BAB38E4CEC3928` | MATCH | 无 / LF |
| 33 | `src/web/shell/AppBar.vue` | 297 | `93ED7E191EB160F367327A0E728FDF762EF9EACD85C68B0AF3ED8A927FD18F74` | MATCH | 无 / LF |
| 34 | `src/web/shell/store.js` | 245 | `B000C0042900FCE82C7BF1E8C8613B27AD8C189F622D5CA8B1960CF5D03F1366` | MATCH | 无 / LF |
| 35 | `src/web/shell/theme.js` | 588 | `A4B2BED37BB4E8AA90B25BDE09C3467A34F5F610268D7949FAC6D8A223EED416` | MATCH | 无 / LF |
| 36 | `src/web/shell/tokens.json` | 368 | `8455E8B7D542657848FE7AF05AEBDAAE460A50520E15A80C719A319910D9D409` | MATCH | 无 / LF |
| 37 | `tests/e2e/smoke.spec.js` | 520 | `DCEBD4C6B69A5FB011E8E392389F36E71AC208E284E734E2164B319635B97819` | MATCH | 无 / LF |
| 38 | `tests/integration/identity/_fixture.js` | 3916 | `70E6F24487EFA7BBD0CE1D701FCE874FFF669A721FC3A82530816AF1D83205F6` | MATCH | 无 / LF |
| 39 | `tests/integration/identity/binding.test.js` | 11239 | `4CD853ACD86ED7BFA788E6251C09B70781F80CAB198B6EF1A8B54B023AF6F7A2` | MATCH | 无 / LF |
| 40 | `tests/integration/identity/conflicts.test.js` | 6777 | `1D2FB7BED6BE64606EA93FA3AAD78A9E9AA82A823825E03B390C2A7F389D7620` | MATCH | 无 / LF |
| 41 | `tests/integration/identity/names.test.js` | 9192 | `A03EC463C0C9C668A0483F89130CD33AAA0EFA937CE2E18E5440F9F13FD9EC96` | MATCH | 无 / LF |
| 42 | `tests/integration/identity/repository.test.js` | 11967 | `8EB60C1608A2BDF558C333C7A0474F7A91CED78844FD365DDE5AE806AE2DA88C` | MATCH | 无 / LF |
| 43 | `tests/integration/identity/routes.test.js` | 10682 | `EA2D3C20271375859DA39158489328152C9899727E1356BF3BC57E9320D86AEE` | MATCH | 无 / LF |
| 44 | `tests/integration/identity/schema-negative.test.js` | 6885 | `86A099E643712B44A73F776C72B42F3EFF478E29AC57C2D04E7B358556A931D7` | MATCH | 无 / LF |
| 45 | `tests/integration/identity/transaction.test.js` | 5208 | `B870F24E1F4A73B7CC4A7243CCDC8CA31A7F9352C0300A6C2A8D11FC9E6014DA` | MATCH | 无 / LF |
| 46 | `tests/integration/library/_fixture.js` | 3543 | `7A43B29823E46A6B4278B1DCF140807B181B22C6ECDA2A072DE78DAA20E326F3` | MATCH | 无 / LF |
| 47 | `tests/integration/library/path-config.test.js` | 4648 | `715943B20CE6AD45331E2ACC43ADADF3FBEDB40B7AC4DAAFDBEBFE9565881E4B` | MATCH | 无 / LF |
| 48 | `tests/integration/library/presence.test.js` | 4197 | `085B472197A6EC61062BEF5B2D97480F3F63A01BC0044A73A91F9AE4F77A93B4` | MATCH | 无 / LF |
| 49 | `tests/integration/library/removal.test.js` | 8700 | `A855A144D9A4CF2128BB65C6CA7477EC99A54C89D46C428155F1A4ACA9FC9555` | MATCH | 无 / LF |
| 50 | `tests/integration/library/renamer.test.js` | 11470 | `295DBF256BEC5D861F8DEB06002C4EEDDE131080AABF9B776D5544B1024B1531` | MATCH | 无 / LF |
| 51 | `tests/integration/library/routes.test.js` | 8619 | `F4BF77C1F26F5448206DD8924130A72B364FA700721C9F21B73F4EED8D91AADD` | MATCH | 无 / LF |
| 52 | `tests/integration/library/scanner.test.js` | 7021 | `858137B39EF33D8DDD5CCFA01C047972925394A439214164F0B0FA329B370F4F` | MATCH | 无 / LF |
| 53 | `tests/integration/server/db.test.js` | 2722 | `9E3F5BD7F827EFAEDB3BE9A04D77EF69AD4CBADF0ABCF3A0767DA2C130ADD171` | MATCH | 无 / LF |
| 54 | `tests/integration/server/http.test.js` | 4124 | `BD94BA2FE821CBD6132F2CA7D24651C50AAF1D63CB4B185957E80B70580B85D8` | MATCH | 无 / LF |
| 55 | `tests/unit/identity/import-graph.test.js` | 2961 | `C58207F23A58704902173917B0D0388CFB98CE654BCF13F0A923F78B1CDE5FEC` | MATCH | 无 / LF |
| 56 | `tests/unit/identity/names.test.js` | 1078 | `08FC3BCBB74FEA88361D683B5E87E3C56A8AC0586F32D0A506D60E8BA59419A1` | MATCH | 无 / LF |
| 57 | `tests/unit/library/domain-boundary.test.js` | 2354 | `B5FD0D1865B843AB5B78FB99E71353A38AB962CFFCB451F69E9CC93E476FF5A8` | MATCH | 无 / LF |
| 58 | `tests/unit/library/naming.test.js` | 4290 | `8668E305A2072D748A652ADEDD374EDBF3EB8E7A08A0D0C3803B13B3783E103F` | MATCH | 无 / LF |
| 59 | `tests/unit/server/config.test.js` | 2482 | `36C7AD2884C3A2592A9346423EDFFFDB009482490038D4FA399F41D363F146A1` | MATCH | 无 / LF |
| 60 | `vite.config.js` | 219 | `23A0BE3CAE25DB50424AFE0020B85C4FEC92542A3F0740BFFF56670A6F628BB0` | MATCH | 无 / LF |

### 1.3 文件集合与快照

- 清单总数 60＝`src/`、`tests/` 56 项＋根目录 4 项；实盘 `src/`、`tests/` 恰为 56 项，额外 0、缺失 0。
- M01 清单绑定的 41 个实体在 `snapshots/m01-closed/` 内逐项字节数、SHA256 全匹配。
- 快照目录另有说明文件 `MANIFEST.txt`（5070 B / `5646074DECF91DA163A6A5C373008D373B7865572B803177CC764772AF2ADA0C`）。它不是第 42 个基线产品实体。初次库存脚本把该说明也纳入“目录必须等于清单”的过严条件，曾打印 `ACTUAL_BINDING BLOCKED []`；随即只读检查 MANIFEST，确认是“41 实体＋说明”。所有指定哈希均未出现不匹配，没有绕过哈希 STOP 条件。
- 写报告前重新实算 117 个去重后的已登记文件（候选、快照、指定输入、受保护文件），差异 0，见 §6。

## 2. 结论

**DECISION: FAIL。**

**ISSUES:** SR-M2-01、SR-M2-02、SR-M2-03、SR-M2-04、SR-M2-05、SR-M2-06、SR-M2-07。七项均有当前实际模块的自跑复现脚本及输出，见 §5 与 §7；不是仅凭文字或用例名判错。

**REQUIRED_CHANGES:** 仅整改 §7 所列七项实际缺陷，并针对相同业务输入补足能失败的行为断言后重新提交完整候选。一审已登记且本审仍判为非阻断的事项只登记，不要求整改。

**EVIDENCE:** 60/60 候选匹配、41/41 快照匹配、39 项基线逐字节不变；三校验 PASS；全量单元/集成测试 132/132 PASS；自建探针进一步复现测试未覆盖的失败路径、命名闭环、实际接线和纠错冲突。

**NOTES:** 现有测试全绿不能消除已复现的业务缺陷。方案中的实现路线不被提升为原件通过条件；没有要求安全合并必须原子完成，也没有因允许恢复的中间目录状态单独阻断。SR-M2-01 针对旧目录继续下载承诺与真实登记失配；SR-M2-07 针对已经暴露的纠错执行器，不把 M4 尚未建设的完整人工审核工作流算作本轮漏项。

二审 PASS 才能使 M2 代码层终审收口；本轮为 FAIL，M2 未收口。即使后续二审 PASS，B03 全批仍须 M3—M5 施工与 M6 收口，本报告不宣布全批完成。

## 3. 29 条逐条终审表

直接读取 `02_现行规则原件_已修正/GM_F02.json` 的 29 条对象，与 `rule-table.md` L161—189 的 id、choice、rule 逐字比较：**29/29 EXACT True**；不是由施工报告或一审结论推导。下表第 n 行对应方案 L524+n−1、对照表 L161+n−1；原件数组索引为 0 起算。

“本域通过”仅指本轮已建责任面的有效断言；明确移交的下载、缓存、任务、备份、UI 执行面不计已验收。“不符”均指向实跑阻断，而非措辞或原件未指定的算法。

| seq / ID / 原件索引 | 原文（choice 后为 rule，逐字核对） | 实读代码与断言体 | 本轮判定 |
|---|---|---|---|
| 565 / GM-006 / [0] | A；同一画师的多文件夹可安全合并；改画师文件夹名及图片中的画师名，保留不同图片及原始编号、页码和格式。 | renamer.js:167—207；renamer.test.js:17—90 实际比较前后内容哈希集合、编号页码及旋转边车，失败样例在第一项移动即失败，没有覆盖目标目录本已参与合并。 | 不符：SR-M2-03 的目标来源目录图片仍为旧名、冲突输出后续无法归属；SR-M2-05 缺产品合并消费者。正常不丢图探针 P07 通过。 |
| 566 / GM-007 / [1] | A；文件名出现旧画师名或已知旧别名时更新为标准画师名；无画师名则追加新名；同步配套旋转记录，其他文件不动。 | naming.js:55—97、renamer.js:34—54；naming.test.js:31—67 验替换/追加与边车字符串，未覆盖可解析 .txt、映射过的旧名与冲突后缀。 | 不符：SR-M2-03；.txt 被改名，A:B 的本地旧名 A_B 未替换，冲突文件再改名保留旧名。 |
| 567 / GM-008 / [2] | B；同一画师文件夹自动命名优先级可覆盖旧的人工文件夹名；须进行安全重命名。 | renamer.js:65—129；renamer.test.js:93—116 确认显式调用可覆盖人工目录名，但只走成功路径。 | 不符：SR-M2-01、SR-M2-05。普通人工名覆盖能力确实存在，不能据此证明失败安全或自动接线。 |
| 568 / GM-014 / [3] | 待核对；画师勾选只确定当前瀑布流显示哪些画师；不决定该画师后台是否抓取作品。 | identity/repository.js:209—232；routes.test.js:13—29 先建立非空抓取集合，再切换勾选并比较集合快照。 | 本域通过；断言有效，不以空集合不变充数。实际抓取执行仍属 B04。 |
| 569 / GM-025 / [4] | 未知；用户主动删除/移动导致本地文件不存在时，保留作品记录与对应下载历史，不误当作从未管理过。 | presence.js:19—31；presence.test.js:11—31 比较行 id、owned、present；P04 比较除 present 外整行及身份集合。 | 本域通过：只标 present，作品登记不删、不自动重下；完整下载历史执行面不在 M2。 |
| 570 / GM-061 / [5] | 待核对；用户实际移除某画师在1an中的整个人物文件夹时，软件对应清除画师管理项/关联任务，不凭旧记录悄悄复活。 | removal.js:17—26、identity/repository.js:248—254；removal.test.js:18—52 验账号/别名清除、其他画师保留、重新收录；P05 另证原图不删。 | 本域清理通过；目录变化的持续触发不成立，见 seq 574 / SR-M2-04；不宣称关联任务执行已验。 |
| 571 / GM-062 / [6] | A；用户在1an下建立新画师文件夹后软件可发现并收录；初始勾选，身份未确认的保持待识别。 | scanner.js:65—74、identity/repository.js:237—243；scanner.test.js:12—25 实验收录、勾选、pending_identity 与空 fetch scope；P06 独立复核。 | 收录用例通过；启动及持续触发的缺口分别在 575、574，不能将手工 scan 的成功写成自动完成。 |
| 572 / GM-063 / [7] | A；本地已有图像文件名可解析并可靠匹配作品时，将其识别为已拥有/已下载。 | scanner.js:19—40、naming.js:17—18/55—66；scanner.test.js:28—48 实际核 owned 与不确定文件未入库。 | 不符：SR-M2-03；456 A.txt 被当图片 owned=1，软件自己生成的冲突名反而进入 unattributed。原测试正反样本不足。 |
| 573 / GM-064 / [8] | A；无法可靠归属到作品的本地图片不乱移动、不猜测归属，也不直接塞进瀑布流。 | scanner.js:25—32；scanner.test.js:51—67 逐字节比较目录树、核无登记且 unattributed 有项。 | 该扫描分支本域通过；没有移动/改名或瀑布流数据入口。人工核对展示归 B08，未代验。 |
| 574 / GM-079 / [9] | A；画师文件夹整体新增/移除持续同步管理；现有文件夹内部文件增删由第80题另定。 | scanner.js:45—86；scanner.test.js:70—85 每次变化后都由测试主动 scan，没有持续同步机制。 | 不符：SR-M2-04；运行时仅手动 rescan 路由消费 scanner，新增/移除不会持续被发现。 |
| 575 / GM-080 / [10] | B；已有画师文件夹内部的图片文件增删，在程序启动或手动刷新时扫描；不持续监听单个文件变化。 | scanner.js:11—42、routes.js:48、main.js:30；scanner.test.js:88—108 手工调用代替启动，静态禁止所有监听范围又宽于“单个文件”。 | 不符：SR-M2-04；主入口启动只核已有记录存在性，没有扫描内部新增图片。手动刷新路径的更新有效。 |
| 576 / GM-142 / [11] | A；移除画师时同步删除该画师的普通封面缓存，不影响其他画师及本地正式图片。 | removal.js:9—25；removal.test.js:55—73 只验本域登记与其他画师；P05 验移除服务本身保留本地原图。 | 本域范围通过；封面缓存实际清理由 B06 提供，本轮无缓存实现，不能宣布整条完成。 |
| 577 / GM-143 / [12] | A；1an库路径暂时不可访问时不误判全部画师已被删除，不破坏画师管理数据。 | scanner.js:46—52、path-config.js:12—18；scanner.test.js:111—129 与 P02 均隔离根路径后比对完整画师集合并恢复。 | 本域通过：冻结、removedFolders=[]、两画师记录保留、恢复后可扫描。 |
| 578 / GM-171 / [13] | A；将整个1an图库迁移到新目录后，管理系统应安全更新图库关联路径并保留配置和画师数据。 | path-config.js:57—91；path-config.test.js:16—50 比较迁移前后行内容、关联访问及失败未完成标记。 | 本域通过：成功切换保留数据，目标不可用时不伪报完成；不额外要求原件未规定的原子呈现或持续可访问。 |
| 579 / GM-172 / [14] | A；图库位置变化时相应地安全更新默认管理备份目录，不丢失已有备份记录。 | path-config.js:8—9/78—85；path-config.test.js:53—70 实测 backupDir 派生、旧路径留存及失败不改当前配置。 | 本域路径派生通过；backupHistory 仅旧备份目录记录，实际备份文件/记录保留与导出归 B07，未代验。 |
| 580 / GM-173 / [15] | A；用户切换图库目录时暂时暂停受影响的正式图片下载，路径安全切换后自动恢复。 | path-config.js:29—35/57—91；path-config.test.js:73—90 真正检查 staging 时暂停、完成后恢复。 | 本域闸门语义通过；“无半写文件”现有断言只是本域未写文件，实际下载暂停/恢复证据归 B06。 |
| 581 / GM-175 / [16] | A；移除某画师时只终止该画师的相关任务，不影响其他画师任务继续。 | removal.js:17—26；removal.test.js:76—96 只有登记范围、可重入、其他画师不变，没有运行任务。 | 本域范围通过；任务终止本体不存在，按对照表越界登记留 B04，不能凭用例名声称任务继续或终止已验。 |
| 582 / GM-226 / [17] | A；从1an移除画师目录后同步清理该画师所有历史作品元数据、下载和相似关系记录；不清理其他画师或库外原图。 | removal.js:9—25；removal.test.js:99—122 核本域登记、其他画师、库外文件哈希及重入；P05 复核。 | 本域范围/可重入通过；相似关系、下载记录实际清理仍为 B05/B06 移交。 |
| 583 / GM-227 / [18] | A；确认画师目录被移除后立即从当前瀑布流及画师列表删除该画师内容，不要求重启页面。 | removal.js:19—26、artist-panel/query.js:5—35；removal.test.js:125—140 确认前后直接读取同一身份仓储。 | 本域确认闸门与当前会话读模型通过；UI 推送与瀑布流即时刷新未建，按 M5/B05 留待验收。 |
| 584 / GM-228 / [19] | C；画师文件夹移除过程中已有大图预览的处理保持旧项目实际方式，不新增强制关闭预览的行为。 | removal.test.js:143—151 的关闭调用扫描有效；固定 cleanupCount=2 断言不是预览行为证据。 | “不新增强制关闭”负向面通过；既有预览生命周期无当前实现可核，不虚构复原证据。N-03 单列登记。 |
| 585 / GM-251 / [20] | A；本地正式原图存在性仅在后端启动或手动刷新时统一核查，不实时监听、不在浏览卡片时额外检查。 | presence.js:35—47、main.js:30、routes.js:48；presence.test.js:34—53 与 domain-boundary.test.js:35—52 验手动刷新和 web 无引用。 | 本域调用时机通过：启动/手动核查，无监听/卡片调用；本条不是启动新增文件扫描的证据。下载状态完整联动归 B06。 |
| 586 / GM-252 / [21] | A；本地原图核验放后台执行，不阻塞正常瀑布流、高清预览和下载；确认丢失后更新相应下载状态。 | presence.js:19—43；presence.test.js:56—76 只证明第一个 setImmediate 前微任务可运行，未证明核查过程中事件循环能推进。 | 不符：SR-M2-06；四次慢 stat 连续占主线程约 101 ms，其他已排队回调在全部检查后才执行。 |
| 587 / GM-272 / [22] | C；不存在软件内删除本地原图入口，不新增。用户在软件外删除文件后仅在核实缺失时标记；作品记录、下载历史保留，是否重新下载由用户主动发起（GM-251/252/264/317）。 | routes.js 五端点无 DELETE、无 unlink，presence 只写 present；routes.test.js:32—56 核负向入口与保留记录。 | 本域负向面通过；未建 ArtistRow 不作为缺失的删除入口；B06 下载历史、M5 UI 未代验。 |
| 588 / GM-288 / [23] | A；用户再次主动点下载时直接重新下载，不需二次确认 | routes.js:53—60；routes.test.js:59—86 仅断言响应 triggered/pending/noConfirmation 和原记录保留，未启动下载器。 | 仅无二次确认的端点响应面成立；没有真实下载请求/任务或成功后状态证据，B06 移交继续保留，不记整条已完成。 |
| 589 / GM-289 / [24] | B；自动将该画师原文件夹改成新名，图片和后续下载沿用新目录 | renamer.js:65—129；renamer.test.js:118—136 由测试显式调用 renamer，未触发实际账号改名链。 | 不符：SR-M2-05 的真实 PATCH 后标准名已 New、目录仍 Manual；另有 SR-M2-03 文件名闭环缺口。 |
| 590 / GM-290 / [25] | A；短暂暂停文件保存，改名成功后自动继续下载 | renamer.js:111—128/143—162；renamer.test.js:139—155 比较 pause/resume 历史与成功后门状态，未运行下载任务。 | 函数级闸门本域通过；实际保存消费者/下载继续归 B06。自动改名接线缺口见 589，不拿门历史替代下载并发证据。 |
| 591 / GM-291 / [26] | A；继续使用旧目录正常下载，后台自动重试改名 | renamer.js:58/120—160；renamer.test.js:158—198 仅单画师、目标预先存在失败。P03 验成功恢复及 3 次重试上限。 | 不符：SR-M2-01 在后段失败不保留可用旧目录；SR-M2-02 跨画师成功清掉前一待重试。 |
| 592 / GM-292 / [27] | A；界面仍显示来源原名，本地文件夹名自动替换非法字符 | naming.js:12—42；naming.test.js:15—28 精确验证 sourceName、localName、替换表及位置。 | 本域映射函数通过；未以函数返回 sourceName 充当真实 UI 展示证据。映射后的旧名再改名错误归 566/593、SR-M2-03。 |
| 593 / GM-293 / [28] | B；修改目录及已有图片文件名中的画师名，保留作品编号/格式/内容并同步路径 | renamer.js:34—99/167—207；renamer.test.js:200—224 核哈希与部分文件名，却未检查旧名-1 样本最终画师名。 | 不符：SR-M2-01、SR-M2-03、SR-M2-05。数据哈希未丢并不等于名称和记录路径同步已完整。 |

源文件均位于 `_intake/extracted/R275_D018/02_现行规则原件_已修正/`。表内短文件名的产品路径为 `src/server/library/`（特别标出 identity、main、query 者除外）；测试路径为 `tests/integration/library/`，naming/domain-boundary 单元测试位于 `tests/unit/library/`。

## 4. §3.3 接缝与 M0/M1 逐字节对照

### 4.1 41 项实体比较

逐项以 `Path.read_bytes()` 比较快照与当前实盘，不以时间戳或 Git 状态代替内容比较。

| 基线路径 | M01 字节 | M02 字节 | 字节比较 |
|---|---:|---:|---|
| `package-lock.json` | 51869 | 51869 | 完全相同 |
| `package.json` | 860 | 860 | 完全相同 |
| `playwright.config.js` | 533 | 533 | 完全相同 |
| `src/server/artist-panel/query.js` | 1542 | 1542 | 完全相同 |
| `src/server/config.js` | 1210 | 1210 | 完全相同 |
| `src/server/db.js` | 1973 | 1973 | 完全相同 |
| `src/server/db/migrations/001_identity.sql` | 3093 | 3093 | 完全相同 |
| `src/server/db/migrations/002_attribution.sql` | 543 | 543 | 完全相同 |
| `src/server/db/migrations/003_account_health.sql` | 397 | 397 | 完全相同 |
| `src/server/db/migrations/004_library.sql` | 446 | 446 | 完全相同 |
| `src/server/errors.js` | 334 | 334 | 完全相同 |
| `src/server/http.js` | 3931 | 3931 | 完全相同 |
| `src/server/identity/account-guard.js` | 812 | 812 | 完全相同 |
| `src/server/identity/binding.js` | 13396 | 13396 | 完全相同 |
| `src/server/identity/conflicts.js` | 925 | 925 | 完全相同 |
| `src/server/identity/names.js` | 4268 | 4268 | 完全相同 |
| `src/server/identity/repository.js` | 12470 | 13690 | 仅允许接缝增量 |
| `src/server/identity/routes.js` | 2070 | 2070 | 完全相同 |
| `src/server/main.js` | 791 | 1211 | 仅允许接缝增量 |
| `src/web/App.vue` | 526 | 526 | 完全相同 |
| `src/web/index.html` | 304 | 304 | 完全相同 |
| `src/web/main.js` | 259 | 259 | 完全相同 |
| `src/web/shell/AppBar.vue` | 297 | 297 | 完全相同 |
| `src/web/shell/store.js` | 245 | 245 | 完全相同 |
| `src/web/shell/theme.js` | 588 | 588 | 完全相同 |
| `src/web/shell/tokens.json` | 368 | 368 | 完全相同 |
| `tests/e2e/smoke.spec.js` | 520 | 520 | 完全相同 |
| `tests/integration/identity/_fixture.js` | 3916 | 3916 | 完全相同 |
| `tests/integration/identity/binding.test.js` | 11239 | 11239 | 完全相同 |
| `tests/integration/identity/conflicts.test.js` | 6777 | 6777 | 完全相同 |
| `tests/integration/identity/names.test.js` | 9192 | 9192 | 完全相同 |
| `tests/integration/identity/repository.test.js` | 11967 | 11967 | 完全相同 |
| `tests/integration/identity/routes.test.js` | 10682 | 10682 | 完全相同 |
| `tests/integration/identity/schema-negative.test.js` | 6885 | 6885 | 完全相同 |
| `tests/integration/identity/transaction.test.js` | 5208 | 5208 | 完全相同 |
| `tests/integration/server/db.test.js` | 2722 | 2722 | 完全相同 |
| `tests/integration/server/http.test.js` | 4124 | 4124 | 完全相同 |
| `tests/unit/identity/import-graph.test.js` | 2961 | 2961 | 完全相同 |
| `tests/unit/identity/names.test.js` | 1078 | 1078 | 完全相同 |
| `tests/unit/server/config.test.js` | 2482 | 2482 | 完全相同 |
| `vite.config.js` | 219 | 219 | 完全相同 |

结果：39 项完全相同，额外差异 0。新增 19 项＝9 个 library 模块＋005 迁移＋9 个 library 测试/夹具文件。

### 4.2 两处允许增量

`identity/repository.js`：快照 12470 B / `B230EBBE27377347A3B87E45E779698CB688AE0376BBB163B78858E21B822A6C` → 当前 13690 B / `BA2C4B5EFC0B8F352B8EF599FB19284231A5A00D0C2D1107484E322AA7B7776B`。只增加 `ensureArtistFromFolder`、`clearForArtist` 及其相邻注释，既有方法字节未改。建档只在 identity 仓储写身份表；清理只删除指定 artistId 的 selection、scope、候选、账号、名字与 artist 行。移除外层事务覆盖两域。

`main.js`：快照 791 B / `B5D1A2DA7E05E2AC0FADF5B687540372C1A20A995419F6B04BAF9FEAF6235ECB` → 当前 1211 B / `DB145097996432105CCA41EE18E5607C0FC3C98AF148937F4F60396E806777EB`。只增加 library import、服务装配、路由挂载和启动 presence 核查；既有 health/identity/监听逻辑未改。

下列为本次实际 unified diff 与集合输出（SAME 行省略；完整 41 项比较见上表）：

```diff
DIFF src/server/identity/repository.js
--- snapshot/src/server/identity/repository.js
+++ src/server/identity/repository.js
@@ -232,6 +232,28 @@
       return all('SELECT artist_id FROM artist_selection ORDER BY artist_id').map((r) => r.artist_id);
     },
 
+    // ��3.3 ������õ㣺library/scanner.js ����ʱ���ã����ݱ����ɱ��ļ�д��
+    // 571�����ļ�����¼ �� ��ʶ�𣨲�ץȡ������ʼ��ѡ��546���������������»�ʦ��¼��
+    ensureArtistFromFolder(folderName) {
+      return repository.transaction(() => {
+        const artistId = repository.createArtist({ status: 'pending_identity' });
+        repository.setCurrentName(artistId, folderName, 'manual');
+        repository.setSelection(artistId, true);
+        return artistId;
+      });
+    },
+
+    // ��3.3 ������õ㣺library/removal.js �Ƴ���ʦʱ�ķ�����������Χֻ�޸û�ʦ��
+    // 570����������������״̬����ƾ�ɼ�¼���546���� id �ı������˺Ų������
+    clearForArtist(artistId) {
+      run('DELETE FROM artist_selection WHERE artist_id = ?', artistId);
+      run('DELETE FROM artist_fetch_scope WHERE artist_id = ?', artistId);
+      run('DELETE FROM binding_candidate WHERE artist_id = ?', artistId);
+      run('DELETE FROM account WHERE artist_id = ?', artistId);
+      run('DELETE FROM artist_name WHERE artist_id = ?', artistId);
+      run('DELETE FROM artist WHERE id = ?', artistId);
+    },
+
     // ---- binding_candidate��548 ��֤�ݶ��� / 549 ���Ϸ�֧ / 540 ���ظ�������----
     addCandidate({ artistId, platform, accountUid, displayName = '', evidence = [] }) {
       const existing = one(

DIFF src/server/main.js
--- snapshot/src/server/main.js
+++ src/server/main.js
@@ -4,12 +4,14 @@
 import { createHandler } from './http.js';
 import { createIdentityRepository } from './identity/repository.js';
 import { createIdentityRoutes } from './identity/routes.js';
+import { createLibraryServices, createLibraryRoutes } from './library/routes.js';
 
 const config = loadConfig();
 const db = openDatabase(config.dbFile);
 migrate(db);
 
 const repo = createIdentityRepository(db);
+const library = createLibraryServices({ db, identityRepo: repo, config });
 
 const routes = [
   {
@@ -18,9 +20,12 @@
     handler: () => ({ status: 'ok' }),
   },
   ...createIdentityRoutes({ repo }),
+  ...createLibraryRoutes({ services: library }),
 ];
 
 const server = http.createServer(createHandler({ routes, staticRoot: config.staticRoot }));
 server.listen(config.port, config.host, () => {
   console.log(`R275 ���ʵ�ַ: http://${config.host}:${config.port}/`);
+  // 585���������ʱͳһ�˲�һ�α�����ʽԭͼ�����ԣ�586����ִ̨�У���������������
+  library.presence.verifyPresence().catch((err) => console.error('presence check failed', err));
 });

NEW_FILES
src/server/db/migrations/005_library_columns.sql
src/server/library/naming.js
src/server/library/path-config.js
src/server/library/presence.js
src/server/library/removal.js
src/server/library/renamer.js
src/server/library/repair.js
src/server/library/repository.js
src/server/library/routes.js
src/server/library/scanner.js
tests/integration/library/_fixture.js
tests/integration/library/path-config.test.js
tests/integration/library/presence.test.js
tests/integration/library/removal.test.js
tests/integration/library/renamer.test.js
tests/integration/library/routes.test.js
tests/integration/library/scanner.test.js
tests/unit/library/domain-boundary.test.js
tests/unit/library/naming.test.js

```

### 4.3 职责与数据写入

library 由 routes 装配，服务使用所属 repository 及 db 公共事务，不反向 import UI。身份写入仍经两处登记接缝；没有新增跨域 SQL 写身份表。005 只为本里程碑增加 library 非键列，没有改动 001—004 或给 M1 业务补兼容迁移。领域可以脱离 Vue/HTTP 用真实 SQLite 与文件系统执行（§5 自建探针即证据）。

上述结构检查通过不代表功能完整；缺失的实际自动调用链分别列为 SR-M2-04/05，不拿“只暴露函数”抵消规则义务。

## 5. 行为探针记录与自跑校验

### 5.1 方法与边界

自建程序均由 PowerShell here-string 经 stdin 传给 Node，不落盘脚本；数据库均为 `new DatabaseSync(':memory:')`，使用真实 `migrate` 和当前候选模块。文件 I/O 仅在各程序自己建立的 `D:/tmp/r275-second-m02-*` 临时目录，清理前核实绝对路径属于系统临时根且带任务前缀。运行结束目录已清理。

脚本 A 覆盖任务要求的七类基础行为。B、C、D 为反例扩展；N 复核一审 N-04。全部最终自跑 exit code=0，表示“脚本内对观察结果的断言成立”，**不表示业务缺陷通过验收**；B/C/D 的 REPRO 行就是阻断复现结果。

首次 A 探针因 SQLite 行使用 null prototype、与普通对象做 deepStrictEqual 而在字段完全相同时失败；把两侧统一成普通对象后重跑，未改产品。D 首次未捕捉到产品回滚抛出的 ENOENT；随后只修改 stdin 探针以捕捉异常并检查现场，未修改执行器。两者均不以探针自身问题冒充额外产品缺陷；D 捕捉到的现场属于 SR-M2-07。

### 5.2 脚本 A：七类基础行为

复跑命令：将下列全文直接置于 PowerShell `@' ... '@ | node --input-type=module`，在项目根运行。这里保留本次实际执行的 stdin 全文。

```javascript
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from './src/server/db.js';
import { createIdentityRepository } from './src/server/identity/repository.js';
import { createLibraryServices } from './src/server/library/routes.js';
const fixtures = [];
function fixture() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-second-m02-'));
  const root = path.join(dir, 'library'); fs.mkdirSync(root);
  const db = new DatabaseSync(':memory:'); migrate(db);
  const identity = createIdentityRepository(db), queue = [];
  const s = createLibraryServices({ db, identityRepo: identity,
    config: { libraryRoot: root }, schedule: fn => queue.push(fn) });
  const f = { dir, root, db, identity, queue, s };
  fixtures.push(f); return f;
}
function add(f, folder, files = { ['123 p0 '+folder+'.jpg']: 'image' }) {
  fs.mkdirSync(path.join(f.root, folder));
  for (const [name, content] of Object.entries(files))
    fs.writeFileSync(path.join(f.root, folder, name), content);
}
const snap = f => JSON.stringify(f.s.repo.listAllFiles());
const log = (id, data) => console.log(id+' '+JSON.stringify(data));
try {
  {
    const f = fixture(); add(f,'A'); const first=f.s.scanner.scan();
    fs.writeFileSync(path.join(f.root,'A','456 p1 A.png'),'other');
    const internal=f.s.scanner.scan();
    assert.deepEqual(internal.added,[]); assert.deepEqual(internal.removedFolders,[]);
    assert.equal(f.s.repo.listAllFiles().length,2);
    add(f,'B'); const added=f.s.scanner.scan();
    fs.renameSync(path.join(f.root,'B'),path.join(f.dir,'removed-B'));
    const removed=f.s.scanner.scan();
    assert.deepEqual(added.added,['B']); assert.deepEqual(removed.removedFolders,['B']);
    log('P01_PASS',{first:first.added,internal:{added:internal.added,removed:internal.removedFolders},
      added:added.added,removed:removed.removedFolders});
  }
  {
    const f=fixture(); add(f,'A'); add(f,'B'); f.s.scanner.scan();
    const before=JSON.stringify(f.s.repo.listFolders());
    fs.renameSync(f.root,f.root+'-hidden');
    const r=f.s.scanner.scan();
    assert.equal(r.frozen,true); assert.equal(JSON.stringify(f.s.repo.listFolders()),before);
    assert.deepEqual(r.removedFolders,[]);
    fs.renameSync(f.root+'-hidden',f.root);
    assert.equal(f.s.scanner.scan().frozen,false);
    log('P02_PASS',{reason:r.reason,artistCount:f.identity.listArtists().length,removed:r.removedFolders});
  }
  {
    const f=fixture(); add(f,'A'); f.s.scanner.scan();
    const id=f.s.repo.listFolders()[0].artist_id;
    fs.mkdirSync(path.join(f.root,'New'));
    const r=f.s.renamer.renameArtistFolder({artistId:id,standardName:'New',oldNames:['A']});
    assert.equal(r.ok,false); assert.equal(f.s.renamer.pending().attempts,0);
    assert.equal(f.s.pathConfig.gate.isPaused(),false);
    assert.equal(fs.readFileSync(path.join(f.root,'A','123 p0 A.jpg'),'utf8'),'image');
    fs.rmdirSync(path.join(f.root,'New')); f.queue.shift()();
    assert.equal(f.s.renamer.pending(),null); assert.equal(f.s.repo.getFolder(id).rel_path,'New');
    log('P03_PASS',{failed:r,successfulRetryFolder:f.s.repo.getFolder(id).rel_path});
    const g=fixture(); add(g,'A'); g.s.scanner.scan();
    const gid=g.s.repo.listFolders()[0].artist_id; fs.mkdirSync(path.join(g.root,'New'));
    g.s.renamer.renameArtistFolder({artistId:gid,standardName:'New',oldNames:['A']});
    let retries=0; while(g.queue.length) { assert.ok(retries<10); g.queue.shift()(); retries++; }
    assert.equal(retries,3); assert.equal(g.s.renamer.pending(),null);
    log('P03_BOUND_PASS',{retries,remaining:g.queue.length,folder:g.s.repo.getFolder(gid).rel_path});
  }
  {
    const f=fixture(); add(f,'A'); f.s.scanner.scan();
    const before=f.s.repo.listAllFiles()[0];
    const identityBefore=JSON.stringify(f.identity.listArtists());
    fs.unlinkSync(path.join(f.root,'A','123 p0 A.jpg'));
    const r=await f.s.presence.verifyPresence(), after=f.s.repo.listAllFiles()[0];
    assert.deepEqual({...before,present:0},{...after});
    assert.equal(JSON.stringify(f.identity.listArtists()),identityBefore);
    log('P04_PASS',{updates:r.updates,id:after.id,owned:after.owned,onlyChanged:'present'});
  }
  {
    const f=fixture(); add(f,'A'); add(f,'B'); f.s.scanner.scan();
    const a=f.s.repo.findFolderByRelPath('A').artist_id,b=f.s.repo.findFolderByRelPath('B').artist_id;
    f.identity.addAccount({artistId:a,platform:'p',accountUid:'old'});
    const bBefore=JSON.stringify({artist:f.identity.getArtist(b),files:f.s.repo.listFiles(b)});
    const no=f.s.removal.removeArtist({artistId:a,confirmed:false}); assert.equal(no.removed,false);
    assert.notEqual(f.identity.getArtist(a),null);
    const yes=f.s.removal.removeArtist({artistId:a,confirmed:true});
    const again=f.s.removal.removeArtist({artistId:a,confirmed:true});
    assert.equal(yes.removed,true); assert.equal(again.reason,'already_removed');
    assert.equal(f.identity.getArtist(a),null); assert.deepEqual(f.identity.listAccounts(a),[]);
    assert.equal(bBefore,JSON.stringify({artist:f.identity.getArtist(b),files:f.s.repo.listFiles(b)}));
    assert.equal(fs.readFileSync(path.join(f.root,'A','123 p0 A.jpg'),'utf8'),'image');
    log('P05_PASS',{unconfirmed:no,confirmed:yes,reentrant:again,otherArtistUnchanged:true,originalRetained:true});
  }
  {
    const f=fixture(); const id=f.identity.ensureArtistFromFolder('Unconfirmed');
    assert.equal(f.identity.getArtist(id).status,'pending_identity');
    assert.equal(f.identity.isSelected(id),true); assert.equal(f.identity.getFetchScope(id),null);
    log('P06_PASS',{artist:f.identity.getArtist(id),selected:true,fetchScope:null});
  }
  {
    const f=fixture(); add(f,'A',{'123 p0 A.jpg':'one'}); f.s.scanner.scan();
    const id=f.s.repo.listFolders()[0].artist_id;
    add(f,'B',{'123 p0 B.jpg':'different'});
    const r=f.s.renamer.mergeArtistFolders({artistId:id,sourceFolders:['A','B'],standardName:'New',oldNames:['A','B']});
    const files=fs.readdirSync(path.join(f.root,'New')).sort();
    const hashes=files.map(n=>crypto.createHash('sha256').update(fs.readFileSync(path.join(f.root,'New',n))).digest('hex')).sort();
    const expected=['one','different'].map(c=>crypto.createHash('sha256').update(c).digest('hex')).sort();
    assert.equal(r.ok,true); assert.equal(files.length,2); assert.deepEqual(hashes,expected);
    assert.ok(files.every(n=>n.startsWith('123 p0 ')&&n.endsWith('.jpg')));
    log('P07_PASS',{result:r,files,allContentsPreserved:true});
  }
} finally {
  for (const f of fixtures.reverse()) {
    f.db.close();
    const resolved=path.resolve(f.dir), tmp=path.resolve(os.tmpdir());
    assert.ok(path.dirname(resolved)===tmp && path.basename(resolved).startsWith('r275-second-m02-'));
    fs.rmSync(resolved,{recursive:true,force:true});
  }
}
```
自跑输出（exit 0）：

```text
P01_PASS {"first":["A"],"internal":{"added":[],"removed":[]},"added":["B"],"removed":["B"]}
P02_PASS {"reason":"path_unavailable","artistCount":2,"removed":[]}
P03_PASS {"failed":{"ok":false,"continueOnOldDir":true,"pending":true,"error":"target_folder_exists"},"successfulRetryFolder":"New"}
P03_BOUND_PASS {"retries":3,"remaining":0,"folder":"A"}
P04_PASS {"updates":[{"relPath":"A/123 p0 A.jpg","present":false}],"id":1,"owned":1,"onlyChanged":"present"}
P05_PASS {"unconfirmed":{"removed":false,"reason":"not_confirmed"},"confirmed":{"removed":true,"artistId":1,"cleanups":2},"reentrant":{"removed":false,"reason":"already_removed"},"otherArtistUnchanged":true,"originalRetained":true}
P06_PASS {"artist":{"id":1,"status":"pending_identity"},"selected":true,"fetchScope":null}
P07_PASS {"result":{"ok":true,"moved":2,"target":"New","isTargetSource":false,"conflicts":[]},"files":["123 p0 New-1.jpg","123 p0 New.jpg"],"allContentsPreserved":true}
```

P01 只证明显式扫描时，文件夹增删结果与内部文件登记彼此分明；**不证明持续触发**。P02 验冻结与恢复；P03 验目标在动手前就冲突时的旧目录保留、pending 与 3 次上限；P04 验只写 present；P05 验范围、重入、confirmed；P06 验待识别和初始勾选；P07 验合并不丢图且冲突唯一名不覆盖。

### 5.3 脚本 B：改名失败、重试隔离、命名闭环反例

命令：`@' ... '@ | node --input-type=module`。与 SR-M2-01/02/03 一一对应的输出前缀为 F01、F02、F03。此全文为本次实际执行程序，后文每条阻断均引用这里的可复跑脚本。

```javascript
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from './src/server/db.js';
import { createIdentityRepository } from './src/server/identity/repository.js';
import { createLibraryServices } from './src/server/library/routes.js';
const fixtures = [];
function fixture() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-second-m02-'));
  const root = path.join(dir, 'library'); fs.mkdirSync(root);
  const db = new DatabaseSync(':memory:'); migrate(db);
  const identity = createIdentityRepository(db), queue = [];
  const s = createLibraryServices({ db, identityRepo: identity,
    config: { libraryRoot: root }, schedule: fn => queue.push(fn) });
  const f = { dir, root, db, identity, queue, s };
  fixtures.push(f); return f;
}
function add(f, folder, files = { ['123 p0 '+folder+'.jpg']: 'image' }) {
  fs.mkdirSync(path.join(f.root, folder));
  for (const [name, content] of Object.entries(files))
    fs.writeFileSync(path.join(f.root, folder, name), content);
}
const snap = f => JSON.stringify(f.s.repo.listAllFiles());
const log = (id, data) => console.log(id+' '+JSON.stringify(data));
import { createRenamer } from './src/server/library/renamer.js';
import { parseImageName } from './src/server/library/naming.js';
try {
  {
    const f=fixture(); add(f,'A'); f.s.scanner.scan();
    const id=f.s.repo.listFolders()[0].artist_id, oldDir=path.join(f.root,'A');
    const ops={...fs,rmdirSync(p){if(p===oldDir)throw Object.assign(new Error('injected_old_dir_rmdir'),{code:'EPERM'});return fs.rmdirSync(p);}};
    const renamer=createRenamer({repo:f.s.repo,pathConfig:f.s.pathConfig,fsOps:ops,schedule:fn=>f.queue.push(fn)});
    const r=renamer.renameArtistFolder({artistId:id,standardName:'New',oldNames:['A']});
    let retries=0; while(f.queue.length){assert.ok(retries<10); f.queue.shift()();retries++;}
    const oldNames=fs.readdirSync(oldDir), newNames=fs.readdirSync(path.join(f.root,'New'));
    const presence=await f.s.presence.verifyPresence();
    assert.equal(r.continueOnOldDir,true); assert.deepEqual(oldNames,[]);
    assert.deepEqual(newNames,['123 p0 New.jpg']); assert.equal(f.s.repo.listFiles(id)[0].present,0);
    log('F01_RMDIR_REPRO',{result:r,oldNames,newNames,recordFolder:f.s.repo.getFolder(id).rel_path,
      present:f.s.repo.listFiles(id)[0].present,retries,pending:renamer.pending(),presence});
  }
  {
    const f=fixture(); add(f,'A'); f.s.scanner.scan();
    const id=f.s.repo.listFolders()[0].artist_id;
    f.db.exec("CREATE TRIGGER fault BEFORE UPDATE ON artist_folder BEGIN SELECT RAISE(ABORT,'injected_db_update'); END");
    const r=f.s.renamer.renameArtistFolder({artistId:id,standardName:'New',oldNames:['A']});
    assert.equal(r.ok,false); assert.equal(fs.existsSync(path.join(f.root,'A')),false);
    assert.equal(f.s.repo.getFolder(id).rel_path,'A');
    log('F01_DB_REPRO',{result:r,oldExists:fs.existsSync(path.join(f.root,'A')),
      newFiles:fs.readdirSync(path.join(f.root,'New')),recordFolder:f.s.repo.getFolder(id).rel_path});
    f.queue.length=0;
  }
  {
    const f=fixture(); add(f,'A'); add(f,'B'); f.s.scanner.scan();
    const a=f.s.repo.findFolderByRelPath('A').artist_id,b=f.s.repo.findFolderByRelPath('B').artist_id;
    fs.mkdirSync(path.join(f.root,'NewA'));
    const first=f.s.renamer.renameArtistFolder({artistId:a,standardName:'NewA',oldNames:['A']});
    const before=f.s.renamer.pending();
    const second=f.s.renamer.renameArtistFolder({artistId:b,standardName:'NewB',oldNames:['B']});
    fs.rmdirSync(path.join(f.root,'NewA'));
    const retry=f.queue.shift()();
    assert.equal(first.ok,false); assert.equal(second.ok,true);
    assert.equal(retry.reason,'no_pending_rename'); assert.equal(f.s.repo.getFolder(a).rel_path,'A');
    log('F02_PENDING_REPRO',{firstPending:before,otherArtistSuccess:second.ok,
      queuedRetry:retry,firstFolder:f.s.repo.getFolder(a).rel_path,firstNewExists:fs.existsSync(path.join(f.root,'NewA'))});
  }
  {
    const f=fixture(); add(f,'A',{'123 p0 A.jpg':'one'}); f.s.scanner.scan();
    const id=f.s.repo.listFolders()[0].artist_id;
    add(f,'B',{'123 p0 B.jpg':'different'});
    const merge=f.s.renamer.mergeArtistFolders({artistId:id,sourceFolders:['A','B'],standardName:'New',oldNames:['A','B']});
    const merged=fs.readdirSync(path.join(f.root,'New')).sort();
    const scan=f.s.scanner.scan();
    const rename=f.s.renamer.renameArtistFolder({artistId:id,standardName:'Next',oldNames:['New','A','B']});
    const renamed=fs.readdirSync(path.join(f.root,'Next')).sort();
    assert.equal(merge.ok,true); assert.equal(rename.ok,true);
    assert.ok(scan.unattributed.includes('New/123 p0 New-1.jpg'));
    assert.ok(renamed.includes('123 p0 New-1.jpg'));
    log('F03_COLLISION_REPRO',{merged,parsedCollision:parseImageName('123 p0 New-1.jpg'),
      unattributed:scan.unattributed,renamed});
  }
  {
    const f=fixture(); add(f,'A',{'123 p0 A.jpg':'image','456 A.txt':'metadata'}); f.s.scanner.scan();
    const id=f.s.repo.listFolders()[0].artist_id, registered=f.s.repo.listFiles(id).map(x=>x.rel_path);
    const r=f.s.renamer.renameArtistFolder({artistId:id,standardName:'New',oldNames:['A']});
    const files=fs.readdirSync(path.join(f.root,'New')).sort();
    assert.ok(registered.includes('A/456 A.txt')); assert.ok(files.includes('456 New.txt'));
    log('F03_NONIMAGE_REPRO',{result:r,registered,files,metadataRenamed:true});
  }
  {
    const f=fixture(); add(f,'A_B',{'123 p0 A_B.jpg':'image'}); f.s.scanner.scan();
    const id=f.s.repo.listFolders()[0].artist_id;
    const r=f.s.renamer.renameArtistFolder({artistId:id,standardName:'Next',oldNames:['A:B']});
    const files=fs.readdirSync(path.join(f.root,'Next'));
    assert.ok(files.includes('123 p0 A_B.jpg'));
    log('F03_ILLEGAL_MAP_REPRO',{result:r,sourceOldName:'A:B',localOldName:'A_B',files});
  }
  {
    const f=fixture(); add(f,'New',{'123 p0 Old.jpg':'image'}); f.s.scanner.scan();
    const id=f.s.repo.listFolders()[0].artist_id;
    add(f,'B',{'456 p0 B.jpg':'different'});
    const r=f.s.renamer.mergeArtistFolders({artistId:id,sourceFolders:['New','B'],standardName:'New',oldNames:['Old','B']});
    const files=fs.readdirSync(path.join(f.root,'New')).sort();
    assert.equal(r.ok,true); assert.ok(files.includes('123 p0 Old.jpg'));
    log('F03_TARGET_SOURCE_REPRO',{result:r,files});
  }
} finally {
  for(const f of fixtures.reverse()){
    f.db.close();
    const resolved=path.resolve(f.dir),tmp=path.resolve(os.tmpdir());
    assert.ok(path.dirname(resolved)===tmp&&path.basename(resolved).startsWith('r275-second-m02-'));
    fs.rmSync(resolved,{recursive:true,force:true});
  }
}
```
自跑输出（exit 0，反例均复现）：

```text
F01_RMDIR_REPRO {"result":{"ok":false,"continueOnOldDir":true,"pending":true,"error":"injected_old_dir_rmdir"},"oldNames":[],"newNames":["123 p0 New.jpg"],"recordFolder":"A","present":0,"retries":3,"pending":null,"presence":{"checked":1,"updates":[{"relPath":"A/123 p0 A.jpg","present":false}]}}
F01_DB_REPRO {"result":{"ok":false,"continueOnOldDir":true,"pending":true,"error":"injected_db_update"},"oldExists":false,"newFiles":["123 p0 New.jpg"],"recordFolder":"A"}
F02_PENDING_REPRO {"firstPending":{"artistId":1,"standardName":"NewA","oldNames":["A"],"attempts":0},"otherArtistSuccess":true,"queuedRetry":{"retried":false,"reason":"no_pending_rename"},"firstFolder":"A","firstNewExists":false}
F03_COLLISION_REPRO {"merged":["123 p0 New-1.jpg","123 p0 New.jpg"],"parsedCollision":{"work":"123","page":0,"artist":"New-1","ext":"jpg","stem":"123 p0 New-1"},"unattributed":["New/123 p0 New-1.jpg"],"renamed":["123 p0 New-1.jpg","123 p0 Next.jpg"]}
F03_NONIMAGE_REPRO {"result":{"ok":true,"renamed":true,"files":2,"from":"A","to":"New"},"registered":["A/123 p0 A.jpg","A/456 A.txt"],"files":["123 p0 New.jpg","456 New.txt"],"metadataRenamed":true}
F03_ILLEGAL_MAP_REPRO {"result":{"ok":true,"renamed":true,"files":1,"from":"A_B","to":"Next"},"sourceOldName":"A:B","localOldName":"A_B","files":["123 p0 A_B.jpg"]}
F03_TARGET_SOURCE_REPRO {"result":{"ok":true,"moved":1,"target":"New","isTargetSource":true,"conflicts":[]},"files":["123 p0 Old.jpg","456 p0 New.jpg"]}
```

### 5.4 脚本 C：实际入口接线、自动改名、事件循环、备份观察

命令：`@' ... '@ | node --experimental-vm-modules --input-type=module`。

启动探针对**未改写的 main.js 源码**使用 SourceTextModule：仅把配置、数据库宿主、HTTP listen 注入为临时图库、内存 SQLite 和无 socket 的 listen 回调；身份、library 服务、路由及迁移都是实际模块。这样既运行实际入口接线，又不启动常驻服务、不读取真实数据目录。100 ms 为观察窗口，不是新加的同步时限；持续同步缺失还由全 src 调用图确认——没有调度/监听/轮询消费者。

F06 给真实 presence 注入每次耗时 25 ms 的 stat 以复现慢文件系统；不是生产性能基准，不据此自造吞吐量标准。F07_BACKUP 是备份槽重复使用的额外观察；本审 SR-M2-07 的直接阻断依据是脚本 D 的重复目标及失败恢复，未仅凭“旧备份应永久保存”的未授权假设阻断。

```javascript
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from './src/server/db.js';
import { createIdentityRepository } from './src/server/identity/repository.js';
import { createLibraryServices } from './src/server/library/routes.js';
const fixtures = [];
function fixture() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-second-m02-'));
  const root = path.join(dir, 'library'); fs.mkdirSync(root);
  const db = new DatabaseSync(':memory:'); migrate(db);
  const identity = createIdentityRepository(db), queue = [];
  const s = createLibraryServices({ db, identityRepo: identity,
    config: { libraryRoot: root }, schedule: fn => queue.push(fn) });
  const f = { dir, root, db, identity, queue, s };
  fixtures.push(f); return f;
}
function add(f, folder, files = { ['123 p0 '+folder+'.jpg']: 'image' }) {
  fs.mkdirSync(path.join(f.root, folder));
  for (const [name, content] of Object.entries(files))
    fs.writeFileSync(path.join(f.root, folder, name), content);
}
const snap = f => JSON.stringify(f.s.repo.listAllFiles());
const log = (id, data) => console.log(id+' '+JSON.stringify(data));
import vm from 'node:vm';
import { createIdentityRoutes } from './src/server/identity/routes.js';
import { createLibraryRoutes } from './src/server/library/routes.js';
import { createHandler } from './src/server/http.js';
import { createPresence } from './src/server/library/presence.js';
import { buildRepairPlan, applyRepairPlan } from './src/server/library/repair.js';
try {
  {
    const f=fixture(); add(f,'PreExisting');
    let actualServices;
    const context=vm.createContext({console:{log(){},error(...x){throw new Error(x.join(' '));}}});
    const exportsBySpecifier={
      'node:http':{default:{createServer:()=>({listen:(_port,_host,cb)=>cb()})}},
      './config.js':{loadConfig:()=>({libraryRoot:f.root,staticRoot:null,port:0,host:'127.0.0.1'})},
      './db.js':{openDatabase:()=>f.db,migrate},
      './http.js':{createHandler},
      './identity/repository.js':{createIdentityRepository},
      './identity/routes.js':{createIdentityRoutes},
      './library/routes.js':{
        createLibraryServices:opts=>(actualServices=createLibraryServices({...opts,schedule:fn=>f.queue.push(fn)})),
        createLibraryRoutes
      }
    };
    const mod=new vm.SourceTextModule(fs.readFileSync('src/server/main.js','utf8'),{context});
    await mod.link(async spec=>{
      const ex=exportsBySpecifier[spec]; assert.ok(ex,'unexpected import '+spec);
      return new vm.SyntheticModule(Object.keys(ex),function(){for(const[k,v]of Object.entries(ex))this.setExport(k,v);},{context});
    });
    await mod.evaluate(); await new Promise(r=>setTimeout(r,30));
    const startupCount=actualServices.repo.countFolders();
    assert.equal(startupCount,0);
    actualServices.scanner.scan();
    add(f,'AddedWhileRunning');
    await new Promise(r=>setTimeout(r,100));
    const runningCount=actualServices.repo.countFolders();
    assert.equal(runningCount,1);
    log('F04_STARTUP_CONTINUOUS_REPRO',{startupDiskFolders:1,startupRegistered:startupCount,
      afterExplicitScan:1,afterAddingWithoutRefresh:runningCount,diskFolders:2,observationMs:100,
      mainSourceUnmodified:true,transport:'synthetic listen, no socket',database:':memory:'});
  }
  {
    const f=fixture(); add(f,'Manual'); f.s.scanner.scan();
    const id=f.s.repo.listFolders()[0].artist_id;
    const routes=createIdentityRoutes({repo:f.identity});
    const post=routes.find(r=>r.method==='POST'&&r.path==='/api/accounts');
    const bound=post.handler({body:{artistId:id,platform:'p',accountUid:'u1',displayName:'Manual'}});
    const patch=routes.find(r=>r.method==='PATCH'&&r.path==='/api/accounts/:id');
    const changed=patch.handler({params:{id:String(bound.account.id)},body:{displayName:'New'}});
    await new Promise(r=>setImmediate(r));
    assert.equal(f.identity.currentName(id),'New');
    const refreshed=f.s.scanner.scan(); await f.s.presence.verifyPresence();
    assert.equal(f.s.repo.getFolder(id).rel_path,'Manual');
    assert.equal(fs.existsSync(path.join(f.root,'New')),false);
    log('F05_AUTORENAME_REPRO',{identityStandardName:changed.standardName,
      folder:f.s.repo.getFolder(id).rel_path,oldFiles:fs.readdirSync(path.join(f.root,'Manual')),
      newFolderExists:false,afterManualRescan:refreshed.reason,pending:f.s.renamer.pending(),
      libraryRoutes:createLibraryRoutes({services:f.s}).map(r=>r.method+' '+r.path)});
  }
  {
    const f=fixture(); add(f,'A',{'123 A.jpg':'a','124 A.jpg':'b','125 A.jpg':'c','126 A.jpg':'d'});
    f.s.scanner.scan(); let inChecks=0, observerRan=false;
    const fsOps={statSync(){inChecks++;const start=performance.now();while(performance.now()-start<25){};return{isFile:()=>true};}};
    const presence=createPresence({repo:f.s.repo,pathConfig:f.s.pathConfig,fsOps});
    const start=performance.now(),pending=presence.verifyPresence();
    let observerMs;
    const observer=new Promise(resolve=>setImmediate(()=>{observerRan=true;observerMs=performance.now()-start;resolve();}));
    await pending; const checksBeforeObserver=inChecks, observerHadRun=observerRan; await observer;
    assert.equal(checksBeforeObserver,4); assert.equal(observerHadRun,false);
    log('F06_BLOCKING_REPRO',{slowStatMs:25,statCalls:inChecks,checksBeforeObserver,
      observerHadRunAtCheckCompletion:observerHadRun,observerDelayMs:Math.round(observerMs)});
  }
  {
    const f=fixture(); add(f,'A',{'123 A.jpg':'first-snapshot','124 A.jpg':'second-snapshot'}); f.s.scanner.scan();
    const run=(source,target)=>{
      const plan=buildRepairPlan({root:f.root,corrections:[{sourceRelPath:source,targetRelPath:target}]});
      return applyRepairPlan({repo:f.s.repo,root:f.root,plan,approved:true});
    };
    const first=run('A/123 A.jpg','B/123 A.jpg');
    const backup=path.join(f.dir,'library_repair_backup','0.bak');
    const before=fs.readFileSync(backup,'utf8');
    const second=run('A/124 A.jpg','B/124 A.jpg'),after=fs.readFileSync(backup,'utf8');
    assert.equal(first.applied,1);assert.equal(second.applied,1);
    assert.equal(before,'first-snapshot');assert.equal(after,'second-snapshot');
    log('F07_BACKUP_REPRO',{first,second,firstBackup:before,backupAfterSecond:after,
      backupFiles:fs.readdirSync(path.dirname(backup))});
  }
} finally {
  for(const f of fixtures.reverse()){
    f.db.close();
    const resolved=path.resolve(f.dir),tmp=path.resolve(os.tmpdir());
    assert.ok(path.dirname(resolved)===tmp&&path.basename(resolved).startsWith('r275-second-m02-'));
    fs.rmSync(resolved,{recursive:true,force:true});
  }
}
```
自跑回收输出（exit 0；VM ExperimentalWarning 一并保留）：

```text
(node:42432) ExperimentalWarning: VM Modules is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
F04_STARTUP_CONTINUOUS_REPRO {"startupDiskFolders":1,"startupRegistered":0,"afterExplicitScan":1,"afterAddingWithoutRefresh":1,"diskFolders":2,"observationMs":100,"mainSourceUnmodified":true,"transport":"synthetic listen, no socket","database":":memory:"}
F05_AUTORENAME_REPRO {"identityStandardName":"New","folder":"Manual","oldFiles":["123 p0 Manual.jpg"],"newFolderExists":false,"afterManualRescan":"ok","pending":null,"libraryRoutes":["GET /api/library/status","POST /api/library/root","POST /api/library/rescan","POST /api/library/redownload","POST /api/library/repair/:id/apply"]}
F06_BLOCKING_REPRO {"slowStatMs":25,"statCalls":4,"checksBeforeObserver":4,"observerHadRunAtCheckCompletion":false,"observerDelayMs":101}
F07_BACKUP_REPRO {"first":{"applied":1,"reason":"applied","operations":["B/123 A.jpg"]},"second":{"applied":1,"reason":"applied","operations":["B/124 A.jpg"]},"firstBackup":"first-snapshot","backupAfterSecond":"second-snapshot","backupFiles":["0.bak"]}
```

### 5.5 脚本 D：纠错重复目标与回滚现场

命令：`@' ... '@ | node --input-type=module`。两个已登记源文件、同一明确目标路径，先用真实 buildRepairPlan，再按 approved=true 运行实际执行器。没有通过 mock 制造数据库或文件系统行为。

```javascript
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from './src/server/db.js';
import { createIdentityRepository } from './src/server/identity/repository.js';
import { createLibraryServices } from './src/server/library/routes.js';
const fixtures = [];
function fixture() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-second-m02-'));
  const root = path.join(dir, 'library'); fs.mkdirSync(root);
  const db = new DatabaseSync(':memory:'); migrate(db);
  const identity = createIdentityRepository(db), queue = [];
  const s = createLibraryServices({ db, identityRepo: identity,
    config: { libraryRoot: root }, schedule: fn => queue.push(fn) });
  const f = { dir, root, db, identity, queue, s };
  fixtures.push(f); return f;
}
function add(f, folder, files = { ['123 p0 '+folder+'.jpg']: 'image' }) {
  fs.mkdirSync(path.join(f.root, folder));
  for (const [name, content] of Object.entries(files))
    fs.writeFileSync(path.join(f.root, folder, name), content);
}
const snap = f => JSON.stringify(f.s.repo.listAllFiles());
const log = (id, data) => console.log(id+' '+JSON.stringify(data));
import { buildRepairPlan, applyRepairPlan } from './src/server/library/repair.js';
try {
  const f=fixture(); add(f,'A',{'123 A.jpg':'first-image','124 A.jpg':'second-image'}); f.s.scanner.scan();
  const plan=buildRepairPlan({root:f.root,corrections:[
    {sourceRelPath:'A/123 A.jpg',targetRelPath:'B/same.jpg'},
    {sourceRelPath:'A/124 A.jpg',targetRelPath:'B/same.jpg'}
  ]});
  let result=null, thrown=null;
  try { result=applyRepairPlan({repo:f.s.repo,root:f.root,plan,approved:true}); }
  catch(err) { thrown={code:err.code,message:err.message}; }
  const row=f.s.repo.listAllFiles(), backupDir=path.join(f.dir,'library_repair_backup');
  log('F07_DUPLICATE_TARGET_REPRO',{planConflicts:plan.items.map(i=>i.targetConflict),
    result,thrown,targetStillExists:fs.existsSync(path.join(f.root,'B','same.jpg')),
    firstSourceStillExists:fs.existsSync(path.join(f.root,'A','123 A.jpg')),
    secondSourceStillExists:fs.existsSync(path.join(f.root,'A','124 A.jpg')),
    records:row,backups:fs.readdirSync(backupDir)});
  assert.equal(plan.items.every(i=>i.targetConflict===false),true);
  assert.equal(thrown.code,'ENOENT');
  assert.equal(fs.existsSync(path.join(f.root,'A','123 A.jpg')),false);
  assert.equal(fs.readFileSync(path.join(f.root,'A','124 A.jpg'),'utf8'),'second-image');
  assert.equal(fs.readFileSync(path.join(backupDir,'0.bak'),'utf8'),'first-image');
} finally {
  for(const f of fixtures.reverse()){
    f.db.close();
    const resolved=path.resolve(f.dir),tmp=path.resolve(os.tmpdir());
    assert.ok(path.dirname(resolved)===tmp&&path.basename(resolved).startsWith('r275-second-m02-'));
    fs.rmSync(resolved,{recursive:true,force:true});
  }
}
```
自跑输出（exit 0，产品异常被捕捉）：

```text
F07_DUPLICATE_TARGET_REPRO {"planConflicts":[false,false],"result":null,"thrown":{"code":"ENOENT","message":"ENOENT: no such file or directory, rename 'D:\\tmp\\r275-second-m02-ItaiAM\\library\\B\\same.jpg' -> 'D:\\tmp\\r275-second-m02-ItaiAM\\library\\A\\123 A.jpg'"},"targetStillExists":false,"firstSourceStillExists":false,"secondSourceStillExists":true,"records":[{"id":1,"artist_id":1,"rel_path":"A/123 A.jpg","present":1,"owned":1},{"id":2,"artist_id":1,"rel_path":"A/124 A.jpg","present":1,"owned":1}],"backups":["0.bak","1.bak"]}
```

### 5.6 脚本 N：一审 N-04 独立复核

命令：`@' ... '@ | node --input-type=module`。文件先核实丢失再恢复，分别调用 scanner 与实际 rescan handler。

```javascript
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from './src/server/db.js';
import { createIdentityRepository } from './src/server/identity/repository.js';
import { createLibraryServices } from './src/server/library/routes.js';
const fixtures = [];
function fixture() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-second-m02-'));
  const root = path.join(dir, 'library'); fs.mkdirSync(root);
  const db = new DatabaseSync(':memory:'); migrate(db);
  const identity = createIdentityRepository(db), queue = [];
  const s = createLibraryServices({ db, identityRepo: identity,
    config: { libraryRoot: root }, schedule: fn => queue.push(fn) });
  const f = { dir, root, db, identity, queue, s };
  fixtures.push(f); return f;
}
function add(f, folder, files = { ['123 p0 '+folder+'.jpg']: 'image' }) {
  fs.mkdirSync(path.join(f.root, folder));
  for (const [name, content] of Object.entries(files))
    fs.writeFileSync(path.join(f.root, folder, name), content);
}
const snap = f => JSON.stringify(f.s.repo.listAllFiles());
const log = (id, data) => console.log(id+' '+JSON.stringify(data));
import { createLibraryRoutes } from './src/server/library/routes.js';
try {
  const f=fixture(); add(f,'A'); f.s.scanner.scan();
  const id=f.s.repo.listFolders()[0].artist_id, file=path.join(f.root,'A','123 p0 A.jpg');
  fs.unlinkSync(file);await f.s.presence.verifyPresence();
  fs.writeFileSync(file,'restored');
  f.s.scanner.scan();const afterScan=f.s.repo.listFiles(id)[0].present;
  const route=createLibraryRoutes({services:f.s}).find(r=>r.path==='/api/library/rescan');
  const result=await route.handler();
  const afterRescan=f.s.repo.listFiles(id)[0].present;
  assert.equal(afterScan,0);assert.equal(afterRescan,1);
  log('N04_REAPPEARANCE',{afterScan,afterRescan,presenceUpdates:result.presence.updates});
}finally{
 for(const f of fixtures.reverse()){
  f.db.close();const resolved=path.resolve(f.dir),tmp=path.resolve(os.tmpdir());
  assert.ok(path.dirname(resolved)===tmp&&path.basename(resolved).startsWith('r275-second-m02-'));
  fs.rmSync(resolved,{recursive:true,force:true});
 }
}
```
自跑输出（exit 0）：

```text
N04_REAPPEARANCE {"afterScan":0,"afterRescan":1,"presenceUpdates":[{"relPath":"A/123 p0 A.jpg","present":true}]}
```

### 5.7 三校验与全量 node --test stdout

以下为本席自跑回收的完整输出，均 exit 0；没有引用施工报告或一审的测试输出。全量命令与 package.json 的 test 脚本一致，覆盖 tests/unit 与 tests/integration 的全部 .test.js；Playwright 的 .spec.js 不混入 node:test。

命令：`node tools/verify-batch-plan.mjs`

```text
记录 1120｜批次 13｜判断性归属 64
逐条归属指纹（sha256）：BATCH_PLAN.csv eb7d997dd5fe601dbe0edd3385aee661456142956548ceb5890a0db073725ef9
判断性归属清单（需人工核对每条主题与批次是否匹配）：
  B00  F17-UI01-NAVIGATION-REGRILL-01     用户未选第3项，原版左主导航混乱，先分组专项Grill，再决定两侧栏层叠
  B06  G02                                Pixiv、Yande.re、Danbooru 的原文件/目录命名必须从旧代码或配置核实，不
  B06  G03                                正式发出下载任务后，失败持续自动无限重试；旧软件无单图或整队手动暂停，不新增暂停UI（Q31
  B04  G04                                所有前台加载、下载、排列、检索最高优先；抓取资料后封面缓存与相似检索后台持续进行。
  B04  G05                                按旧项目准入机制获取画师作品资料，封面缓存与相似度匹配逐对进行；旧作品已完成配对可复用。
  B05  G06                                同PID不同页独立展示和下载、下载状态逐页独立、同PID页序归组；保存图片不等同瀑布流新增作
  B06  G07                                无本地图片可能是从未下载、主动删除或意外丢失，不能自行统一判定缺失并强制补回。
  B02  G09                                图片瀑布流来源优先级P>Y>D；画师名称来源优先级以更晚用户修订为Y>D>P。两套优先级适用
  B04  G11                                在确认作品真实尺寸并通过统一准入后才处理其封面候选及封面缓存，不为封面重复维护不同阈值。
  B11  G12                                用户明确旧项目没有作品标题内容。Q312原题已取消；Q297标题功能不适用；Q209仅就标签
  B05  G13                                标签在软件界面上的展示方式完整沿用旧项目实际已有的行为：旧版哪里显示就继续在哪里显示；如果旧
  B05  G14                                同一画师一轮相似度检索全部完成后，按Q319最终Locked规则统一更新该画师瀑布流全体卡片
  B08  G15                                A01 已二次筛选选择A，按用户连续补充进一步Locked：同一画师相似度检索任务自开始起，
  B02  G16                                A02最终补充（覆盖先前P/Y/D均有登录的错误假设）：只有Pixiv(P)及Danboor
  B08  G17                                A03用户明确选择“普通区”，Locked：所有画师关联的平台账号被可靠确认永久注销、尚待人
  B08  G19                                A04 选择B（Locked），追加明确可点击进入处理：疑似同一画师的不同平台账号关联证据较
  B08  G22                                A06选择B，Locked：对主动补回原图时发现的疑似下载错图，遵守Q266人工判断、Q26
  B08  G24                                B01/B02/B03/B05/B06不额外进入侧栏；不是承诺有一个旧界面，必须核对旧版实况
  B08  G25                                B07不进入侧栏，不能由此推断旧项目存在专用本地缺失界面；B08—B12右侧普通区，业务安全
  B08  G26                                不额外加入右侧通知栏。此前用户明确Locked要求的任务处理、下载标记、占位、来源失效或必要
  B08  G27                                C01常规抓取完成、C02历史重扫完成、C03日常自动备份失败、D01设置历史标记点前确认、
  B08  G28                                34项中A01/A02/A09/A15置重要区，其余入普通区18项，不加入侧栏12项。重要区
  B08  G29                                重要提醒区自上而下固定按A02（仅Pixiv/Danbooru登录失效）>A01（相似度检索
  B08  G30                                N01-A同一对象同一错误类型合并更新次数/时间/真实状态（A03全体注销待办统一汇总为既有
  B08  G-N05-N08                          N05-A收起时显示未读数字、展开后未读标记；N06-B展开时仅当前真正可见条目标记为已读；
  B08  G-N09-N12                          N09-A新通知排普通区顶部，旧卡片状态更新不跳动；N10-B同类多对象折叠分组，具体对象状
  B08  G-N13-N16                          N13-A重要的状态改变重新变未读（进度百分比不算）；N14-A右侧浮层覆盖而不挤压瀑布流；
  B08  G-N17-N19                          N17=A 可见区域内的重要更新直接已读；N18=A 分组标题可见即整组已读；N19=A 未
  B08  G-SIDEBAR-SCROLL                   重要提醒只是在同一右侧通知内容流中排列在普通通知之前；重要区自身按A02＞A01＞A15＞A
  B06  DL-01                              安全下载大静态原图与32MiB版本选择
  B04  RUN-01                             新图/历史重扫入流批次
  B05  RUN-02                             相似结果全流重排及通知
  B05  RUN-03                             漏抓补录临时置顶
  B06  RUN-04                             手动暂停与自动任务恢复
  B07  RUN-05                             重启前待确认管理导入
  B02  RUN-06                             原图源与名称/标签源
  B05  RUN-07                             流加载与位置
  B11  RUN-08                             撤销旧错误前提
  B00  RUN-09                             旧审计Pending结案
  B00  RUN-10                             原脚本八组候选结案
  B00  RUN-11                             重复与撤销
  B04  RUN-12                             脱敏诊断包导出与日志页面
  B10  RUN-13                             个人自用与设置/快捷键
  B11  RUN-14                             作品标题伪概念
  B02  R09-CACHE-01                       Pixiv网络响应缓存安全回收
  B02  S03-1                              新版所有已实现且通过站点级实际验收的来源适配器默认处于启用状态，包括P/Y/D、K在验收通过
  B02  S03-2                              为图片展示来源、画师名称来源、标签来源维护三个彼此独立的可配置图源优先级。P/Y/D已有Lo
  B04  S04                                保留原项目独立抓取仪表盘和专属入口，用于集中查看画师抓取整体统计、当前抓取、等待/队列、失败
  B11  S05                                新版移除原项目独立的、可选的完整图片版本对照工具与用户入口，不再保留其叠图、左右并排对比模式
  B02  S06                                保留程序级网络健康监测、故障分类、可供本应用使用的代理线路验证与自动切换、失败安全回退功能，
  B02  S08                                不得将一次 D 选择解释为三个子功能都保留、取消或整合，也不得因页面拆分而覆盖现有登录/账号
  B02  S08-1                              不允许用户添加、修改登录账号的本地显示备注和人工改名；对应设置、按钮、编辑入口从新版移除。账
  B02  S08-2                              允许用户选择特定登录平台账号，经明确二次确认后停用该账号并安全移除本地有效登录凭据/会话配置
  B02  S08-3/Pixiv                        保留旧Pixiv专用浏览器辅助登录的用户体验：按平台选择登录时启动可控浏览器窗口，用户登录后
  B02  S08-3                              登录/重新授权入口整合到相应平台账号管理；取消多余的独立“登录浏览器”导航/管理入口。Pix
  B04  S09                                取消旧每日北京时间06:00可选新作品检查调度；取消用户手动触发新一轮增量查新及重新计算轮次
  B00  S10                                将“多来源核对进度/覆盖统计展示”和“必要人工核对、确认操作入口”分成 S10-1、S10-
  B04  S10-1                              撤销原来源核对页面中面向用户的独立进度/覆盖统计展示与单独统计导航；多来源检查与覆盖判定继续
  B08  S10-2                              将系统检测到、需要用户人工审核/裁决的待办统一汇入已有F13右侧通知边栏；通知为集中入口，点
  B04  S11                                不保留独立运行错误日志/技术诊断页面。完整错误日志、结构化抓取结果与排除原因、请求诊断、前端
  B10  S12                                新版须提供明确的「退出 Grill-me」操作。用户确认主动退出后，安全停止属于该应用的前端
  B11  S12-A                              新版取消旧“重启当前瀑布流”的手动重启按钮和独立操作入口。保留已Locked的「退出 Gri
  B11  S13                                取消“检查此画师的补充源”单画师手动触发按钮及其手动排队入口；不再通过旧web/ui.js的
  B04  S14                                取消旧持久任务队列的独立用户导航/页面，将逐任务运行、排队、失败、重试、恢复的真实状态和详情

PASS V1–V7
```

命令：`node tools/verify-schedule.mjs`

```text
PASS S1 行格式 — 55 项
PASS S2 项内无重复
PASS S3 跨项/跨批重复
PASS S4 覆盖完整 — 漏 0 条；多 0 条
PASS S5 批次表与项数
PASS SCHEDULE（55 项 / 1120 条）
```

命令：`node tools/verify-batch-table.mjs B03`

```text
PASS T1 行数 — 表 196 / 计划 196
PASS T2 seq 序列 — 196 条顺序一致
PASS T3 id/原件/条目
PASS T4 原文逐字
PASS T5 状态与证据
PASS T6 fill 键集合 — 196 键全部命中
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：未实现 196
PASS BATCH-TABLE B03
```

命令：`node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"`

```text
✔ 537 人工绑定与自动结论并存时解析取人工，冲突只记录不丢弃 (122.5075ms)
✔ 538 自动识别重复运行不改写人工绑定，自动流程无解除/改写权限 (81.496ms)
✔ 539 仅未绑定账号进入自动关联，强证据落库、弱证据不落库 (92.3368ms)
✔ 539 强证据自动落库后可按账号读回当时的证据 (78.4984ms)
✔ 540 强弱两路分流互斥，同一账号对不重复处理 (106.1927ms)
✔ 542 解除后按剩余绑定重算画师身份状态，原始图片文件不动（作品归属重算移交 M4） (209.5956ms)
✔ 543 已有人工绑定的账号改判给另一画师后，目标画师确认并纳管抓取 (124.496ms)
✔ 548 弱证据只入候选不写绑定，人工确认后写绑定并留痕 (139.2434ms)
✔ 549 否认只清候选不自动建档，独立建档由用户选择触发 (146.9682ms)
✔ 554 来源恢复后未确认前不放开抓取，识别失败保持待识别（识别流程移交 M5） (125.1127ms)
✔ 自动绑定到已确认画师仍纳入抓取范围 (85.2516ms)
✔ 自动绑定到待识别画师不置确认也不纳入抓取范围 (78.6189ms)
✔ 证据强弱策略不导出且未知证据判弱 (94.1554ms)
✔ 58 同平台同账号 ID 挂在多个画师时产生只读冲突提醒 (133.4647ms)
✔ 58 不同平台同名与同画师同平台多账号不产生提醒 (120.6441ms)
✔ 58 冲突提醒只读：检测前后绑定快照与事件数不变 (97.037ms)
✔ 58 已撤销的跨画师错误关联不复活 (131.7197ms)
✔ 58 重复绑定同一账号不改变既有绑定快照 (244.0678ms)
✔ 58 真实样本同平台同名不同 UID 不产生冲突 (166.4067ms)
✔ 58 两个冲突键同时存在时返回两条且各带 members (161.6914ms)
✔ 58 改判到已占有该键的画师撞 UNIQUE 回滚且原行不动 (153.1374ms)
✔ 58 改判到第三画师该键仍两画师且冲突数仍 1 (133.8045ms)
✔ 58 人工解绑后该键零条且不复活，响应携判定结果 (141.7365ms)
✔ 58 绑定与归档响应携带本次键判定结果 (96.9174ms)
✔ 58 归档退出有效集后该键冲突解除 (139.1602ms)
✔ 541 各平台名全部作为别名保留且可检索 (78.0831ms)
✔ 72 别名证伪后退出检索与身份辅助判断，可撤销且原始记录留存 (76.1884ms)
✔ 550 当前名、曾用名与模糊三路检索，且检索不写绑定 (87.5925ms)
✔ 563 旧名命中同一画师并显示当前名，不重复建档 (88.7763ms)
✔ 564 悬停显示全部曾用名与其他平台名，无值时不显示空占位 (224.9318ms)
✔ 550 侧栏筛选任意位置子串且拉丁字母大小写不敏感 (177.4146ms)
✔ 550 侧栏筛选不按账号 UID 命中 (155.5689ms)
✔ 550 已证伪别名不命中侧栏筛选 (174.8326ms)
✔ R2C-01 E01a 更新 YWiki 后再改平台名，标准名保持最新 WIKI_NEW (145.9876ms)
✔ R2C-01 E01b 来源名已登记但无账号时改平台名，标准名保持 Y_NAME (116.7104ms)
✔ R2C-02 E02 三次改名序列后曾用标准名不被平台同名写入抹掉 (205.7969ms)
✔ R4SR-02 B01 绑定后直接改名仍取已知 Y 名 (169.2161ms)
✔ 543 绑定成功即进入抓取集合，勾选集合与抓取集合相互独立 (90.3417ms)
✔ 544 首次全量标记按账号维度建立，互不覆盖 (97.9381ms)
✔ 545 新画师首次收录即登记全量任务 (64.7379ms)
✔ 546 重新添加生成新画师记录，不复活旧记录 (120.3879ms)
✔ 547 待识别画师不进抓取集合，自动识别不改状态，人工确认后转正常 (221.4819ms)
✔ 551 同一画师同一平台多账号并存且统一管理 (139.8655ms)
✔ 553 新增同平台账号补扫该账号全部历史，不受画师边界截断 (107.7286ms)
✔ 556 平台账号改名不改绑定，显示名按命名优先级重算且旧名保留 (144.621ms)
✔ 557 永久注销只产生待确认提示，归档需用户确认且未确认期间保留绑定 (119.2894ms)
✔ 558 账号待确认状态随画师行显示，不落独立页面 (95.4274ms)
✔ 559 恢复后自动取消归档、回到原画师、纳入抓取且不新建身份 (138.296ms)
✔ 561 恢复按有效账号数重算画师状态并重置账号级全量标记 (133.5882ms)
✔ 账号四读路径键集一致且证据恒为数组 (99.3502ms)
✔ 解绑归零后回待识别且画师行保留 (114.8566ms)
✔ 自动绑定待识别画师解绑其一后仍待识别 (77.8876ms)
✔ 555 人工绑定入口恰为两处 HTTP 端点，平行绑定路径 0 命中 (63.9681ms)
✔ 555 deny 独立建档不是第三条人工绑定入口 (93.118ms)
✔ 555 服务端入口：来源管理添加账号与候选确认都写同一绑定路径 (340.5799ms)
✔ 555 缺字段 400 binding_fields_required；非法 JSON 400 invalid_json，不写库 (142.7006ms)
✔ 555 POST /api/accounts 传 origin:auto 仍落 manual 且画师 confirmed (99.8751ms)
✔ 555 成功 PATCH 的 getAccount 恰 2 次、404 路径 1 次（路由层 0 次） (152.2372ms)
✔ 56 列表与身份管理仍存在：listArtistPanel + 已存在 PATCH/GET 能力 (172.6682ms)
✔ 555 PATCH 无支持变更与归档未确认均按 400 返回 (150.3702ms)
✔ R12 PATCH 分派：混合变更/未知状态/归档未确认均按 400 返回 (136.3146ms)
✔ 11 画师与作品实体均无独立私人备注可写字段，无旁路写入与入口 (67.1721ms)
✔ 12 无分组表与重点关注标记，且列表、单选、多选、筛选四项能力存在 (152.2204ms)
✔ 56 无画师固定代表作品/指定封面，列表与身份管理仍在，不复用分类/重点/收藏 (88.1099ms)
✔ 67 画师实体无人工纯文本备注字段，名称、别名、身份账号与来源证据仍在 (144.2909ms)
✔ 候选三列 NOT NULL：三键分别插 NULL 均抛错 (84.5036ms)
✔ artist.status 值域拒收 pending_archive (87.8366ms)
✔ R2C-03 四个存在性错误码权威实现各一处 (16.5175ms)
✔ R2C-04 src/web 公开面与死字段收窄 (31.7983ms)
✔ R06 事件写失败：writeBinding 的账号/状态/scope/事件/冲突全部回滚 (87.3769ms)
✔ R06 插名失败：直接领域调用 renamePlatformAccount 名称/别名零残留 (119.6819ms)
✔ R06 事件写失败：直接领域调用 falsifyAlias 状态与审计同步回滚（不分裂） (206.7885ms)
✔ R06 事件写失败：直接领域调用 restoreAlias 状态与审计同步回滚（不分裂） (175.9574ms)
✔ R06 插名失败：直接领域调用 renameArtist 后 currentName 保持旧值、无半写入别名 (119.296ms)
✔ R06 插名失败：直接领域调用 applyArtistNames 后 currentName 保持旧值、无半写入别名 (118.1764ms)
✔ 578 图库迁移完成后关联路径指向新目录且图片可经该关联访问，配置与画师数据保留 (407.4023ms)
✔ 578 迁移失败或中断时配置与画师数据不丢损，失败如实呈现为未完成且不伪报完成 (162.6624ms)
✔ 579 默认管理备份目录随图库位置更新，既有备份记录保留可查，更新失败不覆盖旧配置 (160.9656ms)
✔ 580 切换期间暂停受影响下载、安全切换后自动恢复，暂停期间不产生半写文件 (165.5896ms)
✔ 569 本地文件缺失只标状态，作品记录与下载历史不动，不误判从未管理、不自动重下 (196.1457ms)
✔ 585 存在性核查时机限于后端启动与手动刷新，不注册监听、浏览路径不发起检查 (297.8573ms)
✔ 586 核验放后台执行不阻塞，确认丢失后更新为缺失状态，核验期间不改作品记录与下载历史 (142.8313ms)
✔ 570 确认文件夹被移除后清除画师管理项与关联状态，不凭旧记录复活，范围限于该画师 (304.7455ms)
✔ 576 移除画师时其登记项被清理，不删除本地正式原图、不影响其他画师（缓存实现移交 B06） (216.5408ms)
✔ 581 移除画师只终止该画师相关任务，其他画师任务继续，收敛终止不留悬挂 (186.3289ms)
✔ 582 清除该画师历史登记，不清理其他画师、不删除库外原图、清理可重入 (225.7913ms)
✔ 583 确认移除后当前会话内画师即从列表消失，不要求重启，未确认前不提前移除 (203.7066ms)
✔ 584 不新增强制关闭大图预览的行为，行为清单断言无新增关闭调用 (92.9697ms)
✔ 565 同一画师多文件夹可安全合并，保留不同图片及原始编号/页码/格式，失败注入不丢图 (298.203ms)
✔ 565 合并失败或中断时图片不丢失、不损坏（失败注入，回退已移动项） (163.6563ms)
✔ 567 自动标准名与既有文件夹名不同时执行安全重命名，允许覆盖人工命名 (237.9091ms)
✔ 589 标准名变化时原文件夹自动改名为新名，图片随之保留并改名，后续下载落新目录 (229.9045ms)
✔ 590 改名期间短暂暂停保存，改名成功后自动恢复，暂停窗口不产生写旧目录的新文件 (125.6776ms)
✔ 591 改名失败继续旧目录下载、后台有界重试、成功后切新目录并迁移 (111.5009ms)
✔ 591 改名失败重试为内置有界重试，耗尽后收敛终止、不留悬挂任务 (76.0977ms)
✔ 593 目录名与已有图片名同步替换，保留编号/格式/内容并同步路径，同名冲突不覆盖不丢图 (98.2486ms)
✔ 568 勾选/取消任一画师后抓取集合前后快照不变，未勾选画师仍在抓取 (198.6494ms)
✔ 587 软件内不存在删除本地原图入口，软件外删除仅核实缺失时标记、不自动重下 (185.017ms)
✔ 588 缺失状态下点击下载直接发起重下、无二次确认，既有下载历史保留（执行归 B06） (245.4278ms)
✔ §5.1 library 端点恰为本批五条，负向端点 0 命中 (98.0006ms)
✔ repair 执行器批准后可在临时目录完成安全迁移并同步登记路径（seq 497 逐条验收归 M4） (187.2365ms)
✔ repair 模块与端点按 §2.5/§5.1 结构落盘，未批准零文件操作（seq 497 验收归 M4） (150.9671ms)
✔ 571 新建画师文件夹被扫描发现并收录，初始勾选，身份未确认保持待识别不抓取 (173.704ms)
✔ 572 文件名可解析且可靠匹配时标记为已拥有/已下载，匹配不确定不标记、不触发重下 (158.1959ms)
✔ 573 归属不确定的本地图片不移动/不改名、不入瀑布流、可在人工核对清单被查看 (164.161ms)
✔ 574 画师文件夹整体新增/移除持续同步，不把内部文件增删纳入本条判据 (308.0721ms)
✔ 575 内部文件增删在启动/手动刷新时扫描，不注册监听，结果更新已拥有/缺失标记 (135.3632ms)
✔ 577 库路径暂时不可访问时冻结同步、不触发批量删除，恢复后正常同步 (109.423ms)
✔ m0-db-migrate-applies-all-and-sets-user_version (67.1469ms)
✔ m0-db-migrate-is-repeatable (59.3696ms)
✔ m0-db-unique-constraints-enforced (74.2383ms)
✔ m0-http-json-route-404-and-csp (191.7877ms)
✔ m0-http-static-serves-index-and-404s-unknown (175.8052ms)
✔ m0-http-static-parent-is-file-returns-404 (30.0431ms)
✔ R13b 身份域关键模块均已落盘 (2.3425ms)
✔ R13b 身份域 import 图无环 (0.8063ms)
✔ R13b names.js 不 import binding.js (0.5052ms)
✔ R13b binding → conflicts 单向（conflicts 不反向依赖 binding） (0.7582ms)
✔ 541 标准名按 Y>D>P 取名，旧顺序 Y>P>D 不再生效 (3.666ms)
✔ 562 YWiki 最新画师名第一优先，无记录时回退 541 的 Y>D>P (0.3791ms)
✔ 裁定三 library 域无任何网络逻辑（静态 import / 调用扫描） (12.023ms)
✔ 575 不注册文件系统持续监听（监听注册枚举为空） (12.2496ms)
✔ 585 浏览/渲染路径不发起存在性检查（调用链断言） (8.8711ms)
✔ 592 界面显示来源原名，本地目录名替换非法字符，替换表可核、映射可追溯 (1.902ms)
✔ 566 文件名含旧名或已知旧别名时更新为标准名；无画师名则追加 (0.9341ms)
✔ 566 旋转记录随改名同步更新，其他文件字节不变 (2.1267ms)
✔ 572/573 文件名解析：可解析且可靠匹配的作品标识，无法归属的图片列为待人工核对 (0.5854ms)
✔ 565/593 同名冲突按原始编号＋页码＋格式构造唯一名，不覆盖既有文件 (0.8533ms)
✔ m0-config-defaults (4.6623ms)
✔ m0-config-env-overrides (1.0102ms)
✔ m0-config-file-loads-and-env-overrides (8.3385ms)
✔ 配置路径是目录时不静默回退默认配置 (4.4333ms)
ℹ tests 132
ℹ suites 0
ℹ pass 132
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 2455.6469
```

三校验仍把 B03 196 行状态记录为“未实现”；本审没有回填 fill 或更改既有判定。132/132 通过是当前测试集合事实，不是 29 条功能已完整的充分证据。

## 6. 负向终审与受保护文件

### 6.1 §12、工程选择与网络边界

- 实读全部 9 个 library 模块、其测试与 763 行施工方案，并核对 src 全文件集合。未建瀑布流、卡片/预览、正式下载队列/封面缓存、相似度、仪表盘、F13、设置页、备份迁移、来源适配器、排除项；未建识别请求表/队列/worker、事件总线、ORM、插件/规则引擎或兼容旧产物的双读。repair 的一次性恢复备份不等同于 B07 管理备份迁移。
- 三个新增路线选择仍为：seq 565 逐文件移动/冲突唯一名/移动阶段回退；567 先建新名再切换；578 暂存—提交。没有显式改选；**代码选了这条路线不等于其失败保证成立**，SR-M2-01 的后段失败由真实行为判错，不强迫采用某个算法。
- seq 591 仍为内置有界重试，实跑恰 3 次；seq 592 仍用最小替换表与 source/local 映射。C1/C3/C12 也未改选：本机回环服务、node:sqlite、未新增自动联网识别面。
- 实跑 grep：

```text
COMMAND ["rg", "-n", "node:https?\\b|node:net|node:tls|\\bfetch\\s*\\(|http-get|XMLHttpRequest|WebSocket|https?://", "src/server/library"]
exit 1


```

exit 1 表示无命中，不是 grep 执行错误。源码全读确认 library/routes 同在扫描范围，无 node:http(s)/net/tls、fetch、XMLHttpRequest、WebSocket、外部 URL 或 http-get 调用；UI 操作没有被本批接入出网能力。main 的 node:http 是回环入站宿主，未把它误算为 library 的对外抓取。

### 6.2 已知挂账未回流

本次只定向读取 M1 code-second-review-r2.md 的既有挂账段并核对当前代码、方案和 fill，不读取禁止的会话历史。

| 挂账 | 本席核真 | 处置 |
|---|---|---|
| seq 552 | fill 状态仍未实现；方案 §7 指向 attribution/ownership；src 无该产品模块。 | 不把本地改名、合并或文件 owned 标记当作品主记录去重/跨源展示排序已完成。 |
| seq 539 触发面 | fill 未实现；binding.js 的领域 autoAssociate 保留，src 无 identify.js 或识别 worker；既有绑定代码字节不变。 | 不借本次 library 接线扩建身份识别触发面，不把旧挂账重新作为整改要求。 |
| identity_event 未登 §4 | 001_identity.sql:52 的表及 identity/repository.js:289 的写读保持基线；library 不增加写者；方案 §4 仍未补表行。 | 只登记，不改方案、不把旧归类遗漏变成新产品缺陷。 |
| /api/health 未登 §5.1 | main.js:19 端点原字节仍在，方案端点表仍未列；未新增平行 health 能力。 | 只登记。 |
| 用例名宽于实现 | M1 553/554/555/558 等断言体对应旧标记/确认/入口/读模型边界；M2 581 无真实任务、588 无下载器、592 无 UI；未因名称含 seq 计完整完成。 | 词语问题不单独阻断。574/575/589 与 586 则另有实际行为反例，见 SR-M2-04/05/06。 |

### 6.3 受保护文件

下表为本轮开工实算登记值；写报告前按这些值再次比较，全部未变。已绑定的一审报告也提供相同保护值；对 code-second-review-r2 的更早历史未追溯，见 N-07。快照 41 个实体始终逐项对绑定 m01 清单相等，MANIFEST 单独登记而未写入。

| 文件 | 字节 | SHA256 | 本轮复核 |
|---|---:|---|---|
| `artifacts/B03/fill.json` | 194675 | `3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB` | 未变 |
| `artifacts/B03/rule-table.md` | 363663 | `FD68AC04F3C6BD35E2A98D1F951428CECC117128486E420D1D2B163A8DCD8253` | 未变 |
| `artifacts/B03/construction-plan.md` | 59964 | `F3410B02801A60CC96CBD4D03882CAAA989C99D0C004F51164CD638138D728DD` | 未变 |
| `artifacts/B03/candidates/m01-tree.txt` | 4132 | `AF1F00FE67971BF61F5124F7CEA14D4195D250863429C7870447A49936CBF980` | 未变 |
| `artifacts/B03/code-second-review-r1.md` | 31737 | `DD44B961560402530E16D6E037F1C9D9980ED4E287DEF86B940909A7E2B5F6AB` | 未变 |
| `artifacts/B03/code-second-review-r2.md` | 75968 | `4F0711C969E8486F02757C5A78E0D6630320CD971AA9565DAFF2B76867FC6314` | 未变 |
| `artifacts/B03/code-first-review-r1.md` | 47583 | `6964C2CBE4A3A874394EE8A3296379FE2F8A8B1A34BAB4A1FA30EC351BB439CD` | 未变 |
| `artifacts/B03/remediation-plan-r4.md` | 40316 | `39F36485450E1A97DB2BF89CA8E2E9E0E6FF8010B8C3A904B12FE16D51BF7CEB` | 未变 |
| `artifacts/B03/remediation-plan-r5.md` | 54131 | `77697CD0D6DBFA3FFD3F4E8D84236A8E707BD9179A7F2558F4497E94958BC307` | 未变 |
| `artifacts/B03/remediation-plan-r6.md` | 32493 | `DF932AB0CD66EB156DADB0D21A9769482CF725BBE823F1BE2E1F6FD91A85A275` | 未变 |
| `artifacts/B03/remediation-plan-r7.md` | 58609 | `7A8ECC203992D3EC64C9E4E45254268EB559A3F3FC68671054C06E40CBFA532E` | 未变 |
| `artifacts/B03/remediation-plan-r8.md` | 47640 | `C5FC28B6B978399E0C09F3EAAB6BD647C7624B2A406085CDA11415DA3DE6C475` | 未变 |

快照实体 41/41 及 MANIFEST 摘要见 §1、§4；候选与绑定输入同样全部未变。写报告前最后一次自跑回收输出（117 个不同文件，exit 0）：

```text
{"checked_files": 117, "mismatch": [], "src_tests_files": 56, "extra": [], "missing": [], "report_exists": false}
```

除指定新报告外，本审未写 src、tests、ledger、tools、需求原件、方案、fill、对照表、既有报告或快照。没有覆盖任何既有文件。

## 7. 阻断项（附自跑复现）

每项“复现脚本”均指向 §5 已附全文的实际 stdin 程序，无外部脚本依赖；对应输出在本项再次附出。反例均在同一绑定候选、真实内存 SQLite、临时文件系统运行，没有修改产品文件来制造分支。

### SR-M2-01：改名后段失败仍返回“继续旧目录”，旧路径实际已失效

- 位置：`src/server/library/renamer.js:81—99、122—126`。
- 判据：GM_F02 的 GM-008、GM-291、GM-293（seq 567/591/593）；改名失败后继续旧目录正常下载，路径与记录不能相互矛盾。
- 复现脚本：§5.3 脚本 B 的 F01_RMDIR_REPRO 与 F01_DB_REPRO。第一例只在旧空目录 rmdir 阶段注入 EPERM；第二例用 SQLite BEFORE UPDATE trigger 注入记录更新失败，均发生在已完成图片移动之后。
- 实际：rmdir 失败时旧目录变空，数据库仍指 A，presence 将现存新目录中的图片误标缺失；旧目录删除后 SQL 失败时旧目录已经不存在。两者均返回 continueOnOldDir=true。前者重试 3 次因新目录已存在而耗尽，未修复登记。
- 影响：不是“允许的部分合并状态”争议，而是用户继续使用的权威路径与实际文件分离，违反 seq 591 的可观察行为。
- 必须整改：把当前改名用例的移动、目录清理及登记同步放入同一明确的失败处理范围，使失败返回时所承诺的旧路径确实可用、记录与文件一致；不要在后置扫描中用缺失标记掩盖失败，也不要另造旁路修补。增加这两个实际失败点的行为断言。

复现输出：

```text
F01_RMDIR_REPRO {"result":{"ok":false,"continueOnOldDir":true,"pending":true,"error":"injected_old_dir_rmdir"},"oldNames":[],"newNames":["123 p0 New.jpg"],"recordFolder":"A","present":0,"retries":3,"pending":null,"presence":{"checked":1,"updates":[{"relPath":"A/123 p0 A.jpg","present":false}]}}
F01_DB_REPRO {"result":{"ok":false,"continueOnOldDir":true,"pending":true,"error":"injected_db_update"},"oldExists":false,"newFiles":["123 p0 New.jpg"],"recordFolder":"A"}
```

### SR-M2-02：全域单一 pendingRename 被其他画师的成功操作清空

- 位置：`src/server/library/renamer.js:58、120、124、133—160`。
- 判据：GM-291（seq 591）；每个已登记改名失败都需按既定有界策略自动重试，不能被无关画师操作取消。
- 复现脚本：§5.3 脚本 B 的 F02_PENDING_REPRO。先让 A 改名失败并排一个回调，再让 B 成功；移除 A 的障碍后执行原回调。
- 实际：B 的成功把 A 的 pending 清为 null，A 回调返回 no_pending_rename；A 仍为旧名且没有重试到新目录。这是当前两画师的真实输入，不是为未来并发造机制。
- 必须整改：在现有 renamer 内按画师隔离待重试工作的状态与生命周期；成功只清本画师，回调明确对应其工作，并保留每个工作的有界收敛。不增加通用任务系统。增加“A 失败、B 成功、A 障碍解除”的行为断言。

复现输出：

```text
F02_PENDING_REPRO {"firstPending":{"artistId":1,"standardName":"NewA","oldNames":["A"],"attempts":0},"otherArtistSuccess":true,"queuedRetry":{"retried":false,"reason":"no_pending_rename"},"firstFolder":"A","firstNewExists":false}
```

### SR-M2-03：图片识别、冲突命名、非法字符映射与再次改名不闭合

- 位置：`src/server/library/naming.js:17—18、55—66、71—97`；`scanner.js:22—40`；`renamer.js:34—54、184—186`。
- 判据：GM-006/007/063/289/292/293（seq 565/566/572/589/592/593）及同一命名事实保有单一权威表达的最高要求。替换表算法本身不作为通过条件。
- 复现脚本：§5.3 脚本 B 的四个 F03_* 例；均为当前代码自行接受或生成的名称。
- 实际：
  1. 冲突名 `123 p0 New-1.jpg` 被解析成画师 New-1；下一次扫描列为 unattributed，之后改名到 Next 仍保留 New-1。编号和内容留存，却没有完成图片画师名与目录同步。
  2. `456 A.txt` 被解析为图片并 owned=1，改名时变为 `456 New.txt`；违反“其他文件不动”，不是只漏标的保守策略。
  3. 来源旧名 A:B 合法化成 A_B 后，再传已知来源旧名 A:B 改为 Next，图片仍为 A_B；原名与本地名的已知对应关系没有被替换逻辑消费。
  4. 标准目录 New 本身参与合并时被直接跳过，里面的 `123 p0 Old.jpg` 未按已知旧别名改名，函数却报 ok。
- 必须整改：在现有 naming/renamer 职责内统一“可处理图片、来源名与本地名、冲突后缀、已知旧名”的契约，保证生成结果可以再次正确识别与替换；对目标目录本身也完成应有的文件命名处理。以这四个实际样例验证，不靠补写用例名或在扫描后另加清洗层。

复现输出：

```text
F03_COLLISION_REPRO {"merged":["123 p0 New-1.jpg","123 p0 New.jpg"],"parsedCollision":{"work":"123","page":0,"artist":"New-1","ext":"jpg","stem":"123 p0 New-1"},"unattributed":["New/123 p0 New-1.jpg"],"renamed":["123 p0 New-1.jpg","123 p0 Next.jpg"]}
F03_NONIMAGE_REPRO {"result":{"ok":true,"renamed":true,"files":2,"from":"A","to":"New"},"registered":["A/123 p0 A.jpg","A/456 A.txt"],"files":["123 p0 New.jpg","456 New.txt"],"metadataRenamed":true}
F03_ILLEGAL_MAP_REPRO {"result":{"ok":true,"renamed":true,"files":1,"from":"A_B","to":"Next"},"sourceOldName":"A:B","localOldName":"A_B","files":["123 p0 A_B.jpg"]}
F03_TARGET_SOURCE_REPRO {"result":{"ok":true,"moved":1,"target":"New","isTargetSource":true,"conflicts":[]},"files":["123 p0 Old.jpg","456 p0 New.jpg"]}
```

### SR-M2-04：目录持续同步没有消费者，启动也未扫描新增文件

- 位置：`src/server/library/scanner.js:45—86`；`library/routes.js:15—22、44—48`；`src/server/main.js:26—30`；`tests/integration/library/scanner.test.js:70—108`。
- 判据：GM-079/080（seq 574/575）；整体画师目录增删须持续同步，已有目录内部文件增删须在启动或手动刷新时扫描。内部单文件不持续监听与目录整体持续同步是不同义务。
- 复现脚本：§5.4 脚本 C 的 F04_STARTUP_CONTINUOUS_REPRO，执行未改写的 main.js；同时结合 §6 grep 的全 src 消费者检索。
- 实际：启动前盘上已有画师目录/图片，启动后仍登记 0 个目录；仅由测试主动 scan 才建立 1 个。此后新增第二个目录，在无刷新运行中仍为 1。代码无任何持续触发器，scanner 唯一产品调用为手动 rescan。旧测试每次变化后都主动 scan，并未验证名称中的“持续/启动”。
- 必须整改：将目录整体持续同步与内部文件启动/刷新扫描落实为不同的实际触发时机，接入现有 scanner 的权威实现；保持不持续监听单个文件。不要为证明目录同步而把内部文件变化纳入持续扫描，也不要把手工测试调用冒充启动接线。

复现输出：

```text
F04_STARTUP_CONTINUOUS_REPRO {"startupDiskFolders":1,"startupRegistered":0,"afterExplicitScan":1,"afterAddingWithoutRefresh":1,"diskFolders":2,"observationMs":100,"mainSourceUnmodified":true,"transport":"synthetic listen, no socket","database":":memory:"}
```

### SR-M2-05：真实标准名变更后不会触发自动本地改名，renamer 仅测试可达

- 位置：`src/server/library/routes.js:15—22、25—79`；`src/server/identity/routes.js:54—56`；`identity/names.js:42—53`；`renamer.test.js:118—136`。
- 判据：GM-008/289/293（seq 567/589/593）中的自动改名与路径同步，以及最高要求第 4 项“无调用方公开面”。方案端点列表没有改名端点不等于原件授权删除自动调用义务。
- 复现脚本：§5.4 脚本 C 的 F05_AUTORENAME_REPRO。实际 POST /api/accounts 建账号后，实际 PATCH handler 改来源显示名为 New；标准名确已变为 New，再跑已有 rescan/presence。
- 实际：身份标准名 New，目录与图片仍为 Manual，pending=null；五个 library 路由没有消费 renamer，src 其他位置也没有调用 renameArtistFolder/mergeArtistFolders。现有 589 测试直接显式调用 renamer，绕过了应验证的触发链。
- 影响：与 seq 539 的明确继承挂账不同，本次 29 条的自动本地改名没有移交登记。不是将一审 N-08 的文字本身判错，而是其“仅登记即可”的判断掩盖本次原件要求的实际行为缺失。
- 必须整改：在既有标准名变更后的明确用例编排中接通唯一 renamer；合并能力也须有本批真实消费者。保持依赖单向，不覆写仓储方法、不增加平行绑定或改名旁路。若需要调整目前受限的跨域接缝，应由主控先明确登记施工边界并按新完整候选重走审核，本只读会话不改基线。增加从实际变更入口到目录/文件/登记结果的行为断言。

复现输出：

```text
F05_AUTORENAME_REPRO {"identityStandardName":"New","folder":"Manual","oldFiles":["123 p0 Manual.jpg"],"newFolderExists":false,"afterManualRescan":"ok","pending":null,"libraryRoutes":["GET /api/library/status","POST /api/library/root","POST /api/library/rescan","POST /api/library/redownload","POST /api/library/repair/:id/apply"]}
```

### SR-M2-06：setImmediate 只延后开工，整个存在性核验仍阻塞事件循环

- 位置：`src/server/library/presence.js:19—31、35—43`；`tests/integration/library/presence.test.js:63—67`。
- 判据：GM-252（seq 586）“核验放后台执行，不阻塞正常瀑布流、高清预览和下载”；本轮已有核验执行器的运行方式不能以 B06 尚未建成为由算通过。
- 复现脚本：§5.4 脚本 C 的 F06_BLOCKING_REPRO。真实 verifyPresence 核查 4 条记录，注入每次 25 ms 的慢 stat；与核查同时排入一个普通 setImmediate 回调。
- 实际：4 次 stat 同步连续执行完毕时，观察回调仍未运行，约 101 ms 后才能运行。当前代码对所有记录同步 statSync + SQL 循环，不给正常服务事件推进机会。原测试只检查“开工前微任务先完成”，证明不了“核验期间不阻塞”。
- 必须整改：在现有 presence 职责内使核验进行时正常事件循环服务能够推进，仍仅回写 present，不改变作品记录/下载历史；补充在核验尚未完成时正常服务回调实际推进的断言。不新增武断的性能数值门槛，也不强制某一线程/任务实现方式。

复现输出：

```text
F06_BLOCKING_REPRO {"slowStatMs":25,"statCalls":4,"checksBeforeObserver":4,"observerHadRunAtCheckCompletion":false,"observerDelayMs":101}
```

### SR-M2-07：纠错清单重复目标未被保护，覆盖后回滚再次失败，登记仍指缺失源文件

- 位置：`src/server/library/repair.js:22—49、63—93`；`library/routes.js:63—76`。
- 判据：直接读 `02/G_CURRENT_EFFECTIVE_CLEAN.json` 数组 [496] 的 G-CAND-518（seq 497）原件：批准后执行须有“重复目标/已存在文件保护”、源 SHA256、完整备份或等效快照、必要失败恢复，不能静默覆盖或只移文件而使登记路径失效。497 全流程逐条验收仍属 M4；本项只审 M2 已建且对外可调用的底层安全执行器。
- 复现脚本：§5.5 脚本 D。两个真实已登记图片源 A/123 A.jpg 与 A/124 A.jpg，拟定同一 B/same.jpg；用真实 buildRepairPlan，再执行已批准清单。
- 实际：两项 targetConflict 均 false。逐项移动覆盖了先到目标的图片；随后数据库 UNIQUE 失败，回滚第一次逆移后第二次逆移又抛 ENOENT，跳出备份恢复循环。A/123 A.jpg 缺失，记录却仍 present=1 指向它。第一张图仍在 0.bak，故本审没有夸称“所有副本永久丢失”；但重复目标保护、失败恢复与登记一致性已经实际失效。
- 必须整改：在现有清单/执行器内落实清单内重复目标与既存目标的保护，使文件移动前即可识别冲突；失败恢复要能完成其余已备份源的恢复并如实返回，不让一次逆移失败跳过恢复。不要新建修补执行器或依赖后置迁移修缮。这是当前真实路由支持输入的安全义务，不是为未来接口加多余校验。

复现输出：

```text
F07_DUPLICATE_TARGET_REPRO {"planConflicts":[false,false],"result":null,"thrown":{"code":"ENOENT","message":"ENOENT: no such file or directory, rename 'D:\\tmp\\r275-second-m02-ItaiAM\\library\\B\\same.jpg' -> 'D:\\tmp\\r275-second-m02-ItaiAM\\library\\A\\123 A.jpg'"},"targetStillExists":false,"firstSourceStillExists":false,"secondSourceStillExists":true,"records":[{"id":1,"artist_id":1,"rel_path":"A/123 A.jpg","present":1,"owned":1},{"id":2,"artist_id":1,"rel_path":"A/124 A.jpg","present":1,"owned":1}],"backups":["0.bak","1.bak"]}
```

## 8. 非阻断项及一审八项独立核实

以下非阻断事实只登记，不要求整改。对一审某项所附“为何不阻断”的判断，如实际探针发现产品反例，单独以 §7 对应缺陷阻断；不把措辞本身升级为阻断。

| 一审编号 | 独立核真 | 本审处置 |
|---|---|---|
| N-01 | 成立：施工报告 §2 把越界/移交面统一写已实现；对照表及 fill notes[7] 仍登记 B04—B07 的范围。真实测试未含下载器、缓存、任务或完整 UI。 | 状态文字仅登记，不要求改既有报告；本报告逐条收窄证据。586 的实际阻塞另由 SR-M2-06 阻断，不借移交掩盖。 |
| N-02 | 成立：removal.test.js:76 的“任务终止/继续”只通过本域登记、其他画师与重入断言，没有任务对象。 | 仅登记；按既有 B04 任务范围移交，不要求本轮补建任务层。 |
| N-03 | 成立：cleanupCount 只有 removal.test.js:151 消费，固定值 2 与既有 cleanups 扩展点绑定。 | 沿用只登记口径，不要求为它造产品消费者或整改；不是 584 的预览行为证明。 |
| N-04 | 成立：自跑脚本 N 得到 scan 后 present=0，实际 rescan handler 后 present=1。 | 当前路由确实随后核查，不单独阻断；不将 scanner 的重现保留策略当作 presence 已独立执行。 |
| N-05 | “文件名画师名＝目录名”的未标选择事实成立；其“只漏标不误标、无行为影响”理由未完全成立：.txt 被登记，冲突名被丢出可靠集合。 | 未标选择的文字只登记；真实分类/命名反例由 SR-M2-03 阻断，不要求补写选择来替代修正行为。 |
| N-06 | 成立：报告的 presence:26、scanner:23/29/76 指紧邻注释，执行行在其后，真实实现点存在。 | 纯定位精度问题，仅登记。 |
| N-07 | 成立的是“一审当时无更早登记值”的历史限制。本审绑定的一审报告附录 A.2 已载 75968 B / 4F0711C9…6314，当前文件与该值匹配，且本轮前后未变。 | 本轮可核“相对已绑定一审记录及本轮开工值未变”；不追溯一审前的未知状态，不虚构更早完整性证据。 |
| N-08 | 无产品消费者的事实成立；实际 PATCH 已改变标准名而目录不变的 F05 证明“仅备查”不能覆盖本次自动改名义务。 | SR-M2-05 为独立行为阻断；未因 N-08 的用词单独阻断，也不要求增加一个方案未列的平行端点。 |

补充观察（同样只登记）：

- repair 两次独立成功调用复用 `0.bak`，脚本 C 的 F07_BACKUP 输出已记录。原件未给历史快照保存期限，本审不凭“必须永久保留全部旧快照”的假设另立阻断；SR-M2-07 依赖脚本 D 的当前重复目标与失败恢复反例。
- path-config.js:76—89 的完整性检查只比较 folders/files 数量，而迁移事务只写 config；它不等价于检查迁移后图片是否可访问的内容验证。正常迁移用例另外有真实路径访问与行内容断言，本审不把计数比较单独当成功证据。
- 方案 L745 写死执行席序列，与当前 AGENTS 的实时顺序口径不一致；本次未派单或调度，作为方案文字遗留登记，不要求本审改方案。

## 9. 五项逐条表态

判据 = 项目最高要求（五项原文照抄）：
1. 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. 模块化：依赖单向，职责分层，领域可脱离 UI 测试。
3. 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。
五项同时成立才 PASS；不以「功能对」换「结构烂」，也不以「结构好」补「功能缺」。

| 项 | 表态 | 实际依据 |
|---:|---|---|
| 1 | 不满足 | 29 条逐条读取并回原件，但 SR-M2-01—06 复现功能/接线缺口；底层 repair 还有 SR-M2-07。测试名称覆盖和 132/132 不代表要求已成立。 |
| 2 | 当前分层基本成立 | library 依赖单向、通过显式身份用例接缝，领域可在无 UI/无真实 HTTP socket 下以 SQLite 和真实文件系统测试。结构成立不能抵消功能失败。 |
| 3 | 未发现覆写/旁路/兼容链 | 每类当前业务实现仍集中于已有职责，005 是本批 library 列增量，39 项基线未变；本审没有建议后置修缮或新建补丁层。SR-M2-01 仍须从现有改名职责修正。 |
| 4 | 不满足 | renamer 的公开能力没有真实产品消费者，自动义务实跑未落地（SR-M2-05）；N-03 另只登记。SR-M2-07 所需重复目标保护有当前真实调用方与原件要求，不属于为不存在输入加校验。 |
| 5 | 不满足 | 单个全域 pending 让无关画师操作影响另一画师（SR-M2-02）；命名生成、解析与本地映射契约不一致，当前自产名不能再次消费（SR-M2-03）。 |

五项未同时成立，故 **FAIL**。非阻断项不转为整改清单；七项阻断的整改应落回已有职责，并以相同实际行为复现闭环。没有因某条方案文字或工程路线偏好单独否决。

## 附：审核范围与未核验项

已核验：

1. 60 项实盘哈希、BOM/行尾、src/tests 56 项精确集合；41 项实体快照绑定，39 项不变与两处接缝全文 diff。
2. library 全部 9 个模块、005 迁移、library 的全部 9 个测试/夹具文件，identity/repository 两处新增及既有调用相关方法、main 全文、identity routes/names/binding 的相关调用链与 query。
3. 施工方案全文 763 行；对照表 L161—189、fill 相应行与 notes[3]/[4]/[7]/[13]；02 的 GM_F02 29 条逐字核对；对 repair 另直接读 G_CURRENT_EFFECTIVE_CLEAN 的 seq 497 原件对象。
4. 自建 A/B/C/D/N 探针、三校验及 package.json 指定的全量单元/集成测试；完整脚本、stdout、退出码已附。
5. 一审 §8 的八项非阻断逐项核真，M1 已知挂账定向复核，受保护文件开工登记及写前 117 文件实算无漂移。

未核验与结论边界：

- 未运行 Playwright/E2E、未构建或验收 M5 真实画师侧栏，也未把函数返回 sourceName 当 UI 显示证据。
- 未连接生产实例、真实 D:/1an、生产库或账号凭据。文件操作只发生在测试自行建立的临时目录；没有读 .codebuddy-accounts 历史会话、旧工程、旧补丁链或禁止的 tag。
- 未验 B04 任务终止、B05 瀑布流/相似关系、B06 下载/缓存/完整下载历史与状态机、B07 管理备份文件/导出、B08 人工核对入口。对照表已有移交不因当前没有消费者而算虚假完成。
- 未验 seq 497 的 M4 完整人工证据、批准范围持久化、任务回执工作流；只审 M2 已有 repair 执行器支持的明确批准输入及文件安全。
- F06 是慢文件系统下事件循环推进的行为反例，未给真实库规模吞吐量、Windows 长路径/杀毒占用等生产环境结论。
- 未验证突然断电或进程被强杀后的恢复；已验证的 rmdir/SQL 异常为当前操作内故障注入，不把异常捕获等同掉电恢复。
- 更早于已绑定一审报告的 code-second-review-r2 首次原始哈希无法追溯；本轮只证明其与已登记值及本轮开工实盘一致。
- 底层运行时实测 Node v24.21.0；不从仓库字节虚构模型、会话 session_id 或调度参数。未启动其他 GPT 会话。

本报告是唯一新增产物，UTF-8 无 BOM、LF；不修改任何既有判定或报告。后续若候选内容改变，旧结论不覆盖新候选，须按既有一审/二审流程重新核真。
