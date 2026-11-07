# B03 整改施工后独立代码二审 r2

判据 = 项目最高要求（五项原文照抄）：

1. 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. 模块化：依赖单向，职责分层，领域可脱离 UI 测试。
3. 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

五项同时成立才 PASS；不以「功能对」换「结构烂」，也不以「结构好」补「功能缺」。

审核日期：2026-11-05。角色：本次独立只读二审，未参与实现或集成，未创建子代理、未启动其他 GPT 会话。先完成哈希绑定、自跑命令、全文代码审读、原件和有效方案核对，再编写本报告。行号按当前候选的 LF 分行计。唯一新增文件为本报告；未修改产品代码、测试、方案、既有报告、规则账或工具。

## 1. 候选绑定（41 项逐项表）

工作目录：`D:/program files/tools/codeg-YDP/`。开工先用 PowerShell Get-FileHash 实算点名文件，再用 Python hashlib 逐项读取候选实盘，严格 UTF-8 解码并检查 BOM/CR。候选清单：**4132 B / SHA256 AF1F00FE67971BF61F5124F7CEA14D4195D250863429C7870447A49936CBF980**，与派单全值一致；41 项全部 size/hash 一致，src/tests 额外文件 0、漏登 0。清单本身无 BOM、无 CR，40 个 LF、末行无 LF，共 41 项。

下表全部为本席实算全值；每行同时核对字节数和 SHA256，严格 UTF-8 可解码，BOM=0、CR=0，有换行均为 LF。

| # | 路径 | 实算字节 | 实算 SHA256 | 核验 |
|---:|---|---:|---|---|
| 1 | `package-lock.json` | 51869 | `DE959F742DFE8E64AC0E20C9447CE426FF077F5AB48FF643CA96F4ABBD2BC186` | MATCH；BOM=0、CR=0 |
| 2 | `package.json` | 860 | `A50B8A67A181628902F545510CEFF10DF8EDEEA9669E60279A0B0A84D001B7E7` | MATCH；BOM=0、CR=0 |
| 3 | `playwright.config.js` | 533 | `C0F3E9C70C1A0499980BB7DEE7FDB036EFB50AC9221DC98D0F275D81DA6818B6` | MATCH；BOM=0、CR=0 |
| 4 | `src/server/artist-panel/query.js` | 1542 | `2E01CF92A3B5398199E1F249C65D578850B9EAED801CD2D8DB6D419FBC74C68B` | MATCH；BOM=0、CR=0 |
| 5 | `src/server/config.js` | 1210 | `F146BF1F8E0C2220A9D9A8B2F7BC38AB883506FA7AC5BB70B7D41286DA83880C` | MATCH；BOM=0、CR=0 |
| 6 | `src/server/db.js` | 1973 | `4B103D28EB1E3BEF2A688E61AF7BBABB1A385F856CF9120D54314FF3072192CB` | MATCH；BOM=0、CR=0 |
| 7 | `src/server/db/migrations/001_identity.sql` | 3093 | `32DA7085E0F9E682436AF3CD45629623F31FE9771D3965E57AA690EFB1DFAF76` | MATCH；BOM=0、CR=0 |
| 8 | `src/server/db/migrations/002_attribution.sql` | 543 | `A8E88FD562899EBF3F9918AF358B34503D5C1011E975776DA456CE17061963F7` | MATCH；BOM=0、CR=0 |
| 9 | `src/server/db/migrations/003_account_health.sql` | 397 | `AC3D06FEBF0E49DA1450FA22C7B483FB42DC29919AE5E80F6C47484D7E49E598` | MATCH；BOM=0、CR=0 |
| 10 | `src/server/db/migrations/004_library.sql` | 446 | `5AFE19BC7B080BBCB4E83695A19293996C789CA624F32C858EE199B936816832` | MATCH；BOM=0、CR=0 |
| 11 | `src/server/errors.js` | 334 | `5887E938FAFC04DCD387ADFFD1A89897F47094CDDA078990B2D6710A9282F247` | MATCH；BOM=0、CR=0 |
| 12 | `src/server/http.js` | 3931 | `DCC870EE65BEB90DB6F287B0C3B3700122754F02788E8948B06661DEFD6DBEFF` | MATCH；BOM=0、CR=0 |
| 13 | `src/server/identity/account-guard.js` | 812 | `7460FBA035E302A9B5A4C68BB348FA60CDD8B84DD3A267AE28F3D851AC69F7A0` | MATCH；BOM=0、CR=0 |
| 14 | `src/server/identity/binding.js` | 13396 | `907862970D9250EAF6C4C924E785A49995A54F6143735F0E20621AC63AA51E6E` | MATCH；BOM=0、CR=0 |
| 15 | `src/server/identity/conflicts.js` | 925 | `D8B71DB0126927FDAE086B4B6249409BB7A5E3428CE69EFFA799408571DF1C1E` | MATCH；BOM=0、CR=0 |
| 16 | `src/server/identity/names.js` | 4268 | `06ED59667D8369E51A1702C2765E83CFEACC4BEAA7EBC65D39A183BD403989EE` | MATCH；BOM=0、CR=0 |
| 17 | `src/server/identity/repository.js` | 12470 | `B230EBBE27377347A3B87E45E779698CB688AE0376BBB163B78858E21B822A6C` | MATCH；BOM=0、CR=0 |
| 18 | `src/server/identity/routes.js` | 2070 | `5450CEDBBFF60320FA78831E80409338E22333583F63BC10676F6F4BFA23A65E` | MATCH；BOM=0、CR=0 |
| 19 | `src/server/main.js` | 791 | `B5D1A2DA7E05E2AC0FADF5B687540372C1A20A995419F6B04BAF9FEAF6235ECB` | MATCH；BOM=0、CR=0 |
| 20 | `src/web/App.vue` | 526 | `A567C4AF5699E6A529057B5802CA1F1EE96B1B09DF37EE6E4560D66B2898FD89` | MATCH；BOM=0、CR=0 |
| 21 | `src/web/index.html` | 304 | `561377EA9EE5297A1A428311282D7B7C1C9A381D5CFAFD29BE47D7C8DFA1335E` | MATCH；BOM=0、CR=0 |
| 22 | `src/web/main.js` | 259 | `FC951CD55AB60C1B0E782FE5FCE52F2D4CA6809BC5E21EDD97BAB38E4CEC3928` | MATCH；BOM=0、CR=0 |
| 23 | `src/web/shell/AppBar.vue` | 297 | `93ED7E191EB160F367327A0E728FDF762EF9EACD85C68B0AF3ED8A927FD18F74` | MATCH；BOM=0、CR=0 |
| 24 | `src/web/shell/store.js` | 245 | `B000C0042900FCE82C7BF1E8C8613B27AD8C189F622D5CA8B1960CF5D03F1366` | MATCH；BOM=0、CR=0 |
| 25 | `src/web/shell/theme.js` | 588 | `A4B2BED37BB4E8AA90B25BDE09C3467A34F5F610268D7949FAC6D8A223EED416` | MATCH；BOM=0、CR=0 |
| 26 | `src/web/shell/tokens.json` | 368 | `8455E8B7D542657848FE7AF05AEBDAAE460A50520E15A80C719A319910D9D409` | MATCH；BOM=0、CR=0 |
| 27 | `tests/e2e/smoke.spec.js` | 520 | `DCEBD4C6B69A5FB011E8E392389F36E71AC208E284E734E2164B319635B97819` | MATCH；BOM=0、CR=0 |
| 28 | `tests/integration/identity/_fixture.js` | 3916 | `70E6F24487EFA7BBD0CE1D701FCE874FFF669A721FC3A82530816AF1D83205F6` | MATCH；BOM=0、CR=0 |
| 29 | `tests/integration/identity/binding.test.js` | 11239 | `4CD853ACD86ED7BFA788E6251C09B70781F80CAB198B6EF1A8B54B023AF6F7A2` | MATCH；BOM=0、CR=0 |
| 30 | `tests/integration/identity/conflicts.test.js` | 6777 | `1D2FB7BED6BE64606EA93FA3AAD78A9E9AA82A823825E03B390C2A7F389D7620` | MATCH；BOM=0、CR=0 |
| 31 | `tests/integration/identity/names.test.js` | 9192 | `A03EC463C0C9C668A0483F89130CD33AAA0EFA937CE2E18E5440F9F13FD9EC96` | MATCH；BOM=0、CR=0 |
| 32 | `tests/integration/identity/repository.test.js` | 11967 | `8EB60C1608A2BDF558C333C7A0474F7A91CED78844FD365DDE5AE806AE2DA88C` | MATCH；BOM=0、CR=0 |
| 33 | `tests/integration/identity/routes.test.js` | 10682 | `EA2D3C20271375859DA39158489328152C9899727E1356BF3BC57E9320D86AEE` | MATCH；BOM=0、CR=0 |
| 34 | `tests/integration/identity/schema-negative.test.js` | 6885 | `86A099E643712B44A73F776C72B42F3EFF478E29AC57C2D04E7B358556A931D7` | MATCH；BOM=0、CR=0 |
| 35 | `tests/integration/identity/transaction.test.js` | 5208 | `B870F24E1F4A73B7CC4A7243CCDC8CA31A7F9352C0300A6C2A8D11FC9E6014DA` | MATCH；BOM=0、CR=0 |
| 36 | `tests/integration/server/db.test.js` | 2722 | `9E3F5BD7F827EFAEDB3BE9A04D77EF69AD4CBADF0ABCF3A0767DA2C130ADD171` | MATCH；BOM=0、CR=0 |
| 37 | `tests/integration/server/http.test.js` | 4124 | `BD94BA2FE821CBD6132F2CA7D24651C50AAF1D63CB4B185957E80B70580B85D8` | MATCH；BOM=0、CR=0 |
| 38 | `tests/unit/identity/import-graph.test.js` | 2961 | `C58207F23A58704902173917B0D0388CFB98CE654BCF13F0A923F78B1CDE5FEC` | MATCH；BOM=0、CR=0 |
| 39 | `tests/unit/identity/names.test.js` | 1078 | `08FC3BCBB74FEA88361D683B5E87E3C56A8AC0586F32D0A506D60E8BA59419A1` | MATCH；BOM=0、CR=0 |
| 40 | `tests/unit/server/config.test.js` | 2482 | `36C7AD2884C3A2592A9346423EDFFFDB009482490038D4FA399F41D363F146A1` | MATCH；BOM=0、CR=0 |
| 41 | `vite.config.js` | 219 | `23A0BE3CAE25DB50424AFE0020B85C4FEC92542A3F0740BFFF56670A6F628BB0` | MATCH；BOM=0、CR=0 |

