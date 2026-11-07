# B03 / M2 整改方案 r3 独立只读二审

审核日期：2026-11-06。审核对象：`artifacts/B03/remediation-plan-m02-r3.md`。本报告独立核算、读原文并运行临时复刻程序；未沿用一审 PASS 作为判据。本文的 `r1`、`r2`、`r3` 分别指三份 `remediation-plan-m02-r*.md`，`一审 r3` 指 `remediation-plan-m02-first-review-r3.md`。所有文档行号均为绑定文件的物理行号。

## 1. 绑定哈希

工作目录：`D:\program files\tools\codeg-YDP`。开工先用 PowerShell `Get-Item.Length` / `Get-FileHash -Algorithm SHA256` 核对下列十份指定文件，再逐行解析候选树，对实际文件重新计算长度和完整 SHA256。全部匹配后才开始正文审核。探针结束、报告落盘前再次用 Python `hashlib.sha256` 独立复算，结果仍一致。未触发 STOP / BLOCKED。

### 1.1 十份指定绑定

下表字节数及哈希均为实算值，和任务给定期望逐项全等。

| File | Bytes | SHA256 | Match |
|---|---:|---|---|
| `artifacts/B03/remediation-plan-m02-r3.md` | 47453 | `13465476792BDBC1DB55EA6CC01D2F81D6E87A73070E0A617AFE9B5AE9C33E3A` | MATCH |
| `artifacts/B03/remediation-plan-m02-first-review-r3.md` | 38267 | `7258050E7B1C0C2D09770373EF1F8296C1118B20E2E1158BC9F9378C013BC16A` | MATCH |
| `artifacts/B03/remediation-plan-m02-r2.md` | 84066 | `4BE84C525DF2695BC7EDF7131F8E69FB99F3B9FC9CFE1F9BE81B134A9F0CE7C5` | MATCH |
| `artifacts/B03/remediation-plan-m02-first-review-r2.md` | 39560 | `DBABA1F53045F9B6754A307360F769F9C57BCE4F045A24B3317246DA1C39A8A9` | MATCH |
| `artifacts/B03/remediation-plan-m02-r1.md` | 68568 | `BE57DA66BCA549155AFC8F84723DB38EE5E5278E066891A02F083C3B46EF3BBA` | MATCH |
| `artifacts/B03/code-second-review-m02-r1.md` | 116476 | `BCFE1058234EA681E1EA3E1F683DE59ED190CF6F822B29AB2FA77CA3255D0AF1` | MATCH |
| `artifacts/B03/construction-plan.md` | 59964 | `F3410B02801A60CC96CBD4D03882CAAA989C99D0C004F51164CD638138D728DD` | MATCH |
| `artifacts/B03/candidates/m02-tree.txt` | 6159 | `E4A0924955EF59BBB2A5F049BF3B6322DA2215246438F9A8DA2E801C316CDEFB` | MATCH |
| `artifacts/B03/fill.json` | 194675 | `3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB` | MATCH |
| `artifacts/B03/rule-table.md` | 363663 | `FD68AC04F3C6BD35E2A98D1F951428CECC117128486E420D1D2B163A8DCD8253` | MATCH |

### 1.2 候选树逐项实盘比对

下面 60 行的行号指 `artifacts/B03/candidates/m02-tree.txt`；长度、SHA256 来自实际文件，逐项对在档值全等，并非只计算树文件自身的哈希。

