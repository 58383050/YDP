# Pixiv 登录、端口资格与画师发现

2026-12-13，北京时间。基线 4a81775b48072b546c8c38d962a04e9e060a3e7b。执行席定向排查，seq 1098（S08-3/Pixiv，B02），联查 B03 发现和 B04 端口池。仅以 DatabaseSync(readOnly:true) 或 SQLite mode=ro + query_only 读取实库，另读本机两个 GET 接口和事实日志。没有重启服务、主动向外站发起核验、写生产库或提交。测试使用隔离库和本机模拟站。

## 结论与证据边界

**已修复两处会使 P 发现停滞的缺陷。历史上第一次失败的响应没有留存，不能确定两处缺陷在这次生产运行中各占多少。** 取证结束时画师绑定、候选、作品来源表的 P 行仍均为 0。新代码尚未进入正在运行的进程，不能据隔离测试声称实库已恢复。

|登录记录|平台凭据与最近事实|端口及现场状态|
|---|---|---|
|#2|active，Cookie 可解密，PHPSESSID 有非空会话段，UID 与账号相符。15:07:57 login_invalidated，15:35:42 重新 login_bound，GET 现为 valid。|7911 关联已存账号，端口和平台 Cookie 相同。15:32:41 最近出口观测 verified=1。|
|#3|active，同样通过本地格式、解密和 UID 对照。15:31:15、15:32:09 login_bound，GET 现为 unknown。|7912 独立保存的端口 Cookie 与平台 Cookie 不同，UID 相符。15:39:28 最近出口观测 verified=1。|

凭据模型没有独立 OAuth token 字段。P 使用 PHPSESSID，登录核验还须首页 self.userId 或 id 与 UID 一致（src/server/platform/accounts/pixiv-session.js:14–29,32–55）。导入成功后才保存（login.js:107–133,158–185）。读面按失效事实、当前会话或当前凭据版本核验记录判定（platform/routes.js:23–29，accounts/login.js:313–318，stored-session.js:15–23）。#3 的 unknown 没有证明 Cookie 已过期。未输出真实 UID、Cookie、密钥或 IP。

`netstat -ano -p tcp` 见 127.0.0.1:3001 LISTENING 4292，`(Get-Process -Id 4292).StartTime.ToString('s')` → 2026-12-13T15:07:46。#2 失效时 #3 尚未创建。main.js:155–170 在重新登录后核验端口并恢复启动查新，未直接唤醒画师发现。不能从时间差推断 #2 的密文当时已删除。

`(Invoke-RestMethod http://127.0.0.1:3001/api/dashboard/ports).pixiv | Select-Object -First 2 port,status,isolation,cooldown,last429,states,run` → 7911、7912 均 idle / unique，cooldown、last429、observedAt 均 null，pixivState unknown，run.ok、429、4xx、5xx、network_error 均 0。7912 历史有 10 次出口 network_error，最后一次 12:55:47，晚些时候已成功。7914 有出口冲突，未分配给这两个账号。出口观测与会话资格各自独立（crawl/port-observer.js:301–339，platform/port-qualification.js:60–119）。现场没有这两口正在冷却的证据。

startup-identity.js:43–58,87–109,139–151 直接调用 pool.run，未接入作品抓取的 taskRecorder（platform/works/record-fetcher.js:47）。失败只按来源与结果去重写 console.warn。log_entry 中 startup identity 为 0，端口表也没有 7911–7918 的 request 行。**面板零计数不能证明发现没发请求**，也不能据此认定 401、403、429、代理异常或具体跳过次数。

## 作品与回链

在项目根目录执行下列 PowerShell，SQL 的输出依次为 (0,0,0,0)、(D,5475,2,2566)、(Y,47648,3507,21508)。后两列分别为 artworks 与 pximg URL 子串命中数。

```powershell
@'
import sqlite3
c=sqlite3.connect('file:.data/r275.db?mode=ro',uri=True)
c.execute('pragma query_only=on')
print(c.execute("""select (select count(*) from account where platform='P'),
 (select count(*) from binding_candidate where platform='P'),
 (select count(*) from work_source where source='P'),
 (select count(*) from port_observation where kind='request' and port between 7911 and 7918)""").fetchone())
print(c.execute("""select source,count(*),sum(origin_url like '%pixiv.net/artworks/%'),
 sum(origin_url like '%pximg.net/%') from work_source group by source""").fetchall())
'@ | python -B -
```