派单中只给缩写的方案与报告，已按在档完整 SHA256 核对。完整绑定值见附录 D；关键点名文件如下：

| 对象 | 字节 | SHA256 |
|---|---:|---|
| code-first-review-r1.md | 47583 | 6964C2CBE4A3A874394EE8A3296379FE2F8A8B1A34BAB4A1FA30EC351BB439CD |
| code-first-review-r1-pre-remediation.md | 23872 | 67510B34F408ABC0D17D214FBD3F156B0A85A03FA4CF882B4ADC42FCE3037E70 |
| construction-report-m01-r1.md | 46129 | D0D13AAE8EDD3ADC62DBB9416027345A1D9B07446C35A7D18B3D7A9BBCC6A503 |
| remediation-plan-r8.md | 47640 | C5FC28B6B978399E0C09F3EAAB6BD647C7624B2A406085CDA11415DA3DE6C475 |
| remediation-plan-r7.md | 58609 | 7A8ECC203992D3EC64C9E4E45254268EB559A3F3FC68671054C06E40CBFA532E |
| remediation-plan-r6.md | 32493 | DF932AB0CD66EB156DADB0D21A9769482CF725BBE823F1BE2E1F6FD91A85A275 |
| remediation-plan-r5.md | 54131 | 77697CD0D6DBFA3FFD3F4E8D84236A8E707BD9179A7F2558F4497E94958BC307 |
| remediation-plan-r4.md | 40316 | 39F36485450E1A97DB2BF89CA8E2E9E0E6FF8010B8C3A904B12FE16D51BF7CEB |
| code-second-review-r1.md | 31737 | DD44B961560402530E16D6E037F1C9D9980ED4E287DEF86B940909A7E2B5F6AB |

没有哈希错配，开工 STOP 条件未触发。本报告只适用于上述候选字节。

## 2. 结论

**DECISION: PASS（代码层终审）。**

**ISSUES: none（阻断项）。REQUIRED_CHANGES: none。**

R2C-01—04 的原阻断事实均消除；r8 §0.2 指向的 18 项改法在当前代码及测试中可定位，自建实际模块探针与原始全量测试支持收口，未确认新的代码阻断。没有用施工报告或一审的 PASS 代替这些核查。

**二审 PASS 即代码层终审收口，M0/M1 整改完成；但 B03 全批完成还须主控按 §7.3 核对 196 条与移交项，本报告不宣布全批完成。**

本轮原始测试命令 91/91、schema-negative 单跑 8/8、import-graph 单跑 4/4，三项机械校验均 exit 0。Vite 另作内存构建通过；原始 CLI build、Playwright 与真实 UI 交互未在本轮运行，具体边界见附录 E。fill.json 保持「未实现 196」，没有因阶段终审改判全批。

## 3. R2C-01—04 收口终审表

已逐项读取 code-second-review-r1.md §3 四项阻断原文，以下依据当前实现与本席实测裁定。

| 原阻断 | 当前实现与方案落点 | 本席核真 | 终审 |
|---|---|---|---|
| R2C-01：重算读错当前来源事实 | 001_identity.sql:4；repository.js:86—109；names.js:15—29、42—53。r4 §3.2/§3.3/§3.4、r5 §3/§4，按 r8 §0.2 覆盖关系执行。 | source_names 保存 artist_name.id；apply 作 REPLACE，rename 作单键 MERGE，均经私有 recomputeStandardName 读取 currentSourceNames。已删除第一条历史 ywiki 行及账号行重建输入。自跑 E01a=WIKI_NEW、E01b=Y_NAME、B01=Y_BOUND。 | 收口 |
| R2C-02：平台同名写入覆盖 former 后悬停缺失 | repository.js:80—83 ensureName、111—117 setCurrentName；001:13/19；names.js:88—103 hoverNames。 | ensureName 命中时原行 kind/source/is_falsified 全不变，数据库 UPDATE 触发探针计数 0。旧 current 先 demote，再 promote 目标；source 不回写。E02 三次改名后 standard=Y_NEW、formerNames=[Y_OLD]、platformNames=[P_NEW,Y_NEW]，旧名检索仍命中同一画师。无悬停硬拼字符串。 | 收口 |
| R2C-03：存在性守卫重复、错误码多点 | account-guard.js:4/10/16/22；binding.js:20/57/88/171/190/253；names.js:44/70/80。r4 §4、r5 §5。 | account/artist/name/candidate_not_found 各恰 1 个字面量实现，均在 account-guard.js；restoreAccount 复用 requireAccount。消费方不再复制相同 notFound 判定。schema-negative 8/8、依赖图 4/4。 | 收口 |
| R2C-04：uiState 公开面与无消费者字段 | store.js:4—10；AppBar.vue:3/8/12。r4 §5、r5 §6。 | uiState 改模块私有；filterMode/searchDraft/scroll/overlay 在 src/web 0 命中；仅保留真实 togglePanel 消费链。tests 的提词只在检查文件本身，未制造状态消费者。 | 收口 |

r3 的 R01—R19 未因本轮修复旁路或失效，其全范围复核见附录 A。方案中的存储形态、历史仿真和选择理由不单独充当规则通过条件。

## 4. 三个 [选择] 与行为探针记录

### 4.1 三个选择、U1/U2 与幂等专项

| 项 | 实际落地 | 独立证据 |
|---|---|---|
| [选择] A 不回清 | unbind/archive 不写旧画师 source_names；两条 reassign 分支只为目标画师登记。 | 对 unbind、archive、reassign 分别比较旧画师 JSON 字节及来源方法调用；均未回清。高优先级旧 Y 名仍可胜出；将其证伪后，下一次 P 改名重算得 P_FINAL，键 ID 本身未变。与 r7 §2 经 r8 §2 修正后的真实代价、消退条件一致。 |
| [选择] B 登记空名 | binding.js:141 新建用归一化后 displayName，:107/:128 用账号已保存 display_name；三处无真值过滤。 | 空字符串实际生成名称行、来源解析为 ''、标准名仍 null；改判传 Y_INPUT 而实际登记 Y_STORED，证明登记的是落定现名。 |
| [选择] C 只登记不重算 | binding.js 全文 setCurrentName/recomputeStandardName 0 命中；setSourceName 3 个调用点。 | 新建、人工改判、人工覆盖自动均各登记一次，setCurrentName 计数均 0；目标已存在的 B_KEEP/D_KEEP 标准名不被绑定动作改写。新 p-2 登记 P_REAL2 后标准名仍 null。 |
| 幂等提前返回 | binding.js:99—101 保持 binding_confirmed/idempotent 后直接返回。 | 同画师同键以 P_REAL 重绑：setSourceName/setSourceNames/setCurrentName/updateAccount 均 0 次；返回及账号库行显示名均 ''，事件增加 1 条且 detail=idempotent。P_REAL 只是被忽略入参。 |
| U1 INSERT-only 出处 | repository.js:68—83、111—117。 | ensureName 命中不 UPDATE；已存在的 source=p 名称提升 current 时仍为 p。 |
| U2 REPLACE/MERGE/过滤 | repository.js:86—109。 | REPLACE 缺席键清空；MERGE 只改指定键；former 行仍解析，证伪行解析为 null；优先级 ywiki>y>d>p，falsy 跳过。 |

上述选择均已在 r4/r5/r6 标注并由 r7/r8 收窄说明；本轮没有新增选择或改选。探针是对当前选择是否如实落地的核查，不把这些内部表示写成所有可接受实现必须采用的规则。

### 4.2 本席自建探针完整命令

在工程根目录执行以下 PowerShell here-string；脚本只 import 当前实盘模块，以 migrate 建立 SQLite :memory:。没有复用 r5/r7 的实现 overlay；watch 仅计数并原样委托真实仓储方法，UPDATE 触发探针也只建在内存库。没有落盘脚本、数据库或改写模块。