| Tree line | Actual file | Bytes | SHA256 | Match |
|---:|---|---:|---|---|
| 1 | `package-lock.json` | 51869 | `DE959F742DFE8E64AC0E20C9447CE426FF077F5AB48FF643CA96F4ABBD2BC186` | MATCH |
| 2 | `package.json` | 860 | `A50B8A67A181628902F545510CEFF10DF8EDEEA9669E60279A0B0A84D001B7E7` | MATCH |
| 3 | `playwright.config.js` | 533 | `C0F3E9C70C1A0499980BB7DEE7FDB036EFB50AC9221DC98D0F275D81DA6818B6` | MATCH |
| 4 | `src/server/artist-panel/query.js` | 1542 | `2E01CF92A3B5398199E1F249C65D578850B9EAED801CD2D8DB6D419FBC74C68B` | MATCH |
| 5 | `src/server/config.js` | 1210 | `F146BF1F8E0C2220A9D9A8B2F7BC38AB883506FA7AC5BB70B7D41286DA83880C` | MATCH |
| 6 | `src/server/db.js` | 1973 | `4B103D28EB1E3BEF2A688E61AF7BBABB1A385F856CF9120D54314FF3072192CB` | MATCH |
| 7 | `src/server/db/migrations/001_identity.sql` | 3093 | `32DA7085E0F9E682436AF3CD45629623F31FE9771D3965E57AA690EFB1DFAF76` | MATCH |
| 8 | `src/server/db/migrations/002_attribution.sql` | 543 | `A8E88FD562899EBF3F9918AF358B34503D5C1011E975776DA456CE17061963F7` | MATCH |
| 9 | `src/server/db/migrations/003_account_health.sql` | 397 | `AC3D06FEBF0E49DA1450FA22C7B483FB42DC29919AE5E80F6C47484D7E49E598` | MATCH |
| 10 | `src/server/db/migrations/004_library.sql` | 446 | `5AFE19BC7B080BBCB4E83695A19293996C789CA624F32C858EE199B936816832` | MATCH |
| 11 | `src/server/db/migrations/005_library_columns.sql` | 1207 | `16E5068F7598E5F66787EE37C8D3E20083BA7BB93C93F4A5CD0E063467E06948` | MATCH |
| 12 | `src/server/errors.js` | 334 | `5887E938FAFC04DCD387ADFFD1A89897F47094CDDA078990B2D6710A9282F247` | MATCH |
| 13 | `src/server/http.js` | 3931 | `DCC870EE65BEB90DB6F287B0C3B3700122754F02788E8948B06661DEFD6DBEFF` | MATCH |
| 14 | `src/server/identity/account-guard.js` | 812 | `7460FBA035E302A9B5A4C68BB348FA60CDD8B84DD3A267AE28F3D851AC69F7A0` | MATCH |
| 15 | `src/server/identity/binding.js` | 13396 | `907862970D9250EAF6C4C924E785A49995A54F6143735F0E20621AC63AA51E6E` | MATCH |
| 16 | `src/server/identity/conflicts.js` | 925 | `D8B71DB0126927FDAE086B4B6249409BB7A5E3428CE69EFFA799408571DF1C1E` | MATCH |
| 17 | `src/server/identity/names.js` | 4268 | `06ED59667D8369E51A1702C2765E83CFEACC4BEAA7EBC65D39A183BD403989EE` | MATCH |
| 18 | `src/server/identity/repository.js` | 13690 | `BA2C4B5EFC0B8F352B8EF599FB19284231A5A00D0C2D1107484E322AA7B7776B` | MATCH |
| 19 | `src/server/identity/routes.js` | 2070 | `5450CEDBBFF60320FA78831E80409338E22333583F63BC10676F6F4BFA23A65E` | MATCH |
| 20 | `src/server/library/naming.js` | 4147 | `11086CA936180AAAADB6D09412E16FDB959060C1D363E077C4EF39DFA385784C` | MATCH |
| 21 | `src/server/library/path-config.js` | 3739 | `FF0A2E6433173E06E1642B52D12A6FA49485D01A004C57D5D14D3A9EF80D4870` | MATCH |
| 22 | `src/server/library/presence.js` | 1712 | `FCEFAD95E14CCB64108603E9303D7BF1EBACC0DCCA6B332443AE0D3E430AFB95` | MATCH |
| 23 | `src/server/library/removal.js` | 1526 | `4E82484F71CA62A32F7FE31780A4E45BD2FEDFCD06BBFCE2D2AF37B1AFB0BFDF` | MATCH |
| 24 | `src/server/library/renamer.js` | 9334 | `609BADD3E3E7CD499D89D5E20725DF12FCF143A5C0478216C8C3DD49FBEC3268` | MATCH |
| 25 | `src/server/library/repair.js` | 4860 | `9F379E2CBC3EA4E34BADF36D0109667BC8E120802A7366E0672F202F9217CF53` | MATCH |
| 26 | `src/server/library/repository.js` | 4206 | `67D82F7BAB508512DDECE2670A76CB21D2F93A41DCA0650A6732D03D512667BB` | MATCH |
| 27 | `src/server/library/routes.js` | 3681 | `EEC66C4875D0499230168B3FC7B7D81E31AC06BB980353DF60E4203FF6970578` | MATCH |
| 28 | `src/server/library/scanner.js` | 3639 | `68493E99221A41EB971B4E2E60F7E4690A0E9BA2CDB0701474AF5ADB42105B13` | MATCH |
| 29 | `src/server/main.js` | 1211 | `DB145097996432105CCA41EE18E5607C0FC3C98AF148937F4F60396E806777EB` | MATCH |
| 30 | `src/web/App.vue` | 526 | `A567C4AF5699E6A529057B5802CA1F1EE96B1B09DF37EE6E4560D66B2898FD89` | MATCH |
| 31 | `src/web/index.html` | 304 | `561377EA9EE5297A1A428311282D7B7C1C9A381D5CFAFD29BE47D7C8DFA1335E` | MATCH |
| 32 | `src/web/main.js` | 259 | `FC951CD55AB60C1B0E782FE5FCE52F2D4CA6809BC5E21EDD97BAB38E4CEC3928` | MATCH |
| 33 | `src/web/shell/AppBar.vue` | 297 | `93ED7E191EB160F367327A0E728FDF762EF9EACD85C68B0AF3ED8A927FD18F74` | MATCH |
| 34 | `src/web/shell/store.js` | 245 | `B000C0042900FCE82C7BF1E8C8613B27AD8C189F622D5CA8B1960CF5D03F1366` | MATCH |
| 35 | `src/web/shell/theme.js` | 588 | `A4B2BED37BB4E8AA90B25BDE09C3467A34F5F610268D7949FAC6D8A223EED416` | MATCH |
| 36 | `src/web/shell/tokens.json` | 368 | `8455E8B7D542657848FE7AF05AEBDAAE460A50520E15A80C719A319910D9D409` | MATCH |
| 37 | `tests/e2e/smoke.spec.js` | 520 | `DCEBD4C6B69A5FB011E8E392389F36E71AC208E284E734E2164B319635B97819` | MATCH |
| 38 | `tests/integration/identity/_fixture.js` | 3916 | `70E6F24487EFA7BBD0CE1D701FCE874FFF669A721FC3A82530816AF1D83205F6` | MATCH |
| 39 | `tests/integration/identity/binding.test.js` | 11239 | `4CD853ACD86ED7BFA788E6251C09B70781F80CAB198B6EF1A8B54B023AF6F7A2` | MATCH |
| 40 | `tests/integration/identity/conflicts.test.js` | 6777 | `1D2FB7BED6BE64606EA93FA3AAD78A9E9AA82A823825E03B390C2A7F389D7620` | MATCH |
| 41 | `tests/integration/identity/names.test.js` | 9192 | `A03EC463C0C9C668A0483F89130CD33AAA0EFA937CE2E18E5440F9F13FD9EC96` | MATCH |
| 42 | `tests/integration/identity/repository.test.js` | 11967 | `8EB60C1608A2BDF558C333C7A0474F7A91CED78844FD365DDE5AE806AE2DA88C` | MATCH |
| 43 | `tests/integration/identity/routes.test.js` | 10682 | `EA2D3C20271375859DA39158489328152C9899727E1356BF3BC57E9320D86AEE` | MATCH |
| 44 | `tests/integration/identity/schema-negative.test.js` | 6885 | `86A099E643712B44A73F776C72B42F3EFF478E29AC57C2D04E7B358556A931D7` | MATCH |
| 45 | `tests/integration/identity/transaction.test.js` | 5208 | `B870F24E1F4A73B7CC4A7243CCDC8CA31A7F9352C0300A6C2A8D11FC9E6014DA` | MATCH |
| 46 | `tests/integration/library/_fixture.js` | 3543 | `7A43B29823E46A6B4278B1DCF140807B181B22C6ECDA2A072DE78DAA20E326F3` | MATCH |
| 47 | `tests/integration/library/path-config.test.js` | 4648 | `715943B20CE6AD45331E2ACC43ADADF3FBEDB40B7AC4DAAFDBEBFE9565881E4B` | MATCH |
| 48 | `tests/integration/library/presence.test.js` | 4197 | `085B472197A6EC61062BEF5B2D97480F3F63A01BC0044A73A91F9AE4F77A93B4` | MATCH |
| 49 | `tests/integration/library/removal.test.js` | 8700 | `A855A144D9A4CF2128BB65C6CA7477EC99A54C89D46C428155F1A4ACA9FC9555` | MATCH |
| 50 | `tests/integration/library/renamer.test.js` | 11470 | `295DBF256BEC5D861F8DEB06002C4EEDDE131080AABF9B776D5544B1024B1531` | MATCH |
| 51 | `tests/integration/library/routes.test.js` | 8619 | `F4BF77C1F26F5448206DD8924130A72B364FA700721C9F21B73F4EED8D91AADD` | MATCH |
| 52 | `tests/integration/library/scanner.test.js` | 7021 | `858137B39EF33D8DDD5CCFA01C047972925394A439214164F0B0FA329B370F4F` | MATCH |
| 53 | `tests/integration/server/db.test.js` | 2722 | `9E3F5BD7F827EFAEDB3BE9A04D77EF69AD4CBADF0ABCF3A0767DA2C130ADD171` | MATCH |
| 54 | `tests/integration/server/http.test.js` | 4124 | `BD94BA2FE821CBD6132F2CA7D24651C50AAF1D63CB4B185957E80B70580B85D8` | MATCH |
| 55 | `tests/unit/identity/import-graph.test.js` | 2961 | `C58207F23A58704902173917B0D0388CFB98CE654BCF13F0A923F78B1CDE5FEC` | MATCH |
| 56 | `tests/unit/identity/names.test.js` | 1078 | `08FC3BCBB74FEA88361D683B5E87E3C56A8AC0586F32D0A506D60E8BA59419A1` | MATCH |
| 57 | `tests/unit/library/domain-boundary.test.js` | 2354 | `B5FD0D1865B843AB5B78FB99E71353A38AB962CFFCB451F69E9CC93E476FF5A8` | MATCH |
| 58 | `tests/unit/library/naming.test.js` | 4290 | `8668E305A2072D748A652ADEDD374EDBF3EB8E7A08A0D0C3803B13B3783E103F` | MATCH |
| 59 | `tests/unit/server/config.test.js` | 2482 | `36C7AD2884C3A2592A9346423EDFFFDB009482490038D4FA399F41D363F146A1` | MATCH |
| 60 | `vite.config.js` | 219 | `23A0BE3CAE25DB50424AFE0020B85C4FEC92542A3F0740BFFF56670A6F628BB0` | MATCH |

两次核查的摘要：

```text
INITIAL_BINDINGS_MATCH=10/10
INITIAL_CANDIDATE_ITEMS=60
INITIAL_MISMATCH_COUNT=0
FINAL_BINDINGS_MATCH=10/10; FINAL_CANDIDATE_MATCH=60/60; MISMATCH=0
REPORT_EXISTS_AT_START=False
```

### 1.3 独立运行入口与证据性质