以下复核按仓内解析器计数。文件行、来源行和去重 PID 分开统计。输出为可解析直链 Y 27842、D 2736，present 文件 P 17186、D 105、Y 7060，其中 Y 1167、D 23 个文件可按来源号匹配上述回链。Y 1155913 → P 116507246。全量阶段 P 本站取样为 816 个画师、15749 个不同 PID、1615 个样本且样本 PID 均不同。pending 仅影响额外回链样本，不改变 P 本站首批取样（startup-samples.js:7–54）。

```powershell
@'
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {decryptCredential} from './src/server/platform/accounts/credential-cipher.js';
import {pixivSessionUid} from './src/server/platform/accounts/pixiv-session.js';
import {workLinkOf} from './src/server/platform/source-url.js';
import {parseFileWork} from './src/server/library/naming.js';
import path from 'node:path';
const db=new DatabaseSync('.data/r275.db',{readOnly:true});
const all=s=>db.prepare(s).all();
const key=readFileSync('.data/credential.key','utf8');
const facts=readFileSync('.data/platform-facts.jsonl','utf8').trim().split('\n').map(JSON.parse);
for(const a of all("select * from platform_account join platform_credential on id=account_id where platform='P'")){
 const c=decryptCredential(key,a);
 const p=all("select * from port_account").find(p=>p.saved_account_id===a.id||p.account_uid===a.account_uid);
 const pc=p.cipher?JSON.parse(decryptCredential(key,p)).cookies:c;
 console.log(a.id,a.status,!!c,pixivSessionUid(c)===a.account_uid,/PHPSESSID=[1-9]\d*_[^;]+/.test(c),p.port,pixivSessionUid(pc)===a.account_uid,pc===c,new Date(a.updated_at),facts.filter(x=>x.platform==='P'&&x.accountUid===a.account_uid).map(x=>[x.type,x.at]));
}
const links=new Map(),counts={},local={},hits={};
for(const w of all("select source,source_pid,origin_url from work_source")){
 const l=workLinkOf(w.origin_url);
 if(l?.source==='P'){links.set(w.source+':'+w.source_pid,l.workId);counts[w.source]=(counts[w.source]??0)+1}
}
for(const f of all('select rel_path from local_file where present=1')){
 const w=parseFileWork(path.basename(f.rel_path)); if(!w)continue;
 local[w.source]=(local[w.source]??0)+1;
 if(links.has(w.source+':'+w.sourcePid))hits[w.source]=(hits[w.source]??0)+1;
}
console.log(counts,local,hits,links.get('Y:1155913'));db.close();
'@ | node --input-type=module
@'
import {DatabaseSync} from 'node:sqlite';
import {localWorks} from './src/server/identity/startup-samples.js';
const db=new DatabaseSync('.data/r275.db',{readOnly:true});
const states=await (await fetch('http://127.0.0.1:3001/api/platform/accounts')).json();
for(const a of states.filter(a=>a.platform==='P'))console.log(db.prepare("select id from platform_account where platform='P' and account_uid=?").get(a.accountUid).id,a.loginState);
let artists=0,ids=new Set(),samples=0,files=new Set();
const stmt=db.prepare('select rel_path,present,content_key as contentKey from local_file where artist_id=? order by id');
for(const {id} of db.prepare('select id from artist').all()){
 const p=(await localWorks(stmt.all(id),{pending:[]})).get('P');
 if(p){artists++; samples+=p.samples.length;for(const x of p.samples)ids.add(x.id);for(const x of p.all)files.add(x.id)}
}
console.log({artists,samples,uniqueSamples:ids.size,uniquePids:files.size});
db.close();
'@ | node --input-type=module
```

第一段账户输出顺序为内部行号、状态、Cookie 非空、UID 匹配、会话段非空、端口、端口 UID 匹配、两份 Cookie 相等、更新时间、登录事件。实测 #2 active true true true 7911 true true，#3 active true true true 7912 true false。第二段账户实测 2 valid、3 unknown。

## 从线索到画师账号

- wiring/startup-jobs.js:30–55,74–81 与 identity/startup-samples.js:67–86 先核待办，完整发现等待图库核查成功。identity/startup-discovery.js:282–303,354–400 在优先阶段跳过 P 本站，完整阶段重新读取本地文件，已有 Y/D 绑定仍可继续找 P。work_source 中的 URL 没有直接写绑定的权限。
- identity/input-resolve.js:245–272 从当轮 Y/D 作品核验取 originUrl。identity/cross-source-evidence.js:5–35 对直链取 PID，对短链复核终点。P 本地文件和回链走同一作品核验。platform/adapters/pixiv.js:88–106 核对响应作品 ID，再交 input-resolve.js:163–181 提取数字作者 UID。画师页线索另走 startup-discovery.js:213–238 和 startup-identity.js:139–151。没有作者证据不能拿 PID 或登录 UID 建候选。
- startup-discovery.js:46–137,243–264 合并作者、归属与人工决定，跨站独立证据不足时可留候选。失败项进延迟队列，成功项同轮复用（:377–384,416–422）。因此“绑定和候选都为零”无法单用自动绑定的数量门槛解释。