```powershell
@'
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from './src/server/db.js';
import { createIdentityRepository } from './src/server/identity/repository.js';
import { writeBinding, applyAccountChange, unbindAccount, archiveAccount } from './src/server/identity/binding.js';
import { applyArtistNames, hoverNames, searchArtists, falsifyAlias, resolveStandardName } from './src/server/identity/names.js';
function fresh() {const db=new DatabaseSync(':memory:'); migrate(db); return {db,repo:createIdentityRepository(db)};}
const out=(tag,value)=>console.log(tag,JSON.stringify(value));
const raw=(db,a)=>db.prepare('SELECT source_names FROM artist WHERE id=?').get(a).source_names;
const bind=(repo,a,p,uid,n,origin='manual')=>writeBinding(repo,{artistId:a,platform:p,accountUid:uid,displayName:n,origin});
function watch(repo) {
 const calls={source:[],snapshot:[],current:[],account:[]};
 for(const [method,key] of [['setSourceName','source'],['setSourceNames','snapshot'],['setCurrentName','current'],['updateAccount','account']]) {
  const real=repo[method];repo[method]=(...args)=>{calls[key].push(args);return real(...args);};
 }
 return calls;
}
{
 const {db,repo}=fresh();const a=repo.createArtist();
 const id=repo.addName({artistId:a,name:'OLD',kind:'former',source:'manual'});
 repo.setAliasFalsified(id,true); const before={...repo.getName(id)};let updates=0;
 db.function('count_name_update',()=>{updates++;return 0;});
 db.exec('CREATE TEMP TRIGGER name_update AFTER UPDATE ON artist_name BEGIN SELECT count_name_update(); END;');
 assert.equal(repo.ensureName(a,'OLD','p'),id);assert.deepEqual({...repo.getName(id)},before);assert.equal(updates,0);
 out('ensureName-hit',{id,updates,unchanged:true});
 const n=repo.ensureName(a,'NEW','p');assert.equal(repo.getName(n).kind,'alias');assert.equal(repo.getName(n).source,'p');
 repo.setCurrentName(a,'NEW','y');assert.equal(repo.getName(n).source,'p');
 out('ensureName-miss-U1',{name:repo.getName(n).name,sourceAfterPromote:repo.getName(n).source});
 db.close();
}
{
 const {db,repo}=fresh();const a=repo.createArtist();
 repo.setSourceNames(a,{ywiki:'W0',y:'Y0',d:'D0',p:'P0'});
 repo.setSourceNames(a,{p:'P1'});
 assert.deepEqual(repo.currentSourceNames(a),{ywiki:null,y:null,d:null,p:'P1'});
 out('REPLACE',repo.currentSourceNames(a));
 repo.setSourceName(a,'y','Y1');repo.setSourceName(a,'p','P2');
 assert.deepEqual(repo.currentSourceNames(a),{ywiki:null,y:'Y1',d:null,p:'P2'});
 out('MERGE',repo.currentSourceNames(a));
 repo.setCurrentName(a,'Y1','y');repo.setCurrentName(a,'OTHER','manual');
 assert.equal(repo.listNames(a).find(n=>n.name==='Y1').kind,'former');
 assert.equal(repo.currentSourceNames(a).y,'Y1');
 falsifyAlias(repo,repo.listNames(a).find(n=>n.name==='Y1').id);
 assert.equal(repo.currentSourceNames(a).y,null);
 out('former-then-falsified',{beforeFalsify:'Y1',afterFalsify:repo.currentSourceNames(a)});
 db.close();
}
{
 const cases=[
 [{ywiki:'W',y:'Y',d:'D',p:'P'},{name:'W',source:'ywiki'}],
 [{ywiki:'',y:'Y',d:'D',p:'P'},{name:'Y',source:'y'}],
 [{ywiki:null,y:'',d:'D',p:'P'},{name:'D',source:'d'}],
 [{ywiki:false,y:0,d:undefined,p:'P'},{name:'P',source:'p'}],
 [{ywiki:'',y:null,d:false,p:''},{name:null,source:null}]
 ];
 for(const [input,expected] of cases) assert.deepEqual(resolveStandardName(input),expected);
 out('priority-falsy',cases.map(([input])=>resolveStandardName(input)));
}
{
 const {db,repo}=fresh();const a=repo.createArtist();applyArtistNames(repo,a,{d:'D_KEEP'});
 const c=watch(repo);bind(repo,a,'y','y-1','Y_NEW');
 assert.deepEqual(c.source,[[a,'y','Y_NEW']]);assert.equal(c.current.length,0);assert.equal(repo.currentName(a),'D_KEEP');
 out('writeBinding-new',{calls:c.source,currentWrites:c.current.length,standard:repo.currentName(a),sources:repo.currentSourceNames(a)});db.close();
}
for(const origin of ['manual','auto']) {
 const {db,repo}=fresh();const a=repo.createArtist(),b=repo.createArtist();
 const r=bind(repo,a,'y','y-1','Y_STORED',origin);const before=raw(db,a);
 applyArtistNames(repo,b,{d:'B_KEEP'});const c=watch(repo);
 bind(repo,b,'y','y-1','Y_INPUT');
 assert.deepEqual(c.source,[[b,'y','Y_STORED']]);assert.equal(c.current.length,0);
 assert.equal(raw(db,a),before);assert.equal(repo.currentName(b),'B_KEEP');
 assert.equal(repo.getAccount(r.account.id).display_name,'Y_STORED');
 out('writeBinding-reassign-'+origin,{calls:c.source,currentWrites:c.current.length,oldSourceUnchanged:raw(db,a)===before,standard:repo.currentName(b),storedDisplayName:repo.getAccount(r.account.id).display_name});
 db.close();
}
{
 const {db,repo}=fresh();const a=repo.createArtist();const first=bind(repo,a,'p','p-1','');
 assert.equal(repo.currentSourceNames(a).p,'');assert.ok(repo.listNames(a).some(n=>n.name===''));
 assert.equal(repo.currentName(a),null);const before=raw(db,a),events=repo.listEvents().length,c=watch(repo);
 const second=bind(repo,a,'p','p-1','P_REAL');
 assert.equal(second.created,false);assert.equal(second.account.display_name,'');
 assert.equal(repo.getAccount(first.account.id).display_name,'');assert.equal(raw(db,a),before);
 assert.equal(c.source.length,0);assert.equal(c.current.length,0);assert.equal(c.account.length,0);
 assert.equal(repo.listEvents().length,events+1);assert.equal(repo.listEvents().at(-1).detail,'idempotent');
 out('empty-idempotent',{sourceP:repo.currentSourceNames(a).p,standard:repo.currentName(a),input2:'P_REAL',returnedDisplayName:second.account.display_name,storedDisplayName:repo.getAccount(first.account.id).display_name,calls:c,event:repo.listEvents().at(-1).detail});
 const third=bind(repo,a,'p','p-2','P_REAL2');assert.equal(third.created,true);
 assert.equal(repo.currentSourceNames(a).p,'P_REAL2');assert.equal(repo.currentName(a),null);
 out('P3-new-account',{sourceP:repo.currentSourceNames(a).p,standard:repo.currentName(a)});
 db.close();
}
for(const action of ['unbind','archive','reassign']) {
 const {db,repo}=fresh();const a=repo.createArtist(),b=repo.createArtist();
 const y=bind(repo,a,'y','y-1','Y_OLD').account.id;
 const p=bind(repo,a,'p','p-1','P_OLD').account.id;
 applyArtistNames(repo,a,{y:'Y_OLD',p:'P_OLD'});const before=raw(db,a),c=watch(repo);
 if(action==='unbind') unbindAccount(repo,y);
 if(action==='archive') archiveAccount(repo,y,{confirmed:true});
 if(action==='reassign') bind(repo,b,'y','y-1','Y_INPUT');
 assert.equal(raw(db,a),before);assert.ok(c.source.every(args=>args[0]!==a));assert.equal(c.snapshot.length,0);
 applyAccountChange(repo,p,{displayName:'P_NEW'});assert.equal(repo.currentName(a),'Y_OLD');
 out('A-no-clear-'+action,{unchanged:true,standardAfterPRename:repo.currentName(a),sources:repo.currentSourceNames(a)});
 const yId=JSON.parse(raw(db,a)).y;falsifyAlias(repo,yId);
 assert.equal(JSON.parse(raw(db,a)).y,yId);assert.equal(repo.currentSourceNames(a).y,null);
 applyAccountChange(repo,p,{displayName:'P_FINAL'});assert.equal(repo.currentName(a),'P_FINAL');
 out('A-falsify-'+action,{sameYId:JSON.parse(raw(db,a)).y===yId,sources:repo.currentSourceNames(a),standard:repo.currentName(a)});
 db.close();
}
{
 const {db,repo}=fresh();const a=repo.createArtist();const p=bind(repo,a,'p','p-1','P_OLD').account.id;
 applyArtistNames(repo,a,{ywiki:'WIKI_OLD',p:'P_OLD'});
 applyArtistNames(repo,a,{ywiki:'WIKI_NEW',p:'P_OLD'});
 applyAccountChange(repo,p,{displayName:'P_NEW'});assert.equal(repo.currentName(a),'WIKI_NEW');
 out('E01a',{standard:repo.currentName(a)});
 applyArtistNames(repo,a,{y:'Y_NAME',p:'P_NEW'});
 applyAccountChange(repo,p,{displayName:'P_FINAL'});assert.equal(repo.currentName(a),'Y_NAME');
 out('E01b',{standard:repo.currentName(a)});db.close();
}
{
 const {db,repo}=fresh();const a=repo.createArtist();
 const p=bind(repo,a,'p','p-1','P_OLD').account.id,y=bind(repo,a,'y','y-1','Y_OLD').account.id;
 applyArtistNames(repo,a,{y:'Y_OLD',p:'P_OLD'});applyAccountChange(repo,y,{displayName:'Y_NEW'});
 applyAccountChange(repo,p,{displayName:'Y_OLD'});applyAccountChange(repo,p,{displayName:'P_NEW'});
 assert.equal(repo.currentName(a),'Y_NEW');assert.deepEqual(hoverNames(repo,a).formerNames,['Y_OLD']);
 assert.deepEqual(searchArtists(repo,'Y_OLD').map(x=>x.artistId),[a]);
 out('E02',{standard:repo.currentName(a),hover:hoverNames(repo,a),search:searchArtists(repo,'Y_OLD')});db.close();
}
{
 const {db,repo}=fresh();const a=repo.createArtist();bind(repo,a,'y','y-1','Y_BOUND');
 const p=bind(repo,a,'p','p-1','P_OLD').account.id;applyAccountChange(repo,p,{displayName:'P_NEW'});
 assert.equal(repo.currentName(a),'Y_BOUND');out('B01',{standard:repo.currentName(a)});db.close();
}
const binding=fs.readFileSync('src/server/identity/binding.js','utf8');
assert.equal((binding.match(/setCurrentName|recomputeStandardName/g)||[]).length,0);
assert.equal((binding.match(/repo\.setSourceName\(/g)||[]).length,3);
out('binding-static',{recomputeHits:0,sourceWrites:3});
console.log('PASS INDEPENDENT MEMORY PROBES');

'@ | node --input-type=module
```

实际 stdout（exit 0）：

