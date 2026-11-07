# B03 整改方案 r7 独立二审 r1

本席开工第一步实测：r7 为 58,609 B / SHA256 7A8ECC203992D3EC64C9E4E45254268EB559A3F3FC68671054C06E40CBFA532E，一审为 29,266 B / SHA256 261BF26D8499C60953C41CBBA6823691FD0E46ED7432CDE5B2566A4556923A62；连同下表其余七份绑定文件，字节与派单全值全部一致。**审核绑定此哈希**，仅适用于本表版本；以下结论不宣布代码候选或 B03 完成。

## 1. 候选绑定与审核范围

测量方式：PowerShell Get-Item.Length、Get-FileHash -Algorithm SHA256；行号统一采用 UTF-8 文本按 LF 分行的一基行号。日期：2026-11-05。

| 文件（均在 artifacts/B03/ 下） | 实测字节 | 实测 SHA256 | 比对 |
|---|---:|---|---|
| remediation-plan-r7.md | 58609 | 7A8ECC203992D3EC64C9E4E45254268EB559A3F3FC68671054C06E40CBFA532E | MATCH |
| remediation-plan-r7-first-review-r1.md | 29266 | 261BF26D8499C60953C41CBBA6823691FD0E46ED7432CDE5B2566A4556923A62 | MATCH |
| remediation-plan-r6.md | 32493 | DF932AB0CD66EB156DADB0D21A9769482CF725BBE823F1BE2E1F6FD91A85A275 | MATCH |
| remediation-plan-r6-first-review-r1.md | 21549 | 072DA1FD628BDEB8D8E10F94270DE59145B7A608B643A8D787100501B2351817 | MATCH |
| remediation-plan-r5.md | 54131 | 77697CD0D6DBFA3FFD3F4E8D84236A8E707BD9179A7F2558F4497E94958BC307 | MATCH |
| remediation-plan-r4.md | 40316 | 39F36485450E1A97DB2BF89CA8E2E9E0E6FF8010B8C3A904B12FE16D51BF7CEB | MATCH |
| remediation-plan-r4-second-review-r1.md | 35226 | D81F6B31C27A1020D3AB8E557BAF04F2EFA2C218721FF7355BF67E8ED5302B1C | MATCH |
| code-second-review-r1.md | 31737 | DD44B961560402530E16D6E037F1C9D9980ED4E287DEF86B940909A7E2B5F6AB | MATCH |
| candidates/m01-tree.txt | 4132 | 275392AAC20305B8A6C1901A7011D16C6266DFB8CEACFB6359690A6B940A5DE7 | MATCH |

审核对象是 r7 全文 545 行及一审全文 129 行。合读 r4 保留改法、r5 §3—§7、r6 §2—§4及其覆盖关系；核查必要源码、r6 一审相关判据、02 原件 GM-005/243/294/295 与 G-CAND-78。本席从磁盘独立复放，未用一审 PASS 代替判断。

只读边界：只新增本报告；未修改任何候选、报告原件、src/tests、fill.json、rule-table.md；无 git 写操作，无生产连接、库或凭据访问，无旧 tag、旧工程、旧补丁链或历史会话读取。所有仿真使用当前 Node 进程中的 SQLite :memory:；未落盘脚本或数据库。

## 2. 结论

**DECISION: FAIL**

**ISSUES: R7SR-01、R7SR-02。**

r7 §1.3 三段脚本均可执行，全部 stdout 与 §1.4 的 41 行输出逐字一致。FR6-01 的 Y_OLD / P_NEW 差异、低优先级离场的 Y2、幂等重绑不登记及两条 selfheal 场景均成立。所选取、产品改法、断言和既有输出没有改变。

但本轮交付物是如实的行为后果文字。r7 §2 新增的压制持续条件漏掉既有证伪排除路径；§3 又把被幂等分支忽略的 P_REAL 入参写成账号现名。这两项可由同一绑定候选和同一内存模型直接证伪，不能以脚本中未打印对应字段或一审 PASS 豁免。

**REQUIRED_CHANGES:** 在新方案证据中如实修正这两项文字，并同步其覆盖指针和结论。无需为本报告两项发现改选、改产品行为、改断言或修改任何冻结原件；本席不执行整改。非阻断项只登记。