## 红态、修改与绿态

1. 原 platform/authorization.js:16–22 按 id 返回第一条可解密凭据。port-pool.js:142–151 严格匹配账号，request-chain.js:7–10 取不到口就返回 no_eligible_port。第二个账号即使有合格口也用不上。现 authorization.js:16–27 按原顺序优先选择已有合格口的活动凭据。全部尚未合格时保留原首个身份，供 :45–49 补捞触发资格核验。实际发包仍只使用池授予的同账号 Cookie，未改冷却、轮换或请求链。
2. 原 wiring/startup-identity.js:49,61–64 遇到缺授权或 no_eligible_port 就锁住整轮 P，直到全部画师遍历结束后退避才清除。现 :43–65,75–82,139–146 将两者作为当前项可重试的本地条件，后续新作品或画师链接重新取授权。已失败的同一 PID 仍在延迟轮复核。服务器 requires_login、401、403、429 和 Retry-After 的暂停保持原状。[选择] 沿用下一项查询和已有延迟重试，避免登录回调另起并行扫描。没有新增即时重扫，因此已遍历完的项目仍可能等待退避。

`node --test tests/integration/identity/1098-startup-pixiv-authorization.test.mjs` 在改产品代码前 tests 4 / pass 1 / fail 3。missing login 与 no eligible port 两例在退避前均为 0 !== 1，双账号例报 qualified second login was skipped。429 对照通过。修改后 tests 4 / pass 4 / fail 0。两种恢复路径都先留候选再补核并绑定作者 610，双账号用例由 7912 完成两次请求，429 首轮只发一次。

```powershell
$files = @(Get-ChildItem tests/integration/identity,tests/integration/platform,tests/unit/identity,tests/unit/platform -Filter '*.test.mjs' -Recurse -File -ErrorAction SilentlyContinue | ForEach-Object FullName); "FILES=$($files.Count)"; node --test --test-concurrency=2 @files
```

实跑 51 文件，212 tests / 212 pass / 0 fail / 0 skipped，42090 ms。包含 1098-cross-source-discovery、1098-artist-links、1098-c28-link-arbitration、1098-port-credentials 及实际启动场景。未跑无关全仓测试，未作独立审核或终局勾选。

```powershell
$ErrorActionPreference='Stop'
python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip | Select-Object -Last 2
foreach($v in 'batch-plan','schedule','batch-table','readers'){ if($v -eq 'batch-table'){node tools/verify-batch-table.mjs B02 | Select-Object -Last 1}else{node "tools/verify-$v.mjs" | Select-Object -Last 1}
"exit=$LASTEXITCODE" };node tools/verify-batch-table.mjs B03 | Select-Object -Last 1
"CODE_COUNT=$(@(Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 -and $_.Extension -match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$' }).Count)"
node tools/verify-batch-table.mjs B04 | Select-Object -Last 1
```

改前、改后需求包 PASS_PACKAGE_CHECKS_ONLY，PASS V1–V7，PASS SCHEDULE（55 项 / 1120 条 / 后发 19），PASS BATCH-TABLE B02、B03，PASS ZERO-READER keys=2153。改后另核 B04 PASS。按钩子代码扩展名 CODE_COUNT=0，未过滤时有 101 PNG、2 JSON 超 20000 B。authorization.js 3785 B，startup-identity.js 9239 B，新测试 3084 B。git diff --check 无输出。执行 `node tools/export-contract.mjs --seqs 1098 --out <临时目录唯一文件>.json` 得 modules=524 seq=379/1 missing=0 state=33，seqTests.1098 含本次新文件。快照仅作检索，未覆盖仓内历史证据。

## 第 2–5 项自证

2. 授权选择只调用现有 login.cookiesFor、ports.hasQualifiedPort，暂停判定留在启动编排。没有深读端口状态、继承、新增全局可变状态或超限文件。测试脱离 UI。
3. 直接修改授权选择和发现暂停的原实现，未增加第二套池、凭据校验、回填脚本或人工绑定旁路。
4. 两个改动分别由真实 pool.run 无口和登录恢复用例触发。无新增公开面。首个身份仍由现有补捞入口消费，未伪造合格状态。
5. 资格、冷却和作者归属仍分别由原池及身份仲裁维护。改动限于两个既有模块和一个测试文件，未重复保存账号、回链或业务状态。