```text
ensureName-hit {"id":1,"updates":0,"unchanged":true}
ensureName-miss-U1 {"name":"NEW","sourceAfterPromote":"p"}
REPLACE {"ywiki":null,"y":null,"d":null,"p":"P1"}
MERGE {"ywiki":null,"y":"Y1","d":null,"p":"P2"}
former-then-falsified {"beforeFalsify":"Y1","afterFalsify":{"ywiki":null,"y":null,"d":null,"p":"P2"}}
priority-falsy [{"name":"W","source":"ywiki"},{"name":"Y","source":"y"},{"name":"D","source":"d"},{"name":"P","source":"p"},{"name":null,"source":null}]
writeBinding-new {"calls":[[1,"y","Y_NEW"]],"currentWrites":0,"standard":"D_KEEP","sources":{"ywiki":null,"y":"Y_NEW","d":"D_KEEP","p":null}}
writeBinding-reassign-manual {"calls":[[2,"y","Y_STORED"]],"currentWrites":0,"oldSourceUnchanged":true,"standard":"B_KEEP","storedDisplayName":"Y_STORED"}
writeBinding-reassign-auto {"calls":[[2,"y","Y_STORED"]],"currentWrites":0,"oldSourceUnchanged":true,"standard":"B_KEEP","storedDisplayName":"Y_STORED"}
empty-idempotent {"sourceP":"","standard":null,"input2":"P_REAL","returnedDisplayName":"","storedDisplayName":"","calls":{"source":[],"snapshot":[],"current":[],"account":[]},"event":"idempotent"}
P3-new-account {"sourceP":"P_REAL2","standard":null}
A-no-clear-unbind {"unchanged":true,"standardAfterPRename":"Y_OLD","sources":{"ywiki":null,"y":"Y_OLD","d":null,"p":"P_NEW"}}
A-falsify-unbind {"sameYId":true,"sources":{"ywiki":null,"y":null,"d":null,"p":"P_FINAL"},"standard":"P_FINAL"}
A-no-clear-archive {"unchanged":true,"standardAfterPRename":"Y_OLD","sources":{"ywiki":null,"y":"Y_OLD","d":null,"p":"P_NEW"}}
A-falsify-archive {"sameYId":true,"sources":{"ywiki":null,"y":null,"d":null,"p":"P_FINAL"},"standard":"P_FINAL"}
A-no-clear-reassign {"unchanged":true,"standardAfterPRename":"Y_OLD","sources":{"ywiki":null,"y":"Y_OLD","d":null,"p":"P_NEW"}}
A-falsify-reassign {"sameYId":true,"sources":{"ywiki":null,"y":null,"d":null,"p":"P_FINAL"},"standard":"P_FINAL"}
E01a {"standard":"WIKI_NEW"}
E01b {"standard":"Y_NAME"}
E02 {"standard":"Y_NEW","hover":{"formerNames":["Y_OLD"],"platformNames":["P_NEW","Y_NEW"]},"search":[{"artistId":1,"status":"confirmed","name":"Y_NEW"}]}
B01 {"standard":"Y_BOUND"}
binding-static {"recomputeHits":0,"sourceWrites":3}
PASS INDEPENDENT MEMORY PROBES
```

### 4.3 空名后两条真实写入路径补测

```powershell
@'
import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';
import {migrate} from './src/server/db.js';import {createIdentityRepository} from './src/server/identity/repository.js';
import {writeBinding,applyAccountChange} from './src/server/identity/binding.js';
import {applyArtistNames} from './src/server/identity/names.js';
for(const path of ['rename','apply']) {const db=new DatabaseSync(':memory:');migrate(db);const repo=createIdentityRepository(db),a=repo.createArtist();
const id=writeBinding(repo,{artistId:a,platform:'p',accountUid:'p-1',displayName:''}).account.id;
writeBinding(repo,{artistId:a,platform:'p',accountUid:'p-1',displayName:'IGNORED'});
if(path==='rename')applyAccountChange(repo,id,{displayName:'P_REAL'});else applyArtistNames(repo,a,{p:'P_APPLY'});
assert.equal(repo.currentName(a),path==='rename'?'P_REAL':'P_APPLY');
console.log('selfheal-'+path,JSON.stringify({sourceP:repo.currentSourceNames(a).p,currentName:repo.currentName(a),accountDisplayName:repo.getAccount(id).display_name}));db.close();}

'@ | node --input-type=module
```

实际 stdout（exit 0）：

```text
selfheal-rename {"sourceP":"P_REAL","currentName":"P_REAL","accountDisplayName":"P_REAL"}
selfheal-apply {"sourceP":"P_APPLY","currentName":"P_APPLY","accountDisplayName":""}
```

apply 是来源快照更新，并不改账号显示名；上面输出保留这一区别。没有把来源键更新或新账号入册误报为幂等请求更新账号。

### 4.4 结构核验 stdout

下列输出来自本席另一个 stdin Node 脚本：遍历 src/tests，逐行统计四码、公开面、死字段及已删除实现，并直接读取 02 原件逐项比对所审 33 条记录与规则账。脚本正文见附录 C。命名统计仅证明 seq 未减少，不证明 B03 196 条全部实现。

```text
GUARD account ["src/server/identity/account-guard.js:6:  if (!account) throw notFound('account_not_found');"]
GUARD artist ["src/server/identity/account-guard.js:12:  if (!artist) throw notFound('artist_not_found');"]
GUARD name ["src/server/identity/account-guard.js:18:  if (!row) throw notFound('name_not_found');"]
GUARD candidate ["src/server/identity/account-guard.js:24:  if (!candidate) throw notFound('candidate_not_found');"]
web-export hits=0
web-dead hits=0
web-egress hits=0
deleted-products hits=0
uiState ["src/web/shell/store.js:4:const uiState = Vue.observable({","src/web/shell/store.js:9:  uiState.panelOpen = !uiState.panelOpen;"]
COVERAGE {"files":14,"topLevelTests":92,"seqCount":32,"seq":[11,12,56,58,67,72,537,538,539,540,541,542,543,544,545,546,547,548,549,550,551,553,554,555,556,557,558,559,561,562,563,564]}
ORIGINAL RECORDS 33/33 equal ledger (direct 02 reads)
```

## 5. 02 原件核对

下列为本席从 _intake/extracted/R275_D018/02_现行规则原件_已修正 直接读取的规则原文；没有把方案转述当原文。G-CAND-78 的 id 位于 G_CURRENT_EFFECTIVE_CLEAN.json:477，正文位于 :480。

**G-CAND-78 / seq 72**，`02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json`，零基数组 [71]：

> 增加对某位画师单条明确被人工确认错误的历史别名作“已证伪”处理：此别名不再参与该画师名称搜索及自动身份辅助判断，但原始来源、错误别名记录及人工证伪操作留存可追溯；保留正确别名及历史名、稳定平台UID、人工绑定及画师标准名的原定规则。撤销误标也应能在安全人工核对后纠正，不得因证伪自动删除原始历史、不自动合并或拆分画师、不恢复被撤销的跨画师错误关联，也不引入G73被否决的自由备注。新增的是对旧FS003-DETAIL-01的证伪状态及搜索/身份判断排除扩展；未在当前静态证据发现旧项目已有此完整入口，不能声称已实现或已验收。

**GM-005 / seq 541**，`02_现行规则原件_已修正/GM_F01.json`，零基数组 [4]：

> 同一画师命名按来源优先级选择；历史初选Y>P>D，后来明确改为Y>D>P；别名仍保留。

**GM-243 / seq 562**，`02_现行规则原件_已修正/GM_F01.json`，零基数组 [25]：

> 画师标准名称优先采用YWiki记录的最新画师名，保留历史别名、身份匹配及旧名检索能力。

**GM-294 / seq 563**，`02_现行规则原件_已修正/GM_F01.json`，零基数组 [26]：

> 新旧名字都能找到同一画师，结果显示当前名字，不重复建档

**GM-295 / seq 564**，`02_现行规则原件_已修正/GM_F01.json`，零基数组 [27]：

> 旧软件已有：悬停画师名显示所有曾用名及其他平台名；重构必须还原

| 原件 | 当前实现及验证 | 不扩写、不缩减的核对结果 |
|---|---|---|
| G-CAND-78 / seq 72 | names.js:68—85 证伪/撤销及事件；repository.js:119—132 状态与搜索过滤，:100—109 来源解析过滤；names.test.js:25—47、124—132，transaction.test.js:64—91；§4 A-falsify。 | 搜索及参与重算的来源排除证伪行，原始行、source、UID、绑定不被删除或恢复；操作留痕与状态同事务。证伪不是离场清键，也不替代人工绑定规则；UI 安全核对入口未以领域测试冒充已建。 |
| GM-005 / seq 541 | names.js:6—11；names.test.js:15—23；unit/names.test.js；§4 priority-falsy、E01b、B01。 | 采用后定 Y>D>P；不拿作品展示 P>Y>D 替换命名优先级。541 的通过断言只看当前名与三名检索，不硬绑 kind/行数。 |
| GM-243 / seq 562 | currentSourceNames + recomputeStandardName；E01a 连续更换 YWiki 后再改 P。 | 最新 WIKI_NEW 保持优先；无 YWiki 时回退 Y>D>P。使用本地合成名称检验算法，没有声称取得包外 YWiki 最新真实数据。 |
| GM-294 / seq 563 | setCurrentName 保留旧名称行，searchArtists 只读返回 currentName；E02 及 names.test.js:74—85。 | 旧名、新名定位同一 artist，不因搜索写绑定或重复建档。 |
| GM-295 / seq 564 | hoverNames 的曾用标准名及账号平台名读模型；names.test.js:87—103、160—173；本席 E02。 | 被另一平台暂用的真实曾用标准名不再丢失；空集不填占位。实际浏览器悬停显示仍属 M5 验收，未以数据层测试宣布 UI 完成。 |

本席同时核读 GM-213 / seq 556（GM_F01.json 零基 [19]），未据方案补加「改名必须写审计事件」的规则。r5 对该条的 [13] 错索引按 r6 §0.3/[19] 定位；原文件未修改。其余 M1 相关规则逐项直接读取 02，与 ledger 中 record 比较 33/33 相同；本轮规则对照表结构校验仍为 196 条、全未实现，不作功能全部通过的证据。

## 6. 阻断项（每项附复现）

**无。**

