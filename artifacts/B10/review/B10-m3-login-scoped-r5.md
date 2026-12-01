SCOPED_REVIEW: PASS

# B10 M3 退出链 r5 增量复审

派单候选 `FILE=1205 BYTES=85762 SHA=73d6f808e80e97e08ef0db56f75db2f95fe30ac9cd32f4458ea2be559cb2acb1`。

## 1. 候选、差异与范围

已读 r4 审核 §3–5、`artifacts/B10/m3/login-shutdown/f04.md` 和 `REVIEW.md` §1–4。复审限 F04、r4→r5 导入差异及直接消费者。施工席的 Bash、PowerShell、Grep 均报 `uv_spawn`，其文档未提供候选运行结果。

`node D:/tmp/b05-fp.cjs` 与派单吻合。按同一清单算法，只在内存将 `tests/integration/lifecycle/1105-exit.test.mjs:10–11` 恢复为 r4 的三条导入，重算精确得到 r4 指纹：

```text
R5_IMPORT_DIFF {"file":1205,"bytes":85762,"r5":"73d6f808e80e97e08ef0db56f75db2f95fe30ac9cd32f4458ea2be559cb2acb1","reconstructedR4":"1320021c19e301b39874fdf87ff2d60dd52f0106d2143c760e1eef3388e1138c","onlyImportBlock":true,"sameChromeLauncher":true,"sameCdpBrowser":true}
```

该结果在候选指纹口径下验证只发生测试导入段替换。生产退出、登录、浏览器模块及恢复用例和夹具均维持 r4 候选中的字节。

## 2. 退出集成与隔离实跑

在仓库根用 Node v24.21.0 运行：

```powershell
node --test --test-concurrency=1 tests/integration/lifecycle/1105-exit.test.mjs tests/integration/lifecycle/1105-exit-recovery.test.mjs tests/unit/web/1105-exit-confirm.test.mjs tests/unit/web/exit-flow.test.js tests/integration/server/lifecycle.test.js
```

实际 **25 pass / 0 fail / 0 skip，exit 0**。两份 1105 集成共 18 条，另有 1 条 1105 前端确认及 6 条退出回归。实际后端子进程退出、SSE 断开且未自启的 1105 用例通过。

原样复跑 r4 §5 的 **F03 原反例与恢复观察**（从既有报告读取 PowerShell 内的 JavaScript，送入本轮隔离 Node）：

```text
R4_F03 {"namedPass":1,"oldTestModuleLoads":0,"cachedHandle":false,"sameReal":true,"launchRestored":true,"fsRestored":true,"leakedGlobal":false,"seen":[{"phase":"inside","realFile":true,"launchMockActive":true},{"phase":"after","realFile":true,"launchMockActive":false}]}
```

探针 exit 0。旧 data URL 在用例内未加载，用例后的同地址无句柄。真实包模块命名空间、外层解析观察器和两个被临时替换的属性均恢复。输出保留探针原标签 `R4_F03`，上列数值系 r5 候选实跑。

`CODE_COUNT=0`（对 `src,tests` 以钩子扩展名及 `Length -gt 20000` 过滤）。两份 1105 集成和夹具依次为 14133、5035、5086 B。生命周期三文件检索无第三方内部导入路径、data URL、进程级解析钩子及全局替身句柄。

## 3. F04 接口依赖与关闭契约

**F04 已关闭。** `1105-exit.test.mjs:10–11` 将安装版 `CdpBrowser`、`ChromeLauncher` 统一从 `puppeteer-core` 包根静态导入，静态装载仍先于 `:270–273` 的用例替身。旧的两个 `internal/` 文件路径均已退出测试依赖。在安装版 25.16.0 上独立比对两个对象，包根与旧路径读到的 `CdpBrowser`、`ChromeLauncher` 都是同一个类。测试保持针对安装版类的行为，证据范围是本指纹所用安装版本。

`useBrowser` 的直接调用方 `launchedChrome` 与 `swallowingChrome`（`:277–300`）共覆盖五条启动器测试（`:310,319,327,349,363`），本候选全部实跑通过。它们验证导航/取页失败移交句柄、关窗拒绝能重试、取消与在途初始化联动，以及库吞错不能绕过实际退出事件。读链复核 `src/server/platform/accounts/browser.js:23–45` 仍从包根进入 Puppeteer，仅操作自己启动的 ChildProcess，等待其退出，初始化失败会移交同一个关闭口。`login.js:221–229,348–358` 继续共享在途关闭并在拒绝后释放重试。恢复文件的等待另一窗口及等待真实在途导入两条通过。