## 3. 阻断项

### R7SR-01：压制持续条件遗漏既有证伪路径

- **位置**：remediation-plan-r7.md:460 的“该压制持续到该来源下一次 setSourceName MERGE、setSourceNames REPLACE 快照、或账号再次入册为止”；:469 的消退条件说明。相关保留设计为 r5:370（currentSourceNames 排除证伪）、r4:133/:160（排除证伪、保留 falsifyAlias）。
- **现象**：把陈旧高优先级键的持续影响概括为等待来源写入或账号回归，遗漏了“该键所指名称被证伪，随后其他来源触发既有重算”的可达路径。这里无需改写 y 来源键，也无需 y 账号回归。
- **复现命令**：本节末公共命令中的 A-falsify 场景。先原样完成 FR6-01(false)，再对 A 的陈旧 y 名调用真实 falsifyAlias，最后按既定改法将 A 的 p 账号改名为 P_FINAL。
- **期望**：按 :460 的持续条件，y 键没有 MERGE/REPLACE、账号仍在 B，压制应尚未消退；授权材料应完整区分来源键存储态、有效解析结果和重算时点。
- **实际**：

~~~text
A-falsify {"sourceYIdBefore":1,"sourceYIdAfter":1,"yAccountArtist":2,"oldArtist":1,"sourceNames":{"ywiki":null,"y":null,"d":null,"p":"P_FINAL"},"currentName":"P_FINAL"}
~~~

y 原始键仍指向 id=1，y 账号仍属 B；currentSourceNames 已因证伪返回 y:null，p 改名后的标准名为 P_FINAL。对 y 无 MERGE/REPLACE、无重新入册，压制已经解除。:469 不能作为穷尽条件使用；其中所列 selfheal 输出只证明特定真值写入场景，不证明 :460 的持续条件完整。

- **违反**：AGENTS.md §4.4 的选择授权材料须有真实行为比较（与 FR6-01 同一判据）；最高要求第 1 项在本单“文字整改完整且可验证”的交付范围未满足。没有据此另判“不回清”取舍错误，也不把此发现扩为产品整改。
- **必要整改**：如实补充证伪排除与后续既有重算这一消退路径，明确键存续不等于持续参与解析；同步 :460/:469 的边界表述。

### R7SR-02：P_REAL 是被忽略的重绑入参，账号现名仍为清空串

- **位置**：remediation-plan-r7.md:487 的“账号现名 P_REAL 不进入标准名”；同段声称来自 §1.4 的逐字输出。该输出 :415 未打印账号 display_name，不能支持这个额外事实。
- **现象**：同画师、同 (platform, accountUid) 人工重绑在 binding.js:101—104 返回 manual。该分支既不 setSourceName，也不 updateAccount。P_REAL 没有落为账号现名。
- **复现命令**：本节末公共命令中的 B-account-actual 场景；对原 FR6-02 只增加返回行和数据库账号行 display_name 的只读打印。
- **期望**：若 :487“账号现名 P_REAL”属实，返回值和 repo.getAccount(id).display_name 应为 P_REAL。
- **实际**：

~~~text
B-account-actual {"input2":"P_REAL","returnedDisplayName":"","storedDisplayName":"","sourceP":"","currentName":null}
~~~

P_REAL 只是第二次请求的入参；账号行、返回行、来源键解析值均仍为 ''。names.js:8—11 的 falsy 跳过成立，但不能据此描述为“已落库的账号现名 P_REAL 被空来源键压制”。幂等重绑不更新账号名与不登记来源键是同一提前返回的两项后果，文字须同时如实。

- **违反**：AGENTS.md §4.4 的选择授权材料如实要求；最高要求第 1 项在本单可验证的文字整改范围未满足。这是行为说明错误，不是要求给幂等分支新增更新。
- **必要整改**：区分请求入参与落库现名，写明该场景 P_REAL 被忽略、账号名和来源键均仍为空。保留“不经幂等重绑自愈”和现有 rename/apply 场景，不扩登记面。

### 两项阻断的公共复现命令

在工作目录 PowerShell 执行以下完整命令。只读取 r7 代码块和当前候选，提取 r7 已公开的公共模型，再追加两个探针；没有任何文件写入。