`node --version` 实测 `v24.21.0`。一次性程序及其复制模块均写在 `%TEMP%\m02-second-r3-cu7okpe6\`，实际为 `D:\tmp\m02-second-r3-cu7okpe6\`；没有写入仓库的 `src/`、`tests/`。运行：

```text
node D:/tmp/m02-second-r3-cu7okpe6/probe.mjs
node D:/tmp/m02-second-r3-cu7okpe6/extra-probe.mjs
```

复制方法：按物理行提取 r3:87—131 的完整 `filePlan`、r3:138—147 的完整 merge 循环、r2:148—205 的命名合并稿以及 r3:191—210 的完整 repair catch。临时 renamer 的外围取绑定源码，`doRename` 换成保留有效的 r1:73—106；`moveAll` 保持绑定源码不变。repair 主体取 r2:334—393，只将 catch/finally 对应部分替换为上述 r3 原串。命名模块保留既有 `toFolderName`、图片扩展名集合及 `dedupeName`，采用 r1:192 允许的“解析前先过 `isImageFileName`”路线。

临时模块仅改 import 定位，并临时导出私有 `filePlan` 以供核对；没有把这个导出写入产品。真实文件移动使用 Node `fs`；仓储使用现有 repository、现有迁移和真实内存 SQLite。调度注入为空，不启动重试计时器。并未完整实现 r1+r2+r3 的其它整改，尤其没有把本探针称为“整改后的完整产品候选”。

程序生成时以子串相等断言核实以下五项，全部为真：

```text
filePlan_exact=true
merge_loop_exact=true
naming_B02_exact=true
repair_r3_catch_exact=true
doRename_r1_exact=true
```

提取片段 SHA256（UTF-8、LF，含片段末尾 LF）：

```text
filePlan r3:87-131 42F592B6F832E5BAEEAACF1220EC58F08EAC2650BD0670F03E186A82B4EF19C7
merge loop r3:138-147 5FFC49A572FD21BB3D1DFB44A6C706A6DB209B60B963AA2FFD45246DD6E45B65
naming r2:148-205 17FF405CCE2B4133211114B0C1ED7274A6DAE6D7B249732E2943386EF2AB4F69
repair catch r3:191-210 DBA51A0A7A9A65F0B00FBED5F6E9921999A658CA63318F5FB16F35DA124A3BE2
```

临时程序与模块的实际长度、哈希：

| Temporary file | Bytes | SHA256 |
|---|---:|---|
| `probe.mjs` | 10372 | `09640E2411A43C06F504801DA583B610C7A69F7433F96E9BA7DFDB1CB1FB5021` |
| `extra-probe.mjs` | 3848 | `21C328D5E38EAB74D441D2C12E8FA0691BC80DD95A322507D34A4E8C87FFA28B` |
| `renamer.mjs` | 11087 | `7B0A6CB14B08F50847F4153F29965744E97D97C1E975A2B96031BCBF251DD0A0` |
| `naming.mjs` | 5482 | `45C03A8F7EF890668B6DB952E1D64D44DD95A85ECC87F854D6C40E8098B4230D` |
| `repair.mjs` | 5773 | `7306AD08EA655912194A02C3AE0671CEDFFCD31021778F8A6B4294344C9F791A` |
| `scanner.mjs` | 3668 | `6946BC32F11DE7D5B59B5D06FDDE8F3188F2813D7851ED309C1754D87D05E76A` |

## 2. 结论

**SECOND_REVIEW_FAIL**。阻断项：**R3-B01、R3-B02、R3-B03、R3-B04、R3-B05**。本方案不得据此进入编码。

`DECISION: FAIL`

`ISSUES:` 下列五项。原 P1/P2/P3 及限定夹具下的 P4 已通过本轮复刻；FR-02 的返回值修订通过。以上局部成立不能消除其它输入下的数据覆盖、旋转记录错配、命名闭环失败以及方案自身的相反施工/验证指令。

| 阻断项 | 缺陷及位置 | 必须整改的具体要求 |
|---|---|---|
| **R3-B01** | r3:103—106、119—126 只按主图判 no-op，随后或无条件占边车名，或独立给边车去重。`N01_ORPHAN_OVERWRITE` 发生覆盖；`X3_RENAMED_SIDECAR_COLLISION` 边车错配；`X6_TWO_MOVES_SAME_ROT_DEST` 两个 move 写同一目标并丢失来源旋转内容。详见 §4。 | 回到既有 `filePlan`，把主文件及它实际存在的边车作为同一次目标分配处理；在确定主文件最终名之前同时考虑主文件名和配套边车名的真实占用，取得一组不覆盖且配对的名字，再统一占位。目标目录自身真正不动的主图/边车保持零移动；跨目录搬移不能把相对名相同视为可忽略目标边车冲突。撤掉独立产生 `*.jpg-N.rot` 的路径。不得增加第二个执行器或事后修边车。补入本报告 N01、X3、X6 的行为断言，断言内容多重集保留、move 目标互异和边车严格等于最终主图名加 `.rot`。 |
| **R3-B02** | 保留的 r2:154—161、193—205 与 `naming.js:71—79` 在“已含冲突后缀的两项再撞名”时不互逆。r3:115 将 `New-1.jpg` 再去重为 `New-1-1.jpg`；解析后画师变成 `New-1-1`，下一次改名返回 null。真实扫描与二次改名已复现。详见 §4 X1。 | 在既有 `naming.js` 的生成/识别契约内修正二次冲突分配，使本实现自产的唯一名能被同一上下文再次识别、替换，并保留合法画师全名 `foo-1` 的完整命中优先语义。不要通过扩大 scanner 猜测归属或后置清洗修复。下一版方案明确登记所需的 B-02 精确增量，撤回“本项已完全收口故一字不动”的结论；补 `A-1`、`B-1` 同时改为 New 后再 scan、再改 Next 的闭环断言。 |
| **R3-B03** | r3:115 的外层 `taken.has` 重复 `dedupeName` 已负责的冲突判定；r3:98—99 的无上下文解析只作布尔门，r2:196—197 又完整解析并负责不可解析返回 null。两处都没有独立的业务效果。详见 §3.1。 | 非 no-op 项直接消费命名函数结果；删外层 `if (taken.has(finalTo))`，让去重函数自行决定是否返回原名。删 `filePlan` 中仅作布尔门的 `parseImageName` 调用，直接取 `replaceArtistName(...) ?? e.name`；命名模块继续独占“是否可处理/是否需要替换”的判定。修改已有函数和既有断言，不另建帮助层。 |
| **R3-B04** | r3:57、285、310、317 宣称 r2 R2-06 取法“不改选、逐字保留”；但 r2:498 规定 `to===from` 一律不查 taken、不去重，与 r3:103—108 对跨来源同名去重相反。另 r3:53 保留 r2:398—413，r3:231 却要求替换其中 L412。详见 §6。 | 下一版 delta 对 R2-06 取法显式标记被本轮判定替换，合并后只保留一份有效算法，不同时保留相反取法。把 B-05 保留区间收窄到实际不变的行，明确 L412 更新及新增 restored 断言。原 r1/r2 在档报告不改；修订发生在新方案对其覆盖/失效范围的明确登记中。 |
| **R3-B05** | r3:278 要求 `§0.3` 含字面串 `第 4 步按 R2-04 替换括号`，但给出的 §0.3 替换串 r3:252—253 不含它，独立字符串检查为 false。详见 §3.3。 | 对齐该文本断言与实际替换串：或把 §0.3 的替换串写成被要求的整串，或将断言改为逐字核对真实存在的两行。不得靠编码席跳过、放宽为任意命中或事后改测试解决。保留 B-07 已定的静态接线 + 受控 tick/真实路由验证路线，重新执行该文本一致性检查。 |

`REQUIRED_CHANGES:` 表中五项均需在下一版方案明确解决。R3-B01/R3-B02 是已运行复现的功能缺陷；R3-B03 是可直接删除的职责重复；R3-B04/R3-B05 是有效方案内容及可执行断言的冲突，不能按“记录层建议”带入编码。

`EVIDENCE:` §1 的十份绑定与 60 项实盘表；§3—§4 的本轮输出原文；§5 的逐项重判；§6 的逐段原文对照。没有以一审输出替代本轮输出。

`NOTES:` N-04 的 `noop` 存储形态、N-06 的特定测试夹具适用边界、N-07 的动作记录语义，均未据此扩展为新产品机制或新校验。报告只要求修已证实的缺口，不要求新文件、统一执行框架、额外兼容层或后置迁移。

## 3. FR-01 / FR-02 / FR-03 逐项重核

### 3.1 FR-01：原四场景成立，完整名占用/边车/再次消费契约仍未收口

完整形态已按 §1.3 提取并逐字核实，不使用一审的临时脚本。P1 两跑只改变 `fsOps.readdirSync` 的条目枚举正反序，使用相同输入内容；P2 由既有 merge 前置自行预置 taken；P3 的空来源 X 仅满足原有两来源前置，没有修改产品前置。

```text
P1_FORWARD {"result":{"ok":true,"renamed":true,"files":2,"from":"A","to":"New"},"moves":[["A/123 p0 A.jpg","New/123 p0 New-1.jpg"],["A/123 p0 New.jpg","New/123 p0 New.jpg"]],"after":{"New/123 p0 New-1.jpg":"OLD","New/123 p0 New.jpg":"STANDARD"},"contentMultisetPreserved":true}
P1_REVERSE {"result":{"ok":true,"renamed":true,"files":2,"from":"A","to":"New"},"moves":[["A/123 p0 New.jpg","New/123 p0 New.jpg"],["A/123 p0 A.jpg","New/123 p0 New-1.jpg"]],"after":{"New/123 p0 New-1.jpg":"OLD","New/123 p0 New.jpg":"STANDARD"},"contentMultisetPreserved":true}
P1_ENUMERATION_EQUAL true
P2 {"result":{"ok":true,"moved":1,"target":"New","isTargetSource":true,"conflicts":[]},"moves":[["A/123 p0 New.jpg","New/123 p0 New-1.jpg"]],"after":{"New/123 p0 New-1.jpg":"SOURCE-COPY","New/123 p0 New.jpg":"TARGET-ORIGINAL"},"contentMultisetPreserved":true}
P3 {"result":{"ok":true,"moved":0,"target":"New","isTargetSource":true,"conflicts":[]},"moves":[],"after":{"New/123 p0 New.jpg":"MAIN","New/123 p0 New.jpg.rot":"90"},"contentMultisetPreserved":true,"anyDashRot":false}
P4 {"first":{"ok":true,"moved":1,"target":"New","isTargetSource":true,"conflicts":[]},"second":{"ok":true,"moved":0,"target":"New","isTargetSource":true,"conflicts":[]},"secondMoves":[],"sameSnapshot":true,"AStillExists":false}
```

| 场景 | 本轮判定 | 证据解释 |
|---|---|---|
| P1：`doRename`、空 taken、旧名文件和标准名文件共存 | **通过** | `P1_ENUMERATION_EQUAL true`；两跑最终内容→名字映射完全相同，`OLD` 归 `New-1.jpg`，`STANDARD` 归 `New.jpg`。两文件俱在。原始内容均为 ASCII 字节，输出中的逐字内容多重集相等直接证明这些夹具未丢内容。 |
| P2：跨来源、目标同名文件已占用 | **通过** | `P2` 中目标仍为 `TARGET-ORIGINAL`，来源副本进入 `New-1.jpg`；`ok:true`。 |
| P3：目标自身主图及 `.rot` | **通过** | `P3` 的 `moves:[]`、`moved:0`、`anyDashRot:false`。保持两者原名和内容。 |
| P4：第一次 `['A','New']`，第二次 `['New','New']` | **在该夹具下通过** | 实盘 `renamer.js:168—169` 只要求合法画师 ID 及数组长度至少 2，没有要求不同目录名。第二次确实进入循环、枚举现存 New 两次，`ok:true`、`moved:0`、快照相等；不是第二次 ENOENT 后只比目录的空转。 |

P4 只能证明“该次正常合并所得稳定目标目录被再次规划时不移动”，不能声称相同 `['A','New']` 请求可重放。A 已被删除，原请求重发会缺目录。若 New 还有待改名项，`['New','New']` 会把同一源规划两次并失败，输出在 §4 的 `P4_DIRTY_DUPLICATE_SELF`。这是真实适用边界；当前 P4 固定夹具没有触发它，不需要为了这个人工构造新增产品去重输入校验。后续若将该断言用于不同状态，必须先给出明确的已稳定输入，而不能仅假定 `isSelf` 即代表全部文件无需改名。

**`isSelf || !taken.has(to)` 专项：** r3:102 已先排除 `to!==from` 的改名项，因此 `isSelf` 的无条件占位只作用于目标目录实际持有的未变名主项。taken 在 `renamer.js:178—180` 已预置目标文件，自身再次 `add` 不会占掉别人的主图。§4 X2 同时含现存 New 主图、待改名 Old 主图和 Old 边车，实跑仍保留两图及正确配对边车，不能将这个分支整体判成误跳过。真正的遗漏在于 r3:105 没有把“边车名已经被别的对象占用”纳入主文件分配，且 r3:124 将边车单独去重。相对主图名不变也不等于跨目录边车无冲突，见 R3-B01。

**`noop` 和 `taken` 专项：** 不是同一事实的两份存储。taken 是跨来源共享的目标占用集合；noop 是本次文件条目的分类结果。P2 中 `to===from`，taken 为真，条目却必须改目标名，说明“相对期望名不变”不能替代 noop 分类；第二遍结束后 taken 会包含各类结果，也不能反推出第一遍的分类。`items` 目前只有 from/to/sidecar，没有再保存一份同样的 noop 位。因此把 Set 改成 `items` 布尔字段属于可选存储方式，不是本轮必须整改项。依据：r3:89—106、112—126，`P2` 输出。

**外层 `taken.has` 专项（R3-B03）：** `naming.js:71—78` 的 `dedupeName` 自身先查未占用即返回原名；调用者再包一层没有第二个业务效果。使用能记录 has 调用的 Set 自跑，输出如下。撞名时同一原名确实检查两次；直接调用返回相同结果并少一次重复判定。它是 r3 完整改后形态里重新写出的职责重复，不能以“继承自基线”免除最高要求。

```text
N03_PREDICATE_TRACE {"held":[],"gated":"123 p0 New.jpg","direct":"123 p0 New.jpg","gatedHasCalls":["123 p0 New.jpg"],"directHasCalls":["123 p0 New.jpg"]}
N03_PREDICATE_TRACE {"held":["123 p0 New.jpg"],"gated":"123 p0 New-1.jpg","direct":"123 p0 New-1.jpg","gatedHasCalls":["123 p0 New.jpg","123 p0 New.jpg","123 p0 New-1.jpg"],"directHasCalls":["123 p0 New.jpg","123 p0 New-1.jpg"]}
```

同类重复还在 r3:98—99：第一轮 `parseImageName` 仅贡献真假，随后 `replaceArtistName` 在 r2:196—197 已经负责解析和 `!parsed → null`。无上下文解析与带上下文解析的 artist 字段不同，但第一轮完全不用该字段，因而没有独立的消歧效果。r3:95 的注释和 r2:102 明确承认其仅作布尔门；§4 X4 也确认直接命名函数对 `.txt` 返回 null。应按 R3-B03 回收至命名函数一次判定，不以新缓存或新公开参数包装它。

**两份来源同名边车专项：** 普通输入 `A/123 p0 New.jpg(.rot)` 与 `B/123 p0 New.jpg(.rot)`，本轮 X5 没有重复目标；不能声称所有同名边车都会覆盖。但 X6 中独立 dedupe 产生的 `123 p0 New.jpg-1.rot` 恰好又是另一来源真实文件的配套边车名，当前 no-op 边车占位无条件接受它，实跑两条 move 指向同一目标并覆盖。两种结果都附在 §4，不能只用普通同名例的通过推广到全部输入。

**FR-01 总判定：未完全收口（R3-B01、R3-B02、R3-B03）。** 原 P1—P4 通过，不足以证明“名占用/同步边车/生成名可再消费”在本批接受的输入上成立。

### 3.2 FR-02：返回值两分支口径修订成立

实读确认：

- 现盘 `src/server/library/repair.js:77` 确有 `moves.push({ item, srcAbs, dstAbs })`；移动恢复分支可读 `m.item.sourceRelPath`，没有臆造字段。
- 现盘 `repair.js:70` 尚没有 `srcRelPath`；有效方案 r2:355 确实规定 `backups.push({ backupAbs, srcAbs, srcRelPath: item.sourceRelPath })`。临时执行器采用该完整 r2 主体，没有把尚未实施的改法说成已经落盘。
- r3:196—197 把移动分支的 restored/failed 都改为 `sourceRelPath`；r3:201—202 的备份分支读取 `b.srcRelPath`。两者与 r2:397 的源路径定义一致。

运行夹具先完整备份两项，再只在第二项正向 `renameSync(..., B/2.jpg)` 抛 `INJECT_SECOND_MOVE`；逆移 item1 的目标为 A/1.jpg，不会被同一个条件再次误伤。第一循环完成两次备份，第二循环 item1 已成功移动后 item2 才失败。原样输出：

```text
S1_SECOND_MOVE_FAIL {"result":{"applied":0,"reason":"INJECT_SECOND_MOVE","operations":[],"recovered":{"restored":["A/1.jpg"],"failed":[],"backups":2}},"calls":[["A/1.jpg","B/1.jpg"],["A/2.jpg","B/2.jpg"],["B/1.jpg","A/1.jpg"]],"sourceExists":true,"targetExists":false,"after":{"A/1.jpg":"FIRST","A/2.jpg":"SECOND"}}
S2_INVERSE_FAIL_BACKUP_SUCCEEDS {"result":{"applied":0,"reason":"INJECT_TX_FAILURE","operations":[],"recovered":{"restored":["A/2.jpg","A/1.jpg"],"failed":[{"relPath":"A/1.jpg","code":"ENOENT"}],"backups":2}},"after":{"A/1.jpg":"FIRST","A/2.jpg":"SECOND","B/1.jpg":"FIRST"},"records":[{"id":1,"artist_id":1,"rel_path":"A/1.jpg","present":1,"owned":1},{"id":2,"artist_id":1,"rel_path":"A/2.jpg","present":1,"owned":1}]}
S2_BOTH_RECOVERY_BRANCHES_FAIL {"result":{"applied":0,"reason":"INJECT_TX_FAILURE","operations":[],"recovered":{"restored":["A/2.jpg"],"failed":[{"relPath":"A/1.jpg","code":"ENOENT"},{"relPath":"A/1.jpg","code":"EACCES"}],"backups":2}},"after":{"A/2.jpg":"SECOND","B/1.jpg":"FIRST"},"records":[{"id":1,"artist_id":1,"rel_path":"A/1.jpg","present":1,"owned":1},{"id":2,"artist_id":1,"rel_path":"A/2.jpg","present":1,"owned":1}]}
S3_SUCCESS {"result":{"applied":2,"reason":"applied","operations":["B/1.jpg","B/2.jpg"]},"hasRecovered":false}
S4_NOT_APPROVED {"result":{"applied":0,"reason":"not_approved","operations":[]},"hasRecovered":false}
S5_DUPLICATE_TARGET {"result":{"applied":0,"reason":"duplicate_target","operations":[],"recovered":{"restored":[],"failed":[],"backups":0}},"after":{"A/1.jpg":"FIRST","A/2.jpg":"SECOND"},"backupDirExists":false}
```

额外用真实 SQLite UNIQUE 约束验证 r3:231 的注入路径：在相同 artist 下保留一条 `B/1.jpg` 的缺失文件记录（`present:0`、盘上无该文件），两个计划目标分别 B/1.jpg 和 B/2.jpg。目标文件检查与清单内重复预扫均能通过；移动后仓储更新才真实触发 UNIQUE。仅对 `B/1.jpg → A/1.jpg` 的逆移注入 ENOENT，随后备份恢复成功。不是用重复目标被预扫拒绝来冒充事务失败。

```text
S2_ACTUAL_SQLITE_UNIQUE {"result":{"applied":0,"reason":"UNIQUE constraint failed: local_file.artist_id, local_file.rel_path","operations":[],"recovered":{"restored":["A/2.jpg","A/1.jpg"],"failed":[{"relPath":"A/1.jpg","code":"ENOENT"}],"backups":2}},"sourcesPresent":[true,true],"target2Exists":false}
```

判定：

1. `S1_SECOND_MOVE_FAIL` 的 `recovered.restored` **恰为 `["A/1.jpg"]`**，`failed:[]`、`backups:2`；源存在、目标不存在，调用序列证明注入与逆移真正发生。断言不空转。
2. 逆移失败的 `failed.relPath` 为 A/1.jpg；再令备份恢复也失败时，两个分支仍都写 A/1.jpg，分别带 ENOENT/EACCES。没有混入 B/1.jpg。这一双故障仅用来确认两个失败分支字段，不把“已经如实报告恢复失败”冒称为全部恢复成功。
3. `S2_INVERSE_FAIL_BACKUP_SUCCEEDS` 及真实 UNIQUE 例中，同一源可以同时在 failed 与 restored 出现：前者是逆移动作失败，后者是随后从备份恢复成功。r2:397 明确定义 failed 记录“恢复动作抛错”，并未定义成最终仍未恢复集合，因此 N-07 不构成矛盾。
4. `S3_SUCCESS`、`S4_NOT_APPROVED` 的 `hasRecovered:false`；没有为对齐添加字段。重复目标返回空 recovered 的原有失败出口也保持。

**FR-02 技术改法收口。** r3:53 与 :231 的“L412 是否保留”冲突另列 R3-B04；修正文档边界即可，不应改掉这里已经通过的 sourceRelPath 口径。

### 3.3 FR-03：三处主替换正确，新增的字面断言尚不可通过

逐字对照了 r1:513、r2:60、r2:555 与 r3:246、252—253、259。第 4 步外层步名、依赖、文件落点、动作文字全部相同，仅最后一对括号内的验证载体改变。提取后比较 `prefixOutsideFinalParenthesesExact=true`。

原 r1:513 的末括号是：

```text
（含 VM 实跑未改写 `main.js` 的启动/持续断言）。
```

r3:246 的同一处改成：

```text
（静态组合根接线断言 + 受控 tick / 真实路由行为断言）。
```

r2:60 原行与 r3:252—253 新两行，原样列出：

```text
| §4 第 1—7 步、第 9 步 | **原样保留** | 施工顺序、依赖、候选重出与回审口径不变 |
→
| §4 第 1—3、5—7 步、第 9 步 | **原样保留** | 施工顺序、依赖、候选重出与回审口径不变；第 4 步单独替换 |
| §4 第 4 步括号（r1 L513） | **替换（仅括号）** | FR-03；按 R2-04 把「含 VM 实跑未改写 `main.js`」改为「静态组合根接线断言 + 受控 tick / 真实路由行为断言」 |
```

r2:555 末句与 r3:259 新句：

```text
§4 第 1—7 步与第 9 步原样保留。
→
§4 第 1—3、5—7 步与第 9 步原样保留；第 4 步按 R2-04 替换括号（去掉 VM 实跑，改为静态组合根接线断言 + 受控 tick / 真实路由行为断言）；第 8 步按上文替换。
```

将这两处按指定粒度应用于临时 r2 工作文本，前半段第 8 步的处置原串保持。检查输出值：

```text
prefixOutsideFinalParenthesesExact=true
oldKeepStepsSentenceRemaining=false
literalRequestedForSection03Present=false
```

主替换消除了 r1 第 4 步保留 VM 的指令，也将“第 1—7 步原样保留”收窄。有效验证载体按 r2:496 的 R2-04 统一解释：r1 中启动/接线回归的 VM 宿主写法（如 r1:281、285、355、357）由该载体替换决定覆盖，不能继续视为另一个有效执行入口。r2:28、307、323、496、590、615 的 VM 字样分别是事实、否定或旧取法引用；r3:248、253、259 等同样是替换说明，不是新建 VM harness 的执行命令。未经剔除历史/否定引用的全文件 grep，不能用于判断是否仍有有效 VM 指令。

B-07 处置定论（r2:442—452、504—553）保持：在档代码二审脚本/输出不改；旧缺陷断言不原样重跑；整改后应然断言迁入既有测试文件；没有借修改报告文字来宣称旧实现已经修复。本轮也没有运行那些旧缺陷脚本作为交付验证。

但 r3:278 **自己新增的可执行文本断言**要求 §0.3 含完整字面串 `第 4 步按 R2-04 替换括号`。§0.3 的指定替换串实际只含“第 4 步单独替换”和“按 R2-04 把…改为…”，检查为 false。§4 结尾虽有要求的整串，不能替代 §0.3 的检查。该断言不是空转，而是按本文字执行必红；一审 r3:173、182 将其仅记为低风险记录问题，不足以放行。本轮列 **R3-B05**，要求在进入编码前对齐真实替换串和断言。

**FR-03 判定：三处主修订成立；新增断言仍需整改，不能判全文收口。**

## 4. 自选反例结果

以下 X1—X6 均由本轮另行构造，没有复用一审给出的 E1/E2/E3 输入。X1 在“两项同一目标”上进一步带入已经存在的冲突后缀；X2 增加同目录占名者及边车；X3 是主图实际改名的边车撞名；X4 检查 `.txt` 的真实可达边界；X5/X6 分别检查普通同名边车与生成侧名撞上另一来源实文件的情形。另外独立重跑一审 N-01 和 P4 的适用边界，单独标明，不计入新增反例数。

| 标签 | 输入（不同内容均为真实临时文件） | 结果及判定 |
|---|---|---|
| **X1** | A 含 `123 p0 A-1.jpg=FIRST`、`123 p0 B-1.jpg=SECOND`；目标 New 空；`oldNames=['A','B']`，两项期望名同为 `123 p0 New-1.jpg`。 | 第二项变成 `New-1-1.jpg`。带 `{'New'}` 解析得 artist=`New-1-1`；再改 Next 返回 null。补跑真实 scanner 后该项进入 unattributed；再运行 rename 后它仍为旧名。**阻断 R3-B02**。不是丢字节的反例，是本实现自产命名不能再消费。 |
| **X2** | 目标 New 自身含 `123 p0 New.jpg=HELD`、`123 p0 Old.jpg=OLD`、`123 p0 Old.jpg.rot=90`，另有空 X；merge `['X','New']`。 | Old 主图改为 New-1.jpg，边车为 New-1.jpg.rot；HELD 主图不动，两内容保留。**通过**，证明 `isSelf` 不会一概跳掉真实改名项，也覆盖了改名目标被自身另一文件占用。 |
| **X3** | A 含 `123 p0 A.jpg=SOURCE-MAIN` 与其边车 `90`；目标 New 只有 `123 p0 New.jpg.rot=180`，没有该主图。 | 主图改为 New.jpg，来源边车被独立去重到 New.jpg-1.rot，New.jpg 实际配到旧目标 180；来源 90 成为孤立记录。**阻断 R3-B01**。保留所有字节仍不能算同步正确。 |
| **X4** | A 同时含 `123 p0 A.txt=OLD-TXT`、`123 p0 New.txt=NEW-TXT`、旧/新名 JPG 两图，执行目录改名。 | 两个 txt 保留原名、原内容；JPG 两图安全避让。**通过**。在有效 r2 命名稿中图片输出保留图片扩展名，txt 保留 `.txt`，所以这两类不可能恰好生成同一个完整文件名；不能制造一个实际不可达的 `.txt` 精确撞图分支。若文件实际以 `.jpg` 命名，现有规则按文件名识别，不能又按其内容自称 txt。 |
| **X5** | A、B 都含 `123 p0 New.jpg` 及同名 `.rot`，内容各异；目标 New 空。 | 第二组主图及边车一起进 `New-1.jpg(.rot)`，move 目标无重复、内容保留。**通过**；“两来源同边车名”本身不必然产生重复目标。 |
| **X6** | A 含 `123 p0 A.jpg=A-MAIN` 和其边车 90；B 含合法的非图片文件 `123 p0 New.jpg-1=B-METADATA` 与 `123 p0 New.jpg-1.rot=270`；New 已有孤立 `123 p0 New.jpg.rot=180`。 | A 的边车先被独立 dedupe 到 `New.jpg-1.rot`，B 的非图片项主名未占，第一遍又无条件接受该同名边车；两个 move 写 `New/123 p0 New.jpg-1.rot`，90 被 270 覆盖，仍返回 ok:true。**阻断 R3-B01**。这些文件都能被既有 readdir 接受；r3 对非图片项也设置 sidecar，不能在审核时临时假定它不存在。 |
| **N01 重跑** | A 含已标准名主图 `SOURCE-MAIN` 及边车 90；New 只有同名孤立边车 180。 | noop 分支直接搬入并覆盖 180，`contentMultisetPreserved:false`、`targetOrphanSurvives:false`。**阻断 R3-B01**。规则和调用前置没有“目标绝无孤立边车”保证，不能用“异常态”或新注释追认覆盖授权。 |
| **P4 边界重跑** | New 自身仍含 Old.jpg，需要改名，却传 `['New','New']`。 | 两次规划同一源，第二次移动 ENOENT，moveAll 把第一步退回，ok:false、内容保留。是 P4 构造的适用边界，不能扩展 P4 为任意输入的幂等证明；本例没有数据丢失，也未据此要求新增产品输入校验。 |

反例输出原文：

```text
N01_ORPHAN_OVERWRITE {"result":{"ok":true,"moved":2,"target":"New","isTargetSource":true,"conflicts":[]},"moves":[["A/123 p0 New.jpg","New/123 p0 New.jpg"],["A/123 p0 New.jpg.rot","New/123 p0 New.jpg.rot"]],"after":{"New/123 p0 New.jpg":"SOURCE-MAIN","New/123 p0 New.jpg.rot":"90"},"contentMultisetPreserved":false,"targetOrphanSurvives":false}
X1_COLLISION_SUFFIX_COLLIDES {"result":{"ok":true,"moved":2,"target":"New","isTargetSource":true,"conflicts":[]},"moves":[["A/123 p0 A-1.jpg","New/123 p0 New-1.jpg"],["A/123 p0 B-1.jpg","New/123 p0 New-1-1.jpg"]],"after":{"New/123 p0 New-1-1.jpg":"SECOND","New/123 p0 New-1.jpg":"FIRST"},"contentMultisetPreserved":true,"parsed":[{"name":"123 p0 New-1-1.jpg","work":"123","page":0,"artist":"New-1-1","collision":"","ext":"jpg","stem":"123 p0 New-1-1","next":null},{"name":"123 p0 New-1.jpg","work":"123","page":0,"artist":"New","collision":"-1","ext":"jpg","stem":"123 p0 New-1","next":"123 p0 Next-1.jpg"}],"unattributed":["123 p0 New-1-1.jpg"]}
X2_SELF_RENAME_OCCUPIED {"result":{"ok":true,"moved":2,"target":"New","isTargetSource":true,"conflicts":[]},"moves":[["New/123 p0 Old.jpg","New/123 p0 New-1.jpg"],["New/123 p0 Old.jpg.rot","New/123 p0 New-1.jpg.rot"]],"after":{"New/123 p0 New-1.jpg":"OLD","New/123 p0 New-1.jpg.rot":"90","New/123 p0 New.jpg":"HELD"},"contentMultisetPreserved":true}
X3_RENAMED_SIDECAR_COLLISION {"result":{"ok":true,"moved":2,"target":"New","isTargetSource":true,"conflicts":[]},"moves":[["A/123 p0 A.jpg","New/123 p0 New.jpg"],["A/123 p0 A.jpg.rot","New/123 p0 New.jpg-1.rot"]],"after":{"New/123 p0 New.jpg":"SOURCE-MAIN","New/123 p0 New.jpg-1.rot":"90","New/123 p0 New.jpg.rot":"180"},"contentMultisetPreserved":true,"pairedSidecar":"180","mispairedSidecar":true}
X4_TEXT_AND_IMAGE {"result":{"ok":true,"renamed":true,"files":4,"from":"A","to":"New"},"moves":[["A/123 p0 A.jpg","New/123 p0 New-1.jpg"],["A/123 p0 A.txt","New/123 p0 A.txt"],["A/123 p0 New.jpg","New/123 p0 New.jpg"],["A/123 p0 New.txt","New/123 p0 New.txt"]],"after":{"New/123 p0 A.txt":"OLD-TXT","New/123 p0 New-1.jpg":"OLD-JPG","New/123 p0 New.jpg":"NEW-JPG","New/123 p0 New.txt":"NEW-TXT"},"contentMultisetPreserved":true,"txtParse":null,"txtReplace":null}
X5_TWO_SOURCES_SAME_SIDECAR {"result":{"ok":true,"moved":4,"target":"New","isTargetSource":true,"conflicts":[]},"moves":[["A/123 p0 New.jpg","New/123 p0 New.jpg"],["A/123 p0 New.jpg.rot","New/123 p0 New.jpg.rot"],["B/123 p0 New.jpg","New/123 p0 New-1.jpg"],["B/123 p0 New.jpg.rot","New/123 p0 New-1.jpg.rot"]],"after":{"New/123 p0 New-1.jpg":"B-MAIN","New/123 p0 New-1.jpg.rot":"180","New/123 p0 New.jpg":"A-MAIN","New/123 p0 New.jpg.rot":"90"},"contentMultisetPreserved":true,"duplicateMoveDestinations":[]}
X6_TWO_MOVES_SAME_ROT_DEST {"result":{"ok":true,"moved":4,"target":"New","isTargetSource":true,"conflicts":[]},"moves":[["A/123 p0 A.jpg","New/123 p0 New.jpg"],["A/123 p0 A.jpg.rot","New/123 p0 New.jpg-1.rot"],["B/123 p0 New.jpg-1","New/123 p0 New.jpg-1"],["B/123 p0 New.jpg-1.rot","New/123 p0 New.jpg-1.rot"]],"after":{"New/123 p0 New.jpg":"A-MAIN","New/123 p0 New.jpg-1":"B-METADATA","New/123 p0 New.jpg-1.rot":"270","New/123 p0 New.jpg.rot":"180"},"contentMultisetPreserved":false,"duplicateMoveDestinations":["New/123 p0 New.jpg-1.rot"]}
X1_REAL_SCAN_AND_SECOND_RENAME {"first":{"ok":true,"moved":2,"target":"New","isTargetSource":true,"conflicts":[]},"scan":{"reason":"ok","frozen":false,"added":[],"removedFolders":[],"unattributed":["New/123 p0 New-1-1.jpg"],"updated":["New/123 p0 New-1.jpg"]},"second":{"ok":true,"renamed":true,"files":2,"from":"New","to":"Next"},"names":["123 p0 New-1-1.jpg","123 p0 Next-1.jpg"],"records":[{"id":1,"artist_id":1,"rel_path":"Next/123 p0 Next-1.jpg","present":1,"owned":1},{"id":2,"artist_id":1,"rel_path":"Next/123 p0 New-1-1.jpg","present":1,"owned":1}]}
P4_DIRTY_DUPLICATE_SELF {"result":{"ok":false,"moved":0,"error":"ENOENT: no such file or directory, rename 'D:\\tmp\\m02-second-r3-cu7okpe6\\p4-boundary-gvvj5D\\library\\New\\123 p0 Old.jpg' -> 'D:\\tmp\\m02-second-r3-cu7okpe6\\p4-boundary-gvvj5D\\library\\New\\123 p0 New-1.jpg'"},"moves":[["New/123 p0 Old.jpg","New/123 p0 New.jpg"],["New/123 p0 Old.jpg","New/123 p0 New-1.jpg"],["New/123 p0 New.jpg","New/123 p0 Old.jpg"]],"after":{"New/123 p0 Old.jpg":"OLD"},"contentMultisetPreserved":true}
```

X1 的 scanner 补跑使用既有 `scanner.js`，仅按 r2:208 将调用改为 `parseImageName(name, new Set([folder.rel_path]))` 并重定位 naming import；其 `scanFolderFiles` 判据 `parsed.artist === folder.rel_path`（现盘 `scanner.js:29—32`，r2:208 明令不改）保持。没有注入 unattributed 结果，没有引入新归属规则。它验证的是保留的文件识别语义；未把这个临时 scanner 声称为 B-04 全部拆分后的实现。

这些输入正落在代码二审 `code-second-review-m02-r1.md:1203—1210` 要求的“生成结果可以再次正确识别与替换”及原件 GM-006/007/063/293 范围。GM_F02.json:1 的 GM-007 要求同步配套旋转记录、其他文件不动，没有授权丢弃孤立记录。N01/X6 的覆盖不能通过“给孤立边车按失效处理加注释”解决；X3 也不能只断言“没有覆盖”，还必须验证实际配对内容。

## 5. 一审七项非阻断的重判

| 一审项 | 本轮重判 | 独立依据及处理 |
|---|---|---|
| **N-01** 目标孤立 `.rot` 被覆盖（一审 r3:181） | **改判阻断 → R3-B01** | 本轮 `N01_ORPHAN_OVERWRITE` 与 X6 均实际丢失一份输入内容，返回仍 ok:true。缺少“孤立边车不存在”的上层保证；“覆盖后重新配对”也不等于允许覆盖其它文件。不得用注释/用例声明取代根因修正。 |
| **N-02** 文本断言与替换串不一致（一审 r3:182） | **改判阻断 → R3-B05** | 本轮逐字字符串检查 `literalRequestedForSection03Present=false`。它是方案明确要求执行的断言，不能一边要求执行，一边以记录瑕疵带过；按字面运行会失败。不是 §5 定义的审核记录指针或报告哈希勘误。 |
| **N-03** 外层 `if(taken.has)` 多余（一审 r3:183） | **改判阻断 → R3-B03** | 本轮 `N03_PREDICATE_TRACE` 证明撞名时同名判定重复；去重函数对未占名已保证原样返回，外层门没有独立职责。第 2—5 项与功能并列，不能因行为相同或基线已存在而把其列为 PASS 后顺手处理。 |
| **N-04** noop Set 可折进 items（一审 r3:184） | **维持非阻断** | r3:89—106、112—126：taken、noop 各存不同事实，items 没有同时存一份 noop 位。P2 证明仅看相对名是否相同/是否已占用不能替代该分类。合并存储可选，本轮不要求改结构。 |
| **N-05** L398—413 保留与 L412 更新相反（一审 r3:185） | **改判阻断 → R3-B04** | 直接对照 r3:53 和 :231；同一断言一处要求逐字不动、另一处要求改变检查口径。r2:412 是实际测试内容，r3 的覆盖决定也属于方案内容；不是可降为记录层的审核结论指针。 |
| **N-06** `['New','New']` 的适用边界（一审 r3:186） | **维持非阻断，限于已声明的稳定夹具** | 本轮 P4 通过，dirty-self 对照失败且回退。现有长度前置确能通过；正常 P4 第二次确实规划了两次并得到零移动。它验证稳定目标重规划，不能宣传成同一原始来源列表可重放。不得为该合成测试另加不同目录数等产品校验。 |
| **N-07** 同一源同时在 restored 和 failed（一审 r3:187） | **维持非阻断** | r2:397 定义 failed 为失败动作记录；本轮逆移失败/备份成功输出与真实 UNIQUE 输出都真实产生该组合。二者不是互斥的最终状态集合，字段语义没有改变，不需新加恢复状态字段。 |

结论：一审新增七项中，**N-01/N-02/N-03/N-05 共四项被降级，须改判阻断**；N-04/N-06/N-07 的非阻断属性保留。R3-B02 是本轮另行发现的有效命名闭环缺陷，不是机械翻转一审结论。

## 6. 最小 delta 边界核对

r3 是独立 delta 文件，并未把“保留段”全文内嵌成第二份正文。因此本轮采用两层核对：逐字读取 r2 指定原段并定位 r3 的保留/替换指令；在 `%TEMP%` 的工作文本应用 r3 明确点名替换，检查这些原段是否仍逐字存在。以下片段哈希只用于复核逐字比较，取 r2 指定闭区间、UTF-8、LF、末尾 LF；不把 r3 的主题索引当作等长原文副本来伪造 diff。

| r2 section | Lines | Inherited exact | Slice SHA256 |
|---|---|---|---|
| B02 | 141-223 | true | `D73C5F37D83A49906B12E853BB98A82479B833E63295887D8C1A696A39AE6455` |
| B03 | 224-260 | true | `959F030203B6944C453A45430F34B4013FE8BE28A0CF187175937CFD30705D1E` |
| B04 | 262-324 | true | `8604D455DC906774F1AC76790260EDFCF0E6F1B67D58AF50FBD6D4142C41AB97` |
| B06 | 415-440 | true | `92A3DE809A6BE95BCD967F0F0C93CFDA56540B0C50CA4E42920588003C29666C` |
| seams | 456-472 | true | `72C1676492CCB14D4781EADBC0A0DECB2D35A6E2A7A5F7D388BB2F898BDCC9FC` |
| choices | 476-499 | true | `C8D09923CA0A8B824F3B1E2C5D280CA07A88885C642A0452673AE98AB1973C98` |
| not-change-nine | 559-571 | true | `8FF47D6CB92993C2F13CFBC83E359EF630C1C9BF0CD0FAECC835BA2F241DB918` |

| 保留范围 | r3 对应声明 | 逐段核对及语义结论 |
|---|---|---|
| B-02，r2:141—223 | r3:50、303 | 未将 `COLLISION` / `resolveArtistToken` / `knownArtistNames` / parse/replace 及其断言正文改成另一份；实际仍继承原段。**字面保留成立，但这份原段无法处理 X1 的二次冲突结果，不能继续以旧“已收口”替代验证。** |
| B-03，r2:224—260 | r3:51、304 | owner 三态、失败返回、有界重试、三类推演、回归断言均未被 r3 改写。其实际调用仍使用既有 `repo.findFolderByRelPath`，没有新增身份域反向 import。 |
| B-04，r2:262—324 | r3:52、305、248、279 | 未改 `syncFolders`/`scanFiles`/`scan`、无默认 scheduleRecurring、main 唯一定时器、stop 生命周期、1000ms 非阈值、受控 tick、§11 更新行。r3 的 FR-03 对 :323 是载体引用，未复制/改写装配代码。 |
| B-06，r2:415—440 | r3:54、306 | pending(artistId)、Map/闭包、三处调用点、回归断言逐字继承；没有复活无参兼容返回。 |
| §2，r2:456—472 | r3:56、307 | S1—S6 的调用方向和三条纪律未变；没有新增接缝行。isSelf 是同一 renamer 内的几何参数，不是跳域接缝。 |
| §3 A/B/C 与 R2-01—R2-06，r2:476—499 | r3:57、285、308—310、317 | 原段在继承文本中确实未改。A/B/C 没有被新算法触及；**R2-06 的保留取法与新增 R3-01 不同，字面不改同时造成有效算法双口径，R3-B04。** |
| §5 九条及追加声明，r2:559—571 | r3:59、312—315 | 九条和追加声明未被本轮重写。原段“产品8+测试6”的历史计数与明列7个测试的问题并未由 r3 改字，但 r3:324 及 r2:595 已明确实际15个文件；本轮按逐项路径判断，不把旧标题数字当工程验收阈值。 |

**R2-06 与 R3-01 的具体冲突（R3-B04）：**

- r2:498 保留的取法是 `to === e.name` 即“不进入 taken.has(to)/dedupeName”，仅 `to !== e.name` 才去重；适用范围没有限制为目标目录自身。
- r3:103—108 新取法是在同样 `to===e.name` 下，还要区分 isSelf 和 taken；非自身且 taken 已占名时不标 noop，第二遍必须 dedupe。
- 对本轮 P2 的真实输入，旧 R2-06 指向不去重，新 R3-01 指向去重；前者覆盖、后者保留目标。该差异是 FR-01 修法的核心，不能同时声称“R2-06 取法不改选、逐字保留”且“R3 是独立新增选择”。r3:310、317 的保留声明改变了其有效语义范围，又没显式失效旧取法，违反第 5 项。

对照表本身的主题文字不自动构成第二份业务规则；本轮没有把每次主题引用或报告解释都机械算作“重复表示”。这里阻断的是**同一输入对应两份相反且均声明有效的取法**，以及 r3:53 / :231 对 L412 的相反改动命令。应由下一版 delta 精确登记谁被覆盖，让既有历史原件仍可追溯；不能靠执行席自行挑一条。

另，r3:261 声称 r2 §6（L575—598）“全部逐字不动”，而 r3:60 又声明替换整个 §6、r3:321—332 给出新预期变化。这处可在 R3-B04 的覆盖范围对齐时一并收窄为“B-07 验证载体口径不变”，避免再把“某个口径不变”写成“整段正文不变”。没有据此增加另一套产品修法或单独计一项阻断。

## 7. `[选择]` 与边界核查

### 7.1 三项选择的授权性质

本轮实读原件 `02_现行规则原件_已修正/GM_F02.json:1` 的 GM-006/007/008/063/079/080/252/289/291/292/293，以及 `G_CURRENT_EFFECTIVE_CLEAN.json:1` 数组 [496] 的 G-CAND-518。另实读 `fill.json:1381` notes[3] 的全部十二项路线、`:1391` notes[13] 三条裁定；没有沿用一审 r3:203 的“未回读 notes[3]”作为依据。

| 选择 | 是否原件未规定的实现方式 | 是否把选择升为规则验收 | 与其它已定选择的关系 |
|---|---|---|---|
| **R3-01**，r3:289 | 两遍扫描、isSelf 参数、noop 局部存储均是实现方式；原件没有指定这些数据结构或循环次数。 | r3:3、285 明示选择不作通过条件，断言主要看内容保留和命名结果，没有要求必须用两遍。此点成立。 | 与 A/B/C、C1—C12、D1—D3 无直接冲突；但与其声称仍有效的 R2-06 取法冲突，须按 R3-B04 明确替换关系，不能写成“全部不改选”。 |
| **R3-02**，r3:290 | 原件只要求同步配套旋转记录，未指定无变化项如何计划移动。 | “最终边车应与主图配对”来自原件；不允许把“边车也独立 dedupe”的具体选择当作原件保证。r3:124 及本轮 X3 实际不满足其宣称的结果。 | 不改身份选择与运行形态。问题在所选实现不满足 GM-007，必须按 R3-B01 改法，而非把现有覆盖行为新登记成用户同意的选择。 |
| **R3-03**，r3:291 | 源相对路径字段口径、restored/failed 数组是返回契约选择；G-CAND-518 未指定字段名。 | 对已选择返回契约做内容断言是可验证化，不是新增业务门槛；成功/未批准不加 recovered 已实跑成立。 | R2-03 形状不变，A/B/C、C1—C12、D1—D3 均不涉及这两个数组；没有冲突。 |

`construction-plan.md:650—677` 的 C1—C12 和 D1—D3 已逐行读对；`r1:38`、`r2:478、563` 的 A/B/C 与 `identity/binding.js`、`identity/names.js` 的载体没有成为本轮新增改动目标，二文件均在 §1.2 实盘零改动表中。没有以 r3 的声明替代本轮文件比对。

### 7.2 文件、执行器、依赖及网络边界

| 核查项 | 结果及依据 |
|---|---|
| 新增产品/测试文件 | r3:323—329 指定 0 新增/0 删除，仍在既有文件落笔；本轮实际候选60项零差异。本报告与 `%TEMP%` 复刻程序不是产品候选文件。 |
| 新执行器、旁路、兼容层、后置迁移 | 新改法只落既有 `filePlan` / merge 循环、repair catch 和既有测试；r2:419—438 的删除无参兼容取法未被恢复。未见 r3 新建执行器或迁移计划。R3-B01/02 必须仍在这些既有职责内修，不能新增补偿/清洗流程。 |
| `identity → library` import | 本轮 grep `src/server/identity` 没有命中，组合根 `main.js:7` 有正常 library import。r1:319—340、r2:462—470 的回调注入方向未被 r3 改动。不存在把运行时回调误记为静态反向 import 的情况。 |
| `fs.watch` / `watchFile` | 对 `src/server/identity`、`src/server/library`、`main.js` 检索无实际调用命中；r2:472、r3:314 保持禁止。本方案的 timer 是 r2 已有组合根取法，不是本轮新增监听器。 |
| 绑定入口/界面触网 | r3:314 保持两处入口和界面只读裁定；新增代码形态没有 UI 和网络调用。原件裁定 notes[13] 已回读，未将命名/恢复整改扩展成新的入口或抓取触发器。 |
| 完整批次覆盖 | 本轮两个阶段三校验均通过，B03仍196条且当前状态为未实现。没有据方案审查或132个基线测试把任何 seq 改成已实现，也没有把 M4 的 seq497 全流程收进 M2。repair 检查限于现有执行器已暴露的安全义务。 |

### 7.3 §4 预期候选变化是否与改法一致

就 r3 已写出的自身改法核对，r3:325—328 的四个相对 r2 变化路径与 §1 对应：FR-01 是 `renamer.js` / `renamer.test.js`；FR-02 是 `repair.js` / `library/routes.test.js`；FR-03 只收敛方案中的验证文字，既有 `scanner.test.js` 载体已由 r2:323、538、590 规划。没有把修 `filePlan` 说成只改 scanner，或将恢复口径错列到路由产品逻辑。

r3:324 的总集合仍为8个产品文件+7个测试文件，和 r2:578—595 逐项路径相同；`removal.test.js` 仍只同步一处 pending(a)，`construction-plan.md:692` 行更新按 r2:309—313 单独登记为内容层。该记录文件不在60项产品候选中，不因此伪造第61项。

但下一版为解决本轮 R3-B02，需要明确列出 `naming.js` 与既有命名测试相对 r2 的必要增量，不能继续照抄“只有四个文件内容变”而暗改保留的 B-02。这仍可保持既有文件集合，无需新文件。r3:330—331 的“SHA集合/应然断言成立”是后续期望，本轮反例证明当前方案并未实现该期望。

## 8. 五项表态

判据 = 项目最高要求（五项原文照抄，缺一不可）：

1. 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. 模块化：依赖单向，职责分层，领域可脱离 UI 测试。
3. 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

五项同时成立才 PASS；不以「功能对」换「结构烂」，也不以「结构好」补「功能缺」。

| 项 | 本轮表态 | 证据 |
|---|---|---|
| 1 | **不成立** | 原P1—P4及FR-02虽通过，N01/X6仍丢失输入内容；X3边车错配；X1自产名扫描/再次改名不闭合；r3:278文本断言按字面不能通过。详见 R3-B01、02、05 与本轮输出。覆盖表未丢seq不能代替功能通过。 |
| 2 | **方案组织基本成立** | 依赖与文件职责保持；本轮已用真实FS、内存SQLite脱离UI运行。r3没有新增域间反向import。失败并非因必须增设新的服务层，修法可以留在既有命名/规划/恢复职责。依据§1.3、§3.2、§7.2。 |
| 3 | **尚不满足单一有效权威** | 未发现r3新建旁路/兼容层/后置迁移；但有效方案同时保留旧R2-06和相反的新R3-01取法，下一编码席没有单一可执行决定。须按R3-B04显式失效旧取法，不能让执行方自行选一份。 |
| 4 | **不成立** | r3:115重复命名函数的冲突判定，r3:98—99重复命名函数已经负责的可解析性门；本轮has调用跟踪及r2:196—197给出直接证据，R3-B03要求删除重复职责。没有为修复这些问题要求新输入校验、默认回退或无调用方公开面。 |
| 5 | **不成立** | R2-06/R3-01同一输入两套取法；r3:53/:231对L412两条相反指令；r3:278与:252—253的验证字符串不一致。noop和taken本身不构成重复表示，N-04不阻断。见R3-B04、05及§5—§6。 |

总判定为 **SECOND_REVIEW_FAIL**。本报告没有以任何单项“功能已对”免除结构要求，也没有用分层/文件数正确掩盖剩余数据问题。

## 9. 本轮审核范围声明

### 9.1 已核与运行边界

- 待审 r3 全文；r2 的完整覆盖表、B-01—B-07、接缝、选择、反转表、不改清单、预期变化和五项表态；r1 的继承改法及施工/验证顺序；两份一审报告对应意见及 r3 七项非阻断；代码二审 §7 原始七项缺陷与其修法边界。没有把旧报告的输出称为本轮运行输出。
- 本轮点名的全部保留段均逐字对回 r2 原文并核对有效语义；construction-plan 的 §10/§10.1/§11，GM_F02 指定原件和 G-CAND-518，以及 fill notes[3]/notes[13] 已回读。没有重开 Locked 决定或把未决事项宣布锁定。
- 实读 `renamer.js`、`naming.js`、`repair.js` 全文，scanner 的识别/扫描代码、路由装配和真实 repair handler、相关 repository 与事务实现；候选树全部60项重新实算。没有主动遍历无关历史工程。
- 原P1/P2/P3/P4、N01、P4边界及新增X1—X6均本轮自跑；恢复第一循环全成功/第二次移动失败、逆移失败/备份恢复成功、两个恢复分支均失败、真实SQLite UNIQUE、成功/未批准/重复目标出口均已自跑。输出在本报告内，不要求读者依赖一审结论或临时文件才能看到证据。
- 全量基线使用 `npm.cmd test`，等同 package.json 的 `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"`。直接输入 npm 最初命中 npm.ps1，受本机 PowerShell 执行策略拒绝，没有运行测试；随后正常使用 npm.cmd 成功，未改执行策略。实际成功运行的末尾原文如下。