R2C-01/02 的原复现序列在 §4 用当前实际模块自跑，已得到修正结果；R2C-03/04 的结构事实由 §4.4 和附录 B 的单跑验证。没有仅凭文面推理判 FAIL，也没有提出需要执行席整改的新阻断。

## 7. 非阻断项（只登记，不要求整改）

沿用 r7 二审 §7 的口径：文本索引、归类灰区、取证说明与真实产品行为分开；不因措辞问题单独阻断，也不把未验行为登记为完成。

| 编号 | 登记事项 | 为何非阻断 |
|---|---|---|
| NF-R2-01 | 施工报告 §1.1/§1.2 仍登记施工前 275392AA 候选及四份旧 import 源哈希；§2/§6 已登记重出 AF1F00FE。 | 两阶段快照混列，当前候选已由本席 41/41 实盘核真；没有实际错配。施工报告全值和字节本轮未变。 |
| NF-R2-02 | 一审附录 F 的 K1 将 196 条机械覆盖列作完整性证据；部分方案自证的依赖方向简写也不等于真实 import 图。 | 本报告重新按当前代码、断言与阶段范围核真；196 覆盖不替代 196 功能验收，真实图无环。没有将这些文字用作终审依据。 |
| NF-R2-03 | 原 NF2-01：r3 §9.2 R14 点名删除符号的专门负向用例仍未补齐。 | 被删产品面本体与引用已核为 0 命中；没有少掉本轮名称行为或新增公开面。不为补方案措辞造消费者。 |
| NF-R2-04 | 原 NF2-02：部分路由 grep/deepEqual(keys) 诊断口径宽；原 NF2-04：binding 注释仍枚举界面两入口。 | 合法命中不等于业务分派留在路由；注释没有形成第三入口或第二实现。按语义核验，不按宽正则误判。 |
| NF-R2-05 | 原 NF2-03：r3 对平台改名审计/事件失败回滚的措辞，实际 transaction.test.js:43—61 注入名称 INSERT 失败。 | GM-213 未要求新增改名审计；真实名称事务在位、插名失败回滚实际通过。不能把「改名事件失败」写为已验证。 |
| NF-R2-06 | r4/r5/r6/r7/r8 的历史脚本是施工前解释模型，包含仓储覆写与加列模拟；本轮不能原样对已改 schema 运行并当实际模块证据。 | 本轮自建探针直接 import 当前候选、真实 migrate，不使用该模型替代产品实现；历史证据保留，不回改脚本。 |
| NF-R2-07 | 施工报告称仅 8 项变化、其余 33 项与 275392AA 旧树一致；该旧树完整 41 行未在本轮从禁止的会话日志恢复。 | 本报告不独立背书该增量数字，采用当前 41 项全文、实盘哈希及运行证据作终审。已有旧清单 hash、旧报告与失败意见仍完整登记，不把 git 未跟踪状态当字节未变证明。 |

已知挂账不回流专项：

| 挂账 | 本席核验 | 本轮处置 |
|---|---|---|
| seq 552 | fill 仍为未实现，construction-plan §7 指向 attribution/ownership；002_attribution.sql 仍仅基线表，当前无 ownership 产品模块或作品主记录选择实现。 | 不把命名修复扩成作品去重/展示排序，不宣布该归属差异已解决。 |
| seq 539 触发面 | binding.js:156—165 仍为领域 autoAssociate；当前无 identify.js、后台识别 worker 或新的自动触发端点。 | 只核现有仲裁，不把未建触发面记为已验收。 |
| identity_event 未登 §4 | construction-plan §4 未补表行；001:52—58 的事件表仍在，现有事件用例继续消费。 | 只登记，未修改方案。 |
| /api/health 未登 §5.1 | main.js:14—20 的基线健康端点仍在；方案端点表未补该行。 | 只登记，未新增另一健康能力。 |
| 用例名宽于实现 | 553/554/555/558 等用例仍分别只验账号标记、确认闸门、服务端入口、读模型；本轮没有借命名改触发面或建 UI。 | 用例名不减少，全文断言按实际边界解读。 |

这些挂账的原文件、方案、判定字节本轮未变。binding/names 中本轮允许的守卫与来源登记改动不解释为修复上述挂账；报告没有要求非阻断项整改。

一审附录 E 与主控补记另行核真：恢复文件实际 **23872 B / 67510B34F408ABC0D17D214FBD3F156B0A85A03FA4CF882B4ADC42FCE3037E70**，与登记完全一致。旧报告绑定 275392AA，历史 code-second-review-r1.md 的 FAIL 仍保留；新一审绑定 AF1F00FE。本轮仅审上述证据链是否保存、指针是否如实，恢复和补记属于记录层，没有把旧 PASS 转用为当前候选 PASS，也没有改动原 FAIL 的四项结论。当前一审报告 **47583 B / 6964C2CB…439CD** 保持派单值。

## 8. 五项逐条表态

以下表态的功能范围为本单 M0/M1 整改终审；196 条 B03 全批出口按 §2 限定执行。

| # | 最高要求 | 表态 | 当前候选的证据 |
|---:|---|---|---|
| 1 | 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖。 | PASS | 18 项逐项落点及四原阻断收口；E01a/E01b/E02/B01 和来源/幂等探针均实跑；原始 91/91；静态 32 seq 集合未减少。全批移交及 UI 不冒充完成。 |
| 2 | 模块化：依赖单向，职责分层，领域可脱离 UI 测试。 | PASS | binding→names/conflicts/guard；names→guard；guard→errors；repository→db。真实 import 图无环。路由只解包与 requireId；内存探针直接运行领域，不依赖 UI。 |
| 3 | 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。 | PASS | 来源当前名由 source_names 引用维护；单一读取、单一重算；ensureName 不覆盖既有行；四个存在性码各一个实现；001 一次成型，005/006/ALTER/冲突持久表及旧解析旁路均不存在。 |
| 4 | 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。 | PASS | uiState 私有、四死字段消失；真实消费者保留；没有外层重复存在性预检、假调用者或未来 UI 状态。空名与幂等为真实可达路径，未添加幂等更新或离场派生校验。 |
| 5 | 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。 | PASS | 标准名生命周期不再与平台显示名争用 kind；来源映射存 id 而非复制名称文本。改优先级在纯函数、改来源事实读写在仓储、改存在性错误在 guard；541 行为测试已去除 kind/行数耦合。 |

## 附录 A. 全范围审读与 18 项施工核对

审核覆盖 §1 所列全部 src/tests 文件：**src 23 个、tests 14 个，共 37 个**；根配置及锁文件 4 个，共 41 个。14 个测试目录文件包括 12 个 unit/integration 测试文件、1 个 _fixture.js、1 个 Playwright smoke；静态顶层 test 共 92 个，其中 1 个 E2E 未包含在本轮原始 node --test 命令中，实际运行 91 个。锁文件全量 JSON 解析：lockfileVersion=3、96 个 packages，根依赖与 package.json 相同，登记 resolved 均为 npm 官方 registry。

方案层覆盖 construction-plan 全文、remediation-plan-r3 的 R01—R19/各专节与施工验证边界、r4—r8 按 r8 §0.2 的有效覆盖关系。r4 的被替代断言不当作现行条件；r5 §3—§7、r6 §2—§5、r7 §2/§3 经 r8 §2/§3 覆盖三行后的取舍逐段对照代码。历史仿真仅用于理解方案，不作为本席实际产品运行结果。审核也核对 AGENTS、BATCH_PLAN/SCHEDULE 的阶段与移交口径、fill notes[13]/[16]/[17] 的裁定原文及点名规则的 loc/plan。

| 施工项 | 当前落点 | 核查结果 |
|---:|---|---|
| 1 schema 一次成型 | 001:4/13/19 | source_names、收窄 CHECK、current 部分唯一索引在位；别表 kind 不动。 |
| 2 ensureName | repository:80—83 | 命中原 id 且不 UPDATE；未命中 INSERT alias，触发探针通过。 |
| 3 REPLACE/MERGE/读取 | repository:86—109 | 缺席键清空、单键合并、证伪排除、former 保留均实测。 |
| 4 setCurrentName | repository:111—117 | ensure 目标，先 demote 再 promote，source 不回写。 |
| 5 单一重算 | names:15—19 | 私有，apply/rename 共用。 |
| 6 apply 快照 | names:22—31 | 真值四键→REPLACE→统一重算。 |
| 7 账号改名 | names:42—55 | 原历史守卫保留，更新单键→统一重算，无旧输入重建。 |
| 8 三条绑定登记 | binding:107/128/141 | 各实际写分支一次登记落定显示名。 |
| 9 A/B/C、幂等 | binding:99—101/107/128/141/209—248 | §4 实际模块探针通过，无改选。 |
| 10 四守卫 | account-guard:4/10/16/22 | 四码各 1 处，真实调用方在位。 |
| 11 binding 改指守卫 | binding:20/57/88/171/190/253 | 复制判定删除，restoreAccount 复用 requireAccount。 |
| 12 names 改指守卫 | names:3/44/70/80 | 无 binding 反向依赖，证伪及撤销仍原子。 |
| 13 store 收窄 | store:4—10 | 私有状态，仅 panelOpen 与真实 togglePanel 消费链。 |
| 14 E01a/E01b/E02 | integration/names:136/149/160 | 原始全量测试及独立探针均通过。 |
| 15 B01 | integration/names:177 | 不先 apply，仍取 Y_BOUND。 |
| 16 541 行为断言 | integration/names:15—23 | 当前名及三名检索，不验内部分类计数。 |
| 17 静态守卫断言 | schema-negative:137—146 | 目录契约正确，允许唯一权威文件，不误删守卫。 |
| 18 UI 负向断言 | schema-negative:149—157 | 产品三条与 tests 自身提词区分，单跑通过。 |

r3 全范围的保留核对：