| 项目 | 本轮核对 |
| --- | --- |
| 功能完整 | 1105 的直接用例和两份集成归属保留，测试与隔离反例均有实跑。 |
| 模块化 | 新增依赖经包根导出，直接消费者的对象身份一致。测试替身随受控退出验证职责而存在，无新生产模块、继承或持久状态。大小机检通过。 |
| 禁止补丁套补丁 | 包导入收敛为一处，运行走既有关闭权威链。 |
| 禁止无用判定 | 只替换导入，现有两类实际被消费者使用，未加新生产调用口或分支。 |
| 修改空间 | 两类的来源合并一处，替身与恢复机制保持既有调用关系。 |

无新增阻断。F04 从 r4 首报至 r5 已闭合，F03 状态复测通过，无连续三轮未闭合的根因。

## 4. 判定、边界与可复跑探针

**SCOPED_REVIEW: PASS。** F04 关闭，F03 隔离复测通过，无范围内新增阻断或熔断。本轮五条启动器回归使用受控浏览器和进程替身，真实后端退出与 SSE 已由候选测试验证。实体 Chrome、Chromium 子进程树及批次门禁未重跑。仅写本报告，未提交、未接生产。

以下命令均在仓库根执行。

### 原 F03 探针

```powershell
$l=Get-Content -Encoding utf8 -LiteralPath 'artifacts/B10/review/B10-m3-login-scoped-r4.md'
$a=[Array]::IndexOf($l,"@'")
$b=[Array]::IndexOf($l,"'@ | node -",$a+1)
if ($a -lt 0 -or $b -le $a) {throw 'Probe block missing'}
$l[($a+1)..($b-1)] -join "`n" | node -
exit $LASTEXITCODE
```

### 指纹差异与类身份

```powershell
@'
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
const path='tests/integration/lifecycle/1105-exit.test.mjs';
const current=readFileSync(path,'utf8');
const nextImport=[
 "// 静态导入也让真实库在启动器用例替换 fs.existsSync 之前装载完。",
 "import { CdpBrowser, ChromeLauncher } from 'puppeteer-core';"
].join('\n');
const oldImports=[
 "import 'puppeteer-core'; // 真实库先装载完：启动器用例会替换 fs.existsSync",
 "import { CdpBrowser } from 'puppeteer-core/internal/cdp/Browser.js';",
 "import { ChromeLauncher } from 'puppeteer-core/internal/node/ChromeLauncher.js';"
].join('\n');
assert.equal(current.includes(nextImport),true);
const sha=b=>createHash('sha256').update(b).digest('hex');
const paths=[];
const add=dir=>{for(const e of readdirSync(dir,{withFileTypes:true})){
 const f=dir+'/'+e.name;
 if(e.isDirectory())add(f); else paths.push(f);
}};
add('src');add('tests');paths.sort();
const rows=bytes=>paths.map(f=>{
 const b=f===path?bytes:readFileSync(f);
 return sha(b).slice(0,16)+' '+String(b.length).padStart(8,' ')+'  '+f;
}).join('\n')+'\n';
const live=rows(Buffer.from(current));
const prior=rows(Buffer.from(current.replace(nextImport,oldImports)));
const results={file:paths.length,bytes:Buffer.byteLength(live),r5:sha(live),reconstructedR4:sha(prior)};
assert.equal(results.r5,'73d6f808e80e97e08ef0db56f75db2f95fe30ac9cd32f4458ea2be559cb2acb1');
assert.equal(results.reconstructedR4,'1320021c19e301b39874fdf87ff2d60dd52f0106d2143c760e1eef3388e1138c');
const p=await import('puppeteer-core');
const node=await import('puppeteer-core/internal/node/ChromeLauncher.js');
const cdp=await import('puppeteer-core/internal/cdp/Browser.js');
assert.equal(p.ChromeLauncher,node.ChromeLauncher);
assert.equal(p.CdpBrowser,cdp.CdpBrowser);
console.log('R5_IMPORT_DIFF',JSON.stringify({...results,onlyImportBlock:true,sameChromeLauncher:true,sameCdpBrowser:true}));
'@ | node -
```