```text
ℹ tests 132
ℹ suites 0
ℹ pass 132
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1876.6246
NPM_CMD_TEST_EXIT=0
```

探针完成后的三校验原文：

```text
VERIFY_BATCH_PLAN_EXIT=0
PASS V1–V7
VERIFY_SCHEDULE_EXIT=0
PASS SCHEDULE（55 项 / 1120 条）
VERIFY_BATCH_TABLE_EXIT=0
统计：未实现 196
PASS BATCH-TABLE B03
```

原候选132/132通过仅证明当前未整改候选的已有测试基线；临时复刻运行证明的是本轮所提改法在列明输入上的结果。两类证据不互相冒充。未运行未来尚未落盘的完整整改产品、未声称B03全部196条功能已完成，也未对M4完整人工审核流程作通过结论。

### 9.2 只读效力与交付

仓库唯一新增产出为 `artifacts/B03/remediation-plan-m02-second-review-r3.md`，独占创建、不覆盖既有报告，编码为UTF-8无BOM、LF。没有修改 src、tests、fill判定、rule-table、任何绑定文档或候选树；报告写入前的复算仍为10/10及60/60全等。临时脚本、临时图库和内存数据库仅服务本轮验证，没有使用生产实例、数据库、Cookie、Token或账号凭据。

未读取 `.codebuddy-accounts` 历史会话、`pre-redo-2026-11-03` tag、旧工程或旧补丁链；未进入plan模式、未创建子代理、未启动另一GPT会话；未执行任何整改。采用 stop-that-shit 的只读review建议，不声称存在已启用的机器拦截。

本结论仅绑定§1版本。须先在新方案中完成R3-B01—R3-B05的具体修订，再按完整候选重新走一审和独立二审；不得在本FAIL方案上以“非阻断顺手处理”启动编码。历史一审、二审和方案原件继续保留，本报告不修改其在档字节或结论。