| 项 | 本席当前核验 |
|---|---|
| R01/R02/R03/R04 | 迁移仅 001—004，身份 schema 一次定义；候选三列 NOT NULL；scope 无画师级全量完成位；无 identity_conflict 表/缓存；相关 schema/db 测试通过。 |
| R05 | ACCOUNT_FIELDS/toAccount 为四读统一投影；证据编解码在仓储；四读及幂等数组断言通过。 |
| R06 | db.js 唯一事务原语，嵌套 SAVEPOINT，迁移复用；名称五复合动作在领域内部事务；全量进程确实装载 6 个事务用例并通过。 |
| R07/R08 | afterBind/rebalanceArtist 各单一实现；自动待识别不被确认为正常；三出口归零保留画师并移出 scope，恢复按裁定七确认且重置账号标记。 |
| R09/R10 | resolveBinding 删除；强证据策略私有冻结，未知证据入弱候选；对应测试通过。 |
| R11a/b/c | 有效集与冲突阈值在仓储，输出仅组装；写完成随响应判定；同 UID 双键、撞唯一键回滚、第三画师、解绑/归档退出等均有真实断言；改判事件名正确。 |
| R12/R13a/b | PATCH 分派及混合校验在领域；POST 四业务字段白名单、origin 服务端指定；路由不重复 getAccount；四守卫收口，依赖图通过。 |
| R14/R16 | 无消费者 api.js/routes.js/setDark 删除、产品 bindingSnapshot 移出；没有新的替代客户端或预置 UI 状态。 |
| R15 | 配置仅 ENOENT 缺省；静态 ENOENT/ENOTDIR 为 404，其余抛至错误通道；真实用例通过。 |
| R17 | 一份名称 LIKE 实现，转义通配符、证伪排除；侧栏消费命中 id；UID 不作为名称通道。seq 66 精确检索不因本轮被宣布完成。 |
| R18/R19 | 定向入口与 seq 56 三子项断言、版本目录推导；真实同名不同 UID 与合成同 UID 夹具分开，不虚构真实 UID 或导入产品入口。 |

## 附录 B. 本席自跑校验与测试 stdout

运行时 Node **v24.21.0**。下列均为本会话真实命令，均 exit 0；没有装载钩子、测试过滤、模块替换或内存夹具改装。测试按自身代码在系统临时目录建库/文件并清理，HTTP 测试只启停临时回环服务，没有启动 main.js 或连接生产实例。

### B.1 node tools/verify-batch-plan.mjs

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

### B.2 node tools/verify-schedule.mjs

```text
PASS S1 行格式 — 55 项
PASS S2 项内无重复
PASS S3 跨项/跨批重复
PASS S4 覆盖完整 — 漏 0 条；多 0 条
PASS S5 批次表与项数
PASS SCHEDULE（55 项 / 1120 条）
```

### B.3 node tools/verify-batch-table.mjs B03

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

### B.4 node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"

```text
✔ 537 人工绑定与自动结论并存时解析取人工，冲突只记录不丢弃 (63.9182ms)
✔ 538 自动识别重复运行不改写人工绑定，自动流程无解除/改写权限 (51.075ms)
✔ 539 仅未绑定账号进入自动关联，强证据落库、弱证据不落库 (54.1603ms)
✔ 539 强证据自动落库后可按账号读回当时的证据 (52.9347ms)
✔ 540 强弱两路分流互斥，同一账号对不重复处理 (57.2523ms)
✔ 542 解除后按剩余绑定重算画师身份状态，原始图片文件不动（作品归属重算移交 M4） (89.8361ms)
✔ 543 已有人工绑定的账号改判给另一画师后，目标画师确认并纳管抓取 (66.3308ms)
✔ 548 弱证据只入候选不写绑定，人工确认后写绑定并留痕 (63.4082ms)
✔ 549 否认只清候选不自动建档，独立建档由用户选择触发 (67.4265ms)
✔ 554 来源恢复后未确认前不放开抓取，识别失败保持待识别（识别流程移交 M5） (46.5738ms)
✔ 自动绑定到已确认画师仍纳入抓取范围 (34.8426ms)
✔ 自动绑定到待识别画师不置确认也不纳入抓取范围 (32.8941ms)
✔ 证据强弱策略不导出且未知证据判弱 (32.3358ms)
✔ 58 同平台同账号 ID 挂在多个画师时产生只读冲突提醒 (74.4033ms)
✔ 58 不同平台同名与同画师同平台多账号不产生提醒 (76.9565ms)
✔ 58 冲突提醒只读：检测前后绑定快照与事件数不变 (69.9872ms)
✔ 58 已撤销的跨画师错误关联不复活 (84.7853ms)
✔ 58 重复绑定同一账号不改变既有绑定快照 (103.3823ms)
✔ 58 真实样本同平台同名不同 UID 不产生冲突 (70.0316ms)
✔ 58 两个冲突键同时存在时返回两条且各带 members (99.4255ms)
✔ 58 改判到已占有该键的画师撞 UNIQUE 回滚且原行不动 (54.5943ms)
✔ 58 改判到第三画师该键仍两画师且冲突数仍 1 (60.3562ms)
✔ 58 人工解绑后该键零条且不复活，响应携判定结果 (51.4221ms)
✔ 58 绑定与归档响应携带本次键判定结果 (39.5316ms)
✔ 58 归档退出有效集后该键冲突解除 (45.6978ms)
✔ 541 各平台名全部作为别名保留且可检索 (53.8445ms)
✔ 72 别名证伪后退出检索与身份辅助判断，可撤销且原始记录留存 (68.3163ms)
✔ 550 当前名、曾用名与模糊三路检索，且检索不写绑定 (61.5283ms)
✔ 563 旧名命中同一画师并显示当前名，不重复建档 (68.5834ms)
✔ 564 悬停显示全部曾用名与其他平台名，无值时不显示空占位 (105.9273ms)
✔ 550 侧栏筛选任意位置子串且拉丁字母大小写不敏感 (57.6ms)
✔ 550 侧栏筛选不按账号 UID 命中 (59.4407ms)
✔ 550 已证伪别名不命中侧栏筛选 (63.3789ms)
✔ R2C-01 E01a 更新 YWiki 后再改平台名，标准名保持最新 WIKI_NEW (48.0514ms)
✔ R2C-01 E01b 来源名已登记但无账号时改平台名，标准名保持 Y_NAME (45.6546ms)
✔ R2C-02 E02 三次改名序列后曾用标准名不被平台同名写入抹掉 (53.6968ms)
✔ R4SR-02 B01 绑定后直接改名仍取已知 Y 名 (42.9364ms)
✔ 543 绑定成功即进入抓取集合，勾选集合与抓取集合相互独立 (67.7273ms)
✔ 544 首次全量标记按账号维度建立，互不覆盖 (57.0939ms)
✔ 545 新画师首次收录即登记全量任务 (40.0098ms)
✔ 546 重新添加生成新画师记录，不复活旧记录 (74.9363ms)
✔ 547 待识别画师不进抓取集合，自动识别不改状态，人工确认后转正常 (72.9841ms)
✔ 551 同一画师同一平台多账号并存且统一管理 (62.2031ms)
✔ 553 新增同平台账号补扫该账号全部历史，不受画师边界截断 (61.0257ms)
✔ 556 平台账号改名不改绑定，显示名按命名优先级重算且旧名保留 (55.3428ms)
✔ 557 永久注销只产生待确认提示，归档需用户确认且未确认期间保留绑定 (44.6219ms)
✔ 558 账号待确认状态随画师行显示，不落独立页面 (41.6071ms)
✔ 559 恢复后自动取消归档、回到原画师、纳入抓取且不新建身份 (50.1622ms)
✔ 561 恢复按有效账号数重算画师状态并重置账号级全量标记 (47.8953ms)
✔ 账号四读路径键集一致且证据恒为数组 (35.6717ms)
✔ 解绑归零后回待识别且画师行保留 (33.35ms)
✔ 自动绑定待识别画师解绑其一后仍待识别 (33.8337ms)
✔ 555 人工绑定入口恰为两处 HTTP 端点，平行绑定路径 0 命中 (41.431ms)
✔ 555 deny 独立建档不是第三条人工绑定入口 (72.6139ms)
✔ 555 服务端入口：来源管理添加账号与候选确认都写同一绑定路径 (188.7725ms)
✔ 555 缺字段 400 binding_fields_required；非法 JSON 400 invalid_json，不写库 (69.7ms)
✔ 555 POST /api/accounts 传 origin:auto 仍落 manual 且画师 confirmed (48.5097ms)
✔ 555 成功 PATCH 的 getAccount 恰 2 次、404 路径 1 次（路由层 0 次） (57.4626ms)
✔ 56 列表与身份管理仍存在：listArtistPanel + 已存在 PATCH/GET 能力 (67.4858ms)
✔ 555 PATCH 无支持变更与归档未确认均按 400 返回 (47.7603ms)
✔ R12 PATCH 分派：混合变更/未知状态/归档未确认均按 400 返回 (39.638ms)
✔ 11 画师与作品实体均无独立私人备注可写字段，无旁路写入与入口 (38.8402ms)
✔ 12 无分组表与重点关注标记，且列表、单选、多选、筛选四项能力存在 (108.7884ms)
✔ 56 无画师固定代表作品/指定封面，列表与身份管理仍在，不复用分类/重点/收藏 (64.522ms)
✔ 67 画师实体无人工纯文本备注字段，名称、别名、身份账号与来源证据仍在 (36.604ms)
✔ 候选三列 NOT NULL：三键分别插 NULL 均抛错 (36.0788ms)
✔ artist.status 值域拒收 pending_archive (32.339ms)
✔ R2C-03 四个存在性错误码权威实现各一处 (12.0103ms)
✔ R2C-04 src/web 公开面与死字段收窄 (19.4414ms)
✔ R06 事件写失败：writeBinding 的账号/状态/scope/事件/冲突全部回滚 (80.7495ms)
✔ R06 插名失败：直接领域调用 renamePlatformAccount 名称/别名零残留 (78.5357ms)
✔ R06 事件写失败：直接领域调用 falsifyAlias 状态与审计同步回滚（不分裂） (59.9181ms)
✔ R06 事件写失败：直接领域调用 restoreAlias 状态与审计同步回滚（不分裂） (67.5875ms)
✔ R06 插名失败：直接领域调用 renameArtist 后 currentName 保持旧值、无半写入别名 (59.6871ms)
✔ R06 插名失败：直接领域调用 applyArtistNames 后 currentName 保持旧值、无半写入别名 (46.6547ms)
✔ m0-db-migrate-applies-all-and-sets-user_version (50.382ms)
✔ m0-db-migrate-is-repeatable (49.9016ms)
✔ m0-db-unique-constraints-enforced (48.2467ms)
✔ m0-http-json-route-404-and-csp (98.755ms)
✔ m0-http-static-serves-index-and-404s-unknown (71.5715ms)
✔ m0-http-static-parent-is-file-returns-404 (21.3635ms)
✔ R13b 身份域关键模块均已落盘 (2.3993ms)
✔ R13b 身份域 import 图无环 (0.5949ms)
✔ R13b names.js 不 import binding.js (0.4918ms)
✔ R13b binding → conflicts 单向（conflicts 不反向依赖 binding） (0.5368ms)
✔ 541 标准名按 Y>D>P 取名，旧顺序 Y>P>D 不再生效 (3.3385ms)
✔ 562 YWiki 最新画师名第一优先，无记录时回退 541 的 Y>D>P (0.477ms)
✔ m0-config-defaults (3.8671ms)
✔ m0-config-env-overrides (0.836ms)
✔ m0-config-file-loads-and-env-overrides (8.9999ms)
✔ 配置路径是目录时不静默回退默认配置 (4.2315ms)
ℹ tests 91
ℹ suites 0
ℹ pass 91
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1126.2877
```