~~~powershell
$OutputEncoding = [Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
$raw = [IO.File]::ReadAllText("artifacts/B03/remediation-plan-r7.md")
$fence = ([string][char]96) * 3
$blocks = [regex]::Matches($raw, $fence + 'js\n([\s\S]*?)\n' + $fence)
$domain = $blocks[0].Groups[1].Value
$common = $domain.Substring(0, $domain.IndexOf("console.log('===== SCRIPT A =====');"))
$probe = @'
import { falsifyAlias } from './src/server/identity/names.js';
{ const {db,repo}=freshReg(false); const a=repo.createArtist(),b=repo.createArtist();
  const y=writeBinding(repo,{artistId:a,platform:'y',accountUid:'y-1',displayName:'Y_OLD'}).account.id;
  const p=writeBinding(repo,{artistId:a,platform:'p',accountUid:'p-1',displayName:'P_OLD'}).account.id;
  writeBinding(repo,{artistId:b,platform:'y',accountUid:'y-1',displayName:'Y_OLD'});
  rename(repo,p,'P_NEW');
  const read=()=>JSON.parse(db.prepare('SELECT source_names FROM artist WHERE id=?').get(a).source_names);
  const beforeKey=read().y;
  falsifyAlias(repo,beforeKey);
  rename(repo,p,'P_FINAL');
  console.log('A-falsify',JSON.stringify({sourceYIdBefore:beforeKey,sourceYIdAfter:read().y,yAccountArtist:repo.getAccount(y).artist_id,oldArtist:a,sourceNames:repo.currentSourceNames(a),currentName:repo.currentName(a)}));
  db.close(); }
{ const {db,repo}=freshReg(false); const a=repo.createArtist();
  const first=writeBinding(repo,{artistId:a,platform:'p',accountUid:'p-1',displayName:''});
  const again=writeBinding(repo,{artistId:a,platform:'p',accountUid:'p-1',displayName:'P_REAL'});
  console.log('B-account-actual',JSON.stringify({input2:'P_REAL',returnedDisplayName:again.account.display_name,storedDisplayName:repo.getAccount(first.account.id).display_name,sourceP:repo.currentSourceNames(a).p,currentName:repo.currentName(a)}));
  db.close(); }
'@
($common + $probe) | node --input-type=module
~~~

## 4. 非阻断项

| 编号 | 事项、证据 | 为何非阻断 |
|---|---|---|
| NF7SR-01 | 一审 NFR7-01 / P3：新建同平台不同 UID 的真值名账号，可把空来源键改成 P_REAL2；currentName 仍 null。实测见 §6。 | 只写来源、不重算的 C 取舍未变。该探针没有使标准名立即恢复，不推翻 r7 已列两条 selfheal 场景；不能把这个窄结论泛化为账号落库现名已为 P_REAL。 |
| NF7SR-02 | 一审 NFR7-02：替代模型将来源键置 null，真实“删除键”是另一种存储态。 | P1 和删除键变体均证明在 currentSourceNames/resolveStandardName 下等价，两取向输出仍为 Y_OLD/P_NEW；本轮不验存储拓扑。 |
| NF7SR-03 | 一审 NFR7-03：denyCandidate 默认不建账号，但 createIndependentArtist=true 经 writeBinding→addAccount；binding.js:196—204。 | r5:408 已明确列入该绑定路径；没有越权新增来源登记入口，也不影响 FR6 场景。 |
| NF7SR-04 | 一审 NFR7-04：r7:35 保留 r4 §6.1，未整体列 §6.2；作废清单只点 :309。 | 继承灰区存在，但其余为验证命令；有效断言/无环测试/机械校验已有明确入口，本轮没有实质漏项。 |
| NF7SR-05 | 一审 NFR7-05：r7:458 的来源留存/证伪短标签与“不转述原文”的措辞边界。 | 按编号回 02 可核，未替代原件、未写宽 GM-005/243/294/295，也未自行锁定离场清除语义。 |
| NF7SR-06 | 一审 NFR7-06：四层文档与“单一入口”读取半径。 | 当前为证据只增不改的方案链；产品没有新增覆盖层或多权威实现。指针可定位真实改法，不能仅凭文档层数判产品“补丁套补丁”。 |
| NF7SR-07 | 一审 :21/:23/:25/:26 的报告 LF 数错误；:31 的 Get-Content 少计解释及 m01-tree 末尾 LF 声明不可复现；详情见 §6。 | SHA256、字节和核心探针均能复现，候选绑定没有失效。此项降低其“实测数字”声明的可信度，但不单独阻断方案；一审 PASS 被两项正文错误推翻。 |
| NF7SR-08 | r7:461/:473/:539 将新增写入动机直接等同违反第 3/5 项；:491/:496 对新增真值判定的排斥亦过度。 | 多个真实业务调用点可共用一个权威实现；真实空名判定也非当然违反第 4 项。不过来源事实生命周期独立于绑定关系仍是已标明的语义理由，不必因此改选或重设计。本项只登记论证边界。 |

以上均不要求整改，不作为本轮 PASS 附加条件。

## 5. 对一审 NFR7-01…06 的逐条裁定

| 一审项 | 二审裁定 | 依据与限度 |
|---|---|---|
| NFR7-01 | **维持非阻断** | P3 输出复现；“新账号绑定覆写来源键”与“标准名已恢复”须区分。原 P3 未使 currentName 由 null 变真值。r7:487 的账号现名错误另列 R7SR-02，不以此项豁免。 |
| NFR7-02 | **维持非阻断** | P1、删除键替代变体都复现相同解析/标准名输出；存储态不同但未污染 FR6-01 比较。 |
| NFR7-03 | **维持非阻断** | 真实调用链属于 r5:408 明列范围；未出现非绑定路径被模型额外登记的反例。 |
| NFR7-04 | **维持非阻断** | §6.2 指针灰区未新增有效断言遗漏；r7 未扩大此灰区。 |
| NFR7-05 | **维持非阻断** | 短标签的实质可回 G-CAND-78 核对；四条 GM 的要求未被改变。 |
| NFR7-06 | **维持非阻断** | 未增加产品权威实现；证据链与产品结构不能等同。两项事实错误须收口，但不要求重写全部历史方案。 |

没有因一审将其列非阻断而默认接受；六项均重核。两项新增阻断来自其未识别的正文事实错误，不是把这六项任意升级。

## 6. 独立复放与一审可信度

### 6.1 原样脚本复放

Node v24.21.0，SQLite :memory:。直接从绑定 r7 提取三个 js 代码块，分别在三个独立 stdin Node 进程运行；B/C 的 fs.readFileSync overlay 不共享。三进程 exit 均为 0。拼接 B/C 标题后，整个 stdout 与 r7 §1.4 text 块逐字比较结果：**true**。

可复放命令（各代码块均已核查为读取文件、内存库和进程内模型）：

~~~powershell
$OutputEncoding = [Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
$raw = [IO.File]::ReadAllText("artifacts/B03/remediation-plan-r7.md")
$fence = ([string][char]96) * 3
$blocks = [regex]::Matches($raw, $fence + 'js\n([\s\S]*?)\n' + $fence)
$actual = @()
for ($i=0; $i -lt $blocks.Count; $i++) {
  if ($i -eq 1) { $actual += '===== SCRIPT B =====' }
  if ($i -eq 2) { $actual += '===== SCRIPT C =====' }
  $actual += @($blocks[$i].Groups[1].Value | node --input-type=module)
  if ($LASTEXITCODE -ne 0) { throw "node replay failed" }
}
$claim = [regex]::Match($raw, $fence + 'text\n([\s\S]*?)\n' + $fence).Groups[1].Value
($actual -join [char]10) -ceq $claim
~~~

脚本 A 全部 10 行实测如下，没有只抽测 B01：

~~~text
R4 E01a WIKI_NEW
R4 E01b Y_NAME
R4 E02 {"formerNames":["Y_OLD"],"platformNames":["P_NEW","Y_NEW"]}
R4 B01-bind-only {"expected":"Y_BOUND","actual":"P_NEW","sourceNames":{"ywiki":null,"y":null,"d":null,"p":"P_NEW"}}
R4 541 {"currentName":"Y名","searches":[[1],[1],[1]]}
R5 E01a WIKI_NEW
R5 E01b Y_NAME
R5 E02 {"formerNames":["Y_OLD"],"platformNames":["P_NEW","Y_NEW"]}
R5 B01-bind-only {"expected":"Y_BOUND","actual":"Y_BOUND","sourceNames":{"ywiki":null,"y":"Y_BOUND","d":null,"p":"P_NEW"}}
R5 541 {"currentName":"Y名","searches":[[1],[1],[1]]}
~~~

| 脚本/场景 | 本席实测输出 | 与 r7 对比 |
|---|---|---|
| D / U2-replace-before | {"ywiki":"WIKI_OLD","y":null,"d":null,"p":"P_OLD"} WIKI_OLD | :401 一致 |
| D / U2-replace-after | {"ywiki":null,"y":null,"d":null,"p":"P_NEW"} P_NEW | :402 一致 |
| D / U2-former-row | {"pResolvesTo":"Y_OLD","rowKind":"former","rowSource":"y","isFalsified":0} | :403 一致 |
| D / U1-source-immutable | {"source":"p","kind":"current"} | :404 一致 |
| E | {"formerNames":["P_OLD","Y_OLD"],"platformNames":["P_NEW","Y_NEW"]} | :406 一致；被否替代仍不合 E02 期望 |
| empty-register | {"settledNameIsEmpty":true,"rowKind":"alias","currentSourceP":"","isFalsy":true,"currentName":null} | :408 一致 |
| A-no-clear | {"leaveClear":false,"sourceNames":{"ywiki":null,"y":"Y2","d":null,"p":"P_OLD"},"currentName":"Y2"} | :409 一致 |
| A-alt-clear | {"leaveClear":true,"sourceNames":{"ywiki":null,"y":"Y2","d":null,"p":null},"currentName":"Y2"} | :410 一致 |
| FR6-01 false | {"currentName":"Y_OLD","sourceNames":{"ywiki":null,"y":"Y_OLD","d":null,"p":"P_NEW"}} | :412 一致 |
| FR6-01 true | {"currentName":"P_NEW","sourceNames":{"ywiki":null,"y":null,"d":null,"p":"P_NEW"}} | :413 一致 |
| FR6-02 | {"skipped2":false,"created2":false,"sourceP":"","currentName":null} | :415 一致 |
| selfheal-rename | {"sourceP":"P_REAL","currentName":"P_REAL"} | :416 一致 |
| selfheal-apply | {"sourceP":"P_APPLY","currentName":"P_APPLY"} | :417 一致 |
| B，7 行 | account/artist/name/candidate 均仅 account-guard.js；old-file-scope=ENOTDIR；old-zero-selfproof 仍 account-guard.js；fixed 仅 schema-negative.test.js | :419—425 全部逐字一致 |
| C，3 行 | export-const-uiState=[]；dead-fields=[]；uiState-only=["src/web/shell/store.js"] | :427—429 全部逐字一致 |

另从 r5 原始 powershell 块提取 Node 正文，直接复放 A/B/C；D 拼接原 A 的 fresh 公共段。分别 exit 0，输出与 r7 对应部分一致。E 按 r5:443—447 的 bind 后增加重算模型复核，得到上表原值。r5 中 Y? 与当前 UTF-8 的 Y名差异已有明确显示口径说明，三路检索均 [[1],[1],[1]]；没有据此误报行为改变。

### 6.2 一审 P1/P2/P3 与 grep 抽验

本席独立运行了超过三项实质抽验，以下不是抄录一审结论：

| 探针 | 本席实测 | 结论 |
|---|---|---|
| P1，真实 repo.getName(null) | null | 一审 :57/:79 支持成立 |
| P1，原始 source_names={"y":null} 与 {} | 两者 currentSourceNames 都为 {"ywiki":null,"y":null,"d":null,"p":null}，resolveStandardName 都为 {"name":null,"source":null} | 解析等价，存储不等价 |
| P2，在 reassignAccount overlay 尾部加 recomputeStandardName(repo,from)，再运行原 fr601 两取向 | false→Y_OLD；true→P_NEW，完整 JSON 与 :412/:413 一致 | 一审“补旧画师重算输出不变”成立 |
| 删除键变体，将 r7:170 改为内存模型中的 delete next[platform] 再 put | false→Y_OLD；true→P_NEW，完整 JSON 不变 | null 建模未污染核心比较 |
| P3，新 p-2 账号真值绑定 | {"before":{"sourceP":"","currentName":null},"after":{"skipped":false,"created":true,"sourceP":"P_REAL2","currentName":null}} | 一审 P3 原输出成立，标准名未重算 |
| binding.js 三方法 grep | setCurrentName / recomputeStandardName / setSourceName = 0 命中 | 当前候选事实成立；不是已实现登记的证据 |
| addAccount 调用 | binding.js:140 唯一产品调用点；repository.js:117 为定义 | overlay 的绑定登记范围可追溯 |
| 幂等与 falsy 分支 | binding.js:101—104、names.js:8—11 逐行实读并复放 | 分支事实成立，但 :487 多推了一项错误的账号现名事实 |

P2 可在 §3 公共命令定义的 $common/$domain 上继续执行：

~~~powershell
$line = 'if (clearOnLeave) put(from, { ...read(from), [platform]: null });'
$p2 = $common.Replace($line, $line + [char]10 + '    recomputeStandardName(repo, from);')
$start = $domain.IndexOf('function fr601(clearOnLeave)')
$end = $domain.IndexOf("console.log('===== FR6-02 =====');")
($p2 + $domain.Substring($start, $end-$start)) | node --input-type=module
~~~

### 6.3 一审的错误测量记录

哈希和字节绑定可复现；其 LF 表及控制台解释不能整体采信：

| 文件 | 一审宣称 LF（:21/:23/:25/:26） | 本席原始 LF 字节数 |
|---|---:|---:|
| r6 一审 | 90 | 117 |
| r5 一审 | 89 | 112 |
| r4 二审 | 333 | 405 |
| 代码二审 | 291 | 356 |

m01-tree 有 **40 个 LF、41 个逻辑行、末字节 48（字符 0）**，末尾无 LF；一审 :31 称原始 LF=41、末字节 LF 不实。一审同段称 PowerShell 5.1 Get-Content 将 r7/r6/r5/r4 少计为 451/141/505/218；本机 PowerShell 5.1.19041.6456 实测为 **545/238/649/347**，与实际方案行数一致。r7 js 块正文实际为 195/42/24 行；一审 :65 记 195/43/25，后两者是 split 末尾空项一类计数差，不能称正文行数。

可复现原始 LF 计数：

~~~powershell
$paths = @("artifacts/B03/remediation-plan-r6-first-review-r1.md","artifacts/B03/remediation-plan-r5-first-review-r1.md","artifacts/B03/remediation-plan-r4-second-review-r1.md","artifacts/B03/code-second-review-r1.md","artifacts/B03/candidates/m01-tree.txt")
foreach ($p in $paths) {
  $b = [IO.File]::ReadAllBytes($p)
  [PSCustomObject]@{Path=$p; LF=@($b | Where-Object {$_ -eq 10}).Count; Last=$b[-1]}
}
~~~

一审 :96/:129 的“无新增阻断”不可维持：它在已掌握真实提前返回和证伪排除的情况下，漏核了正文新增概括的真实后果。重复跑同一组未打印账号现名的输出，不能证明该字段的额外陈述。

### 6.4 一审 §10 未核验项的裁定

- fill.json、rule-table.md、construction-plan、r3 本轮未变化；本单不审代码或重新验收 196 条落地，未逐字重读这些基线内容不构成额外阻断，不能借此要求扩批。
- 旧报告按关联编号抽读、02 未全读 1108 条，与本轮明确候选全文审核并不冲突。所涉四条 GM 与 G-CAND-78 必须回原件，本席已核；没有通过相邻规则自行锁定“离场清除”。
- m01-tree 41 项本席逐项重算：41 match、0 mismatch；一审这一项可信。B/C 本席已独立复放，输出可信。
- 本轮会改变结论的必要核查是“r7 当前正文事实是否为真”，不是上述未读基线材料。账号行显示名、currentSourceNames 的证伪排除及后续重算都在已声明审核范围中；缺少相应字段/路径的探针不能缩窄授权材料的如实义务。两项阻断均无需读历史会话或旧工程即可发现。

## 7. 合并指针、最小 delta 与 02 核验

| 核查对象 | 核验结果 |
|---|---|
| r4 被 r5 作废六组位置 | r4:164、:206—207、:215、:236、:242、:309 均存在，分别有 r5 §5/§6/§7 对应修订；无误列业务改法。 |
| r5 被 r6 补标位置 | r5:408/:410/:415 与实际原文相符；A/B/C 未改所选取。 |
| r6:161 / r6:183 | r7 §2/§3 覆盖关系可定位。两条旧失实主张已否定；本轮两项新增不实另列 R7SR-01/02。 |
| r6:156 | r7:455/:457/:506 明确随 A 标签收窄；不是被漏修的第三个业务决定。“伴随”这一文档结构定性无须另标产品 [选择]。 |
| 行为后果段完整范围 | r7:463 明确替换 r6:159—162。r7:509 保留的理由1/理由3/替代概述是 r6:155/:157/:158，没有重新保留已覆盖的 :159—162。 |
| r7 §0.2 可施工性 | 有效改法与替代关系可定位；r4 §6.2 灰区维持 NF7SR-04。不能把 r7 的两项错误说明继续当成已获 PASS 的授权事实交付编码席。 |
| 改法/断言/脚本边界 | r4/r5/r6 文件哈希未变；r7 未新增落地断言或产品调用面；A/B/C/D/E 与 r6 三场景输出保持。freshReg 的 clearOnLeave 仅为比较模型参数。 |
| 三个 [选择] 与验收 | A 不回清、B 登记空名、C 只登记不重算保持；未写入任何新断言或通过条件。r5 §6/§7 的验收断言不因本轮改变。 |
| P3 边界、覆盖计数、r7 §5 不处理清单 | 均是取证解释或既有范围登记，没有新增未标产品语义决定；“本轮不处理”不能豁免本轮正文真实错误。 |

02 原件核验路径：_intake/extracted/R275_D018/02_现行规则原件_已修正/GM_F01.json，数组 list[4]=GM-005、list[25]=GM-243、list[26]=GM-294、list[27]=GM-295。按四条各自的名称优先级、最新 YWiki、旧名检索、悬停保留要求核对，r7 §2/§3 未新增或改写这些规则；原件没有替“账号离场是否删除来源键”作决定，因此继续由已标 A 选择承担。

G_CURRENT_EFFECTIVE_CLEAN.json:477 的 G-CAND-78（规则正文 :480）提供证伪后排除及来源留存的依据；结合 r5:370 的既定读取语义，R7SR-01 的证伪反例属于已有设计路径。这里不另发明自愈规则。

候选树：m01-tree 登记 41 项全部 size/hash 一致。机械校验在写报告前独立运行，exit 均 0：PASS V1–V7、PASS SCHEDULE（55 项 / 1120 条）、PASS BATCH-TABLE B03（196 条）。这些覆盖性结果不替代正文事实审核或功能验收。

## 8. 五项逐条表态

表态限本单方案文字整改与其一审结论；不把旧代码 FAIL 转成 PASS。

| 项 | 表态 | 理由 |
|---|---|---|
| 1 功能完整 | **FAIL（本单交付范围）** | 既有 seq/断言/输出未减少，但应如实完成的两处行为后果文字仍含可证伪陈述，不能宣布本轮整改逐条可验证地收口；对应 R7SR-01/02 与 AGENTS.md §4.4。 |
| 2 模块化 | **PASS** | 未新增产品依赖或职责；领域模型可脱离 UI 在内存库复放。 |
| 3 禁止补丁套补丁 | **PASS** | 产品仍按既有职责共用来源登记、读取和重算权威；没有以新增代码旁路完成本轮文字修正。NF7SR-08 的过度论证不改变该结构事实。 |
| 4 禁止给不存在的东西加判定、校验 | **PASS** | 空名、幂等返回、证伪排除均真实可达；本轮未新增产品判定、回退、公开面或验收断言。 |
| 5 必须留下良好的修改空间 | **PASS（结构范围）** | 本轮所需修正可留在现有两个说明单元，来源事实不增加第二存储权威；不要求改选、扩登记或改历史原件。 |

**最终结论：FAIL。** 两项阻断均可在当前绑定哈希下第三人复现；一审 FIRST_REVIEW_PASS 不予维持。其余发现只登记，不增加整改要求。