### B.5 node --test tests/integration/identity/schema-negative.test.js

```text
✔ 11 画师与作品实体均无独立私人备注可写字段，无旁路写入与入口 (36.6686ms)
✔ 12 无分组表与重点关注标记，且列表、单选、多选、筛选四项能力存在 (86.9345ms)
✔ 56 无画师固定代表作品/指定封面，列表与身份管理仍在，不复用分类/重点/收藏 (47.3537ms)
✔ 67 画师实体无人工纯文本备注字段，名称、别名、身份账号与来源证据仍在 (37.94ms)
✔ 候选三列 NOT NULL：三键分别插 NULL 均抛错 (35.9428ms)
✔ artist.status 值域拒收 pending_archive (34.8371ms)
✔ R2C-03 四个存在性错误码权威实现各一处 (13.3248ms)
✔ R2C-04 src/web 公开面与死字段收窄 (21.6354ms)
ℹ tests 8
ℹ suites 0
ℹ pass 8
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 511.9952
```

### B.6 node --test tests/unit/identity/import-graph.test.js

```text
✔ R13b 身份域关键模块均已落盘 (1.5664ms)
✔ R13b 身份域 import 图无环 (0.4219ms)
✔ R13b names.js 不 import binding.js (0.2011ms)
✔ R13b binding → conflicts 单向（conflicts 不反向依赖 binding） (0.2147ms)
ℹ tests 4
ℹ suites 0
ℹ pass 4
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 197.081
```

### B.7 Vite 内存构建（额外编译核查）

直接 import 当前 vite.config.js 后调用 build，保持其 root、plugin 与构建配置；仅 configFile=false、write=false、emptyOutDir=false 以避免配置缓存和 dist 落盘。没有运行原始 CLI build。实际终端有 Vuetify/Sass 弃用提示，以下仅摘录编译结果，不将提示全文误标为已附：

```text
vite v5.4.21 building for production...
✓ 82 modules transformed.
rendering chunks...
✓ built in 3.66s
PASS VITE MEMORY BUILD [{"file":"assets/index-BCU9KRQd.js","bytes":97609},{"file":"assets/index-oEHSyXTx.css","bytes":702085},{"file":"index.html","bytes":407}]
```

## 附录 C. 结构与原件比对复放命令

```powershell
@'
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import crypto from 'node:crypto';
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(d+'/'+e.name):[d+'/'+e.name]);
const files=walk('src').concat(walk('tests')),read=f=>fs.readFileSync(f,'utf8');
const hits=(ps,re)=>ps.flatMap(f=>read(f).split('\n').flatMap((l,i)=>re.test(l)?[f+':'+(i+1)+':'+l]:[]));
const ids=files.filter(f=>f.startsWith('src/server/identity/'));
for(const code of ['account','artist','name','candidate']){const found=hits(ids,new RegExp("'"+code+"_not_found'"));assert.equal(found.length,1);console.log('GUARD '+code,JSON.stringify(found));}
const web=files.filter(f=>f.startsWith('src/web/'));
for(const [tag,re] of [['web-export',/export\s+const\s+uiState/],['web-dead',/\b(filterMode|searchDraft|scroll|overlay)\b/],['web-egress',/fetch\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon/],['deleted-products',/ALTER TABLE|identity_conflict|resolved_at|reconcileConflicts|listOpenConflicts|resolveBinding|setArtistFirstFullDone|listFetchScope|binding_conflict|openTarget|setDark|requireFields/]]){const found=hits(tag==='deleted-products'?files:web,re);assert.equal(found.length,0);console.log(tag+' hits=0');}
console.log('uiState',JSON.stringify(hits(web,/\buiState\b/)));
const tests=files.filter(f=>f.startsWith('tests/'));const all=tests.map(read).join('\n');
const seq=[...new Set([...all.matchAll(/test\('(\d{2,3})\b/g)].map(m=>Number(m[1])))].sort((a,b)=>a-b);
console.log('COVERAGE',JSON.stringify({files:tests.length,topLevelTests:[...all.matchAll(/^test\(/gm)].length,seqCount:seq.length,seq}));
const base='_intake/extracted/R275_D018/'+fs.readdirSync('_intake/extracted/R275_D018').find(x=>x.startsWith('02_'))+'/';
const ledger=read('ledger/rules.jsonl').trim().split('\n').map(x=>JSON.parse(x));
for(const seqId of [...seq,552]) {const row=ledger.find(r=>r.seq===seqId);const orig=JSON.parse(read(base+row.file))[row.index-1];assert.deepEqual(orig,row.record);}
console.log('ORIGINAL RECORDS 33/33 equal ledger (direct 02 reads)');
const required=[72,541,562,563,564];
console.log('ORIGINAL-KEY-RULES',JSON.stringify(required.map(n=>{const r=ledger.find(x=>x.seq===n);return {seq:n,file:r.file,index:r.index-1,record:JSON.parse(read(base+r.file))[r.index-1]};})));

'@ | node --input-type=module
```

## 附录 D. 受保护文件完整哈希与记录层核验

开工读取并建立 53 文件基线，含 **B03 目录顶层全部 39 份既有 review 报告**、r4—r8、r3、construction-plan、fill、rule-table、施工报告和所列工程指针文档。写报告前再逐文件重算，53/53 一致；候选 41/41 同时一致。本报告不对自身嵌入自指 SHA256；最终字节与 SHA256 由落盘后独立命令返回，写后仍复核同一受保护基线。

写前 stdout：

```text
PREWRITE PASS candidate=41/41 protected=53/53 outputAbsent=true
```

| 文件 | 实算字节 | 完整 SHA256（写前与开工相同） | 状态 |
|---|---:|---|---|
| `AGENTS.md` | 11244 | `ED2487296000B2B766497AA3A72814970B44B6F49100FE45A80D31C872FB39BA` | 未变 |
| `ledger/README.md` | 5140 | `B0567F3CD3EF19C57377B3CF24E3E363AD5A255C5CCC438F31EE7E4956015A00` | 未变 |
| `ledger/BATCH_PLAN.md` | 33775 | `44EDF34A715BEB42453E5FD33D1943C5A961C811792D61C5AB618A94EDFC8B40` | 未变 |
| `ledger/SCHEDULE.md` | 13095 | `592358CBD4E9D75F970470B857D024EF98D913C208C36C634751AF24895D66DF` | 未变 |
| `artifacts/B03/fill.json` | 194675 | `3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB` | 未变 |
| `artifacts/B03/rule-table.md` | 363663 | `FD68AC04F3C6BD35E2A98D1F951428CECC117128486E420D1D2B163A8DCD8253` | 未变 |
| `artifacts/B03/construction-plan.md` | 59964 | `F3410B02801A60CC96CBD4D03882CAAA989C99D0C004F51164CD638138D728DD` | 未变 |
| `artifacts/B03/remediation-plan-r3.md` | 121540 | `12C17ABE87BE002BB4D6D7753F2038DCB3FEC48559C1E9E2B0008B7B745DD11C` | 未变 |
| `artifacts/B03/code-first-review-r1-pre-remediation.md` | 23872 | `67510B34F408ABC0D17D214FBD3F156B0A85A03FA4CF882B4ADC42FCE3037E70` | 未变 |
| `artifacts/B03/code-first-review-r1.md` | 47583 | `6964C2CBE4A3A874394EE8A3296379FE2F8A8B1A34BAB4A1FA30EC351BB439CD` | 未变 |
| `artifacts/B03/code-quality-second-review-r1.md` | 30057 | `A8D1A4A9247840FB9CB98F4C50A4FC3CE810B1C5E78C261980B24D0FD4446C06` | 未变 |
| `artifacts/B03/code-second-review-r1.md` | 31737 | `DD44B961560402530E16D6E037F1C9D9980ED4E287DEF86B940909A7E2B5F6AB` | 未变 |
| `artifacts/B03/plan-first-review-m01-r2.md` | 18788 | `9EE4D39259556517E98FE7F051C87AC72B0EE4CCA6A4C10043B53DF6E8F1DBCC` | 未变 |
| `artifacts/B03/plan-first-review-m01-r3.md` | 14777 | `64FFD33A06591D7981298D3500FDC13F11EB49F75A031D94061A5D25A6BC56DE` | 未变 |
| `artifacts/B03/plan-first-review-m01.md` | 30332 | `FCC271615C32692F4088ACABB884FB7D438C10D9D7F7E5E1D63D3EAC538B17BD` | 未变 |
| `artifacts/B03/plan-first-review-r1.md` | 24024 | `6EBF580728771F1C081EDB7AB6DFD9EF44799C187ABA477F07F69473A645E43E` | 未变 |
| `artifacts/B03/plan-first-review-r2.md` | 21506 | `F6127B8178450837FE120D4D5709CB49CCA827B64381683E148EEDDEB189D0EC` | 未变 |
| `artifacts/B03/plan-first-review-r3.md` | 16930 | `15E16ABFCAFBB706EE390ED4C8E1F50D0CC9D78981B3719E791DAACB21D8C4FC` | 未变 |
| `artifacts/B03/plan-first-review-r4.md` | 16057 | `FD1361608DBDFC5FA75EA22E82E0F83BAF2F68D65C7A6E17B3E2255D18845367` | 未变 |
| `artifacts/B03/plan-first-review-r5.md` | 32202 | `380F5E5C7EDC121705F06DC92340E297E0F836C3ED78B08A7977F8F522354A46` | 未变 |
| `artifacts/B03/plan-first-review-r6.md` | 29479 | `3257FFB519696BA2E5FAC54B25DC7328B5ED2AEB7805649307F6849F4461792B` | 未变 |
| `artifacts/B03/plan-first-review-r7.md` | 19578 | `8643ECE3C3E7F848EDF7138896103C5E734CBB3B7B34F0351EB0CD01A9CB8970` | 未变 |
| `artifacts/B03/plan-first-review-r8.md` | 17210 | `91C8B5C1D6334DE7A467F97C0A710D5455FA7F2D520A866A7089A756FB0CDCAD` | 未变 |
| `artifacts/B03/plan-second-review-m01-r2.md` | 22410 | `11D9B1438AC3C6C7E4D8F2DA449E9DCD165B6B4AE1DBF6CD9948DFC07DF20E73` | 未变 |
| `artifacts/B03/plan-second-review-m01.md` | 24930 | `250F58BC20198B99AFBE2B818AEA376AEEEE50526DEA8347214C015EE653FB49` | 未变 |
| `artifacts/B03/plan-second-review-r1.md` | 16538 | `AE9B156CA65F18968C075AC3D5FE08952EE49D5A9C3EFF8764C0CD2FDBCB631A` | 未变 |
| `artifacts/B03/plan-second-review-r2.md` | 17279 | `8C320B2AA4AF61EC8C6F1384A63D960E7970843864058B0C70F6A4FF718E81DF` | 未变 |
| `artifacts/B03/plan-second-review-r3.md` | 19959 | `CCC304B731D3CE830E5B05E82C90F82EB735CEA33946D512FB86EC65D0A8CF97` | 未变 |
| `artifacts/B03/remediation-plan-first-review-r1.md` | 25268 | `5C2DA4E3371FC38C9BD7B6BBDD63E5D709ED5EF6E9D1DB72ED25197C14F364DF` | 未变 |
| `artifacts/B03/remediation-plan-first-review-r2.md` | 22610 | `FC815C0DD3AC19687C22D4792A80717E1FA47AC6B602E07067A061419A89AA26` | 未变 |
| `artifacts/B03/remediation-plan-first-review-r3.md` | 16489 | `196212428192566308DBCB6079C1FA24645E8E69EF9E4F4338051CE8D94A0E72` | 未变 |
| `artifacts/B03/remediation-plan-first-review-r4.md` | 22007 | `DCC3C1CAB4E0FA2DE93B2C1F958E56A66FFBBBA89B37150E43CCF6C62A728440` | 未变 |
| `artifacts/B03/remediation-plan-first-review-r5.md` | 19208 | `86815170BD83C0587C91B9D5BC3F629116F38AC015AEA0EDF58982AFD7299C05` | 未变 |
| `artifacts/B03/remediation-plan-first-review-r6.md` | 18003 | `C15AB9C9D904047847653CDBFF99545C709FE73F6864446B6D217726E0E2E3BA` | 未变 |
| `artifacts/B03/remediation-plan-first-review-r7.md` | 12231 | `19B767E162F6773EE743FC981632BA3404F30661EECEE37FDF0697FE4E1BC7B8` | 未变 |
| `artifacts/B03/remediation-plan-r4-first-review-r1.md` | 18299 | `5CEE8D6F35CF78823FC076C5ED994F24703DC8641B73F94852BF001EE7918FAD` | 未变 |
| `artifacts/B03/remediation-plan-r4-second-review-r1.md` | 35226 | `D81F6B31C27A1020D3AB8E557BAF04F2EFA2C218721FF7355BF67E8ED5302B1C` | 未变 |
| `artifacts/B03/remediation-plan-r5-first-review-r1.md` | 21313 | `9F92C2B38BBC3972E4AF1B244C522AD3A32EC021837955BFA8A7F7762A950D71` | 未变 |
| `artifacts/B03/remediation-plan-r6-first-review-r1.md` | 21549 | `072DA1FD628BDEB8D8E10F94270DE59145B7A608B643A8D787100501B2351817` | 未变 |
| `artifacts/B03/remediation-plan-r7-first-review-r1.md` | 29266 | `261BF26D8499C60953C41CBBA6823691FD0E46ED7432CDE5B2566A4556923A62` | 未变 |
| `artifacts/B03/remediation-plan-r7-second-review-r1.md` | 25106 | `B9873C8A6CFF102596E6BF168AA3881752BB355B082D6CF9ED4080AE158480B0` | 未变 |
| `artifacts/B03/remediation-plan-r8-first-review-r1.md` | 32283 | `76FDA9696DF4802E3B9A77CEEE73EF56D562969C7A923B413B61796D25A96244` | 未变 |
| `artifacts/B03/remediation-plan-r8-second-review-r1.md` | 36072 | `2075D6FCE4C0156FC649B325D7261B9E5694E5780DA055D601B60E62C4A946F8` | 未变 |
| `artifacts/B03/remediation-plan-second-review-r1.md` | 35395 | `5934654785ACEE5005F1EF7EF44D176709063A4E3CB5DA196EF4B841140BEC48` | 未变 |
| `artifacts/B03/remediation-plan-second-review-r2.md` | 39075 | `E78758190D1E4877C7A1FC34FECC7CF9A369BD4650BA7E541CE46363AA75CBDF` | 未变 |
| `artifacts/B03/remediation-plan-second-review-r3.md` | 35313 | `0957B874842759DCB2B9FDBEE46B9F6A1DF16F1782FED188F1299FDC695E4C74` | 未变 |
| `artifacts/B03/remediation-plan-second-review-r4.md` | 36430 | `FF2D15E1CF58E380714FE0D51C732906396856744FA566F1D73BDDE802FE1CE3` | 未变 |
| `artifacts/B03/remediation-plan-r4.md` | 40316 | `39F36485450E1A97DB2BF89CA8E2E9E0E6FF8010B8C3A904B12FE16D51BF7CEB` | 未变 |
| `artifacts/B03/remediation-plan-r5.md` | 54131 | `77697CD0D6DBFA3FFD3F4E8D84236A8E707BD9179A7F2558F4497E94958BC307` | 未变 |
| `artifacts/B03/remediation-plan-r6.md` | 32493 | `DF932AB0CD66EB156DADB0D21A9769482CF725BBE823F1BE2E1F6FD91A85A275` | 未变 |
| `artifacts/B03/remediation-plan-r7.md` | 58609 | `7A8ECC203992D3EC64C9E4E45254268EB559A3F3FC68671054C06E40CBFA532E` | 未变 |
| `artifacts/B03/remediation-plan-r8.md` | 47640 | `C5FC28B6B978399E0C09F3EAAB6BD647C7624B2A406085CDA11415DA3DE6C475` | 未变 |
| `artifacts/B03/construction-report-m01-r1.md` | 46129 | `D0D13AAE8EDD3ADC62DBB9416027345A1D9B07446C35A7D18B3D7A9BBCC6A503` | 未变 |

一审报告附录 E 的旧→新记录及主控补记所指旧报告恢复文件已独立实算；其说明没有修改候选、fill 判定、原规则或历史二审 FAIL。原 code-second-review-r1.md 未覆盖。本轮只新增 code-second-review-r2.md，不在任何原报告追加勘误或更新指针。

## 附录 E. 未核验项与结论边界

- 未运行 Playwright、实际 UI 悬停/右键/两绑定锚点几何与交互、真实来源抓取、生产恢复、完整图库文件 I/O；不宣布这些通过。
- 原始 npm run build 未执行；仅 B.7 的实际内存编译。未将其改称 CLI 落盘验证。
- 未重演 r3 G0 的开发库备份/删除；未读取 .data 或真实图库，也未访问生产库、Cookie、Token、凭据。本轮只审当前候选，不执行施工操作。
- 已直接核读 M1 所列 33 条相关原件，并对点名 5 条逐字引用与行为核验；未对剩余 1108 条规则全量逐条人工复审。三校验只证明所声明结构事实。
- 未将 32 个测试名 seq 集合等同 M1 所有 33 条或 B03 所有 196 条完成；seq 552、539 触发面及展示/移交范围按既有挂账和主控验收处理。
- 没有从禁止的 .codebuddy-accounts 历史会话、旧工程、旧补丁链或 tag pre-redo-2026-11-03 恢复施工前字节。本轮没有完整 275392AA 旧树逐文件比较证据，故不把「仅 8 项改变」作为独立已测结论；全量当前候选审查和测试不依赖该增量声明。
- 实际底层模型/调度参数不能由仓库字节证明；本报告记录当前独立只读审核角色，不虚构额外会话、代理、session_id 或模型检查证据。
- 本轮没有确认需阻断的新产品缺陷。平台显示名、已成为标准名的历史名、可检索 alias 三类事实按当前职责分别核查；未把「所有 alias 都必须属于 formerNames」或任一内部数组名新增为原件通过条件。

**最终：PASS；R2C-01—04 收口，阻断项 0。代码层终审收口、M0/M1 整改完成；B03 全批仍须主控按 §7.3 核对 196 条与移交项。**
